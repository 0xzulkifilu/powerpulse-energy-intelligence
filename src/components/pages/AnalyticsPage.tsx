import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, Fuel, Gauge, Sun } from 'lucide-react';
import type { EnergySummary, FacilitySettings } from '../../types/energy';
import { SOURCE_META, formatKwh, formatNaira, formatNumber } from '../../utils/formatting';
import { EmptyState } from '../common/EmptyState';

interface AnalyticsPageProps {
  summary: EnergySummary;
  settings: FacilitySettings;
  onAddRecord: () => void;
  onResetFilters: () => void;
}

type Granularity = 'daily' | 'weekly' | 'monthly';

export function AnalyticsPage({
  summary,
  settings,
  onAddRecord,
  onResetFilters,
}: AnalyticsPageProps) {
  const [granularity, setGranularity] = useState<Granularity>('daily');

  if (summary.recordCount === 0) {
    return (
      <EmptyState
        title="No analytics data in the current range"
        description="Select a broader date range or clear filters to inspect daily, weekly, monthly, and building-level energy analytics."
        actionLabel="Log Energy Record"
        onAction={onAddRecord}
        secondaryLabel="Reset Filters"
        onSecondaryAction={onResetFilters}
      />
    );
  }

  const seriesData =
    granularity === 'daily'
      ? summary.dailySeries.map((d) => ({
          label: d.label,
          gridKwh: d.gridKwh,
          generatorKwh: d.generatorKwh,
          solarKwh: d.solarKwh,
          batteryKwh: d.batteryKwh,
          totalKwh: d.totalKwh,
          expenditureNgn: d.expenditureNgn,
        }))
      : granularity === 'weekly'
        ? summary.weeklySeries
        : summary.monthlySeries;

  const genItem = summary.sourceBreakdown.find((s) => s.source === 'generator');

  return (
    <div className="space-y-6">
      {/* Top Analytical Metric Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-lg border border-[#E4E6E0] bg-white p-4">
          <div className="flex items-center justify-between text-xs text-[#525866]">
            <span>Primary Supply vs Delivered</span>
            <Gauge className="h-4 w-4 text-[#111827]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-lg font-semibold text-[#111827] tabular-nums">
            {formatKwh(summary.primarySourceEnergyKwh, settings.energyUnit)}
          </p>
          <p className="mt-1 text-[11px] text-[#525866]">
            Excludes {formatKwh(summary.batteryDischargedKwh)} battery discharge to prevent double-counting.
          </p>
        </div>

        <div className="rounded-lg border border-[#E4E6E0] bg-white p-4">
          <div className="flex items-center justify-between text-xs text-[#525866]">
            <span>Generator Fuel Expenditure</span>
            <Fuel className="h-4 w-4 text-[#B45309]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-lg font-semibold text-[#111827] tabular-nums">
            {formatNaira(genItem?.expenditureNgn ?? 0)}
          </p>
          <p className="mt-1 font-mono text-[11px] text-[#525866] tabular-nums">
            {formatNumber(summary.totalFuelLitres, 0)} L · {formatNumber(summary.totalGeneratorHours, 1)} hrs
          </p>
        </div>

        <div className="rounded-lg border border-[#E4E6E0] bg-white p-4">
          <div className="flex items-center justify-between text-xs text-[#525866]">
            <span>Generator Fuel Yield</span>
            <Gauge className="h-4 w-4 text-[#111827]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-lg font-semibold text-[#111827] tabular-nums">
            {summary.fuelEfficiencyKwhPerLitre !== null
              ? `${summary.fuelEfficiencyKwhPerLitre.toFixed(2)} kWh/L`
              : 'Unavailable'}
          </p>
          <p className="mt-1 text-[11px] text-[#525866]">
            Unit gen cost:{' '}
            {genItem?.avgCostPerKwh !== null && genItem?.avgCostPerKwh !== undefined
              ? `${formatNaira(genItem.avgCostPerKwh, 2)}/kWh`
              : 'Unavailable'}
          </p>
        </div>

        <div className="rounded-lg border border-[#E4E6E0] bg-white p-4">
          <div className="flex items-center justify-between text-xs text-[#525866]">
            <span>Solar PV Contribution</span>
            <Sun className="h-4 w-4 text-[#14532D]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-lg font-semibold text-[#14532D] tabular-nums">
            {summary.solarSharePct.toFixed(1)}%
          </p>
          <p className="mt-1 font-mono text-[11px] text-[#525866] tabular-nums">
            {formatKwh(summary.sourceBreakdown.find((s) => s.source === 'solar')?.kwh ?? 0)} generated
          </p>
        </div>
      </section>

      {/* Granularity Consumption & Expenditure Series */}
      <section className="rounded-lg border border-[#E4E6E0] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F0F1EC] pb-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#111827]">
              Consumption & Expenditure Cadence
            </h2>
            <p className="mt-0.5 text-xs text-[#525866]">
              Switch between daily, weekly, and monthly aggregations computed from recorded logs.
            </p>
          </div>

          <div
            role="group"
            aria-label="Chart granularity"
            className="inline-flex rounded-md border border-[#E4E6E0] bg-[#F7F7F4] p-1"
          >
            {(['daily', 'weekly', 'monthly'] as Granularity[]).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGranularity(g)}
                className={`rounded px-3 py-1 text-xs font-medium capitalize transition-colors ${
                  granularity === g
                    ? 'bg-white text-[#111827] shadow-xs'
                    : 'text-[#525866] hover:text-[#111827]'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div>
            <h3 className="mb-3 text-xs font-semibold text-[#525866]">
              Energy Mix ({granularity} kWh)
            </h3>
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={seriesData} margin={{ top: 6, right: 8, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ECEEE8" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: '#525866', fontSize: 11 }} axisLine={{ stroke: '#E4E6E0' }} tickLine={false} />
                  <YAxis tick={{ fill: '#525866', fontSize: 11 }} axisLine={false} tickLine={false} width={46} />
                  <Tooltip
                    formatter={(value, name) => [
                      formatKwh(typeof value === 'number' ? value : Number(value ?? 0)),
                      String(name ?? ''),
                    ]}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} iconSize={10} />
                  <Bar dataKey="gridKwh" name="Grid" stackId="s" fill={SOURCE_META.grid.color} />
                  <Bar dataKey="generatorKwh" name="Generator" stackId="s" fill={SOURCE_META.generator.color} />
                  <Bar dataKey="solarKwh" name="Solar PV" stackId="s" fill={SOURCE_META.solar.color} />
                  <Bar dataKey="batteryKwh" name="Battery Discharge" stackId="s" fill={SOURCE_META.battery.color} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div>
            <h3 className="mb-3 text-xs font-semibold text-[#525866]">
              Expenditure Trend ({granularity} ₦)
            </h3>
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={seriesData} margin={{ top: 6, right: 12, left: 4, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ECEEE8" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: '#525866', fontSize: 11 }} axisLine={{ stroke: '#E4E6E0' }} tickLine={false} />
                  <YAxis
                    tick={{ fill: '#525866', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={54}
                    tickFormatter={(v: number) =>
                      v >= 1000000 ? `₦${(v / 1000000).toFixed(1)}M` : `₦${Math.round(v / 1000)}k`
                    }
                  />
                  <Tooltip
                    formatter={(value) => [
                      formatNaira(typeof value === 'number' ? value : Number(value ?? 0)),
                      'Expenditure',
                    ]}
                  />
                  <Line
                    type="monotone"
                    dataKey="expenditureNgn"
                    name="Expenditure (₦)"
                    stroke="#14532D"
                    strokeWidth={2.5}
                    dot={{ r: 3.5, fill: '#14532D' }}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>

      {/* Building Comparison + Source Unit Economics */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-lg border border-[#E4E6E0] bg-white p-5 lg:col-span-7">
          <div className="border-b border-[#F0F1EC] pb-3.5">
            <h2 className="font-display text-base font-semibold text-[#111827]">
              Building / Zone Comparison
            </h2>
            <p className="mt-0.5 text-xs text-[#525866]">
              Consumption, expenditure, generator runtime, and solar penetration per building.
            </p>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E4E6E0] bg-[#F7F7F4] text-[#525866]">
                  <th className="px-3 py-2.5 font-medium">Building</th>
                  <th className="px-3 py-2.5 text-right font-medium">Delivered</th>
                  <th className="px-3 py-2.5 text-right font-medium">Expenditure</th>
                  <th className="px-3 py-2.5 text-right font-medium">Blended Cost</th>
                  <th className="px-3 py-2.5 text-right font-medium">Gen Hours</th>
                  <th className="px-3 py-2.5 text-right font-medium">Solar %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F1EC]">
                {summary.buildingBreakdown.map((b) => (
                  <tr key={b.building}>
                    <td className="px-3 py-3 font-medium text-[#111827]">{b.building}</td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums">
                      {formatKwh(b.totalKwh)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums">
                      {formatNaira(b.expenditureNgn)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums">
                      {b.avgCostPerKwh !== null
                        ? `${formatNaira(b.avgCostPerKwh, 2)}/kWh`
                        : 'Unavailable'}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums">
                      {formatNumber(b.generatorHours, 1)} h
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-[#14532D] tabular-nums">
                      {b.solarSharePct.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Detected Anomalies */}
        <div className="rounded-lg border border-[#E4E6E0] bg-white p-5 lg:col-span-5">
          <div className="border-b border-[#F0F1EC] pb-3.5">
            <h2 className="font-display text-base font-semibold text-[#111827]">
              Spending & Efficiency Flags
            </h2>
            <p className="mt-0.5 text-xs text-[#525866]">
              Deterministic threshold alerts derived from active records.
            </p>
          </div>

          <div className="mt-4 space-y-3">
            {summary.anomalies.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#525866]">
                No abnormal spending spikes or efficiency thresholds triggered in this range.
              </p>
            ) : (
              summary.anomalies.map((item) => (
                <div
                  key={item.id}
                  className="rounded-md border border-[#E4E6E0] bg-[#F7F7F4] p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#111827]">
                      <AlertTriangle
                        className={`h-3.5 w-3.5 ${
                          item.severity === 'critical'
                            ? 'text-[#B91C1C]'
                            : item.severity === 'warning'
                              ? 'text-[#B45309]'
                              : 'text-[#14532D]'
                        }`}
                      />
                      <span>{item.title}</span>
                    </span>
                    <span className="font-mono text-[11px] font-medium text-[#525866] tabular-nums">
                      {item.metricValue}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#525866]">
                    {item.description}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
