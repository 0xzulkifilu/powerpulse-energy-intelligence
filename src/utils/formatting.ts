import type { EnergySource } from '../types/energy';

const nairaFormatterZero = new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const nairaFormatterTwo = new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const numberFormatter = new Intl.NumberFormat('en-NG', {
  maximumFractionDigits: 1,
});

const integerFormatter = new Intl.NumberFormat('en-NG', {
  maximumFractionDigits: 0,
});

export function formatNaira(amount: number | null | undefined, decimals: 0 | 2 = 0): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) {
    return 'Unavailable';
  }
  return decimals === 2 ? nairaFormatterTwo.format(amount) : nairaFormatterZero.format(amount);
}

export function formatKwh(kwh: number | null | undefined, unit: 'kWh' | 'MWh' = 'kWh'): string {
  if (kwh === null || kwh === undefined || !Number.isFinite(kwh)) {
    return 'Unavailable';
  }
  if (unit === 'MWh') {
    return `${(kwh / 1000).toLocaleString('en-NG', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} MWh`;
  }
  return `${numberFormatter.format(kwh)} kWh`;
}

export function formatNumber(value: number | null | undefined, decimals = 1): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return 'Unavailable';
  }
  if (decimals === 0) {
    return integerFormatter.format(value);
  }
  return value.toLocaleString('en-NG', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatPercent(value: number | null | undefined, decimals = 1): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return 'Unavailable';
  }
  return `${value.toFixed(decimals)}%`;
}

export function formatDateShort(isoString: string): string {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return 'Invalid date';
  return d.toLocaleDateString('en-NG', {
    day: '2-digit',
    month: 'short',
  });
}

export function formatDateFull(isoString: string): string {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return 'Invalid date';
  return d.toLocaleDateString('en-NG', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(isoString: string): string {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return 'Invalid date';
  return d.toLocaleString('en-NG', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function toLocalDateInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function toLocalDateTimeInputValue(isoString: string): string {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');
  const mins = String(d.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${mins}`;
}

export const SOURCE_META: Record<
  EnergySource,
  {
    label: string;
    shortLabel: string;
    color: string;
    mutedBg: string;
    textColor: string;
    description: string;
  }
> = {
  grid: {
    label: 'Grid Electricity',
    shortLabel: 'Grid',
    color: '#1F2937',
    mutedBg: '#F3F4F6',
    textColor: '#1F2937',
    description: 'Utility distribution supply (Band A commercial feeder)',
  },
  generator: {
    label: 'Diesel/Petrol Generator',
    shortLabel: 'Generator',
    color: '#B45309',
    mutedBg: '#FEF3C7',
    textColor: '#92400E',
    description: 'Standby diesel/petrol thermal generation',
  },
  solar: {
    label: 'Solar PV',
    shortLabel: 'Solar PV',
    color: '#14532D',
    mutedBg: '#DCFCE7',
    textColor: '#14532D',
    description: 'On-site photovoltaic array generation',
  },
  battery: {
    label: 'Battery Storage',
    shortLabel: 'Battery',
    color: '#4D7C0F',
    mutedBg: '#ECFCCB',
    textColor: '#3F6212',
    description: 'Stored energy discharge (excluded from primary generation totals)',
  },
};
