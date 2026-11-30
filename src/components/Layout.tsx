import React, { useState } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  BrainCircuit,
  ChevronDown,
  ClipboardCheck,
  GitMerge,
  Inbox,
  LayoutDashboard,
  Menu,
  MessageSquareWarning,
  RotateCcw,
  ShieldAlert,
  UserCheck,
  X,
} from 'lucide-react';
import type { AppNotification, NavRoute, UserRole } from '../domain/types';
import { formatShortDate } from './StatusText';

interface LayoutProps {
  activeRoute: NavRoute;
  onNavigate: (route: NavRoute) => void;
  activeRole: UserRole;
  onChangeRole: (role: UserRole) => void;
  notifications: AppNotification[];
  onMarkNotificationRead: (id: string) => void;
  onMarkAllRead: () => void;
  onResetDemoData: () => void;
  geminiConfigured: boolean;
  pendingFusionCount: number;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: NavRoute; label: string; Icon: React.ElementType; countKey?: string }[] = [
  { id: 'command', label: 'Command Center', Icon: LayoutDashboard },
  { id: 'signals', label: 'Citizen Signals', Icon: Inbox },
  { id: 'fusion', label: 'Incident Fusion', Icon: GitMerge, countKey: 'fusion' },
  { id: 'risk', label: 'Risk Intelligence', Icon: ShieldAlert },
  { id: 'resolution', label: 'Resolution Desk', Icon: ClipboardCheck },
  { id: 'memory', label: 'CIVIC MEMORY', Icon: BrainCircuit },
  { id: 'voice', label: 'CIVIC VOICE', Icon: MessageSquareWarning },
  { id: 'analytics', label: 'Impact Analytics', Icon: BarChart3 },
];

const ROLES: UserRole[] = [
  'Municipal Administrator',
  'Civic Operations Manager',
  'Field Resolution Officer',
  'Citizen View',
];

