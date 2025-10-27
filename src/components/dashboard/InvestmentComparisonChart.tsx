import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { GraphPeriodStats } from '@/db/schema';
import { formatDate } from '@/lib/utils';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

interface Props {
  width?: number | string;
  height?: number | string;
  data: GraphPeriodStats & { title?: string };
}

const InvestmentComparisonChart = ({ width, height, data }: Props) => {
  const charData = [
    {
      name: 'SIP',
      'Amount Invested': (data.baseCapital ?? 0) * 1000,
      Profit: ((data.baseRedemption ?? 0) - (data.baseCapital ?? 0)) * 1000,
      xirr: data.baseXIRR,
      totalValue: ((data.baseCapital ?? 0) + (data.baseRedemption ?? 0)) * 1000,
    },
    {
      name: 'Smart Signals',
      'Amount Invested': (data.smartCapital ?? 0) * 1000,
      Profit: ((data.smartRedemption ?? 0) - (data.smartCapital ?? 0)) * 1000,
      xirr: data.smartXIRR,
      totalValue:
        ((data.smartCapital ?? 0) + (data.smartRedemption ?? 0)) * 1000,
    },
  ];

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-3">
          <p className="font-semibold mb-2">{payload[0].payload.name}</p>
          <p className="text-sm text-blue-600">
            Amount Invested: ₹
            {(payload[0].payload['Amount Invested'] / 1000).toFixed(2)}K
          </p>
          <p className="text-sm text-orange-600">
            Profit: ₹{(payload[0].payload.Profit / 1000).toFixed(2)}K
          </p>
          <p className="text-sm text-green-600 font-semibold mt-1">
            XIRR:{' '}
            {payload[0].payload.xirr
              ? `${(payload[0].payload.xirr * 100).toFixed(2)}%`
              : 'N/A'}
          </p>
        </div>
      );
    }
    return null;
  };

  const renderCustomizedLabel = (props: any) => {
    const { x, y, width, value, index, dataKey } = props;

    if (dataKey === 'Amount Invested') {
      return (
        <text
          x={x + width / 2}
          y={y + (width > 40 ? 20 : 10)}
          fill="white"
          textAnchor="middle"
          fontSize="14"
          fontWeight="600"
        >
          ₹{(value / 1000).toFixed(2)}K
        </text>
      );
    }

    if (dataKey === 'Profit') {
      return (
        <text
          x={x + width / 2}
          y={y + 15}
          fill="white"
          textAnchor="middle"
          fontSize="14"
          fontWeight="600"
        >
          {(value / 1000).toFixed(2)}K
        </text>
      );
    }

    return null;
  };

  const renderXIRRLabel = (props: any) => {
    const { x, y, width, index } = props;
    const xirr = charData[index].xirr;

    return (
      <text
        x={x + width / 2}
        y={y - 15}
        fill={xirr && xirr > 0 ? '#16a34a' : '#dc2626'}
        textAnchor="middle"
        fontSize="14"
        fontWeight="700"
      >
        XIRR: {xirr ? `${(xirr * 100).toFixed(2)}%` : 'N/A'}
      </text>
    );
  };

  const maxValue = Math.max(...charData.map(d => d.totalValue));

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="text-center text-base">
          {data.title} — {data.duration} ({formatDate(data.startDate)} {'->'}{' '}
          {formatDate(data.endDate)})
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width={width || '100%'} height={height || 500}>
          <BarChart
            data={charData}
            margin={{ top: 40, right: 30, left: 20, bottom: 20 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis
              dataKey="name"
              tick={{ fill: '#374151', fontSize: 14, fontWeight: 600 }}
              axisLine={{ stroke: '#9ca3af' }}
            />
            <YAxis
              label={{
                value: 'Amount (₹)',
                angle: -90,
                position: 'insideLeft',
                style: { fill: '#374151', fontWeight: 600 },
              }}
              tick={{ fill: '#374151', fontSize: 12 }}
              axisLine={{ stroke: '#9ca3af' }}
              domain={[0, Math.round(maxValue * 1.2)]}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend wrapperStyle={{ paddingTop: '20px' }} iconType="square" />

            <Bar
              dataKey="Amount Invested"
              stackId="a"
              fill="#3b82f6"
              radius={[0, 0, 4, 4]}
            >
              <LabelList content={renderCustomizedLabel} />
            </Bar>

            <Bar
              dataKey="Loss"
              stackId="a"
              radius={[4, 4, 0, 0]}
              fill={'#fb2c36'}
            />
            <Bar
              dataKey="Profit"
              stackId="a"
              radius={[4, 4, 0, 0]}
              fill={'#fb923c'}
            >
              {charData.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={
                    entry?.Profit && entry?.Profit > 0 ? '#fb923c' : '#fb2c36'
                  }
                />
              ))}
              <LabelList content={renderCustomizedLabel} />
              <LabelList content={renderXIRRLabel} position="top" />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
};

export default InvestmentComparisonChart;
