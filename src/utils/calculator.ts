import {
  BASE_CEILING_HEIGHT,
  CURRENCY_SYMBOLS,
  FALLBACK_USD_TO_KZT,
  FALLBACK_USD_TO_RUB,
} from '../constants/defaults';
import type {
  CalculatorInput,
  ContractorSettings,
  CurrencyCode,
  EstimateResult,
  Language,
  QuoteForm,
  RiskItem,
} from '../types/calculator';
import { TRANSLATIONS } from '../i18n/translations';
import { clampNumber, sanitizeArea, sanitizeHeight, sanitizePlainText } from './validation';

export function getUsdToKzt(settings: ContractorSettings): number {
  return clampNumber(settings.exchangeRates?.usdToKzt, 50, 10000, FALLBACK_USD_TO_KZT);
}

export function getUsdToRub(settings: ContractorSettings): number {
  return clampNumber(settings.exchangeRates?.usdToRub, 5, 2000, FALLBACK_USD_TO_RUB);
}

export function getDerivedRubToKzt(settings: ContractorSettings): number {
  return getUsdToKzt(settings) / getUsdToRub(settings);
}

export function getCurrencyDivisor(currency: CurrencyCode, settings: ContractorSettings): number {
  if (currency === 'KZT') return 1;
  if (currency === 'USD') return getUsdToKzt(settings);
  return getDerivedRubToKzt(settings);
}

export function kztToCurrency(
  kztAmount: number,
  currency: CurrencyCode,
  settings: ContractorSettings
): number {
  if (!Number.isFinite(kztAmount) || kztAmount < 0) return 0;
  const divisor = getCurrencyDivisor(currency, settings);
  return divisor > 0 ? kztAmount / divisor : 0;
}

export function currencyToKzt(
  amount: number,
  currency: CurrencyCode,
  settings: ContractorSettings
): number {
  if (!Number.isFinite(amount) || amount < 0) return 0;
  return amount * getCurrencyDivisor(currency, settings);
}

export function roundCurrencyAmount(amount: number, currency: CurrencyCode): number {
  if (!Number.isFinite(amount) || amount < 0) return 0;
  if (currency === 'KZT') return Math.round(amount / 1000) * 1000;
  if (currency === 'RUB') return Math.round(amount / 100) * 100;
  return Math.round(amount / 10) * 10;
}

export function formatMoney(
  amount: number,
  currency: CurrencyCode,
  lang: Language,
  maxFractionDigits = 0
): string {
  const safe = Number.isFinite(amount) ? Math.max(0, amount) : 0;
  const rounded = maxFractionDigits === 0 ? Math.round(safe) : safe;
  const locale = lang === 'ru' ? 'ru-RU' : 'en-US';
  const formatted = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxFractionDigits,
  }).format(rounded);
  const symbol = CURRENCY_SYMBOLS[currency];
  return currency === 'USD' ? `${symbol}${formatted}` : `${formatted} ${symbol}`;
}

