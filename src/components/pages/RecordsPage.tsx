import React, { useState } from 'react';
import {
  ArrowUpDown,
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import type { EnergyRecord, EnergySource, FilterState } from '../../types/energy';
import type { SortDirection, SortField } from '../../utils/calculations';
import { exportRecordsToCsv, sortRecords } from '../../utils/calculations';
import {
  SOURCE_META,
  formatDateTime,
  formatKwh,
  formatNaira,
  formatNumber,
} from '../../utils/formatting';
import { EmptyState } from '../common/EmptyState';

interface RecordsPageProps {
  records: EnergyRecord[];
  filter: FilterState;
  onUpdateFilter: (patch: Partial<FilterState>) => void;
  onAddRecord: () => void;
  onEditRecord: (record: EnergyRecord) => void;
  onDeleteRecord: (id: string) => void;
  onResetFilters: () => void;
}

const SOURCE_TABS: Array<{ id: EnergySource | 'all'; label: string }> = [
  { id: 'all', label: 'All Sources' },
  { id: 'grid', label: 'Grid' },
  { id: 'generator', label: 'Generator' },
  { id: 'solar', label: 'Solar PV' },
  { id: 'battery', label: 'Battery' },
];

export function RecordsPage({
  records,
  filter,
  onUpdateFilter,
  onAddRecord,
  onEditRecord,
  onDeleteRecord,
  onResetFilters,
}: RecordsPageProps) {
  const [sortBy, setSortBy] = useState<SortField>('timestamp');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const sorted = sortRecords(records, sortBy, sortDir);

  const toggleSort = (field: SortField) => {
    if (sortBy === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortDir(field === 'timestamp' || field === 'energyKwh' || field === 'expenditureNgn' ? 'desc' : 'asc');
    }
  };

  const handleExportCsv = () => {
    const csv = exportRecordsToCsv(sorted);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `powerpulse-energy-records-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="rounded-lg border border-[#E4E6E0] bg-white p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Search + Source Segmented Filter */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px] sm:max-w-xs">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#525866]"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Search energy records"
                placeholder="Search building, source, or notes..."
                value={filter.searchQuery}
                onChange={(e) => onUpdateFilter({ searchQuery: e.target.value })}
                className="h-9 w-full rounded-md border border-[#E4E6E0] bg-[#F7F7F4] pl-9 pr-3 text-xs text-[#111827] placeholder:text-[#6B7280] focus:border-[#14532D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#14532D]/20"
              />
            </div>

            <div
              role="group"
              aria-label="Filter by energy source"
              className="flex flex-wrap items-center gap-1 rounded-md bg-[#F7F7F4] p-1 border border-[#E4E6E0]"
            >
              {SOURCE_TABS.map((tab) => {
                const active = filter.source === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onUpdateFilter({ source: tab.id })}
                    className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-white text-[#111827] shadow-xs'
                        : 'text-[#525866] hover:text-[#111827]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={sorted.length === 0}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E4E6E0] bg-white px-3 text-xs font-medium text-[#111827] hover:bg-[#F7F7F4] disabled:opacity-50 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={onAddRecord}
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#14532D] px-3.5 text-xs font-medium text-white hover:bg-[#166534] whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Record</span>
            </button>
          </div>
        </div>
      </div>

      {/* Table or Empty State */}
      {sorted.length === 0 ? (
        <EmptyState
          title="No energy records found"
          description="No stored entries match your active source, building, search, or date filters."
          actionLabel="Add Energy Record"
          onAction={onAddRecord}
          secondaryLabel="Clear Filters"
          onSecondaryAction={onResetFilters}
        />
      ) : (
        <div className="rounded-lg border border-[#E4E6E0] bg-white overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#E4E6E0] px-5 py-3 text-xs text-[#525866]">
            <span>
              Showing <strong className="font-mono text-[#111827] tabular-nums">{sorted.length}</strong> records
            </span>
            <span className="font-mono text-[11px] tabular-nums">
              Sorted by {sortBy} ({sortDir})
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E4E6E0] bg-[#F7F7F4] text-[#525866]">
                  <th className="px-5 py-3 font-medium">
                    <button
                      type="button"
                      onClick={() => toggleSort('timestamp')}
                      className="inline-flex items-center gap-1 hover:text-[#111827]"
                    >
                      <span>Date & Time</span>
                      <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-medium">
                    <button
                      type="button"
                      onClick={() => toggleSort('building')}
                      className="inline-flex items-center gap-1 hover:text-[#111827]"
                    >
                      <span>Building</span>
                      <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-medium">
                    <button
                      type="button"
                      onClick={() => toggleSort('source')}
                      className="inline-flex items-center gap-1 hover:text-[#111827]"
                    >
                      <span>Source</span>
                      <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-right font-medium">
                    <button
                      type="button"
                      onClick={() => toggleSort('energyKwh')}
                      className="inline-flex items-center gap-1 hover:text-[#111827]"
                    >
                      <span>Energy</span>
                      <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-right font-medium">
                    <button
                      type="button"
                      onClick={() => toggleSort('expenditureNgn')}
                      className="inline-flex items-center gap-1 hover:text-[#111827]"
                    >
                      <span>Expenditure</span>
                      <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-right font-medium">Fuel / Runtime</th>
                  <th className="px-4 py-3 font-medium">Notes</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F1EC]">
                {sorted.map((record) => {
                  const isConfirming = confirmDeleteId === record.id;
                  return (
                    <tr key={record.id} className="hover:bg-[#F7F7F4]/70 transition-colors">
                      <td className="px-5 py-3 font-mono text-[#111827] whitespace-nowrap tabular-nums">
                        {formatDateTime(record.timestamp)}
                      </td>
                      <td className="px-4 py-3 text-[#111827] whitespace-nowrap">
                        {record.building}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className="font-medium"
                          style={{ color: SOURCE_META[record.source].textColor }}
                        >
                          {SOURCE_META[record.source].label}
                        </span>
                        {record.source === 'battery' && (
                          <span className="ml-1.5 text-[11px] text-[#525866]">
                            ({record.batteryAction === 'charge' ? 'Charge' : 'Discharge'})
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-medium text-[#111827] whitespace-nowrap tabular-nums">
                        {formatKwh(record.energyKwh)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-medium text-[#111827] whitespace-nowrap tabular-nums">
                        {formatNaira(record.expenditureNgn)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[#525866] whitespace-nowrap tabular-nums">
                        {record.source === 'generator'
                          ? `${formatNumber(record.fuelLitres ?? 0, 0)} L · ${formatNumber(record.generatorHours ?? 0, 1)} h`
                          : '—'}
                      </td>
                      <td className="px-4 py-3 text-[#525866] max-w-[220px] truncate" title={record.notes}>
                        {record.notes || '—'}
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap">
                        {isConfirming ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteRecord(record.id);
                                setConfirmDeleteId(null);
                              }}
                              className="rounded bg-[#B91C1C] px-2 py-1 text-[11px] font-medium text-white hover:bg-[#991B1B]"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded border border-[#E4E6E0] bg-white px-2 py-1 text-[11px] font-medium text-[#111827]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEditRecord(record)}
                              aria-label={`Edit ${SOURCE_META[record.source].shortLabel} record from ${formatDateTime(record.timestamp)}`}
                              className="rounded p-1.5 text-[#525866] hover:bg-[#ECEEE8] hover:text-[#111827]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(record.id)}
                              aria-label={`Delete ${SOURCE_META[record.source].shortLabel} record from ${formatDateTime(record.timestamp)}`}
                              className="rounded p-1.5 text-[#525866] hover:bg-[#FEE2E2] hover:text-[#B91C1C]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
