import { useEffect, useState } from 'react';
import { PerformanceSummary, DateRange } from '@/types/fund';
import { getDataAdapter } from '@/data/adapter';
import { Badge } from '@/components/ui/badge';

interface FundCardsListProps {
  selectedFunds: string[];
  dateRange: DateRange;
  focusedFundId: string | null;
  onFundFocus: (fundId: string) => void;
}

const FundCardsList = ({ selectedFunds, dateRange, focusedFundId, onFundFocus }: FundCardsListProps) => {
  const [summaries, setSummaries] = useState<PerformanceSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadSummaries = async () => {
      if (selectedFunds.length === 0) {
        setSummaries([]);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        const adapter = getDataAdapter();
        const allSummaries = await adapter.getSummaries(dateRange);
        const filteredSummaries = allSummaries.filter(s => 
          selectedFunds.includes(s.fundId)
        );
        setSummaries(filteredSummaries);
        
        // Auto-focus first fund if none focused
        if (!focusedFundId && filteredSummaries.length > 0) {
          onFundFocus(filteredSummaries[0].fundId);
        }
      } catch (err) {
        setError('Failed to load fund data');
        console.error('Error loading summaries:', err);
      } finally {
        setLoading(false);
      }
    };

    loadSummaries();
  }, [selectedFunds, dateRange, focusedFundId, onFundFocus]);

  const getSignalColor = (signal: string) => {
    switch (signal) {
      case 'OVERWEIGHT': return 'bg-signal-overweight text-white';
      case 'NEUTRAL': return 'bg-signal-neutral text-white';
      case 'UNDERWEIGHT': return 'bg-signal-underweight text-white';
      default: return 'bg-signal-neutral text-white';
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 mb-8">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="border border-border rounded p-4 animate-pulse">
            <div className="h-4 bg-hover rounded w-1/3 mb-2"></div>
            <div className="h-3 bg-hover rounded w-1/4 mb-4"></div>
            <div className="grid grid-cols-2 gap-4">
              <div className="h-3 bg-hover rounded"></div>
              <div className="h-3 bg-hover rounded"></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="border border-border rounded p-8 text-center mb-8">
        <p className="text-foreground">{error}</p>
      </div>
    );
  }

  if (summaries.length === 0) {
    return (
      <div className="border border-border rounded p-8 text-center mb-8">
        <p className="text-foreground">Select funds to see performance comparison</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 mb-8">
      {summaries.map((summary) => (
        <div
          key={summary.fundId}
          className={`border rounded p-4 cursor-pointer transition-colors ${
            focusedFundId === summary.fundId
              ? 'border-brand bg-brand/5'
              : 'border-border hover:bg-hover'
          }`}
          onClick={() => onFundFocus(summary.fundId)}
        >
          <div className="flex justify-between items-start mb-3">
            <h3 className="font-medium text-foreground">{summary.fundName}</h3>
            <Badge className={getSignalColor(summary.signal)}>
              {summary.signal}
            </Badge>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="text-sm text-foreground/70">SIP Strategy</div>
              <div className="text-sm">
                <span className="font-medium">XIRR:</span> {summary.xirrSip.toFixed(1)}%
              </div>
              <div className="text-sm">
                <span className="font-medium">Invested:</span> ₹{(summary.investedSip / 1000).toFixed(0)}K
              </div>
              <div className="text-sm">
                <span className="font-medium">Profit:</span> ₹{(summary.profitSip / 1000).toFixed(0)}K
              </div>
            </div>
            
            <div className="space-y-2">
              <div className="text-sm text-foreground/70">Smart Strategy</div>
              <div className="text-sm">
                <span className="font-medium">XIRR:</span> {summary.xirrSmart.toFixed(1)}%
              </div>
              <div className="text-sm">
                <span className="font-medium">Invested:</span> ₹{(summary.investedSmart / 1000).toFixed(0)}K
              </div>
              <div className="text-sm">
                <span className="font-medium">Profit:</span> ₹{(summary.profitSmart / 1000).toFixed(0)}K
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default FundCardsList;