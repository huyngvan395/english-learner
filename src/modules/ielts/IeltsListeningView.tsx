import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  FileText,
  GraduationCap,
  Headphones,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Send,
  Timer,
  Volume2,
} from 'lucide-react';
import { IeltsCatalogItem, IeltsListeningTest } from '../../types';
import { useApp } from '../../context/AppContext';
import { loadIeltsCatalog, loadIeltsListeningTest } from '../../utils/ieltsLoader';
import {
  calculateIeltsBand,
  getBandBadgeStyle,
  IeltsUserAnswer,
  isIeltsAnswerCorrect,
} from '../../utils/ieltsScoring';
import {
  SequenceLine,
  SpeechSequenceController,
  speakText,
  stopSpeaking,
} from '../../utils/speech';
import { playCorrect, playSuccess, playWrong } from '../../lib/soundEffects';
import { IeltsQuestionInput } from './IeltsQuestionInput';

const SPEED_OPTIONS = [0.8, 1.0, 1.2] as const;

export const IeltsListeningView: React.FC = () => {
  const { testId: routeTestId } = useParams<{ testId?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const { recordIeltsAttempt } = useApp();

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

  const [listeningCatalog, setListeningCatalog] = useState<IeltsCatalogItem[]>([]);
  const [test, setTest] = useState<IeltsListeningTest | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activePartIdx, setActivePartIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, IeltsUserAnswer>>({});
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [showScript, setShowScript] = useState(false);
  const [activeEvidenceId, setActiveEvidenceId] = useState<string | null>(null);

  // Audio playback state (supports HTMLAudioElement if audioUrl provided, or SpeechSequenceController)
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<number>(1.0);
  const [currentLineIdx, setCurrentLineIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(30 * 60);

  const controllerRef = useRef<SpeechSequenceController | null>(null);
  const startTimeRef = useRef<number>(Date.now());

  // Load ready Listening catalog
  useEffect(() => {
    let mounted = true;
    loadIeltsCatalog()
      .then((items) => {
        if (!mounted) return;
        const readyList = items.filter((i) => i.skill === 'listening' && i.status === 'ready');
        setListeningCatalog(readyList);
        if (!routeTestId && readyList.length > 0) {
          navigate(`/ielts/listening/${readyList[0].id}`, { replace: true });
        }
      })
      .catch((err) => {
        if (mounted) setError(err instanceof Error ? err.message : 'Lỗi tải danh mục IELTS Listening');
      });
    return () => {
      mounted = false;
    };
  }, [routeTestId, navigate]);

  // Load active Listening test JSON
  useEffect(() => {
    if (!routeTestId) return;
    let mounted = true;
    setLoading(true);
    setError(null);
    stopSpeaking();
    loadIeltsListeningTest(routeTestId)
      .then((data) => {
        if (!mounted) return;
        setTest(data);
        setActivePartIdx(0);
        setAnswers({});
        setRevealedIds({});
        setSubmitted(false);
        setShowScript(false);
        setCurrentLineIdx(0);
        setIsPlaying(false);
        setSecondsLeft((data.durationMinutes || 30) * 60);
        startTimeRef.current = Date.now();
      })
      .catch((err) => {
        if (mounted) setError(err instanceof Error ? err.message : 'Lỗi tải đề IELTS Listening');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
      stopSpeaking();
    };
  }, [routeTestId]);

  // Setup SpeechSequenceController for current part
  const currentPart = test?.parts[activePartIdx] || test?.parts[0] || null;

  useEffect(() => {
    controllerRef.current?.stop();
    stopSpeaking();
    setIsPlaying(false);
    setCurrentLineIdx(0);

    if (!currentPart) return;
    const ctrl = new SpeechSequenceController({
      onIndexChange: (idx) => {
        setCurrentLineIdx(Math.max(0, idx));
      },
      onStateChange: (playing) => {
        setIsPlaying(playing);
      },
      onComplete: () => {
        setIsPlaying(false);
      },
    });
    const seqLines: SequenceLine[] = currentPart.script.map((l) => ({
      id: l.id,
      text: l.text,
      accent: l.accent,
      gender: l.voiceGender,
    }));
    ctrl.setLines(seqLines);
    ctrl.setRate(speed);
    controllerRef.current = ctrl;

    return () => {
      ctrl.stop();
    };
  }, [currentPart?.id]);

  // Update playback rate smoothly
  useEffect(() => {
    controllerRef.current?.setRate(speed);
  }, [speed]);

  // Reset on mode switch
  useEffect(() => {
    if (!test) return;
    controllerRef.current?.stop();
    setIsPlaying(false);
    setAnswers({});
    setRevealedIds({});
    setSubmitted(false);
    setShowScript(false);
    setSecondsLeft((test.durationMinutes || 30) * 60);
    startTimeRef.current = Date.now();
  }, [mode, test?.id]);

  // Exam mode 30-min countdown timer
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

  const visibleGroups = useMemo(() => {
    if (!test) return [];
    return test.questionGroups.filter((g) => g.passageOrPartIndex === activePartIdx);
  }, [test, activePartIdx]);

  const handleTogglePlay = () => {
    if (!controllerRef.current || !currentPart) return;
    if (isPlaying) {
      controllerRef.current.pause();
    } else {
      controllerRef.current.playFrom(currentLineIdx);
    }
  };

  const handleSeekLine = (idx: number) => {
    if (!controllerRef.current || !currentPart) return;
    const safeIdx = Math.max(0, Math.min(currentPart.script.length - 1, idx));
    setCurrentLineIdx(safeIdx);
    if (isPlaying) {
      controllerRef.current.playFrom(safeIdx);
    }
  };

  const handleReplaySingleLine = (lineIdx: number) => {
    if (!currentPart) return;
    const line = currentPart.script[lineIdx];
    if (!line) return;
    controllerRef.current?.stop();
    setIsPlaying(false);
    setCurrentLineIdx(lineIdx);
    speakText(line.text, {
      accent: line.accent,
      gender: line.voiceGender,
      rate: speed,
    });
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
    controllerRef.current?.stop();
    playSuccess();
    setSubmitted(true);
    setShowScript(true);

    let correct = 0;
    for (const { group, question } of allQuestions) {
      if (isIeltsAnswerCorrect(question, group.type, answers[question.id])) {
        correct += 1;
      }
    }
    const { scaledOutOf40, bandScore } = calculateIeltsBand(
      correct,
      allQuestions.length,
      'listening'
    );
    const elapsedSeconds = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
    recordIeltsAttempt({
      testId: test.id,
      testTitle: test.title,
      skill: 'listening',
      mode,
      correctCount: correct,
      totalQuestions: allQuestions.length,
      scaledOutOf40,
      bandScore,
      elapsedSeconds,
    });
  };

  const handleLocateEvidence = (partIdx: number, lineId: string) => {
    setActivePartIdx(partIdx);
    setShowScript(true);
    setActiveEvidenceId(null);
    window.setTimeout(() => {
      setActiveEvidenceId(lineId);
      const el = document.getElementById(`ielts-script-${lineId}`);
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
    return {
      correct,
      total: allQuestions.length,
      ...calculateIeltsBand(correct, allQuestions.length, 'listening'),
    };
  }, [submitted, allQuestions, answers]);

  const answeredCount = useMemo(() => {
    return allQuestions.filter(({ question }) => {
      const v = answers[question.id];
      return Array.isArray(v) ? v.length > 0 : Boolean(typeof v === 'string' && v.trim());
    }).length;
  }, [allQuestions, answers]);

  const formatTimer = (sec: number) =>
    `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1E293B] p-12 flex items-center justify-center gap-3 text-slate-600 dark:text-slate-300 shadow-card">
        <Loader2 className="h-5 w-5 animate-spin text-cyan-600 dark:text-cyan-400" />
        Đang tải bài thi IELTS Listening...
      </div>
    );
  }

  if (error || !test || !currentPart) {
    return (
      <div className="rounded-2xl border border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/30 p-6 text-sm text-rose-800 dark:text-rose-200">
        {error || 'Không tìm thấy dữ liệu đề IELTS Listening.'}
      </div>
    );
  }

  const totalLines = Math.max(1, currentPart.script.length);
  const canViewScript = mode === 'practice' || submitted;

  return (
    <div className="space-y-4">
      {/* Top Bar */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-gradient-to-br from-white via-cyan-50/40 to-sky-50/40 dark:from-[#10243C] dark:via-[#111827] dark:to-[#0F172A] p-4 sm:p-5 shadow-card space-y-3.5">
        <div className="flex flex-col 2xl:flex-row 2xl:items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-cyan-100 dark:bg-cyan-500/20 border border-cyan-300 dark:border-cyan-400/35 px-2 py-0.5 text-[11px] font-extrabold text-cyan-800 dark:text-cyan-200">
                Computer-Delivered IELTS Listening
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
            {listeningCatalog.length > 1 && (
              <select
                value={test.id}
                onChange={(e) => navigate(`/ielts/listening/${e.target.value}${mode === 'exam' ? '?mode=exam' : ''}`)}
                aria-label="Chọn đề IELTS Listening"
                className="max-w-[250px] sm:max-w-[290px] truncate rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-200 focus:border-cyan-500 focus:outline-none"
              >
                {listeningCatalog.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title}
                  </option>
                ))}
              </select>
            )}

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
                Thi thử (30p)
              </button>
            </div>

            {mode === 'exam' && (
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 px-3 py-2 text-xs font-mono font-extrabold text-amber-800 dark:text-amber-300">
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
                  controllerRef.current?.stop();
                  setAnswers({});
                  setRevealedIds({});
                  setSubmitted(false);
                  setShowScript(false);
                  setSecondsLeft((test.durationMinutes || 30) * 60);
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

        {/* Band Score Result */}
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
                  Kết quả Listening: {scoreSummary.correct}/{scoreSummary.total} câu đúng (quy đổi {scoreSummary.scaledOutOf40}/40 câu)
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  Audio Script đã mở sẵn bên dưới với nhãn <strong className="text-emerald-700 dark:text-emerald-300">Đáp án</strong> và <strong className="text-amber-700 dark:text-amber-300">Bẫy Distractor</strong>.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Part 1–4 Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-200 dark:border-slate-800/80">
          <div className="flex flex-wrap items-center gap-1.5">
            {test.parts.map((part, idx) => {
              const pQs = allQuestions.filter((x) => x.group.passageOrPartIndex === idx);
              const pDone = pQs.filter(({ question }) => {
                const v = answers[question.id];
                return Array.isArray(v) ? v.length > 0 : Boolean(typeof v === 'string' && v.trim());
              }).length;
              const isActive = activePartIdx === idx;
              return (
                <button
                  key={part.id}
                  type="button"
                  onClick={() => setActivePartIdx(idx)}
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                    isActive
                      ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-sm'
                      : 'border border-slate-200 dark:border-slate-700/70 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-cyan-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span>Part {part.partNumber}</span>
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

          <button
            type="button"
            disabled={!canViewScript}
            onClick={() => setShowScript((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-bold transition ${
              !canViewScript
                ? 'border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900/50 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                : showScript
                ? 'border-cyan-400 dark:border-cyan-400/50 bg-cyan-50 dark:bg-cyan-500/20 text-cyan-800 dark:text-cyan-200'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-cyan-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            {!canViewScript
              ? 'Audio Script (Mở sau khi nộp bài)'
              : showScript
              ? 'Ẩn Audio Script'
              : 'Xem Audio Script & Bẫy Distractor'}
          </button>
        </div>
      </div>

      {/* Sticky Audio Player */}
      <div className="sticky top-14 md:top-16 z-20 rounded-2xl border border-cyan-200 dark:border-cyan-500/35 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-md p-3.5 sm:p-4 shadow-xl space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-md hover:brightness-110 active:scale-95 transition"
              aria-label={isPlaying ? 'Tạm dừng audio' : 'Phát audio'}
            >
              {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 ml-0.5" />}
            </button>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white truncate flex items-center gap-1.5">
                <Headphones className="h-4 w-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
                {currentPart.title}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{currentPart.context}</p>
            </div>
          </div>

          {/* Speed Control (0.8x / 1x / 1.2x) */}
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mr-1">Tốc độ:</span>
            {SPEED_OPTIONS.map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => setSpeed(sp)}
                className={`rounded-lg px-2.5 py-1 text-xs font-extrabold transition ${
                  speed === sp
                    ? 'bg-cyan-600 text-white shadow-sm'
                    : 'border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-cyan-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {sp}x
              </button>
            ))}
          </div>
        </div>

        {/* Native Audio Player if scraped/imported MP3 audioUrl is attached */}
        {currentPart.audioUrl && (
          <div className="pt-1">
            <audio
              key={currentPart.audioUrl}
              controls
              src={currentPart.audioUrl}
              className="w-full h-9 rounded-lg"
            />
          </div>
        )}

        {/* Seek Slider across Part Script Segments */}
        <div className="flex items-center gap-3">
          <span className="text-[11px] font-mono font-bold text-cyan-700 dark:text-cyan-300 shrink-0">
            Đoạn {Math.min(currentLineIdx + 1, totalLines)}/{totalLines}
          </span>
          <input
            type="range"
            min={0}
            max={Math.max(0, totalLines - 1)}
            value={currentLineIdx}
            onChange={(e) => handleSeekLine(Number(e.target.value))}
            aria-label="Tua đoạn thoại IELTS Listening"
            className="w-full accent-cyan-600 dark:accent-cyan-400 cursor-pointer"
          />
          <button
            type="button"
            onClick={() => {
              controllerRef.current?.stop();
              setCurrentLineIdx(0);
              setIsPlaying(false);
            }}
            title="Phát lại từ đầu Part này"
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1 text-[11px] font-bold text-slate-700 dark:text-slate-300 hover:border-cyan-400 hover:text-slate-900 dark:hover:text-white shrink-0 transition"
          >
            Đầu Part
          </button>
        </div>
      </div>

      {/* Main Content: Questions + Optional Split Audio Script */}
      <div className={`grid grid-cols-1 ${showScript && canViewScript ? 'xl:grid-cols-12' : ''} gap-5 items-start`}>
        {/* Questions Column */}
        <div
          className={`${
            showScript && canViewScript ? 'xl:col-span-7' : ''
          } rounded-3xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#111827] p-4 sm:p-6 shadow-card space-y-5`}
        >
          {visibleGroups.map((group) => (
            <div key={group.id} className="space-y-3">
              <div className="rounded-2xl border border-cyan-200 dark:border-cyan-500/30 bg-cyan-50/70 dark:bg-cyan-950/20 p-3.5 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">{group.title}</h2>
                  {group.wordLimit && (
                    <span className="rounded-md bg-amber-100 dark:bg-amber-500/20 border border-amber-300 dark:border-amber-400/40 px-2 py-0.5 text-[10px] font-black text-amber-900 dark:text-amber-200 uppercase">
                      {group.wordLimit}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300">{group.instruction}</p>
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
                      skill="listening"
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

        {/* Audio Script Column (with Answer Cue & Distractor highlights) */}
        {showScript && canViewScript && (
          <div className="xl:col-span-5 rounded-3xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#1E293B] p-4 sm:p-5 shadow-card xl:sticky xl:top-44 xl:max-h-[70vh] xl:overflow-y-auto space-y-3">
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-700/80 pb-2.5">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Audio Script — Part {currentPart.partNumber}
              </h3>
              <div className="flex items-center gap-1.5 text-[10px] font-bold">
                <span className="rounded bg-emerald-100 dark:bg-emerald-500/20 px-1.5 py-0.5 text-emerald-800 dark:text-emerald-300">
                  Đáp án
                </span>
                <span className="rounded bg-amber-100 dark:bg-amber-500/20 px-1.5 py-0.5 text-amber-800 dark:text-amber-200">
                  Bẫy Distractor
                </span>
              </div>
            </div>

            <div className="space-y-2.5">
              {currentPart.script.map((line, idx) => {
                const isCurrent = isPlaying && currentLineIdx === idx;
                const isEv = activeEvidenceId === line.id;
                return (
                  <div
                    key={line.id}
                    id={`ielts-script-${line.id}`}
                    className={`rounded-2xl border p-3 text-xs space-y-1.5 transition ${
                      isEv
                        ? 'evidence-highlight-active border-amber-400'
                        : isCurrent
                        ? 'border-cyan-400 bg-cyan-50 dark:bg-cyan-500/15'
                        : line.isAnswerCue && line.isDistractor
                        ? 'border-amber-300 dark:border-amber-500/40 bg-amber-50/70 dark:bg-amber-950/20'
                        : line.isAnswerCue
                        ? 'border-emerald-300 dark:border-emerald-500/35 bg-emerald-50/70 dark:bg-emerald-950/20'
                        : line.isDistractor
                        ? 'border-rose-300 dark:border-rose-500/35 bg-rose-50/70 dark:bg-rose-950/15'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/75'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-extrabold text-cyan-800 dark:text-cyan-300">{line.speaker}</span>
                        {line.questionNumbers && line.questionNumbers.length > 0 && (
                          <span className="rounded bg-indigo-100 dark:bg-indigo-500/25 px-1.5 py-0.5 text-[10px] font-black text-indigo-800 dark:text-indigo-200">
                            Q{line.questionNumbers.join(', ')}
                          </span>
                        )}
                        {line.isAnswerCue && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-emerald-100 dark:bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" /> Chứa đáp án
                          </span>
                        )}
                        {line.isDistractor && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-amber-100 dark:bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-200">
                            <AlertTriangle className="h-3 w-3" /> Có bẫy Distractor
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleReplaySingleLine(idx)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 px-2 py-1 text-[10px] font-bold text-slate-700 dark:text-slate-200 transition"
                      >
                        <Volume2 className="h-3 w-3 text-cyan-600 dark:text-cyan-300" />
                        Nghe câu này
                      </button>
                    </div>
                    <p className="text-slate-800 dark:text-slate-100 leading-relaxed text-[13px]">{line.text}</p>
                    {line.vi && (
                      <p className="text-cyan-800 dark:text-cyan-200/85 leading-relaxed">{line.vi}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
