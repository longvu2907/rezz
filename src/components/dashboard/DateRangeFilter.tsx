import { DateRange } from '@/types/fund';
import { Button } from '@/components/ui/button';

interface DateRangeFilterProps {
  selectedRange: DateRange;
  onRangeChange: (range: DateRange) => void;
}

const DateRangeFilter = ({ selectedRange, onRangeChange }: DateRangeFilterProps) => {
  const ranges: { value: DateRange; label: string }[] = [
    { value: '6M', label: 'Last 6M' },
    { value: '1Y', label: 'Last 1Y' },
    { value: '3Y', label: 'Last 3Y' },
    { value: '5Y', label: 'Last 5Y' },
    { value: 'CUSTOM', label: 'Custom' },
  ];

  return (
    <div className="flex flex-wrap gap-2 mb-6">
      {ranges.map((range) => (
        <Button
          key={range.value}
          variant={selectedRange === range.value ? "default" : "outline"}
          size="sm"
          onClick={() => onRangeChange(range.value)}
          className={
            selectedRange === range.value
              ? "bg-brand text-brand-foreground hover:bg-brand/90"
              : "border-border text-foreground hover:bg-hover"
          }
        >
          {selectedRange === 'CUSTOM' && range.value !== 'CUSTOM' ? 
            range.label.replace('Last ', '') : range.label}
        </Button>
      ))}
    </div>
  );
};

export default DateRangeFilter;