import { useEffect, useState } from 'react';
import { PerformanceSummary, DateRange } from '@/types/fund';
import { getDataAdapter } from '@/data/adapter';
import { Badge } from '@/components/ui/badge';
import { getSignalAtDate, getPeriodStats, getGraphs } from '@/lib/data-adapter';

interface FundCardsListProps {
  selectedFunds: string[];
  dateRange: DateRange;
  focusedFundId: string | null;
  onFundFocus: (fundId: string) => void;
}

interface FundCardData {
  fundName: string;
  signal: number;
  stats: any;
  graphUrl: string | null;
}

const FundCardsList = ({ selectedFunds, dateRange, focusedFundId, onFundFocus }: FundCardsListProps) => {
  const [fundCards, setFundCards] = useState<FundCardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [enlargedGraph, setEnlargedGraph] = useState<string | null>(null);

  useEffect(() => {
    const loadFundCards = async () => {
      if (selectedFunds.length === 0) {
        setFundCards([]);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        
        // Get date range for API calls
        const endDate = new Date().toISOString().split('T')[0];
        const startDate = new Date();
        switch (dateRange) {
          case '6M':
            startDate.setMonth(startDate.getMonth() - 6);
            break;
          case '1Y':
            startDate.setFullYear(startDate.getFullYear() - 1);
            break;
          case '3Y':
            startDate.setFullYear(startDate.getFullYear() - 3);
            break;
          case '5Y':
            startDate.setFullYear(startDate.getFullYear() - 5);
            break;
        }
        const startDateISO = startDate.toISOString().split('T')[0];

        const cardData: FundCardData[] = [];
        
        for (const fundName of selectedFunds) {
          try {
            const [signal, stats, graphs] = await Promise.all([
              getSignalAtDate(fundName, 'strategy0', endDate),
              getPeriodStats(fundName, 'strategy0', startDateISO, endDate),
              getGraphs(fundName, 'strategy0', startDateISO, endDate)
            ]);
            
            const profitGraph = graphs.find(g => g.kind === 'profit_bar');
            
            cardData.push({
              fundName,
              signal: signal?.value || 0.5,
              stats,
              graphUrl: profitGraph?.url || null
            });
          } catch (err) {
            console.error(`Error loading data for ${fundName}:`, err);
          }
        }
        
        setFundCards(cardData);
        
        // Auto-focus first fund if none focused
        if (!focusedFundId && cardData.length > 0) {
          onFundFocus(cardData[0].fundName);
        }
      } catch (err) {
        setError('Failed to load fund data');
        console.error('Error loading fund cards:', err);
      } finally {
        setLoading(false);
      }
    };

    loadFundCards();
  }, [selectedFunds, dateRange, focusedFundId, onFundFocus]);

  const getSignalColor = (signal: number) => {
    return signal >= 0.5 ? 'bg-brand text-white' : 'bg-signal-underweight text-white';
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

  if (fundCards.length === 0) {
    return (
      <div className="border border-border rounded p-8 text-center mb-8">
        <p className="text-foreground">Select funds to see performance comparison</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 mb-8">
      {fundCards.map((card) => (
        <div key={card.fundName}>
          <div
            className={`border rounded p-4 cursor-pointer transition-colors ${
              focusedFundId === card.fundName
                ? 'border-brand bg-brand/5'
                : 'border-border hover:bg-hover'
            }`}
            onClick={() => onFundFocus(card.fundName)}
          >
            <div className="flex justify-between items-start mb-3">
              <h3 className="font-medium text-foreground">{card.fundName}</h3>
              <Badge className={getSignalColor(card.signal)}>
                <span className="font-bold">{card.signal.toFixed(3)}</span>
              </Badge>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <div className="text-sm text-foreground/70">SIP Strategy</div>
                <div className="text-sm">
                  <span className="font-medium">XIRR:</span> {card.stats?.base_xirr?.toFixed(1) || 'N/A'}%
                </div>
                <div className="text-sm">
                  <span className="font-medium">Capital:</span> ₹{card.stats?.base_capital ? (card.stats.base_capital / 1000).toFixed(0) + 'K' : 'N/A'}
                </div>
                <div className="text-sm">
                  <span className="font-medium">Avg NAV:</span> ₹{card.stats?.avg_base_nav?.toFixed(2) || 'N/A'}
                </div>
              </div>
              
              <div className="space-y-2">
                <div className="text-sm text-foreground/70">Smart Strategy</div>
                <div className="text-sm">
                  <span className="font-medium">XIRR:</span> {card.stats?.smart_xirr?.toFixed(1) || 'N/A'}%
                </div>
                <div className="text-sm">
                  <span className="font-medium">Capital:</span> ₹{card.stats?.smart_capital ? (card.stats.smart_capital / 1000).toFixed(0) + 'K' : 'N/A'}
                </div>
                <div className="text-sm">
                  <span className="font-medium">Avg NAV:</span> ₹{card.stats?.avg_smart_nav?.toFixed(2) || 'N/A'}
                </div>
              </div>

              {card.graphUrl && (
                <div className="flex items-center justify-center">
                  <img 
                    src={card.graphUrl} 
                    alt="Investment Profit Graph"
                    className="max-w-full h-24 object-contain cursor-pointer hover:opacity-80"
                    onClick={(e) => {
                      e.stopPropagation();
                      setEnlargedGraph(enlargedGraph === card.graphUrl ? null : card.graphUrl);
                    }}
                  />
                </div>
              )}
            </div>
          </div>
          
          {enlargedGraph === card.graphUrl && (
            <div className="mt-4 border border-border rounded p-4">
              <img 
                src={card.graphUrl} 
                alt="Investment Profit Graph - Enlarged"
                className="w-full max-h-96 object-contain"
              />
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default FundCardsList;