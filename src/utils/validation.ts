import {
  AREA_MAX,
  AREA_MIN,
  DEFAULT_DETAILED_INPUT,
  DEFAULT_SERVICE_CATALOG,
  DEFAULT_SETTINGS,
  FALLBACK_USD_TO_KZT,
  FALLBACK_USD_TO_RUB,
  HEIGHT_MAX,
  HEIGHT_MIN,
} from '../constants/defaults';
import type {
  CalculatorMode,
  ContractorSettings,
  CurrencyCode,
  DetailedCalculatorInput,
  RoomInput,
  RoomKind,
  RoomSurfaceInput,
  ServiceCatalogItem,
  ServiceCategory,
  ServiceUnit,
} from '../types/calculator';

/**
 * Clamps a numeric value to [min, max] with NaN/Infinity fallback.
 */
export function clampNumber(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, value));
}

/**
 * Parses a user-provided numeric input safely (supporting both '.' and ',' decimal separators),
 * guarding against negative/zero/NaN values.
 */
export function parseSafeNumber(
  raw: string | number,
  min: number,
  max: number,
  fallback: number
): number {
  const normalized =
    typeof raw === 'string' ? raw.replace(/\s+/g, '').replace(',', '.').trim() : raw;
  if (normalized === '') return fallback;
  const parsed = typeof normalized === 'number' ? normalized : Number(normalized);
  return clampNumber(parsed, min, max, fallback);
}

export function sanitizeCurrency(raw: unknown): CurrencyCode {
  if (raw === 'KZT' || raw === 'RUB') {
    return raw;
  }
  return 'KZT';
}

export function sanitizeCalculatorMode(raw: unknown): CalculatorMode {
  return raw === 'detailed' ? 'detailed' : 'express';
}

export function sanitizeArea(value: number): number {
  return Math.round(clampNumber(value, AREA_MIN, AREA_MAX, 68));
}

export function sanitizeHeight(value: number): number {
  const clamped = clampNumber(value, HEIGHT_MIN, HEIGHT_MAX, 2.7);
  return Math.round(clamped * 10) / 10;
}

/**
 * Sanitizes plain-text inputs (Name, City, Comment) by removing control characters
 * and limiting length. React renders text safely without HTML execution.
 */
export function sanitizePlainText(input: string, maxLength = 240): string {
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .slice(0, maxLength);
}

/**
 * Extracts clean digits for wa.me links and ensures a valid fallback.
 */
export function extractPhoneDigits(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) {
    return '77712213000';
  }
  return digits;
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const digits = extractPhoneDigits(phone);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

/**
 * Validates and normalizes Telegram URLs to prevent unsafe schemes (e.g., javascript:).
 */
export function sanitizeTelegramUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return DEFAULT_SETTINGS.contacts.telegramUrl;
  }
  if (trimmed.startsWith('@')) {
    const handle = trimmed.slice(1).replace(/[^a-zA-Z0-9_]/g, '');
    return handle ? `https://t.me/${handle}` : DEFAULT_SETTINGS.contacts.telegramUrl;
  }
  try {
    const parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    if (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 't.me' || parsed.hostname === 'telegram.me')
    ) {
      return parsed.toString();
    }
  } catch {
    return DEFAULT_SETTINGS.contacts.telegramUrl;
  }
  return DEFAULT_SETTINGS.contacts.telegramUrl;
}

/**
 * Extracts a clean @handle label from a Telegram URL for UI display.
 */
export function extractTelegramHandle(rawUrl: string): string {
  const safeUrl = sanitizeTelegramUrl(rawUrl);
  try {
    const parsed = new URL(safeUrl);
    const segment = parsed.pathname.replace(/^\/+/, '').split('/')[0];
    return segment ? `@${segment}` : '@AllexMaster';
  } catch {
    return '@AllexMaster';
  }
}

const VALID_SERVICE_UNITS: ServiceUnit[] = ['sqm', 'lm', 'pcs', 'fixed'];
const VALID_SERVICE_CATEGORIES: ServiceCategory[] = [
  'door',
  'room_floor',
  'room_wall',
  'room_ceiling',
  'electrical_points',
  'electrical_linear',
  'plumbing',
  'heating',
];

