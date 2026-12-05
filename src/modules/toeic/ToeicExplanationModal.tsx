import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BookmarkCheck,
  BookmarkPlus,
  BookOpen,
  CheckCircle2,
  Languages,
  MapPin,
  MessageSquare,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';
import {
  ListeningExplanation,
  ListeningPart1Question,
  ListeningPart2Question,
  ListeningPart3Set,
  ListeningPart4Set,
  ListeningSubQuestion,
  ListeningVocabItem,
  OptionKey,
  Part2OptionKey,
  ReadingExplanation,
  ReadingPart5Question,
  ReadingPart6Passage,
  ReadingPart6Question,
  ReadingPart7Question,
  ReadingPart7Set,
  TranscriptLine,
} from '../../types';
import { useApp } from '../../context/AppContext';
import { speakText } from '../../utils/speech';
import { ZoomableImage } from '../../components/ImageLightbox';
import { Part1Illustration } from '../../components/Part1Illustrations';
import { QuickNoteBox } from '../../components/QuickNoteBox';
import { SmartAudioPlayer } from '../../components/SmartAudioPlayer';
import { SegmentAudioPlayer, stopAllSegmentAudioPlayers } from './SegmentAudioPlayer';
import { QuestionDiscussionPanel } from '../community/QuestionDiscussionPanel';
import { fetchQuestionDiscussions } from '../../services/communityService';
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock';

const BILINGUAL_STORAGE_KEY = 'tmh_toeic_bilingual_v1';

function readInitialBilingualPref(): boolean {
  try {
    const saved = localStorage.getItem(BILINGUAL_STORAGE_KEY);
    if (saved === '0' || saved === 'false') return false;
    return true;
  } catch {
    return true;
  }
}

export type ToeicExplanationTarget =
  | {
      kind: 'part1';
      item: ListeningPart1Question;
      displayNumber: number;
      selected?: OptionKey;
    }
  | {
      kind: 'part2';
      item: ListeningPart2Question;
      displayNumber: number;
      selected?: Part2OptionKey;
    }
  | {
      kind: 'part34';
      set: ListeningPart3Set | ListeningPart4Set;
      question: ListeningSubQuestion;
      displayNumber: number;
      selected?: OptionKey;
    }
  | {
      kind: 'part5';
      item: ReadingPart5Question;
      displayNumber: number;
      selected?: OptionKey;
    }
  | {
      kind: 'part6';
      passage: ReadingPart6Passage;
      question: ReadingPart6Question;
      displayNumber: number;
      selected?: OptionKey;
      onLocateEvidence?: (passageIndex: number, sentenceId: string) => void;
    }
  | {
      kind: 'part7';
      set: ReadingPart7Set;
      question: ReadingPart7Question;
      displayNumber: number;
      selected?: OptionKey;
      onLocateEvidence?: (passageIndex: number, sentenceId: string) => void;
    };

interface ToeicExplanationModalProps {
  target: ToeicExplanationTarget | null;
  testId?: string;
  fullAudioUrl?: string;
  onClose: () => void;
}

const OPT4: OptionKey[] = ['A', 'B', 'C', 'D'];
const OPT3: Part2OptionKey[] = ['A', 'B', 'C'];

