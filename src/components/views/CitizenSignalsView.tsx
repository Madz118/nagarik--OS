import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Image as ImageIcon,
  PlusCircle,
  Search,
  Sparkles,
} from 'lucide-react';
import { CIVIC_CATEGORIES, type CitizenReport, type CivicCategory, type UrgencyLevel } from '../../domain/types';
import { requestAiAssist } from '../../utils/aiClient';
import { PriorityLabel, formatShortDate } from '../StatusText';

interface CitizenSignalsViewProps {
  reports: CitizenReport[];
  onSubmitReport: (input: {
    title: string;
    description: string;
    category: CivicCategory;
    locality: string;
    urgency: UrgencyLevel;
    imageDataUrl?: string;
    imageCaption?: string;
  }) => CitizenReport;
  onPromoteStandalone: (reportId: string) => void;
  onSaveAiSummary: (reportId: string, summary: string) => void;
  onNavigateToFusion: () => void;
  highlightSignature?: boolean;
}

const URGENCIES: UrgencyLevel[] = ['Low', 'Medium', 'High', 'Critical'];

export const CitizenSignalsView: React.FC<CitizenSignalsViewProps> = ({
  reports,
  onSubmitReport,
  onPromoteStandalone,
  onSaveAiSummary,
  onNavigateToFusion,
  highlightSignature,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<CivicCategory>('Roads and potholes');
  const [locality, setLocality] = useState('');
  const [urgency, setUrgency] = useState<UrgencyLevel>('High');
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(undefined);
  const [imageCaption, setImageCaption] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submittedReport, setSubmittedReport] = useState<CitizenReport | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('All');
  const [filterStatus, setFilterStatus] = useState<string>('All');
  const [loadingAiId, setLoadingAiId] = useState<string | null>(null);
  const [aiModeNote, setAiModeNote] = useState<string | null>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_500_000) {
      setErrors((prev) => ({ ...prev, image: 'Image must be smaller than 1.5 MB.' }));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageDataUrl(reader.result);
        setImageCaption(file.name);
        setErrors((prev) => {
          const next = { ...prev };
          delete next.image;
          return next;
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (title.trim().length < 4) {
      nextErrors.title = 'Enter a clear complaint title (at least 4 characters).';
    }
    if (description.trim().length < 10) {
      nextErrors.description = 'Describe the civic issue in at least 10 characters.';
    }
    if (locality.trim().length < 3) {
      nextErrors.locality = 'Enter a valid locality or ward location.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const created = onSubmitReport({
      title,
      description,
      category,
      locality,
      urgency,
      imageDataUrl,
      imageCaption: imageCaption || undefined,
    });
    setSubmittedReport(created);
    setTitle('');
    setDescription('');
    setLocality('');
    setImageDataUrl(undefined);
    setImageCaption('');
    setErrors({});
  };

  const handleSummarize = async (report: CitizenReport) => {
    setLoadingAiId(report.id);
    const res = await requestAiAssist('summarize_signal', {
      id: report.id,
      title: report.title,
      description: report.description,
      category: report.category,
      locality: report.locality,
      urgency: report.urgency,
    });
    onSaveAiSummary(report.id, res.content);
    setAiModeNote(
      res.mode === 'gemini'
        ? `Generated via Gemini (${res.model})`
        : 'Generated via Local Deterministic Mode'
    );
    setLoadingAiId(null);
  };

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reports.filter((r) => {
      if (filterCategory !== 'All' && r.category !== filterCategory) return false;
      if (filterStatus !== 'All' && r.status !== filterStatus) return false;
      if (!q) return true;
      return (
        r.id.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.locality.toLowerCase().includes(q)
      );
    });
  }, [reports, searchQuery, filterCategory, filterStatus]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            Citizen Signal Intelligence
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Log new citizen civic complaints and review incoming signals screened for duplicate
            consolidation.
          </p>
        </div>
        <button
          type="button"
          onClick={onNavigateToFusion}
          className="inline-flex items-center gap-1.5 rounded-lg border border-teal-500/40 bg-teal-500/10 px-4 py-2 text-xs font-semibold text-teal-300 transition-colors hover:bg-teal-500/20 whitespace-nowrap"
        >
          <span>Open Incident Fusion</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {submittedReport && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-400 shrink-0" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-emerald-200">
                Signal Recorded — Report ID{' '}
                <span className="font-mono">{submittedReport.id}</span>
              </p>
              <p className="mt-0.5 text-xs text-slate-300">
                Added to Administrator Signal Inbox with status{' '}
                <strong className="text-white">{submittedReport.status}</strong> and screened by
                Incident Fusion.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSubmittedReport(null)}
            className="text-xs text-slate-300 hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Citizen Submission Form */}
        <section
          aria-label="Submit Citizen Report"
          className="rounded-xl border border-slate-800/90 bg-[#11192B] p-5 xl:col-span-5"
        >
          <h2 className="flex items-center gap-2 font-display text-base font-semibold text-white">
            <PlusCircle className="h-4 w-4 text-teal-400" aria-hidden="true" />
            <span>Submit Civic Signal</span>
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Simulated citizen intake form. Submissions persist locally and update inbox &amp; fusion
            checks immediately.
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
            <div>
              <label htmlFor="sig-title" className="block text-xs font-medium text-slate-300">
                Complaint Title
              </label>
              <input
                id="sig-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Deep pothole outside Ward 14 bus stop"
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0A101D] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-teal-500 focus:outline-none"
              />
              {errors.title && <p className="mt-1 text-xs text-rose-400">{errors.title}</p>}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="sig-category"
                  className="block text-xs font-medium text-slate-300"
                >
                  Issue Category
                </label>
                <select
                  id="sig-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as CivicCategory)}
                  className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0A101D] px-3 py-2 text-sm text-white focus:border-teal-500 focus:outline-none"
                >
                  {CIVIC_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="sig-urgency" className="block text-xs font-medium text-slate-300">
                  Urgency Level
                </label>
                <select
                  id="sig-urgency"
                  value={urgency}
                  onChange={(e) => setUrgency(e.target.value as UrgencyLevel)}
                  className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0A101D] px-3 py-2 text-sm text-white focus:border-teal-500 focus:outline-none"
                >
                  {URGENCIES.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="sig-locality" className="block text-xs font-medium text-slate-300">
                Location / Locality
              </label>
              <input
                id="sig-locality"
                type="text"
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                placeholder="e.g. Vidyanagar School Crossing, Ward 14"
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0A101D] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-teal-500 focus:outline-none"
              />
              {errors.locality && <p className="mt-1 text-xs text-rose-400">{errors.locality}</p>}
            </div>

            <div>
              <label htmlFor="sig-desc" className="block text-xs font-medium text-slate-300">
                Issue Description
              </label>
              <textarea
                id="sig-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe visible damage, safety impact, or time of occurrence..."
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0A101D] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-teal-500 focus:outline-none"
              />
              {errors.description && (
                <p className="mt-1 text-xs text-rose-400">{errors.description}</p>
              )}
            </div>

            <div>
              <label htmlFor="sig-image" className="block text-xs font-medium text-slate-300">
                Attach Field Image (Optional)
              </label>
              <div className="mt-1.5 flex items-center gap-3">
                <input
                  id="sig-image"
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="block w-full text-xs text-slate-400 file:mr-3 file:rounded-md file:border-0 file:bg-slate-800 file:px-3 file:py-2 file:text-xs file:font-medium file:text-slate-200 hover:file:bg-slate-700"
                />
              </div>
              {errors.image && <p className="mt-1 text-xs text-rose-400">{errors.image}</p>}
              {imageDataUrl && (
                <div className="mt-2 flex items-center gap-3 rounded-lg border border-slate-800 bg-[#0A101D] p-2">
                  <img
                    src={imageDataUrl}
                    alt="Uploaded civic evidence preview"
                    className="h-12 w-16 rounded object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <span className="truncate text-xs text-slate-300">{imageCaption}</span>
                </div>
              )}
            </div>

            <button
              type="submit"
              className="w-full rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-500"
            >
              Submit Citizen Report
            </button>
          </form>
        </section>

        {/* Administrator Signal Inbox */}
        <section
          aria-label="Administrator Signal Inbox"
          className="rounded-xl border border-slate-800/90 bg-[#11192B] p-5 xl:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Administrator Signal Inbox
              </h2>
              <p className="text-xs text-slate-400">
                Showing {filteredReports.length} of {reports.length} stored citizen signals
                {aiModeNote ? ` · ${aiModeNote}` : ''}
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Search citizen signals"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ID, title, locality..."
                className="w-full rounded-lg border border-slate-700 bg-[#0A101D] py-2 pl-9 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-teal-500 focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter signals by category"
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="rounded-lg border border-slate-700 bg-[#0A101D] px-3 py-2 text-xs text-white focus:border-teal-500 focus:outline-none"
            >
              <option value="All">All Categories</option>
              {CIVIC_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter signals by inbox status"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="rounded-lg border border-slate-700 bg-[#0A101D] px-3 py-2 text-xs text-white focus:border-teal-500 focus:outline-none"
            >
              <option value="All">All Statuses</option>
              <option value="Inbox">Inbox</option>
              <option value="Merged">Merged</option>
              <option value="Standalone Incident">Standalone Incident</option>
            </select>
          </div>

          <div className="mt-4 space-y-3">
            {filteredReports.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500">
                No citizen signals match your filters.
              </p>
            ) : (
              filteredReports.map((report) => {
                const isSigHighlight = Boolean(highlightSignature && report.isSignatureDemo);
                return (
                  <article
                    key={report.id}
                    className={`rounded-lg border p-4 transition-colors ${
                      isSigHighlight
                        ? 'border-cyan-400/50 bg-cyan-500/5'
                        : 'border-slate-800/80 bg-[#0D1424]'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                          <span className="font-mono font-semibold text-cyan-300">
                            {report.id}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{report.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{report.locality}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {formatShortDate(report.createdAt)}
                          </span>
                        </div>
                        <h3 className="font-display text-sm font-semibold text-white">
                          {report.title}
                        </h3>
                      </div>

                      <div className="flex items-center gap-3">
                        <PriorityLabel priority={report.urgency} />
                        <span className="text-xs font-medium text-slate-300">
                          {report.status}
                          {report.linkedIncidentId ? ` (${report.linkedIncidentId})` : ''}
                        </span>
                      </div>
                    </div>

                    <p className="mt-2 text-sm text-slate-300">{report.description}</p>

                    {(report.imageCaption || report.imageDataUrl) && (
                      <div className="mt-2 flex items-center gap-2 text-xs text-slate-400">
                        <ImageIcon className="h-3.5 w-3.5 text-teal-400" aria-hidden="true" />
                        <span>{report.imageCaption ?? 'Image attached'}</span>
                      </div>
                    )}

                    {report.aiSummary && (
                      <div className="mt-3 rounded-lg border border-slate-800 bg-[#11192B] p-3 text-xs text-slate-300 whitespace-pre-line">
                        {report.aiSummary}
                      </div>
                    )}

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSummarize(report)}
                        disabled={loadingAiId === report.id}
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-60"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-teal-400" aria-hidden="true" />
                        <span>
                          {loadingAiId === report.id ? 'Generating...' : 'Summarize Signal'}
                        </span>
                      </button>

                      {report.status === 'Inbox' && !report.isSignatureDemo && (
                        <button
                          type="button"
                          onClick={() => onPromoteStandalone(report.id)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-teal-500/40 bg-teal-500/10 px-3 py-1.5 text-xs font-medium text-teal-300 hover:bg-teal-500/20"
                        >
                          <span>Create Standalone Incident</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
