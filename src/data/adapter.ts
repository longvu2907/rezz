import { supabase } from '@/lib/supabase';

// Global strategy name
const GLOBAL_STRATEGY_NAME = 'strategy0';

export async function listFundNames() {
  const { data, error } = await supabase.from('ui_fund_names').select('name').order('name');
  if (error && error.message?.includes('ui_fund_names')) {
    const alt = await supabase.from('ui_funds').select('name').order('name');
    if (alt.error) throw alt.error;
    return alt.data ?? [];
  }
  return data ?? [];
}

// getLatestSignal is intentionally unavailable
// export async function getLatestSignal(...) { /* not exposed */ }

export async function getSignalAtDate(scheme: string, dateISO: string) {
  const { data, error } = await supabase
    .from('ui_probabilities')
    .select('dt, p_cheap')
    .eq('scheme', scheme)
    .eq('strategy_name', GLOBAL_STRATEGY_NAME)
    .lte('dt', dateISO)
    .order('dt', { ascending: false })
    .limit(1);
  if (error) throw error;
  const row = data?.[0];
  return row ? { date: row.dt as string, value: row.p_cheap as number } : null;
}

export async function getPeriodStats(
  scheme: string,
  startISO: string,
  endISO: string
) {
  const { data, error } = await supabase
    .from('ui_period_stats')
    .select('start_date,end_date,base_xirr,smart_xirr,base_capital,smart_capital,avg_base_nav,avg_smart_nav,excess_xirr,period_window')
    .eq('scheme', scheme)
    .eq('strategy_name', GLOBAL_STRATEGY_NAME)
    .lte('start_date', startISO)
    .lte('end_date', endISO)
    .order('start_date', { ascending: false })
    .order('end_date', { ascending: false })
    .limit(1);
  if (error) throw error;
  return data?.[0] ?? null;
}

export async function getGraphs(
  scheme: string,
  startISO: string,
  endISO: string,
  kind = 'profit_bar'
) {
  const { data, error } = await supabase
    .from('ui_fund_graphs')
    .select('kind,url,start_date,end_date')
    .eq('scheme', scheme)
    .eq('strategy_name', GLOBAL_STRATEGY_NAME)
    .lte('start_date', startISO)
    .lte('end_date', endISO)
    .eq('kind', kind)
    .order('start_date', { ascending: false })
    .order('end_date', { ascending: false })
    .limit(1);
  if (error) throw error;
  return data?.[0] ?? null;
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
  strategyName = GLOBAL_STRATEGY_NAME,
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

export async function createPortfolio(name: string) {
  // Deprecated: use createPortfolioWithSchemes or createPortfolioWithSchemesJson instead
  throw new Error('createPortfolio(name) is deprecated. Use createPortfolioWithSchemes* instead.');
}

export async function getUserPortfolios() {
  const { data, error } = await supabase
    .from('ui_user_portfolios')
    .select('*');
  if (error) throw error;
  return data ?? [];
}

// Create portfolio (RPC) - array version
export async function createPortfolioWithSchemes(name: string, schemes: string[]) {
  const { data, error } = await supabase.rpc('create_portfolio_with_schemes', {
    p_name: name,
    p_schemes: schemes,
  });
  if (error) throw error;
  return data;
}

// Create portfolio (RPC) - JSON version
export async function createPortfolioWithSchemesJson(name: string, items: Array<{ scheme: string }>) {
  // Deprecated: prefer array-based createPortfolioWithSchemes
  throw new Error('createPortfolioWithSchemesJson is deprecated. Use createPortfolioWithSchemes instead.');
}

// Rename portfolio (RPC)
export async function renamePortfolio(portfolioId: string, newName: string) {
  const { data, error } = await supabase.rpc('rename_portfolio', {
    p_portfolio_id: portfolioId,
    p_new_name: newName,
  });
  if (error) throw error;
  return data;
}

// Replace portfolio contents (RPC) - array version
export async function replacePortfolioFundsByScheme(portfolioId: string, schemes: string[]) {
  const { data, error } = await supabase.rpc('replace_portfolio_funds_by_scheme', {
    p_portfolio_id: portfolioId,
    p_schemes: schemes,
  });
  if (error) throw error;
  return data;
}

// Replace portfolio contents (RPC) - JSON version
export async function replacePortfolioFundsJson(portfolioId: string, items: Array<{ scheme: string }>) {
  // Deprecated: prefer array-based replacePortfolioFundsByScheme
  throw new Error('replacePortfolioFundsJson is deprecated. Use replacePortfolioFundsByScheme instead.');
}

// Delete portfolio (cascade)
export async function deletePortfolio(portfolioId: string) {
  const { error } = await supabase
    .from('user_portfolios')
    .delete()
    .eq('id', portfolioId);
  if (error) throw error;
}

export async function addFundToPortfolio(portfolioId: string, fundName: string, weight = 1.0) {
  // Deprecated: use replacePortfolioFunds* RPCs to set full contents
  throw new Error('addFundToPortfolio is deprecated. Use replacePortfolioFunds* instead.');
}

export async function getPortfolioFunds(portfolioId: string) {
  // Deprecated: use getUserPortfolios() reading from 'ui_user_portfolios' (nested funds) instead
  throw new Error('getPortfolioFunds is deprecated. Use getUserPortfolios (ui_user_portfolios) instead.');
}

export async function removeFundFromPortfolio(portfolioId: string, fundName: string) {
  // Deprecated: replace portfolio contents via replacePortfolioFundsByScheme/replacePortfolioFundsJson instead
  throw new Error('removeFundFromPortfolio is deprecated. Use replacePortfolioFunds* instead.');
}
