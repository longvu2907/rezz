import { useState } from 'react';
import { DateRange } from '@/types/fund';
import FundSelectionWidget from '@/components/dashboard/FundSelectionWidget';
import DateRangeFilter from '@/components/dashboard/DateRangeFilter';
import FundCardsList from '@/components/dashboard/FundCardsList';
import Charts from '@/components/dashboard/Charts';
import CtaStepper from '@/components/dashboard/CtaStepper';
import Explainer from '@/components/dashboard/Explainer';
import Faq from '@/components/dashboard/Faq';

const Dashboard = () => {
  const [selectedFunds, setSelectedFunds] = useState<string[]>([]);
  const [dateRange, setDateRange] = useState<DateRange>('1Y');
  const [focusedFundId, setFocusedFundId] = useState<string | null>(null);
  const [customStartMonth, setCustomStartMonth] = useState<string>('');
  const [customDuration, setCustomDuration] = useState<DateRange>('1Y');

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto p-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-brand mb-2">Rezz</h1>
          <p className="text-foreground/70">
            Smart mutual fund performance analysis and automation
          </p>
        </div>

        <FundSelectionWidget
          selectedFunds={selectedFunds}
          onFundsChange={setSelectedFunds}
        />

        <DateRangeFilter
          selectedRange={dateRange}
          onRangeChange={setDateRange}
          customStartMonth={customStartMonth}
          onCustomStartMonth={setCustomStartMonth}
          customDuration={customDuration}
          onCustomDuration={setCustomDuration}
        />

        <FundCardsList
          selectedFunds={selectedFunds}
          dateRange={dateRange}
          focusedFundId={focusedFundId}
          onFundFocus={setFocusedFundId}
          customStartMonth={customStartMonth}
          customDuration={customDuration}
        />

        <Charts
          focusedFundId={focusedFundId}
          dateRange={dateRange}
        />

        <Explainer />

        <CtaStepper availableFunds={selectedFunds} />

        <Faq />
      </div>
    </div>
  );
};

export default Dashboard;