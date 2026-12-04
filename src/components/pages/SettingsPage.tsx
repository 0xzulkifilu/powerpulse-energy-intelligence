import React, { useEffect, useState } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import type { FacilitySettings } from '../../types/energy';

interface SettingsPageProps {
  settings: FacilitySettings;
  isDemoMode: boolean;
  recordCount: number;
  aiConfigured: boolean;
  onSaveSettings: (next: FacilitySettings) => void;
  onResetDemoData: () => void;
}

export function SettingsPage({
  settings,
  isDemoMode,
  recordCount,
  aiConfigured,
  onSaveSettings,
  onResetDemoData,
}: SettingsPageProps) {
  const [form, setForm] = useState<FacilitySettings>(settings);
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings({
      ...form,
      facilityName: form.facilityName.trim() || 'PowerPulse Demo Facility — Minna',
      location: form.location.trim() || 'Minna, Niger State, Nigeria',
      managerName: form.managerName.trim() || 'Facility Manager',
      managerRole: form.managerRole.trim() || 'Energy Operations',
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
      {/* Facility & Measurement Preferences */}
      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-lg border border-[#E4E6E0] bg-white p-6 lg:col-span-7"
      >
        <div className="border-b border-[#F0F1EC] pb-4">
          <h2 className="font-display text-base font-semibold text-[#111827]">
            Facility & Unit Configuration
          </h2>
          <p className="mt-0.5 text-xs text-[#525866]">
            Customize facility identity, measurement units, and Nigerian Naira benchmarks.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="setting-facility" className="block text-xs font-medium text-[#111827]">
              Facility Name
            </label>
            <input
              id="setting-facility"
              type="text"
              value={form.facilityName}
              onChange={(e) => setForm({ ...form, facilityName: e.target.value })}
              className="mt-1.5 w-full rounded-md border border-[#E4E6E0] px-3 py-2 text-xs text-[#111827] focus:border-[#14532D] focus:outline-none focus:ring-2 focus:ring-[#14532D]/20"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="setting-location" className="block text-xs font-medium text-[#111827]">
              Facility Location
            </label>
            <input
              id="setting-location"
              type="text"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              className="mt-1.5 w-full rounded-md border border-[#E4E6E0] px-3 py-2 text-xs text-[#111827] focus:border-[#14532D] focus:outline-none focus:ring-2 focus:ring-[#14532D]/20"
            />
          </div>

          <div>
            <label htmlFor="setting-currency" className="block text-xs font-medium text-[#111827]">
              Primary Currency
            </label>
            <select
              id="setting-currency"
              value={form.currencyCode}
              onChange={() => setForm({ ...form, currencyCode: 'NGN' })}
              className="mt-1.5 w-full rounded-md border border-[#E4E6E0] bg-[#F7F7F4] px-3 py-2 text-xs text-[#111827]"
            >
              <option value="NGN">Nigerian Naira (NGN / ₦)</option>
            </select>
          </div>

          <div>
            <label htmlFor="setting-unit" className="block text-xs font-medium text-[#111827]">
              KPI Energy Display Unit
            </label>
            <select
              id="setting-unit"
              value={form.energyUnit}
              onChange={(e) =>
                setForm({ ...form, energyUnit: e.target.value as 'kWh' | 'MWh' })
              }
              className="mt-1.5 w-full rounded-md border border-[#E4E6E0] bg-white px-3 py-2 text-xs text-[#111827] focus:border-[#14532D] focus:outline-none"
            >
              <option value="kWh">Kilowatt-hours (kWh)</option>
              <option value="MWh">Megawatt-hours (MWh)</option>
            </select>
          </div>

          <div>
            <label htmlFor="setting-manager" className="block text-xs font-medium text-[#111827]">
              Manager Profile Name
            </label>
            <input
              id="setting-manager"
              type="text"
              value={form.managerName}
              onChange={(e) => setForm({ ...form, managerName: e.target.value })}
              className="mt-1.5 w-full rounded-md border border-[#E4E6E0] px-3 py-2 text-xs text-[#111827] focus:border-[#14532D] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="setting-role" className="block text-xs font-medium text-[#111827]">
              Profile Role
            </label>
            <input
              id="setting-role"
              type="text"
              value={form.managerRole}
              onChange={(e) => setForm({ ...form, managerRole: e.target.value })}
              className="mt-1.5 w-full rounded-md border border-[#E4E6E0] px-3 py-2 text-xs text-[#111827] focus:border-[#14532D] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-[#F0F1EC] pt-4">
          {savedNotice ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#14532D]">
              <Check className="h-3.5 w-3.5" />
              Settings saved to local workspace.
            </span>
          ) : (
            <span className="text-xs text-[#525866]">Changes apply immediately across dashboards.</span>
          )}

          <button
            type="submit"
            className="rounded-md bg-[#14532D] px-4 py-2 text-xs font-medium text-white hover:bg-[#166534]"
          >
            Save Preferences
          </button>
        </div>
      </form>

      {/* Demo Data Reset & Application Information */}
      <div className="space-y-6 lg:col-span-5">
        <div className="rounded-lg border border-[#E4E6E0] bg-white p-6">
          <h2 className="font-display text-base font-semibold text-[#111827]">
            Demonstration Dataset Control
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#525866]">
            Restore the illustrative 14-day dataset for{' '}
            <strong className="text-[#111827]">PowerPulse Demo Facility — Minna</strong>.
            This fictional dataset models grid, diesel generator, solar PV, and battery discharge records.
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E6E0] bg-[#F7F7F4] px-3.5 py-2 text-xs font-medium text-[#111827] hover:bg-[#ECEEE8]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Demo Data</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetDemoData();
                    setConfirmReset(false);
                    setResetSuccess(true);
                    window.setTimeout(() => setResetSuccess(false), 3000);
                  }}
                  className="rounded-md bg-[#B91C1C] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#991B1B]"
                >
                  Confirm Reset (29 Demo Records)
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-md border border-[#E4E6E0] bg-white px-3 py-2 text-xs font-medium text-[#111827]"
                >
                  Cancel
                </button>
              </div>
            )}

            {resetSuccess && (
              <span className="text-xs font-medium text-[#14532D]">
                Demo dataset restored.
              </span>
            )}
          </div>
        </div>

        <div className="rounded-lg border border-[#E4E6E0] bg-white p-6 space-y-3">
          <h2 className="font-display text-base font-semibold text-[#111827]">
            Platform Information
          </h2>
          <dl className="space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <dt className="text-[#525866]">Platform</dt>
              <dd className="font-medium text-[#111827]">PowerPulse Energy Intelligence</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-[#525866]">Dataset Mode</dt>
              <dd className="font-mono text-[#111827]">{isDemoMode ? 'DEMO DATA' : 'Custom Local Ledger'}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-[#525866]">Stored Records</dt>
              <dd className="font-mono text-[#111827] tabular-nums">{recordCount}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-[#525866]">Storage Backend</dt>
              <dd className="text-[#111827]">LocalStorage Repository (Firestore-ready)</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-[#525866]">Gemini Server Endpoint</dt>
              <dd className="font-mono text-[#111827]">
                {aiConfigured ? 'Connected' : 'Fallback Active'}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
