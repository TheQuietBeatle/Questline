import { useState } from 'react';
import { BookmarkPlus, Check, Copy, RefreshCw, Send, Sparkles, Trash2 } from 'lucide-react';
import { askQuestAdvisor } from '../lib/aiClient';
import type {
  AiAskResponse,
  AiBriefingResponse,
  AiInsight,
  WorkspaceData,
} from '../types';
import { ImageTranscribePicker } from './ImageTranscribePicker';
import {
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
  Panel,
  PanelHeader,
} from './StitchUi';

const QUICK_PROMPTS = [
  'Summarize everything coming up in the next 14 days',
  'What LARP gear should I pack or fix first?',
  'Build a study plan balancing my classes, cert, and weekend event',
  'Which book matches my active character best?',
];

export function AdvisorView({
  data,
  briefing,
  briefingLoading,
  briefingError,
  onGenerateBriefing,
  onSaveInsight,
  onDeleteInsight,
}: {
  data: WorkspaceData;
  briefing: AiBriefingResponse | null;
  briefingLoading: boolean;
  briefingError: string;
  onGenerateBriefing: (focus?: string) => void;
  onSaveInsight: (title: string, summaryText: string, items: string[], kind: AiInsight['kind']) => Promise<void>;
  onDeleteInsight: (insight: AiInsight) => void;
}) {
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState('');
  const [latestAnswer, setLatestAnswer] = useState<AiAskResponse | null>(null);

  const [transcript, setTranscript] = useState('');
  const [transcriptTitle, setTranscriptTitle] = useState('File transcription');
  const [copiedTranscript, setCopiedTranscript] = useState(false);
  const [savingTranscript, setSavingTranscript] = useState(false);
  const [transcriptNotice, setTranscriptNotice] = useState('');

  const handleCopyTranscript = async () => {
    if (!transcript.trim()) return;
    try {
      await navigator.clipboard.writeText(transcript);
      setCopiedTranscript(true);
      setTranscriptNotice('Copied transcription to clipboard.');
      window.setTimeout(() => setCopiedTranscript(false), 1800);
    } catch {
      setTranscriptNotice('Could not access clipboard. Select the text manually to copy.');
    }
  };

  const handleSaveTranscript = async () => {
    const clean = transcript.trim();
    if (!clean) return;
    setSavingTranscript(true);
    setTranscriptNotice('');
    try {
      const title = (transcriptTitle.trim() || 'File transcription').slice(0, 140);
      const body = clean.slice(0, 4000);
      await onSaveInsight(title, body, [], 'summary');
      setTranscriptNotice(
        clean.length > 4000
          ? 'Saved first 4,000 characters to your insights list.'
          : 'Saved to your insights list.',
      );
    } catch {
      setTranscriptNotice('Could not save transcription right now.');
    } finally {
      setSavingTranscript(false);
    }
  };

  const handleAsk = async (promptOverride?: string) => {
    const q = (promptOverride ?? question).trim();
    if (!q) return;
    setAsking(true);
    setAskError('');
    try {
      const result = await askQuestAdvisor(data, q);
      setLatestAnswer(result);
      setQuestion('');
      await onSaveInsight(result.title, result.answer, result.actionItems, 'suggestions');
    } catch (err) {
      setAskError(err instanceof Error ? err.message : 'Unable to reach AI advisor.');
    } finally {
      setAsking(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#111827] tracking-[-0.02em]">
            AI Quest Advisor
          </h1>
          <p className="text-sm text-[#525B6B] mt-1">
            Gemini-powered summaries, kit prep checks, and study planning drawn directly from your tracker.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onGenerateBriefing('upcoming 30-day balance')}
          disabled={briefingLoading}
          className={btnPrimaryCls}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${briefingLoading ? 'animate-spin' : ''}`} />
          <span>{briefingLoading ? 'Summarizing...' : 'Refresh quest briefing'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Ask panel */}
          <Panel>
            <PanelHeader
              title="Ask a planning question"
              meta="Responses save automatically to your briefing history"
            />
            <div className="p-5 space-y-4">
              <div className="flex flex-wrap gap-2">
                {QUICK_PROMPTS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    disabled={asking}
                    onClick={() => handleAsk(p)}
                    className="px-3 py-1.5 text-xs text-[#374151] bg-[#F5F6F8] hover:bg-[#EFF6FF] hover:text-[#1D4ED8] border border-[#E2E6EC] rounded-lg transition-colors text-left"
                  >
                    {p}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleAsk();
                }}
                className="flex flex-col sm:flex-row gap-2.5"
              >
                <input
                  type="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Ask about deadlines, packing priorities, reading order, or event prep..."
                  className={inputCls}
                />
                <button
                  type="submit"
                  disabled={asking || !question.trim()}
                  className={btnPrimaryCls}
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{asking ? 'Thinking...' : 'Ask'}</span>
                </button>
              </form>

              {askError && (
                <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3.5 py-2.5">
                  {askError}
                </p>
              )}

              {latestAnswer && (
                <div className="pt-4 border-t border-dashed border-[#D6DCE5] space-y-3">
                  <h3 className="text-base font-semibold text-[#111827]">{latestAnswer.title}</h3>
                  <p className="text-sm text-[#374151] leading-relaxed whitespace-pre-wrap">
                    {latestAnswer.answer}
                  </p>
                  {latestAnswer.actionItems.length > 0 && (
                    <div>
                      <div className="text-xs font-semibold text-[#111827] mb-1.5">
                        Recommended next steps
                      </div>
                      <ul className="space-y-1.5 text-xs text-[#374151]">
                        {latestAnswer.actionItems.map((item, idx) => (
                          <li key={idx}>
                            <span className="font-mono text-[#1D4ED8] mr-2">{idx + 1}.</span>
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          </Panel>

          {/* Image transcription panel */}
          <Panel>
            <PanelHeader
              title="Transcribe an image or PDF"
              meta="Upload screenshots, PDFs, notes, syllabi, or whiteboards"
            />
            <div className="p-5 space-y-4">
              <ImageTranscribePicker
                mode="verbatim"
                maxFiles={5}
                autoClearOnSuccess
                onTranscribed={(text) => {
                  setTranscript((prev) => (prev.trim() ? `${prev.trim()}\n\n${text}` : text));
                  setTranscriptNotice('');
                }}
              />

              {transcript && (
                <div className="pt-4 border-t border-dashed border-[#D6DCE5] space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <input
                      type="text"
                      value={transcriptTitle}
                      onChange={(e) => setTranscriptTitle(e.target.value)}
                      placeholder="Title for saving..."
                      aria-label="Transcription title"
                      className={`${inputCls} py-1.5 text-xs sm:max-w-xs`}
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleCopyTranscript()}
                        className={btnSecondaryCls}
                      >
                        {copiedTranscript ? (
                          <Check className="w-3.5 h-3.5 text-emerald-700" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedTranscript ? 'Copied' : 'Copy'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setQuestion(`Summarize and pull action items from this note:\n\n${transcript.slice(0, 600)}`);
                          setTranscriptNotice('Inserted into the question box above.');
                        }}
                        className={btnSecondaryCls}
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Ask about it</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleSaveTranscript()}
                        disabled={savingTranscript}
                        className={btnPrimaryCls}
                      >
                        <BookmarkPlus className="w-3.5 h-3.5" />
                        <span>{savingTranscript ? 'Saving...' : 'Save insight'}</span>
                      </button>
                    </div>
                  </div>
                  <textarea
                    value={transcript}
                    onChange={(e) => setTranscript(e.target.value)}
                    aria-label="Transcribed text"
                    className={`${inputCls} min-h-[160px] text-xs leading-relaxed font-mono`}
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[#6B7280]">
                      {transcriptNotice || `${transcript.length.toLocaleString()} characters`}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setTranscript('');
                        setTranscriptNotice('');
                      }}
                      className="text-xs font-medium text-[#6B7280] hover:text-rose-700"
                    >
                      Clear text
                    </button>
                  </div>
                </div>
              )}
            </div>
          </Panel>

          {/* Latest briefing card */}
          <Panel>
            <PanelHeader
              title="Full workspace briefing"
              meta="Synthesized across all 6 tracker sections"
              action={
                <button
                  type="button"
                  onClick={() => onGenerateBriefing()}
                  disabled={briefingLoading}
                  className={btnSecondaryCls}
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  <span>{briefing ? 'Regenerate' : 'Generate'}</span>
                </button>
              }
            />
            <div className="p-5">
              {briefingError && (
                <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3.5 py-2.5 mb-3">
                  {briefingError}
                </p>
              )}
              {!briefing && !briefingLoading && (
                <p className="text-sm text-[#6B7280]">
                  Click Generate to receive a structured summary of your active quests, upcoming deadlines, gear gaps, and study goals.
                </p>
              )}
              {briefingLoading && (
                <div className="space-y-3 animate-pulse">
                  <div className="h-4 bg-[#EEF1F5] rounded w-1/2" />
                  <div className="h-3 bg-[#EEF1F5] rounded w-full" />
                  <div className="h-3 bg-[#EEF1F5] rounded w-4/5" />
                </div>
              )}
              {briefing && !briefingLoading && (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-lg font-semibold text-[#111827]">{briefing.headline}</h3>
                    <p className="text-sm text-[#374151] mt-1 leading-relaxed">{briefing.summary}</p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-dashed border-[#D6DCE5]">
                    <div>
                      <div className="text-xs font-semibold text-[#111827] mb-2">Priorities</div>
                      <ul className="space-y-1.5 text-xs text-[#374151]">
                        {briefing.priorities.map((p, i) => (
                          <li key={i}>
                            <span className="font-mono text-[#6B7280] mr-1.5">{i + 1}.</span>
                            {p}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-[#111827] mb-2">Suggestions</div>
                      <ul className="space-y-1.5 text-xs text-[#374151]">
                        {briefing.suggestions.map((s, i) => (
                          <li key={i}>
                            <span className="text-[#1D4ED8] mr-1.5">·</span>
                            {s}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-dashed border-[#D6DCE5] text-xs">
                    <div>
                      <span className="font-semibold text-[#111827]">LARP prep: </span>
                      <span className="text-[#525B6B]">{briefing.larpPrepTip}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-[#111827]">Study balance: </span>
                      <span className="text-[#525B6B]">{briefing.studyBalanceTip}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </Panel>
        </div>

        {/* Saved history */}
        <Panel className="lg:col-span-5">
          <PanelHeader
            title="Saved insights"
            meta={`${data.aiInsights.length} saved notes`}
          />
          <div className="divide-y divide-[#F0F2F5]">
            {data.aiInsights.length === 0 ? (
              <div className="p-5 text-xs text-[#6B7280]">
                Generated briefings and answered questions are saved here for quick reference before events or exams.
              </div>
            ) : (
              data.aiInsights.map((insight) => (
                <div key={insight.id} className="p-5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[11px] text-[#6B7280] capitalize">{insight.kind}</div>
                      <h4 className="text-sm font-semibold text-[#111827] mt-0.5">
                        {insight.title}
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteInsight(insight)}
                      aria-label={`Delete ${insight.title}`}
                      className="p-1.5 text-[#6B7280] hover:text-rose-700 hover:bg-rose-50 rounded-md shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-xs text-[#525B6B] leading-relaxed">{insight.summaryText}</p>
                  {insight.items.length > 0 && (
                    <ul className="space-y-1 text-xs text-[#374151] pt-1">
                      {insight.items.slice(0, 4).map((it, idx) => (
                        <li key={idx}>
                          <span className="text-[#1D4ED8] mr-1.5">·</span>
                          {it}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))
            )}
          </div>
        </Panel>
      </div>
    </div>
  );
}
