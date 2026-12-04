import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Headphones,
  CheckCircle2,
  XCircle,
  Lightbulb,
  Crosshair,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  Play,
  Pause,
  RotateCcw,
  SkipBack,
  SkipForward,
  Volume2,
  Languages,
  Compass,
  FileText,
  ArrowLeft,
  ArrowRight,
  Loader2,
  CheckCheck,
  ListOrdered,
  Shuffle,
} from 'lucide-react';
import {
  IeltsOption,
  IeltsPracticeListeningDrill,
  IeltsPracticeQuestion,
  IeltsPracticeReadingPassage,
  IeltsPracticeTopicDetail,
  IeltsPracticeTopicMeta,
} from '../../types';
import { loadIeltsPracticeMeta, loadIeltsPracticeTopic } from '../../utils/ieltsPracticeLoader';
import { normalizeIeltsText } from '../../utils/ieltsScoring';
import { SpeechSequenceController, speakText, stopSpeaking } from '../../utils/speech';
import { IeltsPracticeExplanationModal } from './IeltsPracticeExplanationModal';

const STORAGE_KEY = 'tmh_ielts_practice_progress_v1';

interface SavedAnswerState {
  answer: string;
  checked: boolean;
  correct: boolean;
}

type ProgressMap = Record<string, SavedAnswerState>;

function loadSavedProgress(): ProgressMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveProgress(map: ProgressMap): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

function evaluatePracticeAnswer(q: IeltsPracticeQuestion, rawInput: string): boolean {
  const input = (rawInput || '').trim();
  if (!input) return false;
  if (q.type === 'fill-blank') {
    const normalizedInput = normalizeIeltsText(input);
    const pool = [q.answer, ...(q.acceptedAnswers || [])].map(normalizeIeltsText);
    return pool.includes(normalizedInput);
  }
  return input.toUpperCase() === (q.answer || '').trim().toUpperCase();
}

const TFNG_CHOICES = ['TRUE', 'FALSE', 'NOT GIVEN'];
const YNNG_CHOICES = ['YES', 'NO', 'NOT GIVEN'];
const PLAYBACK_RATES = [0.8, 1.0, 1.2];