export function validateServiceCatalog(candidate: unknown): ServiceCatalogItem[] {
  if (!Array.isArray(candidate) || candidate.length === 0) {
    return structuredClone(DEFAULT_SERVICE_CATALOG);
  }

  const sanitized: ServiceCatalogItem[] = [];
  const seenIds = new Set<string>();

  for (const raw of candidate) {
    if (!raw || typeof raw !== 'object') continue;
    const item = raw as Partial<ServiceCatalogItem>;
    const id = sanitizePlainText(String(item.id ?? ''), 64).trim();
    if (!id || seenIds.has(id)) continue;

    const category = VALID_SERVICE_CATEGORIES.includes(item.category as ServiceCategory)
      ? (item.category as ServiceCategory)
      : 'electrical_points';
    const unit = VALID_SERVICE_UNITS.includes(item.unit as ServiceUnit)
      ? (item.unit as ServiceUnit)
      : 'pcs';

    const nameRu = sanitizePlainText(String(item.nameRu ?? ''), 120).trim();
    const nameEn = sanitizePlainText(String(item.nameEn ?? ''), 120).trim();
    if (!nameRu && !nameEn) continue;

    seenIds.add(id);
    sanitized.push({
      id,
      category,
      nameRu: nameRu || nameEn,
      nameEn: nameEn || nameRu,
      unit,
      priceKzt: Math.round(clampNumber(Number(item.priceKzt), 0, 50000000, 0)),
      visible: item.visible ?? true,
      isCustom: Boolean(item.isCustom),
      subtype: item.subtype ? sanitizePlainText(String(item.subtype), 32) : undefined,
    });
  }

  // Ensure all default built-in items exist if missing from older storage
  for (const defItem of DEFAULT_SERVICE_CATALOG) {
    if (!seenIds.has(defItem.id)) {
      sanitized.push(structuredClone(defItem));
    }
  }

  return sanitized.length > 0 ? sanitized : structuredClone(DEFAULT_SERVICE_CATALOG);
}

function validateRoomSurface(
  raw: unknown,
  fallback: RoomSurfaceInput
): RoomSurfaceInput {
  if (!raw || typeof raw !== 'object') return { ...fallback };
  const r = raw as Partial<RoomSurfaceInput>;
  return {
    area: Math.round(clampNumber(Number(r.area), 0, 5000, fallback.area) * 10) / 10,
    serviceId: sanitizePlainText(String(r.serviceId ?? fallback.serviceId), 64) || fallback.serviceId,
    customName:
      r.customName !== null && r.customName !== undefined
        ? sanitizePlainText(String(r.customName), 120)
        : null,
    customPriceKzt:
      r.customPriceKzt !== null &&
      r.customPriceKzt !== undefined &&
      Number.isFinite(Number(r.customPriceKzt))
        ? Math.round(clampNumber(Number(r.customPriceKzt), 0, 50000000, 0))
        : null,
  };
}

