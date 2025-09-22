import { Fund, PerformanceSummary, SeriesDataPoint, DateRange, AutomationLead } from '@/types/fund';

export interface DataAdapter {
  listFunds(): Promise<Fund[]>;
  getSummaries(range: DateRange, params?: any): Promise<PerformanceSummary[]>;
  getSeries(fundId: string, rangeOrDates: DateRange | { start: string; end: string }): Promise<SeriesDataPoint[]>;
  savePreset(selection: string[]): Promise<void>;
  loadPreset(): Promise<string[] | null>;
  submitAutomationLead(payload: AutomationLead): Promise<void>;
}

// Files implementation using localStorage and mock data
class FilesAdapter implements DataAdapter {
  async listFunds(): Promise<Fund[]> {
    // Mock fund data for Indian mutual funds
    return [
      { id: 'sbi-bluechip', name: 'SBI Bluechip Fund', isin: 'INF200K01XL9' },
      { id: 'hdfc-top-100', name: 'HDFC Top 100 Fund', isin: 'INF179K01QL0' },
      { id: 'icici-focused-bluechip', name: 'ICICI Prudential Focused Bluechip', isin: 'INF109K01TM5' },
      { id: 'axis-bluechip', name: 'Axis Bluechip Fund', isin: 'INF846K01EW6' },
      { id: 'mirae-largecap', name: 'Mirae Asset Large Cap Fund', isin: 'INF769K01GS1' },
      { id: 'nippon-largecap', name: 'Nippon India Large Cap Fund', isin: 'INF204K01CL4' },
      { id: 'franklin-india-bluechip', name: 'Franklin India Bluechip Fund', isin: 'INF340K01DL9' },
      { id: 'kotak-bluechip', name: 'Kotak Bluechip Fund', isin: 'INF174K01FS9' },
      { id: 'dsp-top-100-equity', name: 'DSP Top 100 Equity Fund', isin: 'INF740K01DH9' },
      { id: 'uti-mastershare', name: 'UTI Mastershare Fund', isin: 'INF786K01BT5' },
    ];
  }

  async getSummaries(range: DateRange): Promise<PerformanceSummary[]> {
    const funds = await this.listFunds();
    return funds.map((fund, index) => ({
      fundId: fund.id,
      fundName: fund.name,
      signal: (['OVERWEIGHT', 'NEUTRAL', 'UNDERWEIGHT'] as const)[index % 3],
      xirrSip: 12 + Math.random() * 8, // 12-20%
      xirrSmart: 15 + Math.random() * 10, // 15-25%
      investedSip: 120000 + Math.random() * 80000, // 1.2L - 2L
      profitSip: 20000 + Math.random() * 40000, // 20K - 60K
      investedSmart: 120000 + Math.random() * 80000,
      profitSmart: 30000 + Math.random() * 50000, // 30K - 80K (typically higher)
    }));
  }

  async getSeries(fundId: string, rangeOrDates: DateRange | { start: string; end: string }): Promise<SeriesDataPoint[]> {
    // Mock series data - generate based on range
    const points = typeof rangeOrDates === 'string' ? this.getPointsForRange(rangeOrDates) : 365;
    const data: SeriesDataPoint[] = [];
    
    let baseNav = 45 + Math.random() * 20; // Starting NAV between 45-65
    
    for (let i = 0; i < points; i++) {
      const date = new Date();
      date.setDate(date.getDate() - (points - i));
      
      // Simulate NAV movement
      baseNav += (Math.random() - 0.45) * 0.5; // Slight upward bias
      
      // SIP points every 30 days, Smart points more strategically placed
      const sipPoints = i % 30 === 0 ? [baseNav] : undefined;
      const smartPoints = Math.random() < 0.1 ? [baseNav] : undefined; // 10% chance
      
      data.push({
        dt: date.toISOString().split('T')[0],
        nav: Math.round(baseNav * 100) / 100,
        sipPoints,
        smartPoints,
      });
    }
    
    return data;
  }

  private getPointsForRange(range: DateRange): number {
    switch (range) {
      case '6M': return 180;
      case '1Y': return 365;
      case '3Y': return 1095;
      case '5Y': return 1825;
      default: return 365;
    }
  }

  async savePreset(selection: string[]): Promise<void> {
    localStorage.setItem('rezz_preset', JSON.stringify(selection));
  }

  async loadPreset(): Promise<string[] | null> {
    const preset = localStorage.getItem('rezz_preset');
    return preset ? JSON.parse(preset) : null;
  }

  async submitAutomationLead(payload: AutomationLead): Promise<void> {
    // Store in localStorage for now
    const leads = JSON.parse(localStorage.getItem('rezz_leads') || '[]');
    leads.push({ ...payload, timestamp: Date.now() });
    localStorage.setItem('rezz_leads', JSON.stringify(leads));
  }
}

// Factory function
export function getDataAdapter(): DataAdapter {
  // For now, always return FilesAdapter
  // Later we can add: return new SupabaseAdapter();
  return new FilesAdapter();
}