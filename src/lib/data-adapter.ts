import { supabase } from './supabase';

export async function listFundNames() {
  // try ui_fund_names first, then ui_funds, finally fallback to main funds table
  const { data: namesData, error: namesError } = await supabase.from('ui_fund_names').select('name').order('name');
  if (!namesError && namesData) {
    return namesData;
  }
  
  const { data: uiFundsData, error: uiFundsError } = await supabase.from('ui_funds').select('name').order('name');
  if (!uiFundsError && uiFundsData) {
    return uiFundsData;
  }
  
  // fallback to main funds table
  const { data: fundsData, error: fundsError } = await supabase.from('funds').select('name').order('name');
  if (fundsError) throw fundsError;
  return fundsData ?? [];
}

export async function getLatestSignal(scheme: string, strategyName = 'strategy0') {
  const { data, error } = await supabase
    .from('ui_latest_probability')
    .select('prob_date, p_cheap')
    .eq('scheme', scheme)
    .eq('strategy_name', strategyName)
    .limit(1);
  if (error) throw error;
  const row = data?.[0];
  return row ? { date: row.prob_date as string, value: row.p_cheap as number } : null;
}

export async function getSignalAtDate(scheme: string, strategyName: string, dateISO: string) {
  const { data, error } = await supabase
    .from('ui_probabilities')
    .select('dt, p_cheap')
    .eq('scheme', scheme)
    .eq('strategy_name', strategyName)
    .eq('dt', dateISO)
    .limit(1);
  if (error) throw error;
  const row = data?.[0];
  return row ? { date: row.dt as string, value: row.p_cheap as number } : null;
}

export async function getPeriodStats(
  scheme: string,
  strategyName = 'strategy0',
  startISO: string,
  endISO: string
) {
  const { data, error } = await supabase
    .from('ui_period_stats')
    .select('start_date,end_date,base_xirr,smart_xirr,base_capital,smart_capital,avg_base_nav,avg_smart_nav,excess_xirr,period_window')
    .eq('scheme', scheme)
    .eq('strategy_name', strategyName)
    .eq('start_date', startISO)
    .eq('end_date', endISO)
    .limit(1);
  if (error) throw error;
  return data?.[0] ?? null;
}

export async function getGraphs(
  scheme: string,
  strategyName = 'strategy0',
  startISO: string,
  endISO: string
) {
  const { data, error } = await supabase
    .from('ui_fund_graphs')
    .select('kind,url,start_date,end_date')
    .eq('scheme', scheme)
    .eq('strategy_name', strategyName)
    .eq('start_date', startISO)
    .eq('end_date', endISO);
  if (error) throw error;
  return data ?? [];
}

export async function getBaseEvents(scheme: string, startISO: string, endISO: string) {
  const { data, error } = await supabase
    .from('ui_base_cashflows')
    .select('dt, nav, cashflow')
    .eq('scheme', scheme)
    .gte('dt', startISO)
    .lte('dt', endISO)
    .order('dt', { ascending: true });
  if (error) throw error;
  return (data ?? []).map(r => ({ date: r.dt as string, nav: r.nav as number | null, cashflow: r.cashflow as number }));
}

export async function getRuleEvents(
  scheme: string,
  strategyName = 'strategy0',
  startISO: string,
  endISO: string
) {
  const { data, error } = await supabase
    .from('ui_rule_cashflows')
    .select('dt, nav, cashflow')
    .eq('scheme', scheme)
    .eq('strategy_name', strategyName)
    .gte('dt', startISO)
    .lte('dt', endISO)
    .order('dt', { ascending: true });
  if (error) throw error;
  return (data ?? []).map(r => ({ date: r.dt as string, nav: r.nav as number | null, cashflow: r.cashflow as number }));
}

// Portfolio functions (for user fund selections)
export async function createPortfolio(name: string) {
  const { data, error } = await supabase
    .from('user_portfolios')
    .insert({ name, user_id: (await supabase.auth.getUser()).data.user?.id })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function getUserPortfolios() {
  const { data, error } = await supabase
    .from('user_portfolios')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function addFundToPortfolio(portfolioId: string, fundName: string, weight = 1.0) {
  const { data, error } = await supabase
    .from('portfolio_funds')
    .insert({ portfolio_id: portfolioId, fund_name: fundName, weight })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function getPortfolioFunds(portfolioId: string) {
  const { data, error } = await supabase
    .from('portfolio_funds')
    .select('*')
    .eq('portfolio_id', portfolioId)
    .order('fund_name');
  if (error) throw error;
  return data ?? [];
}

export async function removeFundFromPortfolio(portfolioId: string, fundName: string) {
  const { error } = await supabase
    .from('portfolio_funds')
    .delete()
    .eq('portfolio_id', portfolioId)
    .eq('fund_name', fundName);
  if (error) throw error;
}