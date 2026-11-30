import React from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  BrainCircuit,
  MessageSquareWarning,
  Play,
  RotateCcw,
} from 'lucide-react';
import {
  computeDashboardMetrics,
  computeGovernanceGap,
  detectRecurrencePatterns,
} from '../../domain/engine';
import type { NagarikState, NavRoute } from '../../domain/types';
import { HorizontalBarChart } from '../Charts';
import { formatShortDate } from '../StatusText';

interface CommandCenterViewProps {
  state: NagarikState;
  onStartSignatureDemo: () => void;
  onResetDemoData: () => void;
  onNavigate: (route: NavRoute) => void;
}

export const CommandCenterView: React.FC<CommandCenterViewProps> = ({
  state,
  onStartSignatureDemo,
  onResetDemoData,
  onNavigate,
}) => {
  const metrics = computeDashboardMetrics(state);
  const recurrencePatterns = detectRecurrencePatterns(
    state.incidents,
    state.historicalIncidents
  );
  const voiceGap = computeGovernanceGap(
    state.baselineVoiceStats,
    state.feedbacks,
    state.incidents
  );

  const kpis: {
    label: string;
    value: string | number;
    detail: string;
    route: NavRoute;
    tone?: string;
  }[] = [
    {
      label: 'Total Citizen Reports',
      value: metrics.totalReports,
      detail: 'Signals logged in demo store',
      route: 'signals',
    },
    {
      label: 'Consolidated Incidents',
      value: metrics.consolidatedIncidents,
      detail: 'Approved or standalone incidents',
      route: 'resolution',
    },
    {
      label: 'Potential Duplicates',
      value: metrics.potentialDuplicateReports,
      detail: 'Signals awaiting merge review',
      route: 'fusion',
      tone: metrics.potentialDuplicateReports > 0 ? 'text-cyan-300' : undefined,
    },
    {
      label: 'Critical & High Priority',
      value: metrics.criticalAndHighIncidents,
      detail: 'Elevated public impact queue',
      route: 'risk',
      tone: metrics.criticalAndHighIncidents > 0 ? 'text-amber-300' : undefined,
    },
    {
      label: 'Active Work Orders',
      value: metrics.activeWorkOrders,
      detail: 'Dispatched & in-progress tasks',
      route: 'resolution',
    },
    {
      label: 'Resolved Incidents',
      value: metrics.resolvedIncidents,
      detail: 'Closed by municipal teams',
      route: 'resolution',
      tone: 'text-emerald-300',
    },
    {
      label: 'Recurring Incident Alerts',
      value: metrics.recurringAlertsCount,
      detail: 'Flagged by CIVIC MEMORY',
      route: 'memory',
      tone: metrics.recurringAlertsCount > 0 ? 'text-amber-300' : undefined,
    },
    {
      label: 'Citizen-Confirmed Fixed',
      value: `${metrics.feedbackConfirmedRate}%`,
      detail: `${voiceGap.citizenConfirmed} of ${voiceGap.feedbackReceivedCount} responses`,
      route: 'voice',
      tone: 'text-teal-300',
    },
  ];

  const priorityColors: Record<string, string> = {
    Critical: 'bg-rose-500',
    High: 'bg-amber-500',
    Medium: 'bg-cyan-500',
    Low: 'bg-slate-500',
  };

  return (
    <div className="space-y-6">
      {/* Executive Header */}
      <section className="rounded-xl border border-slate-800/90 bg-gradient-to-br from-[#121D33] via-[#0F172A] to-[#0B1120] p-6">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-medium text-teal-400">
              Civic Intelligence &amp; Resolution Orchestration Platform · Simulated Demo Environment
            </p>
            <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl text-balance">
              Turning Fragmented Civic Signals into Intelligent City Action.
            </h1>
            <p className="text-sm leading-relaxed text-slate-300">
              &ldquo;Don&apos;t just resolve today&apos;s complaints. Learn from yesterday&apos;s
              failures to prevent tomorrow&apos;s.&rdquo;
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onStartSignatureDemo}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-500 whitespace-nowrap"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>Run Signature Demo</span>
            </button>
            <button
              type="button"
              onClick={onResetDemoData}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/70 px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-800 whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reset Demo Data</span>
            </button>
          </div>
        </div>
      </section>

      {/* 8 Derived KPI Cards */}
      <section aria-label="Operational Metrics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {kpis.map((kpi) => (
            <button
              key={kpi.label}
              type="button"
              onClick={() => onNavigate(kpi.route)}
              className="group rounded-xl border border-slate-800/90 bg-[#11192B] p-4 text-left transition-colors hover:border-teal-500/40 hover:bg-[#152036]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-400">{kpi.label}</span>
                <ArrowUpRight
                  className="h-3.5 w-3.5 text-slate-500 transition-colors group-hover:text-teal-400"
                  aria-hidden="true"
                />
              </div>
              <p
                className={`mt-2 font-mono text-2xl font-bold tabular-nums ${kpi.tone ?? 'text-white'}`}
              >
                {kpi.value}
              </p>
              <p className="mt-1 text-xs text-slate-400">{kpi.detail}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Charts Row */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <HorizontalBarChart
          title="Priority Distribution"
          subtitle="Active & resolved incidents by assessed priority"
          data={metrics.priorityDistribution.map((p) => ({
            label: p.label,
            value: p.count,
            colorClass: priorityColors[p.label],
          }))}
        />
        <HorizontalBarChart
          title="Issue Category Volume"
          subtitle="Incoming citizen signals across municipal categories"
          data={metrics.categoryDistribution.map((c) => ({
            label: c.category,
            value: c.count,
            colorClass: 'bg-cyan-500',
          }))}
        />
        <HorizontalBarChart
          title="Incident Lifecycle Status"
          subtitle="Current operational stage across consolidated incidents"
          data={metrics.statusDistribution.map((s) => ({
            label: s.status,
            value: s.count,
            colorClass: s.status === 'Resolved' ? 'bg-emerald-500' : 'bg-teal-500',
          }))}
        />
      </section>

      {/* Intelligence Alerts & Recent Activity */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Recurrence Alerts */}
        <div className="rounded-xl border border-slate-800/90 bg-[#11192B] p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-sm font-semibold text-white">
              <BrainCircuit className="h-4 w-4 text-teal-400" aria-hidden="true" />
              <span>Recurrence Alerts</span>
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('memory')}
              className="text-xs font-medium text-teal-400 hover:text-teal-300"
            >
              Open CIVIC MEMORY
            </button>
          </div>
          {recurrencePatterns.length === 0 ? (
            <p className="py-4 text-xs text-slate-400">
              No active recurring patterns detected in current incidents. Approve the school
              crossing consolidation to trigger historical linkage.
            </p>
          ) : (
            <div className="space-y-3">
              {recurrencePatterns.map((pattern) => (
                <div
                  key={pattern.id}
                  className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3"
                >
                  <p className="text-xs font-semibold text-amber-300">{pattern.label}</p>
                  <p className="mt-1 text-xs text-slate-200">{pattern.locality}</p>
                  <p className="mt-1 text-xs text-slate-400">{pattern.patternSummary}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Governance Gap Alerts */}
        <div className="rounded-xl border border-slate-800/90 bg-[#11192B] p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-sm font-semibold text-white">
              <MessageSquareWarning className="h-4 w-4 text-amber-400" aria-hidden="true" />
              <span>Governance Gap Alerts</span>
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('voice')}
              className="text-xs font-medium text-teal-400 hover:text-teal-300"
            >
              Open CIVIC VOICE
            </button>
          </div>
          <div className="space-y-3">
            {voiceGap.byDepartment
              .filter((d) => d.flagged)
              .map((dept) => (
                <div
                  key={dept.department}
                  className="rounded-lg border border-rose-500/30 bg-rose-500/5 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-100">{dept.department}</span>
                    <span className="font-mono text-xs tabular-nums text-rose-300">
                      {dept.gapPercent}% gap
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-300">
                    {dept.officiallyResolved} officially resolved · {dept.actuallyFixed} confirmed ·{' '}
                    {dept.partiallyFixed} partial · {dept.notFixed} unresolved
                  </p>
                </div>
              ))}
            <p className="text-[11px] text-slate-500">
              Illustrative sample metrics. Missing citizen feedback is excluded from dissatisfaction
              rates.
            </p>
          </div>
        </div>

        {/* Recent Activity Timeline */}
        <div className="rounded-xl border border-slate-800/90 bg-[#11192B] p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-sm font-semibold text-white">
              <AlertTriangle className="h-4 w-4 text-cyan-400" aria-hidden="true" />
              <span>Recent Activity Timeline</span>
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('resolution')}
              className="text-xs font-medium text-teal-400 hover:text-teal-300"
            >
              Resolution Desk
            </button>
          </div>
          <ol className="space-y-3">
            {metrics.recentActivity.slice(0, 5).map((entry) => (
              <li
                key={entry.id}
                className="border-b border-slate-800/70 pb-2.5 last:border-none last:pb-0"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-slate-200">{entry.action}</span>
                  <span className="font-mono text-[11px] tabular-nums text-slate-500">
                    {formatShortDate(entry.timestamp)}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-400">{entry.details}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </div>
  );
};
