import { DateRange } from '@/types/fund';
import { Button } from '@/components/ui/button';
import { useState } from 'react';
import { Input } from '@/components/ui/input';

interface DateRangeFilterProps {
  selectedRange: DateRange;
  onRangeChange: (range: DateRange) => void;
  customStartMonth?: string;
  onCustomStartMonth?: (month: string) => void;
  customDuration?: DateRange;
  onCustomDuration?: (duration: DateRange) => void;
}

const DateRangeFilter = ({ selectedRange, onRangeChange, customStartMonth, onCustomStartMonth, customDuration = '1Y', onCustomDuration }: DateRangeFilterProps) => {
  const [showCustomInput, setShowCustomInput] = useState(false);
  
  const ranges: { value: DateRange; label: string }[] = [
    { value: '6M', label: '6M' },
    { value: '1Y', label: '1Y' },
    { value: '3Y', label: '3Y' },
    { value: '5Y', label: '5Y' },
    { value: 'CUSTOM', label: 'Custom' },
  ];

  const handleRangeClick = (range: DateRange) => {
    if (selectedRange === 'CUSTOM' && range !== 'CUSTOM') {
      // When in custom mode, clicking other buttons sets the duration
      onCustomDuration?.(range);
    } else {
      // Normal range selection
      onRangeChange(range);
      if (range === 'CUSTOM') {
        setShowCustomInput(true);
      } else {
        setShowCustomInput(false);
        if (onCustomStartMonth) {
          onCustomStartMonth('');
        }
      }
    }
  };

  const getDisplayLabel = (range: { value: DateRange; label: string }) => {
    if (selectedRange === 'CUSTOM' && range.value !== 'CUSTOM') {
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
        {ranges.map((range) => (
          <Button
            key={range.value}
            variant={
              selectedRange === range.value || 
              (selectedRange === 'CUSTOM' && customDuration === range.value) 
              ? "default" : "outline"
            }
            size="sm"
            onClick={() => handleRangeClick(range.value)}
            className={
              selectedRange === range.value || 
              (selectedRange === 'CUSTOM' && customDuration === range.value)
                ? "bg-brand text-brand-foreground hover:bg-brand/90"
                : "border-border text-foreground hover:bg-hover"
            }
          >
            {getDisplayLabel(range)}
          </Button>
        ))}
      </div>
      
      {selectedRange === 'CUSTOM' && (
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-2">
            <span>Start Month:</span>
            <Input
              type="month"
              value={customStartMonth || ''}
              onChange={(e) => onCustomStartMonth?.(e.target.value)}
              className="w-40"
              max="2025-09"
            />
          </div>
          {customStartMonth && (
            <div className="text-foreground/70">
              End Month: {(() => {
                const [year, month] = customStartMonth.split('-').map(Number);
                const startDate = new Date(year, month - 1, 1);
                const endDate = new Date(startDate);
                
                switch (customDuration) {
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
                
                return endDate.toISOString().substring(0, 7); // YYYY-MM format
              })()}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default DateRangeFilter;