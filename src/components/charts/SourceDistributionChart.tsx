import React from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import type { SourceBreakdownItem } from '../../types/energy';
import { SOURCE_META, formatKwh, formatNaira } from '../../utils/formatting';

interface SourceDistributionChartProps {
  breakdown: SourceBreakdownItem[];
}

export function SourceDistributionChart({ breakdown }: SourceDistributionChartProps) {
  const activeItems = breakdown.filter((item) => item.kwh > 0);

  if (activeItems.length === 0) {
    return (
      <div className="flex h-[240px] items-center justify-center text-sm text-[#525866]">
        No consumption share data in this filter range.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
      <div className="h-[220px] sm:col-span-5">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={activeItems}
              dataKey="kwh"
              nameKey="label"
              cx="50%"
              cy="50%"
              innerRadius={52}
              outerRadius={84}
              paddingAngle={2}
              stroke="#FFFFFF"
              strokeWidth={2}
            >
              {activeItems.map((entry) => (
                <Cell key={entry.source} fill={SOURCE_META[entry.source].color} />
              ))}
            </Pie>
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload || payload.length === 0) return null;
                const item = payload[0].payload as SourceBreakdownItem;
                return (
                  <div className="rounded-md border border-[#E4E6E0] bg-white p-2.5 text-xs shadow-md">
                    <p className="font-semibold text-[#111827]">{item.label}</p>
                    <p className="mt-1 font-mono tabular-nums text-[#111827]">
                      {formatKwh(item.kwh)} ({item.sharePct.toFixed(1)}%)
                    </p>
                    <p className="font-mono tabular-nums text-[#525866]">
                      {formatNaira(item.expenditureNgn)}
                    </p>
                  </div>
                );
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div className="space-y-3 sm:col-span-7">
        {breakdown.map((item) => (
          <div key={item.source} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-xs"
                  style={{ backgroundColor: SOURCE_META[item.source].color }}
                  aria-hidden="true"
                />
                <span className="font-medium text-[#111827] truncate">{item.label}</span>
              </div>
              <div className="flex items-center gap-3 font-mono tabular-nums shrink-0">
                <span className="text-[#525866]">{formatKwh(item.kwh)}</span>
                <span className="w-12 text-right font-semibold text-[#111827]">
                  {item.sharePct.toFixed(1)}%
                </span>
              </div>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EFEFE9]">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.min(100, item.sharePct)}%`,
                  backgroundColor: SOURCE_META[item.source].color,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
