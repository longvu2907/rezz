import { useEffect, useState } from 'react';
import { SeriesDataPoint, DateRange } from '@/types/fund';
import { getDataAdapter } from '@/data/adapter';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ScatterChart, Scatter } from 'recharts';

interface ChartsProps {
  focusedFundId: string | null;
  dateRange: DateRange;
}

const Charts = ({ focusedFundId, dateRange }: ChartsProps) => {
  const [seriesData, setSeriesData] = useState<SeriesDataPoint[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadSeriesData = async () => {
      if (!focusedFundId) {
        setSeriesData([]);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        const adapter = getDataAdapter();
        const data = await adapter.getSeries(focusedFundId, dateRange);
        setSeriesData(data);
      } catch (err) {
        setError('Failed to load chart data');
        console.error('Error loading series data:', err);
      } finally {
        setLoading(false);
      }
    };

    loadSeriesData();
  }, [focusedFundId, dateRange]);

  if (!focusedFundId) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="border border-border rounded p-8 text-center">
          <p className="text-foreground">Select a fund to view performance charts</p>
        </div>
        <div className="border border-border rounded p-8 text-center">
          <p className="text-foreground">Select a fund to view NAV trends</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="border border-border rounded p-4">
          <div className="h-64 bg-hover rounded animate-pulse"></div>
        </div>
        <div className="border border-border rounded p-4">
          <div className="h-64 bg-hover rounded animate-pulse"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="border border-border rounded p-8 text-center">
          <p className="text-foreground">{error}</p>
        </div>
        <div className="border border-border rounded p-8 text-center">
          <p className="text-foreground">{error}</p>
        </div>
      </div>
    );
  }

  // Prepare bar chart data - simplified to show invested vs profit
  const barData = [
    {
      name: 'SIP',
      invested: 150000,
      profit: 45000,
    },
    {
      name: 'Smart',
      invested: 150000,
      profit: 65000,
    },
  ];

  // Prepare line chart data with investment points
  const lineData = seriesData.map((point, index) => ({
    date: point.dt,
    nav: point.nav,
    index,
  }));

  const sipPoints = seriesData
    .map((point, index) => ({ x: index, y: point.nav, hasSip: point.sipPoints?.length || 0 }))
    .filter(p => p.hasSip > 0);

  const smartPoints = seriesData
    .map((point, index) => ({ x: index, y: point.nav, hasSmart: point.smartPoints?.length || 0 }))
    .filter(p => p.hasSmart > 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
      {/* Bar Chart: Invested vs Profit */}
      <div className="border border-border rounded p-4">
        <h3 className="text-lg font-medium text-foreground mb-4">Invested vs Profit</h3>
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={barData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
            <XAxis dataKey="name" stroke="#000" />
            <YAxis stroke="#000" />
            <Tooltip 
              formatter={(value: number) => [`₹${(value/1000).toFixed(0)}K`, '']}
              labelStyle={{ color: '#000' }}
              contentStyle={{ border: '1px solid #E5E7EB', backgroundColor: '#fff' }}
            />
            <Bar dataKey="invested" fill="#000" name="Invested" />
            <Bar dataKey="profit" fill="#2E7D32" name="Profit" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Line Chart: NAV with Investment Points */}
      <div className="border border-border rounded p-4">
        <h3 className="text-lg font-medium text-foreground mb-4">NAV Trend with Investment Points</h3>
        <ResponsiveContainer width="100%" height={250}>
          <LineChart data={lineData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
            <XAxis 
              dataKey="index" 
              stroke="#000"
              tick={false}
            />
            <YAxis stroke="#000" />
            <Tooltip 
              formatter={(value: number) => [`₹${value.toFixed(2)}`, 'NAV']}
              labelFormatter={(index: number) => seriesData[index]?.dt || ''}
              labelStyle={{ color: '#000' }}
              contentStyle={{ border: '1px solid #E5E7EB', backgroundColor: '#fff' }}
            />
            <Line 
              type="monotone" 
              dataKey="nav" 
              stroke="#000" 
              strokeWidth={2}
              dot={false}
              name="NAV"
            />
            {/* SIP points overlay would need custom component */}
            {/* Smart points overlay would need custom component */}
          </LineChart>
        </ResponsiveContainer>
        <div className="flex justify-center gap-4 mt-2 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 border-2 border-black rounded-full bg-white"></div>
            <span className="text-foreground">SIP Investments</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-brand transform rotate-45"></div>
            <span className="text-foreground">Smart Investments</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Charts;