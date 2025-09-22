import { useState } from 'react';
import { DateRange } from '@/types/fund';
import Explainer from '@/components/dashboard/Explainer';
import FundSelectionWidget from '@/components/dashboard/FundSelectionWidget';
import DateRangeFilter from '@/components/dashboard/DateRangeFilter';
import FundCardsList from '@/components/dashboard/FundCardsList';
import Charts from '@/components/dashboard/Charts';
import CtaStepper from '@/components/dashboard/CtaStepper';
import Faq from '@/components/dashboard/Faq';

const Dashboard = () => {
  const [selectedFunds, setSelectedFunds] = useState<string[]>([]);
  const [dateRange, setDateRange] = useState<DateRange>('1Y');
  const [focusedFundId, setFocusedFundId] = useState<string | null>(null);

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto p-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-brand mb-2">Rezz</h1>
          <p className="text-foreground/70">
            Smart mutual fund performance analysis and automation
          </p>
        </div>

        <Explainer />

        <div className="space-y-8">
          <FundSelectionWidget 
            selectedFunds={selectedFunds}
            onFundsChange={setSelectedFunds}
          />

          {selectedFunds.length > 0 && (
            <>
              <DateRangeFilter 
                selectedRange={dateRange}
                onRangeChange={setDateRange}
              />

              <FundCardsList
                selectedFunds={selectedFunds}
                dateRange={dateRange}
                focusedFundId={focusedFundId}
                onFundFocus={setFocusedFundId}
              />

              <Charts
                focusedFundId={focusedFundId}
                dateRange={dateRange}
              />

              <CtaStepper availableFunds={selectedFunds} />
            </>
          )}

          <Faq />
        </div>
      </div>
    </div>
  );
};

export default Dashboard;