import { useEffect, useMemo, useState } from 'react';
import {
  listFundNames, getLatestSignal, getPeriodStats, getGraphs, getBaseEvents, getRuleEvents
} from '@/lib/data-adapter';

const DEFAULT_STRATEGY = 'strategy0';

const Dashboard = () => {
  const [funds, setFunds] = useState<string[]>([]);
  const [scheme, setScheme] = useState('');
  const [strategy, setStrategy] = useState(DEFAULT_STRATEGY);
  const [startISO, setStartISO] = useState('2024-01-01');
  const [endISO, setEndISO] = useState('2024-12-31');
  const [loading, setLoading] = useState(false);

  const [signal, setSignal] = useState<{ date?: string; value?: number } | null>(null);
  const [stats, setStats] = useState<any>(null);
  const [graphs, setGraphs] = useState<any[]>([]);
  const [baseEvents, setBaseEvents] = useState<any[]>([]);
  const [ruleEvents, setRuleEvents] = useState<any[]>([]);
  const canQuery = useMemo(() => scheme && startISO && endISO, [scheme, startISO, endISO]);

  useEffect(() => {
    (async () => {
      const names = await listFundNames();
      const list = names.map(n => n.name);
      setFunds(list);
      if (list.length) setScheme(list[0]);
    })();
  }, []);

  async function loadAll() {
    if (!canQuery) return;
    setLoading(true);
    try {
      const [sig, pstats, g, be, re] = await Promise.all([
        getLatestSignal(scheme, strategy),
        getPeriodStats(scheme, strategy, startISO, endISO),
        getGraphs(scheme, strategy, startISO, endISO),
        getBaseEvents(scheme, startISO, endISO),
        getRuleEvents(scheme, strategy, startISO, endISO),
      ]);
      setSignal(sig);
      setStats(pstats);
      setGraphs(g);
      setBaseEvents(be);
      setRuleEvents(re);
    } finally { setLoading(false); }
  }

  useEffect(() => { loadAll(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [scheme, strategy]);

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto p-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-brand mb-2">Rezz</h1>
          <p className="text-foreground/70">
            Smart mutual fund performance analysis and automation
          </p>
        </div>

        {/* Controls */}
        <div className="grid gap-3 md:grid-cols-3 mb-8">
          <div className="flex items-center gap-2">
            <label className="text-sm w-24">Fund</label>
            <select className="border border-border rounded p-2 flex-1 bg-background text-foreground" value={scheme} onChange={e => setScheme(e.target.value)}>
              {funds.map(n => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm w-24">Strategy</label>
            <select className="border border-border rounded p-2 flex-1 bg-background text-foreground" value={strategy} onChange={e => setStrategy(e.target.value)}>
              <option value="strategy0">strategy0</option>
              <option value="baseline">baseline</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm w-24">Range</label>
            <input className="border border-border rounded p-2 flex-1 bg-background text-foreground" type="date" value={startISO} onChange={e => setStartISO(e.target.value)} />
            <input className="border border-border rounded p-2 flex-1 bg-background text-foreground" type="date" value={endISO} onChange={e => setEndISO(e.target.value)} />
            <button className="border border-border rounded px-3 py-2 bg-background hover:bg-muted text-foreground" onClick={loadAll}>Apply</button>
          </div>
        </div>

        {loading && <div className="text-sm mb-8 text-muted-foreground">Loading…</div>}

        {!loading && canQuery && (
          <>
            {/* Top cards */}
            <div className="grid gap-3 md:grid-cols-3 mb-8">
              <div className="border border-border p-4 rounded-lg bg-card">
                <div className="text-xs text-muted-foreground">Current Signal (p_cheap)</div>
                <div className="text-2xl font-semibold text-foreground">{signal?.value?.toFixed(3) ?? '—'}</div>
                <div className="text-xs text-muted-foreground">{signal?.date ?? ''}</div>
              </div>
              <div className="border border-border p-4 rounded-lg bg-card">
                <div className="text-xs text-muted-foreground">Smart XIRR</div>
                <div className="text-2xl font-semibold text-brand">{stats?.smart_xirr ?? '—'}</div>
                <div className="text-xs text-muted-foreground">Capital: {stats?.smart_capital ?? '—'}</div>
                <div className="text-xs text-muted-foreground">Avg NAV: {stats?.avg_smart_nav ?? '—'}</div>
              </div>
              <div className="border border-border p-4 rounded-lg bg-card">
                <div className="text-xs text-muted-foreground">Base XIRR</div>
                <div className="text-2xl font-semibold text-foreground">{stats?.base_xirr ?? '—'}</div>
                <div className="text-xs text-muted-foreground">Capital: {stats?.base_capital ?? '—'}</div>
                <div className="text-xs text-muted-foreground">Avg NAV: {stats?.avg_base_nav ?? '—'}</div>
              </div>
            </div>

            {/* Graphs */}
            <div className="grid gap-6 md:grid-cols-2 mb-8">
              {graphs.find(g => g.kind === 'profit_bar') && (
                <div className="border border-border p-4 rounded-lg bg-card">
                  <div className="text-sm font-medium mb-3 text-foreground">Investment Profit</div>
                  <img src={graphs.find(g => g.kind === 'profit_bar')!.url} alt="profit" className="w-full rounded" />
                </div>
              )}
              {graphs.find(g => g.kind === 'nav_with_points') && (
                <div className="border border-border p-4 rounded-lg bg-card">
                  <div className="text-sm font-medium mb-3 text-foreground">NAV Line</div>
                  <img src={graphs.find(g => g.kind === 'nav_with_points')!.url} alt="nav" className="w-full rounded" />
                </div>
              )}
            </div>

            {/* Event tables */}
            <div className="grid gap-6 md:grid-cols-2">
              <div className="border border-border p-4 rounded-lg bg-card">
                <div className="font-medium mb-3 text-foreground">Base investments</div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left py-2 text-muted-foreground">Date</th>
                        <th className="text-right py-2 text-muted-foreground">NAV</th>
                        <th className="text-right py-2 text-muted-foreground">Cashflow</th>
                      </tr>
                    </thead>
                    <tbody>
                      {baseEvents.map((r, i) => (
                        <tr key={i} className="border-b border-border/50">
                          <td className="py-2 text-foreground">{r.date}</td>
                          <td className="text-right py-2 text-foreground">{r.nav ?? '—'}</td>
                          <td className="text-right py-2 text-foreground">{r.cashflow}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="border border-border p-4 rounded-lg bg-card">
                <div className="font-medium mb-3 text-foreground">Smart investments</div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left py-2 text-muted-foreground">Date</th>
                        <th className="text-right py-2 text-muted-foreground">NAV</th>
                        <th className="text-right py-2 text-muted-foreground">Cashflow</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ruleEvents.map((r, i) => (
                        <tr key={i} className="border-b border-border/50">
                          <td className="py-2 text-foreground">{r.date}</td>
                          <td className="text-right py-2 text-foreground">{r.nav ?? '—'}</td>
                          <td className="text-right py-2 text-foreground">{r.cashflow}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Dashboard;