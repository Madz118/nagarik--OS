import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  RotateCcw,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import type { IncidentStatus, PriorityLevel, UrgencyLevel } from '../domain/types';

export const PriorityLabel: React.FC<{ priority: PriorityLevel | UrgencyLevel }> = ({
  priority,
}) => {
  const styles: Record<PriorityLevel, { color: string; Icon: React.ElementType }> = {
    Critical: { color: 'text-rose-400', Icon: ShieldAlert },
    High: { color: 'text-amber-400', Icon: AlertTriangle },
    Medium: { color: 'text-cyan-400', Icon: Info },
    Low: { color: 'text-slate-400', Icon: Info },
  };
  const { color, Icon } = styles[priority];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${color}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{priority}</span>
    </span>
  );
};

export const StatusLabel: React.FC<{ status: IncidentStatus }> = ({ status }) => {
  const map: Record<IncidentStatus, { color: string; Icon: React.ElementType }> = {
    Reported: { color: 'text-slate-300', Icon: Info },
    'Under review': { color: 'text-cyan-300', Icon: Clock },
    Assigned: { color: 'text-teal-300', Icon: Clock },
    'In progress': { color: 'text-amber-300', Icon: Wrench },
    Resolved: { color: 'text-emerald-400', Icon: CheckCircle2 },
    Reopened: { color: 'text-rose-400', Icon: RotateCcw },
  };
  const { color, Icon } = map[status];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${color}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
};

export function formatShortDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString('en-IN', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}
