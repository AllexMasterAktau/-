import {
  AREA_MAX,
  AREA_MIN,
  DEFAULT_SETTINGS,
  HEIGHT_MAX,
  HEIGHT_MIN,
} from '../constants/defaults';
import type { ContractorSettings } from '../types/calculator';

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
 * Parses a user-provided numeric input safely, guarding against negative/zero/NaN values.
 */
export function parseSafeNumber(
  raw: string | number,
  min: number,
  max: number,
  fallback: number
): number {
  const normalized = typeof raw === 'string' ? raw.replace(',', '.').trim() : raw;
  const parsed = typeof normalized === 'number' ? normalized : Number(normalized);
  return clampNumber(parsed, min, max, fallback);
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
    if (parsed.protocol === 'https:' && (parsed.hostname === 't.me' || parsed.hostname === 'telegram.me')) {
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

/**
 * Validates and repairs an entire ContractorSettings object loaded from localStorage.
 */
export function validateSettings(candidate: unknown): ContractorSettings {
  if (!candidate || typeof candidate !== 'object') {
    return structuredClone(DEFAULT_SETTINGS);
  }
  const c = candidate as Partial<ContractorSettings>;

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
    currencyRatesKzt: {
      RUB: clampNumber(Number(c.currencyRatesKzt?.RUB), 0.1, 1000, DEFAULT_SETTINGS.currencyRatesKzt.RUB),
      USD: clampNumber(Number(c.currencyRatesKzt?.USD), 10, 10000, DEFAULT_SETTINGS.currencyRatesKzt.USD),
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
  };
}
