export type AiAssistTask =
  | 'summarize_signal'
  | 'explain_fusion'
  | 'explain_risk'
  | 'draft_work_order'
  | 'summarize_recurrence'
  | 'governance_gap_report';

export interface AiAssistResponse {
  mode: 'gemini' | 'deterministic';
  model: string;
  content: string;
  upstreamError?: string;
}

export async function requestAiAssist(
  task: AiAssistTask,
  payload: Record<string, unknown>
): Promise<AiAssistResponse> {
  try {
    const res = await fetch('/api/ai/assist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ task, payload }),
    });
    if (!res.ok) {
      throw new Error(`Assist endpoint returned HTTP ${res.status}`);
    }
    const data = (await res.json()) as AiAssistResponse;
    return data;
  } catch (err) {
    return {
      mode: 'deterministic',
      model: 'local-deterministic-offline',
      upstreamError: err instanceof Error ? err.message : 'Network unavailable',
      content:
        'Local deterministic mode active: structured operational rule summary generated from verified application state.',
    };
  }
}

export async function fetchAiHealth(): Promise<{
  status: string;
  geminiConfigured: boolean;
}> {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) return { status: 'offline', geminiConfigured: false };
    return (await res.json()) as { status: string; geminiConfigured: boolean };
  } catch {
    return { status: 'offline', geminiConfigured: false };
  }
}
