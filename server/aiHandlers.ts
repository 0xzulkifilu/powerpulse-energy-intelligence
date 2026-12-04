import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

export const GEMINI_MODEL = 'gemini-4-hydrogen';

export interface HandlerResult {
  status: number;
  body: Record<string, unknown>;
}

export function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function buildCompactContext(facilityName: string, summary: Record<string, unknown>): string {
  const safePayload = {
    facilityName,
    dateRangeLabel: summary.dateRangeLabel,
    recordCount: summary.recordCount,
    currency: 'NGN (₦)',
    metrics: {
      totalConsumptionKwh: summary.totalConsumptionKwh,
      primarySourceEnergyKwh: summary.primarySourceEnergyKwh,
      batteryDischargedKwh: summary.batteryDischargedKwh,
      batteryChargedKwh: summary.batteryChargedKwh,
      totalExpenditureNgn: summary.totalExpenditureNgn,
      blendedCostPerKwhNgn: summary.blendedCostPerKwh,
      totalGeneratorHours: summary.totalGeneratorHours,
      totalFuelLitres: summary.totalFuelLitres,
      fuelEfficiencyKwhPerLitre: summary.fuelEfficiencyKwhPerLitre,
      solarSharePct: summary.solarSharePct,
      generatorCostSharePct: summary.generatorCostSharePct,
    },
    sourceBreakdown: summary.sourceBreakdown,
    buildingBreakdown: summary.buildingBreakdown,
    dailySeries: summary.dailySeries,
    comparisonWithPriorPeriod: summary.comparison,
    detectedAnomalies: summary.anomalies,
  };
  return JSON.stringify(safePayload, null, 2);
}

const GROUNDING_SYSTEM_INSTRUCTION = `You are PowerPulse Energy Analyst, a senior industrial energy auditor and facility operations advisor specializing in Nigerian commercial, university, and multi-source microgrid operations (Grid, Diesel/Petrol Generators, Solar PV, and Battery Storage).

STRICT DATA INTEGRITY RULES:
1. Base EVERY numerical figure (kWh, Naira ₦, percentages, hours, litres, dates, building names) strictly on the provided JSON telemetry context.
2. NEVER invent, extrapolate, or fabricate consumption values, costs, tariffs, or percentages not present in the JSON context.
3. Explicitly distinguish between:
   - Recorded measurements & deterministic calculations from the database
   - Operational estimates or engineering recommendations
4. If the requested metric or date window has 0 records or null/unavailable values, state that limitation clearly and honestly.
5. Never double-count battery discharge as primary generation; treat battery discharge as stored energy delivered to load.
6. Format Nigerian Naira using the ₦ symbol and clear commas. Keep tone executive, precise, concise, and free of fluff.`;

export function getHealthPayload(): HandlerResult {
  const ai = getAiClient();
  return {
    status: 200,
    body: {
      ok: true,
      aiConfigured: ai !== null,
      model: GEMINI_MODEL,
    },
  };
}

export async function handleAnalyzeRequest(payload: unknown): Promise<HandlerResult> {
  const { question, facilityName, summary, history } = (payload ?? {}) as Record<string, unknown>;
  if (typeof question !== 'string' || question.trim().length < 2 || question.trim().length > 1000) {
    return {
      status: 400,
      body: { error: 'Please provide a valid analysis question (2-1000 characters).' },
    };
  }
  if (!summary || typeof summary !== 'object') {
    return {
      status: 400,
      body: { error: 'Structured energy summary context is required.' },
    };
  }

  const ai = getAiClient();
  if (!ai) {
    return {
      status: 503,
      body: {
        error: 'GEMINI_API_KEY is not configured on the server.',
        code: 'AI_UNCONFIGURED',
      },
    };
  }

  const safeFacility =
    typeof facilityName === 'string' && facilityName.trim()
      ? facilityName.trim().slice(0, 120)
      : 'PowerPulse Facility';

  const recentHistory = Array.isArray(history)
    ? history
        .slice(-6)
        .filter(
          (turn): turn is { role: string; text: string } =>
            Boolean(turn && typeof turn.role === 'string' && typeof turn.text === 'string')
        )
        .map(
          (turn) =>
            `${turn.role === 'user' ? 'Facility Manager' : 'Analyst'}: ${turn.text.slice(0, 500)}`
        )
        .join('\n')
    : '';

  const prompt = [
    'STRUCTURED TELEMETRY CONTEXT (DETERMINISTIC DATABASE CALCULATIONS):',
    buildCompactContext(safeFacility, summary as Record<string, unknown>),
    recentHistory ? `\nRECENT CONVERSATION:\n${recentHistory}` : '',
    `\nFACILITY MANAGER QUESTION:\n${question.trim()}`,
    '\nRespond with a clear analytical answer grounded strictly in the JSON context, key numerical findings, actionable operational recommendations, and any data caveats.',
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        systemInstruction: GROUNDING_SYSTEM_INSTRUCTION,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            answer: {
              type: Type.STRING,
              description:
                'Direct, well-structured analytical response citing exact recorded figures from context.',
            },
            keyFindings: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '2 to 4 concise bullet findings quoting recorded measurements.',
            },
            recommendations: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '2 to 4 practical engineering or operational recommendations.',
            },
            dataCaveats: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description:
                'Any missing data notices or boundary notes distinguishing records from estimates.',
            },
          },
          required: ['answer', 'keyFindings', 'recommendations', 'dataCaveats'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim()) as {
      answer?: string;
      keyFindings?: string[];
      recommendations?: string[];
      dataCaveats?: string[];
    };

    return {
      status: 200,
      body: {
        answer: parsed.answer ?? 'Unable to generate structured response.',
        keyFindings: Array.isArray(parsed.keyFindings) ? parsed.keyFindings : [],
        recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
        dataCaveats: Array.isArray(parsed.dataCaveats) ? parsed.dataCaveats : [],
        modelUsed: GEMINI_MODEL,
        isFallback: false,
      },
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Upstream Gemini request failed.';
    const status = message.includes('429') || message.includes('RESOURCE_EXHAUSTED') ? 429 : 502;
    return {
      status,
      body: {
        error:
          'Gemini AI analysis is temporarily unavailable. Deterministic fallback metrics remain active.',
        detail: message,
      },
    };
  }
}

