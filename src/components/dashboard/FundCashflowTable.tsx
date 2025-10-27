import {
  getBaseEvents,
  getRuleEvents,
  getPCheapEvents,
} from '@/actions/actions';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import { useFundStore } from '@/store/fund.store';
import React, { useEffect, useState } from 'react';
import { Skeleton } from '../ui/skeleton';
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
} from '@tanstack/react-table';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface FundCashflowTableProps {
  fundName: string;
  fundDisplayName: string;
}

interface CashflowData {
  date: string;
  nav?: number | string | null;
  sip?: number | null;
  smartSignal?: number | null;
  pCheap?: number | null;
}

const MULTIPLIER = -1;

const FundCashflowTable: React.FC<FundCashflowTableProps> = ({
  fundName,
  fundDisplayName,
}) => {
  const { selectedDateRange } = useFundStore();
  const [sorting, setSorting] = useState<SortingState>([
    { id: 'date', desc: false },
  ]);

  const [data, setData] = useState<{
    data: CashflowData[];
    isLoading: boolean;
  }>({
    data: [],
    isLoading: true,
  });

  // Helper to get default date range
  const getDateRange = () => {
    const today = new Date();
    let startDate = new Date(today);
    switch (selectedDateRange) {
      case '3M':
        startDate.setMonth(today.getMonth() - 3);
        break;
      case '6M':
        startDate.setMonth(today.getMonth() - 6);
        break;
      case '1Y':
        startDate.setFullYear(today.getFullYear() - 1);
        break;
      case '3Y':
        startDate.setFullYear(today.getFullYear() - 3);
        break;
      case '5Y':
        startDate.setFullYear(today.getFullYear() - 5);
        break;
      default:
        startDate.setFullYear(today.getFullYear() - 1);
    }
    const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    return { start: startDate, end: endOfMonth };
  };

  const { start, end } = getDateRange();

  // Date range picker state
  const [dateRange, setDateRange] = useState<{ from: Date; to?: Date }>({
    from: start,
    to: end,
  });

  // Use custom range if set, else default
  const filterStart = dateRange.from ?? start;
  const filterEnd = dateRange.to ?? end;

  // Define columns
  const columns: ColumnDef<CashflowData>[] = [
    {
      accessorKey: 'date',
      header: ({ column }) => {
        const isSorted = column.getIsSorted();
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            Date
            {isSorted === 'asc' ? (
              <ArrowUp className="ml-2 h-4 w-4" />
            ) : isSorted === 'desc' ? (
              <ArrowDown className="ml-2 h-4 w-4" />
            ) : (
              <ArrowUpDown className="ml-2 h-4 w-4" />
            )}
          </Button>
        );
      },
      cell: ({ row }) => <div>{row.getValue('date')}</div>,
      sortingFn: (rowA, rowB) => {
        const dateA = new Date(rowA.getValue('date')).getTime();
        const dateB = new Date(rowB.getValue('date')).getTime();
        return dateA - dateB;
      },
    },
    {
      accessorKey: 'nav',
      header: 'NAV',
      cell: ({ row }) => {
        const value = row.getValue('nav') as string | null;
        return (
          <div>
            {value ? (parseFloat(value) * 1000).toLocaleString('en-US') : '-'}
          </div>
        );
      },
    },
    {
      accessorKey: 'sip',
      header: 'Baseline',
      cell: ({ row }) => {
        const value = row.getValue('sip') as number | null;
        return (
          <div>
            {value ? (Math.abs(value) * 1000).toLocaleString('en-US') : '-'}
          </div>
        );
      },
    },
    {
      accessorKey: 'smartSignal',
      header: 'Smart Signal',
      cell: ({ row }) => {
        const value = row.getValue('smartSignal') as number | null;
        return (
          <div>
            {value ? (Math.abs(value) * 1000).toLocaleString('en-US') : '-'}
          </div>
        );
      },
    },
  ];

  const table = useReactTable({
    data: data.data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    onSortingChange: setSorting,
    state: {
      sorting,
    },
  });

  const loadData = async () => {
    setData(prev => ({ ...prev, isLoading: true }));
    const [base, rule, pCheap] = await Promise.all([
      getBaseEvents(
        fundName,
        filterStart.toISOString(),
        filterEnd.toISOString(),
      ),
      getRuleEvents(
        fundName,
        filterStart.toISOString(),
        filterEnd.toISOString(),
      ),
      getPCheapEvents(
        fundName,
        filterStart.toISOString(),
        filterEnd.toISOString(),
      ),
    ]);

    const mergedData: CashflowData[] = [];
    const dateSet = new Set<string>();

    base.forEach(item => {
      dateSet.add(item.date);
      mergedData.push({
        date: item.date,
        nav: item.nav?.toFixed(2),
        sip: item.cashflow * MULTIPLIER,
        smartSignal: 0,
        pCheap: null,
      });
    });

    rule.forEach(item => {
      if (!dateSet.has(item.date)) {
        mergedData.push({
          date: item.date,
          nav: item.nav?.toFixed(2),
          sip: null,
          smartSignal: item.cashflow * MULTIPLIER,
          pCheap: null,
        });
      } else {
        const existing = mergedData.find(d => d.date === item.date);
        if (existing) {
          existing.smartSignal = item.cashflow * MULTIPLIER;
        }
      }
    });

    pCheap.forEach(item => {
      const existing = mergedData.find(d => d.date === item.date);
      if (existing) {
        existing.pCheap = item.pCheap;
      }
    });

    setData({
      data: mergedData.filter(d => d.sip !== 0 || d.smartSignal !== 0),
      isLoading: false,
    });
  };

  useEffect(() => {
    loadData();
  }, [dateRange]);

  const downloadCSV = () => {
    const csvRows = [
      ['Date', 'NAV', 'Baseline', 'Smart Signal', 'P-Cheap'],
      ...data.data.map(row => [
        row.date,
        row.nav ? parseFloat(row.nav as string) * 1000 : '',
        row.sip ? Math.abs(row.sip) * 1000 : '',
        row.smartSignal ? Math.abs(row.smartSignal) * 1000 : '',
        row.pCheap ? row.pCheap.toFixed(2) : '',
      ]),
    ];
    const csvContent = csvRows.map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `${fundDisplayName}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  return (
    <div className="border rounded p-4 mb-4">
      <h2 className="font-bold mb-2">Fund Name: {fundDisplayName}</h2>
      <div className="flex gap-4 mb-4 items-center justify-between">
        <DateRangePicker
          initialDateFrom={filterStart}
          initialDateTo={filterEnd}
          onUpdate={({ range }) => setDateRange(range)}
          showCompare={false}
          align="center"
        />
        <Button onClick={downloadCSV} variant="outline">
          Download CSV
        </Button>
      </div>
      {data.isLoading ? (
        <Table>
          <TableBody>
            {Array.from({ length: 3 }).map((_, index) => (
              <TableRow key={index}>
                <TableCell>
                  <Skeleton className="h-4 w-[50px]" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-4 w-[150px]" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-4 w-[80px]" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-4 w-[80px]" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-4 w-[60px]" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <div className="rounded-md border min-h-[150px] max-h-[450px] overflow-auto">
          <Table>
            <TableHeader className="sticky top-0 bg-background">
              {table.getHeaderGroups().map(headerGroup => (
                <TableRow key={headerGroup.id} className="bg-muted">
                  {headerGroup.headers.map(header => (
                    <TableHead key={header.id}>
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows?.length ? (
                table.getRowModel().rows.map(row => (
                  <TableRow key={row.id}>
                    {row.getVisibleCells().map(cell => (
                      <TableCell key={cell.id}>
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={columns.length}
                    className="text-center p-4"
                  >
                    No data in selected range
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
};

export default FundCashflowTable;
