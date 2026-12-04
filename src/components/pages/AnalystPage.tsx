import React, { useState } from 'react';
import {
  AlertCircle,
  Bot,
  CheckCircle2,
  Send,
  Sparkles,
} from 'lucide-react';
import type {
  AiAnalysisResponse,
  EnergySummary,
  FacilitySettings,
} from '../../types/energy';
import { analyzeEnergyWithGemini, type ChatHistoryTurn } from '../../services/aiService';
import { generateDeterministicFallbackAnalysis } from '../../utils/calculations';
import { formatKwh, formatNaira, formatNumber } from '../../utils/formatting';

interface AnalystPageProps {
  summary: EnergySummary;
  settings: FacilitySettings;
  aiConfigured: boolean;
}

interface AnalystMessage {
  id: string;
  role: 'user' | 'assistant';
  question?: string;
  response?: AiAnalysisResponse;
  errorNote?: string;
  createdAt: string;
}

const SUGGESTED_QUESTIONS = [
  'Why did our energy expenditure increase this week?',
  'Which energy source costs us the most?',
  'What percentage of our energy comes from solar?',
  'How much did we spend on generator fuel this month?',
  'Which days recorded the highest energy consumption?',
  'What operational improvements could reduce our energy costs?',
  'Summarize our energy performance this week.',
];

