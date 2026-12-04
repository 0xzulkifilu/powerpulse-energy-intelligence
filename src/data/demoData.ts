import type { EnergyRecord, FacilitySettings } from '../types/energy';

export const DEFAULT_FACILITY_NAME = 'PowerPulse Demo Facility — Minna';

export const DEMO_BUILDINGS = [
  'Main Academic Block',
  'Engineering & Lab Wing',
  'ICT & Utility Hub',
] as const;

export const DEFAULT_FACILITY_SETTINGS: FacilitySettings = {
  facilityName: DEFAULT_FACILITY_NAME,
  location: 'Minna, Niger State, Nigeria',
  currencyCode: 'NGN',
  energyUnit: 'kWh',
  managerName: 'Engr. Ibrahim Danjuma',
  managerRole: 'Director of Facilities & Energy',
  monthlyBudgetNgn: 8500000,
  gridTariffBenchmarkNgn: 215,
  dieselPriceBenchmarkNgn: 1200,
};

interface SeedEntry {
  daysAgo: number;
  hour: number;
  minute: number;
  building: string;
  source: EnergyRecord['source'];
  energyKwh: number;
  expenditureNgn: number;
  fuelLitres?: number;
  generatorHours?: number;
  batteryAction?: EnergyRecord['batteryAction'];
  notes: string;
}

/**
 * Illustrative 14-day demonstration dataset (28 records) for
 * "PowerPulse Demo Facility — Minna".
 * Fictional operational telemetry crafted with internally consistent
 * Nigerian commercial electricity tariffs (~₦215/kWh), diesel costs
 * (~₦1,200/L at ~3.2 kWh/L yield), Solar PV O&M (~₦18/kWh), and
 * battery evening peak-shaving cycles.
 *
 * Days 0–6 (recent week) intentionally include an elevated diesel generator
 * dispatch window (days 2–4 ago) due to a feeder maintenance outage so
 * week-over-week trends and AI anomaly insights show real analytical depth.
 */
