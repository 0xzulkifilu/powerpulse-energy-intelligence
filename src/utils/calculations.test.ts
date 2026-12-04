import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateEnergySummary,
  exportRecordsToCsv,
  filterRecords,
  sortRecords,
} from './calculations';
import { createDemoRecords } from '../data/demoData';
import type { EnergyRecord, FilterState } from '../types/energy';

const DEFAULT_FILTER: FilterState = {
  datePreset: '14d',
  customStartDate: '',
  customEndDate: '',
  building: 'all',
  source: 'all',
  searchQuery: '',
};

test('demo dataset generates 29 records and calculates accurate totals without double-counting battery charge', () => {
  const ref = new Date('2026-12-04T12:00:00Z');
  const demo = createDemoRecords(ref);
  assert.equal(demo.length, 29);

  // Add a battery charge record to verify it is excluded from delivered consumption & primary generation
  const withCharge: EnergyRecord[] = [
    ...demo,
    {
      id: 'charge-test',
      timestamp: ref.toISOString(),
      facility: 'PowerPulse Demo Facility — Minna',
      building: 'ICT & Utility Hub',
      source: 'battery',
      batteryAction: 'charge',
      energyKwh: 200,
      expenditureNgn: 0,
      notes: 'Charging from solar surplus',
      createdAt: ref.toISOString(),
      updatedAt: ref.toISOString(),
    },
  ];

  const baseSummary = calculateEnergySummary(demo, demo, DEFAULT_FILTER, ref);
  const chargeSummary = calculateEnergySummary(withCharge, withCharge, DEFAULT_FILTER, ref);

  assert.equal(chargeSummary.totalConsumptionKwh, baseSummary.totalConsumptionKwh);
  assert.equal(chargeSummary.primarySourceEnergyKwh, baseSummary.primarySourceEnergyKwh);
  assert.equal(chargeSummary.batteryChargedKwh, 200);
  assert.ok(
    chargeSummary.totalConsumptionKwh > chargeSummary.primarySourceEnergyKwh,
    'Delivered consumption includes battery discharge while primary supply excludes it'
  );
  assert.equal(
    Math.round(chargeSummary.primarySourceEnergyKwh + chargeSummary.batteryDischargedKwh),
    Math.round(chargeSummary.totalConsumptionKwh)
  );
});

test('source breakdown shares sum to 100% and blended cost handles empty records safely', () => {
  const ref = new Date('2026-12-04T12:00:00Z');
  const demo = createDemoRecords(ref);
  const summary = calculateEnergySummary(demo, demo, DEFAULT_FILTER, ref);

  const totalKwhShare = summary.sourceBreakdown.reduce((acc, s) => acc + s.sharePct, 0);
  const totalSpendShare = summary.sourceBreakdown.reduce(
    (acc, s) => acc + s.expenditureSharePct,
    0
  );

  assert.ok(Math.abs(totalKwhShare - 100) < 0.01);
  assert.ok(Math.abs(totalSpendShare - 100) < 0.01);
  assert.ok(summary.blendedCostPerKwh !== null && summary.blendedCostPerKwh > 0);

  const emptySummary = calculateEnergySummary([], demo, DEFAULT_FILTER, ref);
  assert.equal(emptySummary.totalConsumptionKwh, 0);
  assert.equal(emptySummary.totalExpenditureNgn, 0);
  assert.equal(emptySummary.blendedCostPerKwh, null);
});

test('7-day filter compares accurately against prior 7-day window', () => {
  const ref = new Date('2026-12-04T12:00:00');
  const demo = createDemoRecords(ref);
  const sevenDayFilter: FilterState = { ...DEFAULT_FILTER, datePreset: '7d' };

  const current7 = filterRecords(demo, sevenDayFilter, ref);
  const summary7 = calculateEnergySummary(current7, demo, sevenDayFilter, ref);

  assert.ok(current7.length > 0 && current7.length < demo.length);
  assert.equal(summary7.comparison.hasComparison, true);
  assert.equal(summary7.comparison.previousLabel, 'vs prior 7 days');
  assert.ok(summary7.comparison.expenditure.changePct !== null);
  assert.ok(summary7.comparison.expenditure.changePct! > 0);
});

test('sorting and CSV export properly escape quotes and commas', () => {
  const records: EnergyRecord[] = [
    {
      id: 'r1',
      timestamp: '2026-12-01T08:00:00.000Z',
      facility: 'PowerPulse Demo Facility — Minna',
      building: 'Main Academic Block',
      source: 'grid',
      energyKwh: 500,
      expenditureNgn: 100000,
      notes: 'Normal tariff, meter "A1"',
      createdAt: '2026-12-01T08:00:00.000Z',
      updatedAt: '2026-12-01T08:00:00.000Z',
    },
    {
      id: 'r2',
      timestamp: '2026-12-03T08:00:00.000Z',
      facility: 'PowerPulse Demo Facility — Minna',
      building: 'Engineering & Lab Wing',
      source: 'generator',
      energyKwh: 200,
      expenditureNgn: 80000,
      fuelLitres: 65,
      generatorHours: 3,
      notes: 'Backup run',
      createdAt: '2026-12-03T08:00:00.000Z',
      updatedAt: '2026-12-03T08:00:00.000Z',
    },
  ];

  const sortedBySpend = sortRecords(records, 'expenditureNgn', 'asc');
  assert.equal(sortedBySpend[0].id, 'r2');

  const csv = exportRecordsToCsv(records);
  assert.ok(csv.includes('"Normal tariff, meter ""A1"""'));
  assert.equal(csv.split('\n').length, 3);
});
