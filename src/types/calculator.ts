export type Language = 'ru' | 'en';

export type CurrencyCode = 'KZT' | 'RUB';

export type ObjectType = 'new_build' | 'secondary' | 'house' | 'commercial';

export type RenovationFormat = 'cosmetic' | 'capital' | 'designer';

export type CalculatorMode = 'express' | 'detailed';

export type ActiveTab = 'params' | 'estimate' | 'risks' | 'quote' | 'settings';

export type RiskSeverity = 'high' | 'medium' | 'low';

export type RateMode = 'auto' | 'manual';

export type RateSource = 'api' | 'cache' | 'fallback' | 'manual';

export type ServiceUnit = 'sqm' | 'lm' | 'pcs' | 'fixed';

export type ServiceCategory =
  | 'door'
  | 'room_floor'
  | 'room_wall'
  | 'room_ceiling'
  | 'electrical_points'
  | 'electrical_linear'
  | 'plumbing'
  | 'heating';

export interface ServiceCatalogItem {
  id: string;
  category: ServiceCategory;
  nameRu: string;
  nameEn: string;
  unit: ServiceUnit;
  priceKzt: number;
  visible: boolean;
  isCustom?: boolean;
  subtype?: string;
}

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
  serviceCatalog: ServiceCatalogItem[];
}

// --- Detailed Calculator Types (Sections A - E) ---

export type RoomKind = 'corridor' | 'bathroom' | 'room' | 'kitchen' | 'balcony';

export interface DoorLineState {
  id: string;
  enabled: boolean;
  serviceId: string;
  customName: string | null;
  customPriceKzt: number | null;
}

export interface RoomSurfaceInput {
  area: number;
  serviceId: string;
  customName: string | null;
  customPriceKzt: number | null;
}

export interface RoomInput {
  id: string;
  kind: RoomKind;
  customTitle: string | null;
  isRemovable: boolean;
  ceilingHeight: number;
  floor: RoomSurfaceInput;
  wall: RoomSurfaceInput;
  ceiling: RoomSurfaceInput;
}

export interface CatalogItemUsage {
  quantity: number;
  customName: string | null;
  customPriceKzt: number | null;
}

export interface DetailedCalculatorInput {
  doorItems: DoorLineState[];
  rooms: RoomInput[];
  itemUsageByServiceId: Record<string, CatalogItemUsage>;
}

export interface DetailedLineComputed {
  id: string;
  name: string;
  unit: ServiceUnit;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface DetailedRoomComputed {
  id: string;
  kind: RoomKind;
  title: string;
  ceilingHeight: number;
  floor: DetailedLineComputed;
  wall: DetailedLineComputed;
  ceiling: DetailedLineComputed;
  subtotal: number;
}

export interface DetailedSectionSummary {
  key:
    | 'door'
    | 'rooms'
    | 'electrical_points'
    | 'electrical_linear'
    | 'plumbing'
    | 'heating';
  subtotal: number;
  itemsCount: number;
  sharePct: number;
}

export interface DetailedEstimateResult {
  currency: CurrencyCode;
  doorLines: DetailedLineComputed[];
  doorSubtotal: number;
  rooms: DetailedRoomComputed[];
  roomsSubtotal: number;
  electricalPoints: DetailedLineComputed[];
  electricalPointsSubtotal: number;
  electricalLinear: DetailedLineComputed[];
  electricalLinearSubtotal: number;
  plumbing: DetailedLineComputed[];
  plumbingSubtotal: number;
  heating: DetailedLineComputed[];
  heatingSubtotal: number;
  grandTotal: number;
  totalFloorArea: number;
  totalWallArea: number;
  totalCeilingArea: number;
  sections: DetailedSectionSummary[];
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
