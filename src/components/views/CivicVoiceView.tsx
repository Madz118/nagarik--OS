import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Flag,
  MessageSquarePlus,
  Sparkles,
} from 'lucide-react';
import { computeGovernanceGap } from '../../domain/engine';
import type {
  CivicVoiceBaselineDept,
  CivicVoiceFeedback,
  ConsolidatedIncident,
  FeedbackOutcome,
} from '../../domain/types';
import { requestAiAssist } from '../../utils/aiClient';
import { StackedOutcomeBar } from '../Charts';
import { formatShortDate } from '../StatusText';

interface CivicVoiceViewProps {
  incidents: ConsolidatedIncident[];
  feedbacks: CivicVoiceFeedback[];
  baselineStats: CivicVoiceBaselineDept[];
  lastGovernanceReport?: string;
  onSubmitFeedback: (input: {
    incidentId: string;
    outcome: FeedbackOutcome;
    timelinessRating: number;
    satisfactionRating: number;
    comment: string;
  }) => CivicVoiceFeedback | null;
  onFlagFollowUp: (incidentId: string, reason: string) => void;
  onSaveGovernanceReport: (text: string) => void;
}

const OUTCOMES: FeedbackOutcome[] = ['Actually fixed', 'Partially fixed', 'Not fixed'];

