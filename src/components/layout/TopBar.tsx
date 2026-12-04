import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Building2,
  Calendar,
  ChevronDown,
  Menu,
  Plus,
  Settings,
  User,
} from 'lucide-react';
import type {
  AppNotification,
  DateRangePreset,
  FacilitySettings,
  FilterState,
  NavSection,
} from '../../types/energy';

interface TopBarProps {
  activeSection: NavSection;
  settings: FacilitySettings;
  buildings: string[];
  filter: FilterState;
  onUpdateFilter: (patch: Partial<FilterState>) => void;
  onOpenMobileMenu: () => void;
  onAddRecordClick: () => void;
  onNavigate: (section: NavSection) => void;
  notifications: AppNotification[];
  isDemoMode: boolean;
}

const SECTION_TITLES: Record<NavSection, string> = {
  overview: 'Overview',
  records: 'Energy Records',
  analytics: 'Analytics',
  analyst: 'Gemini Energy Analyst',
  reports: 'Reports',
  settings: 'Settings',
};

export function TopBar({
  activeSection,
  settings,
  buildings,
  filter,
  onUpdateFilter,
  onOpenMobileMenu,
  onAddRecordClick,
  onNavigate,
  notifications,
  isDemoMode,
}: TopBarProps) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <header className="border-b border-[#E4E6E0] bg-white lg:sticky lg:top-0 lg:z-20">
      <div className="mx-auto flex min-h-16 max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
        {/* Left: Mobile menu + Context */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#E4E6E0] text-[#111827] hover:bg-[#F7F7F4] lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-[#525866]">
              <span className="truncate font-medium text-[#111827] max-w-[200px] sm:max-w-xs">
                {settings.facilityName}
              </span>
              {isDemoMode && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-[11px] font-medium text-[#14532D] whitespace-nowrap">
                    DEMO DATA
                  </span>
                </>
              )}
            </div>
            <h1 className="font-display text-lg font-semibold tracking-tight text-[#111827] truncate">
              {SECTION_TITLES[activeSection]}
            </h1>
          </div>
        </div>

        {/* Right: Facility/Building selector, Date range, Notifications, Profile, Primary CTA */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          {/* Building / Zone Selector */}
          <div className="relative flex items-center">
            <Building2
              className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#525866]"
              aria-hidden="true"
            />
            <select
              aria-label="Filter by facility building"
              value={filter.building}
              onChange={(e) => onUpdateFilter({ building: e.target.value })}
              className="h-9 appearance-none rounded-md border border-[#E4E6E0] bg-white pl-8 pr-7 text-xs font-medium text-[#111827] hover:border-[#C7CBC2] focus:border-[#14532D] focus:outline-none focus:ring-2 focus:ring-[#14532D]/20"
            >
              <option value="all">All Buildings</option>
              {buildings.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-[#525866]"
              aria-hidden="true"
            />
          </div>

          {/* Date Range Selector */}
          <div className="relative flex items-center">
            <Calendar
              className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#525866]"
              aria-hidden="true"
            />
            <select
              aria-label="Select date range"
              value={filter.datePreset}
              onChange={(e) =>
                onUpdateFilter({ datePreset: e.target.value as DateRangePreset })
              }
              className="h-9 appearance-none rounded-md border border-[#E4E6E0] bg-white pl-8 pr-7 text-xs font-medium text-[#111827] hover:border-[#C7CBC2] focus:border-[#14532D] focus:outline-none focus:ring-2 focus:ring-[#14532D]/20"
            >
              <option value="7d">Last 7 Days</option>
              <option value="14d">Last 14 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="all">All Recorded</option>
              <option value="custom">Custom Range</option>
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-[#525866]"
              aria-hidden="true"
            />
          </div>

          {/* Custom Date Inputs when custom selected */}
          {filter.datePreset === 'custom' && (
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                aria-label="Start date"
                value={filter.customStartDate}
                onChange={(e) => onUpdateFilter({ customStartDate: e.target.value })}
                className="h-9 rounded-md border border-[#E4E6E0] bg-white px-2 text-xs text-[#111827] focus:border-[#14532D] focus:outline-none"
              />
              <span className="text-xs text-[#525866]">to</span>
              <input
                type="date"
                aria-label="End date"
                value={filter.customEndDate}
                onChange={(e) => onUpdateFilter({ customEndDate: e.target.value })}
                className="h-9 rounded-md border border-[#E4E6E0] bg-white px-2 text-xs text-[#111827] focus:border-[#14532D] focus:outline-none"
              />
            </div>
          )}

          {/* Notifications Popover */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-label={`Notifications (${notifications.length} active alerts)`}
              aria-expanded={notifOpen}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#E4E6E0] bg-white text-[#111827] hover:bg-[#F7F7F4] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
            >
              <Bell className="h-4 w-4" />
              {notifications.length > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded bg-[#B45309] px-1 font-mono text-[10px] font-semibold text-white tabular-nums">
                  {notifications.length}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-lg border border-[#E4E6E0] bg-white p-3 shadow-lg z-40">
                <div className="flex items-center justify-between border-b border-[#E4E6E0] pb-2">
                  <span className="text-xs font-semibold text-[#111827]">
                    Operational Alerts
                  </span>
                  <span className="font-mono text-[11px] text-[#525866] tabular-nums">
                    {notifications.length} detected
                  </span>
                </div>
                <div className="mt-2 max-h-72 space-y-2 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="py-4 text-center text-xs text-[#525866]">
                      No expenditure or utilization anomalies detected in this range.
                    </p>
                  ) : (
                    notifications.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          onNavigate(item.targetSection);
                        }}
                        className="w-full rounded-md border border-[#E4E6E0] p-2.5 text-left hover:bg-[#F7F7F4] transition-colors"
                      >
                        <div className="flex items-start gap-2">
                          <AlertTriangle
                            className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                              item.severity === 'critical'
                                ? 'text-[#B91C1C]'
                                : item.severity === 'warning'
                                  ? 'text-[#B45309]'
                                  : 'text-[#14532D]'
                            }`}
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#111827]">
                              {item.title}
                            </p>
                            <p className="mt-0.5 text-[11px] leading-snug text-[#525866]">
                              {item.detail}
                            </p>
                          </div>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Profile / Settings Menu */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => setProfileOpen((prev) => !prev)}
              aria-label="Profile and facility settings menu"
              aria-expanded={profileOpen}
              className="inline-flex h-9 items-center gap-2 rounded-md border border-[#E4E6E0] bg-white px-2.5 text-xs font-medium text-[#111827] hover:bg-[#F7F7F4] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
            >
              <User className="h-3.5 w-3.5 text-[#525866]" />
              <span className="hidden md:inline max-w-[130px] truncate">
                {settings.managerName}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-[#525866]" />
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-60 rounded-lg border border-[#E4E6E0] bg-white p-2 shadow-lg z-40">
                <div className="border-b border-[#E4E6E0] px-2.5 py-2">
                  <p className="text-xs font-semibold text-[#111827] truncate">
                    {settings.managerName}
                  </p>
                  <p className="text-[11px] text-[#525866] truncate">
                    {settings.managerRole}
                  </p>
                </div>
                <div className="mt-1 space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      onNavigate('settings');
                    }}
                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-xs font-medium text-[#111827] hover:bg-[#F7F7F4]"
                  >
                    <Settings className="h-3.5 w-3.5 text-[#525866]" />
                    Facility Settings
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Primary Action */}
          <button
            type="button"
            onClick={onAddRecordClick}
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#14532D] px-3.5 text-xs font-medium text-white hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D] focus-visible:ring-offset-1"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Log Energy Record</span>
          </button>
        </div>
      </div>
    </header>
  );
}
