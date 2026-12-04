import React from 'react';
import {
  BarChart3,
  Bot,
  FileSpreadsheet,
  LayoutDashboard,
  ListChecks,
  Settings,
  X,
  Zap,
} from 'lucide-react';
import type { NavSection } from '../../types/energy';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  isDemoMode: boolean;
  recordCount: number;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'records', label: 'Energy Records', icon: ListChecks },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'analyst', label: 'Gemini Energy Analyst', icon: Bot },
  { id: 'reports', label: 'Reports', icon: FileSpreadsheet },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  mobileOpen,
  onCloseMobile,
  isDemoMode,
  recordCount,
}: SidebarProps) {
  const handleSelect = (section: NavSection) => {
    onSelectSection(section);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex h-full flex-col bg-[#14171A] text-[#F3F4F6] select-none">
      {/* Brand mark */}
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
        <button
          type="button"
          onClick={() => handleSelect('overview')}
          className="flex items-center gap-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#84CC16] rounded"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#14532D] text-[#A3E635]">
            <Zap className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="flex flex-col">
            <span className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap">
              PowerPulse
            </span>
            <span className="text-[11px] text-neutral-400 whitespace-nowrap">
              Know where your power goes
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="rounded-md p-1.5 text-neutral-400 hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav aria-label="Main navigation" className="flex-1 space-y-1 px-3 py-5">
        <p className="px-3 pb-2 text-[11px] font-medium tracking-wider text-neutral-400">
          Operations
        </p>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`group flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#84CC16] ${
                isActive
                  ? 'bg-[#14532D] text-white'
                  : 'text-neutral-300 hover:bg-white/8 hover:text-white'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  isActive ? 'text-[#A3E635]' : 'text-neutral-400 group-hover:text-neutral-200'
                }`}
                aria-hidden="true"
              />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Bottom Dataset Indicator */}
      <div className="border-t border-white/10 px-5 py-4 text-xs text-neutral-400">
        <div className="flex items-center justify-between">
          <span className="font-medium text-neutral-200">
            {isDemoMode ? 'DEMO DATA' : 'LOCAL LEDGER'}
          </span>
          <span className="font-mono tabular-nums text-neutral-300">
            {recordCount} records
          </span>
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-neutral-400">
          {isDemoMode
            ? 'Illustrative telemetry active. Editable with instant recalculation.'
            : 'Custom facility records active in browser storage.'}
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {navContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div
            className="fixed inset-0 bg-black/50 transition-opacity"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-64 max-w-[82vw]">{navContent}</div>
        </div>
      )}
    </>
  );
}
