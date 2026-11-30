import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

type AssistTask =
  | 'summarize_signal'
  | 'explain_fusion'
  | 'explain_risk'
  | 'draft_work_order'
  | 'summarize_recurrence'
  | 'governance_gap_report';

function buildDeterministicAssist(task: AssistTask, payload: Record<string, unknown>): string {
  switch (task) {
    case 'summarize_signal': {
      const title = String(payload.title ?? 'Civic Signal');
      const category = String(payload.category ?? 'General');
      const locality = String(payload.locality ?? 'Unspecified locality');
      const urgency = String(payload.urgency ?? 'Medium');
      const description = String(payload.description ?? '');
      return [
        `Structured Signal Brief (${category})`,
        `Summary: ${title} reported at ${locality} with ${urgency} citizen urgency.`,
        `Observed Context: ${description || 'No additional narrative provided.'}`,
        `Suggested Intake Action: Screen against open incidents in ${locality} within the past 72 hours before routing to department dispatch.`,
      ].join('\n');
    }
    case 'explain_fusion': {
      const groupTitle = String(payload.suggestedTitle ?? 'Consolidated Incident');
      const reportCount = Number(payload.reportCount ?? 0);
      const confidence = Number(payload.confidence ?? 0);
      const locality = String(payload.locality ?? 'target corridor');
      const evidence = Array.isArray(payload.matchingEvidence)
        ? payload.matchingEvidence.map((item) => `- ${String(item)}`).join('\n')
        : '- Shared locality and overlapping issue keywords';
      return [
        `Consolidation Assessment (${confidence}% deterministic match across ${reportCount} signals)`,
        `Proposed Incident: ${groupTitle} (${locality})`,
        `Corroborating Evidence:\n${evidence}`,
        `Governance Note: Merging preserves all ${reportCount} original Citizen Report IDs in the audit log and requires explicit human approval.`,
      ].join('\n');
    }
    case 'explain_risk': {
      const title = String(payload.title ?? 'Incident');
      const score = Number(payload.score ?? 0);
      const priority = String(payload.priority ?? 'Medium');
      const department = String(payload.recommendedDepartment ?? 'Municipal Operations');
      const responseTime = String(payload.suggestedResponseTime ?? '72 hours');
      const reasons = Array.isArray(payload.reasons)
        ? payload.reasons.map((r) => `- ${String(r)}`).join('\n')
        : '- Weighted category, urgency, and corroboration factors';
      return [
        `Explainable Risk Briefing: ${title}`,
        `Deterministic Risk Score: ${score}/100 (${priority} Priority) · Target SLA: ${responseTime}`,
        `Recommended Department: ${department}`,
        `Scoring Drivers (strictly from supplied report data):\n${reasons}`,
      ].join('\n');
    }
    case 'draft_work_order': {
      const incidentId = String(payload.incidentId ?? 'INC-0000');
      const title = String(payload.title ?? 'Field Remediation');
      const locality = String(payload.locality ?? 'Assigned Zone');
      const department = String(payload.department ?? 'Public Works');
      const priority = String(payload.priority ?? 'High');
      return [
        `Draft Field Dispatch Brief — ${incidentId}`,
        `Scope: Inspect and remediate "${title}" at ${locality}.`,
        `Assigned Unit: ${department} (${priority} priority queue).`,
        `Pre-Closure Verification: Capture geo-tagged post-repair evidence and confirm surface/drainage safety before transitioning status to Resolved.`,
      ].join('\n');
    }
    case 'summarize_recurrence': {
      const locality = String(payload.locality ?? 'Target Corridor');
      const primaryCategory = String(payload.primaryCategory ?? 'Infrastructure');
      const linkedCount = Number(payload.linkedCount ?? 0);
      const crossCategory = String(payload.crossCategory ?? '');
      return [
        `CIVIC MEMORY Pattern Digest — ${locality}`,
        `Status: Possible recurring pattern — investigation recommended.`,
        `Observation: ${linkedCount} linked historical and active records in ${primaryCategory}${crossCategory ? ` alongside nearby ${crossCategory} reports` : ''}.`,
        `Recommended Next Step: Schedule joint root-cause field inspection to test whether sub-surface or drainage factors are contributing (root cause not yet verified).`,
      ].join('\n');
    }
    case 'governance_gap_report': {
      const resolved = Number(payload.officiallyResolved ?? 0);
      const confirmed = Number(payload.citizenConfirmed ?? 0);
      const partial = Number(payload.partiallyResolved ?? 0);
      const unresolved = Number(payload.citizenUnresolved ?? 0);
      const gapCount = partial + unresolved;
      return [
        `CIVIC VOICE Governance Gap Report (Illustrative Sample + Live Feedback)`,
        `Closure Gap Summary: Out of ${resolved} officially resolved cases with feedback, ${confirmed} were confirmed fixed, while ${gapCount} (${partial} partial, ${unresolved} unresolved) indicate incomplete resolution from the citizen perspective.`,
        `Interpretation Boundary: Missing citizen feedback is not treated as dissatisfaction, and feedback alone does not establish misconduct.`,
        `Recommended Action: Trigger independent quality verification on departments and corridors showing repeated partial or unresolved feedback, and reopen verified incomplete cases.`,
      ].join('\n');
    }
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  app.post('/api/ai/assist', async (req, res) => {
    const { task, payload } = (req.body ?? {}) as {
      task?: AssistTask;
      payload?: Record<string, unknown>;
    };

    const validTasks: AssistTask[] = [
      'summarize_signal',
      'explain_fusion',
      'explain_risk',
      'draft_work_order',
      'summarize_recurrence',
      'governance_gap_report',
    ];

    if (!task || !validTasks.includes(task) || !payload || typeof payload !== 'object') {
      res.status(400).json({ error: 'Invalid AI assist request payload.' });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.json({
        mode: 'deterministic',
        model: 'local-deterministic',
        content: buildDeterministicAssist(task, payload),
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const systemInstruction = [
        'You are the civic operations analytical assistant inside NAGARIK OS.',
        'Provide concise, clear, neutral, government-grade operational guidance in plain text (4-6 short lines).',
        'Strictly use ONLY facts provided in the JSON payload.',
        'NEVER invent schools, hospitals, population figures, geographic distances, or proven root causes.',
        'For recurrence insights, explicitly state that a pattern is suspected and investigation is recommended rather than proven.',
        'For governance gap reports, explicitly note that missing feedback is not dissatisfaction and feedback alone does not prove misconduct.',
      ].join(' ');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Task: ${task}\nSupplied Context JSON:\n${JSON.stringify(payload, null, 2)}`,
        config: {
          systemInstruction,
        },
      });

      const text = response.text?.trim();
      if (!text) {
        throw new Error('Empty response received from Gemini API.');
      }

      res.json({
        mode: 'gemini',
        model: 'gemini-4-hydrogen',
        content: text,
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Gemini request failed';
      res.status(200).json({
        mode: 'deterministic',
        model: 'local-deterministic',
        upstreamError: errorMessage,
        content: buildDeterministicAssist(task, payload),
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NAGARIK OS server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start NAGARIK OS server:', err);
  process.exit(1);
});
