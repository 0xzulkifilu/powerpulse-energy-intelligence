import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { BatteryAction, EnergyRecord, EnergySource } from '../../types/energy';
import { toLocalDateTimeInputValue } from '../../utils/formatting';

interface RecordModalProps {
  isOpen: boolean;
  editingRecord: EnergyRecord | null;
  facilityName: string;
  availableBuildings: string[];
  onClose: () => void;
  onSave: (record: Omit<EnergyRecord, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => void;
}

interface FormErrors {
  timestamp?: string;
  building?: string;
  energyKwh?: string;
  expenditureNgn?: string;
  fuelLitres?: string;
  generatorHours?: string;
}

export function RecordModal({
  isOpen,
  editingRecord,
  facilityName,
  availableBuildings,
  onClose,
  onSave,
}: RecordModalProps) {
  const [timestamp, setTimestamp] = useState('');
  const [facility, setFacility] = useState(facilityName);
  const [building, setBuilding] = useState(availableBuildings[0] ?? 'Main Academic Block');
  const [customBuilding, setCustomBuilding] = useState('');
  const [source, setSource] = useState<EnergySource>('grid');
  const [batteryAction, setBatteryAction] = useState<BatteryAction>('discharge');
  const [energyKwh, setEnergyKwh] = useState('');
  const [expenditureNgn, setExpenditureNgn] = useState('');
  const [fuelLitres, setFuelLitres] = useState('');
  const [generatorHours, setGeneratorHours] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    if (!isOpen) return;
    setErrors({});
    if (editingRecord) {
      setTimestamp(toLocalDateTimeInputValue(editingRecord.timestamp));
      setFacility(editingRecord.facility);
      const isKnownBuilding = availableBuildings.includes(editingRecord.building);
      setBuilding(isKnownBuilding ? editingRecord.building : '__custom__');
      setCustomBuilding(isKnownBuilding ? '' : editingRecord.building);
      setSource(editingRecord.source);
      setBatteryAction(editingRecord.batteryAction ?? 'discharge');
      setEnergyKwh(String(editingRecord.energyKwh));
      setExpenditureNgn(String(editingRecord.expenditureNgn));
      setFuelLitres(
        editingRecord.fuelLitres !== undefined ? String(editingRecord.fuelLitres) : ''
      );
      setGeneratorHours(
        editingRecord.generatorHours !== undefined ? String(editingRecord.generatorHours) : ''
      );
      setNotes(editingRecord.notes);
    } else {
      setTimestamp(toLocalDateTimeInputValue(new Date().toISOString()));
      setFacility(facilityName);
      setBuilding(availableBuildings[0] ?? 'Main Academic Block');
      setCustomBuilding('');
      setSource('grid');
      setBatteryAction('discharge');
      setEnergyKwh('');
      setExpenditureNgn('');
      setFuelLitres('');
      setGeneratorHours('');
      setNotes('');
    }
  }, [isOpen, editingRecord, facilityName, availableBuildings]);

  if (!isOpen) return null;

  const validateAndSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: FormErrors = {};

    const parsedDate = new Date(timestamp);
    if (!timestamp || Number.isNaN(parsedDate.getTime())) {
      nextErrors.timestamp = 'Enter a valid date and time.';
    }

    const resolvedBuilding =
      building === '__custom__' ? customBuilding.trim() : building.trim();
    if (!resolvedBuilding) {
      nextErrors.building = 'Specify the facility building or zone.';
    }

    const parsedKwh = Number(energyKwh);
    if (energyKwh.trim() === '' || !Number.isFinite(parsedKwh) || parsedKwh <= 0) {
      nextErrors.energyKwh = 'Enter a positive energy value in kWh.';
    }

    const parsedSpend = Number(expenditureNgn);
    if (expenditureNgn.trim() === '' || !Number.isFinite(parsedSpend) || parsedSpend < 0) {
      nextErrors.expenditureNgn = 'Enter a valid expenditure amount (0 or greater).';
    }

    let parsedFuel: number | undefined;
    let parsedHours: number | undefined;

    if (source === 'generator') {
      parsedFuel = Number(fuelLitres);
      if (fuelLitres.trim() === '' || !Number.isFinite(parsedFuel) || parsedFuel < 0) {
        nextErrors.fuelLitres = 'Enter fuel consumed in litres (0 or greater).';
      }
      parsedHours = Number(generatorHours);
      if (
        generatorHours.trim() === '' ||
        !Number.isFinite(parsedHours) ||
        parsedHours <= 0 ||
        parsedHours > 24
      ) {
        nextErrors.generatorHours = 'Enter generator runtime between 0.1 and 24 hours.';
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    onSave(
      {
        timestamp: parsedDate.toISOString(),
        facility: facility.trim() || facilityName,
        building: resolvedBuilding,
        source,
        energyKwh: parsedKwh,
        expenditureNgn: parsedSpend,
        fuelLitres: source === 'generator' ? parsedFuel : undefined,
        generatorHours: source === 'generator' ? parsedHours : undefined,
        batteryAction: source === 'battery' ? batteryAction : undefined,
        notes: notes.trim(),
      },
      editingRecord?.id
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="record-modal-title"
    >
      <div className="w-full max-w-xl rounded-lg border border-[#E4E6E0] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E4E6E0] px-6 py-4">
          <div>
            <h2
              id="record-modal-title"
              className="font-display text-base font-semibold text-[#111827]"
            >
              {editingRecord ? 'Edit Energy Record' : 'Log Energy Record'}
            </h2>
            <p className="mt-0.5 text-xs text-[#525866]">
              Record metered consumption, expenditure, and operational notes.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close record form"
            className="rounded-md p-1.5 text-[#525866] hover:bg-[#F7F7F4] hover:text-[#111827]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={validateAndSubmit} noValidate className="space-y-4 px-6 py-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="record-timestamp"
                className="block text-xs font-medium text-[#111827]"
              >
                Date & Time
              </label>
              <input
                id="record-timestamp"
                type="datetime-local"
                value={timestamp}
                onChange={(e) => setTimestamp(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-[#E4E6E0] bg-white px-3 py-2 font-mono text-xs text-[#111827] focus:border-[#14532D] focus:outline-none focus:ring-2 focus:ring-[#14532D]/20"
              />
              {errors.timestamp && (
                <p className="mt-1 text-xs text-[#B91C1C]">{errors.timestamp}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="record-facility"
                className="block text-xs font-medium text-[#111827]"
              >
                Facility
              </label>
              <input
                id="record-facility"
                type="text"
                value={facility}
                onChange={(e) => setFacility(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-[#E4E6E0] bg-white px-3 py-2 text-xs text-[#111827] focus:border-[#14532D] focus:outline-none focus:ring-2 focus:ring-[#14532D]/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="record-building"
                className="block text-xs font-medium text-[#111827]"
              >
                Building / Zone
              </label>
              <select
                id="record-building"
                value={building}
                onChange={(e) => setBuilding(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-[#E4E6E0] bg-white px-3 py-2 text-xs text-[#111827] focus:border-[#14532D] focus:outline-none focus:ring-2 focus:ring-[#14532D]/20"
              >
                {availableBuildings.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
                <option value="__custom__">Other Building...</option>
              </select>
              {building === '__custom__' && (
                <input
                  type="text"
                  aria-label="Custom building name"
                  placeholder="Enter building or meter zone"
                  value={customBuilding}
                  onChange={(e) => setCustomBuilding(e.target.value)}
                  className="mt-2 w-full rounded-md border border-[#E4E6E0] bg-white px-3 py-2 text-xs text-[#111827] focus:border-[#14532D] focus:outline-none"
                />
              )}
              {errors.building && (
                <p className="mt-1 text-xs text-[#B91C1C]">{errors.building}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="record-source"
                className="block text-xs font-medium text-[#111827]"
              >
                Energy Source
              </label>
              <select
                id="record-source"
                value={source}
                onChange={(e) => setSource(e.target.value as EnergySource)}
                className="mt-1.5 w-full rounded-md border border-[#E4E6E0] bg-white px-3 py-2 text-xs text-[#111827] focus:border-[#14532D] focus:outline-none focus:ring-2 focus:ring-[#14532D]/20"
              >
                <option value="grid">Grid Electricity</option>
                <option value="generator">Diesel/Petrol Generator</option>
                <option value="solar">Solar PV</option>
                <option value="battery">Battery Storage</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="record-kwh"
                className="block text-xs font-medium text-[#111827]"
              >
                Energy Consumed / Supplied (kWh)
              </label>
              <input
                id="record-kwh"
                type="number"
                step="0.1"
                min="0"
                placeholder="e.g. 450"
                value={energyKwh}
                onChange={(e) => setEnergyKwh(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-[#E4E6E0] bg-white px-3 py-2 font-mono text-xs text-[#111827] focus:border-[#14532D] focus:outline-none focus:ring-2 focus:ring-[#14532D]/20"
              />
              {errors.energyKwh && (
                <p className="mt-1 text-xs text-[#B91C1C]">{errors.energyKwh}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="record-spend"
                className="block text-xs font-medium text-[#111827]"
              >
                Energy Expenditure (₦)
              </label>
              <input
                id="record-spend"
                type="number"
                step="1"
                min="0"
                placeholder="e.g. 96750"
                value={expenditureNgn}
                onChange={(e) => setExpenditureNgn(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-[#E4E6E0] bg-white px-3 py-2 font-mono text-xs text-[#111827] focus:border-[#14532D] focus:outline-none focus:ring-2 focus:ring-[#14532D]/20"
              />
              {errors.expenditureNgn && (
                <p className="mt-1 text-xs text-[#B91C1C]">{errors.expenditureNgn}</p>
              )}
            </div>
          </div>

          {source === 'generator' && (
            <div className="grid grid-cols-1 gap-4 rounded-md border border-[#E4E6E0] bg-[#F7F7F4] p-3.5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="record-fuel"
                  className="block text-xs font-medium text-[#111827]"
                >
                  Fuel Consumed (Litres)
                </label>
                <input
                  id="record-fuel"
                  type="number"
                  step="0.5"
                  min="0"
                  placeholder="e.g. 140"
                  value={fuelLitres}
                  onChange={(e) => setFuelLitres(e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-[#E4E6E0] bg-white px-3 py-2 font-mono text-xs text-[#111827] focus:border-[#14532D] focus:outline-none"
                />
                {errors.fuelLitres && (
                  <p className="mt-1 text-xs text-[#B91C1C]">{errors.fuelLitres}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="record-hours"
                  className="block text-xs font-medium text-[#111827]"
                >
                  Generator Operating Hours
                </label>
                <input
                  id="record-hours"
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="24"
                  placeholder="e.g. 5.5"
                  value={generatorHours}
                  onChange={(e) => setGeneratorHours(e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-[#E4E6E0] bg-white px-3 py-2 font-mono text-xs text-[#111827] focus:border-[#14532D] focus:outline-none"
                />
                {errors.generatorHours && (
                  <p className="mt-1 text-xs text-[#B91C1C]">{errors.generatorHours}</p>
                )}
              </div>
            </div>
          )}

          {source === 'battery' && (
            <div className="rounded-md border border-[#E4E6E0] bg-[#F7F7F4] p-3.5">
              <label
                htmlFor="record-battery-action"
                className="block text-xs font-medium text-[#111827]"
              >
                Battery Cycle Direction
              </label>
              <select
                id="record-battery-action"
                value={batteryAction}
                onChange={(e) => setBatteryAction(e.target.value as BatteryAction)}
                className="mt-1.5 w-full rounded-md border border-[#E4E6E0] bg-white px-3 py-2 text-xs text-[#111827] focus:border-[#14532D] focus:outline-none"
              >
                <option value="discharge">
                  Discharge to Facility Load (included in delivered kWh, excluded from primary generation)
                </option>
                <option value="charge">
                  Charge from Grid/Solar (stored energy only, not counted as load or new generation)
                </option>
              </select>
            </div>
          )}

          <div>
            <label
              htmlFor="record-notes"
              className="block text-xs font-medium text-[#111827]"
            >
              Description / Operational Notes
            </label>
            <textarea
              id="record-notes"
              rows={2}
              placeholder="Feeder status, tariff band, generator load conditions, or maintenance notes..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-[#E4E6E0] bg-white px-3 py-2 text-xs text-[#111827] focus:border-[#14532D] focus:outline-none focus:ring-2 focus:ring-[#14532D]/20"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-[#E4E6E0] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-[#E4E6E0] bg-white px-4 py-2 text-xs font-medium text-[#111827] hover:bg-[#F7F7F4]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-md bg-[#14532D] px-4 py-2 text-xs font-medium text-white hover:bg-[#166534]"
            >
              {editingRecord ? 'Save Changes' : 'Save Record'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
