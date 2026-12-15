import type {
  ContractorSettings,
  CurrencyCode,
  DetailedCalculatorInput,
  DetailedEstimateResult,
  DetailedLineComputed,
  DetailedRoomComputed,
  Language,
  QuoteForm,
  RoomKind,
  ServiceCatalogItem,
  ServiceCategory,
} from '../types/calculator';
import { TRANSLATIONS } from '../i18n/translations';
import { formatMoney, kztToCurrency } from './calculator';
import { clampNumber, sanitizePlainText } from './validation';

function safeCurrencyValue(
  kztAmount: number,
  currency: CurrencyCode,
  settings: ContractorSettings
): number {
  const raw = kztToCurrency(kztAmount, currency, settings);
  if (!Number.isFinite(raw) || raw < 0) return 0;
  return currency === 'KZT' ? Math.round(raw) : Math.round(raw * 100) / 100;
}

export function getServiceDisplayName(item: ServiceCatalogItem, lang: Language): string {
  return lang === 'ru' ? item.nameRu : item.nameEn;
}

export function getRoomDefaultTitle(
  kind: RoomKind,
  roomIndexInKind: number,
  lang: Language
): string {
  const t = TRANSLATIONS[lang];
  if (kind === 'room') {
    return `${t.detailed.roomKinds.room} ${roomIndexInKind + 1}`;
  }
  return t.detailed.roomKinds[kind];
}

function findCatalogService(
  catalog: ServiceCatalogItem[],
  serviceId: string,
  fallbackCategory: ServiceCategory
): ServiceCatalogItem | undefined {
  return (
    catalog.find((s) => s.id === serviceId && s.visible) ??
    catalog.find((s) => s.category === fallbackCategory && s.visible) ??
    catalog.find((s) => s.id === serviceId) ??
    catalog.find((s) => s.category === fallbackCategory)
  );
}

function computeCategoryLines(
  category: ServiceCategory,
  input: DetailedCalculatorInput,
  settings: ContractorSettings,
  currency: CurrencyCode,
  lang: Language
): DetailedLineComputed[] {
  const visibleItems = settings.serviceCatalog.filter(
    (item) => item.category === category && item.visible
  );

  return visibleItems.map((item) => {
    const usage = input.itemUsageByServiceId[item.id];
    const quantity = clampNumber(Number(usage?.quantity ?? 0), 0, 100000, 0);
    const priceKzt =
      usage?.customPriceKzt !== null && usage?.customPriceKzt !== undefined
        ? clampNumber(Number(usage.customPriceKzt), 0, 50000000, item.priceKzt)
        : item.priceKzt;
    const unitPrice = safeCurrencyValue(priceKzt, currency, settings);
    const rawTotalKzt = item.unit === 'fixed' ? (quantity > 0 ? priceKzt : 0) : quantity * priceKzt;
    const total = safeCurrencyValue(rawTotalKzt, currency, settings);

    return {
      id: item.id,
      name:
        usage?.customName && usage.customName.trim()
          ? usage.customName.trim()
          : getServiceDisplayName(item, lang),
      unit: item.unit,
      quantity,
      unitPrice,
      total,
    };
  });
}

