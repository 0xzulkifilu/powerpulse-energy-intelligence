import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { SourceBreakdownItem } from '../../types/energy';
import { SOURCE_META, formatKwh, formatNaira } from '../../utils/formatting';

interface ExpenditureBreakdownChartProps {
  breakdown: SourceBreakdownItem[];
}

export function ExpenditureBreakdownChart({ breakdown }: ExpenditureBreakdownChartProps) {
  const active = breakdown.filter((b) => b.expenditureNgn > 0 || b.kwh > 0);
  if (active.length === 0) {
    return (
      <div className="flex h-[240px] items-center justify-center text-sm text-[#525866]">
        No expenditure records in this filter range.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="h-[210px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={active}
            layout="vertical"
            margin={{ top: 4, right: 20, left: 8, bottom: 4 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#ECEEE8" horizontal={false} />
            <XAxis
              type="number"
              tick={{ fill: '#525866', fontSize: 11 }}
              axisLine={{ stroke: '#E4E6E0' }}
              tickLine={false}
              tickFormatter={(v: number) =>
                v >= 1000000
                  ? `₦${(v / 1000000).toFixed(1)}M`
                  : v >= 1000
                    ? `₦${Math.round(v / 1000)}k`
                    : `₦${v}`
              }
            />
            <YAxis
              type="category"
              dataKey="label"
              width={154}
              tick={{ fill: '#111827', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: '#F7F7F4' }}
              content={({ active: isActive, payload }) => {
                if (!isActive || !payload || payload.length === 0) return null;
                const item = payload[0].payload as SourceBreakdownItem;
                return (
                  <div className="rounded-md border border-[#E4E6E0] bg-white p-2.5 text-xs shadow-md">
                    <p className="font-semibold text-[#111827]">{item.label}</p>
                    <p className="mt-1 font-mono tabular-nums text-[#111827]">
                      Spend: {formatNaira(item.expenditureNgn)} ({item.expenditureSharePct.toFixed(1)}%)
                    </p>
                    <p className="font-mono tabular-nums text-[#525866]">
                      Delivered: {formatKwh(item.kwh)}
                    </p>
                    <p className="font-mono tabular-nums text-[#525866]">
                      Unit cost: {formatNaira(item.avgCostPerKwh, 2)}/kWh
                    </p>
                  </div>
                );
              }}
            />
            <Bar dataKey="expenditureNgn" radius={[0, 3, 3, 0]} barSize={22}>
              {active.map((entry) => (
                <Cell key={entry.source} fill={SOURCE_META[entry.source].color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-2 gap-3 border-t border-[#F0F1EC] pt-3 sm:grid-cols-4">
        {breakdown.map((item) => (
          <div key={item.source}>
            <p className="text-[11px] text-[#525866] truncate">{SOURCE_META[item.source].shortLabel} Unit Cost</p>
            <p className="mt-0.5 font-mono text-xs font-semibold text-[#111827] tabular-nums">
              {item.avgCostPerKwh !== null ? `${formatNaira(item.avgCostPerKwh, 2)}/kWh` : 'Unavailable'}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
