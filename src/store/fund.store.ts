import { FundName } from '@/db/schema';
import { DateRange } from '@/types/fund';
import { create } from 'zustand';

interface FundState {
  selectedFunds: FundName[];
  selectedDateRange: DateRange;
  customStartMonth: string | null;

  setSelectedFunds: (value: FundName[]) => void;
  setSelectedDateRange: (value: DateRange) => void;
  setCustomStartMonth: (value: string | null) => void;
}

export const useFundStore = create<FundState>(set => ({
  selectedFunds: [],
  selectedDateRange: '1Y',
  customStartMonth: null,

  setSelectedFunds: value => {
    set({
      selectedFunds: value,
    });
  },
  setSelectedDateRange: value => {
    set({
      selectedDateRange: value,
    });
  },
  setCustomStartMonth: value => {
    set({
      customStartMonth: value,
    });
  },
}));
