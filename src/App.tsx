import React, { useEffect, useMemo, useState } from 'react';
import { DEMO_BUILDINGS } from './data/demoData';
import { fetchAiHealth } from './services/aiService';
import { energyRepository } from './services/storageService';
import type {
  EnergyRecord,
  FacilitySettings,
  FilterState,
  NavSection,
} from './types/energy';
import {
  buildNotificationsFromSummary,
  calculateEnergySummary,
  filterRecords,
  sortRecords,
} from './utils/calculations';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { RecordModal } from './components/records/RecordModal';
import { OverviewPage } from './components/pages/OverviewPage';
import { RecordsPage } from './components/pages/RecordsPage';
import { AnalyticsPage } from './components/pages/AnalyticsPage';
import { AnalystPage } from './components/pages/AnalystPage';
import { ReportsPage } from './components/pages/ReportsPage';
import { SettingsPage } from './components/pages/SettingsPage';

const DEFAULT_FILTER: FilterState = {
  datePreset: '14d',
  customStartDate: '',
  customEndDate: '',
  building: 'all',
  source: 'all',
  searchQuery: '',
};

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [records, setRecords] = useState<EnergyRecord[]>(() =>
    energyRepository.loadRecords()
  );
  const [settings, setSettings] = useState<FacilitySettings>(() =>
    energyRepository.loadSettings()
  );
  const [isDemoMode, setIsDemoMode] = useState<boolean>(() =>
    energyRepository.isDemoDatasetActive()
  );
  const [filter, setFilter] = useState<FilterState>(DEFAULT_FILTER);
  const [aiConfigured, setAiConfigured] = useState<boolean>(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<EnergyRecord | null>(null);

  useEffect(() => {
    fetchAiHealth().then((health) => {
      setAiConfigured(health.aiConfigured);
    });
  }, []);

  const buildings = useMemo(() => {
    const set = new Set<string>(DEMO_BUILDINGS);
    for (const r of records) {
      if (r.building.trim()) set.add(r.building.trim());
    }
    return [...set];
  }, [records]);

  const filteredRecords = useMemo(
    () => filterRecords(records, filter),
    [records, filter]
  );

  const sortedFilteredRecords = useMemo(
    () => sortRecords(filteredRecords, 'timestamp', 'desc'),
    [filteredRecords]
  );

  const summary = useMemo(
    () => calculateEnergySummary(filteredRecords, records, filter),
    [filteredRecords, records, filter]
  );

  const notifications = useMemo(
    () => buildNotificationsFromSummary(summary),
    [summary]
  );

  const handleUpdateFilter = (patch: Partial<FilterState>) => {
    setFilter((prev) => ({ ...prev, ...patch }));
  };

  const handleResetFilters = () => {
    setFilter(DEFAULT_FILTER);
  };

  const handleOpenAddModal = () => {
    setEditingRecord(null);
    setModalOpen(true);
  };

  const handleOpenEditModal = (record: EnergyRecord) => {
    setEditingRecord(record);
    setModalOpen(true);
  };

  const handleSaveRecord = (
    payload: Omit<EnergyRecord, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    const now = new Date().toISOString();
    let nextRecords: EnergyRecord[];

    if (existingId) {
      nextRecords = records.map((r) =>
        r.id === existingId ? { ...r, ...payload, updatedAt: now } : r
      );
    } else {
      const created: EnergyRecord = {
        ...payload,
        id: `rec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: now,
        updatedAt: now,
      };
      nextRecords = [created, ...records];
    }

    setRecords(nextRecords);
    energyRepository.saveRecords(nextRecords);
    energyRepository.setDemoDatasetActive(false);
    setIsDemoMode(false);
    setModalOpen(false);
    setEditingRecord(null);
  };

  const handleDeleteRecord = (id: string) => {
    const nextRecords = records.filter((r) => r.id !== id);
    setRecords(nextRecords);
    energyRepository.saveRecords(nextRecords);
    energyRepository.setDemoDatasetActive(false);
    setIsDemoMode(false);
  };

  const handleSaveSettings = (next: FacilitySettings) => {
    setSettings(next);
    energyRepository.saveSettings(next);
  };

  const handleResetDemoData = () => {
    const seeded = energyRepository.resetDemoRecords(settings.facilityName);
    setRecords(seeded);
    setIsDemoMode(true);
    setFilter(DEFAULT_FILTER);
  };

  return (
    <div className="min-h-screen bg-[#F7F7F4] text-[#111827]">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        isDemoMode={isDemoMode}
        recordCount={records.length}
      />

      <div className="lg:pl-64 flex min-h-screen flex-col">
        <TopBar
          activeSection={activeSection}
          settings={settings}
          buildings={buildings}
          filter={filter}
          onUpdateFilter={handleUpdateFilter}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onAddRecordClick={handleOpenAddModal}
          onNavigate={setActiveSection}
          notifications={notifications}
          isDemoMode={isDemoMode}
        />

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {activeSection === 'overview' && (
            <OverviewPage
              summary={summary}
              recentRecords={sortedFilteredRecords}
              settings={settings}
              aiConfigured={aiConfigured}
              onAddRecord={handleOpenAddModal}
              onEditRecord={handleOpenEditModal}
              onNavigate={setActiveSection}
              onResetFilters={handleResetFilters}
            />
          )}

          {activeSection === 'records' && (
            <RecordsPage
              records={sortedFilteredRecords}
              filter={filter}
              onUpdateFilter={handleUpdateFilter}
              onAddRecord={handleOpenAddModal}
              onEditRecord={handleOpenEditModal}
              onDeleteRecord={handleDeleteRecord}
              onResetFilters={handleResetFilters}
            />
          )}

          {activeSection === 'analytics' && (
            <AnalyticsPage
              summary={summary}
              settings={settings}
              onAddRecord={handleOpenAddModal}
              onResetFilters={handleResetFilters}
            />
          )}

          {activeSection === 'analyst' && (
            <AnalystPage
              summary={summary}
              settings={settings}
              aiConfigured={aiConfigured}
            />
          )}

          {activeSection === 'reports' && (
            <ReportsPage
              records={sortedFilteredRecords}
              summary={summary}
              settings={settings}
              isDemoMode={isDemoMode}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsPage
              settings={settings}
              isDemoMode={isDemoMode}
              recordCount={records.length}
              aiConfigured={aiConfigured}
              onSaveSettings={handleSaveSettings}
              onResetDemoData={handleResetDemoData}
            />
          )}
        </main>
      </div>

      <RecordModal
        isOpen={modalOpen}
        editingRecord={editingRecord}
        facilityName={settings.facilityName}
        availableBuildings={buildings}
        onClose={() => {
          setModalOpen(false);
          setEditingRecord(null);
        }}
        onSave={handleSaveRecord}
      />
    </div>
  );
}
