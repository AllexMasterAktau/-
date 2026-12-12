export type Language = 'ru' | 'en';

export type CurrencyCode = 'KZT' | 'RUB' | 'USD';

export type ObjectType = 'new_build' | 'secondary' | 'house' | 'commercial';

export type RenovationFormat = 'cosmetic' | 'capital' | 'designer';

export type ActiveTab = 'params' | 'estimate' | 'risks' | 'quote' | 'settings';

export type RiskSeverity = 'high' | 'medium' | 'low';

export type RateMode = 'auto' | 'manual';

export type RateSource = 'api' | 'cache' | 'fallback' | 'manual';

export interface CalculatorInput {
  objectType: ObjectType;
  area: number; // 15..500 m²
  ceilingHeight: number; // 2.2..5.0 m
  format: RenovationFormat;
  bathrooms: number; // 1, 2, 3 (3 means 3+)
  demolition: boolean;
  wasteRemoval: boolean;
  materialDelivery: boolean;
}

export interface FormatRateConfig {
  laborPerSqmKzt: number;
  materialsPerSqmKzt: number;
}

export interface ExchangeRatesConfig {
  mode: RateMode;
  usdToKzt: number; // active rate: 1 USD in KZT
  usdToRub: number; // active rate: 1 USD in RUB
  autoUsdToKzt: number; // last auto/cached rate
  autoUsdToRub: number; // last auto/cached rate
  lastUpdatedAt: number | null;
  source: RateSource;
}

export interface ContractorSettings {
  ratesByFormat: Record<RenovationFormat, FormatRateConfig>;
  objectMultipliers: Record<ObjectType, number>;
  exchangeRates: ExchangeRatesConfig;
  extras: {
    bathroomBaseKzt: number;
    demolitionPerSqmKzt: number;
    wasteRemovalFixedKzt: number;
    wasteRemovalPerSqmKzt: number;
    deliveryPercentOfMaterials: number;
  };
  contacts: {
    whatsappPhone: string;
    telegramUrl: string;
  };
}

export interface WorkVolumes {
  floorArea: number;
  ceilingArea: number;
  wallArea: number;
  wetZoneArea: number;
  totalSurfaceVolume: number;
  effectiveArea: number;
  heightFactor: number;
  objectFactor: number;
}

export interface EstimateResult {
  currency: CurrencyCode;
  volumes: WorkVolumes;
  laborCost: number;
  materialsCost: number;
  optionsAndLogisticsCost: number;
  baseTotal: number;
  minTotal: number;
  maxTotal: number;
  pricePerSqmAvg: number;
  daysMin: number;
  daysMax: number;
  shares: {
    laborPct: number;
    materialsPct: number;
    optionsPct: number;
  };
}

export interface RiskItem {
  id: string;
  severity: RiskSeverity;
  title: string;
  description: string;
  budgetImpact: string;
  scheduleImpact: string;
  mitigation: string;
}

export interface QuoteForm {
  name: string;
  city: string;
  comment: string;
}
