'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useFundStore } from '@/store/fund.store';
import { DateRange } from '@/types/fund';
import { useState } from 'react';

const DateRangeFilter = () => {
  const {
    selectedDateRange,
    setSelectedDateRange,
    customStartMonth,
    setCustomStartMonth,
  } = useFundStore();
  const [isCustomDuration, setIsCustomDuration] = useState(false);

  const ranges: { value: DateRange; label: string }[] = [
    { value: '3M', label: '3M' },
    { value: '6M', label: '6M' },
    { value: '1Y', label: '1Y' },
    { value: '3Y', label: '3Y' },
    { value: '5Y', label: '5Y' },
    { value: 'CUSTOM', label: 'Custom' },
  ];

  const handleRangeClick = (range: DateRange) => {
    if (range === 'CUSTOM') {
      setIsCustomDuration(prev => !prev);
      setCustomStartMonth(null);
    } else {
      setSelectedDateRange(range);
    }
  };

  const getDisplayLabel = (range: { value: DateRange; label: string }) => {
    if (isCustomDuration) {
      return range.label;
    }
    if (range.value !== 'CUSTOM') {
      return `Last ${range.label}`;
    }
    return range.label;
  };

  return (
    <div className="space-y-4 mb-6">
      <div className="flex flex-wrap gap-2">
        {ranges.map(range => (
          <Button
            key={range.value}
            variant={
              selectedDateRange === range.value ||
              (isCustomDuration && range.value === 'CUSTOM')
                ? 'default'
                : 'outline'
            }
            size="sm"
            onClick={() => handleRangeClick(range.value)}
            className={
              selectedDateRange === range.value ||
              (isCustomDuration && range.value === 'CUSTOM')
                ? 'bg-brand text-brand-foreground hover:bg-brand/90'
                : 'border-border text-foreground hover:bg-hover'
            }
          >
            {getDisplayLabel(range)}
          </Button>
        ))}
      </div>

      {isCustomDuration && (
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-2">
            <span>Start Month:</span>
            <Input
              type="month"
              value={customStartMonth || ''}
              onChange={e => setCustomStartMonth?.(e.target.value)}
              className="w-40"
              max="2025-09"
            />
          </div>
          {customStartMonth && (
            <div className="text-foreground/70">
              End Month:{' '}
              {(() => {
                const [year, month] = customStartMonth.split('-').map(Number);
                const startDate = new Date(year, month - 1, 2);
                const endDate = new Date(startDate);

                switch (selectedDateRange) {
                  case '3M':
                    endDate.setMonth(endDate.getMonth() + 3);
                    break;
                  case '6M':
                    endDate.setMonth(endDate.getMonth() + 6);
                    break;
                  case '1Y':
                    endDate.setFullYear(endDate.getFullYear() + 1);
                    break;
                  case '3Y':
                    endDate.setFullYear(endDate.getFullYear() + 3);
                    break;
                  case '5Y':
                    endDate.setFullYear(endDate.getFullYear() + 5);
                    break;
                }

                return endDate.toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'long',
                });
              })()}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default DateRangeFilter;
