import React from 'react';

export interface BarDatum {
  label: string;
  value: number;
  colorClass?: string;
  hexColor?: string;
  hint?: string;
}

export const HorizontalBarChart: React.FC<{
  title: string;
  subtitle?: string;
  data: BarDatum[];
  unit?: string;
}> = ({ title, subtitle, data, unit = '' }) => {
  const max = Math.max(1, ...data.map((d) => d.value));

  return (
    <div className="rounded-xl border border-slate-800/90 bg-[#11192B] p-5">
      <div className="mb-4 flex items-baseline justify-between gap-2">
        <div>
          <h3 className="font-display text-sm font-semibold text-slate-100">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>}
        </div>
      </div>

      {data.length === 0 ? (
        <p className="py-6 text-center text-xs text-slate-500">No data matches current filters.</p>
      ) : (
        <div className="space-y-3">
          {data.map((item) => {
            const pct = Math.round((item.value / max) * 100);
            return (
              <div key={item.label} className="space-y-1.5">
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="truncate text-slate-300" title={item.label}>
                    {item.label}
                  </span>
                  <span className="font-mono tabular-nums font-medium text-slate-100 shrink-0">
                    {item.value}
                    {unit}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800/80">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${item.colorClass ?? 'bg-teal-500'}`}
                    style={{
                      width: `${item.value === 0 ? 0 : Math.max(4, pct)}%`,
                      ...(item.hexColor ? { backgroundColor: item.hexColor } : {}),
                    }}
                  />
                </div>
                {item.hint && <p className="text-[11px] text-slate-500">{item.hint}</p>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const StackedOutcomeBar: React.FC<{
  confirmed: number;
  partial: number;
  unresolved: number;
  label?: string;
}> = ({ confirmed, partial, unresolved, label }) => {
  const total = Math.max(1, confirmed + partial + unresolved);
  const confirmedPct = (confirmed / total) * 100;
  const partialPct = (partial / total) * 100;
  const unresolvedPct = (unresolved / total) * 100;

  return (
    <div className="space-y-2">
      {label && (
        <div className="flex items-center justify-between text-xs text-slate-300">
          <span>{label}</span>
          <span className="font-mono tabular-nums text-slate-400">
            {confirmed + partial + unresolved} responses
          </span>
        </div>
      )}
      <div
        className="flex h-3 w-full overflow-hidden rounded-full bg-slate-800"
        role="img"
        aria-label={`Citizen feedback distribution: ${confirmed} confirmed, ${partial} partial, ${unresolved} unresolved`}
      >
        {confirmed > 0 && (
          <div
            className="bg-emerald-500 transition-all duration-300"
            style={{ width: `${confirmedPct}%` }}
            title={`Actually fixed: ${confirmed}`}
          />
        )}
        {partial > 0 && (
          <div
            className="bg-amber-500 transition-all duration-300"
            style={{ width: `${partialPct}%` }}
            title={`Partially fixed: ${partial}`}
          />
        )}
        {unresolved > 0 && (
          <div
            className="bg-rose-500 transition-all duration-300"
            style={{ width: `${unresolvedPct}%` }}
            title={`Not fixed: ${unresolved}`}
          />
        )}
      </div>
      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-emerald-500" aria-hidden="true" />
          Actually fixed: <strong className="font-mono tabular-nums text-slate-200">{confirmed}</strong>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-amber-500" aria-hidden="true" />
          Partially fixed: <strong className="font-mono tabular-nums text-slate-200">{partial}</strong>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-rose-500" aria-hidden="true" />
          Not fixed: <strong className="font-mono tabular-nums text-slate-200">{unresolved}</strong>
        </span>
      </div>
    </div>
  );
};

export const ComparisonColumnChart: React.FC<{
  title: string;
  subtitle?: string;
  series: { label: string; primary: number; secondary: number }[];
  primaryName: string;
  secondaryName: string;
}> = ({ title, subtitle, series, primaryName, secondaryName }) => {
  const maxVal = Math.max(1, ...series.flatMap((s) => [s.primary, s.secondary]));

  return (
    <div className="rounded-xl border border-slate-800/90 bg-[#11192B] p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-sm font-semibold text-slate-100">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-cyan-400" aria-hidden="true" />
            {primaryName}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-teal-600" aria-hidden="true" />
            {secondaryName}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {series.map((item) => {
          const h1 = Math.max(8, Math.round((item.primary / maxVal) * 92));
          const h2 = Math.max(8, Math.round((item.secondary / maxVal) * 92));
          return (
            <div
              key={item.label}
              className="flex flex-col justify-between rounded-lg border border-slate-800/70 bg-[#0D1424] p-3"
            >
              <div className="flex h-28 items-end justify-center gap-3 pb-2">
                <div className="flex flex-col items-center gap-1">
                  <span className="font-mono text-[11px] tabular-nums text-cyan-300">
                    {item.primary}
                  </span>
                  <div
                    className="w-6 rounded-t bg-cyan-400/90 transition-all duration-300"
                    style={{ height: `${h1}px` }}
                  />
                </div>
                <div className="flex flex-col items-center gap-1">
                  <span className="font-mono text-[11px] tabular-nums text-teal-300">
                    {item.secondary}
                  </span>
                  <div
                    className="w-6 rounded-t bg-teal-600 transition-all duration-300"
                    style={{ height: `${h2}px` }}
                  />
                </div>
              </div>
              <p className="truncate border-t border-slate-800/80 pt-2 text-center text-xs text-slate-300" title={item.label}>
                {item.label}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
};
