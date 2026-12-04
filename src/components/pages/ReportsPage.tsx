import React, { useEffect, useState } from 'react';
import { Download, Printer, Sparkles } from 'lucide-react';
import type {
  AiReportResponse,
  EnergyRecord,
  EnergySummary,
  FacilitySettings,
} from '../../types/energy';
import { generateReportWithGemini } from '../../services/aiService';
import {
  exportRecordsToCsv,
  generateDeterministicFallbackReport,
} from '../../utils/calculations';
import { formatKwh, formatNaira, formatNumber } from '../../utils/formatting';

interface ReportsPageProps {
  records: EnergyRecord[];
  summary: EnergySummary;
  settings: FacilitySettings;
  isDemoMode: boolean;
}

type ReportType = 'weekly' | 'monthly' | 'performance';

export function ReportsPage({
  records,
  summary,
  settings,
  isDemoMode,
}: ReportsPageProps) {
  const [reportType, setReportType] = useState<ReportType>('weekly');
  const [report, setReport] = useState<AiReportResponse>(() =>
    generateDeterministicFallbackReport('weekly', summary, settings.facilityName)
  );
  const [loading, setLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    setReport(
      generateDeterministicFallbackReport(reportType, summary, settings.facilityName)
    );
    setAiError(null);
  }, [reportType, summary, settings.facilityName]);

  const handleGenerateGeminiReport = async () => {
    setLoading(true);
    setAiError(null);
    try {
      const res = await generateReportWithGemini({
        reportType,
        facilityName: settings.facilityName,
        summary,
      });
      setReport(res);
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : 'Gemini narrative unavailable; deterministic report preserved.'
      );
      setReport(
        generateDeterministicFallbackReport(reportType, summary, settings.facilityName)
      );
    } finally {
      setLoading(false);
    }
  };

  const handleExportCsv = () => {
    const csv = exportRecordsToCsv(records);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `powerpulse-report-${reportType}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Controls Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E4E6E0] bg-white p-4">
        <div
          role="group"
          aria-label="Report type"
          className="inline-flex flex-wrap gap-1 rounded-md border border-[#E4E6E0] bg-[#F7F7F4] p-1"
        >
          {[
            { id: 'weekly' as const, label: 'Weekly Report' },
            { id: 'monthly' as const, label: 'Monthly Report' },
            { id: 'performance' as const, label: 'Performance Summary' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setReportType(item.id)}
              className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                reportType === item.id
                  ? 'bg-white text-[#111827] shadow-xs'
                  : 'text-[#525866] hover:text-[#111827]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleGenerateGeminiReport}
            disabled={loading || summary.recordCount === 0}
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#14532D] px-3.5 text-xs font-medium text-white hover:bg-[#166534] disabled:opacity-50 whitespace-nowrap"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{loading ? 'Generating Narrative...' : 'Generate Gemini Report'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={records.length === 0}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E4E6E0] bg-white px-3 text-xs font-medium text-[#111827] hover:bg-[#F7F7F4] disabled:opacity-50 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E4E6E0] bg-white px-3 text-xs font-medium text-[#111827] hover:bg-[#F7F7F4] whitespace-nowrap"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Print / Save PDF</span>
          </button>
        </div>
      </div>

      {aiError && (
        <div className="no-print rounded-md border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-xs text-[#92400E]">
          {aiError}
        </div>
      )}

      {/* Printable Formal Report */}
      <article className="print-container rounded-lg border border-[#E4E6E0] bg-white p-6 sm:p-8 space-y-6">
        <header className="border-b border-[#E4E6E0] pb-5 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#14532D]">
              PowerPulse Energy Intelligence Report {isDemoMode ? '· DEMO DATA' : ''}
            </p>
            <h2 className="mt-1 font-display text-xl font-bold text-[#111827]">
              {report.reportTitle}
            </h2>
            <p className="mt-1 text-xs text-[#525866]">
              Scope: {summary.dateRangeLabel} · {summary.recordCount} recorded entries · Prepared for {settings.managerName}
            </p>
          </div>

          <div className="text-right text-xs text-[#525866] font-mono tabular-nums">
            <p>Generated: {new Date().toLocaleDateString('en-NG')}</p>
            <p>Model: {report.modelUsed}</p>
          </div>
        </header>

        {/* Summary Metrics */}
        <div className="grid grid-cols-2 gap-4 rounded-md border border-[#E4E6E0] bg-[#F7F7F4] p-4 sm:grid-cols-4">
          <div>
            <p className="text-[11px] text-[#525866]">Delivered Consumption</p>
            <p className="mt-1 font-mono text-base font-semibold text-[#111827] tabular-nums">
              {formatKwh(summary.totalConsumptionKwh, settings.energyUnit)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#525866]">Total Expenditure</p>
            <p className="mt-1 font-mono text-base font-semibold text-[#111827] tabular-nums">
              {formatNaira(summary.totalExpenditureNgn)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#525866]">Blended Unit Cost</p>
            <p className="mt-1 font-mono text-base font-semibold text-[#111827] tabular-nums">
              {summary.blendedCostPerKwh !== null
                ? `${formatNaira(summary.blendedCostPerKwh, 2)}/kWh`
                : 'Unavailable'}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#525866]">Generator Runtime</p>
            <p className="mt-1 font-mono text-base font-semibold text-[#111827] tabular-nums">
              {formatNumber(summary.totalGeneratorHours, 1)} hrs
            </p>
          </div>
        </div>

        {/* Narrative Sections */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <h3 className="font-display text-sm font-semibold text-[#111827]">
              Executive Summary
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#374151]">
              {report.executiveSummary}
            </p>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-[#111827]">
              Cost Drivers Analysis
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#374151]">
              {report.costDriversAnalysis}
            </p>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-[#111827]">
              Generator & Fuel Assessment
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#374151]">
              {report.generatorAndFuelAssessment}
            </p>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-[#111827]">
              Solar PV & Storage Assessment
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#374151]">
              {report.solarAndStorageAssessment}
            </p>
          </div>
        </div>

        {/* Expenditure Breakdown Table */}
        <div>
          <h3 className="mb-3 font-display text-sm font-semibold text-[#111827]">
            Energy Source Expenditure Breakdown
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E4E6E0] bg-[#F7F7F4] text-[#525866]">
                  <th className="px-3 py-2.5 font-medium">Energy Source</th>
                  <th className="px-3 py-2.5 text-right font-medium">Records</th>
                  <th className="px-3 py-2.5 text-right font-medium">Energy (kWh)</th>
                  <th className="px-3 py-2.5 text-right font-medium">Energy Share</th>
                  <th className="px-3 py-2.5 text-right font-medium">Expenditure (₦)</th>
                  <th className="px-3 py-2.5 text-right font-medium">Spend Share</th>
                  <th className="px-3 py-2.5 text-right font-medium">Avg ₦/kWh</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F1EC]">
                {summary.sourceBreakdown.map((item) => (
                  <tr key={item.source}>
                    <td className="px-3 py-2.5 font-medium text-[#111827]">{item.label}</td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">{item.recordCount}</td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">{formatKwh(item.kwh)}</td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">{item.sharePct.toFixed(1)}%</td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">{formatNaira(item.expenditureNgn)}</td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">{item.expenditureSharePct.toFixed(1)}%</td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                      {item.avgCostPerKwh !== null ? formatNaira(item.avgCostPerKwh, 2) : 'Unavailable'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recommendations & Data Notes */}
        <div className="border-t border-[#E4E6E0] pt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
          <div>
            <h3 className="font-display text-sm font-semibold text-[#111827]">
              Actionable Recommendations
            </h3>
            <ul className="mt-2 space-y-1.5 text-xs text-[#374151]">
              {report.recommendations.map((rec, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="font-mono font-semibold text-[#14532D]">{i + 1}.</span>
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-[#111827]">
              Data Integrity Notes
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#525866]">
              {report.dataIntegrityNotes}
            </p>
          </div>
        </div>
      </article>
    </div>
  );
}