export const CivicVoiceView: React.FC<CivicVoiceViewProps> = ({
  incidents,
  feedbacks,
  baselineStats,
  lastGovernanceReport,
  onSubmitFeedback,
  onFlagFollowUp,
  onSaveGovernanceReport,
}) => {
  const resolvedIncidents = incidents.filter(
    (i) => i.status === 'Resolved' || i.status === 'Reopened'
  );
  const gap = computeGovernanceGap(baselineStats, feedbacks, incidents);
  const roadsSpotlight = gap.byDepartment.find(
    (d) => d.department === 'Roads & Surface Engineering Dept.'
  );

  const [selectedIncidentId, setSelectedIncidentId] = useState<string>(
    resolvedIncidents[0]?.id ?? incidents[0]?.id ?? ''
  );
  const [outcome, setOutcome] = useState<FeedbackOutcome>('Partially fixed');
  const [timelinessRating, setTimelinessRating] = useState<number>(3);
  const [satisfactionRating, setSatisfactionRating] = useState<number>(2);
  const [comment, setComment] = useState('');
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackSaved, setFeedbackSaved] = useState<CivicVoiceFeedback | null>(null);
  const [loadingReport, setLoadingReport] = useState(false);

  const handleFeedbackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIncidentId) {
      setFeedbackError('Select a resolved incident to evaluate.');
      return;
    }
    const created = onSubmitFeedback({
      incidentId: selectedIncidentId,
      outcome,
      timelinessRating,
      satisfactionRating,
      comment,
    });
    if (created) {
      setFeedbackSaved(created);
      setComment('');
      setFeedbackError(null);
    }
  };

  const handleGenerateReport = async () => {
    setLoadingReport(true);
    const res = await requestAiAssist('governance_gap_report', {
      officiallyResolved: gap.officiallyResolved,
      feedbackReceivedCount: gap.feedbackReceivedCount,
      missingFeedbackCount: gap.missingFeedbackCount,
      citizenConfirmed: gap.citizenConfirmed,
      partiallyResolved: gap.partiallyResolved,
      citizenUnresolved: gap.citizenUnresolved,
      flaggedDepartments: gap.byDepartment.filter((d) => d.flagged),
    });
    onSaveGovernanceReport(res.content);
    setLoadingReport(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            CIVIC VOICE — Citizen Verification &amp; Governance Gap
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Measures the gap between administrative closure and real citizen experience. Illustrative
            sample figures; missing feedback is never treated as dissatisfaction, and feedback alone
            never implies misconduct.
          </p>
        </div>
      </div>

      {/* Illustrative Governance Gap Spotlight (90 -> 43 / 35 / 12) */}
      {roadsSpotlight && (
        <section
          aria-label="Illustrative Department Closure Gap Spotlight"
          className="rounded-xl border border-amber-500/40 bg-[#11192B] p-5 space-y-4"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Closure-to-Experience Gap Spotlight (Illustrative Sample Data)</span>
              </p>
              <h2 className="mt-1 font-display text-lg font-bold text-white">
                {roadsSpotlight.department}
              </h2>
              <p className="mt-1 text-sm text-slate-300">
                Marked <strong className="font-mono text-white">{roadsSpotlight.officiallyResolved}</strong>{' '}
                incidents as officially resolved. Citizen verification responses show{' '}
                <strong className="font-mono text-emerald-300">{roadsSpotlight.actuallyFixed}</strong>{' '}
                confirmed fixed,{' '}
                <strong className="font-mono text-amber-300">{roadsSpotlight.partiallyFixed}</strong>{' '}
                partially resolved, and{' '}
                <strong className="font-mono text-rose-300">{roadsSpotlight.notFixed}</strong>{' '}
                unresolved ({roadsSpotlight.gapPercent}% partial/unresolved among responses).
              </p>
            </div>
            <button
              type="button"
              onClick={handleGenerateReport}
              disabled={loadingReport}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-500 disabled:opacity-60 whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {loadingReport ? 'Generating...' : 'Generate Governance Gap Report'}
              </span>
            </button>
          </div>

          <StackedOutcomeBar
            confirmed={roadsSpotlight.actuallyFixed}
            partial={roadsSpotlight.partiallyFixed}
            unresolved={roadsSpotlight.notFixed}
            label="Citizen Feedback Outcome Distribution"
          />

          {lastGovernanceReport && (
            <div className="rounded-lg border border-slate-800 bg-[#0D1424] p-4 text-xs leading-relaxed text-slate-200 whitespace-pre-line">
              {lastGovernanceReport}
            </div>
          )}
        </section>
      )}

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-800/90 bg-[#11192B] p-4">
          <p className="text-xs text-slate-400">Officially Resolved Incidents</p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-white">
            {gap.officiallyResolved}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            {gap.missingFeedbackCount} awaiting feedback (not counted as dissatisfied)
          </p>
        </div>
        <div className="rounded-xl border border-slate-800/90 bg-[#11192B] p-4">
          <p className="text-xs text-slate-400">Citizen-Confirmed Fixed</p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-emerald-300">
            {gap.citizenConfirmed}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">Verified closed on ground</p>
        </div>
        <div className="rounded-xl border border-slate-800/90 bg-[#11192B] p-4">
          <p className="text-xs text-slate-400">Partially Resolved Cases</p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-amber-300">
            {gap.partiallyResolved}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">Follow-up inspection recommended</p>
        </div>
        <div className="rounded-xl border border-slate-800/90 bg-[#11192B] p-4">
          <p className="text-xs text-slate-400">Citizen-Reported Unresolved</p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-rose-300">
            {gap.citizenUnresolved}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">Eligible for reopening</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Submit Citizen Verification Form */}
        <section
          aria-label="Submit Post-Resolution Citizen Feedback"
          className="rounded-xl border border-slate-800/90 bg-[#11192B] p-5 xl:col-span-5"
        >
          <h2 className="flex items-center gap-2 font-display text-base font-semibold text-white">
            <MessageSquarePlus className="h-4 w-4 text-teal-400" aria-hidden="true" />
            <span>Submit Citizen Post-Resolution Feedback</span>
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Simulate citizen verification after a department marks a work order resolved.
          </p>

          {feedbackSaved && (
            <div
              role="status"
              className="mt-4 flex items-start gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-200"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
              <span>
                Feedback <span className="font-mono">{feedbackSaved.id}</span> recorded (
                {feedbackSaved.outcome}). Governance gap indicators updated.
              </span>
            </div>
          )}

          <form onSubmit={handleFeedbackSubmit} className="mt-4 space-y-4">
            <div>
              <label htmlFor="cv-incident" className="block text-xs font-medium text-slate-300">
                Resolved / Tracked Incident
              </label>
              <select
                id="cv-incident"
                value={selectedIncidentId}
                onChange={(e) => setSelectedIncidentId(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0A101D] px-3 py-2 text-xs text-white focus:border-teal-500 focus:outline-none"
              >
                {incidents.map((inc) => (
                  <option key={inc.id} value={inc.id}>
                    {inc.id} — {inc.title} ({inc.status})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-300">
                Actual Field Outcome
              </span>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {OUTCOMES.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setOutcome(item)}
                    className={`rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors ${
                      outcome === item
                        ? 'border-teal-400 bg-teal-500/20 text-teal-200'
                        : 'border-slate-700 bg-[#0A101D] text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="cv-timeliness" className="block text-xs font-medium text-slate-300">
                  Timeliness (1–5)
                </label>
                <select
                  id="cv-timeliness"
                  value={timelinessRating}
                  onChange={(e) => setTimelinessRating(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0A101D] px-3 py-2 text-xs text-white focus:border-teal-500 focus:outline-none"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} / 5
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="cv-satisfaction"
                  className="block text-xs font-medium text-slate-300"
                >
                  Satisfaction (1–5)
                </label>
                <select
                  id="cv-satisfaction"
                  value={satisfactionRating}
                  onChange={(e) => setSatisfactionRating(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0A101D] px-3 py-2 text-xs text-white focus:border-teal-500 focus:outline-none"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} / 5
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="cv-comment" className="block text-xs font-medium text-slate-300">
                Optional Citizen Observation
              </label>
              <textarea
                id="cv-comment"
                rows={2}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="e.g. Patch leveled, but standing water still collects along curb..."
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0A101D] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-teal-500 focus:outline-none"
              />
            </div>

            {feedbackError && <p className="text-xs text-rose-400">{feedbackError}</p>}

            <button
              type="submit"
              className="w-full rounded-lg bg-teal-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-teal-500"
            >
              Submit Citizen Verification
            </button>
          </form>
        </section>

        {/* Department & Neighbourhood Breakdown + Live Feedback Log */}
        <section className="space-y-5 xl:col-span-7">
          <div className="rounded-xl border border-slate-800/90 bg-[#11192B] p-5">
            <h2 className="font-display text-base font-semibold text-white">
              Department &amp; Neighbourhood Feedback Patterns
            </h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2 pr-3 font-medium">Department</th>
                    <th className="py-2 pr-3 text-right font-medium">Resolved</th>
                    <th className="py-2 pr-3 text-right font-medium">Confirmed</th>
                    <th className="py-2 pr-3 text-right font-medium">Partial</th>
                    <th className="py-2 pr-3 text-right font-medium">Not Fixed</th>
                    <th className="py-2 text-right font-medium">Gap Indicator</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {gap.byDepartment.map((row) => (
                    <tr key={row.department} className="hover:bg-slate-800/30">
                      <td className="py-2.5 pr-3 font-medium text-slate-200">{row.department}</td>
                      <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-slate-300">
                        {row.officiallyResolved}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-emerald-300">
                        {row.actuallyFixed}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-amber-300">
                        {row.partiallyFixed}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-rose-300">
                        {row.notFixed}
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums">
                        {row.flagged ? (
                          <span className="font-semibold text-rose-400">
                            {row.gapPercent}% (Flagged)
                          </span>
                        ) : (
                          <span className="text-slate-400">{row.gapPercent}%</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-5 border-t border-slate-800 pt-4">
              <h3 className="text-xs font-semibold text-slate-200">
                Neighbourhood Patterns (Illustrative)
              </h3>
              <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {gap.byNeighbourhood.map((hood) => (
                  <div
                    key={hood.locality}
                    className="rounded-lg border border-slate-800 bg-[#0D1424] p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-100">{hood.locality}</span>
                      {hood.flagged && (
                        <span className="text-[11px] font-semibold text-amber-300">
                          Repeated Gap
                        </span>
                      )}
                    </div>
                    <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-400">
                      Fixed: {hood.actuallyFixed} · Partial: {hood.partiallyFixed} · Unresolved:{' '}
                      {hood.notFixed}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Live Feedback Entries with Reopen / Follow-Up Action */}
          <div className="rounded-xl border border-slate-800/90 bg-[#11192B] p-5">
            <h2 className="font-display text-sm font-semibold text-white">
              Recent Live Citizen Feedback ({feedbacks.length})
            </h2>
            {feedbacks.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">
                No session citizen verifications submitted yet. Use the form to test live feedback
                updates.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {feedbacks.map((fb) => (
                  <div
                    key={fb.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800 bg-[#0D1424] p-3 text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold text-cyan-300">{fb.id}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-slate-300">{fb.incidentId}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`font-semibold ${
                            fb.outcome === 'Actually fixed'
                              ? 'text-emerald-400'
                              : fb.outcome === 'Partially fixed'
                                ? 'text-amber-400'
                                : 'text-rose-400'
                          }`}
                        >
                          {fb.outcome}
                        </span>
                      </div>
                      <p className="text-slate-300">{fb.comment || fb.incidentTitle}</p>
                      <p className="font-mono text-[11px] text-slate-500">
                        Timeliness {fb.timelinessRating}/5 · Satisfaction {fb.satisfactionRating}/5 ·{' '}
                        {formatShortDate(fb.submittedAt)}
                      </p>
                    </div>
                    {fb.outcome !== 'Actually fixed' && (
                      <button
                        type="button"
                        onClick={() =>
                          onFlagFollowUp(
                            fb.incidentId,
                            `Reopened via CIVIC VOICE feedback ${fb.id} (${fb.outcome}).`
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-md border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
                      >
                        <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Flag &amp; Reopen</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