export const Layout: React.FC<LayoutProps> = ({
  activeRoute,
  onNavigate,
  activeRole,
  onChangeRole,
  notifications,
  onMarkNotificationRead,
  onMarkAllRead,
  onResetDemoData,
  geminiConfigured,
  pendingFusionCount,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const activeNav = NAV_ITEMS.find((n) => n.id === activeRoute) ?? NAV_ITEMS[0];

  const handleSelectNav = (route: NavRoute) => {
    onNavigate(route);
    setMobileMenuOpen(false);
  };

  return (
    <div className="flex min-h-screen bg-[#090E1A] text-slate-100">
      {/* Desktop Sidebar */}
      <aside
        aria-label="Primary Navigation"
        className="hidden w-64 shrink-0 flex-col border-r border-slate-800/80 bg-[#0D1424] lg:flex"
      >
        <div className="border-b border-slate-800/80 px-5 py-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-500/15 text-teal-400 border border-teal-500/30">
              <Activity className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <p className="font-display text-base font-bold tracking-tight text-white">
                NAGARIK OS
              </p>
              <p className="text-[11px] text-slate-400">Civic Intelligence Platform</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {NAV_ITEMS.map(({ id, label, Icon, countKey }) => {
            const isActive = activeRoute === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelectNav(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${
                  isActive
                    ? 'bg-teal-500/15 font-semibold text-teal-300'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${isActive ? 'text-teal-400' : 'text-slate-400'}`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{label}</span>
                </span>
                {countKey === 'fusion' && pendingFusionCount > 0 && (
                  <span className="font-mono text-xs tabular-nums text-cyan-300">
                    {pendingFusionCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-800/80 p-4 text-xs text-slate-400 space-y-2">
          <div className="flex items-center justify-between">
            <span>Reasoning Mode</span>
            <span className="font-mono text-[11px] text-slate-300">
              {geminiConfigured ? 'Gemini + Local' : 'Local Demo'}
            </span>
          </div>
          <p className="text-[11px] leading-relaxed text-slate-500">
            Hack2Skill BUILD 2036 prototype using fictional municipal demo records.
          </p>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-72 flex-col border-r border-slate-800 bg-[#0D1424]">
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
              <span className="font-display text-base font-bold text-white">NAGARIK OS</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-3">
              {NAV_ITEMS.map(({ id, label, Icon }) => {
                const isActive = activeRoute === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleSelectNav(id)}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm ${
                      isActive
                        ? 'bg-teal-500/15 font-semibold text-teal-300'
                        : 'text-slate-300 hover:bg-slate-800/60'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-slate-800/80 bg-[#0B1120]/95 px-4 py-3 backdrop-blur sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg border border-slate-800 p-2 text-slate-300 hover:bg-slate-800 lg:hidden"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="truncate font-display font-semibold text-slate-100">
                {activeNav.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline-block font-mono text-[11px] font-medium tracking-wide text-amber-300 whitespace-nowrap">
              SIMULATED DEMO DATA
            </span>

            {/* Notifications Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                aria-label={`Notifications (${unreadCount} unread)`}
                aria-expanded={notifOpen}
                className="relative flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#11192B] px-2.5 py-2 text-xs text-slate-200 transition-colors hover:border-slate-700 hover:bg-slate-800"
              >
                <Bell className="h-4 w-4 text-slate-300" aria-hidden="true" />
                {unreadCount > 0 && (
                  <span className="font-mono tabular-nums text-cyan-300">{unreadCount}</span>
                )}
              </button>

              {(notifOpen || profileOpen) && (
                <div
                  className="fixed inset-0 z-30"
                  aria-hidden="true"
                  onClick={() => {
                    setNotifOpen(false);
                    setProfileOpen(false);
                  }}
                />
              )}

              {notifOpen && (
                <div
                  role="dialog"
                  aria-label="Notifications panel"
                  className="absolute right-0 z-40 mt-2 w-80 rounded-xl border border-slate-700/90 bg-[#11192B] p-3 shadow-xl"
                >
                  <div className="mb-2 flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-xs font-semibold text-slate-200">System Alerts</span>
                    <button
                      type="button"
                      onClick={() => {
                        onMarkAllRead();
                        setNotifOpen(false);
                      }}
                      className="text-[11px] text-teal-400 hover:text-teal-300"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-72 space-y-2 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="py-4 text-center text-xs text-slate-500">No alerts logged.</p>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            onMarkNotificationRead(n.id);
                            onNavigate(n.route);
                            setNotifOpen(false);
                          }}
                          className={`block w-full rounded-lg border p-2.5 text-left transition-colors ${
                            n.read
                              ? 'border-slate-800/70 bg-slate-900/40 text-slate-400'
                              : 'border-teal-500/30 bg-teal-500/5 text-slate-200 hover:bg-teal-500/10'
                          }`}
                        >
                          <p className="text-xs font-semibold">{n.title}</p>
                          <p className="mt-0.5 text-[11px] text-slate-400">{n.detail}</p>
                          <p className="mt-1 font-mono text-[10px] text-slate-500">
                            {formatShortDate(n.timestamp)}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile / Role Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                aria-expanded={profileOpen}
                className="flex items-center gap-2 rounded-lg border border-slate-800 bg-[#11192B] px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-slate-700 hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <UserCheck className="h-3.5 w-3.5 text-teal-400" aria-hidden="true" />
                <span className="hidden md:inline max-w-[160px] truncate">{activeRole}</span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              </button>

              {profileOpen && (
                <div
                  role="dialog"
                  aria-label="Profile and role selector"
                  className="absolute right-0 z-40 mt-2 w-64 rounded-xl border border-slate-700/90 bg-[#11192B] p-2 shadow-xl"
                >
                  <p className="px-2 py-1.5 text-[11px] font-medium text-slate-400">
                    Active Workspace Perspective
                  </p>
                  <div className="space-y-1">
                    {ROLES.map((role) => (
                      <button
                        key={role}
                        type="button"
                        onClick={() => {
                          onChangeRole(role);
                          setProfileOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                          activeRole === role
                            ? 'bg-teal-500/15 font-semibold text-teal-300'
                            : 'text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        <span>{role}</span>
                        {activeRole === role && <span className="text-[10px]">Active</span>}
                      </button>
                    ))}
                  </div>
                  <div className="mt-2 border-t border-slate-800 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        onResetDemoData();
                        setProfileOpen(false);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-amber-300 hover:bg-slate-800"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Reset Demo Data</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
};
