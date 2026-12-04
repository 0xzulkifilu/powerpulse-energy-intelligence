export type EnergySource = 'grid' | 'generator' | 'solar' | 'battery';

export type BatteryAction = 'discharge' | 'charge';

export type DateRangePreset = '7d' | '14d' | '30d' | 'all' | 'custom';

export type NavSection =
  | 'overview'
  | 'records'
  | 'analytics'
  | 'analyst'
  | 'reports'
  | 'settings';

export interface EnergyRecord {
  id: string;
  timestamp: string; // ISO string
  facility: string;
  building: string;
  source: EnergySource;
  energyKwh: number;
  expenditureNgn: number;
  fuelLitres?: number;
  generatorHours?: number;
  batteryAction?: BatteryAction;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface FacilitySettings {
  facilityName: string;
  location: string;
  currencyCode: 'NGN';
  energyUnit: 'kWh' | 'MWh';
  managerName: string;
  managerRole: string;
  monthlyBudgetNgn: number;
  gridTariffBenchmarkNgn: number;
  dieselPriceBenchmarkNgn: number;
}

export interface FilterState {
  datePreset: DateRangePreset;
  customStartDate: string; // YYYY-MM-DD
  customEndDate: string;   // YYYY-MM-DD
  building: string;        // 'all' or building name
  source: EnergySource | 'all';
  searchQuery: string;
}

export interface SourceBreakdownItem {
  source: EnergySource;
  label: string;
  kwh: number;
  sharePct: number;
  expenditureNgn: number;
  expenditureSharePct: number;
  avgCostPerKwh: number | null;
  recordCount: number;
}

export interface DailyTrendPoint {
  date: string; // YYYY-MM-DD
  label: string;
  gridKwh: number;
  generatorKwh: number;
  solarKwh: number;
  batteryKwh: number;
  totalKwh: number;
  primaryGenerationKwh: number;
  expenditureNgn: number;
  generatorHours: number;
  fuelLitres: number;
}

export interface PeriodSeriesPoint {
  periodKey: string;
  label: string;
  gridKwh: number;
  generatorKwh: number;
  solarKwh: number;
  batteryKwh: number;
  totalKwh: number;
  expenditureNgn: number;
  avgCostPerKwh: number | null;
}

export interface BuildingBreakdownItem {
  building: string;
  totalKwh: number;
  expenditureNgn: number;
  avgCostPerKwh: number | null;
  generatorHours: number;
  solarSharePct: number;
  recordCount: number;
}

export interface MetricDelta {
  previousValue: number | null;
  changePct: number | null;
  direction: 'up' | 'down' | 'flat' | 'unavailable';
}

export interface PeriodComparison {
  hasComparison: boolean;
  previousLabel: string;
  consumption: MetricDelta;
  expenditure: MetricDelta;
  blendedCost: MetricDelta;
  generatorHours: MetricDelta;
}

export interface EnergyAnomaly {
  id: string;
  severity: 'warning' | 'critical' | 'info';
  title: string;
  description: string;
  metricValue: string;
  date?: string;
}

export interface EnergySummary {
  recordCount: number;
  dateRangeLabel: string;
  startDateIso: string | null;
  endDateIso: string | null;
  totalConsumptionKwh: number;
  primarySourceEnergyKwh: number;
  batteryDischargedKwh: number;
  batteryChargedKwh: number;
  totalExpenditureNgn: number;
  blendedCostPerKwh: number | null;
  totalGeneratorHours: number;
  totalFuelLitres: number;
  fuelEfficiencyKwhPerLitre: number | null;
  solarSharePct: number;
  generatorCostSharePct: number;
  sourceBreakdown: SourceBreakdownItem[];
  dailySeries: DailyTrendPoint[];
  weeklySeries: PeriodSeriesPoint[];
  monthlySeries: PeriodSeriesPoint[];
  buildingBreakdown: BuildingBreakdownItem[];
  comparison: PeriodComparison;
  anomalies: EnergyAnomaly[];
}

export interface AiAnalysisResponse {
  answer: string;
  keyFindings: string[];
  recommendations: string[];
  dataCaveats: string[];
  modelUsed: string;
  isFallback?: boolean;
}

export interface AiObservationItem {
  category: 'cost' | 'efficiency' | 'renewable' | 'anomaly';
  title: string;
  detail: string;
  impact: string;
}

export interface AiObservationsResponse {
  observations: AiObservationItem[];
  modelUsed: string;
  isFallback?: boolean;
}

export interface AiReportResponse {
  reportTitle: string;
  executiveSummary: string;
  costDriversAnalysis: string;
  generatorAndFuelAssessment: string;
  solarAndStorageAssessment: string;
  recommendations: string[];
  dataIntegrityNotes: string;
  modelUsed: string;
  isFallback?: boolean;
}

export interface AppNotification {
  id: string;
  severity: 'warning' | 'critical' | 'info';
  title: string;
  detail: string;
  targetSection: NavSection;
}
