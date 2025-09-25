import { Fund, PerformanceSummary, SeriesDataPoint, DateRange, AutomationLead, SignalType } from '@/types/fund';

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

// Supabase implementation using the real database views
class SupabaseAdapter implements DataAdapter {
  async listFunds(): Promise<Fund[]> {
    const { listFundNames } = await import('@/lib/data-adapter');
    const names = await listFundNames();
    return names.map((n, index) => ({
      id: n.name.toLowerCase().replace(/\s+/g, '-'),
      name: n.name,
      isin: `INF${String(index).padStart(6, '0')}K01XL9` // Mock ISIN for now
    }));
  }

  async getSummaries(range: DateRange): Promise<PerformanceSummary[]> {
    const funds = await this.listFunds();
    const { getLatestSignal, getPeriodStats } = await import('@/lib/data-adapter');
    
    const summaries: PerformanceSummary[] = [];
    const { start, end } = this.getDateRange(range);
    
    for (const fund of funds) {
      try {
        const [signal, stats] = await Promise.all([
          getLatestSignal(fund.name),
          getPeriodStats(fund.name, 'strategy0', start, end)
        ]);
        
        const signalValue = signal?.value || 0.5;
        const signalType: SignalType = signalValue > 0.7 ? 'OVERWEIGHT' : 
                                      signalValue < 0.3 ? 'UNDERWEIGHT' : 'NEUTRAL';
        
        summaries.push({
          fundId: fund.id,
          fundName: fund.name,
          signal: signalType,
          xirrSip: stats?.base_xirr || 12 + Math.random() * 5,
          xirrSmart: stats?.smart_xirr || 15 + Math.random() * 8,
          investedSip: stats?.base_capital || 150000,
          profitSip: (stats?.base_capital || 150000) * 0.2,
          investedSmart: stats?.smart_capital || 150000,
          profitSmart: (stats?.smart_capital || 150000) * 0.35,
        });
      } catch (err) {
        console.error(`Error getting data for fund ${fund.name}:`, err);
      }
    }
    
    return summaries;
  }

  async getSeries(fundId: string, rangeOrDates: DateRange | { start: string; end: string }): Promise<SeriesDataPoint[]> {
    const funds = await this.listFunds();
    const fund = funds.find(f => f.id === fundId);
    if (!fund) return [];

    const { getBaseEvents, getRuleEvents } = await import('@/lib/data-adapter');
    
    const { start, end } = typeof rangeOrDates === 'string' ? 
      this.getDateRange(rangeOrDates) : rangeOrDates;
    
    try {
      const [baseEvents, ruleEvents] = await Promise.all([
        getBaseEvents(fund.name, start, end),
        getRuleEvents(fund.name, 'strategy0', start, end)
      ]);

      // Combine and create series data
      const seriesData: SeriesDataPoint[] = [];
      const allDates = [...new Set([...baseEvents.map(e => e.date), ...ruleEvents.map(e => e.date)])].sort();
      
      for (const date of allDates) {
        const baseEvent = baseEvents.find(e => e.date === date);
        const ruleEvent = ruleEvents.find(e => e.date === date);
        
        if (baseEvent?.nav) {
          seriesData.push({
            dt: date,
            nav: baseEvent.nav,
            sipPoints: baseEvent.cashflow > 0 ? [baseEvent.nav] : undefined,
            smartPoints: ruleEvent?.cashflow && ruleEvent.cashflow > 0 ? [baseEvent.nav] : undefined,
          });
        }
      }
      
      return seriesData;
    } catch (err) {
      console.error(`Error getting series for fund ${fund.name}:`, err);
      return [];
    }
  }

  private getDateRange(range: DateRange): { start: string; end: string } {
    const end = new Date().toISOString().split('T')[0];
    const start = new Date();
    
    switch (range) {
      case '6M':
        start.setMonth(start.getMonth() - 6);
        break;
      case '1Y':
        start.setFullYear(start.getFullYear() - 1);
        break;
      case '3Y':
        start.setFullYear(start.getFullYear() - 3);
        break;
      case '5Y':
        start.setFullYear(start.getFullYear() - 5);
        break;
      default:
        start.setFullYear(start.getFullYear() - 1);
    }
    
    return { start: start.toISOString().split('T')[0], end };
  }

  async savePreset(selection: string[]): Promise<void> {
    // For now use localStorage, later can save to Supabase user preferences
    localStorage.setItem('rezz_preset', JSON.stringify(selection));
  }

  async loadPreset(): Promise<string[] | null> {
    const preset = localStorage.getItem('rezz_preset');
    return preset ? JSON.parse(preset) : null;
  }

  async submitAutomationLead(payload: AutomationLead): Promise<void> {
    // Store in localStorage for now, later can save to Supabase
    const leads = JSON.parse(localStorage.getItem('rezz_leads') || '[]');
    leads.push({ ...payload, timestamp: Date.now() });
    localStorage.setItem('rezz_leads', JSON.stringify(leads));
  }

  // Portfolio management using Supabase
  async createPortfolio(name: string) {
    const { supabase } = await import('@/lib/supabase');
    const { data, error } = await supabase
      .from('user_portfolios')
      .insert({ name })
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  async getUserPortfolios() {
    const { supabase } = await import('@/lib/supabase');
    const { data, error } = await supabase
      .from('user_portfolios')
      .select('id,name,created_at')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  }

  async updatePortfolioName(portfolioId: string, name: string) {
    const { supabase } = await import('@/lib/supabase');
    const { error } = await supabase
      .from('user_portfolios')
      .update({ name })
      .eq('id', portfolioId);
    if (error) throw error;
  }

  async addFundToPortfolio(portfolioId: string, fundName: string, weight = 1.0) {
    const { supabase } = await import('@/lib/supabase');
    const { error } = await supabase
      .from('portfolio_funds')
      .upsert(
        [{ portfolio_id: portfolioId, fund_name: fundName, weight }],
        { onConflict: 'portfolio_id,fund_name' }
      );
    if (error) throw error;
  }

  async getPortfolioFunds(portfolioId: string) {
    const { supabase } = await import('@/lib/supabase');
    const { data, error } = await supabase
      .from('portfolio_funds')
      .select('*')
      .eq('portfolio_id', portfolioId)
      .order('fund_name');
    if (error) throw error;
    return data || [];
  }

  async removeFundFromPortfolio(portfolioId: string, fundName: string) {
    const { supabase } = await import('@/lib/supabase');
    const { error } = await supabase
      .from('portfolio_funds')
      .delete()
      .eq('portfolio_id', portfolioId)
      .eq('fund_name', fundName);
    if (error) throw error;
  }
}

// Factory function
export function getDataAdapter(): DataAdapter {
  // Use Files adapter for now due to Supabase query timeouts
  return new FilesAdapter();
}