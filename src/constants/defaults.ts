import type {
  CalculatorInput,
  ContractorSettings,
  CurrencyCode,
  DetailedCalculatorInput,
  RoomInput,
  ServiceCatalogItem,
} from '../types/calculator';

export const AREA_MIN = 15;
export const AREA_MAX = 500;
export const HEIGHT_MIN = 2.2;
export const HEIGHT_MAX = 5.0;
export const BASE_CEILING_HEIGHT = 2.7;

export const CEILING_PRESETS = [2.5, 2.7, 3.0, 3.3, 3.6] as const;

export const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = {
  KZT: '₸',
  RUB: '₽',
};

export const FALLBACK_USD_TO_KZT = 500;
export const FALLBACK_USD_TO_RUB = 96;
export const EXCHANGE_RATE_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

export const DEFAULT_SERVICE_CATALOG: ServiceCatalogItem[] = [
  // A. Entry Door
  {
    id: 'door-repair',
    category: 'door',
    subtype: 'repair',
    nameRu: 'Ремонт входной двери (регулировка, замки, уплотнитель)',
    nameEn: 'Entry Door Repair (alignment, locks, seals)',
    unit: 'fixed',
    priceKzt: 18000,
    visible: true,
  },
  {
    id: 'door-replace',
    category: 'door',
    subtype: 'replace',
    nameRu: 'Замена входной двери (демонтаж и монтаж под ключ)',
    nameEn: 'Entry Door Replacement (removal & full installation)',
    unit: 'fixed',
    priceKzt: 45000,
    visible: true,
  },

  // B. Rooms - Floor
  {
    id: 'floor-screed-laminate',
    category: 'room_floor',
    nameRu: 'Стяжка и укладка ламината',
    nameEn: 'Screed & Laminate Flooring',
    unit: 'sqm',
    priceKzt: 8500,
    visible: true,
  },
  {
    id: 'floor-tile',
    category: 'room_floor',
    nameRu: 'Выравнивание и укладка керамогранита / плитки',
    nameEn: 'Leveling & Porcelain Tile Installation',
    unit: 'sqm',
    priceKzt: 11500,
    visible: true,
  },
  {
    id: 'floor-leveling',
    category: 'room_floor',
    nameRu: 'Наливной пол / чистовое выравнивание',
    nameEn: 'Self-Leveling Floor Compound',
    unit: 'sqm',
    priceKzt: 4500,
    visible: true,
  },

  // B. Rooms - Walls
  {
    id: 'wall-plaster-paint',
    category: 'room_wall',
    nameRu: 'Штукатурка, шпаклёвка и покраска стен',
    nameEn: 'Plastering, Putty & Wall Painting',
    unit: 'sqm',
    priceKzt: 9500,
    visible: true,
  },
  {
    id: 'wall-wallpaper',
    category: 'room_wall',
    nameRu: 'Выравнивание и поклейка обоев',
    nameEn: 'Wall Prep & Wallpaper Hanging',
    unit: 'sqm',
    priceKzt: 6500,
    visible: true,
  },
  {
    id: 'wall-tile',
    category: 'room_wall',
    nameRu: 'Гидроизоляция и облицовка стен плиткой',
    nameEn: 'Waterproofing & Wall Tiling',
    unit: 'sqm',
    priceKzt: 11000,
    visible: true,
  },

  // B. Rooms - Ceiling
  {
    id: 'ceiling-paint',
    category: 'room_ceiling',
    nameRu: 'Выравнивание и покраска потолка',
    nameEn: 'Ceiling Leveling & Painting',
    unit: 'sqm',
    priceKzt: 7500,
    visible: true,
  },
  {
    id: 'ceiling-stretch',
    category: 'room_ceiling',
    nameRu: 'Монтаж натяжного потолка',
    nameEn: 'Stretch Ceiling Installation',
    unit: 'sqm',
    priceKzt: 5500,
    visible: true,
  },
  {
    id: 'ceiling-gypsum',
    category: 'room_ceiling',
    nameRu: 'Потолок из ГКЛ с покраской',
    nameEn: 'Drywall Ceiling & Painting',
    unit: 'sqm',
    priceKzt: 10500,
    visible: true,
  },

  // C. Electrical (Equipment & Points)
  {
    id: 'el-meter',
    category: 'electrical_points',
    subtype: 'meter',
    nameRu: 'Счетчик (монтаж и подключение)',
    nameEn: 'Electric Meter (installation)',
    unit: 'pcs',
    priceKzt: 15000,
    visible: true,
  },
  {
    id: 'el-panel',
    category: 'electrical_points',
    subtype: 'panel',
    nameRu: 'Электрощит (шкаф, сборка автоматов)',
    nameEn: 'Electrical Distribution Panel',
    unit: 'pcs',
    priceKzt: 35000,
    visible: true,
  },
  {
    id: 'el-socket',
    category: 'electrical_points',
    subtype: 'socket',
    nameRu: 'Розетки и выключатели (точка)',
    nameEn: 'Outlets & Switches (point)',
    unit: 'pcs',
    priceKzt: 3500,
    visible: true,
  },
  {
    id: 'el-lighting',
    category: 'electrical_points',
    subtype: 'lighting',
    nameRu: 'Освещение (светильник / люстра / трек)',
    nameEn: 'Lighting Fixtures (spot / chandelier)',
    unit: 'pcs',
    priceKzt: 4000,
    visible: true,
  },

  // D. Electrical (Linear)
  {
    id: 'el-chasing',
    category: 'electrical_linear',
    subtype: 'chasing',
    nameRu: 'Штробление стен под электрику',
    nameEn: 'Wall Chasing for Electrical',
    unit: 'lm',
    priceKzt: 2200,
    visible: true,
  },
  {
    id: 'el-cable',
    category: 'electrical_linear',
    subtype: 'cable',
    nameRu: 'Прокладка кабеля',
    nameEn: 'Cable Routing',
    unit: 'lm',
    priceKzt: 1200,
    visible: true,
  },

  // E. Plumbing
  {
    id: 'pl-chasing',
    category: 'plumbing',
    subtype: 'chasing',
    nameRu: 'Штробление стен под сантехнику',
    nameEn: 'Wall Chasing for Plumbing',
    unit: 'lm',
    priceKzt: 2800,
    visible: true,
  },
  {
    id: 'pl-pipes',
    category: 'plumbing',
    subtype: 'pipes',
    nameRu: 'Замена труб водоснабжения и канализации',
    nameEn: 'Water & Drain Pipe Replacement',
    unit: 'lm',
    priceKzt: 4500,
    visible: true,
  },

  // F. Heating
  {
    id: 'ht-radiator',
    category: 'heating',
    subtype: 'radiator',
    nameRu: 'Батареи (установка радиатора)',
    nameEn: 'Radiator Installation',
    unit: 'pcs',
    priceKzt: 22000,
    visible: true,
  },
  {
    id: 'ht-pipes',
    category: 'heating',
    subtype: 'pipes',
    nameRu: 'Замена труб отопления',
    nameEn: 'Heating Pipe Replacement',
    unit: 'lm',
    priceKzt: 4800,
    visible: true,
  },
];

