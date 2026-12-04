import type {
  AiAnalysisResponse,
  AiObservationsResponse,
  AiReportResponse,
  EnergySummary,
} from '../types/energy';

export interface AiHealthStatus {
  ok: boolean;
  aiConfigured: boolean;
  model: string;
}

export async function fetchAiHealth(): Promise<AiHealthStatus> {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) {
      return { ok: false, aiConfigured: false, model: 'unavailable' };
    }
    return (await res.json()) as AiHealthStatus;
  } catch {
    return { ok: false, aiConfigured: false, model: 'unavailable' };
  }
}

export interface ChatHistoryTurn {
  role: 'user' | 'assistant';
  text: string;
}

export async function analyzeEnergyWithGemini(params: {
  question: string;
  facilityName: string;
  summary: EnergySummary;
  history: ChatHistoryTurn[];
}): Promise<AiAnalysisResponse> {
  const res = await fetch('/api/ai/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      typeof payload?.error === 'string'
        ? payload.error
        : 'Gemini AI analysis service is temporarily unavailable.'
    );
  }
  return payload as AiAnalysisResponse;
}

export async function generateObservationsWithGemini(params: {
  facilityName: string;
  summary: EnergySummary;
}): Promise<AiObservationsResponse> {
  const res = await fetch('/api/ai/observations', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      typeof payload?.error === 'string'
        ? payload.error
        : 'Gemini AI observations unavailable.'
    );
  }
  return payload as AiObservationsResponse;
}

export async function generateReportWithGemini(params: {
  reportType: 'weekly' | 'monthly' | 'performance';
  facilityName: string;
  summary: EnergySummary;
}): Promise<AiReportResponse> {
  const res = await fetch('/api/ai/report', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      typeof payload?.error === 'string'
        ? payload.error
        : 'Gemini AI report generation unavailable.'
    );
  }
  return payload as AiReportResponse;
}
