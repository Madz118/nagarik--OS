import React, { useState } from 'react';
import {
  CheckCircle2,
  GitMerge,
  Image as ImageIcon,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type { CitizenReport, FusionAuditRecord, FusionGroup, NavRoute } from '../../domain/types';
import { requestAiAssist } from '../../utils/aiClient';
import { PriorityLabel, formatShortDate } from '../StatusText';

interface IncidentFusionViewProps {
  reports: CitizenReport[];
  fusionGroups: FusionGroup[];
  fusionAudit: FusionAuditRecord[];
  onApproveGroup: (groupId: string) => string | null;
  onRejectGroup: (groupId: string, reason: string) => void;
  onSaveAiExplanation: (groupId: string, explanation: string) => void;
  onNavigate: (route: NavRoute) => void;
}

export const IncidentFusionView: React.FC<IncidentFusionViewProps> = ({
  reports,
  fusionGroups,
  fusionAudit,
  onApproveGroup,
  onRejectGroup,
  onSaveAiExplanation,
  onNavigate,
}) => {
  const [rejectReasons, setRejectReasons] = useState<Record<string, string>>({});
  const [loadingAiId, setLoadingAiId] = useState<string | null>(null);
  const [lastApprovedMessage, setLastApprovedMessage] = useState<string | null>(null);

  const pendingGroups = fusionGroups.filter((g) => g.status === 'Pending Review');
  const reviewedGroups = fusionGroups.filter((g) => g.status !== 'Pending Review');

  const handleExplain = async (group: FusionGroup) => {
    setLoadingAiId(group.id);
    const linked = reports.filter((r) => group.reportIds.includes(r.id));
    const res = await requestAiAssist('explain_fusion', {
      groupId: group.id,
      suggestedTitle: group.suggestedTitle,
      locality: group.locality,
      confidence: group.confidence,
      reportCount: linked.length,
      matchingEvidence: group.matchingEvidence,
      descriptions: linked.map((r) => `${r.id}: ${r.description}`),
    });
    onSaveAiExplanation(group.id, res.content);
    setLoadingAiId(null);
  };

  const handleApprove = (group: FusionGroup) => {
    const incId = onApproveGroup(group.id);
    if (incId) {
      setLastApprovedMessage(
        `Consolidation approved: ${group.reportIds.join(', ')} linked under Incident ${incId} with all original IDs preserved.`
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Incident Fusion Engine</h1>
          <p className="mt-1 text-sm text-slate-400">
            Compares incoming reports across description, category, locality, timestamps, and visual
            evidence. Original Report IDs are never deleted and require human approval before
            consolidation.
          </p>
        </div>
      </div>

      {lastApprovedMessage && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4"
        >
          <div className="flex items-center gap-2.5 text-sm text-emerald-200">
            <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" aria-hidden="true" />
            <span>{lastApprovedMessage}</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('risk')}
              className="rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-500"
            >
              Review Risk Intelligence
            </button>
            <button
              type="button"
              onClick={() => onNavigate('resolution')}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
            >
              Open Resolution Desk
            </button>
          </div>
        </div>
      )}

      {/* Pending Duplicate Groups */}
      <section aria-label="Potential Duplicate Groups" className="space-y-4">
        <h2 className="font-display text-base font-semibold text-white">
          Potential Duplicate Groups Pending Human Approval ({pendingGroups.length})
        </h2>

        {pendingGroups.length === 0 ? (
          <div className="rounded-xl border border-slate-800/90 bg-[#11192B] p-8 text-center">
            <p className="text-sm text-slate-300">
              No unreviewed duplicate clusters currently pending.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Submit overlapping signals in Citizen Signals or review audited decisions below.
            </p>
          </div>
        ) : (
          pendingGroups.map((group) => {
            const linkedReports = reports.filter((r) => group.reportIds.includes(r.id));
            return (
              <article
                key={group.id}
                className="rounded-xl border border-cyan-500/30 bg-[#11192B] p-5 space-y-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <span className="font-mono font-semibold text-cyan-300">{group.id}</span>
                      <span aria-hidden="true">·</span>
                      <span>{group.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{group.locality}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums text-teal-300">
                        {group.confidence}% Similarity Confidence
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-semibold text-white">
                      Suggested Incident: {group.suggestedTitle}
                    </h3>
                    <p className="text-sm text-slate-300">{group.suggestedDescription}</p>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-emerald-300 shrink-0">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    <span>All {linkedReports.length} Original IDs Preserved</span>
                  </div>
                </div>

                {/* Matching Evidence */}
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                  <div className="rounded-lg border border-slate-800 bg-[#0D1424] p-4">
                    <h4 className="text-xs font-semibold text-slate-200">
                      Deterministic Matching Evidence
                    </h4>
                    <ul className="mt-2.5 space-y-1.5 text-xs text-slate-300">
                      {group.matchingEvidence.map((ev) => (
                        <li key={ev} className="flex items-start gap-2">
                          <span className="text-teal-400" aria-hidden="true">
                            •
                          </span>
                          <span>{ev}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-4">
                      <button
                        type="button"
                        onClick={() => handleExplain(group)}
                        disabled={loadingAiId === group.id}
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-60"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-teal-400" aria-hidden="true" />
                        <span>
                          {loadingAiId === group.id
                            ? 'Explaining...'
                            : 'Generate Similarity Summary'}
                        </span>
                      </button>
                    </div>
                    {group.aiExplanation && (
                      <div className="mt-3 rounded-lg border border-slate-800 bg-[#11192B] p-3 text-xs text-slate-300 whitespace-pre-line">
                        {group.aiExplanation}
                      </div>
                    )}
                  </div>

                  {/* Original Reports Comparison Table */}
                  <div className="rounded-lg border border-slate-800 bg-[#0D1424] p-4 lg:col-span-2">
                    <h4 className="text-xs font-semibold text-slate-200">
                      Original Citizen Reports in Candidate Cluster ({linkedReports.length})
                    </h4>
                    <div className="mt-3 overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-800 text-slate-400">
                            <th className="py-2 pr-3 font-medium">Report ID</th>
                            <th className="py-2 pr-3 font-medium">Citizen Description</th>
                            <th className="py-2 pr-3 font-medium">Urgency</th>
                            <th className="py-2 pr-3 font-medium">Timestamp</th>
                            <th className="py-2 font-medium">Evidence</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/70">
                          {linkedReports.map((r) => (
                            <tr key={r.id} className="hover:bg-slate-800/30">
                              <td className="py-2.5 pr-3 font-mono font-semibold text-cyan-300 whitespace-nowrap">
                                {r.id}
                              </td>
                              <td className="py-2.5 pr-3 text-slate-200">
                                &ldquo;{r.description}&rdquo;
                              </td>
                              <td className="py-2.5 pr-3 whitespace-nowrap">
                                <PriorityLabel priority={r.urgency} />
                              </td>
                              <td className="py-2.5 pr-3 font-mono tabular-nums text-slate-400 whitespace-nowrap">
                                {formatShortDate(r.createdAt)}
                              </td>
                              <td className="py-2.5 text-slate-400">
                                {r.imageCaption ? (
                                  <span className="inline-flex items-center gap-1 text-teal-300">
                                    <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Attached</span>
                                  </span>
                                ) : (
                                  <span>Text only</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* Human Approval Controls */}
                <div className="flex flex-col justify-between gap-4 border-t border-slate-800 pt-4 sm:flex-row sm:items-center">
                  <div className="flex flex-1 items-center gap-2">
                    <label htmlFor={`reject-${group.id}`} className="sr-only">
                      Rejection reason for {group.id}
                    </label>
                    <input
                      id={`reject-${group.id}`}
                      type="text"
                      value={rejectReasons[group.id] ?? ''}
                      onChange={(e) =>
                        setRejectReasons((prev) => ({ ...prev, [group.id]: e.target.value }))
                      }
                      placeholder="Optional note if rejecting merge suggestion..."
                      className="w-full max-w-md rounded-lg border border-slate-700 bg-[#0A101D] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-teal-500 focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onRejectGroup(group.id, rejectReasons[group.id] ?? '')
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-300 transition-colors hover:bg-rose-500/20"
                    >
                      <XCircle className="h-4 w-4" aria-hidden="true" />
                      <span>Reject Merge</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApprove(group)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-500"
                    >
                      <GitMerge className="h-4 w-4" aria-hidden="true" />
                      <span>Approve Consolidation &amp; Generate Work Order</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </section>

      {/* Audit History */}
      <section
        aria-label="Fusion Audit History"
        className="rounded-xl border border-slate-800/90 bg-[#11192B] p-5"
      >
        <h2 className="font-display text-base font-semibold text-white">
          Consolidation Audit History ({fusionAudit.length + reviewedGroups.length > 0 ? fusionAudit.length : 0})
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          Every human approval or rejection preserves original report IDs for full municipal
          traceability.
        </p>

        {fusionAudit.length === 0 ? (
          <p className="py-6 text-xs text-slate-500">
            No fusion decisions recorded yet in this session. Approve or reject a candidate group
            above to create an audit record.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 pr-3 font-medium">Audit ID</th>
                  <th className="py-2 pr-3 font-medium">Decision</th>
                  <th className="py-2 pr-3 font-medium">Preserved Report IDs</th>
                  <th className="py-2 pr-3 font-medium">Incident ID</th>
                  <th className="py-2 pr-3 font-medium">Reviewed By</th>
                  <th className="py-2 font-medium">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {fusionAudit.map((rec) => (
                  <tr key={rec.id}>
                    <td className="py-2.5 pr-3 font-mono text-slate-300">{rec.id}</td>
                    <td
                      className={`py-2.5 pr-3 font-semibold ${
                        rec.decision === 'Approved' ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {rec.decision}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-cyan-300">
                      {rec.preservedReportIds.join(', ')}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-teal-300">
                      {rec.resultingIncidentId ?? '—'}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-300">{rec.decidedBy}</td>
                    <td className="py-2.5 font-mono tabular-nums text-slate-400">
                      {formatShortDate(rec.decidedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