export function validateDetailedInput(candidate: unknown): DetailedCalculatorInput {
  if (!candidate || typeof candidate !== 'object') {
    return structuredClone(DEFAULT_DETAILED_INPUT);
  }
  const c = candidate as Partial<DetailedCalculatorInput>;

  const doorItems = Array.isArray(c.doorItems) && c.doorItems.length > 0
    ? c.doorItems.map((d, idx) => ({
        id: sanitizePlainText(String(d?.id ?? `door-line-${idx}`), 64),
        enabled: Boolean(d?.enabled),
        serviceId: sanitizePlainText(String(d?.serviceId ?? 'door-replace'), 64) || 'door-replace',
        customName:
          d?.customName !== null && d?.customName !== undefined
            ? sanitizePlainText(String(d.customName), 120)
            : null,
        customPriceKzt:
          d?.customPriceKzt !== null &&
          d?.customPriceKzt !== undefined &&
          Number.isFinite(Number(d.customPriceKzt))
            ? Math.round(clampNumber(Number(d.customPriceKzt), 0, 50000000, 0))
            : null,
      }))
    : structuredClone(DEFAULT_DETAILED_INPUT.doorItems);

  const validKinds: RoomKind[] = ['corridor', 'bathroom', 'room', 'kitchen', 'balcony'];
  const rooms: RoomInput[] =
    Array.isArray(c.rooms) && c.rooms.length > 0
      ? c.rooms.map((rm, idx) => {
          const kind = validKinds.includes(rm?.kind as RoomKind)
            ? (rm.kind as RoomKind)
            : 'room';
          const fallbackRoom =
            DEFAULT_DETAILED_INPUT.rooms.find((d) => d.kind === kind) ??
            DEFAULT_DETAILED_INPUT.rooms[2];
          return {
            id: sanitizePlainText(String(rm?.id ?? `room-${idx}`), 64),
            kind,
            customTitle:
              rm?.customTitle !== null && rm?.customTitle !== undefined
                ? sanitizePlainText(String(rm.customTitle), 80)
                : null,
            isRemovable: Boolean(rm?.isRemovable),
            ceilingHeight: sanitizeHeight(Number(rm?.ceilingHeight ?? 2.7)),
            floor: validateRoomSurface(rm?.floor, fallbackRoom.floor),
            wall: validateRoomSurface(rm?.wall, fallbackRoom.wall),
            ceiling: validateRoomSurface(rm?.ceiling, fallbackRoom.ceiling),
          };
        })
      : structuredClone(DEFAULT_DETAILED_INPUT.rooms);

  const itemUsageByServiceId: DetailedCalculatorInput['itemUsageByServiceId'] = {};
  if (c.itemUsageByServiceId && typeof c.itemUsageByServiceId === 'object') {
    for (const [key, val] of Object.entries(c.itemUsageByServiceId)) {
      const cleanKey = sanitizePlainText(key, 64);
      if (!cleanKey || !val || typeof val !== 'object') continue;
      itemUsageByServiceId[cleanKey] = {
        quantity: Math.round(clampNumber(Number(val.quantity), 0, 100000, 0) * 10) / 10,
        customName:
          val.customName !== null && val.customName !== undefined
            ? sanitizePlainText(String(val.customName), 120)
            : null,
        customPriceKzt:
          val.customPriceKzt !== null &&
          val.customPriceKzt !== undefined &&
          Number.isFinite(Number(val.customPriceKzt))
            ? Math.round(clampNumber(Number(val.customPriceKzt), 0, 50000000, 0))
            : null,
      };
    }
  } else {
    Object.assign(
      itemUsageByServiceId,
      structuredClone(DEFAULT_DETAILED_INPUT.itemUsageByServiceId)
    );
  }

  return {
    doorItems,
    rooms,
    itemUsageByServiceId,
  };
}

/**
 * Validates and repairs an entire ContractorSettings object loaded from localStorage,
 * including backward-compatible migration from legacy currencyRatesKzt format.
 */
