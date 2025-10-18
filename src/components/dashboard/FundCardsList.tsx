'use client';

import {
  getCombinedPerSchemeProbabilities,
  getGraphPeriodStats,
  getLatestPCheap,
} from '@/actions/actions';
import { Badge } from '@/components/ui/badge';
import { GraphPeriodStats } from '@/db/schema';
import { formatDate } from '@/lib/utils';
import { useFundStore } from '@/store/fund.store';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '../ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../ui/dialog';
import { Tooltip, TooltipContent, TooltipTrigger } from '../ui/tooltip';
import FundCashflowTable from './FundCashflowTable';
import InvestmentComparisonChart from './InvestmentComparisonChart';
import { useIsMobile } from '@/hooks/use-mobile';

interface FundCardData {
  fundName: string;
  displayName: string;
  pCheap: number;
  pCheapDate: string;
  stats: GraphPeriodStats;
  winRate: number;
}

const FundCardsList = () => {
  const [fundCards, setFundCards] = useState<FundCardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [focusedFundCard, setFocusedFundCard] = useState<FundCardData | null>(
    null,
  );
  const [openDialogFund, setOpenDialogFund] = useState<string | null>(null);

  const { selectedFunds, selectedDateRange, customStartMonth } = useFundStore();
  const isMobile = useIsMobile();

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

        if (signal.aborted) return;

        const promises = selectedFunds.map(fundName => {
          if (signal.aborted) return Promise.resolve(null);

          return Promise.all([
            getGraphPeriodStats(
              fundName.name,
              startDateISO,
              endDateISO,
              selectedDateRange.toLowerCase(),
            ),
            getLatestPCheap(fundName.name),
            getCombinedPerSchemeProbabilities(
              fundName.name,
              selectedDateRange.toLowerCase(),
            ),
          ]).then(([stats, signal_data, combinedPerSchemeProbabilities]) => {
            if (signal.aborted) return null;

            const pCheap = signal_data?.pCheap ?? 0.5;

            return {
              fundName: fundName.name,
              displayName: fundName.displayName,
              pCheap,
              stats,
              pCheapDate: signal_data?.date ?? '',
              winRate: combinedPerSchemeProbabilities?.winRate ?? 0,
            };
          });
        });

        const results = await Promise.all(promises);
        const cardData = results.filter(Boolean);
        setFundCards(cardData as FundCardData[]);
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

  const getSignalValue = (pCheap: number) => {
    if (pCheap >= 0 && pCheap < 0.5) {
      return pCheap + 0.5;
    } else if (pCheap >= 0.5 && pCheap < 0.75) {
      return pCheap + 1;
    } else if (pCheap >= 0.75 && pCheap <= 1) {
      return pCheap + 1.75;
    } else {
      return pCheap;
    }
  };

  const getSignalColor = (signal: number) => {
    return signal > 1
      ? 'bg-green-600 text-white hover:bg-green-600/90'
      : 'bg-orange-500 text-white hover:bg-orange-500/90';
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
              <h3 className="text-foreground font-bold">{card.displayName}</h3>
              <div className="flex flex-col items-end min-w-[75px]">
                <span className="text-xs">{formatDate(card.pCheapDate)}</span>
                <Badge className={getSignalColor(card.pCheap)}>
                  <span className="font-bold">
                    {getSignalValue(card.pCheap).toFixed(2)}
                  </span>
                </Badge>
              </div>
            </div>
            {card.stats ? (
              <>
                <div className="mb-4 font-bold">
                  {formatDate(card.stats.startDate)} -{' '}
                  {formatDate(card.stats.endDate)} ({card.stats.duration})
                </div>

                <div className="space-y-2 mb-4">
                  <p className="text-sm">
                    Rate of return (XIRR) is{' '}
                    <span
                      className={`font-bold ${
                        (card.stats?.smartXIRR ?? 0) -
                          (card.stats?.baseXIRR ?? 0) >
                        0
                          ? 'text-green-600'
                          : 'text-red-600'
                      }`}
                    >
                      {(
                        ((card.stats?.smartXIRR ?? 0) -
                          (card.stats?.baseXIRR ?? 0)) *
                        100
                      ).toFixed(2)}
                      %
                    </span>{' '}
                    higher
                  </p>
                  <p className="text-sm">
                    Avg NAV bought is{' '}
                    <span className="font-bold">
                      {card.stats.smartAvgNAV?.toFixed(2)}
                    </span>{' '}
                    compared to{' '}
                    <span className="font-bold">
                      {card.stats.baseAvgNAV?.toFixed(2)}
                    </span>
                  </p>
                  <p className="text-sm">
                    This fund returns higher{' '}
                    <span className="font-bold">
                      {(card.winRate * 100)?.toFixed(2)}%
                    </span>{' '}
                    of the time than SIP for any {card.stats.duration}
                    period on average
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                  <div className="flex justify-around mb-4">
                    <div className="space-y-1">
                      <div className="text-sm text-foreground/70 mb-2">
                        SIP Strategy
                      </div>
                      <div className="text-sm">
                        <span className="font-medium">XIRR:</span>{' '}
                        {card.stats?.baseXIRR
                          ? (card.stats?.baseXIRR * 100)?.toFixed(2)
                          : 'N/A'}
                        %
                      </div>
                      <div className="text-sm">
                        <span className="font-medium">Capital:</span> ₹
                        {card.stats?.baseCapital
                          ? card.stats.baseCapital.toFixed(2) + 'K'
                          : 'N/A'}
                      </div>
                      <div className="text-sm">
                        <span className="font-medium">Avg NAV:</span> ₹
                        {card.stats?.baseAvgNAV?.toFixed(2) || 'N/A'}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="text-sm text-foreground/70 mb-2">
                        Smart Strategy
                      </div>
                      <div className="text-sm">
                        <span className="font-medium">XIRR:</span>{' '}
                        {card.stats?.smartXIRR
                          ? (card.stats?.smartXIRR * 100)?.toFixed(2)
                          : 'N/A'}
                        %
                      </div>
                      <div className="text-sm">
                        <span className="font-medium">Capital:</span> ₹
                        {card.stats?.smartCapital
                          ? card.stats.smartCapital.toFixed(2) + 'K'
                          : 'N/A'}
                      </div>
                      <div className="text-sm">
                        <span className="font-medium">Avg NAV:</span> ₹
                        {card.stats?.smartAvgNAV?.toFixed(2) || 'N/A'}
                      </div>
                    </div>
                  </div>
                  <div className="col-span-2 flex flex-col justify-between">
                    <div className="flex items-center justify-center col-span-1">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <InvestmentComparisonChart
                            width={'100%'}
                            height={300}
                            data={{ ...card.stats, title: card.displayName }}
                          />
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Click to enlarge</p>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </div>
                </div>

                {!isMobile && (
                  <div className="flex justify-center">
                    <Dialog
                      open={openDialogFund === card.fundName}
                      onOpenChange={isOpen =>
                        setOpenDialogFund(isOpen ? card.fundName : null)
                      }
                    >
                      <DialogTrigger asChild>
                        <Button variant="outline">View Investments</Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-[700px]">
                        <DialogHeader>
                          <DialogTitle>Investment Details</DialogTitle>
                        </DialogHeader>
                        <FundCashflowTable
                          fundName={card.fundName}
                          fundDisplayName={card.displayName}
                        />
                      </DialogContent>
                    </Dialog>
                  </div>
                )}
              </>
            ) : (
              <div>N/A</div>
            )}
          </div>

          {focusedFundCard?.fundName === card.fundName && isMobile && (
            <div className="mt-4 border border-border rounded p-4 flex flex-col gap-4 items-center">
              <InvestmentComparisonChart
                data={{ ...card.stats, title: card.displayName }}
              />
              <p>
                Lorem ipsum dolor sit amet, consectetur adipisicing elit.
                Dignissimos quidem consequuntur voluptatibus quasi, ut molestiae
                eligendi eos commodi provident saepe adipisci nulla, accusamus
                optio natus, laborum consectetur ducimus dolores? Eaque?
              </p>
              <p>
                Lorem ipsum dolor sit amet, consectetur adipisicing elit.
                Dignissimos quidem consequuntur voluptatibus quasi, ut molestiae
                eligendi eos commodi provident saepe adipisci nulla, accusamus
                optio natus, laborum consectetur ducimus dolores? Eaque?
              </p>

              <Dialog
                open={openDialogFund === card.fundName}
                onOpenChange={isOpen =>
                  setOpenDialogFund(isOpen ? card.fundName : null)
                }
              >
                <DialogTrigger asChild>
                  <Button>View Investment</Button>
                </DialogTrigger>
                <DialogContent className="max-w-[700px]">
                  <DialogHeader>
                    <DialogTitle>Investment Details</DialogTitle>
                  </DialogHeader>
                  <FundCashflowTable
                    fundName={card.fundName}
                    fundDisplayName={card.displayName}
                  />
                </DialogContent>
              </Dialog>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default FundCardsList;
