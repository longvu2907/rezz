// Fixed date utility for consistent data fetching
// Global "today" date fixed at September 15th, 2025
export const GLOBAL_TODAY = new Date('2025-09-15');

export const getDateRange = (range: string, customStartMonth?: string) => {
  if (customStartMonth && range !== 'CUSTOM') {
    // Custom start month with duration
    const [year, month] = customStartMonth.split('-').map(Number);
    const startDate = new Date(year, month - 1, 1); // First of the month
    const endDate = new Date(startDate);
    
    // Apply duration from custom start date
    switch (range) {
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
    
    return {
      startDate: formatDateForAPI(startDate),
      endDate: formatDateForAPI(endDate)
    };
  } else {
    // Standard range: go back from global today (September 15, 2025)
    const endDate = new Date(GLOBAL_TODAY);
    const startDate = new Date(GLOBAL_TODAY);

    switch (range) {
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
    
    // Set start date to first of the month
    startDate.setDate(1);

    return {
      startDate: formatDateForAPI(startDate),
      endDate: formatDateForAPI(endDate)
    };
  }
};

const formatDateForAPI = (date: Date): string => {
  return date.toISOString().split('T')[0];
};