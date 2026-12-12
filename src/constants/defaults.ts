import type { CalculatorInput, ContractorSettings, CurrencyCode } from '../types/calculator';

export const AREA_MIN = 15;
export const AREA_MAX = 500;
export const HEIGHT_MIN = 2.2;
export const HEIGHT_MAX = 5.0;
export const BASE_CEILING_HEIGHT = 2.7;

export const CEILING_PRESETS = [2.5, 2.7, 3.0, 3.3, 3.6] as const;

export const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = {
  KZT: '₸',
  RUB: '₽',
  USD: '$',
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
  currencyRatesKzt: {
    RUB: 5.2,
    USD: 500,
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
};

export const SETTINGS_STORAGE_KEY = 'ibs_renovation_calc_settings_v1';
export const INPUT_STORAGE_KEY = 'ibs_renovation_calc_input_v1';
