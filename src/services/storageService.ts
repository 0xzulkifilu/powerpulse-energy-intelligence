import {
  DEFAULT_FACILITY_SETTINGS,
  createDemoRecords,
} from '../data/demoData';
import type { EnergyRecord, FacilitySettings } from '../types/energy';

const RECORDS_STORAGE_KEY = 'powerpulse_energy_records_v1';
const SETTINGS_STORAGE_KEY = 'powerpulse_facility_settings_v1';
const MODE_STORAGE_KEY = 'powerpulse_is_demo_mode_v1';

export interface EnergyRepository {
  loadRecords(): EnergyRecord[];
  saveRecords(records: EnergyRecord[]): void;
  resetDemoRecords(facilityName?: string): EnergyRecord[];
  loadSettings(): FacilitySettings;
  saveSettings(settings: FacilitySettings): void;
  isDemoDatasetActive(): boolean;
  setDemoDatasetActive(active: boolean): void;
}

class LocalStorageEnergyRepository implements EnergyRepository {
  loadRecords(): EnergyRecord[] {
    try {
      const raw = window.localStorage.getItem(RECORDS_STORAGE_KEY);
      if (!raw) {
        const seeded = createDemoRecords(new Date(), this.loadSettings().facilityName);
        this.saveRecords(seeded);
        this.setDemoDatasetActive(true);
        return seeded;
      }
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        const seeded = createDemoRecords(new Date(), this.loadSettings().facilityName);
        this.saveRecords(seeded);
        return seeded;
      }
      return parsed as EnergyRecord[];
    } catch {
      return createDemoRecords(new Date(), DEFAULT_FACILITY_SETTINGS.facilityName);
    }
  }

  saveRecords(records: EnergyRecord[]): void {
    try {
      window.localStorage.setItem(RECORDS_STORAGE_KEY, JSON.stringify(records));
    } catch {
      // Ignore storage quota errors silently
    }
  }

  resetDemoRecords(facilityName?: string): EnergyRecord[] {
    const name = facilityName ?? this.loadSettings().facilityName;
    const seeded = createDemoRecords(new Date(), name);
    this.saveRecords(seeded);
    this.setDemoDatasetActive(true);
    return seeded;
  }

  loadSettings(): FacilitySettings {
    try {
      const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (!raw) {
        this.saveSettings(DEFAULT_FACILITY_SETTINGS);
        return DEFAULT_FACILITY_SETTINGS;
      }
      const parsed = JSON.parse(raw) as Partial<FacilitySettings>;
      return {
        ...DEFAULT_FACILITY_SETTINGS,
        ...parsed,
      };
    } catch {
      return DEFAULT_FACILITY_SETTINGS;
    }
  }

  saveSettings(settings: FacilitySettings): void {
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }

  isDemoDatasetActive(): boolean {
    try {
      const val = window.localStorage.getItem(MODE_STORAGE_KEY);
      return val === null ? true : val === 'true';
    } catch {
      return true;
    }
  }

  setDemoDatasetActive(active: boolean): void {
    try {
      window.localStorage.setItem(MODE_STORAGE_KEY, String(active));
    } catch {
      // Ignore
    }
  }
}

export const energyRepository: EnergyRepository = new LocalStorageEnergyRepository();