export function calculateEstimate(
  rawInput: CalculatorInput,
  settings: ContractorSettings,
  currency: CurrencyCode
): EstimateResult {
  const area = sanitizeArea(rawInput.area);
  const height = sanitizeHeight(rawInput.ceilingHeight);
  const bathrooms = Math.round(clampNumber(rawInput.bathrooms, 1, 5, 1));

  // Wall surface sensitivity to ceiling height compared to 2.7 m baseline
  const heightFactorRaw = 1 + ((height - BASE_CEILING_HEIGHT) / BASE_CEILING_HEIGHT) * 0.45;
  const heightFactor = Math.round(clampNumber(heightFactorRaw, 0.85, 1.65, 1) * 100) / 100;

  const objectFactor = clampNumber(
    settings.objectMultipliers[rawInput.objectType],
    0.5,
    3.0,
    1.0
  );

  const effectiveArea = Math.round(area * heightFactor * objectFactor * 10) / 10;

  // Approximate geometric surface volumes
  const floorArea = area;
  const ceilingArea = area;
  const internalPerimeter = 4 * Math.sqrt(area) * 1.45 + bathrooms * 4.5;
  const wallArea = Math.round(internalPerimeter * height);
  const wetZoneArea = Math.round(bathrooms * (16 + Math.max(0, height - 2.4) * 3.5));
  const totalSurfaceVolume = floorArea + ceilingArea + wallArea;

  const formatRates = settings.ratesByFormat[rawInput.format];
  const laborKzt = effectiveArea * formatRates.laborPerSqmKzt;
  const materialsKzt = effectiveArea * formatRates.materialsPerSqmKzt;

  const bathroomComplexityMultiplier =
    rawInput.format === 'cosmetic' ? 0.45 : rawInput.format === 'designer' ? 1.3 : 1.0;
  const bathroomCostKzt =
    bathrooms * settings.extras.bathroomBaseKzt * bathroomComplexityMultiplier;

  const demolitionKzt = rawInput.demolition
    ? area *
      settings.extras.demolitionPerSqmKzt *
      (rawInput.objectType === 'secondary' ? 1.15 : 1.0)
    : 0;

  const wasteKzt = rawInput.wasteRemoval
    ? settings.extras.wasteRemovalFixedKzt + area * settings.extras.wasteRemovalPerSqmKzt
    : 0;

  const deliveryKzt = rawInput.materialDelivery
    ? materialsKzt * (settings.extras.deliveryPercentOfMaterials / 100)
    : 0;

  const optionsKzt = bathroomCostKzt + demolitionKzt + wasteKzt + deliveryKzt;

  const divisor = getCurrencyDivisor(currency, settings);

  const laborCost = roundCurrencyAmount(laborKzt / divisor, currency);
  const materialsCost = roundCurrencyAmount(materialsKzt / divisor, currency);
  const optionsAndLogisticsCost = roundCurrencyAmount(optionsKzt / divisor, currency);

  const baseTotal = laborCost + materialsCost + optionsAndLogisticsCost;

  // Dynamic uncertainty corridor based on complexity & substrate predictability
  const isHigherVariance =
    rawInput.objectType === 'secondary' || rawInput.format === 'designer' || rawInput.demolition;
  const minRatio = rawInput.format === 'cosmetic' && !isHigherVariance ? 0.94 : isHigherVariance ? 0.92 : 0.93;
  const maxRatio = rawInput.format === 'cosmetic' && !isHigherVariance ? 1.1 : isHigherVariance ? 1.16 : 1.12;

  const minTotal = roundCurrencyAmount(baseTotal * minRatio, currency);
  const maxTotal = roundCurrencyAmount(baseTotal * maxRatio, currency);
  const pricePerSqmAvg = area > 0 ? roundCurrencyAmount(baseTotal / area, currency) : 0;

  // Work schedule estimation in working days
  const dailyPaceSqm =
    rawInput.format === 'cosmetic' ? 2.5 : rawInput.format === 'capital' ? 1.45 : 1.05;
  const baseFloorDays =
    rawInput.format === 'cosmetic' ? 10 : rawInput.format === 'capital' ? 18 : 28;
  const demolitionDays = rawInput.demolition ? (rawInput.objectType === 'secondary' ? 5 : 3) : 0;
  const extraBathDays = Math.max(0, bathrooms - 1) * 4;
  const heightScheduleMult = height >= 3.3 ? 1.1 : 1.0;

  const rawDays = Math.max(
    baseFloorDays,
    (effectiveArea / dailyPaceSqm) * heightScheduleMult + demolitionDays + extraBathDays
  );
  const daysMin = Math.max(7, Math.round(rawDays * 0.9));
  const daysMax = Math.max(daysMin + 4, Math.round(rawDays * 1.15));

  const safeTotal = baseTotal > 0 ? baseTotal : 1;
  const laborPct = Math.round((laborCost / safeTotal) * 100);
  const materialsPct = Math.round((materialsCost / safeTotal) * 100);
  const optionsPct = Math.max(0, 100 - laborPct - materialsPct);

  return {
    currency,
    volumes: {
      floorArea,
      ceilingArea,
      wallArea,
      wetZoneArea,
      totalSurfaceVolume,
      effectiveArea,
      heightFactor,
      objectFactor,
    },
    laborCost,
    materialsCost,
    optionsAndLogisticsCost,
    baseTotal,
    minTotal,
    maxTotal,
    pricePerSqmAvg,
    daysMin,
    daysMax,
    shares: {
      laborPct,
      materialsPct,
      optionsPct,
    },
  };
}

