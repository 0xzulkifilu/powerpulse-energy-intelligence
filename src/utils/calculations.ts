import type {
  AiAnalysisResponse,
  AiObservationItem,
  AiReportResponse,
  AppNotification,
  BuildingBreakdownItem,
  DailyTrendPoint,
  EnergyAnomaly,
  EnergyRecord,
  EnergySource,
  EnergySummary,
  FilterState,
  MetricDelta,
  PeriodComparison,
  PeriodSeriesPoint,
  SourceBreakdownItem,
} from '../types/energy';
import { SOURCE_META, formatDateShort, formatKwh, formatNaira } from './formatting';

const ALL_SOURCES: EnergySource[] = ['grid', 'generator', 'solar', 'battery'];

export type SortField = 'timestamp' | 'energyKwh' | 'expenditureNgn' | 'source' | 'building';
export type SortDirection = 'asc' | 'desc';

export function getDateWindow(
  filter: Pick<FilterState, 'datePreset' | 'customStartDate' | 'customEndDate'>,
  referenceDate: Date = new Date()
): { start: Date | null; end: Date | null; label: string; spanDays: number | null } {
  const endOfToday = new Date(referenceDate);
  endOfToday.setHours(23, 59, 59, 999);

  if (filter.datePreset === 'all') {
    return { start: null, end: null, label: 'All Recorded Dates', spanDays: null };
  }

  if (filter.datePreset === 'custom') {
    const start = filter.customStartDate ? new Date(`${filter.customStartDate}T00:00:00`) : null;
    const end = filter.customEndDate ? new Date(`${filter.customEndDate}T23:59:59.999`) : null;
    const validStart = start && !Number.isNaN(start.getTime()) ? start : null;
    const validEnd = end && !Number.isNaN(end.getTime()) ? end : null;

    let spanDays: number | null = null;
    if (validStart && validEnd && validEnd >= validStart) {
      spanDays = Math.max(
        1,
        Math.round((validEnd.getTime() - validStart.getTime()) / (24 * 60 * 60 * 1000))
      );
    }

    const label =
      validStart && validEnd
        ? `${filter.customStartDate} to ${filter.customEndDate}`
        : validStart
          ? `From ${filter.customStartDate}`
          : validEnd
            ? `Until ${filter.customEndDate}`
            : 'Custom Range';

    return { start: validStart, end: validEnd, label, spanDays };
  }

  const daysMap: Record<'7d' | '14d' | '30d', number> = {
    '7d': 7,
    '14d': 14,
    '30d': 30,
  };
  const spanDays = daysMap[filter.datePreset];
  const start = new Date(endOfToday);
  start.setDate(start.getDate() - (spanDays - 1));
  start.setHours(0, 0, 0, 0);

  return {
    start,
    end: endOfToday,
    label: `Last ${spanDays} Days`,
    spanDays,
  };
}

