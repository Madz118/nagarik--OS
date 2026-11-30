# NAGARIK OS — Civic Intelligence & Resolution Orchestration Platform

> **Turning Fragmented Civic Signals into Intelligent City Action.**
> *"Don't just resolve today's complaints. Learn from yesterday's failures to prevent tomorrow's."*

Built for **Hack2Skill BUILD 2036**, NAGARIK OS transforms fragmented citizen reports into consolidated incidents, explainable risk priorities, accountable field work orders, recurrence memory, and post-resolution citizen verification.

---

## Architecture Overview

1. **Deterministic Civic Intelligence Engine (`src/domain/engine.ts`)**
   - **ID & Storage Integrity**: Generates deterministic Report (`SIG-*`), Fusion (`FUS-*`), Incident (`INC-*`), Work Order (`WO-*`), and Feedback (`FB-*`) identifiers.
   - **Incident Fusion Similarity**: Compares citizen descriptions (normalized civic synonym tokens + Jaccard similarity), issue categories, localities/wards, timestamps, and visual attachments. Original Citizen Report IDs are preserved in an immutable audit trail and require explicit human approval before merging.
   - **Explainable Risk Scoring**: Deterministic 100-point rubric weighting Category Severity (0–30), Reported Urgency (0–30), Corroboration Count (0–25), and Supplied Context Keywords (0–15). Never invents unverified geographic landmarks or demographic figures.
   - **CIVIC MEMORY Recurrence Engine**: Cross-references active/resolved incidents against historical resolved records (`HIST-*`) across same-category repeats and connected cross-category infrastructure signals (e.g., road potholes + nearby drainage).
   - **CIVIC VOICE Governance Gap Engine**: Compares administrative closures against post-resolution citizen verification (`Actually fixed`, `Partially fixed`, `Not fixed`) without counting missing feedback as dissatisfaction.

2. **Optional Server-Side Gemini Assistance (`server.ts`)**
   - Express server serving Vite in development (`npm run dev`) and compiled static assets in production (`npm run build` + `npm run start`).
   - Exposes `POST /api/ai/assist` using `@google/genai` (`gemini-4-hydrogen`) strictly server-side when `GEMINI_API_KEY` is configured, and falls back transparently to deterministic local analysis when no key is set.

3. **Persistent Local Demo State (`src/state/useNagarikStore.ts`)**
   - Persists all citizen submissions, fusion audit records, priority overrides, work order checklists, status updates, and citizen feedback in `localStorage` (`nagarik_os_state_v1`), with one-click **Reset Demo Data**.

---

## Implemented Modules (8 Navigation Views)

1. **Command Center**: Live state-derived KPIs, Priority/Category/Status charts, Recurrence & Governance-Gap alerts, Recent Activity Timeline, and the guided **Run Signature Demo** walkthrough.
2. **Citizen Signals**: Validated citizen intake form (with optional image upload) and searchable Administrator Signal Inbox.
3. **Incident Fusion**: Duplicate candidate comparison table, matching evidence breakdown, similarity confidence indicator, human Approve/Reject workflow, and preserved ID audit history.
4. **Risk Intelligence**: Transparent weighted score breakdown, recommended department & SLA, AI/deterministic briefing, and audited human priority adjustment.
5. **Resolution Desk**: Structured work orders, officer/team reassignment, interactive field checklists, status transitions (`Reported` -> `Under review` -> `Assigned` -> `In progress` -> `Resolved` -> `Reopened`), resolution notes, and audit trail.
6. **CIVIC MEMORY**: Repeat-incident timelines, cross-category pattern linking, and `"Possible recurring pattern — investigation recommended."` alerts.
7. **CIVIC VOICE**: Post-resolution citizen feedback submission, Department & Neighbourhood closure-gap analysis (including the illustrative 90 resolved -> 43 confirmed / 35 partial / 12 unresolved Roads Dept. spotlight), and Governance Gap Report generation.
8. **Impact Analytics**: Interactive Category and Department filters across Reports vs. Consolidated Incidents, Department Workload, Resolution Status, and Preventive Interventions.

---

## Signature End-to-End Demo Instructions

1. Start at **Command Center** and click **Run Signature Demo**.
2. **Step 1**: Inspect the 5 distinct citizen reports describing the same pothole at `Vidyanagar School Crossing, Ward 14` (`SIG-1001` through `SIG-1005`).
3. **Step 2**: View **Incident Fusion** grouping the 5 reports with matching evidence and similarity confidence.
4. **Step 3**: Approve consolidation to generate a single Incident ID (`INC-2004`) while preserving all 5 original Report IDs in the audit log.
5. **Step 4**: Inspect **Risk Intelligence** to review the deterministic Critical/High score breakdown.
6. **Step 5**: View **Resolution Desk** where `WO-3004` is assigned to the Roads & Surface Engineering Dept. with checklist and SLA deadline.
7. **Step 6**: Record the sample resolution (`Resolved` status + field notes).
8. **Step 7**: Open **CIVIC MEMORY** to inspect the recurrence link between the new crossing repair, historical record `HIST-901`, and Ward 14 drainage signals.
9. **Step 8**: Open **CIVIC VOICE** to review citizen verification feedback and the Governance Gap Report.

---

## Setup & Verification

```bash
npm install
npm run dev        # Runs Express + Vite on http://localhost:3000
npm run lint       # TypeScript verification
npm run build      # Production frontend bundle
npx tsx --test src/domain/engine.test.ts
```

---

## Implemented Features vs. Simulated Data vs. Future Integrations

- **Implemented in this Prototype**: Full client/server architecture, deterministic duplicate detection, risk scoring, work-order orchestration, recurrence linking, governance-gap calculation, local persistence, unit tests, and optional server-side Gemini summarization (`GEMINI_API_KEY`).
- **Simulated Demo Data**: All citizen reports, ward localities (`Vidyanagar School Crossing, Ward 14`, `Kaveri Market Road, Ward 08`, etc.), historical records, officer rosters, and the 90-incident department feedback dataset are fictional illustrative demo records.
- **Future Municipal Integrations**: Live municipal 311/helpline ingestion webhooks, GIS ward polygon boundaries, field crew mobile GPS check-ins, and PostgreSQL/Cloud SQL persistence.
