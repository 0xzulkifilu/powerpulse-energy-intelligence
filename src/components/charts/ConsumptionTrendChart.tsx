import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { DailyTrendPoint } from '../../types/energy';
import { SOURCE_META, formatKwh, formatNaira } from '../../utils/formatting';

interface ConsumptionTrendChartProps {
  data: DailyTrendPoint[];
  height?: number;
}

export function ConsumptionTrendChart({ data, height = 300 }: ConsumptionTrendChartProps) {
  if (data.length === 0) {
    return (
      <div className="flex h-[260px] items-center justify-center text-sm text-[#525866]">
        No daily telemetry available for this filter range.
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#ECEEE8" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: '#525866', fontSize: 11 }}
            axisLine={{ stroke: '#E4E6E0' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: '#525866', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v: number) => `${v}`}
            width={48}
          />
          <Tooltip
            cursor={{ fill: '#F7F7F4' }}
            content={({ active, payload, label }) => {
              if (!active || !payload || payload.length === 0) return null;
              const point = payload[0]?.payload as DailyTrendPoint;
              return (
                <div className="rounded-md border border-[#E4E6E0] bg-white p-3 text-xs shadow-md">
                  <p className="font-semibold text-[#111827]">{label} ({point.date})</p>
                  <div className="mt-2 space-y-1 font-mono tabular-nums">
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-[#525866]">Grid:</span>
                      <span className="font-medium text-[#111827]">{formatKwh(point.gridKwh)}</span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-[#525866]">Generator:</span>
                      <span className="font-medium text-[#B45309]">{formatKwh(point.generatorKwh)}</span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-[#525866]">Solar PV:</span>
                      <span className="font-medium text-[#14532D]">{formatKwh(point.solarKwh)}</span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-[#525866]">Battery Discharge:</span>
                      <span className="font-medium text-[#4D7C0F]">{formatKwh(point.batteryKwh)}</span>
                    </div>
                    <div className="mt-1.5 border-t border-[#E4E6E0] pt-1.5 flex items-center justify-between gap-4 font-semibold">
                      <span>Total Delivered:</span>
                      <span>{formatKwh(point.totalKwh)}</span>
                    </div>
                    <div className="flex items-center justify-between gap-4 text-[#525866]">
                      <span>Expenditure:</span>
                      <span>{formatNaira(point.expenditureNgn)}</span>
                    </div>
                  </div>
                </div>
              );
            }}
          />
          <Legend
            wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
            iconType="square"
            iconSize={10}
          />
          <Bar
            dataKey="gridKwh"
            name={SOURCE_META.grid.shortLabel}
            stackId="energy"
            fill={SOURCE_META.grid.color}
            radius={[0, 0, 0, 0]}
          />
          <Bar
            dataKey="generatorKwh"
            name={SOURCE_META.generator.shortLabel}
            stackId="energy"
            fill={SOURCE_META.generator.color}
            radius={[0, 0, 0, 0]}
          />
          <Bar
            dataKey="solarKwh"
            name={SOURCE_META.solar.shortLabel}
            stackId="energy"
            fill={SOURCE_META.solar.color}
            radius={[0, 0, 0, 0]}
          />
          <Bar
            dataKey="batteryKwh"
            name="Battery Discharge"
            stackId="energy"
            fill={SOURCE_META.battery.color}
            radius={[2, 2, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