export function createRoomInput(
  id: string,
  kind: RoomInput['kind'],
  customTitle: string | null = null,
  isRemovable = false
): RoomInput {
  const isWet = kind === 'bathroom';
  const isKitchenOrCorridor = kind === 'kitchen' || kind === 'corridor';
  const isBalcony = kind === 'balcony';

  return {
    id,
    kind,
    customTitle,
    isRemovable,
    ceilingHeight: 2.7,
    floor: {
      area: isWet ? 5 : isBalcony ? 4 : kind === 'corridor' ? 8 : isKitchenOrCorridor ? 11 : 18,
      serviceId: isWet || isBalcony ? 'floor-tile' : 'floor-screed-laminate',
      customName: null,
      customPriceKzt: null,
    },
    wall: {
      area: isWet ? 24 : isBalcony ? 14 : kind === 'corridor' ? 28 : isKitchenOrCorridor ? 32 : 44,
      serviceId: isWet ? 'wall-tile' : 'wall-plaster-paint',
      customName: null,
      customPriceKzt: null,
    },
    ceiling: {
      area: isWet ? 5 : isBalcony ? 4 : kind === 'corridor' ? 8 : isKitchenOrCorridor ? 11 : 18,
      serviceId: isWet ? 'ceiling-stretch' : 'ceiling-paint',
      customName: null,
      customPriceKzt: null,
    },
  };
}