export function calculateDetailedEstimate(
  input: DetailedCalculatorInput,
  settings: ContractorSettings,
  currency: CurrencyCode,
  lang: Language
): DetailedEstimateResult {
  const catalog = settings.serviceCatalog;

  // A. Entry Door
  const doorLines: DetailedLineComputed[] = input.doorItems
    .filter((d) => d.enabled)
    .map((d) => {
      const svc = findCatalogService(catalog, d.serviceId, 'door');
      const priceKzt =
        d.customPriceKzt !== null && d.customPriceKzt !== undefined
          ? clampNumber(Number(d.customPriceKzt), 0, 50000000, svc?.priceKzt ?? 0)
          : svc?.priceKzt ?? 0;
      const unitPrice = safeCurrencyValue(priceKzt, currency, settings);
      return {
        id: d.id,
        name:
          d.customName && d.customName.trim()
            ? d.customName.trim()
            : svc
              ? getServiceDisplayName(svc, lang)
              : '',
        unit: svc?.unit ?? 'fixed',
        quantity: 1,
        unitPrice,
        total: unitPrice,
      };
    });
  const doorSubtotal = doorLines.reduce((sum, item) => sum + item.total, 0);

  // B. Rooms
  let roomKindCounter = 0;
  let totalFloorArea = 0;
  let totalWallArea = 0;
  let totalCeilingArea = 0;

  const rooms: DetailedRoomComputed[] = input.rooms.map((rm) => {
    const title =
      rm.customTitle && rm.customTitle.trim()
        ? rm.customTitle.trim()
        : getRoomDefaultTitle(rm.kind, rm.kind === 'room' ? roomKindCounter++ : 0, lang);
    if (rm.customTitle && rm.kind === 'room') {
      roomKindCounter++;
    }

    const computeSurface = (
      surface: typeof rm.floor,
      cat: 'room_floor' | 'room_wall' | 'room_ceiling',
      keySuffix: string
    ): DetailedLineComputed => {
      const svc = findCatalogService(catalog, surface.serviceId, cat);
      const area = clampNumber(Number(surface.area ?? 0), 0, 5000, 0);
      const priceKzt =
        surface.customPriceKzt !== null && surface.customPriceKzt !== undefined
          ? clampNumber(Number(surface.customPriceKzt), 0, 50000000, svc?.priceKzt ?? 0)
          : svc?.priceKzt ?? 0;
      const unitPrice = safeCurrencyValue(priceKzt, currency, settings);
      const total = safeCurrencyValue(area * priceKzt, currency, settings);

      return {
        id: `${rm.id}-${keySuffix}`,
        name:
          surface.customName && surface.customName.trim()
            ? surface.customName.trim()
            : svc
              ? getServiceDisplayName(svc, lang)
              : '',
        unit: svc?.unit ?? 'sqm',
        quantity: area,
        unitPrice,
        total,
      };
    };

    const floor = computeSurface(rm.floor, 'room_floor', 'floor');
    const wall = computeSurface(rm.wall, 'room_wall', 'wall');
    const ceiling = computeSurface(rm.ceiling, 'room_ceiling', 'ceiling');

    totalFloorArea += floor.quantity;
    totalWallArea += wall.quantity;
    totalCeilingArea += ceiling.quantity;

    return {
      id: rm.id,
      kind: rm.kind,
      title,
      ceilingHeight: rm.ceilingHeight,
      floor,
      wall,
      ceiling,
      subtotal: floor.total + wall.total + ceiling.total,
    };
  });
  const roomsSubtotal = rooms.reduce((sum, r) => sum + r.subtotal, 0);

  // C. Electrical Points
  const electricalPoints = computeCategoryLines(
    'electrical_points',
    input,
    settings,
    currency,
    lang
  );
  const electricalPointsSubtotal = electricalPoints.reduce((s, i) => s + i.total, 0);

  // D. Electrical Linear
  const electricalLinear = computeCategoryLines(
    'electrical_linear',
    input,
    settings,
    currency,
    lang
  );
  const electricalLinearSubtotal = electricalLinear.reduce((s, i) => s + i.total, 0);

  // E. Plumbing
  const plumbing = computeCategoryLines('plumbing', input, settings, currency, lang);
  const plumbingSubtotal = plumbing.reduce((s, i) => s + i.total, 0);

  // F. Heating
  const heating = computeCategoryLines('heating', input, settings, currency, lang);
  const heatingSubtotal = heating.reduce((s, i) => s + i.total, 0);

  const grandTotal =
    doorSubtotal +
    roomsSubtotal +
    electricalPointsSubtotal +
    electricalLinearSubtotal +
    plumbingSubtotal +
    heatingSubtotal;

  const safeDivisor = grandTotal > 0 ? grandTotal : 1;

  const rawSections = [
    { key: 'door' as const, subtotal: doorSubtotal, itemsCount: doorLines.length },
    { key: 'rooms' as const, subtotal: roomsSubtotal, itemsCount: rooms.length },
    {
      key: 'electrical_points' as const,
      subtotal: electricalPointsSubtotal,
      itemsCount: electricalPoints.filter((i) => i.quantity > 0).length,
    },
    {
      key: 'electrical_linear' as const,
      subtotal: electricalLinearSubtotal,
      itemsCount: electricalLinear.filter((i) => i.quantity > 0).length,
    },
    {
      key: 'plumbing' as const,
      subtotal: plumbingSubtotal,
      itemsCount: plumbing.filter((i) => i.quantity > 0).length,
    },
    {
      key: 'heating' as const,
      subtotal: heatingSubtotal,
      itemsCount: heating.filter((i) => i.quantity > 0).length,
    },
  ];

  const sections = rawSections.map((sec) => ({
    ...sec,
    sharePct: grandTotal > 0 ? Math.round((sec.subtotal / safeDivisor) * 100) : 0,
  }));

  return {
    currency,
    doorLines,
    doorSubtotal,
    rooms,
    roomsSubtotal,
    electricalPoints,
    electricalPointsSubtotal,
    electricalLinear,
    electricalLinearSubtotal,
    plumbing,
    plumbingSubtotal,
    heating,
    heatingSubtotal,
    grandTotal,
    totalFloorArea: Math.round(totalFloorArea * 10) / 10,
    totalWallArea: Math.round(totalWallArea * 10) / 10,
    totalCeilingArea: Math.round(totalCeilingArea * 10) / 10,
    sections,
  };
}