export const ToeicExplanationModal: React.FC<ToeicExplanationModalProps> = ({
  target,
  testId,
  fullAudioUrl,
  onClose,
}) => {
  const { saveListeningVocab, isWordSaved } = useApp();
  const [activeTab, setActiveTab] = useState<'explanation' | 'discussion'>('explanation');
  const [discussionCount, setDiscussionCount] = useState<number>(0);
  const [showBilingual, setShowBilingual] = useState<boolean>(readInitialBilingualPref);

  const resolvedTestId = testId || 'toeic-practice';

  const toggleBilingual = () => {
    setShowBilingual((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(BILINGUAL_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  useBodyScrollLock(Boolean(target));

  useEffect(() => {
    if (!target) return;
    setActiveTab('explanation');
    let active = true;
    void fetchQuestionDiscussions(resolvedTestId, target.displayNumber).then((res) => {
      if (active) setDiscussionCount(res.items.length);
    });
    return () => {
      active = false;
    };
  }, [target, resolvedTestId]);

  // Close on Esc while open
  useEffect(() => {
    if (!target) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        stopAllSegmentAudioPlayers();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      stopAllSegmentAudioPlayers();
    };
  }, [target, onClose]);

  const part2Transcript = useMemo<TranscriptLine[]>(() => {
    if (!target || target.kind !== 'part2') return [];
    const { item } = target;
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
  }, [target]);

  if (!target) return null;

  const handleClose = () => {
    stopAllSegmentAudioPlayers();
    onClose();
  };

  // Resolve common metadata across all 6 target variants
  let questionId = '';
  let partNumber = 1;
  let headingMeta = '';
  let correctAnswer = '';
  let userAnswer: string | undefined;

  if (target.kind === 'part1') {
    questionId = target.item.id;
    partNumber = 1;
    headingMeta = `Câu ${target.displayNumber} · Part 1`;
    correctAnswer = target.item.correctAnswer;
    userAnswer = target.selected;
  } else if (target.kind === 'part2') {
    questionId = target.item.id;
    partNumber = 2;
    headingMeta = `Câu ${target.displayNumber} · Part 2 · ${target.item.questionType}`;
    correctAnswer = target.item.correctAnswer;
    userAnswer = target.selected;
  } else if (target.kind === 'part34') {
    questionId = target.question.id;
    partNumber = target.set.part;
    headingMeta = `Câu ${target.displayNumber} · Part ${target.set.part} · ${target.question.questionType}`;
    correctAnswer = target.question.correctAnswer;
    userAnswer = target.selected;
  } else if (target.kind === 'part5') {
    questionId = target.item.id;
    partNumber = 5;
    headingMeta = `Câu ${target.displayNumber} · Part 5 · ${target.item.topic}`;
    correctAnswer = target.item.correctAnswer;
    userAnswer = target.selected;
  } else if (target.kind === 'part6') {
    questionId = target.question.id;
    partNumber = 6;
    headingMeta = `Câu ${target.displayNumber} · Part 6 · Chỗ trống [${target.question.blankNumber}]`;
    correctAnswer = target.question.correctAnswer;
    userAnswer = target.selected;
  } else {
    questionId = target.question.id;
    partNumber = 7;
    headingMeta = `Câu ${target.displayNumber} · Part 7 · ${target.question.questionType}`;
    correctAnswer = target.question.correctAnswer;
    userAnswer = target.selected;
  }

  const isCorrect = userAnswer === correctAnswer;

  const renderListeningDetails = (
    explanation: ListeningExplanation,
    optionKeys: string[],
    transcript: TranscriptLine[],
    extraVocab?: ListeningVocabItem[],
    audioBounds?: { start?: number; end?: number; clipAudioUrl?: string; label: string }
  ) => {
    const vocabList = extraVocab && extraVocab.length > 0 ? extraVocab : explanation.keyVocab || [];
    const hasSegmentAudio =
      Boolean(fullAudioUrl) &&
      audioBounds?.start !== undefined &&
      audioBounds?.end !== undefined &&
      audioBounds.end > audioBounds.start;
    const hasClipAudio = !hasSegmentAudio && Boolean(audioBounds?.clipAudioUrl);
    const clipLines = transcript.map((t) => ({
      id: t.id,
      text: t.en,
      accent: t.accent,
      gender: t.voiceGender,
      startMs: t.startMs,
      endMs: t.endMs,
    }));

    return (
      <div className="space-y-6">
        {/* Audio playback bounded to [audioStart, audioEnd] OR standalone clip audio for legacy multi-clip tests */}
        {hasSegmentAudio && fullAudioUrl && audioBounds?.start !== undefined && audioBounds?.end !== undefined && (
          <section className="space-y-2">
            <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Nghe lại đúng đoạn audio
            </h4>
            <SegmentAudioPlayer
              audioUrl={fullAudioUrl}
              start={audioBounds.start}
              end={audioBounds.end}
              label={audioBounds.label}
            />
          </section>
        )}
        {hasClipAudio && audioBounds?.clipAudioUrl && (
          <section className="space-y-2">
            <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Nghe lại đoạn audio câu này
            </h4>
            <SmartAudioPlayer
              lines={clipLines}
              audioUrl={audioBounds.clipAudioUrl}
              label={audioBounds.label}
              compact
            />
          </section>
        )}

        {/* Bilingual Transcript */}
        {transcript.length > 0 && (
          <section className="space-y-2.5 border-t border-slate-200 dark:border-slate-800 pt-5">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Transcript song ngữ (EN – VI)
              </h4>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Bấm vào từng câu để nghe phát âm
              </span>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-50/50 dark:bg-[#0D1117]">
              {transcript.map((line) => {
                const isEvidence =
                  line.evidenceForQuestionIds?.includes(questionId) ||
                  (partNumber >= 3 && (line.evidenceForQuestionIds?.length ?? 0) > 0);
                return (
                  <button
                    key={line.id}
                    type="button"
                    onClick={() =>
                      speakText(line.en, { accent: line.accent, gender: line.voiceGender })
                    }
                    className={`w-full px-3.5 py-2.5 text-left transition hover:bg-slate-100/80 dark:hover:bg-slate-800/50 flex items-start justify-between gap-3 ${
                      isEvidence
                        ? 'border-l-[3px] border-l-blue-600 bg-blue-50/70 dark:bg-blue-950/25'
                        : ''
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          {line.speaker}
                        </span>
                        {isEvidence && (
                          <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-400">
                            · Dẫn chứng
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-slate-900 dark:text-slate-100 leading-relaxed">
                        {line.en}
                      </p>
                      {showBilingual && line.vi && (
                        <p
                          data-bilingual-vi="true"
                          className="text-xs italic text-slate-500 dark:text-slate-400 leading-relaxed"
                        >
                          {line.vi}
                        </p>
                      )}
                    </div>
                    <Volume2 className="h-4 w-4 shrink-0 text-slate-400 mt-1" />
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Detailed Vietnamese Explanation */}
        <section className="space-y-4 border-t border-slate-200 dark:border-slate-800 pt-5">
          <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Giải thích chi tiết
          </h4>

          {explanation.listeningKey && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1117] px-4 py-3">
              <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                Mẹo bắt từ khóa
              </p>
              <p className="mt-1 text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                {explanation.listeningKey}
              </p>
            </div>
          )}

          {(explanation.trapAnalysis || explanation.soundTrap) && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  Phân tích &amp; bẫy thường gặp
                </span>
                {explanation.trapType && (
                  <span className="text-slate-500 dark:text-slate-400">
                    · {explanation.trapType}
                  </span>
                )}
              </div>
              {explanation.soundTrap && (
                <p className="text-xs text-rose-700 dark:text-rose-400">
                  Gần âm gây nhiễu:{' '}
                  <span className="font-mono font-semibold">
                    {typeof explanation.soundTrap === 'string'
                      ? explanation.soundTrap
                      : explanation.soundTrap.pair}
                  </span>
                  {typeof explanation.soundTrap !== 'string' && explanation.soundTrap.noteVi
                    ? ` — ${explanation.soundTrap.noteVi}`
                    : ''}
                </p>
              )}
              {explanation.trapAnalysis && (
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {explanation.trapAnalysis}
                </p>
              )}
            </div>
          )}

          {/* Option-by-option breakdown */}
          {explanation.optionAnalysis && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Phân tích từng đáp án
              </p>
              <ul className="space-y-1.5 text-sm">
                {optionKeys.map((k) => {
                  const right = k === correctAnswer;
                  return (
                    <li key={k} className="flex items-start gap-2.5">
                      <span
                        className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-xs font-bold ${
                          right
                            ? 'bg-emerald-600 text-white dark:text-white'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {k}
                      </span>
                      <span
                        className={
                          right
                            ? 'font-medium text-emerald-700 dark:text-emerald-300'
                            : 'text-slate-700 dark:text-slate-300'
                        }
                      >
                        {explanation.optionAnalysis[k] || '—'}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {/* Paraphrase Map */}
          {explanation.paraphrases && explanation.paraphrases.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Từ đồng nghĩa / Paraphrase
              </p>
              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-900 text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Audio</th>
                      <th className="px-3 py-2 font-semibold">Đáp án</th>
                      <th className="px-3 py-2 font-semibold">Nghĩa tiếng Việt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                    {explanation.paraphrases.map((p, idx) => (
                      <tr key={idx}>
                        <td className="px-3 py-2 font-medium">&ldquo;{p.audioPhrase}&rdquo;</td>
                        <td className="px-3 py-2 font-semibold text-blue-700 dark:text-blue-400">
                          {p.answerPhrase}
                        </td>
                        <td className="px-3 py-2 text-slate-600 dark:text-slate-400">{p.meaningVi}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Key Vocab */}
          {vocabList.length > 0 && (
            <div className="space-y-2.5 pt-1">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Từ vựng trọng tâm
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {vocabList.map((v) => {
                  const saved = isWordSaved(v.id);
                  return (
                    <div
                      key={v.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1117] p-3 flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                            {v.word}
                          </span>
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            ({v.pos})
                          </span>
                          <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                            {v.ipaUS}
                          </span>
                          <button
                            type="button"
                            onClick={() => speakText(v.word, { accent: 'en-US' })}
                            aria-label={`Nghe phát âm ${v.word}`}
                            className="text-slate-500 hover:text-blue-600 dark:hover:text-blue-400"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <p className="mt-0.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                          {v.meaning}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={saved}
                        onClick={() => saveListeningVocab(v)}
                        className={`shrink-0 inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-semibold transition ${
                          saved
                            ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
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
        </section>

        <QuickNoteBox
          targetType="listening"
          targetId={questionId}
          title={headingMeta}
          subtitle={explanation.trapType}
          placeholder="Ghi chú lại từ nghe chưa rõ hoặc bẫy phát âm của câu này..."
        />
      </div>
    );
  };

  const renderReadingDetails = (
    explanation: ReadingExplanation,
    onLocateEvidence?: (passageIndex: number, sentenceId: string) => void
  ) => {
    const safeProof = explanation?.proof;
    const safeClassification = explanation?.classification;
    const safeWrongAnalysis = explanation?.wrongOptionsAnalysis;
    const safeTakeaways = explanation?.keyTakeaways;
    const safeParaphrases = Array.isArray(safeTakeaways?.paraphrases)
      ? safeTakeaways.paraphrases
      : [];
    const hasEvidence = Boolean(onLocateEvidence && safeProof?.evidenceSentenceId);

    const handleLocate = () => {
      if (!onLocateEvidence || !safeProof?.evidenceSentenceId) return;
      handleClose();
      onLocateEvidence(safeProof.evidencePassageIndex ?? 0, safeProof.evidenceSentenceId);
    };

    return (
      <div className="space-y-5 border-t border-slate-200 dark:border-slate-800 pt-5">
        {hasEvidence && (
          <button
            type="button"
            onClick={handleLocate}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-blue-500 transition"
          >
            <MapPin className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
            Xem dẫn chứng trên bài đọc
          </button>
        )}

        {/* 1. Classification */}
        <section className="space-y-1">
          <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            1. Phân loại &amp; dấu hiệu
          </h4>
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {safeClassification?.category || 'Phân tích câu hỏi TOEIC Reading'}
          </p>
          {safeClassification?.signal && (
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {safeClassification.signal}
            </p>
          )}
        </section>

        {/* 2. Proof & Evidence */}
        <section className="space-y-2.5 border-t border-slate-200 dark:border-slate-800 pt-4">
          <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            2. Chứng minh đáp án đúng
          </h4>
          <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
            {safeProof?.explanation || '—'}
          </p>
          {safeProof?.evidenceQuote && (
            <blockquote className="rounded-lg border-l-[3px] border-blue-600 bg-slate-50 dark:bg-[#0D1117] px-3.5 py-2.5 text-sm italic text-slate-700 dark:text-slate-300">
              &ldquo;{safeProof.evidenceQuote}&rdquo;
            </blockquote>
          )}

          {explanation.structureBreakdown && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1117] p-3.5 space-y-2 text-xs">
              <p className="font-semibold text-slate-700 dark:text-slate-300">
                Phân tích cấu trúc câu (S / V / O)
              </p>
              {typeof explanation.structureBreakdown === 'string' ? (
                <p className="font-mono text-slate-800 dark:text-slate-200">
                  {explanation.structureBreakdown}
                </p>
              ) : (
                <div className="space-y-2">
                  {explanation.structureBreakdown.fullStructure && (
                    <p className="font-mono text-slate-900 dark:text-slate-100">
                      {explanation.structureBreakdown.fullStructure}
                    </p>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {explanation.structureBreakdown.subject && (
                      <p className="text-slate-700 dark:text-slate-300">
                        <b className="text-slate-900 dark:text-slate-100">S:</b>{' '}
                        {explanation.structureBreakdown.subject}
                      </p>
                    )}
                    {explanation.structureBreakdown.verb && (
                      <p className="text-slate-700 dark:text-slate-300">
                        <b className="text-slate-900 dark:text-slate-100">V:</b>{' '}
                        {explanation.structureBreakdown.verb}
                      </p>
                    )}
                    {explanation.structureBreakdown.object && (
                      <p className="text-slate-700 dark:text-slate-300">
                        <b className="text-slate-900 dark:text-slate-100">O:</b>{' '}
                        {explanation.structureBreakdown.object}
                      </p>
                    )}
                  </div>
                  {explanation.structureBreakdown.modifiers && (
                    <p className="text-slate-600 dark:text-slate-400">
                      <b className="text-slate-800 dark:text-slate-200">Bổ nghĩa:</b>{' '}
                      {explanation.structureBreakdown.modifiers}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {explanation.contextBridge && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1117] p-3.5 space-y-2 text-xs">
              <p className="font-semibold text-slate-700 dark:text-slate-300">
                Liên kết ngữ cảnh · {explanation.contextBridge.connectorOrRef}
              </p>
              <p className="text-slate-700 dark:text-slate-300">
                <b>Trước:</b> {explanation.contextBridge.beforeCue}
              </p>
              <p className="text-slate-700 dark:text-slate-300">
                <b>Sau:</b> {explanation.contextBridge.afterCue}
              </p>
              <p className="text-slate-800 dark:text-slate-200 font-medium">
                {explanation.contextBridge.logicVi}
              </p>
            </div>
          )}

          {explanation.crossPassageLogic && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1117] p-3.5 space-y-2 text-xs">
              <p className="font-semibold text-slate-700 dark:text-slate-300">
                Liên kết thông tin chéo
              </p>
              <p className="text-slate-700 dark:text-slate-300">
                <b>{explanation.crossPassageLogic.clue1Label}:</b>{' '}
                {explanation.crossPassageLogic.clue1Text}
              </p>
              <p className="text-slate-700 dark:text-slate-300">
                <b>{explanation.crossPassageLogic.clue2Label}:</b>{' '}
                {explanation.crossPassageLogic.clue2Text}
              </p>
              {explanation.crossPassageLogic.clue3Text && (
                <p className="text-slate-700 dark:text-slate-300">
                  <b>{explanation.crossPassageLogic.clue3Label || 'Đoạn 3'}:</b>{' '}
                  {explanation.crossPassageLogic.clue3Text}
                </p>
              )}
              <p className="font-semibold text-emerald-700 dark:text-emerald-300 pt-1">
                → {explanation.crossPassageLogic.deduction}
              </p>
            </div>
          )}
        </section>

        {/* 3. Wrong Options Analysis (only show when at least one option has real analysis) */}
        {OPT4.some((k) => {
          const val = safeWrongAnalysis?.[k]?.trim();
          return Boolean(val && val !== '—' && val !== '-');
        }) && (
          <section className="space-y-2 border-t border-slate-200 dark:border-slate-800 pt-4">
            <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              3. Phân tích loại trừ A / B / C / D
            </h4>
            <ul className="space-y-1.5 text-sm">
              {OPT4.map((k) => {
                const right = k === correctAnswer;
                return (
                  <li key={k} className="flex items-start gap-2.5">
                    <span
                      className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-xs font-bold ${
                        right
                          ? 'bg-emerald-600 text-white dark:text-white'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {k}
                    </span>
                    <span
                      className={
                        right
                          ? 'font-medium text-emerald-700 dark:text-emerald-300'
                          : 'text-slate-700 dark:text-slate-300'
                      }
                    >
                      {safeWrongAnalysis?.[k] || '—'}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {/* 5. Formula, Common Trap & Paraphrases */}
        {(explanation.applyRule ||
          safeTakeaways?.formula ||
          safeTakeaways?.commonTrap ||
          safeParaphrases.length > 0) && (
          <section className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-4">
            <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              4. Ghi nhớ &amp; Paraphrase
            </h4>
            {explanation.applyRule && (
              <p className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1117] px-3.5 py-2.5 text-sm font-medium text-slate-900 dark:text-slate-100">
                {explanation.applyRule}
              </p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              {safeTakeaways?.formula && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1117] p-3">
                  <p className="font-semibold text-slate-500 dark:text-slate-400">Công thức</p>
                  <p className="mt-1 font-mono text-slate-900 dark:text-slate-100">
                    {safeTakeaways.formula}
                  </p>
                </div>
              )}
              {safeTakeaways?.commonTrap && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1117] p-3">
                  <p className="font-semibold text-slate-500 dark:text-slate-400">Bẫy thường gặp</p>
                  <p className="mt-1 text-slate-700 dark:text-slate-300">
                    {safeTakeaways.commonTrap}
                  </p>
                </div>
              )}
            </div>
            {safeParaphrases.length > 0 && (
              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-900 text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Trong bài đọc</th>
                      <th className="px-3 py-2 font-semibold">Trong đáp án</th>
                      <th className="px-3 py-2 font-semibold">Nghĩa tiếng Việt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                    {safeParaphrases.map((p, idx) => (
                      <tr key={idx}>
                        <td className="px-3 py-2 font-medium">{p.textInPassage}</td>
                        <td className="px-3 py-2 font-semibold text-blue-700 dark:text-blue-400">
                          {p.textInAnswer}
                        </td>
                        <td className="px-3 py-2 text-slate-600 dark:text-slate-400">
                          {p.meaningVi}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        <QuickNoteBox
          targetType="reading"
          targetId={questionId}
          title={headingMeta}
          subtitle={safeClassification?.category || headingMeta}
          placeholder="Ghi chú lại công thức hoặc lỗi sai của câu này để ôn lại..."
        />
      </div>
    );
  };

  const renderOptionBadge = (isRight: boolean, isChosen: boolean) => {
    if (isRight) {
      return 'bg-emerald-600 text-white dark:text-white';
    }
    if (isChosen) {
      return 'bg-rose-600 text-white dark:text-white';
    }
    return 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300';
  };

  const renderOptionRowClass = (isRight: boolean, isChosen: boolean) => {
    if (isRight) {
      return 'border-emerald-300 dark:border-emerald-700 bg-emerald-50/70 dark:bg-emerald-950/25 text-slate-900 dark:text-slate-100';
    }
    if (isChosen) {
      return 'border-rose-300 dark:border-rose-700 bg-rose-50/70 dark:bg-rose-950/25 text-slate-900 dark:text-slate-100';
    }
    return 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1117] text-slate-600 dark:text-slate-400';
  };

  return createPortal(
    <div
      data-explanation-modal-backdrop="true"
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-[2px] p-0 sm:p-4 overscroll-none"
      onClick={handleClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Giải thích chi tiết — ${headingMeta}`}
        data-explanation-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full sm:max-w-3xl max-h-[90dvh] sm:max-h-[86vh] flex flex-col rounded-t-2xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141923] shadow-2xl overflow-hidden"
      >
        {/* Sticky Header */}
        <div className="shrink-0 flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 px-5 py-4">
          <div className="min-w-0 space-y-1">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
              {headingMeta}
            </p>
            <div className="flex items-center gap-2">
              {isCorrect ? (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <XCircle className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
              )}
              <h3
                className={`text-sm sm:text-base font-bold ${
                  isCorrect
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-rose-700 dark:text-rose-300'
                }`}
              >
                {isCorrect
                  ? `Chính xác · Đáp án đúng (${correctAnswer})`
                  : `Chưa đúng · Bạn chọn (${userAnswer || 'Chưa chọn'}) · Đáp án đúng (${correctAnswer})`}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              role="switch"
              aria-checked={showBilingual}
              data-bilingual-toggle="true"
              onClick={toggleBilingual}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                showBilingual
                  ? 'border-blue-200 dark:border-blue-700/80 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
              title="Bật hoặc tắt hiển thị dịch nghĩa tiếng Việt song ngữ"
            >
              <Languages className="h-3.5 w-3.5" />
              <span className="hidden xs:inline sm:inline">Dịch song ngữ</span>
              <span
                className={`inline-flex h-4 w-7 items-center rounded-full p-0.5 transition-colors ${
                  showBilingual ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`h-3 w-3 rounded-full bg-white transition-transform ${
                    showBilingual ? 'translate-x-3' : 'translate-x-0'
                  }`}
                />
              </span>
            </button>

            <button
              type="button"
              onClick={handleClose}
              aria-label="Đóng giải thích chi tiết"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Segmented Tab Bar: Transcript & Giải thích | Thảo luận */}
        <div className="shrink-0 flex items-center gap-1 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0F141D] px-5">
          <button
            type="button"
            onClick={() => setActiveTab('explanation')}
            className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-semibold transition ${
              activeTab === 'explanation'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Transcript &amp; Giải thích
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('discussion')}
            className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-semibold transition ${
              activeTab === 'discussion'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Thảo luận ({discussionCount})
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y px-5 py-5 space-y-5">
          {activeTab === 'discussion' ? (
            <QuestionDiscussionPanel
              testId={resolvedTestId}
              questionNumber={target.displayNumber}
              onCountChange={setDiscussionCount}
            />
          ) : (
            <>
              {/* Question Stem & Options */}
          {target.kind === 'part1' && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                <div className="md:col-span-5 aspect-[16/10] w-full overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 flex items-center justify-center">
                  {target.item.imageUrl ? (
                    <ZoomableImage
                      src={target.item.imageUrl}
                      alt={target.item.title}
                      containerClassName="h-full w-full"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Part1Illustration illustrationKey={target.item.illustrationKey} />
                  )}
                </div>
                <div className="md:col-span-7 space-y-2">
                  {OPT4.map((k) => {
                    const isRight = k === target.item.correctAnswer;
                    const isChosen = target.selected === k;
                    return (
                      <div
                        key={k}
                        className={`flex items-start gap-2.5 rounded-xl border px-3 py-2 text-sm ${renderOptionRowClass(
                          isRight,
                          isChosen
                        )}`}
                      >
                        <span
                          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${renderOptionBadge(
                            isRight,
                            isChosen
                          )}`}
                        >
                          {k}
                        </span>
                        <div className="min-w-0">
                          <p className="font-medium leading-snug">{target.item.options[k].en}</p>
                          {showBilingual && target.item.options[k].vi && (
                            <p
                              data-bilingual-vi="true"
                              className="text-xs italic text-slate-500 dark:text-slate-400 mt-0.5 leading-snug"
                            >
                              {target.item.options[k].vi}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
              {renderListeningDetails(
                target.item.explanation,
                OPT4,
                target.item.transcript,
                undefined,
                {
                  start: target.item.audioStart,
                  end: target.item.audioEnd,
                  clipAudioUrl: target.item.audioUrl,
                  label: `Câu ${target.displayNumber}`,
                }
              )}
            </>
          )}

          {target.kind === 'part2' && (
            <>
              <div className="space-y-3">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1117] px-4 py-3">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Câu hỏi
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {target.item.questionLine.en}
                  </p>
                  {showBilingual && target.item.questionLine.vi && (
                    <p
                      data-bilingual-vi="true"
                      className="text-xs italic text-slate-500 dark:text-slate-400 mt-0.5 leading-snug"
                    >
                      {target.item.questionLine.vi}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  {OPT3.map((k) => {
                    const isRight = k === target.item.correctAnswer;
                    const isChosen = target.selected === k;
                    return (
                      <div
                        key={k}
                        className={`flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-sm ${renderOptionRowClass(
                          isRight,
                          isChosen
                        )}`}
                      >
                        <span
                          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${renderOptionBadge(
                            isRight,
                            isChosen
                          )}`}
                        >
                          {k}
                        </span>
                        <div className="min-w-0">
                          <p className="font-medium leading-snug">{target.item.options[k].en}</p>
                          {showBilingual && target.item.options[k].vi && (
                            <p
                              data-bilingual-vi="true"
                              className="text-xs italic text-slate-500 dark:text-slate-400 mt-0.5 leading-snug"
                            >
                              {target.item.options[k].vi}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
              {renderListeningDetails(
                target.item.explanation,
                OPT3,
                part2Transcript,
                undefined,
                {
                  start: target.item.audioStart,
                  end: target.item.audioEnd,
                  clipAudioUrl: target.item.audioUrl,
                  label: `Câu ${target.displayNumber}`,
                }
              )}
            </>
          )}

          {target.kind === 'part34' && (
            <>
              <div className="space-y-3">
                <div>
                  <p className="text-base font-bold text-slate-900 dark:text-slate-100">
                    {target.question.prompt}
                  </p>
                  {showBilingual && target.question.promptVi && (
                    <p
                      data-bilingual-vi="true"
                      className="text-xs italic text-slate-500 dark:text-slate-400 mt-1 leading-snug"
                    >
                      {target.question.promptVi}
                    </p>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {OPT4.map((k) => {
                    const isRight = k === target.question.correctAnswer;
                    const isChosen = target.selected === k;
                    return (
                      <div
                        key={k}
                        className={`flex items-start gap-2.5 rounded-xl border px-3 py-2 text-sm ${renderOptionRowClass(
                          isRight,
                          isChosen
                        )}`}
                      >
                        <span
                          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${renderOptionBadge(
                            isRight,
                            isChosen
                          )}`}
                        >
                          {k}
                        </span>
                        <div className="min-w-0">
                          <p className="font-medium leading-snug">
                            {target.question.options[k].en}
                          </p>
                          {showBilingual && target.question.options[k].vi && (
                            <p
                              data-bilingual-vi="true"
                              className="text-xs italic text-slate-500 dark:text-slate-400 mt-0.5 leading-snug"
                            >
                              {target.question.options[k].vi}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
              {renderListeningDetails(
                target.question.explanation,
                OPT4,
                target.set.transcript,
                target.set.keyVocab,
                {
                  start: target.set.audioStart,
                  end: target.set.audioEnd,
                  clipAudioUrl: target.set.audioUrl,
                  label: target.set.title,
                }
              )}
            </>
          )}

          {target.kind === 'part5' && (
            <>
              <div className="space-y-3">
                <div className="space-y-1">
                  <p className="text-base font-bold text-slate-900 dark:text-slate-100 leading-relaxed">
                    {target.item.sentence}
                  </p>
                  {showBilingual && target.item.explanation?.translation?.questionVi && (
                    <p
                      data-bilingual-vi="true"
                      className="text-xs sm:text-[13px] italic text-slate-500 dark:text-slate-400 leading-snug"
                    >
                      {target.item.explanation.translation.questionVi}
                    </p>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {OPT4.map((k) => {
                    const isRight = k === target.item.correctAnswer;
                    const isChosen = target.selected === k;
                    const optVi = target.item.explanation?.translation?.optionsVi?.[k]?.trim();
                    return (
                      <div
                        key={k}
                        className={`flex items-start gap-2.5 rounded-xl border px-3 py-2 text-sm ${renderOptionRowClass(
                          isRight,
                          isChosen
                        )}`}
                      >
                        <span
                          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${renderOptionBadge(
                            isRight,
                            isChosen
                          )}`}
                        >
                          {k}
                        </span>
                        <div className="min-w-0">
                          <p className="font-medium leading-snug">{target.item.options[k]}</p>
                          {showBilingual && optVi && optVi !== '—' && (
                            <p
                              data-bilingual-vi="true"
                              className="text-xs italic text-slate-500 dark:text-slate-400 mt-0.5 leading-snug"
                            >
                              {optVi}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
              {renderReadingDetails(target.item.explanation)}
            </>
          )}

          {target.kind === 'part6' && (
            <>
              <div className="space-y-3">
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                    {target.passage.title} · Chỗ trống [{target.question.blankNumber}]
                  </p>
                  {showBilingual && target.question.explanation?.translation?.questionVi && (
                    <p
                      data-bilingual-vi="true"
                      className="text-xs sm:text-[13px] italic text-slate-500 dark:text-slate-400 leading-snug"
                    >
                      {target.question.explanation.translation.questionVi}
                    </p>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {OPT4.map((k) => {
                    const isRight = k === target.question.correctAnswer;
                    const isChosen = target.selected === k;
                    const optVi = target.question.explanation?.translation?.optionsVi?.[k]?.trim();
                    return (
                      <div
                        key={k}
                        className={`flex items-start gap-2.5 rounded-xl border px-3 py-2 text-sm ${renderOptionRowClass(
                          isRight,
                          isChosen
                        )}`}
                      >
                        <span
                          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${renderOptionBadge(
                            isRight,
                            isChosen
                          )}`}
                        >
                          {k}
                        </span>
                        <div className="min-w-0">
                          <p className="font-medium leading-snug">{target.question.options[k]}</p>
                          {showBilingual && optVi && optVi !== '—' && (
                            <p
                              data-bilingual-vi="true"
                              className="text-xs italic text-slate-500 dark:text-slate-400 mt-0.5 leading-snug"
                            >
                              {optVi}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
              {renderReadingDetails(target.question.explanation, target.onLocateEvidence)}
            </>
          )}

          {target.kind === 'part7' && (
            <>
              <div className="space-y-3">
                <div className="space-y-1">
                  <p className="text-base font-bold text-slate-900 dark:text-slate-100 leading-snug">
                    {target.question.prompt}
                  </p>
                  {showBilingual && target.question.explanation?.translation?.questionVi && (
                    <p
                      data-bilingual-vi="true"
                      className="text-xs sm:text-[13px] italic text-slate-500 dark:text-slate-400 leading-snug"
                    >
                      {target.question.explanation.translation.questionVi}
                    </p>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {OPT4.map((k) => {
                    const isRight = k === target.question.correctAnswer;
                    const isChosen = target.selected === k;
                    const optVi = target.question.explanation?.translation?.optionsVi?.[k]?.trim();
                    return (
                      <div
                        key={k}
                        className={`flex items-start gap-2.5 rounded-xl border px-3 py-2 text-sm ${renderOptionRowClass(
                          isRight,
                          isChosen
                        )}`}
                      >
                        <span
                          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${renderOptionBadge(
                            isRight,
                            isChosen
                          )}`}
                        >
                          {k}
                        </span>
                        <div className="min-w-0">
                          <p className="font-medium leading-snug">{target.question.options[k]}</p>
                          {showBilingual && optVi && optVi !== '—' && (
                            <p
                              data-bilingual-vi="true"
                              className="text-xs italic text-slate-500 dark:text-slate-400 mt-0.5 leading-snug"
                            >
                              {optVi}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
              {renderReadingDetails(target.question.explanation, target.onLocateEvidence)}
            </>
          )}
            </>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="shrink-0 flex items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0F141D] px-5 py-3">
          <span className="hidden sm:inline text-xs text-slate-500 dark:text-slate-400">
            Nhấn <kbd className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-1.5 py-0.5 font-mono text-[11px]">Esc</kbd> hoặc bấm ra ngoài để đóng
          </span>
          <button
            type="button"
            onClick={handleClose}
            className="w-full sm:w-auto rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 transition"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
