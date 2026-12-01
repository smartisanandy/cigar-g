export type Region = "cuban" | "non-cuban" | "chinese";
export type Currency = "CNY" | "USD" | "EUR" | "CHF" | "GBP" | "HKD";
export type PricingMode = "domestic" | "import";
export type OutReason = "smoke" | "gift" | "transfer" | "loss";
export type MoveType = "in" | "smoke" | "gift" | "transfer" | "loss";
export type Pace = "slow" | "medium" | "fast";
export type RateSource = "live" | "fallback" | "manual";

export interface FlavorMatch {
  percent: number;
  verdict: string;
  resonance: string[];
  unique: string[];
  missed: string[];
  official: boolean;
  covered: string;
}

export interface Box {
  id: string;
  brand: string;
  model: string;
  region: Region;
  year: number | null;
  quantity: number;
  capacity: number;
  lotQuantity: number;
  purchaseDate: string;
  source: string;
  pricingMode: PricingMode;
  currency: Currency;
  originalPrice: number;
  exchangeRate: number;
  tariffRate: number;
  rateSource: RateSource;
  rateNote: string;
  totalCny: number;
  unitCostCny: number;
  skinId: string;
  createdAt: string;
}

export interface Movement {
  id: string;
  type: MoveType;
  boxId: string;
  brand: string;
  model: string;
  quantity: number;
  amountCny: number;
  date: string;
  origin?: boolean;
}

export interface Tasting {
  id: string;
  boxId: string;
  brand: string;
  model: string;
  region: Region;
  smokedAt: string;
  quantity: number;
  unitCostCny: number;
  amountCny: number;
  rating: number | null;
  notes: string;
  durationMin: number | null;
  pace: Pace | null;
  progress: number | null;
  match: FlavorMatch | null;
  via: "session" | "manual";
}

export interface Climate {
  temp: number;
  rh: number;
}

export interface VaultState {
  boxes: Box[];
  movements: Movement[];
  tastings: Tasting[];
  climate: Climate;
  hideEmpty: boolean;
  hintDismissed: boolean;
}

export interface Draft {
  brand: string;
  model: string;
  region: Region;
  year: string;
  quantity: string;
  capacity: string;
  purchaseDate: string;
  source: string;
  pricingMode: PricingMode;
  currency: Currency;
  originalPrice: string;
  exchangeRate: string;
  rateSource: RateSource;
  rateNote: string;
  tariffPercent: string;
}
