import React, { useState } from 'react';
import {
  CheckSquare,
  ClipboardCheck,
  Clock,
  Sparkles,
  Square,
  UserCog,
} from 'lucide-react';
import {
  INCIDENT_STATUSES,
  type ConsolidatedIncident,
  type IncidentStatus,
} from '../../domain/types';
import { requestAiAssist } from '../../utils/aiClient';
import { PriorityLabel, StatusLabel, formatShortDate } from '../StatusText';

interface ResolutionDeskViewProps {
  incidents: ConsolidatedIncident[];
  focusedIncidentId?: string | null;
  onUpdateStatus: (
    incidentId: string,
    status: IncidentStatus,
    resolutionNotes: string
  ) => void;
  onToggleChecklist: (incidentId: string, checklistId: string) => void;
  onUpdateAssignment: (
    incidentId: string,
    assignedOfficer: string,
    assignedTeam: string
  ) => void;
  onSaveAiDraftBrief: (incidentId: string, brief: string) => void;
}

export const ResolutionDeskView: React.FC<ResolutionDeskViewProps> = ({
  incidents,
  focusedIncidentId,
  onUpdateStatus,
  onToggleChecklist,
  onUpdateAssignment,
  onSaveAiDraftBrief,
}) => {
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [selectedId, setSelectedId] = useState<string>(
    focusedIncidentId ?? incidents[0]?.id ?? ''
  );

  const filtered = incidents.filter(
    (inc) => statusFilter === 'All' || inc.status === statusFilter
  );
  const selected =
    filtered.find((i) => i.id === selectedId) ??
    incidents.find((i) => i.id === selectedId) ??
    filtered[0] ??
    incidents[0];

  const [nextStatus, setNextStatus] = useState<IncidentStatus>(
    selected?.status ?? 'In progress'
  );
  const [notes, setNotes] = useState('');
  const [officerEdit, setOfficerEdit] = useState('');
  const [teamEdit, setTeamEdit] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);

  const handleSelect = (inc: ConsolidatedIncident) => {
    setSelectedId(inc.id);
    setNextStatus(inc.status);
    setNotes(inc.workOrder?.resolutionNotes ?? '');
    setOfficerEdit(inc.workOrder?.assignedOfficer ?? '');
    setTeamEdit(inc.workOrder?.assignedTeam ?? '');
    setStatusMsg(null);
  };

  const handleStatusSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    onUpdateStatus(selected.id, nextStatus, notes);
    setStatusMsg(`Updated ${selected.id} status to ${nextStatus} and logged audit entry.`);
  };

  const handleReassign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !officerEdit.trim() || !teamEdit.trim()) return;
    onUpdateAssignment(selected.id, officerEdit, teamEdit);
    setStatusMsg(`Updated field assignment for ${selected.workOrder?.id ?? selected.id}.`);
  };

  const handleDraftBrief = async () => {
    if (!selected) return;
    setLoadingAi(true);
    const res = await requestAiAssist('draft_work_order', {
      incidentId: selected.id,
      title: selected.title,
      locality: selected.locality,
      category: selected.category,
      priority: selected.risk.priority,
      department: selected.workOrder?.department ?? selected.risk.recommendedDepartment,
      sourceReportCount: selected.sourceReportIds.length,
    });
    onSaveAiDraftBrief(selected.id, res.content);
    setLoadingAi(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            Resolution Orchestration Desk
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Manage structured work orders, field team assignments, action checklists, and audited
            status transitions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-800 bg-[#11192B] p-1">
          {['All', ...INCIDENT_STATUSES].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-teal-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {!selected ? (
        <div className="rounded-xl border border-slate-800 bg-[#11192B] p-8 text-center text-sm text-slate-400">
          No work orders match the selected status filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Work Order Queue */}
          <aside className="space-y-2.5 lg:col-span-4" aria-label="Work Order Queue">
            <h2 className="text-xs font-semibold text-slate-400">
              Work Orders ({filtered.length})
            </h2>
            {filtered.map((inc) => {
              const isSelected = inc.id === selected.id;
              return (
                <button
                  key={inc.id}
                  type="button"
                  onClick={() => handleSelect(inc)}
                  className={`block w-full rounded-xl border p-4 text-left transition-colors ${
                    isSelected
                      ? 'border-teal-500/60 bg-[#152238]'
                      : 'border-slate-800/90 bg-[#11192B] hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-semibold text-cyan-300">
                      {inc.workOrder?.id ?? inc.id} · {inc.id}
                    </span>
                    <StatusLabel status={inc.status} />
                  </div>
                  <p className="mt-1.5 font-display text-sm font-semibold text-white">
                    {inc.title}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
                    <span className="truncate">{inc.workOrder?.department ?? inc.risk.recommendedDepartment}</span>
                    <PriorityLabel priority={inc.risk.priority} />
                  </div>
                </button>
              );
            })}
          </aside>

          {/* Work Order Detail & Operations */}
          <section className="space-y-5 lg:col-span-8">
            <div className="rounded-xl border border-slate-800/90 bg-[#11192B] p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                    <span className="font-mono font-semibold text-teal-300">
                      {selected.workOrder?.id ?? 'WO-PENDING'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-cyan-300">{selected.id}</span>
                    <span aria-hidden="true">·</span>
                    <span>{selected.locality}</span>
                  </div>
                  <h2 className="font-display text-lg font-bold text-white">{selected.title}</h2>
                  <p className="text-xs text-slate-400">
                    Preserved Source Signals:{' '}
                    <span className="font-mono text-slate-200">
                      {selected.sourceReportIds.join(', ')}
                    </span>
                  </p>
                </div>

                <div className="flex flex-col items-end gap-1.5">
                  <StatusLabel status={selected.status} />
                  <PriorityLabel priority={selected.risk.priority} />
                </div>
              </div>

              {/* Assignment & Deadline */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-lg border border-slate-800 bg-[#0D1424] p-3.5">
                  <p className="text-xs text-slate-400">Assigned Department</p>
                  <p className="mt-1 text-sm font-semibold text-white">
                    {selected.workOrder?.department ?? selected.risk.recommendedDepartment}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#0D1424] p-3.5">
                  <p className="text-xs text-slate-400">Officer &amp; Field Team</p>
                  <p className="mt-1 text-xs font-semibold text-slate-100">
                    {selected.workOrder?.assignedOfficer ?? 'Unassigned'}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    {selected.workOrder?.assignedTeam ?? '—'}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#0D1424] p-3.5">
                  <p className="flex items-center gap-1 text-xs text-slate-400">
                    <Clock className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
                    <span>Response Deadline</span>
                  </p>
                  <p className="mt-1 font-mono text-xs font-semibold tabular-nums text-cyan-300">
                    {selected.workOrder
                      ? formatShortDate(selected.workOrder.responseDeadline)
                      : 'Pending'}
                  </p>
                </div>
              </div>

              {/* AI Work Order Brief */}
              <div className="rounded-lg border border-slate-800 bg-[#0D1424] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold text-slate-200">
                    Structured Field Dispatch Brief
                  </h3>
                  <button
                    type="button"
                    onClick={handleDraftBrief}
                    disabled={loadingAi}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-60"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-teal-400" aria-hidden="true" />
                    <span>{loadingAi ? 'Drafting...' : 'Draft Work Order Brief'}</span>
                  </button>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-300 whitespace-pre-line">
                  {selected.workOrder?.aiDraftBrief ?? selected.description}
                </p>
              </div>

              {/* Action Checklist */}
              {selected.workOrder && (
                <div>
                  <h3 className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                    <ClipboardCheck className="h-4 w-4 text-teal-400" aria-hidden="true" />
                    <span>Field Action Checklist</span>
                  </h3>
                  <div className="mt-2.5 space-y-2">
                    {selected.workOrder.actionChecklist.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onToggleChecklist(selected.id, item.id)}
                        className="flex w-full items-center gap-2.5 rounded-lg border border-slate-800/80 bg-[#0D1424] px-3 py-2 text-left text-xs transition-colors hover:border-slate-700"
                      >
                        {item.completed ? (
                          <CheckSquare className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                        ) : (
                          <Square className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                        )}
                        <span
                          className={
                            item.completed ? 'line-through text-slate-400' : 'text-slate-200'
                          }
                        >
                          {item.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Status & Resolution Notes Form */}
              <form
                onSubmit={handleStatusSave}
                className="space-y-3 border-t border-slate-800 pt-5"
              >
                <h3 className="text-xs font-semibold text-slate-200">
                  Update Resolution Status &amp; Field Notes
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-4">
                    <label htmlFor="wo-status" className="block text-[11px] text-slate-400">
                      Workflow Status
                    </label>
                    <select
                      id="wo-status"
                      value={nextStatus}
                      onChange={(e) => setNextStatus(e.target.value as IncidentStatus)}
                      className="mt-1 w-full rounded-lg border border-slate-700 bg-[#0A101D] px-3 py-2 text-xs text-white focus:border-teal-500 focus:outline-none"
                    >
                      {INCIDENT_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-8">
                    <label htmlFor="wo-notes" className="block text-[11px] text-slate-400">
                      Resolution / Inspection Notes
                    </label>
                    <input
                      id="wo-notes"
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Document repair actions, materials, or inspection findings..."
                      className="mt-1 w-full rounded-lg border border-slate-700 bg-[#0A101D] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-teal-500 focus:outline-none"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="submit"
                    className="rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-500"
                  >
                    Save Status &amp; Audit Update
                  </button>
                  {statusMsg && <p className="text-xs text-emerald-400">{statusMsg}</p>}
                </div>
              </form>

              {/* Reassign Officer */}
              {selected.workOrder && (
                <form
                  onSubmit={handleReassign}
                  className="grid grid-cols-1 gap-3 border-t border-slate-800 pt-4 sm:grid-cols-12"
                >
                  <div className="sm:col-span-5">
                    <label htmlFor="wo-officer" className="block text-[11px] text-slate-400">
                      Officer Name
                    </label>
                    <input
                      id="wo-officer"
                      type="text"
                      value={officerEdit || selected.workOrder.assignedOfficer}
                      onChange={(e) => setOfficerEdit(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-700 bg-[#0A101D] px-3 py-1.5 text-xs text-white focus:border-teal-500 focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-5">
                    <label htmlFor="wo-team" className="block text-[11px] text-slate-400">
                      Field Team
                    </label>
                    <input
                      id="wo-team"
                      type="text"
                      value={teamEdit || selected.workOrder.assignedTeam}
                      onChange={(e) => setTeamEdit(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-700 bg-[#0A101D] px-3 py-1.5 text-xs text-white focus:border-teal-500 focus:outline-none"
                    />
                  </div>
                  <div className="flex items-end sm:col-span-2">
                    <button
                      type="submit"
                      className="inline-flex w-full items-center justify-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
                    >
                      <UserCog className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Reassign</span>
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Audit Trail */}
            <div className="rounded-xl border border-slate-800/90 bg-[#11192B] p-5">
              <h3 className="font-display text-sm font-semibold text-white">
                Work Order &amp; Incident Audit Trail
              </h3>
              <ol className="mt-3 space-y-3">
                {selected.auditTrail.map((entry) => (
                  <li
                    key={entry.id}
                    className="border-b border-slate-800/70 pb-2.5 last:border-none last:pb-0 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-slate-200">
                        {entry.action} · <span className="text-teal-300">{entry.actor}</span>
                      </span>
                      <span className="font-mono tabular-nums text-slate-500">
                        {formatShortDate(entry.timestamp)}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-400">{entry.details}</p>
                  </li>
                ))}
              </ol>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
