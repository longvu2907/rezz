'use client';

import { getPeriodStats, getSignalAtDate } from '@/actions/actions';
import { Badge } from '@/components/ui/badge';
import { IMAGE_HEIGHT, IMAGE_WIDTH } from '@/constants';
import { PeriodStat } from '@/db/schema';
import { useFundStore } from '@/store/fund.store';
import Image from 'next/image';
import { useEffect, useState, useRef, useCallback } from 'react';

interface FundCardData {
  fundName: string;
  signal: number;
  stats: PeriodStat;
  graphUrl: string;
}

const FundCardsList = () => {
  const [fundCards, setFundCards] = useState<FundCardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [focusedFundCard, setFocusedFundCard] = useState<FundCardData | null>(
    null,
  );

  const { selectedFunds, selectedDateRange, customStartMonth } = useFundStore();

  const abortControllerRef = useRef<AbortController | null>(null);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  const loadFundCards = useCallback(
    async (signal: AbortSignal) => {
      if (selectedFunds.length === 0) {
        setFundCards([]);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        // Check if request was cancelled
        if (signal.aborted) {
          return;
        }

        const today = new Date(2025, 7, 1);
        let startDate = new Date();
        let endDate = new Date();
        let windowPeriod = 12;

        if (customStartMonth) {
          const [year, month] = customStartMonth.split('-').map(Number);
          startDate = new Date(year, month - 1, 1);
          endDate = new Date(startDate);

          switch (selectedDateRange) {
            case '3M':
              windowPeriod = 3;
              endDate.setMonth(endDate.getMonth() + 3);
              break;
            case '6M':
              windowPeriod = 6;
              endDate.setMonth(endDate.getMonth() + 6);
              break;
            case '1Y':
              windowPeriod = 12;
              endDate.setFullYear(endDate.getFullYear() + 1);
              break;
            case '3Y':
              windowPeriod = 36;
              endDate.setFullYear(endDate.getFullYear() + 3);
              break;
            case '5Y':
              windowPeriod = 60;
              endDate.setFullYear(endDate.getFullYear() + 5);
              break;
            default:
              endDate.setFullYear(endDate.getFullYear() + 1);
          }
        } else {
          endDate = today;
          startDate = new Date(startDate);
          switch (selectedDateRange) {
            case '3M':
              windowPeriod = 3;
              startDate.setMonth(startDate.getMonth() - 3);
              break;
            case '6M':
              windowPeriod = 6;
              startDate.setMonth(startDate.getMonth() - 6);
              break;
            case '1Y':
              windowPeriod = 12;
              startDate.setFullYear(startDate.getFullYear() - 1);
              break;
            case '3Y':
              windowPeriod = 36;
              startDate.setFullYear(startDate.getFullYear() - 3);
              break;
            case '5Y':
              windowPeriod = 60;
              startDate.setFullYear(startDate.getFullYear() - 5);
              break;
            default:
              startDate.setFullYear(startDate.getFullYear() - 1);
          }
        }

        // Get first day of the month for both start and end dates (timezone-safe)
        const startYear = startDate.getFullYear();
        const startMonth = (startDate.getMonth() + 1)
          .toString()
          .padStart(2, '0');
        const startDateISO = `${startYear}-${startMonth}-01`;

        const endYear = endDate.getFullYear();
        const endMonth = (endDate.getMonth() + 1).toString().padStart(2, '0');
        const endDateISO = `${endYear}-${endMonth}-01`;

        const newlyAddedFundCardNames = selectedFunds.filter(
          fund =>
            fundCards.findIndex(card => card.fundName === fund.name) === -1,
        );
        const cardData: FundCardData[] = [];
        for (const fundName of newlyAddedFundCardNames) {
          // Check if request was cancelled before each API call
          if (signal.aborted) {
            return;
          }

          const [stats, signal_data] = await Promise.all([
            getPeriodStats(
              fundName.name,
              startDateISO,
              endDateISO,
              windowPeriod,
            ),
            getSignalAtDate(fundName.name, startDateISO),
          ]);

          // Check again after async operations
          if (signal.aborted) {
            return;
          }

          const signalValue = signal_data?.pCheap ?? 0.5; // default neutral if missing
          cardData.push({
            fundName: fundName.displayName,
            signal: signalValue,
            stats: stats,
            graphUrl: `https://imagedelivery.net/-RmliwL5KX6F6FCHWtFa8A/${
              fundName.name
            }_${selectedDateRange.toLowerCase()}_${stats.startDate}_${
              stats.endDate
            }/public`,
          });
        }

        setFundCards(cardData);
      } catch (err: any) {
        if (!signal.aborted) {
          setError('Failed to load fund data');
          console.error('Error loading fund cards:', err);
        }
      } finally {
        if (!signal.aborted) {
          setLoading(false);
        }
      }
    },
    [selectedFunds, selectedDateRange, customStartMonth],
  );

  useEffect(() => {
    // Cancel previous request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // Clear previous debounce timer
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    // Create new abort controller for this request
    abortControllerRef.current = new AbortController();
    const currentController = abortControllerRef.current;

    // Debounce the API calls (300ms delay)
    debounceTimerRef.current = setTimeout(() => {
      if (!currentController.signal.aborted) {
        loadFundCards(currentController.signal);
      }
    }, 300);

    // Cleanup on unmount
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [selectedFunds, selectedDateRange, customStartMonth, loadFundCards]);

  const getSignalColor = (signal: number) => {
    return signal >= 0.5
      ? 'bg-brand text-white'
      : 'bg-signal-underweight text-white';
  };

  if (loading) {
    return (
      <div className="space-y-4 mb-8">
        {[...Array(3)].map((_, i) => (
          <div
            key={i}
            className="border border-border rounded p-4 animate-pulse"
          >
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
        <p className="text-foreground">
          Select funds to see performance comparison
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4 mb-8">
      {fundCards.map(card => (
        <div key={card.fundName}>
          <div
            className={`border rounded p-4 cursor-pointer transition-colors ${
              focusedFundCard?.fundName === card.fundName
                ? 'border-brand bg-brand/5'
                : 'border-border hover:bg-hover'
            }`}
            onClick={() =>
              setFocusedFundCard(prev =>
                prev?.fundName === card.fundName ? null : card,
              )
            }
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
                  <span className="font-medium">XIRR:</span>{' '}
                  {card.stats?.baseXIRR?.toFixed(3) || 'N/A'}%
                </div>
                <div className="text-sm">
                  <span className="font-medium">Capital:</span> ₹
                  {card.stats?.baseCapital
                    ? card.stats.baseCapital.toFixed(2) + 'K'
                    : 'N/A'}
                </div>
                <div className="text-sm">
                  <span className="font-medium">Avg NAV:</span> ₹
                  {card.stats?.avgBaseNav?.toFixed(2) || 'N/A'}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-sm text-foreground/70">Smart Strategy</div>
                <div className="text-sm">
                  <span className="font-medium">XIRR:</span>{' '}
                  {card.stats?.smartXIRR?.toFixed(3) || 'N/A'}%
                </div>
                <div className="text-sm">
                  <span className="font-medium">Capital:</span> ₹
                  {card.stats?.smartCapital
                    ? card.stats.smartCapital.toFixed(2) + 'K'
                    : 'N/A'}
                </div>
                <div className="text-sm">
                  <span className="font-medium">Avg NAV:</span> ₹
                  {card.stats?.avgSmartNav?.toFixed(2) || 'N/A'}
                </div>
              </div>

              {card.graphUrl && (
                <div className="flex items-center justify-center">
                  <Image
                    src={card.graphUrl}
                    width={IMAGE_WIDTH}
                    height={IMAGE_HEIGHT}
                    alt="Investment Profit Graph"
                    className="w-full h-24 object-contain cursor-pointer hover:opacity-80"
                  />
                </div>
              )}
            </div>
          </div>

          {focusedFundCard?.fundName === card.fundName && (
            <div className="mt-4 border border-border rounded p-4">
              <Image
                src={card.graphUrl}
                width={IMAGE_WIDTH}
                height={IMAGE_HEIGHT}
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