export function generateRisks(
  input: CalculatorInput,
  _result: EstimateResult,
  lang: Language
): RiskItem[] {
  const risks: RiskItem[] = [];
  const isRu = lang === 'ru';

  // 1. Tile & Finish Material Cutting Reserve (always relevant)
  const reservePct = input.format === 'designer' ? '12–15%' : '10–12%';
  risks.push({
    id: 'cutting-reserve',
    severity: 'low',
    title: isRu
      ? `Технологический запас материалов (${reservePct})`
      : `Material Cutting & Trim Reserve (${reservePct})`,
    description: isRu
      ? 'На подрезку керамогранита, ламината, плинтусов, кабеля и сухих смесей требуется резерв сверх чистой площади.'
      : 'Porcelain tile, flooring, trims, wiring, and dry mixes require a cutting and wastage buffer beyond net floor area.',
    budgetImpact: isRu ? `+${reservePct} к чистовым материалам` : `+${reservePct} on finishing materials`,
    scheduleImpact: isRu ? 'Защита от простоя при докупке' : 'Prevents delays from mid-project reorders',
    mitigation: isRu
      ? 'Закупайте плитку и покрытия одной партии с запасом сразу при старте чистового этапа.'
      : 'Order tiles and flooring from a single batch with reserve included upfront.',
  });

  // 2. Secondary housing or demolition hidden defects
  if (input.objectType === 'secondary' || input.demolition) {
    risks.push({
      id: 'secondary-hidden-defects',
      severity: 'high',
      title: isRu
        ? 'Скрытые дефекты оснований и старых коммуникаций'
        : 'Hidden Substrate & Legacy Utility Defects',
    description: isRu
        ? 'После вскрытия полов и снятия старой штукатурки во вторичном жилье часто выявляются трещины стяжки, пустоты, устаревшая проводка или коррозия стояков.'
        : 'Stripping old finishes often exposes cracked screed, hollow plaster, outdated wiring, or corroded risers.',
      budgetImpact: isRu ? '+8% — 15% к смете чернового этапа' : '+8% — 15% on rough stage budget',
      scheduleImpact: isRu ? '+4 — 8 рабочих дней' : '+4 — 8 working days',
      mitigation: isRu
        ? 'Заложите резервный фонд 12% и проведите дефектовку сразу после завершения демонтажа.'
        : 'Hold a 12% contingency buffer and inspect bare slabs right after demolition.',
    });
  }

  // 3. High ceilings (>= 3.0 m)
  if (input.ceilingHeight >= 3.0) {
    risks.push({
      id: 'high-ceilings',
      severity: input.ceilingHeight >= 3.3 ? 'high' : 'medium',
      title: isRu
        ? `Повышенные трудозатраты при потолках ${input.ceilingHeight.toFixed(1)} м`
        : `Elevated Labor & Scaffolding (${input.ceilingHeight.toFixed(1)} m Ceilings)`,
      description: isRu
        ? 'Высокие потолки увеличивают площадь стен под штукатурку/покраску, расход смесей и требуют работы со строительных лесов или тур-вышек.'
        : 'High ceilings expand wall plastering/painting surface, material consumption, and require scaffolding setup.',
      budgetImpact: isRu ? '+7% — 18% к работам и черновой смеси' : '+7% — 18% on labor and rough mixes',
      scheduleImpact: isRu ? '+3 — 6 рабочих дней' : '+3 — 6 working days',
      mitigation: isRu
        ? 'Учитывайте приведённую площадь и высоту штробления при расчёте электрики и малярных работ.'
        : 'Account for adjusted wall surface area and scaffold staging in the schedule.',
    });
  }

  // 4. Multiple bathrooms (>= 2)
  if (input.bathrooms >= 2) {
    risks.push({
      id: 'multi-bathrooms',
      severity: 'medium',
      title: isRu
        ? `Повышенная нагрузка на мокрые зоны (${input.bathrooms} санузла)`
        : `Multi-Wet-Zone Engineering (${input.bathrooms} Bathrooms)`,
      description: isRu
        ? 'Несколько санузлов требуют коллекторной разводки, сплошной гидроизоляции, инсталляций, опрессовки и точной запиловки плитки под 45°.'
        : 'Multiple bathrooms add manifold plumbing, waterproofing, concealed cisterns, pressure tests, and mitered tile work.',
      budgetImpact: isRu ? '+5% — 10% на сантехнику и узлы' : '+5% — 10% on MEP & waterproofing',
      scheduleImpact: isRu ? `+${(input.bathrooms - 1) * 4} — ${(input.bathrooms - 1) * 6} рабочих дней` : `+${(input.bathrooms - 1) * 4} — ${(input.bathrooms - 1) * 6} working days`,
      mitigation: isRu
        ? 'Согласуйте раскладку плитки и модели встроенной сантехники до начала монтажа перегородок.'
        : 'Finalize tile layouts and concealed fixture specs before framing partitions.',
    });
  }

  // 5. Designer / Premium or Large Area or Commercial / House
  if (input.format === 'designer' || input.objectType === 'house' || input.objectType === 'commercial') {
    risks.push({
      id: 'bespoke-complexity',
      severity: input.format === 'designer' ? 'high' : 'medium',
      title: isRu
        ? 'Сложные примыкания, теневые профили и спецтребования'
        : 'Complex Junctions, Shadow Profiles & Spec Compliance',
      description: isRu
        ? 'Нестандартные узлы (скрытые двери, трековое освещение, крупноформатный керамогранит) или инженерные нагрузки дома/коммерции требуют повышенной точности геометрии.'
        : 'Flush doors, recessed tracks, large-format slabs, or house/commercial loads demand tight geometric tolerances.',
      budgetImpact: isRu ? '+10% — 18% на сопряжённые узлы' : '+10% — 18% on detailing & tolerances',
      scheduleImpact: isRu ? '+5 — 12 рабочих дней' : '+5 — 12 working days',
      mitigation: isRu
        ? 'Фиксируйте чертежи примыканий, электрические нагрузки и спецификации оборудования до начала чистовой отделки.'
        : 'Lock shop drawings, load calculations, and equipment specs before finishing begins.',
    });
  }

  // 6. Material price & lead time volatility (always practical)
  risks.push({
    id: 'market-price-shift',
    severity: 'medium',
    title: isRu
      ? 'Колебания цен на материалы и логистические сроки'
      : 'Material Price Volatility & Supply Lead Times',
    description: isRu
      ? 'Стоимость кабеля, сухих смесей, сантехники и импортной отделки может меняться в период ремонта, а заказные позиции могут задерживаться в доставке.'
      : 'Copper cable, dry mixes, plumbing fixtures, and imported finishes fluctuate in price and delivery lead time.',
    budgetImpact: isRu ? '±5% — 10% по смете материалов' : '±5% — 10% on material procurement',
    scheduleImpact: isRu ? 'Риск сдвига на 3 — 10 дней при задержке' : '3 — 10 day slip risk on delayed deliveries',
    mitigation: isRu
      ? 'Фиксируйте закупочные цены на ключевые черновые позиции пакетом на 30 дней вперёд.'
      : 'Lock rough material pricing in bulk batches covering 30-day execution windows.',
  });

  // 7. Missing waste removal / delivery logistics reminder
  if (!input.wasteRemoval || !input.materialDelivery) {
    risks.push({
      id: 'logistics-self-managed',
      severity: 'low',
      title: isRu
        ? 'Неучтённая логистика и вывоз мусора'
        : 'Excluded Haulage or Material Delivery Costs',
      description: isRu
        ? 'В текущей конфигурации вывоз мусора и/или доставка с подъёмом не включены в расчёт — эти расходы оплачиваются отдельно по факту рейсов.'
        : 'Waste haulage and/or material lifting are excluded from this estimate and must be budgeted separately.',
      budgetImpact: isRu ? '+3% — 7% неучтённых накладных расходов' : '+3% — 7% out-of-pocket logistics',
      scheduleImpact: isRu ? 'Зависит от графика снабжения объекта' : 'Depends on site supply coordination',
      mitigation: isRu
        ? 'Уточните наличие грузового лифта и правила вывоза мусора в вашей управляющей компании.'
        : 'Confirm freight elevator access and building haulage rules upfront.',
    });
  }

  return risks;
}

