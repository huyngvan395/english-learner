import React, { useMemo, useState } from 'react';
import {
  BookmarkCheck,
  BookmarkPlus,
  BookOpen,
  CheckCircle2,
  Eraser,
  EyeOff,
  FileText,
  HelpCircle,
  Highlighter,
  Languages,
  MapPin,
  MessageSquareText,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  ListeningPart1Question,
  ListeningPart2Question,
  ListeningPart3Set,
  ListeningPart4Set,
  ListeningSubQuestion,
  OptionKey,
  Part2OptionKey,
  ReadingPart5Question,
  ReadingPart6Passage,
  ReadingPart6Question,
  ReadingPart7Question,
  ReadingPart7Set,
  TranscriptLine,
} from '../../types';
import { useApp } from '../../context/AppContext';
import { Part1Illustration } from '../../components/Part1Illustrations';
import { ZoomableImage } from '../../components/ImageLightbox';
import { SmartAudioPlayer } from '../../components/SmartAudioPlayer';
import { ListeningAnalysisPanel } from '../listening/ListeningAnalysisPanel';
import { ReadingExplanationCard } from '../reading/ReadingExplanationCard';
import { speakText } from '../../utils/speech';
import { SegmentAudioPlayer } from './SegmentAudioPlayer';

const OPT4: OptionKey[] = ['A', 'B', 'C', 'D'];
const OPT3: Part2OptionKey[] = ['A', 'B', 'C'];

/** Compact post-submit review bar: Correct/Incorrect + chosen vs correct + on-demand Popup button */
const CompactReviewBar: React.FC<{
  correctAnswer: string;
  userAnswer?: string;
  onOpenExplanation: () => void;
  onLocateEvidence?: () => void;
}> = ({ correctAnswer, userAnswer, onOpenExplanation, onLocateEvidence }) => {
  const isCorrect = userAnswer === correctAnswer;
  return (
    <div
      data-review-strip="true"
      className="mt-3 flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-200 dark:border-slate-800 pt-3"
    >
      <div className="flex items-center gap-2 min-w-0">
        {isCorrect ? (
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
        ) : (
          <XCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
        )}
        <span
          className={`text-xs sm:text-sm font-semibold ${
            isCorrect
              ? 'text-emerald-700 dark:text-emerald-400'
              : 'text-rose-700 dark:text-rose-400'
          }`}
        >
          {isCorrect
            ? `Đúng · Đáp án ${correctAnswer}`
            : userAnswer
            ? `Sai · Bạn chọn ${userAnswer} · Đáp án đúng ${correctAnswer}`
            : `Chưa chọn · Đáp án đúng ${correctAnswer}`}
        </span>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {onLocateEvidence && (
          <button
            type="button"
            onClick={onLocateEvidence}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-500 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 transition"
          >
            <MapPin className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
            <span>Dẫn chứng</span>
          </button>
        )}
        <button
          type="button"
          onClick={onOpenExplanation}
          data-open-explanation="true"
          className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 dark:border-blue-800/70 bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-950/70 px-3 py-1.5 text-xs font-semibold text-blue-700 dark:text-blue-300 transition active:scale-[0.99]"
        >
          <FileText className="h-3.5 w-3.5" />
          <span>Xem giải thích chi tiết</span>
        </button>
      </div>
    </div>
  );
};

function getOptionStyle(
  isReview: boolean,
  isCorrect: boolean,
  isChosen: boolean
): { card: string; badge: string } {
  if (isReview) {
    if (isCorrect) {
      return {
        card: 'border-emerald-400 dark:border-emerald-700 bg-emerald-50/70 dark:bg-emerald-950/25 text-slate-900 dark:text-slate-100',
        badge: 'bg-emerald-600 text-white dark:text-white',
      };
    }
    if (isChosen) {
      return {
        card: 'border-rose-400 dark:border-rose-700 bg-rose-50/70 dark:bg-rose-950/25 text-slate-900 dark:text-slate-100',
        badge: 'bg-rose-600 text-white dark:text-white',
      };
    }
    return {
      card: 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0D1117]/60 text-slate-500 dark:text-slate-500',
      badge: 'bg-slate-200/80 dark:bg-slate-800 text-slate-500 dark:text-slate-400',
    };
  }
  if (isChosen) {
    return {
      card: 'border-blue-600 dark:border-blue-500 bg-blue-50/80 dark:bg-blue-950/30 text-slate-900 dark:text-slate-100 ring-1 ring-blue-600/20',
      badge: 'bg-blue-600 text-white dark:text-white',
    };
  }
  return {
    card: 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1117] text-slate-800 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-900/70',
    badge: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300',
  };
}

