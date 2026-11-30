import React, { useState } from 'react';
import { ArrowRight, ShieldAlert, Sparkles } from 'lucide-react';
import type { ConsolidatedIncident, NavRoute, PriorityLevel } from '../../domain/types';
import { requestAiAssist } from '../../utils/aiClient';
import { PriorityLabel, StatusLabel } from '../StatusText';

interface RiskIntelligenceViewProps {
  incidents: ConsolidatedIncident[];
  onOverridePriority: (incidentId: string, newPriority: PriorityLevel, reason: string) => void;
  onSaveAiExplanation: (incidentId: string, explanation: string) => void;
  onNavigate: (route: NavRoute) => void;
}

const PRIORITIES: PriorityLevel[] = ['Critical', 'High', 'Medium', 'Low'];

export const RiskIntelligenceView: React.FC<RiskIntelligenceViewProps> = ({
  incidents,
  onOverridePriority,
  onSaveAiExplanation,
  onNavigate,
}) => {
  const [selectedId, setSelectedId] = useState<string>(incidents[0]?.id ?? '');
  const selected = incidents.find((i) => i.id === selectedId) ?? incidents[0];

  const [overridePriority, setOverridePriority] = useState<PriorityLevel>(
    selected?.risk.priority ?? 'High'
  );
  const [overrideReason, setOverrideReason] = useState('');
  const [overrideError, setOverrideError] = useState<string | null>(null);
  const [overrideSavedMsg, setOverrideSavedMsg] = useState<string | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiSourceLabel, setAiSourceLabel] = useState<string | null>(null);

  const handleSelectIncident = (inc: ConsolidatedIncident) => {
    setSelectedId(inc.id);
    setOverridePriority(inc.risk.priority);
    setOverrideReason('');
    setOverrideError(null);
    setOverrideSavedMsg(null);
  };

  const handleOverrideSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    if (overrideReason.trim().length < 5) {
      setOverrideError('Record a justification reason (at least 5 characters) for the audit log.');
      return;
    }
    onOverridePriority(selected.id, overridePriority, overrideReason);
    setOverrideError(null);
    setOverrideSavedMsg(`Priority updated to ${overridePriority} and logged to audit trail.`);
    setOverrideReason('');
  };

  const handleGenerateBriefing = async () => {
    if (!selected) return;
    setLoadingAi(true);
    const res = await requestAiAssist('explain_risk', {
      incidentId: selected.id,
      title: selected.title,
      locality: selected.locality,
      category: selected.category,
      score: selected.risk.score,
      priority: selected.risk.priority,
      recommendedDepartment: selected.risk.recommendedDepartment,
      suggestedResponseTime: selected.risk.suggestedResponseTime,
      reasons: selected.risk.reasons,
      sourceReportCount: selected.sourceReportIds.length,
    });
    onSaveAiExplanation(selected.id, res.content);
    setAiSourceLabel(
      res.mode === 'gemini'
        ? `AI-Suggested Briefing (${res.model})`
        : 'Local Deterministic Briefing'
    );
    setLoadingAi(false);
  };

  if (!selected) {
    return (
      <div className="rounded-xl border border-slate-800 bg-[#11192B] p-8 text-center">
        <p className="text-sm text-slate-300">No incidents available for risk scoring.</p>
      </div>
    );
  }

  const breakdownBars = [
    { label: 'Category Severity', pts: selected.risk.breakdown.categoryScore, max: 30 },
    { label: 'Reported Urgency', pts: selected.risk.breakdown.urgencyScore, max: 30 },
    { label: 'Signal Corroboration', pts: selected.risk.breakdown.corroborationScore, max: 25 },
    { label: 'Supplied Location Context', pts: selected.risk.breakdown.contextScore, max: 15 },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            Explainable Risk Intelligence
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Deterministic scoring derived strictly from category, reported urgency, corroborating
            signals, and supplied context—never fabricated geographic stats.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('resolution')}
          className="inline-flex items-center gap-1.5 rounded-lg border border-teal-500/40 bg-teal-500/10 px-4 py-2 text-xs font-semibold text-teal-300 hover:bg-teal-500/20"
        >
          <span>Open Resolution Desk</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Incident Selector List */}
        <aside className="space-y-2.5 lg:col-span-4" aria-label="Incident Risk Queue">
          <h2 className="text-xs font-semibold text-slate-400">
            Consolidated Incidents ({incidents.length})
          </h2>
          {incidents.map((inc) => {
            const isSelected = inc.id === selected.id;
            return (
              <button
                key={inc.id}
                type="button"
                onClick={() => handleSelectIncident(inc)}
                className={`block w-full rounded-xl border p-4 text-left transition-colors ${
                  isSelected
                    ? 'border-teal-500/60 bg-[#152238]'
                    : 'border-slate-800/90 bg-[#11192B] hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-semibold text-cyan-300">{inc.id}</span>
                  <PriorityLabel priority={inc.risk.priority} />
                </div>
                <p className="mt-1.5 font-display text-sm font-semibold text-white">
                  {inc.title}
                </p>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                  <span className="truncate">{inc.locality}</span>
                  <span className="font-mono tabular-nums text-slate-200">
                    Score {inc.risk.score}/100
                  </span>
                </div>
              </button>
            );
          })}
        </aside>

        {/* Detailed Risk Breakdown */}
        <section className="space-y-5 lg:col-span-8">
          <div className="rounded-xl border border-slate-800/90 bg-[#11192B] p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                  <span className="font-mono font-semibold text-cyan-300">{selected.id}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selected.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selected.locality}</span>
                  <span aria-hidden="true">·</span>
                  <StatusLabel status={selected.status} />
                </div>
                <h2 className="font-display text-lg font-bold text-white">{selected.title}</h2>
              </div>

              <div className="text-right">
                <p className="text-xs text-slate-400">Deterministic Risk Score</p>
                <p className="font-mono text-3xl font-bold tabular-nums text-teal-300">
                  {selected.risk.score}
                  <span className="text-base text-slate-500">/100</span>
                </p>
                <div className="mt-1 flex justify-end">
                  <PriorityLabel priority={selected.risk.priority} />
                </div>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-lg border border-slate-800 bg-[#0D1424] p-3.5">
                <p className="text-xs text-slate-400">Recommended Department</p>
                <p className="mt-1 text-sm font-semibold text-white">
                  {selected.risk.recommendedDepartment}
                </p>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#0D1424] p-3.5">
                <p className="text-xs text-slate-400">Suggested Response SLA</p>
                <p className="mt-1 font-mono text-sm font-semibold text-cyan-300">
                  {selected.risk.suggestedResponseTime}
                </p>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#0D1424] p-3.5">
                <p className="text-xs text-slate-400">Corroborating Signals</p>
                <p className="mt-1 font-mono text-sm font-semibold text-white tabular-nums">
                  {selected.sourceReportIds.length} ({selected.sourceReportIds.join(', ')})
                </p>
              </div>
            </div>

            {/* Weighted Factors */}
            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-slate-200">
                  Deterministic Scoring Breakdown
                </h3>
                {breakdownBars.map((bar) => (
                  <div key={bar.label} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-300">{bar.label}</span>
                      <span className="font-mono tabular-nums text-slate-200">
                        {bar.pts} / {bar.max}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-teal-500"
                        style={{ width: `${Math.round((bar.pts / bar.max) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold text-slate-200">
                  Verified Reasons Behind Score
                </h3>
                <ul className="space-y-2 text-xs text-slate-300">
                  {selected.risk.reasons.map((reason) => (
                    <li
                      key={reason}
                      className="rounded-lg border border-slate-800/80 bg-[#0D1424] px-3 py-2"
                    >
                      {reason}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* AI / Deterministic Explanation */}
            <div className="mt-6 border-t border-slate-800 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-semibold text-slate-200">
                    Operational Risk Briefing
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {aiSourceLabel ??
                      'Verified deterministic explanation (optional Gemini summary available)'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleGenerateBriefing}
                  disabled={loadingAi}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-60"
                >
                  <Sparkles className="h-3.5 w-3.5 text-teal-400" aria-hidden="true" />
                  <span>{loadingAi ? 'Generating...' : 'Generate AI Risk Briefing'}</span>
                </button>
              </div>
              <div className="mt-3 rounded-lg border border-slate-800 bg-[#0D1424] p-3.5 text-xs leading-relaxed text-slate-200 whitespace-pre-line">
                {selected.risk.aiExplanation ?? selected.risk.explanation}
              </div>
            </div>
          </div>

          {/* Human Priority Adjustment */}
          <div className="rounded-xl border border-slate-800/90 bg-[#11192B] p-5">
            <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-white">
              <ShieldAlert className="h-4 w-4 text-amber-400" aria-hidden="true" />
              <span>Human Priority Adjustment</span>
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Auto-assessed priority: <strong>{selected.risk.autoPriority}</strong>. Administrators
              may adjust priority with a mandatory recorded justification.
            </p>

            {selected.risk.overrideReason && (
              <div className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-amber-200">
                Latest override by {selected.risk.overriddenBy}: &ldquo;
                {selected.risk.overrideReason}&rdquo;
              </div>
            )}

            <form onSubmit={handleOverrideSubmit} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className="sm:col-span-3">
                <label htmlFor="override-priority" className="sr-only">
                  New Priority Level
                </label>
                <select
                  id="override-priority"
                  value={overridePriority}
                  onChange={(e) => setOverridePriority(e.target.value as PriorityLevel)}
                  className="w-full rounded-lg border border-slate-700 bg-[#0A101D] px-3 py-2 text-xs text-white focus:border-teal-500 focus:outline-none"
                >
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-6">
                <label htmlFor="override-reason" className="sr-only">
                  Reason for priority adjustment
                </label>
                <input
                  id="override-reason"
                  type="text"
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  placeholder="Record justification for priority change..."
                  className="w-full rounded-lg border border-slate-700 bg-[#0A101D] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-3">
                <button
                  type="submit"
                  className="w-full rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-500"
                >
                  Record Priority
                </button>
              </div>
            </form>
            {overrideError && <p className="mt-2 text-xs text-rose-400">{overrideError}</p>}
            {overrideSavedMsg && (
              <p className="mt-2 text-xs text-emerald-400">{overrideSavedMsg}</p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