export function buildQuoteText(
  input: CalculatorInput,
  result: EstimateResult,
  risks: RiskItem[],
  quoteForm: QuoteForm,
  lang: Language,
  settings?: ContractorSettings
): string {
  const t = TRANSLATIONS[lang];
  const isRu = lang === 'ru';

  const cleanName = sanitizePlainText(quoteForm.name.trim(), 80) || (isRu ? 'Не указано' : 'Not specified');
  const cleanCity =
    sanitizePlainText(quoteForm.city.trim(), 80) || t.quote.defaultCity;
  const cleanComment = sanitizePlainText(quoteForm.comment.trim(), 400);

  const objectTitle = t.objectTypes[input.objectType].title;
  const formatTitle = t.formats[input.format].title;

  const extrasList: string[] = [];
  extrasList.push(
    isRu ? `Санузлы: ${input.bathrooms >= 3 ? '3+' : input.bathrooms}` : `Bathrooms: ${input.bathrooms >= 3 ? '3+' : input.bathrooms}`
  );
  if (input.demolition) extrasList.push(isRu ? 'Демонтаж' : 'Demolition');
  if (input.wasteRemoval) extrasList.push(isRu ? 'Вывоз мусора' : 'Waste removal');
  if (input.materialDelivery) extrasList.push(isRu ? 'Закуп и доставка' : 'Material delivery');

  const topRisks = risks
    .slice(0, 3)
    .map((r) => `• ${r.title} (${r.budgetImpact})`)
    .join('\n');

  const lines: string[] = [
    `${t.brandName} — ${t.brandSubtitle}`,
    isRu ? 'Заявка на предварительный расчёт ремонта' : 'Preliminary Renovation Estimate Request',
    '',
    isRu ? `Клиент: ${cleanName}` : `Client: ${cleanName}`,
    isRu ? `Город: ${cleanCity}` : `City: ${cleanCity}`,
    '',
    isRu ? 'ПАРАМЕТРЫ ОБЪЕКТА:' : 'PROJECT PARAMETERS:',
    isRu ? `• Тип объекта: ${objectTitle}` : `• Property type: ${objectTitle}`,
    isRu ? `• Площадь по полу: ${input.area} м²` : `• Floor area: ${input.area} m²`,
    isRu
      ? `• Высота потолков: ${input.ceilingHeight.toFixed(1)} м (приведённая площадь: ${result.volumes.effectiveArea} м²)`
      : `• Ceiling height: ${input.ceilingHeight.toFixed(1)} m (adjusted area: ${result.volumes.effectiveArea} m²)`,
    isRu ? `• Формат ремонта: ${formatTitle}` : `• Renovation format: ${formatTitle}`,
    isRu ? `• Доп. параметры: ${extrasList.join(', ')}` : `• Options: ${extrasList.join(', ')}`,
    '',
    isRu ? `ПРЕДВАРИТЕЛЬНАЯ СМЕТА (${result.currency}):` : `PRELIMINARY ESTIMATE (${result.currency}):`,
    ...(settings
      ? [
          isRu
            ? `• Курс расчёта: 1 USD = ${getUsdToKzt(settings).toFixed(2)} ₸ / ${getUsdToRub(settings).toFixed(2)} ₽`
            : `• Exchange rate: 1 USD = ${getUsdToKzt(settings).toFixed(2)} ₸ / ${getUsdToRub(settings).toFixed(2)} ₽`,
        ]
      : []),
    isRu
      ? `• Бюджет От — До: ${formatMoney(result.minTotal, result.currency, lang)} — ${formatMoney(result.maxTotal, result.currency, lang)}`
      : `• Budget Range: ${formatMoney(result.minTotal, result.currency, lang)} — ${formatMoney(result.maxTotal, result.currency, lang)}`,
    isRu
      ? `• Работы: ${formatMoney(result.laborCost, result.currency, lang)} (${result.shares.laborPct}%)`
      : `• Labor: ${formatMoney(result.laborCost, result.currency, lang)} (${result.shares.laborPct}%)`,
    isRu
      ? `• Черновые материалы: ${formatMoney(result.materialsCost, result.currency, lang)} (${result.shares.materialsPct}%)`
      : `• Rough materials: ${formatMoney(result.materialsCost, result.currency, lang)} (${result.shares.materialsPct}%)`,
    isRu
      ? `• Доп. опции / логистика: ${formatMoney(result.optionsAndLogisticsCost, result.currency, lang)} (${result.shares.optionsPct}%)`
      : `• Options & logistics: ${formatMoney(result.optionsAndLogisticsCost, result.currency, lang)} (${result.shares.optionsPct}%)`,
    isRu
      ? `• Срок выполнения: ${result.daysMin}–${result.daysMax} рабочих дней`
      : `• Estimated timeline: ${result.daysMin}–${result.daysMax} working days`,
    '',
    isRu ? 'КЛЮЧЕВЫЕ РИСКИ:' : 'KEY RISKS:',
    topRisks,
  ];

  if (cleanComment) {
    lines.push('', isRu ? `Комментарий: ${cleanComment}` : `Notes: ${cleanComment}`);
  }

  lines.push('', isRu ? 'Примечание: предварительная оценка до выезда на замер.' : 'Note: preliminary estimate pending on-site measurement.');

  return lines.join('\n');
}
