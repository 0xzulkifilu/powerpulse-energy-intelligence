import React from 'react';
import { Database } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondaryAction?: () => void;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondaryAction,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#D1D5DB] bg-white px-6 py-12 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-md border border-[#E4E6E0] bg-[#F7F7F4] text-[#525866]">
        <Database className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="mt-4 font-display text-base font-semibold text-[#111827]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[#525866]">{description}</p>

      {(actionLabel || secondaryLabel) && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              className="rounded-md bg-[#14532D] px-4 py-2 text-xs font-medium text-white hover:bg-[#166534] transition-colors"
            >
              {actionLabel}
            </button>
          )}
          {secondaryLabel && onSecondaryAction && (
            <button
              type="button"
              onClick={onSecondaryAction}
              className="rounded-md border border-[#E4E6E0] bg-white px-4 py-2 text-xs font-medium text-[#111827] hover:bg-[#F7F7F4] transition-colors"
            >
              {secondaryLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