export function filterRecords(
  records: EnergyRecord[],
  filter: FilterState,
  referenceDate: Date = new Date()
): EnergyRecord[] {
  const { start, end } = getDateWindow(filter, referenceDate);
  const query = filter.searchQuery.trim().toLowerCase();

  return records.filter((record) => {
    const ts = new Date(record.timestamp);
    if (Number.isNaN(ts.getTime())) return false;
    if (start && ts < start) return false;
    if (end && ts > end) return false;
    if (filter.building !== 'all' && record.building !== filter.building) return false;
    if (filter.source !== 'all' && record.source !== filter.source) return false;

    if (query) {
      const haystack = [
        record.building,
        record.facility,
        SOURCE_META[record.source].label,
        record.notes,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });
}

export function sortRecords(
  records: EnergyRecord[],
  sortBy: SortField = 'timestamp',
  sortDir: SortDirection = 'desc'
): EnergyRecord[] {
  const dir = sortDir === 'asc' ? 1 : -1;
  return [...records].sort((a, b) => {
    switch (sortBy) {
      case 'timestamp':
        return (new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()) * dir;
      case 'energyKwh':
        return (a.energyKwh - b.energyKwh) * dir;
      case 'expenditureNgn':
        return (a.expenditureNgn - b.expenditureNgn) * dir;
      case 'source':
        return a.source.localeCompare(b.source) * dir;
      case 'building':
        return a.building.localeCompare(b.building) * dir;
    }
  });
}

function getDeliveredKwh(record: EnergyRecord): number {
  if (record.source === 'battery' && record.batteryAction === 'charge') {
    return 0;
  }
  return record.energyKwh;
}

function getPrimarySupplyKwh(record: EnergyRecord): number {
  if (record.source === 'battery') {
    return 0;
  }
  return record.energyKwh;
}

function computeDelta(current: number | null, previous: number | null): MetricDelta {
  if (
    current === null ||
    previous === null ||
    !Number.isFinite(current) ||
    !Number.isFinite(previous) ||
    previous === 0
  ) {
    return {
      previousValue: previous,
      changePct: null,
      direction: 'unavailable',
    };
  }
  const pct = ((current - previous) / Math.abs(previous)) * 100;
  const rounded = Math.round(pct * 10) / 10;
  return {
    previousValue: previous,
    changePct: rounded,
    direction: rounded > 0.2 ? 'up' : rounded < -0.2 ? 'down' : 'flat',
  };
}

function toIsoDay(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getWeekStartIso(date: Date): string {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  const day = copy.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diffToMonday);
  return toIsoDay(copy);
}

function computeAggregateTotals(records: EnergyRecord[]) {
  let totalConsumptionKwh = 0;
  let primarySourceEnergyKwh = 0;
  let batteryDischargedKwh = 0;
  let batteryChargedKwh = 0;
  let totalExpenditureNgn = 0;
  let totalGeneratorHours = 0;
  let totalFuelLitres = 0;

  for (const r of records) {
    totalExpenditureNgn += r.expenditureNgn;
    if (r.source === 'battery') {
      if (r.batteryAction === 'charge') {
        batteryChargedKwh += r.energyKwh;
      } else {
        batteryDischargedKwh += r.energyKwh;
        totalConsumptionKwh += r.energyKwh;
      }
    } else {
      totalConsumptionKwh += r.energyKwh;
      primarySourceEnergyKwh += r.energyKwh;
    }

    if (r.source === 'generator') {
      totalGeneratorHours += r.generatorHours ?? 0;
      totalFuelLitres += r.fuelLitres ?? 0;
    }
  }

  const blendedCostPerKwh =
    totalConsumptionKwh > 0 ? totalExpenditureNgn / totalConsumptionKwh : null;

  return {
    totalConsumptionKwh,
    primarySourceEnergyKwh,
    batteryDischargedKwh,
    batteryChargedKwh,
    totalExpenditureNgn,
    blendedCostPerKwh,
    totalGeneratorHours,
    totalFuelLitres,
  };
}

export function detectAnomalies(
  records: EnergyRecord[],
  dailySeries: DailyTrendPoint[],
  sourceBreakdown: SourceBreakdownItem[],
  totalExpenditureNgn: number
): EnergyAnomaly[] {
  const anomalies: EnergyAnomaly[] = [];
  if (records.length === 0) return anomalies;

  // 1. High daily expenditure spike (> 1.45x mean daily spend when >= 3 days exist)
  if (dailySeries.length >= 3) {
    const avgDailySpend =
      dailySeries.reduce((sum, d) => sum + d.expenditureNgn, 0) / dailySeries.length;
    const peakDay = [...dailySeries].sort((a, b) => b.expenditureNgn - a.expenditureNgn)[0];
    if (avgDailySpend > 0 && peakDay && peakDay.expenditureNgn > avgDailySpend * 1.45) {
      const ratio = ((peakDay.expenditureNgn / avgDailySpend - 1) * 100).toFixed(0);
      anomalies.push({
        id: `spike-${peakDay.date}`,
        severity: 'critical',
        title: `Expenditure spike on ${peakDay.label}`,
        description: `Daily expenditure reached ${formatNaira(peakDay.expenditureNgn)}, which is ${ratio}% above the period daily average of ${formatNaira(avgDailySpend)}.`,
        metricValue: `+${ratio}% vs avg`,
        date: peakDay.date,
      });
    }
  }

  // 2. Heavy generator expenditure share (> 45% of total spend)
  const gen = sourceBreakdown.find((s) => s.source === 'generator');
  if (gen && totalExpenditureNgn > 0 && gen.expenditureSharePct > 45) {
    anomalies.push({
      id: 'gen-cost-dominance',
      severity: 'warning',
      title: 'Diesel generator dominates expenditure',
      description: `Generator operations account for ${gen.expenditureSharePct.toFixed(1)}% (${formatNaira(gen.expenditureNgn)}) of total energy spend while supplying ${gen.sharePct.toFixed(1)}% of kWh.`,
      metricValue: `${gen.expenditureSharePct.toFixed(1)}% of spend`,
    });
  }

  // 3. Elevated generator unit cost (> ₦340/kWh)
  if (gen && gen.avgCostPerKwh !== null && gen.avgCostPerKwh > 340) {
    anomalies.push({
      id: 'gen-unit-cost',
      severity: 'info',
      title: 'High thermal unit generation cost',
      description: `Recorded generator energy averaged ${formatNaira(gen.avgCostPerKwh, 2)}/kWh. Increasing daytime PV and battery peak-shaving lowers marginal kWh cost.`,
      metricValue: `${formatNaira(gen.avgCostPerKwh, 0)}/kWh`,
    });
  }

  // 4. Low solar contribution (< 15% of total delivered energy)
  const solar = sourceBreakdown.find((s) => s.source === 'solar');
  if (solar && solar.sharePct > 0 && solar.sharePct < 15) {
    anomalies.push({
      id: 'low-solar-share',
      severity: 'warning',
      title: 'Solar PV contribution below 15%',
      description: `Solar PV contributed ${solar.sharePct.toFixed(1)}% (${formatKwh(solar.kwh)}) of delivered load in this window.`,
      metricValue: `${solar.sharePct.toFixed(1)}% share`,
    });
  }

  return anomalies;
}

export function calculateEnergySummary(
  filteredRecords: EnergyRecord[],
  allRecords: EnergyRecord[],
  filter: FilterState,
  referenceDate: Date = new Date()
): EnergySummary {
  const window = getDateWindow(filter, referenceDate);
  const totals = computeAggregateTotals(filteredRecords);

  // Source breakdown
  const sourceAcc = new Map<
    EnergySource,
    { kwh: number; expenditureNgn: number; recordCount: number }
  >();
  for (const s of ALL_SOURCES) {
    sourceAcc.set(s, { kwh: 0, expenditureNgn: 0, recordCount: 0 });
  }

  for (const r of filteredRecords) {
    const cur = sourceAcc.get(r.source)!;
    cur.kwh += getDeliveredKwh(r);
    cur.expenditureNgn += r.expenditureNgn;
    cur.recordCount += 1;
  }

  const sourceBreakdown: SourceBreakdownItem[] = ALL_SOURCES.map((source) => {
    const item = sourceAcc.get(source)!;
    return {
      source,
      label: SOURCE_META[source].label,
      kwh: item.kwh,
      sharePct:
        totals.totalConsumptionKwh > 0
          ? (item.kwh / totals.totalConsumptionKwh) * 100
          : 0,
      expenditureNgn: item.expenditureNgn,
      expenditureSharePct:
        totals.totalExpenditureNgn > 0
          ? (item.expenditureNgn / totals.totalExpenditureNgn) * 100
          : 0,
      avgCostPerKwh: item.kwh > 0 ? item.expenditureNgn / item.kwh : null,
      recordCount: item.recordCount,
    };
  });

  // Daily series
  const dailyMap = new Map<string, DailyTrendPoint>();
  const weeklyMap = new Map<string, PeriodSeriesPoint>();
  const monthlyMap = new Map<string, PeriodSeriesPoint>();
  const buildingMap = new Map<
    string,
    {
      totalKwh: number;
      expenditureNgn: number;
      generatorHours: number;
      solarKwh: number;
      recordCount: number;
    }
  >();

  let minTs: number | null = null;
  let maxTs: number | null = null;

  for (const r of filteredRecords) {
    const dt = new Date(r.timestamp);
    if (Number.isNaN(dt.getTime())) continue;
    const ms = dt.getTime();
    if (minTs === null || ms < minTs) minTs = ms;
    if (maxTs === null || ms > maxTs) maxTs = ms;

    const dayKey = toIsoDay(dt);
    const existingDay = dailyMap.get(dayKey) ?? {
      date: dayKey,
      label: formatDateShort(dt.toISOString()),
      gridKwh: 0,
      generatorKwh: 0,
      solarKwh: 0,
      batteryKwh: 0,
      totalKwh: 0,
      primaryGenerationKwh: 0,
      expenditureNgn: 0,
      generatorHours: 0,
      fuelLitres: 0,
    };

    const delivered = getDeliveredKwh(r);
    const primary = getPrimarySupplyKwh(r);

    if (r.source === 'grid') existingDay.gridKwh += delivered;
    if (r.source === 'generator') {
      existingDay.generatorKwh += delivered;
      existingDay.generatorHours += r.generatorHours ?? 0;
      existingDay.fuelLitres += r.fuelLitres ?? 0;
    }
    if (r.source === 'solar') existingDay.solarKwh += delivered;
    if (r.source === 'battery') existingDay.batteryKwh += delivered;
    existingDay.totalKwh += delivered;
    existingDay.primaryGenerationKwh += primary;
    existingDay.expenditureNgn += r.expenditureNgn;
    dailyMap.set(dayKey, existingDay);

    // Weekly bucket
    const weekKey = getWeekStartIso(dt);
    const existingWeek = weeklyMap.get(weekKey) ?? {
      periodKey: weekKey,
      label: `Wk of ${formatDateShort(`${weekKey}T00:00:00`)}`,
      gridKwh: 0,
      generatorKwh: 0,
      solarKwh: 0,
      batteryKwh: 0,
      totalKwh: 0,
      expenditureNgn: 0,
      avgCostPerKwh: null,
    };
    if (r.source === 'grid') existingWeek.gridKwh += delivered;
    if (r.source === 'generator') existingWeek.generatorKwh += delivered;
    if (r.source === 'solar') existingWeek.solarKwh += delivered;
    if (r.source === 'battery') existingWeek.batteryKwh += delivered;
    existingWeek.totalKwh += delivered;
    existingWeek.expenditureNgn += r.expenditureNgn;
    weeklyMap.set(weekKey, existingWeek);

    // Monthly bucket
    const monthKey = dayKey.slice(0, 7);
    const existingMonth = monthlyMap.get(monthKey) ?? {
      periodKey: monthKey,
      label: dt.toLocaleDateString('en-NG', { month: 'short', year: 'numeric' }),
      gridKwh: 0,
      generatorKwh: 0,
      solarKwh: 0,
      batteryKwh: 0,
      totalKwh: 0,
      expenditureNgn: 0,
      avgCostPerKwh: null,
    };
    if (r.source === 'grid') existingMonth.gridKwh += delivered;
    if (r.source === 'generator') existingMonth.generatorKwh += delivered;
    if (r.source === 'solar') existingMonth.solarKwh += delivered;
    if (r.source === 'battery') existingMonth.batteryKwh += delivered;
    existingMonth.totalKwh += delivered;
    existingMonth.expenditureNgn += r.expenditureNgn;
    monthlyMap.set(monthKey, existingMonth);

    // Building comparison
    const b = buildingMap.get(r.building) ?? {
      totalKwh: 0,
      expenditureNgn: 0,
      generatorHours: 0,
      solarKwh: 0,
      recordCount: 0,
    };
    b.totalKwh += delivered;
    b.expenditureNgn += r.expenditureNgn;
    if (r.source === 'generator') b.generatorHours += r.generatorHours ?? 0;
    if (r.source === 'solar') b.solarKwh += delivered;
    b.recordCount += 1;
    buildingMap.set(r.building, b);
  }

  const dailySeries = [...dailyMap.values()].sort((a, b) => a.date.localeCompare(b.date));

  const weeklySeries = [...weeklyMap.values()]
    .sort((a, b) => a.periodKey.localeCompare(b.periodKey))
    .map((w) => ({
      ...w,
      avgCostPerKwh: w.totalKwh > 0 ? w.expenditureNgn / w.totalKwh : null,
    }));

  const monthlySeries = [...monthlyMap.values()]
    .sort((a, b) => a.periodKey.localeCompare(b.periodKey))
    .map((m) => ({
      ...m,
      avgCostPerKwh: m.totalKwh > 0 ? m.expenditureNgn / m.totalKwh : null,
    }));

  const buildingBreakdown: BuildingBreakdownItem[] = [...buildingMap.entries()]
    .map(([building, stats]) => ({
      building,
      totalKwh: stats.totalKwh,
      expenditureNgn: stats.expenditureNgn,
      avgCostPerKwh: stats.totalKwh > 0 ? stats.expenditureNgn / stats.totalKwh : null,
      generatorHours: stats.generatorHours,
      solarSharePct: stats.totalKwh > 0 ? (stats.solarKwh / stats.totalKwh) * 100 : 0,
      recordCount: stats.recordCount,
    }))
    .sort((a, b) => b.expenditureNgn - a.expenditureNgn);

  // Previous period comparison (only when a bounded window has matching prior records)
  let comparison: PeriodComparison = {
    hasComparison: false,
    previousLabel: 'No prior period data',
    consumption: { previousValue: null, changePct: null, direction: 'unavailable' },
    expenditure: { previousValue: null, changePct: null, direction: 'unavailable' },
    blendedCost: { previousValue: null, changePct: null, direction: 'unavailable' },
    generatorHours: { previousValue: null, changePct: null, direction: 'unavailable' },
  };

  if (window.start && window.end && window.spanDays) {
    const prevEnd = new Date(window.start.getTime() - 1);
    const prevStart = new Date(window.start);
    prevStart.setDate(prevStart.getDate() - window.spanDays);
    prevStart.setHours(0, 0, 0, 0);

    const priorRecords = allRecords.filter((r) => {
      const ts = new Date(r.timestamp);
      if (Number.isNaN(ts.getTime())) return false;
      if (ts < prevStart || ts > prevEnd) return false;
      if (filter.building !== 'all' && r.building !== filter.building) return false;
      if (filter.source !== 'all' && r.source !== filter.source) return false;
      return true;
    });

    if (priorRecords.length > 0) {
      const prevTotals = computeAggregateTotals(priorRecords);
      comparison = {
        hasComparison: true,
        previousLabel: `vs prior ${window.spanDays} days`,
        consumption: computeDelta(totals.totalConsumptionKwh, prevTotals.totalConsumptionKwh),
        expenditure: computeDelta(totals.totalExpenditureNgn, prevTotals.totalExpenditureNgn),
        blendedCost: computeDelta(totals.blendedCostPerKwh, prevTotals.blendedCostPerKwh),
        generatorHours: computeDelta(
          totals.totalGeneratorHours,
          prevTotals.totalGeneratorHours
        ),
      };
    }
  }

  const genKwh = sourceAcc.get('generator')!.kwh;
  const solarKwh = sourceAcc.get('solar')!.kwh;
  const genSpend = sourceAcc.get('generator')!.expenditureNgn;

  const anomalies = detectAnomalies(
    filteredRecords,
    dailySeries,
    sourceBreakdown,
    totals.totalExpenditureNgn
  );

  return {
    recordCount: filteredRecords.length,
    dateRangeLabel: window.label,
    startDateIso: minTs !== null ? new Date(minTs).toISOString() : null,
    endDateIso: maxTs !== null ? new Date(maxTs).toISOString() : null,
    totalConsumptionKwh: totals.totalConsumptionKwh,
    primarySourceEnergyKwh: totals.primarySourceEnergyKwh,
    batteryDischargedKwh: totals.batteryDischargedKwh,
    batteryChargedKwh: totals.batteryChargedKwh,
    totalExpenditureNgn: totals.totalExpenditureNgn,
    blendedCostPerKwh: totals.blendedCostPerKwh,
    totalGeneratorHours: totals.totalGeneratorHours,
    totalFuelLitres: totals.totalFuelLitres,
    fuelEfficiencyKwhPerLitre:
      totals.totalFuelLitres > 0 ? genKwh / totals.totalFuelLitres : null,
    solarSharePct:
      totals.totalConsumptionKwh > 0 ? (solarKwh / totals.totalConsumptionKwh) * 100 : 0,
    generatorCostSharePct:
      totals.totalExpenditureNgn > 0 ? (genSpend / totals.totalExpenditureNgn) * 100 : 0,
    sourceBreakdown,
    dailySeries,
    weeklySeries,
    monthlySeries,
    buildingBreakdown,
    comparison,
    anomalies,
  };
}

export function buildNotificationsFromSummary(summary: EnergySummary): AppNotification[] {
  const alerts: AppNotification[] = summary.anomalies.map((anomaly) => ({
    id: anomaly.id,
    severity: anomaly.severity,
    title: anomaly.title,
    detail: anomaly.description,
    targetSection: anomaly.severity === 'critical' ? 'analyst' : 'analytics',
  }));

  if (summary.comparison.hasComparison && summary.comparison.expenditure.changePct !== null) {
    const pct = summary.comparison.expenditure.changePct;
    if (pct >= 15) {
      alerts.unshift({
        id: 'period-spend-increase',
        severity: 'warning',
        title: `Period spend up ${pct.toFixed(1)}%`,
        detail: `Energy expenditure increased by ${pct.toFixed(1)}% compared to the prior equivalent period.`,
        targetSection: 'analyst',
      });
    }
  }

  return alerts;
}

export function generateDeterministicObservations(summary: EnergySummary): AiObservationItem[] {
  if (summary.recordCount === 0) {
    return [
      {
        category: 'anomaly',
        title: 'No energy records in selected scope',
        detail: 'Adjust your date range or building filter, or log a new energy record to compute operational observations.',
        impact: 'Awaiting telemetry',
      },
    ];
  }

  const items: AiObservationItem[] = [];
  const topCostSource = [...summary.sourceBreakdown].sort(
    (a, b) => b.expenditureNgn - a.expenditureNgn
  )[0];
  const solar = summary.sourceBreakdown.find((s) => s.source === 'solar');
  const gen = summary.sourceBreakdown.find((s) => s.source === 'generator');

  if (topCostSource && topCostSource.expenditureNgn > 0) {
    items.push({
      category: 'cost',
      title: `${topCostSource.label} is the largest cost driver`,
      detail: `${topCostSource.label} accounts for ${topCostSource.expenditureSharePct.toFixed(1)}% of total spend (${formatNaira(topCostSource.expenditureNgn)}) while delivering ${topCostSource.sharePct.toFixed(1)}% of kWh.`,
      impact: `${formatNaira(topCostSource.avgCostPerKwh, 2)}/kWh avg`,
    });
  }

  if (gen && gen.kwh > 0) {
    items.push({
      category: 'efficiency',
      title: 'Diesel generator runtime and fuel profile',
      detail: `${summary.totalGeneratorHours.toFixed(1)} operating hours consumed ${summary.totalFuelLitres.toFixed(0)} L of fuel (${summary.fuelEfficiencyKwhPerLitre ? `${summary.fuelEfficiencyKwhPerLitre.toFixed(2)} kWh/L` : 'fuel yield unavailable'}).`,
      impact: formatNaira(gen.expenditureNgn),
    });
  }

  if (solar && solar.kwh > 0) {
    items.push({
      category: 'renewable',
      title: 'Solar PV & storage load offset',
      detail: `Solar PV supplied ${formatKwh(solar.kwh)} (${solar.sharePct.toFixed(1)}% of delivered load) alongside ${formatKwh(summary.batteryDischargedKwh)} from battery discharge.`,
      impact: `${solar.sharePct.toFixed(1)}% solar share`,
    });
  }

  if (summary.anomalies.length > 0) {
    const first = summary.anomalies[0];
    items.push({
      category: 'anomaly',
      title: first.title,
      detail: first.description,
      impact: first.metricValue,
    });
  }

  return items.slice(0, 4);
}

export function generateDeterministicFallbackAnalysis(
  question: string,
  summary: EnergySummary
): AiAnalysisResponse {
  if (summary.recordCount === 0) {
    return {
      answer:
        'There are no recorded energy entries in the active filter scope. Please broaden the date range, switch building filters to All Buildings, or log new records before running an analysis.',
      keyFindings: ['Recorded entries in scope: 0'],
      recommendations: ['Add energy records or reset filters to inspect facility telemetry.'],
      dataCaveats: ['Generated deterministically from stored records while Gemini AI service is unavailable.'],
      modelUsed: 'deterministic-fallback',
      isFallback: true,
    };
  }

  const q = question.toLowerCase();
  const topCost = [...summary.sourceBreakdown].sort(
    (a, b) => b.expenditureNgn - a.expenditureNgn
  )[0];
  const peakDay = [...summary.dailySeries].sort((a, b) => b.totalKwh - a.totalKwh)[0];
  const solar = summary.sourceBreakdown.find((s) => s.source === 'solar');
  const gen = summary.sourceBreakdown.find((s) => s.source === 'generator');

  let answer = `Based on ${summary.recordCount} recorded entries (${summary.dateRangeLabel}), total delivered consumption is ${formatKwh(summary.totalConsumptionKwh)} at a total expenditure of ${formatNaira(summary.totalExpenditureNgn)} (blended cost: ${formatNaira(summary.blendedCostPerKwh, 2)}/kWh).`;

  if (q.includes('solar') || q.includes('percentage')) {
    answer = `Solar PV supplied ${formatKwh(solar?.kwh ?? 0)} out of ${formatKwh(summary.totalConsumptionKwh)} total delivered energy, representing ${summary.solarSharePct.toFixed(1)}% of consumption (${formatNaira(solar?.expenditureNgn ?? 0)} recorded O&M spend). Battery discharge supplied an additional ${formatKwh(summary.batteryDischargedKwh)}.`;
  } else if (q.includes('fuel') || q.includes('generator')) {
    answer = `Diesel/petrol generators recorded ${summary.totalGeneratorHours.toFixed(1)} operating hours and consumed ${summary.totalFuelLitres.toFixed(0)} litres of fuel, costing ${formatNaira(gen?.expenditureNgn ?? 0)} (${summary.generatorCostSharePct.toFixed(1)}% of total spend) for ${formatKwh(gen?.kwh ?? 0)}.`;
  } else if (q.includes('most') || q.includes('cost')) {
    answer = `${topCost.label} is the highest-cost source at ${formatNaira(topCost.expenditureNgn)} (${topCost.expenditureSharePct.toFixed(1)}% of total expenditure), averaging ${formatNaira(topCost.avgCostPerKwh, 2)}/kWh.`;
  } else if (q.includes('day') || q.includes('highest')) {
    answer = peakDay
      ? `The highest daily consumption occurred on ${peakDay.label} (${peakDay.date}) with ${formatKwh(peakDay.totalKwh)} delivered and ${formatNaira(peakDay.expenditureNgn)} expenditure.`
      : answer;
  }

  return {
    answer,
    keyFindings: [
      `Total delivered consumption: ${formatKwh(summary.totalConsumptionKwh)} across ${summary.recordCount} records.`,
      `Highest expenditure source: ${topCost.label} at ${formatNaira(topCost.expenditureNgn)} (${topCost.expenditureSharePct.toFixed(1)}%).`,
      `Generator utilization: ${summary.totalGeneratorHours.toFixed(1)} hrs consuming ${summary.totalFuelLitres.toFixed(0)} L.`,
    ],
    recommendations: [
      'Shift non-critical daytime thermal loads into peak Solar PV generation windows (11:00–15:00 WAT).',
      'Audit feeder outage transfer windows to minimize partial-load diesel generator runtime below 40% rated capacity.',
      'Expand battery evening discharge dispatch to displace expensive evening generator runs.',
    ],
    dataCaveats: [
      'Gemini AI service is currently unavailable; this summary was computed deterministically from local records.',
      'Battery discharge is tracked under delivered load and excluded from primary supply generation to prevent double-counting.',
    ],
    modelUsed: 'deterministic-fallback',
    isFallback: true,
  };
}

export function generateDeterministicFallbackReport(
  reportType: 'weekly' | 'monthly' | 'performance',
  summary: EnergySummary,
  facilityName: string
): AiReportResponse {
  const titlePrefix =
    reportType === 'weekly'
      ? 'Weekly Energy Performance Report'
      : reportType === 'monthly'
        ? 'Monthly Energy Expenditure & Operations Report'
        : 'Facility Energy Performance Summary';

  const topCost = [...summary.sourceBreakdown].sort(
    (a, b) => b.expenditureNgn - a.expenditureNgn
  )[0];
  const gen = summary.sourceBreakdown.find((s) => s.source === 'generator');
  const solar = summary.sourceBreakdown.find((s) => s.source === 'solar');

  return {
    reportTitle: `${titlePrefix} — ${facilityName}`,
    executiveSummary:
      summary.recordCount > 0
        ? `During ${summary.dateRangeLabel}, ${facilityName} recorded ${formatKwh(summary.totalConsumptionKwh)} in delivered energy consumption at a total expenditure of ${formatNaira(summary.totalExpenditureNgn)}, yielding a blended cost of ${formatNaira(summary.blendedCostPerKwh, 2)}/kWh.`
        : `No energy records were found for ${facilityName} during ${summary.dateRangeLabel}.`,
    costDriversAnalysis: topCost
      ? `${topCost.label} represented the largest expenditure share at ${formatNaira(topCost.expenditureNgn)} (${topCost.expenditureSharePct.toFixed(1)}% of total spend), averaging ${formatNaira(topCost.avgCostPerKwh, 2)}/kWh.`
      : 'Cost driver analysis unavailable due to zero records.',
    generatorAndFuelAssessment:
      gen && gen.kwh > 0
        ? `Standby generators ran for ${summary.totalGeneratorHours.toFixed(1)} hours, consuming ${summary.totalFuelLitres.toFixed(0)} litres of fuel to deliver ${formatKwh(gen.kwh)} at ${formatNaira(gen.avgCostPerKwh, 2)}/kWh.`
        : 'No generator runtime recorded during this period.',
    solarAndStorageAssessment:
      `Solar PV delivered ${formatKwh(solar?.kwh ?? 0)} (${summary.solarSharePct.toFixed(1)}% of total load), complemented by ${formatKwh(summary.batteryDischargedKwh)} of battery storage discharge.`,
    recommendations: [
      'Prioritize preventive maintenance on high-hour diesel generator units and benchmark kWh/litre yield weekly.',
      'Schedule heavy laboratory and HVAC pre-cooling loads during peak solar irradiance hours.',
      'Track building-level blended ₦/kWh weekly to isolate abnormal feeder losses early.',
    ],
    dataIntegrityNotes:
      'Generated using deterministic database calculations (Gemini AI narrative unavailable). Battery discharge is reported separately from primary supply generation.',
    modelUsed: 'deterministic-fallback',
    isFallback: true,
  };
}

function escapeCsvCell(value: string | number | undefined): string {
  if (value === undefined || value === null) return '';
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportRecordsToCsv(records: EnergyRecord[]): string {
  const headers = [
    'ID',
    'Timestamp',
    'Facility',
    'Building',
    'Energy Source',
    'Battery Action',
    'Energy Consumed (kWh)',
    'Expenditure (NGN)',
    'Unit Cost (NGN/kWh)',
    'Fuel Consumed (Litres)',
    'Generator Hours',
    'Notes',
  ];

  const rows = records.map((r) => {
    const unitCost = r.energyKwh > 0 ? (r.expenditureNgn / r.energyKwh).toFixed(2) : '';
    return [
      escapeCsvCell(r.id),
      escapeCsvCell(r.timestamp),
      escapeCsvCell(r.facility),
      escapeCsvCell(r.building),
      escapeCsvCell(SOURCE_META[r.source].label),
      escapeCsvCell(r.source === 'battery' ? r.batteryAction ?? 'discharge' : ''),
      escapeCsvCell(r.energyKwh),
      escapeCsvCell(r.expenditureNgn),
      escapeCsvCell(unitCost),
      escapeCsvCell(r.fuelLitres ?? ''),
      escapeCsvCell(r.generatorHours ?? ''),
      escapeCsvCell(r.notes),
    ].join(',');
  });

  return [headers.join(','), ...rows].join('\n');
}
