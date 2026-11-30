import React, { useState } from 'react';
import {
  AlertTriangle,
  BrainCircuit,
  CalendarClock,
  GitBranch,
  Search,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { detectRecurrencePatterns } from '../../domain/engine';
import type { ConsolidatedIncident, HistoricalIncident } from '../../domain/types';
import { requestAiAssist } from '../../utils/aiClient';
import { formatShortDate } from '../StatusText';

interface CivicMemoryViewProps {
  incidents: ConsolidatedIncident[];
  historicalIncidents: HistoricalIncident[];
}

export const CivicMemoryView: React.FC<CivicMemoryViewProps> = ({
  incidents,
  historicalIncidents,
}) => {
  const patterns = detectRecurrencePatterns(incidents, historicalIncidents);
  const [historyQuery, setHistoryQuery] = useState('');
  const [aiDigests, setAiDigests] = useState<Record<string, string>>({});
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const handleGenerateDigest = async (patternId: string) => {
    const pattern = patterns.find((p) => p.id === patternId);
    if (!pattern) return;
    setLoadingId(patternId);
    const res = await requestAiAssist('summarize_recurrence', {
      locality: pattern.locality,
      primaryCategory: pattern.primaryCategory,
      linkedCount: pattern.linkedHistoricalIds.length + pattern.linkedIncidentIds.length,
      crossCategory: pattern.connectedCategories.join(', '),
      timeline: pattern.timeline.map((t) => `${t.date} (${t.recordId}): ${t.title}`),
    });
    setAiDigests((prev) => ({ ...prev, [patternId]: res.content }));
    setLoadingId(null);
  };

  const filteredHistory = historicalIncidents.filter((h) => {
    const q = historyQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      h.id.toLowerCase().includes(q) ||
      h.title.toLowerCase().includes(q) ||
      h.locality.toLowerCase().includes(q) ||
      h.category.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">
          CIVIC MEMORY — Recurrence-to-Prevention Intelligence
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Links current complaints against previously resolved records to flag repeating corridors
          and cross-category infrastructure patterns. Patterns recommend investigation rather than
          claiming proven root causes.
        </p>
      </div>

      {/* Detected Recurrence Patterns */}
      <section aria-label="Detected Recurrence Patterns" className="space-y-4">
        <h2 className="flex items-center gap-2 font-display text-base font-semibold text-white">
          <BrainCircuit className="h-4 w-4 text-teal-400" aria-hidden="true" />
          <span>Active Recurrence Insights ({patterns.length})</span>
        </h2>

        {patterns.length === 0 ? (
          <div className="rounded-xl border border-slate-800/90 bg-[#11192B] p-8 text-center">
            <p className="text-sm text-slate-300">
              No active recurrence patterns triggered yet.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Approve the Vidyanagar School Crossing pothole consolidation in Incident Fusion to
              connect it with historical repair record HIST-901 and Ward 14 drainage complaints.
            </p>
          </div>
        ) : (
          patterns.map((pattern) => (
            <article
              key={pattern.id}
              className="rounded-xl border border-amber-500/40 bg-[#11192B] p-6 space-y-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
                <div className="space-y-1">
                  <p className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                    <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{pattern.label}</span>
                  </p>
                  <h3 className="font-display text-lg font-bold text-white">
                    {pattern.locality} · {pattern.primaryCategory}
                  </h3>
                  <p className="text-sm text-slate-300">{pattern.patternSummary}</p>
                </div>

                <div className="text-xs text-slate-400 space-y-1">
                  <div>
                    Historical Records:{' '}
                    <span className="font-mono text-cyan-300">
                      {pattern.linkedHistoricalIds.join(', ')}
                    </span>
                  </div>
                  <div>
                    Active Incidents:{' '}
                    <span className="font-mono text-teal-300">
                      {pattern.linkedIncidentIds.join(', ')}
                    </span>
                  </div>
                  {pattern.connectedCategories.length > 0 && (
                    <div>
                      Connected Signals:{' '}
                      <span className="text-amber-200">
                        {pattern.connectedCategories.join(', ')}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Repeat-Incident Timeline */}
              <div>
                <h4 className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                  <CalendarClock className="h-4 w-4 text-cyan-400" aria-hidden="true" />
                  <span>Repeat-Incident &amp; Cross-Category Timeline</span>
                </h4>
                <ol className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
                  {pattern.timeline.map((node) => (
                    <li
                      key={`${node.recordId}-${node.date}`}
                      className="rounded-lg border border-slate-800 bg-[#0D1424] p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-mono font-semibold text-cyan-300">
                          {node.recordId}
                        </span>
                        <span className="text-slate-400">{node.recordType}</span>
                      </div>
                      <p className="mt-1.5 text-xs font-semibold text-white">{node.title}</p>
                      <p className="mt-1 text-[11px] text-slate-400">
                        {node.category} · {node.status}
                      </p>
                      <p className="mt-1.5 font-mono text-[10px] tabular-nums text-slate-500">
                        {formatShortDate(node.date)}
                      </p>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Investigation & Prevention Recommendations */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-lg border border-slate-800 bg-[#0D1424] p-4">
                  <h4 className="flex items-center gap-1.5 text-xs font-semibold text-slate-100">
                    <GitBranch className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                    <span>Root-Cause Investigation Recommended</span>
                  </h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                    {pattern.investigationRecommendation}
                  </p>
                </div>

                <div className="rounded-lg border border-slate-800 bg-[#0D1424] p-4">
                  <h4 className="flex items-center gap-1.5 text-xs font-semibold text-slate-100">
                    <Wrench className="h-3.5 w-3.5 text-teal-400" aria-hidden="true" />
                    <span>Preventive Maintenance Suggestion</span>
                  </h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                    {pattern.preventiveMaintenanceSuggestion}
                  </p>
                </div>
              </div>

              <div className="border-t border-slate-800 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-slate-400">
                    Need an executive briefing for department heads?
                  </span>
                  <button
                    type="button"
                    onClick={() => handleGenerateDigest(pattern.id)}
                    disabled={loadingId === pattern.id}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-60"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-teal-400" aria-hidden="true" />
                    <span>
                      {loadingId === pattern.id
                        ? 'Summarizing...'
                        : 'Generate Recurrence Summary'}
                    </span>
                  </button>
                </div>
                {aiDigests[pattern.id] && (
                  <div className="mt-3 rounded-lg border border-slate-800 bg-[#0D1424] p-3.5 text-xs text-slate-200 whitespace-pre-line">
                    {aiDigests[pattern.id]}
                  </div>
                )}
              </div>
            </article>
          ))
        )}
      </section>

      {/* Historical Resolved Incidents Archive */}
      <section
        aria-label="Historical Resolved Incidents"
        className="rounded-xl border border-slate-800/90 bg-[#11192B] p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Historical Resolved Incident Memory ({historicalIncidents.length})
            </h2>
            <p className="text-xs text-slate-400">
              Seeded municipal memory used to verify whether newly reported locations suffered
              previous failures.
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-500"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search historical incidents"
              value={historyQuery}
              onChange={(e) => setHistoryQuery(e.target.value)}
              placeholder="Search historical records..."
              className="w-full rounded-lg border border-slate-700 bg-[#0A101D] py-2 pl-8 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-teal-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-2 pr-3 font-medium">History ID</th>
                <th className="py-2 pr-3 font-medium">Title</th>
                <th className="py-2 pr-3 font-medium">Category</th>
                <th className="py-2 pr-3 font-medium">Locality</th>
                <th className="py-2 pr-3 font-medium">Resolved Date</th>
                <th className="py-2 font-medium">Closure Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {filteredHistory.map((h) => (
                <tr key={h.id} className="hover:bg-slate-800/30">
                  <td className="py-2.5 pr-3 font-mono font-semibold text-cyan-300">{h.id}</td>
                  <td className="py-2.5 pr-3 font-medium text-slate-100">{h.title}</td>
                  <td className="py-2.5 pr-3 text-slate-300">{h.category}</td>
                  <td className="py-2.5 pr-3 text-slate-300">{h.locality}</td>
                  <td className="py-2.5 pr-3 font-mono tabular-nums text-slate-400">
                    {formatShortDate(h.resolvedAt)}
                  </td>
                  <td className="py-2.5 text-slate-400">{h.resolutionSummary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