export function buildDetailedQuoteText(
  result: DetailedEstimateResult,
  quoteForm: QuoteForm,
  settings: ContractorSettings,
  lang: Language
): string {
  const t = TRANSLATIONS[lang];
  const isRu = lang === 'ru';
  const cur = result.currency;

  const cleanName =
    sanitizePlainText(quoteForm.name.trim(), 80) || (isRu ? 'Не указано' : 'Not specified');
  const cleanCity = sanitizePlainText(quoteForm.city.trim(), 80) || t.quote.defaultCity;
  const cleanComment = sanitizePlainText(quoteForm.comment.trim(), 400);

  const lines: string[] = [
    `${t.brandName} — ${t.brandSubtitle}`,
    isRu
      ? 'Детальная смета по помещениям и инженерным работам'
      : 'Detailed Room-by-Room & Engineering Estimate',
    '',
    isRu ? `Клиент: ${cleanName}` : `Client: ${cleanName}`,
    isRu ? `Город: ${cleanCity}` : `City: ${cleanCity}`,
    isRu ? `Валюта: ${cur}` : `Currency: ${cur}`,
    '',
    isRu
      ? `ИТОГО ПО СМЕТЕ: ${formatMoney(result.grandTotal, cur, lang)}`
      : `ESTIMATE GRAND TOTAL: ${formatMoney(result.grandTotal, cur, lang)}`,
    '',
  ];

  // A. Door
  if (result.doorLines.length > 0) {
    lines.push(`${t.detailed.sections.door}: ${formatMoney(result.doorSubtotal, cur, lang)}`);
    for (const d of result.doorLines) {
      lines.push(`  • ${d.name}: ${formatMoney(d.total, cur, lang)}`);
    }
  }

  // B. Rooms
  const activeRooms = result.rooms.filter((r) => r.subtotal > 0);
  if (activeRooms.length > 0) {
    lines.push(`${t.detailed.sections.rooms}: ${formatMoney(result.roomsSubtotal, cur, lang)}`);
    for (const rm of activeRooms) {
      lines.push(
        `  • ${rm.title} (H ${rm.ceilingHeight.toFixed(1)} м): ${formatMoney(rm.subtotal, cur, lang)}`
      );
    }
  }

  // C-F Engineering sections
  const appendSection = (title: string, subtotal: number, items: DetailedLineComputed[]) => {
    const active = items.filter((i) => i.quantity > 0);
    if (active.length === 0) return;
    lines.push(`${title}: ${formatMoney(subtotal, cur, lang)}`);
    for (const item of active) {
      const unitStr = t.detailed.units[item.unit];
      lines.push(
        `  • ${item.name}: ${item.quantity} ${unitStr} × ${formatMoney(item.unitPrice, cur, lang)} = ${formatMoney(item.total, cur, lang)}`
      );
    }
  };

  appendSection(
    t.detailed.sections.electrical_points,
    result.electricalPointsSubtotal,
    result.electricalPoints
  );
  appendSection(
    t.detailed.sections.electrical_linear,
    result.electricalLinearSubtotal,
    result.electricalLinear
  );
  appendSection(t.detailed.sections.plumbing, result.plumbingSubtotal, result.plumbing);
  appendSection(t.detailed.sections.heating, result.heatingSubtotal, result.heating);

  if (cleanComment) {
    lines.push('', isRu ? `Комментарий: ${cleanComment}` : `Notes: ${cleanComment}`);
  }

  lines.push(
    '',
    isRu
      ? 'Примечание: предварительная оценка до выезда на замер.'
      : 'Note: preliminary estimate pending on-site measurement.'
  );

  return lines.join('\n');
}