export async function handleObservationsRequest(payload: unknown): Promise<HandlerResult> {
  const { facilityName, summary } = (payload ?? {}) as Record<string, unknown>;
  if (!summary || typeof summary !== 'object') {
    return {
      status: 400,
      body: { error: 'Structured energy summary context is required.' },
    };
  }

  const ai = getAiClient();
  if (!ai) {
    return {
      status: 503,
      body: {
        error: 'GEMINI_API_KEY is not configured on the server.',
        code: 'AI_UNCONFIGURED',
      },
    };
  }

  const safeFacility =
    typeof facilityName === 'string' && facilityName.trim()
      ? facilityName.trim().slice(0, 120)
      : 'PowerPulse Facility';

  const prompt = [
    'Analyze the deterministic facility energy telemetry below and produce 3 to 4 crisp executive operational observations.',
    buildCompactContext(safeFacility, summary as Record<string, unknown>),
  ].join('\n\n');

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        systemInstruction: GROUNDING_SYSTEM_INSTRUCTION,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            observations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  category: {
                    type: Type.STRING,
                    description: 'One of: cost, efficiency, renewable, anomaly',
                  },
                  title: { type: Type.STRING },
                  detail: { type: Type.STRING },
                  impact: { type: Type.STRING },
                },
                required: ['category', 'title', 'detail', 'impact'],
              },
            },
          },
          required: ['observations'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim()) as {
      observations?: Array<{ category?: string; title?: string; detail?: string; impact?: string }>;
    };

    const normalized = (parsed.observations ?? []).slice(0, 4).map((item) => ({
      category:
        item.category === 'cost' ||
        item.category === 'efficiency' ||
        item.category === 'renewable' ||
        item.category === 'anomaly'
          ? item.category
          : 'cost',
      title: item.title ?? 'Operational Observation',
      detail: item.detail ?? '',
      impact: item.impact ?? '',
    }));

    return {
      status: 200,
      body: {
        observations: normalized,
        modelUsed: GEMINI_MODEL,
        isFallback: false,
      },
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Upstream Gemini request failed.';
    return {
      status: 502,
      body: {
        error: 'Unable to refresh AI observations right now.',
        detail: message,
      },
    };
  }
}

export async function handleReportRequest(payload: unknown): Promise<HandlerResult> {
  const { reportType, facilityName, summary } = (payload ?? {}) as Record<string, unknown>;
  if (reportType !== 'weekly' && reportType !== 'monthly' && reportType !== 'performance') {
    return {
      status: 400,
      body: { error: 'Invalid reportType.' },
    };
  }
  if (!summary || typeof summary !== 'object') {
    return {
      status: 400,
      body: { error: 'Structured energy summary context is required.' },
    };
  }

  const ai = getAiClient();
  if (!ai) {
    return {
      status: 503,
      body: {
        error: 'GEMINI_API_KEY is not configured on the server.',
        code: 'AI_UNCONFIGURED',
      },
    };
  }

  const safeFacility =
    typeof facilityName === 'string' && facilityName.trim()
      ? facilityName.trim().slice(0, 120)
      : 'PowerPulse Facility';

  const prompt = [
    `Generate a formal ${reportType} executive energy report for ${safeFacility}.`,
    'Ground every metric strictly in the JSON telemetry context below.',
    buildCompactContext(safeFacility, summary as Record<string, unknown>),
  ].join('\n\n');

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        systemInstruction: GROUNDING_SYSTEM_INSTRUCTION,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reportTitle: { type: Type.STRING },
            executiveSummary: { type: Type.STRING },
            costDriversAnalysis: { type: Type.STRING },
            generatorAndFuelAssessment: { type: Type.STRING },
            solarAndStorageAssessment: { type: Type.STRING },
            recommendations: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            dataIntegrityNotes: { type: Type.STRING },
          },
          required: [
            'reportTitle',
            'executiveSummary',
            'costDriversAnalysis',
            'generatorAndFuelAssessment',
            'solarAndStorageAssessment',
            'recommendations',
            'dataIntegrityNotes',
          ],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim()) as Record<string, unknown>;
    return {
      status: 200,
      body: {
        reportTitle: String(parsed.reportTitle ?? `${safeFacility} Energy Report`),
        executiveSummary: String(parsed.executiveSummary ?? ''),
        costDriversAnalysis: String(parsed.costDriversAnalysis ?? ''),
        generatorAndFuelAssessment: String(parsed.generatorAndFuelAssessment ?? ''),
        solarAndStorageAssessment: String(parsed.solarAndStorageAssessment ?? ''),
        recommendations: Array.isArray(parsed.recommendations)
          ? parsed.recommendations.map(String)
          : [],
        dataIntegrityNotes: String(parsed.dataIntegrityNotes ?? ''),
        modelUsed: GEMINI_MODEL,
        isFallback: false,
      },
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Upstream Gemini request failed.';
    return {
      status: 502,
      body: {
        error: 'Unable to generate Gemini report narrative.',
        detail: message,
      },
    };
  }
}
