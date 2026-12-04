import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bot,
  Clock,
  RefreshCw,
  Wallet,
  Zap,
  TrendingUp,
} from 'lucide-react';
import type {
  AiObservationItem,
  EnergyRecord,
  EnergySummary,
  FacilitySettings,
  NavSection,
} from '../../types/energy';
import { generateObservationsWithGemini } from '../../services/aiService';
import { generateDeterministicObservations } from '../../utils/calculations';
import {
  SOURCE_META,
  formatDateTime,
  formatKwh,
  formatNaira,
  formatNumber,
} from '../../utils/formatting';
import { KpiCard } from '../common/KpiCard';
import { EmptyState } from '../common/EmptyState';
import { ConsumptionTrendChart } from '../charts/ConsumptionTrendChart';
import { SourceDistributionChart } from '../charts/SourceDistributionChart';
import { ExpenditureBreakdownChart } from '../charts/ExpenditureBreakdownChart';

interface OverviewPageProps {
  summary: EnergySummary;
  recentRecords: EnergyRecord[];
  settings: FacilitySettings;
  aiConfigured: boolean;
  onAddRecord: () => void;
  onEditRecord: (record: EnergyRecord) => void;
  onNavigate: (section: NavSection) => void;
  onResetFilters: () => void;
}

export function OverviewPage({
  summary,
  recentRecords,
  settings,
  aiConfigured,
  onAddRecord,
  onEditRecord,
  onNavigate,
  onResetFilters,
}: OverviewPageProps) {
  const [observations, setObservations] = useState<AiObservationItem[]>(() =>
    generateDeterministicObservations(summary)
  );
  const [obsSource, setObsSource] = useState<'deterministic' | 'gemini'>('deterministic');
  const [obsLoading, setObsLoading] = useState(false);
  const [obsError, setObsError] = useState<string | null>(null);

  useEffect(() => {
    setObservations(generateDeterministicObservations(summary));
    setObsSource('deterministic');
    setObsError(null);
  }, [summary]);

  const handleRefreshWithGemini = async () => {
    if (summary.recordCount === 0) return;
    setObsLoading(true);
    setObsError(null);
    try {
      const res = await generateObservationsWithGemini({
        facilityName: settings.facilityName,
        summary,
      });
      if (res.observations.length > 0) {
        setObservations(res.observations);
        setObsSource('gemini');
      }
    } catch (err) {
      setObsError(
        err instanceof Error
          ? err.message
          : 'Gemini observations unavailable; showing deterministic observations.'
      );
      setObsSource('deterministic');
    } finally {
      setObsLoading(false);
    }
  };

  if (summary.recordCount === 0) {
    return (
      <EmptyState
        title="No energy records match the selected filters"
        description="Broaden the active date range or building filter, or log a new meter or generator entry to populate operational charts and metrics."
        actionLabel="Log Energy Record"
        onAction={onAddRecord}
        secondaryLabel="Reset Filters"
        onSecondaryAction={onResetFilters}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <section aria-label="Key performance indicators" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Total Energy Consumption"
          value={formatKwh(summary.totalConsumptionKwh, settings.energyUnit)}
          icon={Zap}
          delta={summary.comparison.consumption}
          deltaLabel={summary.comparison.previousLabel}
          helperText={`${summary.recordCount} records · ${summary.dateRangeLabel}`}
          invertTrendMeaning
        />
        <KpiCard
          label="Total Energy Expenditure"
          value={formatNaira(summary.totalExpenditureNgn)}
          icon={Wallet}
          delta={summary.comparison.expenditure}
          deltaLabel={summary.comparison.previousLabel}
          helperText={`Gen share: ${summary.generatorCostSharePct.toFixed(1)}%`}
        />
        <KpiCard
          label="Blended Energy Cost"
          value={
            summary.blendedCostPerKwh !== null
              ? `${formatNaira(summary.blendedCostPerKwh, 2)}/kWh`
              : 'Unavailable'
          }
          icon={TrendingUp}
          delta={summary.comparison.blendedCost}
          deltaLabel={summary.comparison.previousLabel}
          helperText={`Solar share: ${summary.solarSharePct.toFixed(1)}%`}
        />
        <KpiCard
          label="Generator Operating Hours"
          value={`${formatNumber(summary.totalGeneratorHours, 1)} hrs`}
          icon={Clock}
          delta={summary.comparison.generatorHours}
          deltaLabel={summary.comparison.previousLabel}
          helperText={`Fuel: ${formatNumber(summary.totalFuelLitres, 0)} L`}
        />
      </section>

      {/* Primary Consumption Trend + AI Observations */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-stretch">
        <div className="rounded-lg border border-[#E4E6E0] bg-white p-5 xl:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F0F1EC] pb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#111827]">
                Daily Energy Consumption by Source
              </h2>
              <p className="mt-0.5 text-xs text-[#525866]">
                Delivered load in kWh across utility grid, diesel generator, solar PV, and battery discharge.
              </p>
            </div>
            <div className="text-right font-mono text-xs text-[#525866] tabular-nums">
              <span>Primary supply: {formatKwh(summary.primarySourceEnergyKwh)}</span>
              {summary.batteryDischargedKwh > 0 && (
                <span className="block text-[11px]">
                  Battery discharge: {formatKwh(summary.batteryDischargedKwh)}
                </span>
              )}
            </div>
          </div>

          <div className="mt-4">
            <ConsumptionTrendChart data={summary.dailySeries} height={290} />
          </div>
        </div>

        {/* AI-Generated Operational Observations */}
        <div className="flex flex-col justify-between rounded-lg border border-[#E4E6E0] bg-white p-5 xl:col-span-4">
          <div>
            <div className="flex items-start justify-between gap-2 border-b border-[#F0F1EC] pb-4">
              <div>
                <h2 className="font-display text-base font-semibold text-[#111827]">
                  Operational Observations
                </h2>
                <p className="mt-0.5 text-xs text-[#525866]">
                  {obsSource === 'gemini'
                    ? 'Interpreted by Gemini AI from active telemetry'
                    : 'Deterministic baseline observations'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleRefreshWithGemini}
                disabled={obsLoading}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E6E0] bg-[#F7F7F4] px-2.5 py-1.5 text-xs font-medium text-[#111827] hover:bg-[#ECEEE8] disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <RefreshCw className={`h-3 w-3 ${obsLoading ? 'animate-spin' : ''}`} />
                <span>{obsLoading ? 'Analyzing...' : aiConfigured ? 'Gemini Refresh' : 'Run AI Check'}</span>
              </button>
            </div>

            {obsError && (
              <p className="mt-3 rounded-md border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-xs text-[#92400E]">
                {obsError}
              </p>
            )}

            <div className="mt-4 divide-y divide-[#F0F1EC]">
              {observations.map((obs, idx) => (
                <div key={`${obs.title}-${idx}`} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#525866]">
                    <span className="font-medium capitalize text-[#14532D]">{obs.category}</span>
                    <span className="font-mono tabular-nums">{obs.impact}</span>
                  </div>
                  <p className="mt-1 text-xs font-semibold text-[#111827]">{obs.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#525866]">{obs.detail}</p>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('analyst')}
            className="mt-5 flex w-full items-center justify-between rounded-md border border-[#E4E6E0] bg-[#F7F7F4] px-3.5 py-2.5 text-xs font-medium text-[#111827] hover:bg-[#ECEEE8] transition-colors"
          >
            <span className="flex items-center gap-2">
              <Bot className="h-4 w-4 text-[#14532D]" aria-hidden="true" />
              <span>Ask Gemini Energy Analyst</span>
            </span>
            <ArrowRight className="h-3.5 w-3.5 text-[#525866]" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Distribution & Expenditure Breakdown */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-[#E4E6E0] bg-white p-5">
          <div className="border-b border-[#F0F1EC] pb-3.5">
            <h2 className="font-display text-base font-semibold text-[#111827]">
              Energy Source Distribution
            </h2>
            <p className="mt-0.5 text-xs text-[#525866]">
              Share of delivered kWh across Grid, Generator, Solar PV, and Battery Discharge.
            </p>
          </div>
          <div className="mt-4">
            <SourceDistributionChart breakdown={summary.sourceBreakdown} />
          </div>
        </div>

        <div className="rounded-lg border border-[#E4E6E0] bg-white p-5">
          <div className="border-b border-[#F0F1EC] pb-3.5">
            <h2 className="font-display text-base font-semibold text-[#111827]">
              Energy Expenditure Breakdown
            </h2>
            <p className="mt-0.5 text-xs text-[#525866]">
              Total Naira expenditure and unit cost per kWh by energy source.
            </p>
          </div>
          <div className="mt-4">
            <ExpenditureBreakdownChart breakdown={summary.sourceBreakdown} />
          </div>
        </div>
      </section>

      {/* Recent Energy Records Table */}
      <section className="rounded-lg border border-[#E4E6E0] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E6E0] px-5 py-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#111827]">
              Recent Energy Records
            </h2>
            <p className="mt-0.5 text-xs text-[#525866]">
              Latest logged entries in the active filter scope. Click any row to edit.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('records')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#14532D] hover:underline"
          >
            <span>View all {summary.recordCount} records</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E4E6E0] bg-[#F7F7F4] text-[#525866]">
                <th className="px-5 py-3 font-medium">Date & Time</th>
                <th className="px-4 py-3 font-medium">Building</th>
                <th className="px-4 py-3 font-medium">Source</th>
                <th className="px-4 py-3 text-right font-medium">Energy</th>
                <th className="px-4 py-3 text-right font-medium">Expenditure</th>
                <th className="px-5 py-3 font-medium">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F1EC]">
              {recentRecords.slice(0, 6).map((record) => (
                <tr
                  key={record.id}
                  onClick={() => onEditRecord(record)}
                  className="cursor-pointer hover:bg-[#F7F7F4]/80 transition-colors"
                >
                  <td className="px-5 py-3 font-mono text-[#111827] whitespace-nowrap tabular-nums">
                    {formatDateTime(record.timestamp)}
                  </td>
                  <td className="px-4 py-3 text-[#111827] whitespace-nowrap">
                    {record.building}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="font-medium" style={{ color: SOURCE_META[record.source].textColor }}>
                      {SOURCE_META[record.source].label}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-medium text-[#111827] whitespace-nowrap tabular-nums">
                    {formatKwh(record.energyKwh)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-medium text-[#111827] whitespace-nowrap tabular-nums">
                    {formatNaira(record.expenditureNgn)}
                  </td>
                  <td className="px-5 py-3 text-[#525866] max-w-xs truncate">
                    {record.notes || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