export function AnalystPage({ summary, settings, aiConfigured }: AnalystPageProps) {
  const [questionInput, setQuestionInput] = useState('');
  const [messages, setMessages] = useState<AnalystMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const submitQuestion = async (rawQuestion: string) => {
    const trimmed = rawQuestion.trim();
    if (!trimmed || isLoading) return;

    const userMsg: AnalystMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      question: trimmed,
      createdAt: new Date().toISOString(),
    };

    const historyPayload: ChatHistoryTurn[] = messages.slice(-6).map((m) => ({
      role: m.role,
      text: m.role === 'user' ? m.question ?? '' : m.response?.answer ?? '',
    }));

    setMessages((prev) => [...prev, userMsg]);
    setQuestionInput('');
    setIsLoading(true);

    try {
      const response = await analyzeEnergyWithGemini({
        question: trimmed,
        facilityName: settings.facilityName,
        summary,
        history: historyPayload,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          role: 'assistant',
          response,
          createdAt: new Date().toISOString(),
        },
      ]);
    } catch (err) {
      const errMessage =
        err instanceof Error ? err.message : 'Gemini AI service temporarily unavailable.';
      const fallback = generateDeterministicFallbackAnalysis(trimmed, summary);
      setMessages((prev) => [
        ...prev,
        {
          id: `fallback-${Date.now()}`,
          role: 'assistant',
          response: fallback,
          errorNote: errMessage,
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
      {/* Main Conversational Analyst Workspace */}
      <div className="flex flex-col rounded-lg border border-[#E4E6E0] bg-white xl:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E6E0] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#14532D] text-[#A3E635]">
              <Bot className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-base font-semibold text-[#111827]">
                Gemini Energy Analyst
              </h2>
              <p className="text-xs text-[#525866]">
                Grounded strictly in your active {summary.recordCount} facility records ({summary.dateRangeLabel}).
              </p>
            </div>
          </div>

          <span className="font-mono text-[11px] text-[#525866]">
            {aiConfigured ? 'Server AI Ready' : 'Deterministic Fallback Mode'}
          </span>
        </div>

        {/* Conversation Feed */}
        <div className="min-h-[420px] max-h-[600px] space-y-5 overflow-y-auto p-5">
          {messages.length === 0 ? (
            <div className="space-y-5">
              <div className="rounded-md border border-[#E4E6E0] bg-[#F7F7F4] p-4">
                <p className="text-sm font-medium text-[#111827]">
                  Ask analytical questions about facility power mix, fuel spend, or cost anomalies.
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#525866]">
                  PowerPulse calculates all kWh, Naira, and percentage totals deterministically before
                  sending structured telemetry to Google Gemini, ensuring zero fabricated metrics.
                </p>
              </div>

              <div>
                <p className="mb-2.5 text-xs font-semibold text-[#525866]">
                  Recommended Operational Prompts
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {SUGGESTED_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => submitQuestion(q)}
                      className="rounded-md border border-[#E4E6E0] bg-white px-3.5 py-2.5 text-left text-xs font-medium text-[#111827] hover:border-[#14532D] hover:bg-[#F7F7F4] transition-colors"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              if (msg.role === 'user') {
                return (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-xl rounded-lg bg-[#14171A] px-4 py-2.5 text-xs leading-relaxed text-white">
                      {msg.question}
                    </div>
                  </div>
                );
              }

              const res = msg.response!;
              return (
                <div
                  key={msg.id}
                  className="space-y-3 rounded-lg border border-[#E4E6E0] bg-[#F7F7F4] p-4"
                >
                  {msg.errorNote && (
                    <div className="flex items-start gap-2 rounded-md border border-[#FDE68A] bg-[#FFFBEB] p-2.5 text-xs text-[#92400E]">
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{msg.errorNote}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-[11px] text-[#525866]">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#14532D]">
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {res.isFallback
                          ? 'Deterministic Fallback Summary'
                          : `Gemini Energy Analysis (${res.modelUsed})`}
                      </span>
                    </span>
                  </div>

                  <p className="text-sm leading-relaxed text-[#111827]">{res.answer}</p>

                  {res.keyFindings.length > 0 && (
                    <div className="border-t border-[#E4E6E0] pt-3">
                      <p className="text-xs font-semibold text-[#111827]">
                        Recorded Measurements & Key Findings
                      </p>
                      <ul className="mt-1.5 space-y-1 text-xs text-[#374151]">
                        {res.keyFindings.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#14532D]" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {res.recommendations.length > 0 && (
                    <div className="border-t border-[#E4E6E0] pt-3">
                      <p className="text-xs font-semibold text-[#111827]">
                        Operational Recommendations
                      </p>
                      <ul className="mt-1.5 space-y-1 text-xs text-[#374151]">
                        {res.recommendations.map((rec, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#14532D]" />
                            <span>{rec}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {res.dataCaveats.length > 0 && (
                    <div className="border-t border-[#E4E6E0] pt-2.5 text-[11px] text-[#525866]">
                      <span className="font-medium">Data Scope & Caveats: </span>
                      {res.dataCaveats.join(' ')}
                    </div>
                  )}
                </div>
              );
            })
          )}

          {isLoading && (
            <div className="rounded-lg border border-[#E4E6E0] bg-[#F7F7F4] p-4 text-xs text-[#525866]">
              Analyzing {summary.recordCount} deterministic telemetry records with Gemini AI...
            </div>
          )}
        </div>

        {/* Prompt Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitQuestion(questionInput);
          }}
          className="border-t border-[#E4E6E0] p-4"
        >
          <div className="flex items-center gap-2.5">
            <input
              type="text"
              aria-label="Ask Gemini Energy Analyst a question"
              placeholder="Ask about cost drivers, generator fuel spend, solar share, or peak days..."
              value={questionInput}
              onChange={(e) => setQuestionInput(e.target.value)}
              disabled={isLoading}
              className="h-10 flex-1 rounded-md border border-[#E4E6E0] bg-white px-3.5 text-xs text-[#111827] placeholder:text-[#6B7280] focus:border-[#14532D] focus:outline-none focus:ring-2 focus:ring-[#14532D]/20"
            />
            <button
              type="submit"
              disabled={isLoading || !questionInput.trim()}
              className="inline-flex h-10 items-center gap-1.5 rounded-md bg-[#14532D] px-4 text-xs font-medium text-white hover:bg-[#166534] disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Analyze</span>
            </button>
          </div>
        </form>
      </div>

      {/* Grounded Context Rail */}
      <aside className="space-y-4 rounded-lg border border-[#E4E6E0] bg-white p-5 xl:col-span-4">
        <div className="border-b border-[#F0F1EC] pb-3">
          <h3 className="font-display text-sm font-semibold text-[#111827]">
            Active Grounding Context
          </h3>
          <p className="mt-0.5 text-xs text-[#525866]">
            Exact calculated figures passed to Gemini for this session.
          </p>
        </div>

        <dl className="space-y-2.5 text-xs">
          <div className="flex items-center justify-between">
            <dt className="text-[#525866]">Date Window</dt>
            <dd className="font-medium text-[#111827]">{summary.dateRangeLabel}</dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-[#525866]">Records in Scope</dt>
            <dd className="font-mono font-semibold text-[#111827] tabular-nums">
              {summary.recordCount}
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-[#525866]">Total Consumption</dt>
            <dd className="font-mono font-semibold text-[#111827] tabular-nums">
              {formatKwh(summary.totalConsumptionKwh)}
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-[#525866]">Total Expenditure</dt>
            <dd className="font-mono font-semibold text-[#111827] tabular-nums">
              {formatNaira(summary.totalExpenditureNgn)}
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-[#525866]">Blended Unit Cost</dt>
            <dd className="font-mono font-semibold text-[#111827] tabular-nums">
              {summary.blendedCostPerKwh !== null
                ? `${formatNaira(summary.blendedCostPerKwh, 2)}/kWh`
                : 'Unavailable'}
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-[#525866]">Generator Runtime</dt>
            <dd className="font-mono font-semibold text-[#111827] tabular-nums">
              {formatNumber(summary.totalGeneratorHours, 1)} hrs ({formatNumber(summary.totalFuelLitres, 0)} L)
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-[#525866]">Solar PV Share</dt>
            <dd className="font-mono font-semibold text-[#14532D] tabular-nums">
              {summary.solarSharePct.toFixed(1)}%
            </dd>
          </div>
        </dl>

        {messages.length > 0 && (
          <div className="border-t border-[#F0F1EC] pt-4">
            <p className="mb-2 text-xs font-semibold text-[#525866]">Quick Follow-ups</p>
            <div className="space-y-1.5">
              {SUGGESTED_QUESTIONS.slice(0, 4).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => submitQuestion(q)}
                  disabled={isLoading}
                  className="w-full rounded border border-[#E4E6E0] px-2.5 py-1.5 text-left text-[11px] text-[#111827] hover:bg-[#F7F7F4] disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
