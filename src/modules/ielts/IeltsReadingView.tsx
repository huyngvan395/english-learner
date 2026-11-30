import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Award,
  BookOpen,
  Clock,
  Eraser,
  GraduationCap,
  HelpCircle,
  Highlighter,
  Languages,
  Loader2,
  RotateCcw,
  Send,
  Timer,
} from 'lucide-react';
import { IeltsCatalogItem, IeltsReadingTest } from '../../types';
import { useApp } from '../../context/AppContext';
import { loadIeltsCatalog, loadIeltsReadingTest } from '../../utils/ieltsLoader';
import {
  calculateIeltsBand,
  getBandBadgeStyle,
  IeltsUserAnswer,
  isIeltsAnswerCorrect,
} from '../../utils/ieltsScoring';
import { playCorrect, playSuccess, playWrong } from '../../lib/soundEffects';
import { IeltsQuestionInput } from './IeltsQuestionInput';

export const IeltsReadingView: React.FC = () => {
  const { testId: routeTestId } = useParams<{ testId?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const {
    readingHighlights,
    toggleReadingHighlight,
    clearReadingHighlights,
    recordIeltsAttempt,
  } = useApp();

  const mode: 'practice' | 'exam' = searchParams.get('mode') === 'exam' ? 'exam' : 'practice';
  const setMode = (nextMode: 'practice' | 'exam') => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (nextMode === 'practice') next.delete('mode');
        else next.set('mode', 'exam');
        return next;
      },
      { replace: true }
    );
  };

  const [readingCatalog, setReadingCatalog] = useState<IeltsCatalogItem[]>([]);
  const [test, setTest] = useState<IeltsReadingTest | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activePassageIdx, setActivePassageIdx] = useState(0);
  const [mobileTab, setMobileTab] = useState<'passage' | 'questions'>('passage');
  const [answers, setAnswers] = useState<Record<string, IeltsUserAnswer>>({});
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [highlightMode, setHighlightMode] = useState(false);
  const [phraseHighlights, setPhraseHighlights] = useState<Record<string, string[]>>({});
  const [showTranslation, setShowTranslation] = useState(false);
  const [activeEvidenceId, setActiveEvidenceId] = useState<string | null>(null);

  const [secondsLeft, setSecondsLeft] = useState(60 * 60);
  const startTimeRef = useRef<number>(Date.now());
  const passageContainerRef = useRef<HTMLDivElement | null>(null);

  // Load catalog of ready IELTS Reading tests
  useEffect(() => {
    let mounted = true;
    loadIeltsCatalog()
      .then((items) => {
        if (!mounted) return;
        const readyReading = items.filter((i) => i.skill === 'reading' && i.status === 'ready');
        setReadingCatalog(readyReading);
        if (!routeTestId && readyReading.length > 0) {
          navigate(`/ielts/reading/${readyReading[0].id}`, { replace: true });
        }
      })
      .catch((err) => {
        if (mounted) setError(err instanceof Error ? err.message : 'Lỗi tải danh mục IELTS Reading');
      });
    return () => {
      mounted = false;
    };
  }, [routeTestId, navigate]);

  // Load active test JSON
  useEffect(() => {
    if (!routeTestId) return;
    let mounted = true;
    setLoading(true);
    setError(null);
    loadIeltsReadingTest(routeTestId)
      .then((data) => {
        if (!mounted) return;
        setTest(data);
        setActivePassageIdx(0);
        setAnswers({});
        setRevealedIds({});
        setSubmitted(false);
        setActiveEvidenceId(null);
        setSecondsLeft((data.durationMinutes || 60) * 60);
        startTimeRef.current = Date.now();
      })
      .catch((err) => {
        if (mounted) setError(err instanceof Error ? err.message : 'Lỗi tải đề IELTS Reading');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [routeTestId]);

  // Reset state when switching practice <-> exam mode
  useEffect(() => {
    if (!test) return;
    setAnswers({});
    setRevealedIds({});
    setSubmitted(false);
    setActiveEvidenceId(null);
    setSecondsLeft((test.durationMinutes || 60) * 60);
    startTimeRef.current = Date.now();
  }, [mode, test?.id]);

  // Countdown timer for Exam mode (60 minutes)
  useEffect(() => {
    if (mode !== 'exam' || submitted || !test) return;
    const t = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          handleSubmitAll();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [mode, submitted, test, answers]);

  const allQuestions = useMemo(() => {
    if (!test) return [];
    return test.questionGroups.flatMap((g) => g.questions.map((q) => ({ group: g, question: q })));
  }, [test]);

  const currentPassage = test?.passages[activePassageIdx] || test?.passages[0] || null;
  const visibleGroups = useMemo(() => {
    if (!test) return [];
    return test.questionGroups.filter((g) => g.passageOrPartIndex === activePassageIdx);
  }, [test, activePassageIdx]);

  const sentenceMarks = currentPassage ? readingHighlights[currentPassage.id] || [] : [];
  const activePhrases = currentPassage ? phraseHighlights[currentPassage.id] || [] : [];

  const handleHighlightSelectedPhrase = () => {
    if (!currentPassage) return;
    const sel = window.getSelection()?.toString().trim() || '';
    if (sel.length < 2 || sel.length > 400) return;
    setPhraseHighlights((prev) => {
      const existing = prev[currentPassage.id] || [];
      if (existing.includes(sel)) return prev;
      return { ...prev, [currentPassage.id]: [...existing, sel] };
    });
    window.getSelection()?.removeAllRanges();
  };

  const renderTextWithPhraseHighlights = (text: string): React.ReactNode => {
    if (activePhrases.length === 0) return text;
    const escaped = activePhrases
      .filter((p) => p.length >= 2)
      .sort((a, b) => b.length - a.length)
      .map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    if (escaped.length === 0) return text;
    const re = new RegExp(`(${escaped.join('|')})`, 'gi');
    const parts = text.split(re);
    return parts.map((part, idx) =>
      idx % 2 === 1 ? (
        <mark
          key={idx}
          className="rounded bg-amber-300/85 px-0.5 text-slate-950 font-semibold"
        >
          {part}
        </mark>
      ) : (
        <React.Fragment key={idx}>{part}</React.Fragment>
      )
    );
  };

  const handleCheckSingle = (qId: string) => {
    const found = allQuestions.find((x) => x.question.id === qId);
    if (!found) return;
    const ok = isIeltsAnswerCorrect(found.question, found.group.type, answers[qId]);
    if (ok) playCorrect();
    else playWrong();
    setRevealedIds((prev) => ({ ...prev, [qId]: true }));
  };

  const handleSubmitAll = () => {
    if (!test || submitted) return;
    playSuccess();
    setSubmitted(true);
    let correct = 0;
    for (const { group, question } of allQuestions) {
      if (isIeltsAnswerCorrect(question, group.type, answers[question.id])) {
        correct += 1;
      }
    }
    const { scaledOutOf40, bandScore } = calculateIeltsBand(
      correct,
      allQuestions.length,
      'reading'
    );
    const elapsedSeconds = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
    recordIeltsAttempt({
      testId: test.id,
      testTitle: test.title,
      skill: 'reading',
      mode,
      correctCount: correct,
      totalQuestions: allQuestions.length,
      scaledOutOf40,
      bandScore,
      elapsedSeconds,
    });
  };

  const handleLocateEvidence = (passageIdx: number, evidenceId: string) => {
    setMobileTab('passage');
    setActivePassageIdx(passageIdx);
    setActiveEvidenceId(null);
    window.setTimeout(() => {
      setActiveEvidenceId(evidenceId);
      const el = document.getElementById(`ielts-ev-${evidenceId}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 100);
  };

  const scoreSummary = useMemo(() => {
    if (!submitted || allQuestions.length === 0) return null;
    let correct = 0;
    for (const { group, question } of allQuestions) {
      if (isIeltsAnswerCorrect(question, group.type, answers[question.id])) {
        correct += 1;
      }
    }
    const calc = calculateIeltsBand(correct, allQuestions.length, 'reading');
    return { correct, total: allQuestions.length, ...calc };
  }, [submitted, allQuestions, answers]);

  const answeredCount = useMemo(() => {
    return allQuestions.filter(({ question }) => {
      const v = answers[question.id];
      return Array.isArray(v) ? v.length > 0 : Boolean(typeof v === 'string' && v.trim());
    }).length;
  }, [allQuestions, answers]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1E293B] p-12 flex items-center justify-center gap-3 text-slate-600 dark:text-slate-300 shadow-card">
        <Loader2 className="h-5 w-5 animate-spin text-violet-600 dark:text-violet-400" />
        Đang tải bài thi Computer-Delivered IELTS Reading...
      </div>
    );
  }

  if (error || !test || !currentPassage) {
    return (
      <div className="rounded-2xl border border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/30 p-6 text-sm text-rose-800 dark:text-rose-200">
        {error || 'Không tìm thấy dữ liệu đề IELTS Reading.'}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Top Computer-Delivered Control Bar */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-gradient-to-br from-white via-indigo-50/35 to-violet-50/40 dark:from-[#191A38] dark:via-[#111827] dark:to-[#0F172A] p-4 sm:p-5 shadow-card space-y-3.5">
        <div className="flex flex-col 2xl:flex-row 2xl:items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-violet-100 dark:bg-violet-500/20 border border-violet-300 dark:border-violet-400/35 px-2 py-0.5 text-[11px] font-extrabold text-violet-800 dark:text-violet-200">
                Computer-Delivered IELTS Reading
              </span>
              <span className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-bold text-slate-700 dark:text-slate-300">
                {test.bookLabel} • {test.year} • {test.difficulty}
              </span>
            </div>
            <h1 className="mt-1.5 text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white truncate">
              {test.title}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Quick Test Switcher */}
            {readingCatalog.length > 1 && (
              <select
                value={test.id}
                onChange={(e) => navigate(`/ielts/reading/${e.target.value}${mode === 'exam' ? '?mode=exam' : ''}`)}
                aria-label="Chọn đề IELTS Reading"
                className="max-w-[250px] sm:max-w-[290px] truncate rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-200 focus:border-indigo-500 focus:outline-none"
              >
                {readingCatalog.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title}
                  </option>
                ))}
              </select>
            )}

            {/* Mode Switcher */}
            <div className="flex items-center rounded-xl bg-slate-100 dark:bg-slate-900 p-1 border border-slate-200 dark:border-slate-700/80">
              <button
                type="button"
                onClick={() => setMode('practice')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  mode === 'practice'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <GraduationCap className="h-3.5 w-3.5" />
                Luyện tập
              </button>
              <button
                type="button"
                onClick={() => setMode('exam')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  mode === 'exam'
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <Timer className="h-3.5 w-3.5" />
                Thi thử (60p)
              </button>
            </div>

            {mode === 'exam' && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-mono font-extrabold ${
                  secondsLeft <= 300
                    ? 'border-rose-300 dark:border-rose-500/50 bg-rose-50 dark:bg-rose-500/20 text-rose-700 dark:text-rose-200'
                    : 'border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-300'
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                {formatTimer(secondsLeft)}
              </span>
            )}

            {!submitted ? (
              <button
                type="button"
                onClick={handleSubmitAll}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:brightness-110 px-4 py-2 text-xs font-extrabold text-white shadow-sm transition"
              >
                <Send className="h-3.5 w-3.5" />
                Nộp bài &amp; Quy đổi Band ({answeredCount}/{allQuestions.length})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAnswers({});
                  setRevealedIds({});
                  setSubmitted(false);
                  setSecondsLeft((test.durationMinutes || 60) * 60);
                  startTimeRef.current = Date.now();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 px-3.5 py-2 text-xs font-bold text-slate-800 dark:text-white transition"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Làm lại đề
              </button>
            )}
          </div>
        </div>

        {/* Band Score Summary Banner after submit */}
        {scoreSummary && (
          <div className="rounded-2xl border border-emerald-300 dark:border-emerald-500/35 bg-emerald-50/90 dark:bg-emerald-950/25 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-14 w-16 flex-col items-center justify-center rounded-xl border-2 font-black ${getBandBadgeStyle(
                  scoreSummary.clampedPracticeBand
                )}`}
              >
                <span className="text-[9px] uppercase">Band</span>
                <span className="text-xl leading-none">{scoreSummary.bandScore.toFixed(1)}</span>
              </div>
              <div>
                <p className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Award className="h-4 w-4 text-amber-500 dark:text-amber-400" />
                  Kết quả: {scoreSummary.correct}/{scoreSummary.total} câu đúng (quy đổi {scoreSummary.scaledOutOf40}/40 câu chuẩn IELTS)
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  Bấm <strong>Xem giải thích chi tiết</strong> hoặc <strong>Dẫn chứng</strong> ở từng câu để tự cuộn và tô sáng câu bằng chứng trên bài đọc.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Passage Tabs + Reading Tools */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-200 dark:border-slate-800/80">
          <div className="flex flex-wrap items-center gap-1.5">
            {test.passages.map((p, idx) => {
              const pQs = allQuestions.filter((x) => x.group.passageOrPartIndex === idx);
              const pDone = pQs.filter(({ question }) => {
                const v = answers[question.id];
                return Array.isArray(v) ? v.length > 0 : Boolean(typeof v === 'string' && v.trim());
              }).length;
              const isActive = activePassageIdx === idx;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setActivePassageIdx(idx)}
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                    isActive
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm'
                      : 'border border-slate-200 dark:border-slate-700/70 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-indigo-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span>Passage {p.passageNumber}</span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                      isActive
                        ? 'bg-black/25 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {pDone}/{pQs.length}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              data-selection-ignore="true"
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleHighlightSelectedPhrase}
              title="Bôi đen cụm từ hoặc câu tiếng Anh rồi bấm nút này để tô vàng trực tiếp"
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 dark:border-amber-400/45 bg-amber-50 dark:bg-amber-500/15 hover:bg-amber-100 dark:hover:bg-amber-500/25 px-3 py-1.5 text-xs font-bold text-amber-900 dark:text-amber-200 transition"
            >
              <Highlighter className="h-3.5 w-3.5 text-amber-600 dark:text-amber-300" />
              Highlight đoạn bôi đen
            </button>
            <button
              type="button"
              onClick={() => setHighlightMode((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                highlightMode
                  ? 'border-amber-400 bg-amber-100 dark:bg-amber-500/25 text-amber-950 dark:text-amber-100'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Highlighter className="h-3.5 w-3.5" />
              {highlightMode ? 'Bấm câu để tô vàng: BẬT' : 'Tô vàng cả câu'}
            </button>
            {(sentenceMarks.length > 0 || activePhrases.length > 0) && (
              <button
                type="button"
                onClick={() => {
                  clearReadingHighlights(currentPassage.id);
                  setPhraseHighlights((prev) => ({ ...prev, [currentPassage.id]: [] }));
                }}
                title="Xóa toàn bộ highlight ở Passage này"
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-1.5 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-300 transition"
              >
                <Eraser className="h-3.5 w-3.5" />
              </button>
            )}
            {(mode === 'practice' || submitted) && (
              <button
                type="button"
                onClick={() => setShowTranslation((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                  showTranslation
                    ? 'border-cyan-400 dark:border-cyan-400/50 bg-cyan-50 dark:bg-cyan-500/20 text-cyan-800 dark:text-cyan-200'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Languages className="h-3.5 w-3.5" />
                {showTranslation ? 'Đang bật dịch Việt' : 'Dịch song ngữ'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Sticky 2-Tab Switcher */}
      <div className="xl:hidden sticky top-14 md:top-16 z-20 rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-md p-1.5 shadow-lg grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => setMobileTab('passage')}
          className={`min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold transition ${
            mobileTab === 'passage'
              ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
          }`}
        >
          <BookOpen className="h-4 w-4" />
          Bài đọc (Passage {currentPassage.passageNumber})
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('questions')}
          className={`min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold transition ${
            mobileTab === 'questions'
              ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
          }`}
        >
          <HelpCircle className="h-4 w-4" />
          Câu hỏi ({visibleGroups.reduce((sum, g) => sum + g.questions.length, 0)})
        </button>
      </div>

      {/* COMPUTER-DELIVERED SPLIT-SCREEN WORKSPACE */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT PANE: Independently scrollable Passage */}
        <div
          ref={passageContainerRef}
          className={`${
            mobileTab === 'passage' ? 'block' : 'hidden xl:block'
          } xl:col-span-6 rounded-3xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#1E293B] p-5 sm:p-6 shadow-card xl:h-[76vh] xl:overflow-y-auto space-y-4`}
        >
          <div className="border-b border-slate-200 dark:border-slate-700/70 pb-3 space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-md bg-cyan-50 dark:bg-cyan-500/15 border border-cyan-200 dark:border-cyan-500/30 px-2 py-0.5 text-[11px] font-bold text-cyan-800 dark:text-cyan-300">
                Reading Passage {currentPassage.passageNumber} • {currentPassage.topic}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Bôi đen từ để tra nghĩa hoặc cả câu để dịch nhanh
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white leading-snug">
              {currentPassage.title}
            </h2>
            {currentPassage.subtitle && (
              <p className="text-xs sm:text-sm italic text-slate-600 dark:text-slate-300">{currentPassage.subtitle}</p>
            )}
          </div>

          <div className="space-y-4 text-sm sm:text-[15px] leading-relaxed text-slate-800 dark:text-slate-100">
            {currentPassage.paragraphs.map((para) => (
              <div key={para.id} className="space-y-1.5">
                <p className="leading-7">
                  {para.label && (
                    <span className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-md bg-indigo-100 dark:bg-indigo-500/25 border border-indigo-300 dark:border-indigo-400/35 text-xs font-black text-indigo-800 dark:text-indigo-200 align-middle">
                      {para.label}
                    </span>
                  )}
                  {para.sentences.map((s) => {
                    const isEv = activeEvidenceId === s.id;
                    const isMarked = sentenceMarks.includes(s.id);
                    return (
                      <span
                        key={s.id}
                        id={`ielts-ev-${s.id}`}
                        onClick={() => highlightMode && toggleReadingHighlight(currentPassage.id, s.id)}
                        className={`transition ${
                          highlightMode ? 'cursor-pointer hover:bg-amber-200/70 dark:hover:bg-amber-400/20 rounded' : ''
                        } ${
                          isEv
                            ? 'evidence-highlight-active rounded px-0.5'
                            : isMarked
                            ? 'user-highlight-mark rounded px-0.5'
                            : ''
                        }`}
                      >
                        {renderTextWithPhraseHighlights(s.text)}{' '}
                      </span>
                    );
                  })}
                </p>
                {showTranslation && (
                  <div className="rounded-xl border border-cyan-200 dark:border-cyan-500/25 bg-cyan-50/80 dark:bg-cyan-950/25 px-3.5 py-2 text-xs text-cyan-900 dark:text-cyan-100/90 leading-relaxed">
                    {para.sentences.map((s) => s.vi || '').join(' ')}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT PANE: Independently scrollable Questions */}
        <div
          className={`${
            mobileTab === 'questions' ? 'block' : 'hidden xl:block'
          } xl:col-span-6 rounded-3xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#111827] p-4 sm:p-5 shadow-card xl:h-[76vh] xl:overflow-y-auto space-y-5`}
        >
          {visibleGroups.map((group) => (
            <div key={group.id} className="space-y-3">
              <div className="rounded-2xl border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/70 dark:bg-indigo-950/25 p-3.5 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">{group.title}</h3>
                  {group.wordLimit && (
                    <span className="rounded-md bg-amber-100 dark:bg-amber-500/20 border border-amber-300 dark:border-amber-400/40 px-2 py-0.5 text-[10px] font-black text-amber-900 dark:text-amber-200 uppercase">
                      {group.wordLimit}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{group.instruction}</p>

                {/* Shared options box for Matching Headings / Features */}
                {group.sharedOptions && group.sharedOptions.length > 0 && (
                  <div className="mt-2 rounded-xl border border-indigo-200/80 dark:border-slate-800 bg-white dark:bg-slate-950/75 p-3 space-y-1 text-xs text-slate-800 dark:text-slate-200">
                    {group.sharedOptions.map((opt) => (
                      <p key={opt.key} className="leading-relaxed">
                        {opt.label}
                      </p>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-3">
                {group.questions.map((q) => {
                  const isRevealed = submitted || Boolean(revealedIds[q.id]);
                  return (
                    <IeltsQuestionInput
                      key={q.id}
                      group={group}
                      question={q}
                      value={answers[q.id]}
                      isRevealed={isRevealed}
                      mode={mode}
                      skill="reading"
                      onChange={(val) =>
                        setAnswers((prev) => ({ ...prev, [q.id]: val }))
                      }
                      onCheckSingle={() => handleCheckSingle(q.id)}
                      onLocateEvidence={handleLocateEvidence}
                    />
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Computer-Delivered Question Navigator Palette */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-4 py-3 shadow-card flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs font-bold text-slate-600 dark:text-slate-400">
          Bảng điều hướng câu hỏi ({answeredCount}/{allQuestions.length} đã trả lời):
        </span>
        <div className="flex flex-wrap gap-1.5">
          {allQuestions.map(({ group, question }) => {
            const v = answers[question.id];
            const hasAns = Array.isArray(v)
              ? v.length > 0
              : Boolean(typeof v === 'string' && v.trim());
            const revealed = submitted || Boolean(revealedIds[question.id]);
            const ok = revealed && isIeltsAnswerCorrect(question, group.type, v);
            let cls =
              'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:border-indigo-400 hover:text-slate-900 dark:hover:text-white';
            if (revealed) {
              cls = ok
                ? 'border-emerald-500 bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-200'
                : 'border-rose-500 bg-rose-100 dark:bg-rose-500/20 text-rose-800 dark:text-rose-200';
            } else if (hasAns) {
              cls = 'border-indigo-500 bg-indigo-600 text-white';
            }
            return (
              <button
                key={question.id}
                type="button"
                onClick={() => {
                  setActivePassageIdx(group.passageOrPartIndex);
                  setMobileTab('questions');
                  window.setTimeout(() => {
                    document
                      .getElementById(`ielts-q-${question.number}`)
                      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }, 80);
                }}
                className={`h-8 min-w-[32px] rounded-lg border px-2 text-xs font-extrabold transition ${cls}`}
              >
                {question.number}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