export function validateSettings(candidate: unknown): ContractorSettings {
  if (!candidate || typeof candidate !== 'object') {
    return structuredClone(DEFAULT_SETTINGS);
  }
  const c = candidate as Partial<ContractorSettings> & {
    currencyRatesKzt?: { RUB?: number; USD?: number };
  };

  // Migrate legacy currencyRatesKzt if exchangeRates is absent
  let fallbackUsdToKzt = FALLBACK_USD_TO_KZT;
  let fallbackUsdToRub = FALLBACK_USD_TO_RUB;
  if (!c.exchangeRates && c.currencyRatesKzt) {
    const legacyUsd = clampNumber(Number(c.currencyRatesKzt.USD), 50, 10000, FALLBACK_USD_TO_KZT);
    const legacyRubKzt = clampNumber(Number(c.currencyRatesKzt.RUB), 0.1, 1000, 5.2);
    fallbackUsdToKzt = legacyUsd;
    fallbackUsdToRub = clampNumber(
      Math.round((legacyUsd / legacyRubKzt) * 100) / 100,
      5,
      2000,
      FALLBACK_USD_TO_RUB
    );
  }

  const rawRates = c.exchangeRates;
  const mode = rawRates?.mode === 'manual' ? 'manual' : 'auto';
  const validSources = ['api', 'cache', 'fallback', 'manual'] as const;
  const source = validSources.includes(rawRates?.source as (typeof validSources)[number])
    ? (rawRates?.source as (typeof validSources)[number])
    : mode === 'manual'
      ? 'manual'
      : 'fallback';

  const autoUsdToKzt = clampNumber(
    Number(rawRates?.autoUsdToKzt),
    50,
    10000,
    fallbackUsdToKzt
  );
  const autoUsdToRub = clampNumber(
    Number(rawRates?.autoUsdToRub),
    5,
    2000,
    fallbackUsdToRub
  );

  const usdToKzt = clampNumber(Number(rawRates?.usdToKzt), 50, 10000, autoUsdToKzt);
  const usdToRub = clampNumber(Number(rawRates?.usdToRub), 5, 2000, autoUsdToRub);
  const lastUpdatedAt =
    rawRates?.lastUpdatedAt !== null &&
    rawRates?.lastUpdatedAt !== undefined &&
    Number.isFinite(Number(rawRates.lastUpdatedAt)) &&
    Number(rawRates.lastUpdatedAt) > 0
      ? Number(rawRates.lastUpdatedAt)
      : null;

  return {
    ratesByFormat: {
      cosmetic: {
        laborPerSqmKzt: clampNumber(
          Number(c.ratesByFormat?.cosmetic?.laborPerSqmKzt),
          1000,
          500000,
          DEFAULT_SETTINGS.ratesByFormat.cosmetic.laborPerSqmKzt
        ),
        materialsPerSqmKzt: clampNumber(
          Number(c.ratesByFormat?.cosmetic?.materialsPerSqmKzt),
          0,
          500000,
          DEFAULT_SETTINGS.ratesByFormat.cosmetic.materialsPerSqmKzt
        ),
      },
      capital: {
        laborPerSqmKzt: clampNumber(
          Number(c.ratesByFormat?.capital?.laborPerSqmKzt),
          1000,
          750000,
          DEFAULT_SETTINGS.ratesByFormat.capital.laborPerSqmKzt
        ),
        materialsPerSqmKzt: clampNumber(
          Number(c.ratesByFormat?.capital?.materialsPerSqmKzt),
          0,
          750000,
          DEFAULT_SETTINGS.ratesByFormat.capital.materialsPerSqmKzt
        ),
      },
      designer: {
        laborPerSqmKzt: clampNumber(
          Number(c.ratesByFormat?.designer?.laborPerSqmKzt),
          1000,
          1200000,
          DEFAULT_SETTINGS.ratesByFormat.designer.laborPerSqmKzt
        ),
        materialsPerSqmKzt: clampNumber(
          Number(c.ratesByFormat?.designer?.materialsPerSqmKzt),
          0,
          1200000,
          DEFAULT_SETTINGS.ratesByFormat.designer.materialsPerSqmKzt
        ),
      },
    },
    objectMultipliers: {
      new_build: clampNumber(
        Number(c.objectMultipliers?.new_build),
        0.5,
        3.0,
        DEFAULT_SETTINGS.objectMultipliers.new_build
      ),
      secondary: clampNumber(
        Number(c.objectMultipliers?.secondary),
        0.5,
        3.0,
        DEFAULT_SETTINGS.objectMultipliers.secondary
      ),
      house: clampNumber(
        Number(c.objectMultipliers?.house),
        0.5,
        3.0,
        DEFAULT_SETTINGS.objectMultipliers.house
      ),
      commercial: clampNumber(
        Number(c.objectMultipliers?.commercial),
        0.5,
        3.0,
        DEFAULT_SETTINGS.objectMultipliers.commercial
      ),
    },
    exchangeRates: {
      mode,
      usdToKzt,
      usdToRub,
      autoUsdToKzt,
      autoUsdToRub,
      lastUpdatedAt,
      source,
    },
    extras: {
      bathroomBaseKzt: clampNumber(
        Number(c.extras?.bathroomBaseKzt),
        0,
        5000000,
        DEFAULT_SETTINGS.extras.bathroomBaseKzt
      ),
      demolitionPerSqmKzt: clampNumber(
        Number(c.extras?.demolitionPerSqmKzt),
        0,
        100000,
        DEFAULT_SETTINGS.extras.demolitionPerSqmKzt
      ),
      wasteRemovalFixedKzt: clampNumber(
        Number(c.extras?.wasteRemovalFixedKzt),
        0,
        1000000,
        DEFAULT_SETTINGS.extras.wasteRemovalFixedKzt
      ),
      wasteRemovalPerSqmKzt: clampNumber(
        Number(c.extras?.wasteRemovalPerSqmKzt),
        0,
        50000,
        DEFAULT_SETTINGS.extras.wasteRemovalPerSqmKzt
      ),
      deliveryPercentOfMaterials: clampNumber(
        Number(c.extras?.deliveryPercentOfMaterials),
        0,
        50,
        DEFAULT_SETTINGS.extras.deliveryPercentOfMaterials
      ),
    },
    contacts: {
      whatsappPhone:
        sanitizePlainText(String(c.contacts?.whatsappPhone ?? ''), 32).trim() ||
        DEFAULT_SETTINGS.contacts.whatsappPhone,
      telegramUrl: sanitizeTelegramUrl(String(c.contacts?.telegramUrl ?? '')),
    },
    serviceCatalog: validateServiceCatalog(c.serviceCatalog),
  };
}