export const IeltsPracticePage: React.FC = () => {
  const [metaList, setMetaList] = useState<IeltsPracticeTopicMeta[]>([]);
  const [metaLoading, setMetaLoading] = useState(true);
  const [metaError, setMetaError] = useState<string | null>(null);

  const [activeSkill, setActiveSkill] = useState<'reading' | 'listening'>('reading');
  const [selectedTopicId, setSelectedTopicId] = useState<string>('');
  const [topicDetail, setTopicDetail] = useState<IeltsPracticeTopicDetail | null>(null);
  const [topicLoading, setTopicLoading] = useState(false);

  const [activeDrillIndex, setActiveDrillIndex] = useState(0);
  const [strategyOpen, setStrategyOpen] = useState(true);
  const [showBilingual, setShowBilingual] = useState(false);
  const [showScript, setShowScript] = useState(false);
  const [highlightedSentenceId, setHighlightedSentenceId] = useState<string | null>(null);

  const [progress, setProgress] = useState<ProgressMap>(() => loadSavedProgress());
  const [draftInputs, setDraftInputs] = useState<Record<string, string>>({});
  const [modalQuestionId, setModalQuestionId] = useState<string | null>(null);

  // Web Speech TTS state for Listening
  const controllerRef = useRef<SpeechSequenceController | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentLineIdx, setCurrentLineIdx] = useState(0);
  const [activeScriptLineId, setActiveScriptLineId] = useState<string | null>(null);
  const [playbackRate, setPlaybackRate] = useState<number>(1.0);
  const [singleLinePlayingId, setSingleLinePlayingId] = useState<string | null>(null);

  // Load metadata manifest on mount
  useEffect(() => {
    let mounted = true;
    setMetaLoading(true);
    loadIeltsPracticeMeta()
      .then((data) => {
        if (!mounted) return;
        setMetaList(data);
        const firstReading = data.find((m) => m.skill === 'reading') || data[0];
        if (firstReading) {
          setSelectedTopicId(firstReading.id);
        }
        setMetaLoading(false);
      })
      .catch((err) => {
        if (!mounted) return;
        setMetaError(err instanceof Error ? err.message : 'Không tải được dữ liệu luyện tập IELTS.');
        setMetaLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Init SpeechSequenceController once
  useEffect(() => {
    const ctrl = new SpeechSequenceController({
      onIndexChange: (idx, lineId) => {
        setCurrentLineIdx(idx);
        setActiveScriptLineId(lineId);
      },
      onStateChange: (playing) => {
        setIsPlaying(playing);
        if (playing) setSingleLinePlayingId(null);
      },
      onComplete: () => {
        setIsPlaying(false);
        setCurrentLineIdx(0);
        setActiveScriptLineId(null);
      },
    });
    controllerRef.current = ctrl;
    return () => {
      ctrl.stop();
      stopSpeaking();
    };
  }, []);

  const skillTopics = useMemo(
    () => metaList.filter((m) => m.skill === activeSkill).sort((a, b) => a.order - b.order),
    [metaList, activeSkill]
  );

  // Switch selectedTopicId when switching skill tab
  const handleSelectSkill = (skill: 'reading' | 'listening') => {
    if (skill === activeSkill) return;
    controllerRef.current?.stop();
    stopSpeaking();
    setActiveSkill(skill);
    const firstForSkill = metaList
      .filter((m) => m.skill === skill)
      .sort((a, b) => a.order - b.order)[0];
    if (firstForSkill) {
      setSelectedTopicId(firstForSkill.id);
    }
    setActiveDrillIndex(0);
    setShowScript(false);
    setHighlightedSentenceId(null);
    setModalQuestionId(null);
  };

  // Lazy-load topic JSON whenever selectedTopicId changes
  useEffect(() => {
    if (!selectedTopicId || metaList.length === 0) return;
    const meta = metaList.find((m) => m.id === selectedTopicId);
    if (!meta) return;

    let mounted = true;
    controllerRef.current?.stop();
    stopSpeaking();
    setTopicLoading(true);
    setActiveDrillIndex(0);
    setShowScript(false);
    setHighlightedSentenceId(null);
    setModalQuestionId(null);

    loadIeltsPracticeTopic(meta.file)
      .then((detail) => {
        if (!mounted) return;
        setTopicDetail(detail);
        setTopicLoading(false);
      })
      .catch(() => {
        if (!mounted) return;
        setTopicDetail(null);
        setTopicLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [selectedTopicId, metaList]);

  const currentPassage: IeltsPracticeReadingPassage | null = useMemo(() => {
    if (!topicDetail || topicDetail.skill !== 'reading') return null;
    return topicDetail.passages?.[activeDrillIndex] || topicDetail.passages?.[0] || null;
  }, [topicDetail, activeDrillIndex]);

  const currentListeningDrill: IeltsPracticeListeningDrill | null = useMemo(() => {
    if (!topicDetail || topicDetail.skill !== 'listening') return null;
    return topicDetail.drills?.[activeDrillIndex] || topicDetail.drills?.[0] || null;
  }, [topicDetail, activeDrillIndex]);

  // Sync TTS lines whenever active listening drill changes
  useEffect(() => {
    const ctrl = controllerRef.current;
    if (!ctrl) return;
    ctrl.stop();
    stopSpeaking();
    setCurrentLineIdx(0);
    setActiveScriptLineId(null);
    setSingleLinePlayingId(null);

    if (currentListeningDrill && currentListeningDrill.script?.length) {
      ctrl.setLines(
        currentListeningDrill.script.map((line) => ({
          id: line.id,
          text: line.text,
          accent: line.accent,
          gender: line.voiceGender,
        }))
      );
      ctrl.setRate(playbackRate);
    }
  }, [currentListeningDrill]);

  const handleRateChange = (rate: number) => {
    setPlaybackRate(rate);
    controllerRef.current?.setRate(rate);
  };

  const handlePlaySingleLine = (line: IeltsPracticeListeningDrill['script'][number]) => {
    controllerRef.current?.pause();
    setSingleLinePlayingId(line.id);
    speakText(line.text, {
      accent: line.accent,
      gender: line.voiceGender,
      rate: playbackRate,
      onEnd: () => setSingleLinePlayingId(null),
      onError: () => setSingleLinePlayingId(null),
    });
  };

  const activeQuestions: IeltsPracticeQuestion[] = useMemo(() => {
    if (currentPassage) return currentPassage.questions || [];
    if (currentListeningDrill) return currentListeningDrill.questions || [];
    return [];
  }, [currentPassage, currentListeningDrill]);

  const getAnswerValue = useCallback(
    (qId: string): string => {
      if (draftInputs[qId] !== undefined) return draftInputs[qId];
      return progress[qId]?.answer ?? '';
    },
    [draftInputs, progress]
  );

  const handleInputChange = (qId: string, val: string) => {
    setDraftInputs((prev) => ({ ...prev, [qId]: val }));
  };

  const handleCheckSingle = (q: IeltsPracticeQuestion, overrideVal?: string) => {
    const val = overrideVal !== undefined ? overrideVal : getAnswerValue(q.id);
    if (!val.trim()) return;
    const isCorrect = evaluatePracticeAnswer(q, val);
    setProgress((prev) => {
      const next: ProgressMap = {
        ...prev,
        [q.id]: { answer: val.trim(), checked: true, correct: isCorrect },
      };
      saveProgress(next);
      return next;
    });
  };

  const handleCheckAllInDrill = () => {
    if (!activeQuestions.length) return;
    setProgress((prev) => {
      const next: ProgressMap = { ...prev };
      for (const q of activeQuestions) {
        const val = (draftInputs[q.id] !== undefined ? draftInputs[q.id] : prev[q.id]?.answer) || '';
        const isCorrect = evaluatePracticeAnswer(q, val);
        next[q.id] = { answer: val.trim(), checked: true, correct: isCorrect };
      }
      saveProgress(next);
      return next;
    });
  };

  const handleResetDrill = () => {
    if (!activeQuestions.length) return;
    const ids = new Set(activeQuestions.map((q) => q.id));
    setDraftInputs((prev) => {
      const copy = { ...prev };
      ids.forEach((id) => delete copy[id]);
      return copy;
    });
    setProgress((prev) => {
      const copy = { ...prev };
      ids.forEach((id) => delete copy[id]);
      saveProgress(copy);
      return copy;
    });
    setHighlightedSentenceId(null);
  };

  const handleLocateEvidence = useCallback(
    (sentenceId: string) => {
      if (activeSkill === 'listening') {
        setShowScript(true);
      }
      setHighlightedSentenceId(sentenceId);
      window.setTimeout(() => {
        const el = document.getElementById(`ev-${sentenceId}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 80);
      window.setTimeout(() => {
        setHighlightedSentenceId((curr) => (curr === sentenceId ? null : curr));
      }, 4500);
    },
    [activeSkill]
  );

  // Totals for header badges
  const readingTotalQs = useMemo(
    () => metaList.filter((m) => m.skill === 'reading').reduce((s, m) => s + m.questionCount, 0),
    [metaList]
  );
  const listeningTotalQs = useMemo(
    () => metaList.filter((m) => m.skill === 'listening').reduce((s, m) => s + m.questionCount, 0),
    [metaList]
  );
  const totalMastered = useMemo(
    () => Object.values(progress).filter((p) => p.checked && p.correct).length,
    [progress]
  );

  const drillStats = useMemo(() => {
    const total = activeQuestions.length;
    let checked = 0;
    let correct = 0;
    for (const q of activeQuestions) {
      const st = progress[q.id];
      if (st?.checked) {
        checked += 1;
        if (st.correct) correct += 1;
      }
    }
    return { total, checked, correct };
  }, [activeQuestions, progress]);

  // Modal question navigation
  const modalIndex = useMemo(
    () => (modalQuestionId ? activeQuestions.findIndex((q) => q.id === modalQuestionId) : -1),
    [modalQuestionId, activeQuestions]
  );
  const modalQuestion = modalIndex >= 0 ? activeQuestions[modalIndex] : null;
  const modalState = modalQuestion ? progress[modalQuestion.id] : undefined;

  const renderQuestionCard = (q: IeltsPracticeQuestion, sharedOptions?: IeltsOption[]) => {
    const saved = progress[q.id];
    const isChecked = Boolean(saved?.checked);
    const isCorrect = Boolean(saved?.correct);
    const currentVal = getAnswerValue(q.id);
    const optionList: IeltsOption[] = q.options && q.options.length > 0 ? q.options : sharedOptions || [];

    return (
      <div
        key={q.id}
        className={`rounded-xl border p-4 transition-all ${
          isChecked
            ? isCorrect
              ? 'border-emerald-300 dark:border-emerald-800/80 bg-emerald-50/30 dark:bg-emerald-950/15'
              : 'border-rose-300 dark:border-rose-800/80 bg-rose-50/30 dark:bg-rose-950/15'
            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70'
        }`}
      >
        {/* Prompt Header */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
            <span className="inline-flex items-center justify-center min-w-[24px] h-6 px-1.5 mr-2 rounded-md bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-xs font-bold">
              {q.number}
            </span>
            {q.prompt}
          </p>
          {q.wordLimit && (
            <span className="shrink-0 text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60">
              {q.wordLimit}
            </span>
          )}
        </div>

        {/* Input Control by Question Type */}
        {(q.type === 'tfng' || q.type === 'ynng') && (
          <div className="grid grid-cols-3 gap-2">
            {(q.type === 'tfng' ? TFNG_CHOICES : YNNG_CHOICES).map((choice) => {
              const selected = currentVal.toUpperCase() === choice;
              return (
                <button
                  key={choice}
                  type="button"
                  onClick={() => {
                    handleInputChange(q.id, choice);
                    handleCheckSingle(q, choice);
                  }}
                  className={`py-2 px-2 rounded-lg text-xs font-bold border transition-all ${
                    selected
                      ? isChecked
                        ? isCorrect
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-rose-600 text-white border-rose-600'
                        : 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500'
                  }`}
                >
                  {choice}
                </button>
              );
            })}
          </div>
        )}

        {q.type === 'mcq-single' && optionList.length > 0 && (
          <div className="space-y-2">
            {optionList.map((opt) => {
              const selected = currentVal.toUpperCase() === opt.key.toUpperCase();
              const isRightOpt = isChecked && opt.key.toUpperCase() === q.answer.toUpperCase();
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => {
                    handleInputChange(q.id, opt.key);
                    handleCheckSingle(q, opt.key);
                  }}
                  className={`w-full text-left px-3 py-2.5 rounded-lg border text-xs sm:text-sm flex items-start gap-2.5 transition-all ${
                    isRightOpt
                      ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-medium'
                      : selected
                      ? isChecked && !isCorrect
                        ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200'
                        : 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200'
                      : 'border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/50 text-slate-700 dark:text-slate-200 hover:border-indigo-400'
                  }`}
                >
                  <span className="shrink-0 w-6 h-6 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-xs font-bold">
                    {opt.key}
                  </span>
                  <span className="leading-snug pt-0.5">{opt.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {(q.type === 'matching-headings' ||
          q.type === 'matching-info' ||
          q.type === 'matching-features' ||
          q.type === 'matching-endings') && (
          <div className="flex flex-wrap gap-1.5">
            {optionList.map((opt) => {
              const selected = currentVal.toUpperCase() === opt.key.toUpperCase();
              const isRightOpt = isChecked && opt.key.toUpperCase() === q.answer.toUpperCase();
              return (
                <button
                  key={opt.key}
                  type="button"
                  title={opt.label}
                  onClick={() => {
                    handleInputChange(q.id, opt.key);
                    handleCheckSingle(q, opt.key);
                  }}
                  className={`min-w-[40px] px-3 py-2 rounded-lg text-xs font-bold border transition-all ${
                    isRightOpt
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : selected
                      ? isChecked && !isCorrect
                        ? 'bg-rose-600 text-white border-rose-600'
                        : 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                  }`}
                >
                  {opt.key}
                </button>
              );
            })}
          </div>
        )}

        {q.type === 'fill-blank' && (
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={currentVal}
              onChange={(e) => handleInputChange(q.id, e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCheckSingle(q);
              }}
              placeholder="Nhập đáp án (ví dụ: 1 từ hoặc số)..."
              className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="button"
              onClick={() => handleCheckSingle(q)}
              disabled={!currentVal.trim()}
              className="shrink-0 px-3.5 py-2 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white disabled:bg-slate-200 disabled:text-slate-600 dark:disabled:bg-slate-800 dark:disabled:text-slate-400 disabled:cursor-not-allowed transition-colors"
            >
              Kiểm tra
            </button>
          </div>
        )}

        {/* Compact Result Bar + Popup Trigger (NO inline giant explanation dump!) */}
        {isChecked && (
          <div className="mt-3 pt-2.5 border-t border-slate-200/70 dark:border-slate-700/60 flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 text-xs font-semibold">
              {isCorrect ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span className="text-emerald-700 dark:text-emerald-300">
                    Chính xác! Đáp án: <strong>{q.answer}</strong>
                  </span>
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                  <span className="text-rose-700 dark:text-rose-300">
                    Chưa đúng — Đáp án đúng: <strong>{q.answer}</strong>
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {q.evidenceSentenceId && (
                <button
                  type="button"
                  onClick={() => handleLocateEvidence(q.evidenceSentenceId!)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 text-slate-700 dark:text-slate-200 transition-colors"
                >
                  <Crosshair className="w-3.5 h-3.5 text-indigo-500" />
                  Dẫn chứng
                </button>
              )}
              <button
                type="button"
                onClick={() => setModalQuestionId(q.id)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors shadow-sm"
              >
                <Lightbulb className="w-3.5 h-3.5" />
                Xem giải thích chi tiết
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  if (metaLoading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-16 flex flex-col items-center justify-center gap-3 text-slate-500">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
        <p className="text-sm font-medium">Đang tải hệ thống luyện dạng bài IELTS...</p>
      </div>
    );
  }

  if (metaError) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 p-6 text-center space-y-3">
          <AlertTriangle className="w-8 h-8 text-rose-500 mx-auto" />
          <p className="text-sm font-semibold text-rose-800 dark:text-rose-200">{metaError}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-5 sm:py-7 space-y-6">
      {/* Top Breadcrumb & Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
            <Link to="/ielts" className="inline-flex items-center gap-1 hover:underline">
              <ArrowLeft className="w-3.5 h-3.5" />
              Tổng quan IELTS
            </Link>
            <span>/</span>
            <span className="text-slate-500 dark:text-slate-400">Luyện dạng bài & Kiến thức nền</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Luyện dạng bài IELTS Chuyên sâu
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Nắm chiến thuật 3 bước, nhận diện cạm bẫy kinh điển và luyện thực chiến 100% có dẫn chứng + bảng Paraphrasing.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <div className="text-xs">
              <div className="text-slate-500 dark:text-slate-400">Tiến độ toàn bộ</div>
              <div className="font-bold text-emerald-700 dark:text-emerald-300">
                {totalMastered} / {readingTotalQs + listeningTotalQs} câu đúng
              </div>
            </div>
          </div>
          <Link
            to="/ielts/tests"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold shadow-sm transition-colors"
          >
            Kho đề thi IELTS
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Primary Skill Switcher */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => handleSelectSkill('reading')}
          className={`p-3.5 sm:p-4 rounded-2xl border text-left transition-all flex items-center gap-3 ${
            activeSkill === 'reading'
              ? 'border-blue-600 bg-blue-50/80 dark:bg-blue-500/15 ring-1 ring-blue-600/20'
              : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111318] hover:border-zinc-300 dark:hover:border-zinc-700'
          }`}
        >
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              activeSkill === 'reading'
                ? 'bg-blue-600 text-white dark:text-white'
                : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300'
            }`}
          >
            <BookOpen className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="font-bold text-sm sm:text-base text-zinc-900 dark:text-zinc-100 truncate">
              IELTS Reading
            </div>
            <div className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
              7 dạng bài cốt lõi · {readingTotalQs} câu Academic
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => handleSelectSkill('listening')}
          className={`p-3.5 sm:p-4 rounded-2xl border text-left transition-all flex items-center gap-3 ${
            activeSkill === 'listening'
              ? 'border-blue-600 bg-blue-50/80 dark:bg-blue-500/15 ring-1 ring-blue-600/20'
              : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111318] hover:border-zinc-300 dark:hover:border-zinc-700'
          }`}
        >
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              activeSkill === 'listening'
                ? 'bg-blue-600 text-white dark:text-white'
                : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300'
            }`}
          >
            <Headphones className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="font-bold text-sm sm:text-base text-zinc-900 dark:text-zinc-100 truncate">
              IELTS Listening
            </div>
            <div className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
              4 Parts &amp; bẫy Distractor · {listeningTotalQs} câu thực hành
            </div>
          </div>
        </button>
      </div>

      {/* Topic Selector Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {skillTopics.map((topic) => {
          const active = topic.id === selectedTopicId;
          return (
            <button
              key={topic.id}
              type="button"
              data-ielts-topic-card="true"
              data-active={active ? 'true' : 'false'}
              data-preserve-dark={active ? 'true' : undefined}
              onClick={() => setSelectedTopicId(topic.id)}
              className={`p-3.5 rounded-xl border text-left transition-all flex flex-col justify-between gap-2 ${
                active
                  ? 'border-blue-600 bg-blue-600 text-white dark:text-white shadow-sm'
                  : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111318] hover:border-blue-400 dark:hover:border-zinc-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                    active
                      ? 'bg-white/20 text-white dark:text-white'
                      : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300'
                  }`}
                >
                  {topic.badge}
                </span>
                <span
                  className={`text-[11px] font-semibold tabular-nums ${
                    active ? 'text-white/90 dark:text-white/90' : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  {topic.questionCount} câu
                </span>
              </div>
              <div
                className={`text-sm font-bold leading-snug ${
                  active ? 'text-white dark:text-white' : 'text-zinc-900 dark:text-zinc-100'
                }`}
              >
                {topic.shortTitle}
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Lazy-Loaded Topic Body */}
      {topicLoading || !topicDetail ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-7 h-7 animate-spin text-indigo-600" />
          <p className="text-sm text-slate-500">Đang tải chuyên đề...</p>
        </div>
      ) : (
        <div className="space-y-5">
          {/* 3-Step Strategy Box (Collapsible) */}
          <section className="rounded-2xl border border-indigo-200/80 dark:border-indigo-900/60 bg-gradient-to-br from-white via-indigo-50/30 to-white dark:from-slate-900 dark:via-indigo-950/20 dark:to-slate-900 overflow-hidden shadow-sm">
            <button
              type="button"
              onClick={() => setStrategyOpen((v) => !v)}
              className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-blue-50 dark:bg-blue-500/15 border border-blue-200/80 dark:border-blue-500/25 text-blue-700 dark:text-blue-300">
                    <Compass size={14} strokeWidth={1.75} />
                    Khung chiến thuật 3 bước (5 giây nắm bản chất)
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      topicDetail.strategy.inOrder
                        ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300'
                        : 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300'
                    }`}
                  >
                    {topicDetail.strategy.inOrder ? (
                      <>
                        <ListOrdered className="w-3 h-3" />
                        Đáp án theo thứ tự bài
                      </>
                    ) : (
                      <>
                        <Shuffle className="w-3 h-3" />
                        KHÔNG theo thứ tự — Cần Scanning
                      </>
                    )}
                  </span>
                </div>
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                  {topicDetail.title}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                  {topicDetail.strategy.summary5s}
                </p>
              </div>
              <span className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
                {strategyOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </span>
            </button>

            {strategyOpen && (
              <div className="px-5 pb-5 pt-1 border-t border-indigo-100 dark:border-slate-800 space-y-4">
                <p className="flex items-start gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  <Compass size={14} strokeWidth={1.75} className="shrink-0 mt-0.5 text-blue-600 dark:text-blue-400" />
                  <span>
                    <strong className="text-zinc-800 dark:text-zinc-200">Quy luật thứ tự:</strong>{' '}
                    {topicDetail.strategy.orderNoteVi}
                  </span>
                </p>

                {/* 3 Steps */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {topicDetail.strategy.steps.map((step, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-3.5 space-y-1.5"
                    >
                      <div className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400">
                        {step.title}
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {step.detailVi}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Classic Traps */}
                <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/50 p-3.5 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Các cạm bẫy kinh điển cần né
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                    {topicDetail.strategy.classicTraps.map((trap, idx) => (
                      <div key={idx} className="text-xs text-amber-950 dark:text-amber-200/90 leading-relaxed">
                        <strong className="block mb-0.5">{trap.title}:</strong>
                        {trap.detailVi}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Key Signal Chips */}
                {topicDetail.strategy.keySignals && topicDetail.strategy.keySignals.length > 0 && (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mr-1">
                      Từ khóa tín hiệu:
                    </span>
                    {topicDetail.strategy.keySignals.map((sig, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700"
                      >
                        {sig}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* ================= READING WORKSPACE ================= */}
          {topicDetail.skill === 'reading' && topicDetail.passages && currentPassage && (
            <div className="space-y-4">
              {/* Passage Switcher + Toolbar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3">
                <div className="flex items-center gap-2 flex-wrap">
                  {topicDetail.passages.map((p, idx) => {
                    const pCorrect = p.questions.filter((q) => progress[q.id]?.correct).length;
                    const active = idx === activeDrillIndex;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setActiveDrillIndex(idx);
                          setHighlightedSentenceId(null);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                          active
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        <span>Đoạn {idx + 1}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                            active ? 'bg-white/20 text-white' : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {pCorrect}/{p.questions.length}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setShowBilingual((v) => !v)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      showBilingual
                        ? 'bg-blue-600 text-white dark:text-white border-blue-600'
                        : 'bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 border-zinc-200 dark:border-zinc-700 hover:border-blue-400'
                    }`}
                  >
                    <Languages className="w-3.5 h-3.5" />
                    Dịch song ngữ
                  </button>
                  <button
                    type="button"
                    onClick={handleCheckAllInDrill}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white dark:text-white transition-colors"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    Chấm tất cả ({drillStats.correct}/{drillStats.total})
                  </button>
                  <button
                    type="button"
                    onClick={handleResetDrill}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Làm lại
                  </button>
                </div>
              </div>

              {/* Split Screen: Left Passage, Right Questions */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Passage Column */}
                <article className="lg:col-span-7 lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4 shadow-sm">
                  <div className="border-b border-slate-100 dark:border-slate-800 pb-3 space-y-1">
                    <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                      Academic Passage • {currentPassage.topic}
                    </span>
                    <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white leading-snug">
                      {currentPassage.title}
                    </h3>
                    <p className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                      <Lightbulb size={14} strokeWidth={1.75} className="shrink-0 text-zinc-400" />
                      <span>Bôi đen bất kỳ từ hoặc cụm từ tiếng Anh nào trong bài đọc để tra từ điển tức thì.</span>
                    </p>
                  </div>

                  <div className="space-y-4">
                    {currentPassage.paragraphs.map((para) => (
                      <div key={para.id} className="space-y-1.5">
                        <div className="flex items-start gap-2.5">
                          {para.label && (
                            <span className="shrink-0 w-7 h-7 rounded-lg bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-extrabold text-xs flex items-center justify-center mt-0.5">
                              {para.label}
                            </span>
                          )}
                          <div className="text-sm sm:text-[15px] leading-7 text-slate-800 dark:text-slate-200 space-y-2 flex-1">
                            <p>
                              {para.sentences.map((s) => {
                                const highlighted = highlightedSentenceId === s.id;
                                return (
                                  <span
                                    key={s.id}
                                    id={`ev-${s.id}`}
                                    className={`transition-colors duration-300 rounded px-0.5 ${
                                      highlighted
                                        ? 'bg-amber-200/90 dark:bg-amber-500/40 text-slate-950 dark:text-white ring-2 ring-amber-400 animate-pulse'
                                        : ''
                                    }`}
                                  >
                                    {s.en}{' '}
                                  </span>
                                );
                              })}
                            </p>
                            {showBilingual && (
                              <div className="pl-3 border-l-2 border-violet-300 dark:border-violet-700 space-y-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400 italic">
                                {para.sentences.map((s) => (
                                  <p key={`${s.id}-vi`}>{s.vi}</p>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </article>

                {/* Questions Column */}
                <div className="lg:col-span-5 space-y-3.5">
                  {/* Instruction & Shared Options Reference */}
                  <div className="rounded-xl border border-blue-200/80 dark:border-blue-500/25 bg-blue-50/60 dark:bg-blue-500/10 p-3.5 space-y-2.5">
                    <div className="flex items-start gap-1.5 text-xs font-semibold text-blue-900 dark:text-blue-200">
                      <FileText size={14} strokeWidth={1.75} className="shrink-0 mt-0.5 text-blue-600 dark:text-blue-400" />
                      <span>Yêu cầu: {currentPassage.instruction}</span>
                    </div>
                    {currentPassage.sharedOptions && currentPassage.sharedOptions.length > 0 && (
                      <div className="rounded-lg bg-white dark:bg-slate-900/90 border border-indigo-100 dark:border-slate-800 p-3 space-y-1.5">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Danh sách lựa chọn (Shared Options)
                        </div>
                        <div className="space-y-1">
                          {currentPassage.sharedOptions.map((opt) => {
                            const hasPrefix = opt.label.trim().toLowerCase().startsWith(`${opt.key.toLowerCase()}.`);
                            return (
                              <div
                                key={opt.key}
                                className="text-xs text-slate-700 dark:text-slate-200 flex items-start gap-2"
                              >
                                <span className="shrink-0 font-extrabold text-indigo-600 dark:text-indigo-400 min-w-[24px]">
                                  {opt.key}.
                                </span>
                                <span>
                                  {hasPrefix
                                    ? opt.label.trim().slice(opt.key.length + 1).trim()
                                    : opt.label}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Question List */}
                  <div className="space-y-3">
                    {currentPassage.questions.map((q) =>
                      renderQuestionCard(q, currentPassage.sharedOptions)
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= LISTENING WORKSPACE ================= */}
          {topicDetail.skill === 'listening' && topicDetail.drills && currentListeningDrill && (
            <div className="space-y-4">
              {/* Drill Selector + Action Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3">
                <div className="flex items-center gap-2 flex-wrap">
                  {topicDetail.drills.map((d, idx) => {
                    const dCorrect = d.questions.filter((q) => progress[q.id]?.correct).length;
                    const active = idx === activeDrillIndex;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => {
                          setActiveDrillIndex(idx);
                          setHighlightedSentenceId(null);
                          setShowScript(false);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                          active
                            ? 'bg-blue-600 text-white dark:text-white'
                            : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-zinc-700'
                        }`}
                      >
                        <span>Bài nghe {idx + 1}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums ${
                            active
                              ? 'bg-white/20 text-white dark:text-white'
                              : 'bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300'
                          }`}
                        >
                          {dCorrect}/{d.questions.length}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setShowScript((v) => !v)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      showScript
                        ? 'bg-blue-600 text-white dark:text-white border-blue-600'
                        : 'bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 border-zinc-200 dark:border-zinc-700 hover:border-blue-400'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    {showScript ? 'Ẩn Audio Script' : 'Xem Audio Script & Bẫy'}
                  </button>
                  <button
                    type="button"
                    onClick={handleCheckAllInDrill}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white dark:text-white transition-colors"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    Chấm tất cả ({drillStats.correct}/{drillStats.total})
                  </button>
                  <button
                    type="button"
                    onClick={handleResetDrill}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Làm lại
                  </button>
                </div>
              </div>

              {/* Sticky TTS Audio Player */}
              <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111318] text-zinc-900 dark:text-zinc-100 p-4 sm:p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                      <Volume2 className="w-3.5 h-3.5" />
                      Audio luyện nghe · {currentListeningDrill.accentLabel}
                    </div>
                    <h3 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-zinc-100 truncate">
                      {currentListeningDrill.title}
                    </h3>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400">{currentListeningDrill.context}</p>
                  </div>

                  {/* Playback Rate */}
                  <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-1 self-start sm:self-center shrink-0">
                    {PLAYBACK_RATES.map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => handleRateChange(r)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                          playbackRate === r
                            ? 'bg-blue-600 text-white dark:text-white'
                            : 'text-zinc-700 hover:bg-white dark:text-zinc-300 dark:hover:bg-zinc-800'
                        }`}
                      >
                        {r}x
                      </button>
                    ))}
                  </div>
                </div>

                {/* Controls + Progress */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => controllerRef.current?.step(-1)}
                      className="p-2 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800 dark:text-zinc-200 transition-colors"
                      title="Lùi 1 lượt thoại"
                    >
                      <SkipBack className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => controllerRef.current?.togglePlay()}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white dark:text-white font-semibold text-xs sm:text-sm transition-colors"
                    >
                      {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      {isPlaying ? 'Tạm dừng' : 'Phát bài nghe'}
                    </button>
                    <button
                      type="button"
                      onClick={() => controllerRef.current?.step(1)}
                      className="p-2 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800 dark:text-zinc-200 transition-colors"
                      title="Tiến 1 lượt thoại"
                    >
                      <SkipForward className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => controllerRef.current?.playFrom(0)}
                      className="p-2 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800 dark:text-zinc-200 transition-colors"
                      title="Phát lại từ đầu"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Line scrubber */}
                  <div className="flex-1 flex items-center gap-3">
                    <input
                      type="range"
                      min={0}
                      max={Math.max(0, currentListeningDrill.script.length - 1)}
                      value={currentLineIdx}
                      onChange={(e) => {
                        const idx = Number(e.target.value);
                        setCurrentLineIdx(idx);
                        controllerRef.current?.playFrom(idx);
                      }}
                      className="flex-1 accent-blue-600 cursor-pointer"
                    />
                    <span className="text-xs font-mono font-semibold text-zinc-700 dark:text-zinc-300 shrink-0 tabular-nums">
                      Câu {Math.min(currentLineIdx + 1, currentListeningDrill.script.length)} /{' '}
                      {currentListeningDrill.script.length}
                      {currentListeningDrill.script[currentLineIdx]
                        ? ` (${currentListeningDrill.script[currentLineIdx].speaker})`
                        : ''}
                    </span>
                  </div>
                </div>
              </div>

              {/* Optional Map Diagram (Part 2 Map Labelling) */}
              {currentListeningDrill.mapLayout && (
                <div className="rounded-2xl border border-indigo-200 dark:border-indigo-900/60 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-3 shadow-sm">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-extrabold text-sm sm:text-base text-slate-900 dark:text-white">
                      <Compass className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                      {currentListeningDrill.mapLayout.title}
                    </div>
                    <span className="text-xs font-bold px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/60">
                      {currentListeningDrill.mapLayout.compassNote}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-slate-50 dark:bg-slate-950/70 p-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700">
                    {currentListeningDrill.mapLayout.landmarks.map((lm, idx) => (
                      <div
                        key={idx}
                        className={`p-3 rounded-xl border text-xs space-y-1 ${
                          lm.isTarget
                            ? 'bg-emerald-50/90 dark:bg-emerald-950/35 border-emerald-300 dark:border-emerald-800/70'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          {lm.position}
                        </div>
                        <div
                          className={`font-bold leading-snug ${
                            lm.isTarget
                              ? 'text-emerald-900 dark:text-emerald-200'
                              : 'text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {lm.label}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Listening Questions + Optional Script Side-by-Side */}
              <div className={`grid grid-cols-1 ${showScript ? 'lg:grid-cols-12' : ''} gap-5 items-start`}>
                <div className={`${showScript ? 'lg:col-span-6' : 'max-w-4xl mx-auto w-full'} space-y-3.5`}>
                  <div className="rounded-xl border border-blue-200/80 dark:border-blue-500/25 bg-blue-50/60 dark:bg-blue-500/10 p-3.5 space-y-2">
                    <div className="flex items-start gap-1.5 text-xs font-semibold text-blue-900 dark:text-blue-200">
                      <Headphones size={14} strokeWidth={1.75} className="shrink-0 mt-0.5 text-blue-600 dark:text-blue-400" />
                      <span>Yêu cầu: {currentListeningDrill.instruction}</span>
                    </div>
                    {currentListeningDrill.sharedOptions && currentListeningDrill.sharedOptions.length > 0 && (
                      <div className="rounded-lg bg-white dark:bg-slate-900/90 border border-cyan-100 dark:border-slate-800 p-3 space-y-1">
                        {currentListeningDrill.sharedOptions.map((opt) => (
                          <div key={opt.key} className="text-xs text-slate-700 dark:text-slate-200 flex gap-2">
                            <span className="font-extrabold text-cyan-700 dark:text-cyan-400 min-w-[20px]">
                              {opt.key}.
                            </span>
                            <span>{opt.label}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="space-y-3">
                    {currentListeningDrill.questions.map((q) =>
                      renderQuestionCard(q, currentListeningDrill.sharedOptions)
                    )}
                  </div>
                </div>

                {/* Annotated Audio Script Panel */}
                {showScript && (
                  <aside className="lg:col-span-6 lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-3 shadow-sm">
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800 flex-wrap">
                      <h4 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                        <FileText className="w-4 h-4 text-cyan-600" />
                        Audio Script Phân Tích Bẫy (Bấm từng câu để nghe lại)
                      </h4>
                      <div className="flex items-center gap-1.5 text-[10px] font-bold">
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                          Đáp án
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300">
                          Bẫy Distractor
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-cyan-100 dark:bg-cyan-950 text-cyan-700 dark:text-cyan-300">
                          Signposting
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      {currentListeningDrill.script.map((line) => {
                        const isActiveNow =
                          activeScriptLineId === line.id || singleLinePlayingId === line.id;
                        const isHighlighted = highlightedSentenceId === line.id;

                        return (
                          <div
                            key={line.id}
                            id={`ev-${line.id}`}
                            onClick={() => handlePlaySingleLine(line)}
                            className={`p-3 rounded-xl border cursor-pointer transition-all space-y-1 ${
                              isHighlighted
                                ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/40 ring-2 ring-amber-400 animate-pulse'
                                : isActiveNow
                                ? 'border-cyan-500 bg-cyan-50/80 dark:bg-cyan-950/40'
                                : line.isAnswerCue
                                ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/30 dark:bg-emerald-950/15 hover:border-emerald-400'
                                : line.isDistractor
                                ? 'border-rose-200 dark:border-rose-900/60 bg-rose-50/30 dark:bg-rose-950/15 hover:border-rose-400'
                                : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <div className="flex items-center gap-1.5">
                                <Volume2
                                  className={`w-3.5 h-3.5 ${
                                    isActiveNow ? 'text-cyan-600 animate-bounce' : 'text-slate-400'
                                  }`}
                                />
                                <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                                  {line.speaker}
                                </span>
                                {line.questionNumbers && line.questionNumbers.length > 0 && (
                                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                                    Q{line.questionNumbers.join(', Q')}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-1">
                                {line.isSignpost && (
                                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-cyan-100 dark:bg-cyan-950 text-cyan-700 dark:text-cyan-300">
                                    Signposting
                                  </span>
                                )}
                                {line.isDistractor && (
                                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300">
                                    Bẫy
                                  </span>
                                )}
                                {line.isAnswerCue && (
                                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                                    Đáp án
                                  </span>
                                )}
                              </div>
                            </div>
                            <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-100 leading-relaxed">
                              {line.text}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 italic">
                              {line.vi}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </aside>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Popup Explanation Modal */}
      <IeltsPracticeExplanationModal
        question={modalQuestion}
        userAnswer={modalState?.answer || ''}
        isCorrect={Boolean(modalState?.correct)}
        skill={activeSkill}
        onClose={() => setModalQuestionId(null)}
        onLocateEvidence={handleLocateEvidence}
        hasPrev={modalIndex > 0}
        hasNext={modalIndex >= 0 && modalIndex < activeQuestions.length - 1}
        onPrev={() => {
          if (modalIndex > 0) setModalQuestionId(activeQuestions[modalIndex - 1].id);
        }}
        onNext={() => {
          if (modalIndex >= 0 && modalIndex < activeQuestions.length - 1) {
            setModalQuestionId(activeQuestions[modalIndex + 1].id);
          }
        }}
      />
    </div>
  );
};
