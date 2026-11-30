import React from 'react';
import { ArrowRight, CheckCircle2, Play, RotateCcw, X } from 'lucide-react';
import type { NavRoute } from '../domain/types';

export interface DemoStepMeta {
  step: number;
  shortLabel: string;
  title: string;
  description: string;
  targetRoute: NavRoute;
  actionLabel: string;
}

export const SIGNATURE_DEMO_STEPS: DemoStepMeta[] = [
  {
    step: 1,
    shortLabel: 'Signals',
    title: '5 Citizen Signals Arrive',
    description:
      'Five distinct citizen reports arrive for the same pothole near Vidyanagar School Crossing (SIG-1001 to SIG-1005).',
    targetRoute: 'signals',
    actionLabel: 'Inspect 5 Signals -> Next: Incident Fusion',
  },
  {
    step: 2,
    shortLabel: 'Detect',
    title: 'Incident Fusion Detects Duplicates',
    description:
      'Similarity engine compares descriptions, category, locality, and timestamps, flagging a duplicate group for human review.',
    targetRoute: 'fusion',
    actionLabel: 'Approve Consolidation (Step 3)',
  },
  {
    step: 3,
    shortLabel: 'Approve',
    title: 'Administrator Approves Merge',
    description:
      'Human approval creates a single consolidated incident while preserving all 5 original Citizen Report IDs in the audit log.',
    targetRoute: 'fusion',
    actionLabel: 'Inspect Risk Intelligence (Step 4)',
  },
  {
    step: 4,
    shortLabel: 'Risk',
    title: 'Explainable Risk Intelligence',
    description:
      'Deterministic scoring evaluates category severity, reported urgency, corroboration count, and school crossing context.',
    targetRoute: 'risk',
    actionLabel: 'Open Resolution Work Order (Step 5)',
  },
  {
    step: 5,
    shortLabel: 'Dispatch',
    title: 'Resolution Work Order Dispatched',
    description:
      'Resolution Desk generates a structured work order with Roads Dept assignment, field officer, SLA deadline, and checklist.',
    targetRoute: 'resolution',
    actionLabel: 'Record Sample Resolution (Step 6)',
  },
  {
    step: 6,
    shortLabel: 'Resolve',
    title: 'Sample Resolution Recorded',
    description:
      'Work order transitions to Resolved with field notes and full audit trail, updating dashboard metrics immediately.',
    targetRoute: 'resolution',
    actionLabel: 'Check CIVIC MEMORY (Step 7)',
  },
  {
    step: 7,
    shortLabel: 'Memory',
    title: 'CIVIC MEMORY Flags Recurrence',
    description:
      'Links newly resolved incident with historical school-crossing repair (HIST-901) & nearby drainage alerts, recommending root-cause review.',
    targetRoute: 'memory',
    actionLabel: 'Inspect CIVIC VOICE (Step 8)',
  },
  {
    step: 8,
    shortLabel: 'Voice',
    title: 'CIVIC VOICE Exposes Closure Gap',
    description:
      'Captures post-resolution citizen feedback and highlights the gap between administrative closure and citizen experience.',
    targetRoute: 'voice',
    actionLabel: 'Finish Walkthrough',
  },
];

interface SignatureDemoBannerProps {
  activeStep: number | null;
  onAdvance: () => void;
  onJumpToStep: (step: number) => void;
  onResetAndRestart: () => void;
  onClose: () => void;
}

export const SignatureDemoBanner: React.FC<SignatureDemoBannerProps> = ({
  activeStep,
  onAdvance,
  onJumpToStep,
  onResetAndRestart,
  onClose,
}) => {
  if (activeStep === null) return null;
  const current =
    SIGNATURE_DEMO_STEPS.find((s) => s.step === activeStep) ?? SIGNATURE_DEMO_STEPS[0];

  return (
    <section
      aria-label="Signature Demo Walkthrough"
      className="mb-6 rounded-xl border border-teal-500/40 bg-[#101C2E] p-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-teal-300">
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Signature End-to-End Demo</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">Step {current.step} of 8</span>
          </div>
          <h2 className="font-display text-base font-semibold text-white">{current.title}</h2>
          <p className="max-w-3xl text-sm text-slate-300">{current.description}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onResetAndRestart}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/70 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Restart Demo</span>
          </button>
          <button
            type="button"
            onClick={onAdvance}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-500 whitespace-nowrap shrink-0"
          >
            {current.step === 8 ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{current.actionLabel}</span>
              </>
            ) : (
              <>
                <span>{current.actionLabel}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guided demo walkthrough"
            className="rounded-lg border border-slate-800 p-2 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-200"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-4 gap-1.5 sm:grid-cols-8">
        {SIGNATURE_DEMO_STEPS.map((item) => {
          const isCurrent = item.step === current.step;
          const isDone = item.step < current.step;
          return (
            <button
              key={item.step}
              type="button"
              onClick={() => onJumpToStep(item.step)}
              className={`rounded-md border px-2 py-1.5 text-left text-[11px] transition-colors ${
                isCurrent
                  ? 'border-teal-400 bg-teal-500/20 font-semibold text-teal-200'
                  : isDone
                    ? 'border-slate-700 bg-slate-800/70 text-slate-200 hover:border-slate-600'
                    : 'border-slate-800/80 bg-slate-900/50 text-slate-400 hover:border-slate-700'
              }`}
            >
              <span className="font-mono tabular-nums">0{item.step}.</span>{' '}
              <span className="hidden sm:inline">{item.shortLabel}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
};
