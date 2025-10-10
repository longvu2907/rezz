export interface Fund {
  id?: string;
  name: string;
  isin?: string;
}

export type SignalType = 'UNDERWEIGHT' | 'NEUTRAL' | 'OVERWEIGHT';

export interface PerformanceSummary {
  fundId: string;
  fundName: string;
  signal: SignalType;
  xirrSip: number;
  xirrSmart: number;
  investedSip: number;
  profitSip: number;
  investedSmart: number;
  profitSmart: number;
}

export interface SeriesDataPoint {
  dt: string;
  nav: number;
  sipPoints?: number[];
  smartPoints?: number[];
}

export type DateRange = '3M' | '6M' | '1Y' | '3Y' | '5Y' | 'CUSTOM';

export interface AutomationLead {
  amountRange: [number, number];
  funds: string[];
  method: string;
}