export const DEFAULT_DETAILED_INPUT: DetailedCalculatorInput = {
  doorItems: [
    {
      id: 'door-line-repair',
      enabled: false,
      serviceId: 'door-repair',
      customName: null,
      customPriceKzt: null,
    },
    {
      id: 'door-line-replace',
      enabled: true,
      serviceId: 'door-replace',
      customName: null,
      customPriceKzt: null,
    },
  ],
  rooms: [
    createRoomInput('room-corridor', 'corridor', null, false),
    createRoomInput('room-bathroom', 'bathroom', null, false),
    createRoomInput('room-1', 'room', null, false),
    createRoomInput('room-kitchen', 'kitchen', null, false),
    createRoomInput('room-balcony', 'balcony', null, false),
  ],
  itemUsageByServiceId: {
    'el-meter': { quantity: 1, customName: null, customPriceKzt: null },
    'el-panel': { quantity: 1, customName: null, customPriceKzt: null },
    'el-socket': { quantity: 18, customName: null, customPriceKzt: null },
    'el-lighting': { quantity: 8, customName: null, customPriceKzt: null },
    'el-chasing': { quantity: 35, customName: null, customPriceKzt: null },
    'el-cable': { quantity: 120, customName: null, customPriceKzt: null },
    'pl-chasing': { quantity: 8, customName: null, customPriceKzt: null },
    'pl-pipes': { quantity: 16, customName: null, customPriceKzt: null },
    'ht-radiator': { quantity: 3, customName: null, customPriceKzt: null },
    'ht-pipes': { quantity: 18, customName: null, customPriceKzt: null },
  },
};

export const DEFAULT_CALCULATOR_INPUT: CalculatorInput = {
  objectType: 'new_build',
  area: 68,
  ceilingHeight: 2.7,
  format: 'capital',
  bathrooms: 1,
  demolition: false,
  wasteRemoval: true,
  materialDelivery: true,
};

export const DEFAULT_SETTINGS: ContractorSettings = {
  ratesByFormat: {
    cosmetic: {
      laborPerSqmKzt: 24000,
      materialsPerSqmKzt: 16000,
    },
    capital: {
      laborPerSqmKzt: 48000,
      materialsPerSqmKzt: 34000,
    },
    designer: {
      laborPerSqmKzt: 78000,
      materialsPerSqmKzt: 58000,
    },
  },
  objectMultipliers: {
    new_build: 1.0,
    secondary: 1.15,
    house: 1.12,
    commercial: 1.08,
  },
  exchangeRates: {
    mode: 'auto',
    usdToKzt: FALLBACK_USD_TO_KZT,
    usdToRub: FALLBACK_USD_TO_RUB,
    autoUsdToKzt: FALLBACK_USD_TO_KZT,
    autoUsdToRub: FALLBACK_USD_TO_RUB,
    lastUpdatedAt: null,
    source: 'fallback',
  },
  extras: {
    bathroomBaseKzt: 380000,
    demolitionPerSqmKzt: 5500,
    wasteRemovalFixedKzt: 45000,
    wasteRemovalPerSqmKzt: 950,
    deliveryPercentOfMaterials: 8,
  },
  contacts: {
    whatsappPhone: '+7 771 221 30 00',
    telegramUrl: 'https://t.me/AllexMaster',
  },
  serviceCatalog: DEFAULT_SERVICE_CATALOG,
};

export const SETTINGS_STORAGE_KEY = 'ibs_renovation_calc_settings_v1';
export const INPUT_STORAGE_KEY = 'ibs_renovation_calc_input_v1';
export const DETAILED_INPUT_STORAGE_KEY = 'ibs_renovation_calc_detailed_input_v1';
export const CALC_MODE_STORAGE_KEY = 'ibs_renovation_calc_mode_v1';
export const CURRENCY_STORAGE_KEY = 'ibs_renovation_calc_currency_v1';
export const RATES_CACHE_STORAGE_KEY = 'ibs_renovation_calc_rates_cache_v1';