// ============================================================================
// PART 1 PHOTOGRAPH BLOCK
// ============================================================================
export const Part1QuestionBlock: React.FC<{
  item: ListeningPart1Question;
  displayNumber: number;
  selected?: OptionKey;
  onSelect: (opt: OptionKey) => void;
  showExplanation: boolean;
  onCheckSingle?: () => void;
  fullAudioUrl?: string;
  showInlineAudio?: boolean;
  onOpenExplanation?: () => void;
}> = ({
  item,
  displayNumber,
  selected,
  onSelect,
  showExplanation,
  onCheckSingle,
  fullAudioUrl,
  showInlineAudio = true,
  onOpenExplanation,
}) => {
  const [activeLineId, setActiveLineId] = useState<string | null>(null);
  const [externalPlay, setExternalPlay] = useState<{ index: number; token: number } | null>(null);

  const hasR2Audio = Boolean(fullAudioUrl);
  const hasValidSegment =
    hasR2Audio &&
    item.audioStart !== undefined &&
    item.audioEnd !== undefined &&
    item.audioEnd > item.audioStart;
  const useModalReview = Boolean(onOpenExplanation);

  const audioLines = useMemo(
    () =>
      item.transcript.map((t) => ({
        id: t.id,
        text: t.en,
        accent: t.accent,
        gender: t.voiceGender,
        startMs: t.startMs,
        endMs: t.endMs,
      })),
    [item]
  );

  const sceneLabel =
    item.sceneType === 'single-person'
      ? 'Tả 1 người'
      : item.sceneType === 'multiple-people'
      ? 'Tả nhiều người'
      : 'Tả vật / Không người';

  return (
    <div className="space-y-4">
      <article className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141923] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="text-xs font-bold tabular-nums text-blue-600 dark:text-blue-400">
              Câu {displayNumber}
            </span>
            <span className="text-xs text-slate-400 dark:text-slate-600">·</span>
            <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
              {item.title}
            </h4>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">{sceneLabel}</span>
        </div>

        {/* Practice Mode: Per-question bounded mini audio player (hidden in Full Test) */}
        {showInlineAudio && hasValidSegment && fullAudioUrl && item.audioStart !== undefined && item.audioEnd !== undefined && (
          <SegmentAudioPlayer
            audioUrl={fullAudioUrl}
            start={item.audioStart}
            end={item.audioEnd}
            label={`Câu ${displayNumber}`}
            compact
          />
        )}

        {/* Practice / Standalone Drill Mode: Per-question audio clip when test has no bounded R2 segment (NEVER shown in Full Test) */}
        {showInlineAudio && !hasValidSegment && (
          <SmartAudioPlayer
            lines={audioLines}
            audioUrl={item.audioUrl}
            label={`Audio Part 1 — Câu ${displayNumber}`}
            onActiveLineChange={(lid) => setActiveLineId(lid)}
            externalPlayLineIndex={externalPlay}
          />
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7">
            <div className="aspect-[16/10] w-full overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 flex items-center justify-center">
              {item.imageUrl ? (
                <ZoomableImage
                  src={item.imageUrl}
                  alt={item.title}
                  containerClassName="h-full w-full"
                  className="h-full w-full max-w-full object-cover"
                />
              ) : (
                <Part1Illustration illustrationKey={item.illustrationKey} />
              )}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Chọn đáp án đúng nhất
              </p>
              {!showExplanation && (
                <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                  <EyeOff className="h-3.5 w-3.5" />
                  Ẩn chữ chuẩn thi
                </span>
              )}
            </div>

            <div className="space-y-2">
              {OPT4.map((k) => {
                const chosen = selected === k;
                const isCorrect = k === item.correctAnswer;
                const st = getOptionStyle(showExplanation, isCorrect, chosen);
                return (
                  <button
                    key={k}
                    type="button"
                    disabled={showExplanation}
                    onClick={() => onSelect(k)}
                    className={`flex w-full items-start gap-3 rounded-xl border px-3.5 py-2.5 text-left transition ${st.card}`}
                  >
                    <span
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${st.badge}`}
                    >
                      {k}
                    </span>
                    <div className="flex-1 text-sm leading-snug">
                      {showExplanation && !useModalReview ? (
                        <>
                          <p className="font-medium">{item.options[k].en}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {item.options[k].vi}
                          </p>
                        </>
                      ) : (
                        <span className="text-slate-600 dark:text-slate-400">
                          {showExplanation ? `Phương án (${k})` : `Nghe mô tả (${k})`}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {!showExplanation && onCheckSingle && (
              <button
                type="button"
                disabled={!selected}
                onClick={onCheckSingle}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 py-2.5 text-sm font-semibold text-white dark:text-white transition"
              >
                <CheckCircle2 className="h-4 w-4" />
                Kiểm tra đáp án
              </button>
            )}
          </div>
        </div>

        {showExplanation && useModalReview && onOpenExplanation && (
          <CompactReviewBar
            correctAnswer={item.correctAnswer}
            userAnswer={selected}
            onOpenExplanation={onOpenExplanation}
          />
        )}
      </article>

      {showExplanation && !useModalReview && (
        <ListeningAnalysisPanel
          questionId={item.id}
          questionLabel={`Part 1 Câu ${displayNumber}: ${item.title}`}
          correctAnswer={item.correctAnswer}
          userAnswer={selected}
          optionKeys={OPT4}
          transcript={item.transcript}
          explanation={item.explanation}
          activeLineId={activeLineId}
          onPlayLine={(lineIdx) => setExternalPlay({ index: lineIdx, token: Date.now() })}
        />
      )}
    </div>
  );
};

// ============================================================================
// PART 2 QUESTION–RESPONSE BLOCK
// ============================================================================
export const Part2QuestionBlock: React.FC<{
  item: ListeningPart2Question;
  displayNumber: number;
  selected?: Part2OptionKey;
  onSelect: (opt: Part2OptionKey) => void;
  showExplanation: boolean;
  onCheckSingle?: () => void;
  fullAudioUrl?: string;
  showInlineAudio?: boolean;
  onOpenExplanation?: () => void;
}> = ({
  item,
  displayNumber,
  selected,
  onSelect,
  showExplanation,
  onCheckSingle,
  fullAudioUrl,
  showInlineAudio = true,
  onOpenExplanation,
}) => {
  const [activeLineId, setActiveLineId] = useState<string | null>(null);
  const [externalPlay, setExternalPlay] = useState<{ index: number; token: number } | null>(null);

  const hasR2Audio = Boolean(fullAudioUrl);
  const hasValidSegment =
    hasR2Audio &&
    item.audioStart !== undefined &&
    item.audioEnd !== undefined &&
    item.audioEnd > item.audioStart;
  const useModalReview = Boolean(onOpenExplanation);

  const transcriptLines: TranscriptLine[] = useMemo(() => {
    const qLine: TranscriptLine = { ...item.questionLine, evidenceForQuestionIds: [item.id] };
    const optLines: TranscriptLine[] = OPT3.map((k) => ({
      id: `${item.id}-opt-${k}`,
      speaker: `Option (${k})`,
      voiceGender: item.options[k].voiceGender,
      accent: item.options[k].accent,
      en: `${k}. ${item.options[k].en}`,
      vi: `${k}. ${item.options[k].vi}`,
      startMs: item.options[k].startMs,
      endMs: item.options[k].endMs,
      evidenceForQuestionIds: k === item.correctAnswer ? [item.id] : undefined,
    }));
    return [qLine, ...optLines];
  }, [item]);

  const audioLines = useMemo(
    () =>
      transcriptLines.map((t) => ({
        id: t.id,
        text: t.en,
        accent: t.accent,
        gender: t.voiceGender,
        startMs: t.startMs,
        endMs: t.endMs,
      })),
    [transcriptLines]
  );

  return (
    <div className="space-y-4">
      <article className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141923] p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="text-xs font-bold tabular-nums text-blue-600 dark:text-blue-400">
              Câu {displayNumber}
            </span>
            <span className="text-xs text-slate-400 dark:text-slate-600">·</span>
            <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
              {item.title}
            </h4>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">{item.questionType}</span>
        </div>

        {/* Practice Mode: Per-question bounded mini audio player */}
        {showInlineAudio && hasValidSegment && fullAudioUrl && item.audioStart !== undefined && item.audioEnd !== undefined && (
          <SegmentAudioPlayer
            audioUrl={fullAudioUrl}
            start={item.audioStart}
            end={item.audioEnd}
            label={`Câu ${displayNumber}`}
            compact
          />
        )}

        {/* Practice / Standalone Drill Mode: Per-question audio clip when test has no bounded R2 segment (NEVER shown in Full Test) */}
        {showInlineAudio && !hasValidSegment && (
          <SmartAudioPlayer
            lines={audioLines}
            audioUrl={item.audioUrl}
            label={`Audio Part 2 — Câu ${displayNumber}`}
            onActiveLineChange={(lid) => setActiveLineId(lid)}
            externalPlayLineIndex={externalPlay}
          />
        )}

        {showExplanation && !useModalReview && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1117] px-3.5 py-2.5">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Câu hỏi</p>
            <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
              {item.questionLine.en}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              {item.questionLine.vi}
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {OPT3.map((k) => {
            const chosen = selected === k;
            const isCorrect = k === item.correctAnswer;
            const st = getOptionStyle(showExplanation, isCorrect, chosen);
            return (
              <button
                key={k}
                type="button"
                disabled={showExplanation}
                onClick={() => onSelect(k)}
                className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition ${st.card}`}
              >
                <span
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${st.badge}`}
                >
                  {k}
                </span>
                <div className="text-sm leading-snug">
                  {showExplanation && !useModalReview ? (
                    <>
                      <p className="font-medium">{item.options[k].en}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {item.options[k].vi}
                      </p>
                    </>
                  ) : (
                    <span className="text-slate-600 dark:text-slate-400">
                      {showExplanation ? `Phương án (${k})` : `Đáp án (${k})`}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {!showExplanation && onCheckSingle && (
          <button
            type="button"
            disabled={!selected}
            onClick={onCheckSingle}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 px-4 py-2 text-sm font-semibold text-white dark:text-white transition"
          >
            <CheckCircle2 className="h-4 w-4" />
            Kiểm tra đáp án
          </button>
        )}

        {showExplanation && useModalReview && onOpenExplanation && (
          <CompactReviewBar
            correctAnswer={item.correctAnswer}
            userAnswer={selected}
            onOpenExplanation={onOpenExplanation}
          />
        )}
      </article>

      {showExplanation && !useModalReview && (
        <ListeningAnalysisPanel
          questionId={item.id}
          questionLabel={`Part 2 Câu ${displayNumber}: ${item.title}`}
          correctAnswer={item.correctAnswer}
          userAnswer={selected}
          optionKeys={OPT3}
          transcript={transcriptLines}
          explanation={item.explanation}
          activeLineId={activeLineId}
          onPlayLine={(lineIdx) => setExternalPlay({ index: lineIdx, token: Date.now() })}
        />
      )}
    </div>
  );
};

// ============================================================================
// PART 3 & PART 4 CONVERSATION / SHORT TALK SET BLOCK
// ============================================================================
export const Part34SetBlock: React.FC<{
  set: ListeningPart3Set | ListeningPart4Set;
  startQuestionNumber: number;
  answers: Record<string, OptionKey>;
  onSelect: (qId: string, opt: OptionKey) => void;
  showExplanation: boolean;
  onCheckSet?: () => void;
  onlyQuestionId?: string;
  fullAudioUrl?: string;
  showInlineAudio?: boolean;
  onOpenExplanation?: (question: ListeningSubQuestion, displayNumber: number) => void;
}> = ({
  set,
  startQuestionNumber,
  answers,
  onSelect,
  showExplanation,
  onCheckSet,
  onlyQuestionId,
  fullAudioUrl,
  showInlineAudio = true,
  onOpenExplanation,
}) => {
  const { saveListeningVocab, isWordSaved } = useApp();
  const [activeLineId, setActiveLineId] = useState<string | null>(null);
  const [externalPlay, setExternalPlay] = useState<{ index: number; token: number } | null>(null);

  const hasR2Audio = Boolean(fullAudioUrl);
  const hasValidSegment =
    hasR2Audio &&
    set.audioStart !== undefined &&
    set.audioEnd !== undefined &&
    set.audioEnd > set.audioStart;
  const useModalReview = Boolean(onOpenExplanation);

  const audioLines = useMemo(
    () =>
      set.transcript.map((t) => ({
        id: t.id,
        text: t.en,
        accent: t.accent,
        gender: t.voiceGender,
        startMs: t.startMs,
        endMs: t.endMs,
      })),
    [set]
  );

  const displayedQuestions = useMemo(
    () => (onlyQuestionId ? set.questions.filter((q) => q.id === onlyQuestionId) : set.questions),
    [set.questions, onlyQuestionId]
  );

  const allAnswered = displayedQuestions.every((q) => Boolean(answers[q.id]));

  const metaParts: string[] = [`Part ${set.part}`];
  if ('speakerCount' in set && set.speakerCount) metaParts.push(`${set.speakerCount} người nói`);
  if ('talkType' in set && set.talkType) metaParts.push(set.talkType);
  if (set.hasGraphic) metaParts.push('Có bảng biểu');

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141923] p-4 sm:p-5 space-y-5">
      {/* Set Header + Graphic + Optional Practice Mini Audio Player */}
      <div className="space-y-3.5 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {metaParts.join(' · ')}
            </p>
            <h4 className="mt-0.5 text-base font-bold text-slate-900 dark:text-slate-100">
              {set.title}
            </h4>
          </div>
          <span className="text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-400">
            Câu {startQuestionNumber}–{startQuestionNumber + displayedQuestions.length - 1}
          </span>
        </div>

        {/* Practice Mode: Per-set bounded mini audio player */}
        {showInlineAudio && hasValidSegment && fullAudioUrl && set.audioStart !== undefined && set.audioEnd !== undefined && (
          <SegmentAudioPlayer
            audioUrl={fullAudioUrl}
            start={set.audioStart}
            end={set.audioEnd}
            label={`Câu ${startQuestionNumber}–${startQuestionNumber + displayedQuestions.length - 1}`}
            compact
          />
        )}

        {/* Practice / Standalone Drill Mode: Per-set audio clip when test has no bounded R2 segment (NEVER shown in Full Test) */}
        {showInlineAudio && !hasValidSegment && (
          <SmartAudioPlayer
            lines={audioLines}
            audioUrl={set.audioUrl}
            label={`Audio Part ${set.part} — ${set.title}`}
            onActiveLineChange={(lid) => setActiveLineId(lid)}
            externalPlayLineIndex={externalPlay}
          />
        )}

        {set.graphic && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1117] p-4 overflow-x-auto">
            <p className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-2">
              {set.graphic.title}
            </p>
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400">
                  {set.graphic.headers.map((h, i) => (
                    <th key={i} className="py-2 pr-4 font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                {set.graphic.rows.map((r, ri) => (
                  <tr key={ri}>
                    {r.map((cell, ci) => (
                      <td key={ci} className="py-2 pr-4">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {set.graphic.footnote && (
              <p className="mt-2 text-xs italic text-slate-500 dark:text-slate-400">
                {set.graphic.footnote}
              </p>
            )}
          </div>
        )}

        {set.graphicImageUrl && !set.graphic && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1117] p-3">
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">
              Biểu đồ / Bảng biểu đính kèm
            </p>
            <ZoomableImage
              src={set.graphicImageUrl}
              alt={`Graphic for ${set.title}`}
              className="mx-auto max-h-80 max-w-full w-auto h-auto rounded-lg bg-white p-1 object-contain"
            />
          </div>
        )}
      </div>

      {/* Sub-questions (flat inside the set card — max 2 levels!) */}
      <div className="divide-y divide-slate-200 dark:divide-slate-800">
        {displayedQuestions.map((q, idx) => {
          const chosen = answers[q.id];
          const displayNum = startQuestionNumber + idx;
          return (
            <div key={q.id} className={idx === 0 ? 'pb-5' : 'py-5 first:pt-0 last:pb-0'}>
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                <span className="text-xs font-bold tabular-nums text-blue-600 dark:text-blue-400">
                  Câu {displayNum}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {q.questionType}
                </span>
              </div>

              <div className="mb-3">
                <p className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                  {q.prompt}
                </p>
                {showExplanation && !useModalReview && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{q.promptVi}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {OPT4.map((k) => {
                  const isChosen = chosen === k;
                  const isCorrect = k === q.correctAnswer;
                  const st = getOptionStyle(showExplanation, isCorrect, isChosen);
                  return (
                    <button
                      key={k}
                      type="button"
                      disabled={showExplanation}
                      onClick={() => onSelect(q.id, k)}
                      className={`flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-left transition ${st.card}`}
                    >
                      <span
                        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${st.badge}`}
                      >
                        {k}
                      </span>
                      <div className="text-sm leading-snug">
                        <p className="font-medium">{q.options[k].en}</p>
                        {showExplanation && !useModalReview && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {q.options[k].vi}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {showExplanation && useModalReview && onOpenExplanation && (
                <CompactReviewBar
                  correctAnswer={q.correctAnswer}
                  userAnswer={chosen}
                  onOpenExplanation={() => onOpenExplanation(q, displayNum)}
                />
              )}

              {showExplanation && !useModalReview && (
                <div className="mt-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1117] p-3.5 space-y-2 text-xs">
                  <p className="font-semibold text-slate-900 dark:text-slate-100">
                    Phân tích ({q.explanation.trapType}):{' '}
                    <span className="font-normal text-slate-700 dark:text-slate-300">
                      {q.explanation.trapAnalysis}
                    </span>
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 text-slate-700 dark:text-slate-300">
                    {OPT4.map((k) => (
                      <p
                        key={k}
                        className={
                          k === q.correctAnswer
                            ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                            : ''
                        }
                      >
                        <b>({k})</b> {q.explanation.optionAnalysis[k]}
                      </p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {!showExplanation && onCheckSet && (
        <button
          type="button"
          disabled={!allAnswered}
          onClick={onCheckSet}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 py-2.5 text-sm font-semibold text-white dark:text-white transition"
        >
          <CheckCircle2 className="h-4 w-4" />
          Chấm đoạn này &amp; Xem Transcript
        </button>
      )}

      {/* Standalone drill transcript ONLY when NOT using on-demand modal review */}
      {showExplanation && !useModalReview && (
        <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-4">
          <div className="flex items-center gap-2">
            <MessageSquareText className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <h5 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Transcript song ngữ
            </h5>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-50/50 dark:bg-[#0D1117]">
            {set.transcript.map((line, lIdx) => {
              const isActive = activeLineId === line.id;
              const isEvidence = (line.evidenceForQuestionIds?.length ?? 0) > 0;
              return (
                <button
                  key={line.id}
                  type="button"
                  onClick={() => setExternalPlay({ index: lIdx, token: Date.now() })}
                  className={`w-full px-3.5 py-2.5 text-left transition hover:bg-slate-100/70 dark:hover:bg-slate-800/50 ${
                    isActive
                      ? 'bg-blue-50 dark:bg-blue-950/40'
                      : isEvidence
                      ? 'border-l-[3px] border-l-blue-600 bg-blue-50/60 dark:bg-blue-950/20'
                      : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                    <span className="text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      <Volume2 className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                      {line.speaker}
                    </span>
                    {isEvidence && (
                      <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-400">
                        Dẫn chứng
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-slate-900 dark:text-slate-100">{line.en}</p>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">{line.vi}</p>
                </button>
              );
            })}
          </div>

          {set.keyVocab.length > 0 && (
            <div className="space-y-2">
              <h6 className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Từ vựng trọng tâm
              </h6>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {set.keyVocab.map((v) => {
                  const saved = isWordSaved(v.id);
                  return (
                    <div
                      key={v.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1117] p-3 flex items-start justify-between gap-2"
                    >
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                            {v.word}
                          </span>
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            ({v.pos}) {v.ipaUS}
                          </span>
                          <button
                            type="button"
                            onClick={() => speakText(v.word, { accent: 'en-US' })}
                            className="text-slate-500 hover:text-blue-600"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mt-0.5">
                          {v.meaning}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => saveListeningVocab(v)}
                        className={`shrink-0 inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-semibold transition ${
                          saved
                            ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-blue-500'
                        }`}
                      >
                        {saved ? (
                          <BookmarkCheck className="h-3.5 w-3.5" />
                        ) : (
                          <BookmarkPlus className="h-3.5 w-3.5" />
                        )}
                        {saved ? 'Đã lưu' : 'Lưu'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};

// ============================================================================
// PART 5 INCOMPLETE SENTENCE BLOCK
// ============================================================================
export const Part5QuestionBlock: React.FC<{
  item: ReadingPart5Question;
  displayNumber: number;
  selected?: OptionKey;
  onSelect: (opt: OptionKey) => void;
  showExplanation: boolean;
  onCheckSingle?: () => void;
  onOpenExplanation?: () => void;
}> = ({
  item,
  displayNumber,
  selected,
  onSelect,
  showExplanation,
  onCheckSingle,
  onOpenExplanation,
}) => {
  const useModalReview = Boolean(onOpenExplanation);

  return (
    <article className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141923] p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <span className="text-xs font-bold tabular-nums text-blue-600 dark:text-blue-400">
            Câu {displayNumber}
          </span>
          <span className="text-xs text-slate-400 dark:text-slate-600">·</span>
          <span className="text-xs text-slate-500 dark:text-slate-400">{item.topic}</span>
        </div>
        <span className="text-xs text-slate-500 dark:text-slate-400">{item.difficulty}</span>
      </div>

      <p className="text-base sm:text-[17px] font-semibold text-slate-900 dark:text-slate-100 leading-relaxed">
        {item.sentence}
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {OPT4.map((k) => {
          const chosen = selected === k;
          const isCorrect = k === item.correctAnswer;
          const st = getOptionStyle(showExplanation, isCorrect, chosen);
          return (
            <button
              key={k}
              type="button"
              disabled={showExplanation}
              onClick={() => onSelect(k)}
              className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm font-medium transition ${st.card}`}
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${st.badge}`}
              >
                {k}
              </span>
              <span>{item.options[k]}</span>
            </button>
          );
        })}
      </div>

      {!showExplanation && onCheckSingle && (
        <button
          type="button"
          disabled={!selected}
          onClick={onCheckSingle}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 px-4 py-2 text-sm font-semibold text-white dark:text-white transition"
        >
          <CheckCircle2 className="h-4 w-4" />
          Kiểm tra đáp án
        </button>
      )}

      {showExplanation && useModalReview && onOpenExplanation && (
        <CompactReviewBar
          correctAnswer={item.correctAnswer}
          userAnswer={selected}
          onOpenExplanation={onOpenExplanation}
        />
      )}

      {showExplanation && !useModalReview && (
        <ReadingExplanationCard
          questionId={item.id}
          questionLabel={`Part 5 Câu ${displayNumber} (${item.topic})`}
          correctAnswer={item.correctAnswer}
          userAnswer={selected}
          explanation={item.explanation}
        />
      )}
    </article>
  );
};

// ============================================================================
// PART 6 TEXT COMPLETION SPLIT-SCREEN BLOCK
// ============================================================================
export const Part6PassageBlock: React.FC<{
  passage: ReadingPart6Passage;
  startQuestionNumber: number;
  answers: Record<string, OptionKey>;
  onSelect: (qId: string, opt: OptionKey) => void;
  showExplanation: boolean;
  onCheckPassage?: () => void;
  onlyQuestionId?: string;
  onOpenExplanation?: (
    question: ReadingPart6Question,
    displayNumber: number,
    onLocateEvidence: (passageIndex: number, sentenceId: string) => void
  ) => void;
}> = ({
  passage,
  startQuestionNumber,
  answers,
  onSelect,
  showExplanation,
  onCheckPassage,
  onlyQuestionId,
  onOpenExplanation,
}) => {
  const { readingHighlights, toggleReadingHighlight, clearReadingHighlights } = useApp();
  const [showTranslation, setShowTranslation] = useState(false);
  const [highlightMode, setHighlightMode] = useState(false);
  const [activeEvidenceId, setActiveEvidenceId] = useState<string | null>(null);
  const [mobilePane, setMobilePane] = useState<'passage' | 'questions'>('passage');

  const userMarks = readingHighlights[passage.id] || [];
  const displayedQuestions = useMemo(
    () => (onlyQuestionId ? passage.questions.filter((q) => q.id === onlyQuestionId) : passage.questions),
    [passage.questions, onlyQuestionId]
  );

  const handleLocateEvidence = (_pIdx: number, sentenceId: string) => {
    setMobilePane('passage');
    setActiveEvidenceId(null);
    window.setTimeout(() => {
      setActiveEvidenceId(sentenceId);
      const el = document.getElementById(`ev-${sentenceId}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  const useModalReview = Boolean(onOpenExplanation);

  return (
    <div className="space-y-3">
      {/* Mobile Split-Screen Tab Switcher (< lg) */}
      <div className="lg:hidden grid grid-cols-2 gap-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#0D1117] p-1">
        <button
          type="button"
          onClick={() => setMobilePane('passage')}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
            mobilePane === 'passage'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <BookOpen className="h-3.5 w-3.5" />
          Bài đọc Part 6
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('questions')}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
            mobilePane === 'questions'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <HelpCircle className="h-3.5 w-3.5" />
          Câu hỏi ({displayedQuestions.length})
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Bilingual Passage */}
        <div
          className={`${
            mobilePane === 'passage' ? 'block' : 'hidden lg:block'
          } lg:col-span-6 lg:sticky lg:top-24 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141923] p-5 space-y-4`}
        >
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Part 6 · {passage.genre}
              </p>
              <h4 className="mt-0.5 text-base font-bold text-slate-900 dark:text-slate-100">
                {passage.title}
              </h4>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setHighlightMode((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                  highlightMode
                    ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Highlighter className="h-3.5 w-3.5" />
                Highlight
              </button>
              {userMarks.length > 0 && (
                <button
                  type="button"
                  onClick={() => clearReadingHighlights(passage.id)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
                  title="Xóa highlight"
                >
                  <Eraser className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowTranslation((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                  showTranslation
                    ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Languages className="h-3.5 w-3.5" />
                Song ngữ
              </button>
            </div>
          </div>

          {passage.headerMeta && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1117] p-3 text-xs space-y-1 text-slate-700 dark:text-slate-300">
              {passage.headerMeta.from && (
                <p>
                  <b className="text-slate-500 dark:text-slate-400">From:</b> {passage.headerMeta.from}
                </p>
              )}
              {passage.headerMeta.to && (
                <p>
                  <b className="text-slate-500 dark:text-slate-400">To:</b> {passage.headerMeta.to}
                </p>
              )}
              {passage.headerMeta.date && (
                <p>
                  <b className="text-slate-500 dark:text-slate-400">Date:</b> {passage.headerMeta.date}
                </p>
              )}
              {passage.headerMeta.subject && (
                <p>
                  <b className="text-slate-500 dark:text-slate-400">Subject:</b>{' '}
                  {passage.headerMeta.subject}
                </p>
              )}
            </div>
          )}

          <div className="space-y-3.5 text-[15px] leading-relaxed text-slate-800 dark:text-slate-200">
            {passage.paragraphs.map((para) => (
              <div key={para.id} className="space-y-1.5">
                <p>
                  {para.sentences.map((s) => {
                    const isEv = activeEvidenceId === s.id;
                    const isMarked = userMarks.includes(s.id);
                    return (
                      <span
                        key={s.id}
                        id={`ev-${s.id}`}
                        onClick={() => highlightMode && toggleReadingHighlight(passage.id, s.id)}
                        className={`mr-1 transition ${
                          highlightMode ? 'cursor-pointer hover:bg-amber-200/40 dark:hover:bg-amber-500/20' : ''
                        } ${
                          isEv
                            ? 'evidence-highlight-active'
                            : isMarked
                            ? 'user-highlight-mark'
                            : ''
                        }`}
                      >
                        {s.en}
                      </span>
                    );
                  })}
                </p>
                {showTranslation && (
                  <p className="text-xs italic text-slate-600 dark:text-slate-400 border-l-2 border-blue-500/50 pl-3">
                    {para.sentences.map((s) => s.vi).join(' ')}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Right: Questions */}
        <div
          className={`${
            mobilePane === 'questions' ? 'block' : 'hidden lg:block'
          } lg:col-span-6 space-y-4`}
        >
          {displayedQuestions.map((q, idx) => {
            const chosen = answers[q.id];
            const displayNum = startQuestionNumber + idx;
            const evidenceId = q.explanation?.proof?.evidenceSentenceId;
            return (
              <article
                key={q.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141923] p-4 space-y-3"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-bold tabular-nums text-blue-600 dark:text-blue-400">
                    Câu {displayNum} · Chỗ trống [{q.blankNumber}]
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {q.questionType}
                  </span>
                </div>

                <div className="space-y-2">
                  {OPT4.map((k) => {
                    const isChosen = chosen === k;
                    const isCorrect = k === q.correctAnswer;
                    const st = getOptionStyle(showExplanation, isCorrect, isChosen);
                    return (
                      <button
                        key={k}
                        type="button"
                        disabled={showExplanation}
                        onClick={() => onSelect(q.id, k)}
                        className={`flex w-full items-start gap-2.5 rounded-xl border px-3 py-2.5 text-left text-sm font-medium transition ${st.card}`}
                      >
                        <span
                          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${st.badge}`}
                        >
                          {k}
                        </span>
                        <span>{q.options[k]}</span>
                      </button>
                    );
                  })}
                </div>

                {showExplanation && useModalReview && onOpenExplanation && (
                  <CompactReviewBar
                    correctAnswer={q.correctAnswer}
                    userAnswer={chosen}
                    onOpenExplanation={() =>
                      onOpenExplanation(q, displayNum, handleLocateEvidence)
                    }
                    onLocateEvidence={
                      evidenceId
                        ? () =>
                            handleLocateEvidence(
                              q.explanation?.proof?.evidencePassageIndex ?? 0,
                              evidenceId
                            )
                        : undefined
                    }
                  />
                )}

                {showExplanation && !useModalReview && (
                  <ReadingExplanationCard
                    questionId={q.id}
                    questionLabel={`Part 6 Câu ${displayNum} [${q.blankNumber}]`}
                    correctAnswer={q.correctAnswer}
                    userAnswer={chosen}
                    explanation={q.explanation}
                    onLocateEvidence={handleLocateEvidence}
                  />
                )}
              </article>
            );
          })}

          {!showExplanation && onCheckPassage && (
            <button
              type="button"
              disabled={!displayedQuestions.every((q) => Boolean(answers[q.id]))}
              onClick={onCheckPassage}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 py-2.5 text-sm font-semibold text-white dark:text-white transition"
            >
              <CheckCircle2 className="h-4 w-4" />
              Chấm đoạn Part 6
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// PART 7 READING COMPREHENSION SPLIT-SCREEN BLOCK (SINGLE / DOUBLE / TRIPLE)
// ============================================================================
export const Part7SetBlock: React.FC<{
  set: ReadingPart7Set;
  startQuestionNumber: number;
  answers: Record<string, OptionKey>;
  onSelect: (qId: string, opt: OptionKey) => void;
  showExplanation: boolean;
  onCheckSet?: () => void;
  onlyQuestionId?: string;
  onOpenExplanation?: (
    question: ReadingPart7Question,
    displayNumber: number,
    onLocateEvidence: (passageIndex: number, sentenceId: string) => void
  ) => void;
}> = ({
  set,
  startQuestionNumber,
  answers,
  onSelect,
  showExplanation,
  onCheckSet,
  onlyQuestionId,
  onOpenExplanation,
}) => {
  const { readingHighlights, toggleReadingHighlight, clearReadingHighlights } = useApp();
  const [activeDocIdx, setActiveDocIdx] = useState(0);
  const [showTranslation, setShowTranslation] = useState(false);
  const [highlightMode, setHighlightMode] = useState(false);
  const [activeEvidenceId, setActiveEvidenceId] = useState<string | null>(null);
  const [mobilePane, setMobilePane] = useState<'passage' | 'questions'>('passage');

  const currentDoc = set.passages[activeDocIdx] || set.passages[0];
  const userMarks = readingHighlights[currentDoc.id] || [];
  const displayedQuestions = useMemo(
    () => (onlyQuestionId ? set.questions.filter((q) => q.id === onlyQuestionId) : set.questions),
    [set.questions, onlyQuestionId]
  );

  const handleLocateEvidence = (passageIndex: number, sentenceId: string) => {
    setMobilePane('passage');
    setActiveDocIdx(passageIndex);
    setActiveEvidenceId(null);
    window.setTimeout(() => {
      setActiveEvidenceId(sentenceId);
      const el = document.getElementById(`ev-${sentenceId}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 90);
  };

  const useModalReview = Boolean(onOpenExplanation);

  return (
    <div className="space-y-3">
      {/* Mobile Split-Screen Tab Switcher (< lg) */}
      <div className="lg:hidden grid grid-cols-2 gap-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#0D1117] p-1">
        <button
          type="button"
          onClick={() => setMobilePane('passage')}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
            mobilePane === 'passage'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <BookOpen className="h-3.5 w-3.5" />
          Bài đọc ({set.passages.length} đoạn)
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('questions')}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
            mobilePane === 'questions'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <HelpCircle className="h-3.5 w-3.5" />
          Câu hỏi ({displayedQuestions.length})
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Multi-Passage Viewer */}
        <div
          className={`${
            mobilePane === 'passage' ? 'block' : 'hidden lg:block'
          } lg:col-span-6 lg:sticky lg:top-24 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141923] p-5 space-y-4`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
            <div className="flex flex-wrap gap-1.5">
              {set.passages.map((doc, idx) => (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => setActiveDocIdx(idx)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    activeDocIdx === idx
                      ? 'bg-blue-600 text-white dark:text-white'
                      : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {doc.tabLabel}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setHighlightMode((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                  highlightMode
                    ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Highlighter className="h-3.5 w-3.5" />
                Highlight
              </button>
              {userMarks.length > 0 && (
                <button
                  type="button"
                  onClick={() => clearReadingHighlights(currentDoc.id)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
                  title="Xóa highlight"
                >
                  <Eraser className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowTranslation((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                  showTranslation
                    ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Languages className="h-3.5 w-3.5" />
                Song ngữ
              </button>
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {currentDoc.genre}
            </p>
            <h4 className="mt-0.5 text-base font-bold text-slate-900 dark:text-slate-100">
              {currentDoc.title}
            </h4>
          </div>

          {currentDoc.headerMeta && currentDoc.headerMeta.length > 0 && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1117] p-3 text-xs space-y-1 text-slate-700 dark:text-slate-300">
              {currentDoc.headerMeta.map((m, i) => (
                <p key={i}>
                  <b className="text-slate-500 dark:text-slate-400">{m.label}:</b> {m.value}
                </p>
              ))}
            </div>
          )}

          {currentDoc.imageUrl && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1117] p-3">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">
                Biểu đồ / Hình ảnh đính kèm
              </p>
              <ZoomableImage
                src={currentDoc.imageUrl}
                alt={currentDoc.title || 'Part 7 visual'}
                className="mx-auto max-h-96 max-w-full w-auto h-auto rounded-lg bg-white p-1 object-contain"
              />
            </div>
          )}

          {currentDoc.tableData && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1117] p-3 overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400">
                    {currentDoc.tableData.headers.map((h, i) => (
                      <th key={i} className="py-1.5 pr-3 font-semibold">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                  {currentDoc.tableData.rows.map((r) => (
                    <tr key={r.id}>
                      {r.cells.map((c, ci) => (
                        <td key={ci} className="py-1.5 pr-3">
                          {c}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {currentDoc.chatMessages && currentDoc.chatMessages.length > 0 && (
            <div className="space-y-2.5">
              {currentDoc.chatMessages.map((msg) => {
                const isEv = activeEvidenceId === msg.id;
                const isMarked = userMarks.includes(msg.id);
                return (
                  <div
                    key={msg.id}
                    id={`ev-${msg.id}`}
                    onClick={() => highlightMode && toggleReadingHighlight(currentDoc.id, msg.id)}
                    className={`rounded-xl border p-3 text-sm transition ${
                      msg.align === 'right'
                        ? 'ml-6 border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/30'
                        : 'mr-6 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1117]'
                    } ${
                      isEv ? 'evidence-highlight-active' : isMarked ? 'user-highlight-mark' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-semibold mb-1">
                      <span className="text-slate-800 dark:text-slate-200">{msg.sender}</span>
                      <span className="text-slate-500 dark:text-slate-400">{msg.time}</span>
                    </div>
                    <p className="text-slate-800 dark:text-slate-200">{msg.en}</p>
                    {showTranslation && (
                      <p className="text-xs italic text-slate-600 dark:text-slate-400 mt-1">
                        {msg.vi}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {currentDoc.paragraphs.length > 0 && (
            <div className="space-y-3.5 text-[15px] leading-relaxed text-slate-800 dark:text-slate-200">
              {currentDoc.paragraphs.map((para) => (
                <div key={para.id} className="space-y-1.5">
                  <p>
                    {para.sentences.map((s) => {
                      const isEv = activeEvidenceId === s.id;
                      const isMarked = userMarks.includes(s.id);
                      return (
                        <span
                          key={s.id}
                          id={`ev-${s.id}`}
                          onClick={() =>
                            highlightMode && toggleReadingHighlight(currentDoc.id, s.id)
                          }
                          className={`mr-1 transition ${
                            highlightMode ? 'cursor-pointer hover:bg-amber-200/40 dark:hover:bg-amber-500/20' : ''
                          } ${
                            isEv
                              ? 'evidence-highlight-active'
                              : isMarked
                              ? 'user-highlight-mark'
                              : ''
                          }`}
                        >
                          {s.en}
                        </span>
                      );
                    })}
                  </p>
                  {showTranslation && (
                    <p className="text-xs italic text-slate-600 dark:text-slate-400 border-l-2 border-blue-500/50 pl-3">
                      {para.sentences.map((s) => s.vi).join(' ')}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Questions */}
        <div
          className={`${
            mobilePane === 'questions' ? 'block' : 'hidden lg:block'
          } lg:col-span-6 space-y-4`}
        >
          {displayedQuestions.map((q, idx) => {
            const chosen = answers[q.id];
            const displayNum = startQuestionNumber + idx;
            const evidenceId = q.explanation?.proof?.evidenceSentenceId;
            return (
              <article
                key={q.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141923] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-xs font-bold tabular-nums text-blue-600 dark:text-blue-400">
                    Câu {displayNum}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {q.questionType}
                  </span>
                </div>

                <p className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                  {q.prompt}
                </p>

                <div className="space-y-2">
                  {OPT4.map((k) => {
                    const isChosen = chosen === k;
                    const isCorrect = k === q.correctAnswer;
                    const st = getOptionStyle(showExplanation, isCorrect, isChosen);
                    return (
                      <button
                        key={k}
                        type="button"
                        disabled={showExplanation}
                        onClick={() => onSelect(q.id, k)}
                        className={`flex w-full items-start gap-2.5 rounded-xl border px-3 py-2.5 text-left text-sm font-medium transition ${st.card}`}
                      >
                        <span
                          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${st.badge}`}
                        >
                          {k}
                        </span>
                        <span>{q.options[k]}</span>
                      </button>
                    );
                  })}
                </div>

                {showExplanation && useModalReview && onOpenExplanation && (
                  <CompactReviewBar
                    correctAnswer={q.correctAnswer}
                    userAnswer={chosen}
                    onOpenExplanation={() =>
                      onOpenExplanation(q, displayNum, handleLocateEvidence)
                    }
                    onLocateEvidence={
                      evidenceId
                        ? () =>
                            handleLocateEvidence(
                              q.explanation?.proof?.evidencePassageIndex ?? 0,
                              evidenceId
                            )
                        : undefined
                    }
                  />
                )}

                {showExplanation && !useModalReview && (
                  <ReadingExplanationCard
                    questionId={q.id}
                    questionLabel={`Part 7 Câu ${displayNum}`}
                    correctAnswer={q.correctAnswer}
                    userAnswer={chosen}
                    explanation={q.explanation}
                    onLocateEvidence={handleLocateEvidence}
                  />
                )}
              </article>
            );
          })}

          {!showExplanation && onCheckSet && (
            <button
              type="button"
              disabled={!displayedQuestions.every((q) => Boolean(answers[q.id]))}
              onClick={onCheckSet}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 py-2.5 text-sm font-semibold text-white dark:text-white transition"
            >
              <CheckCircle2 className="h-4 w-4" />
              Chấm bài đọc Part 7
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
