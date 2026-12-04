import React from 'react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import type { MetricDelta } from '../../types/energy';

interface KpiCardProps {
  label: string;
  value: string;
  helperText: string;
  icon: React.ComponentType<{ className?: string }>;
  delta?: MetricDelta;
  deltaLabel?: string;
  /** Whether an upward change is positive (e.g., solar share) or cost/load increase */
  invertTrendMeaning?: boolean;
}

export function KpiCard({
  label,
  value,
  helperText,
  icon: Icon,
  delta,
  deltaLabel,
  invertTrendMeaning = false,
}: KpiCardProps) {
  const renderDelta = () => {
    if (!delta || delta.direction === 'unavailable' || delta.changePct === null) {
      return (
        <span className="inline-flex items-center gap-1 text-xs text-[#525866]">
          <Minus className="h-3 w-3" aria-hidden="true" />
          <span>{deltaLabel || 'No prior period data'}</span>
        </span>
      );
    }

    const isUp = delta.direction === 'up';
    const isDown = delta.direction === 'down';
    const sign = delta.changePct > 0 ? '+' : '';
    const formatted = `${sign}${delta.changePct.toFixed(1)}%`;

    // For expenditure/cost/generator hours, down is favorable (forest green), up is warning/amber
    let colorClass = 'text-[#525866]';
    if (isUp) {
      colorClass = invertTrendMeaning ? 'text-[#14532D]' : 'text-[#B45309]';
    } else if (isDown) {
      colorClass = invertTrendMeaning ? 'text-[#B45309]' : 'text-[#14532D]';
    }

    return (
      <span className={`inline-flex items-center gap-1 text-xs font-medium tabular-nums ${colorClass}`}>
        {isUp ? (
          <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        ) : isDown ? (
          <ArrowDownRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        ) : (
          <Minus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        )}
        <span>{formatted}</span>
        {deltaLabel && <span className="font-normal text-[#525866]">{deltaLabel}</span>}
      </span>
    );
  };

  return (
    <div className="rounded-lg border border-[#E4E6E0] bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium text-[#525866]">{label}</p>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#E4E6E0] bg-[#F7F7F4] text-[#111827]">
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>

      <p className="mt-3 font-mono text-2xl font-semibold tracking-tight text-[#111827] tabular-nums">
        {value}
      </p>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#F0F1EC] pt-3">
        {renderDelta()}
        <span className="text-[11px] text-[#525866]">{helperText}</span>
      </div>
    </div>
  );
}