const SEED_ENTRIES: SeedEntry[] = [
  // Day 13 ago (Prior week start)
  {
    daysAgo: 13,
    hour: 8,
    minute: 30,
    building: 'Main Academic Block',
    source: 'grid',
    energyKwh: 820,
    expenditureNgn: 176300,
    notes: 'Stable daytime utility feeder supply across lecture halls.',
  },
  {
    daysAgo: 13,
    hour: 15,
    minute: 0,
    building: 'ICT & Utility Hub',
    source: 'solar',
    energyKwh: 365,
    expenditureNgn: 6570,
    notes: 'Clear sky PV harvest supporting server cooling and admin load.',
  },

  // Day 12 ago
  {
    daysAgo: 12,
    hour: 10,
    minute: 15,
    building: 'Engineering & Lab Wing',
    source: 'grid',
    energyKwh: 740,
    expenditureNgn: 159100,
    notes: 'Workshop and thermodynamics laboratory grid meter reading.',
  },
  {
    daysAgo: 12,
    hour: 19,
    minute: 45,
    building: 'Main Academic Block',
    source: 'generator',
    energyKwh: 260,
    expenditureNgn: 98400,
    fuelLitres: 82,
    generatorHours: 3.5,
    notes: 'Evening 350kVA diesel set run during utility voltage dip.',
  },

  // Day 11 ago
  {
    daysAgo: 11,
    hour: 13,
    minute: 20,
    building: 'Main Academic Block',
    source: 'solar',
    energyKwh: 410,
    expenditureNgn: 7380,
    notes: 'Peak midday rooftop solar array generation.',
  },
  {
    daysAgo: 11,
    hour: 21,
    minute: 10,
    building: 'ICT & Utility Hub',
    source: 'battery',
    energyKwh: 145,
    expenditureNgn: 1740,
    batteryAction: 'discharge',
    notes: 'LFP bank discharge carrying evening network core without generator.',
  },

  // Day 10 ago
  {
    daysAgo: 10,
    hour: 9,
    minute: 0,
    building: 'ICT & Utility Hub',
    source: 'grid',
    energyKwh: 690,
    expenditureNgn: 148350,
    notes: 'Primary feeder supply for data center chillers.',
  },
  {
    daysAgo: 10,
    hour: 17,
    minute: 40,
    building: 'Engineering & Lab Wing',
    source: 'generator',
    energyKwh: 215,
    expenditureNgn: 81600,
    fuelLitres: 68,
    generatorHours: 3.0,
    notes: 'Late afternoon lab batch run on 250kVA standby generator.',
  },

  // Day 9 ago
  {
    daysAgo: 9,
    hour: 14,
    minute: 10,
    building: 'Engineering & Lab Wing',
    source: 'solar',
    energyKwh: 380,
    expenditureNgn: 6840,
    notes: 'PV inverter array output during high irradiance window.',
  },
  {
    daysAgo: 9,
    hour: 20,
    minute: 0,
    building: 'Main Academic Block',
    source: 'grid',
    energyKwh: 640,
    expenditureNgn: 137600,
    notes: 'Evening study hall lighting and HVAC grid consumption.',
  },

  // Day 8 ago
  {
    daysAgo: 8,
    hour: 11,
    minute: 30,
    building: 'Main Academic Block',
    source: 'grid',
    energyKwh: 790,
    expenditureNgn: 169850,
    notes: 'Full campus daytime grid utilization.',
  },
  {
    daysAgo: 8,
    hour: 22,
    minute: 15,
    building: 'ICT & Utility Hub',
    source: 'battery',
    energyKwh: 160,
    expenditureNgn: 1920,
    batteryAction: 'discharge',
    notes: 'Nighttime battery discharge for security lighting and NOC.',
  },

  // Day 7 ago (Prior week end)
  {
    daysAgo: 7,
    hour: 12,
    minute: 45,
    building: 'ICT & Utility Hub',
    source: 'solar',
    energyKwh: 395,
    expenditureNgn: 7110,
    notes: 'Weekend daytime solar offset reducing grid draw.',
  },
  {
    daysAgo: 7,
    hour: 18,
    minute: 30,
    building: 'Engineering & Lab Wing',
    source: 'generator',
    energyKwh: 180,
    expenditureNgn: 68400,
    fuelLitres: 57,
    generatorHours: 2.5,
    notes: 'Scheduled Sunday standby generator load test.',
  },

  // Day 6 ago (Current 7-day window start)
  {
    daysAgo: 6,
    hour: 9,
    minute: 15,
    building: 'Main Academic Block',
    source: 'grid',
    energyKwh: 845,
    expenditureNgn: 181675,
    notes: 'Monday peak lecture schedule on Band A grid supply.',
  },
  {
    daysAgo: 6,
    hour: 14,
    minute: 0,
    building: 'ICT & Utility Hub',
    source: 'solar',
    energyKwh: 420,
    expenditureNgn: 7560,
    notes: 'High solar yield supporting campus fiber and server room.',
  },

  // Day 5 ago
  {
    daysAgo: 5,
    hour: 10,
    minute: 45,
    building: 'Engineering & Lab Wing',
    source: 'grid',
    energyKwh: 780,
    expenditureNgn: 167700,
    notes: 'Standard grid load for machine shop and material testing.',
  },
  {
    daysAgo: 5,
    hour: 21,
    minute: 30,
    building: 'ICT & Utility Hub',
    source: 'battery',
    energyKwh: 155,
    expenditureNgn: 1860,
    batteryAction: 'discharge',
    notes: 'Stored solar energy discharged during evening peak tariff hours.',
  },

  // Day 4 ago (Feeder maintenance outage begins — heavy generator dispatch)
  {
    daysAgo: 4,
    hour: 8,
    minute: 0,
    building: 'Main Academic Block',
    source: 'generator',
    energyKwh: 680,
    expenditureNgn: 264000,
    fuelLitres: 220,
    generatorHours: 8.5,
    notes: 'Extended 350kVA diesel generator run during regional 33kV feeder maintenance.',
  },
  {
    daysAgo: 4,
    hour: 13,
    minute: 45,
    building: 'Engineering & Lab Wing',
    source: 'solar',
    energyKwh: 340,
    expenditureNgn: 6120,
    notes: 'Partly overcast afternoon PV generation offsetting diesel load.',
  },

  // Day 3 ago (Continued feeder curtailment — anomaly spike)
  {
    daysAgo: 3,
    hour: 9,
    minute: 30,
    building: 'Engineering & Lab Wing',
    source: 'generator',
    energyKwh: 740,
    expenditureNgn: 290400,
    fuelLitres: 242,
    generatorHours: 9.2,
    notes: 'High diesel consumption carrying laboratory chillers and workshops.',
  },
  {
    daysAgo: 3,
    hour: 16,
    minute: 15,
    building: 'ICT & Utility Hub',
    source: 'generator',
    energyKwh: 430,
    expenditureNgn: 165600,
    fuelLitres: 138,
    generatorHours: 6.0,
    notes: 'Backup 250kVA generator supporting server racks during outage.',
  },

  // Day 2 ago (Grid restored midday)
  {
    daysAgo: 2,
    hour: 11,
    minute: 0,
    building: 'Main Academic Block',
    source: 'grid',
    energyKwh: 690,
    expenditureNgn: 148350,
    notes: 'Utility supply restored at 10:40 WAT; normal operations resumed.',
  },
  {
    daysAgo: 2,
    hour: 14,
    minute: 30,
    building: 'Main Academic Block',
    source: 'solar',
    energyKwh: 435,
    expenditureNgn: 7830,
    notes: 'Strong midday solar contribution across academic roofs.',
  },

  // Day 1 ago (Yesterday)
  {
    daysAgo: 1,
    hour: 9,
    minute: 45,
    building: 'ICT & Utility Hub',
    source: 'grid',
    energyKwh: 720,
    expenditureNgn: 154800,
    notes: 'Grid supply with power factor correction bank active.',
  },
  {
    daysAgo: 1,
    hour: 19,
    minute: 0,
    building: 'Engineering & Lab Wing',
    source: 'generator',
    energyKwh: 290,
    expenditureNgn: 110400,
    fuelLitres: 92,
    generatorHours: 4.0,
    notes: 'Evening peak backup during scheduled load-shedding rotation.',
  },
  {
    daysAgo: 1,
    hour: 22,
    minute: 0,
    building: 'ICT & Utility Hub',
    source: 'battery',
    energyKwh: 170,
    expenditureNgn: 2040,
    batteryAction: 'discharge',
    notes: 'Battery bank overnight bridge for core IT switches.',
  },

  // Day 0 ago (Today)
  {
    daysAgo: 0,
    hour: 8,
    minute: 30,
    building: 'Main Academic Block',
    source: 'grid',
    energyKwh: 760,
    expenditureNgn: 163400,
    notes: 'Morning utility meter capture at main substation.',
  },
  {
    daysAgo: 0,
    hour: 13,
    minute: 15,
    building: 'Engineering & Lab Wing',
    source: 'solar',
    energyKwh: 405,
    expenditureNgn: 7290,
    notes: 'Midday solar PV feed synchronized with campus microgrid.',
  },
];

export function createDemoRecords(
  referenceDate: Date = new Date(),
  facilityName: string = DEFAULT_FACILITY_NAME
): EnergyRecord[] {
  const base = new Date(referenceDate);
  base.setHours(0, 0, 0, 0);

  return SEED_ENTRIES.map((entry, idx) => {
    const dt = new Date(base);
    dt.setDate(base.getDate() - entry.daysAgo);
    dt.setHours(entry.hour, entry.minute, 0, 0);
    const iso = dt.toISOString();

    return {
      id: `demo-rec-${String(idx + 1).padStart(3, '0')}`,
      timestamp: iso,
      facility: facilityName,
      building: entry.building,
      source: entry.source,
      energyKwh: entry.energyKwh,
      expenditureNgn: entry.expenditureNgn,
      fuelLitres: entry.fuelLitres,
      generatorHours: entry.generatorHours,
      batteryAction: entry.batteryAction,
      notes: entry.notes,
      createdAt: iso,
      updatedAt: iso,
    };
  });
}
