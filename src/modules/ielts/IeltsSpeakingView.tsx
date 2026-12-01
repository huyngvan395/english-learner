import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  EyeOff,
  Loader2,
  Mic,
  MicOff,
  NotebookPen,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Sparkles,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import {
  GeminiModelId,
  IeltsFullTest,
  IeltsSpeakingEvaluationResult,
  IeltsUnifiedCatalogItem,
} from '../../types';
import { loadIeltsFullTest, loadIeltsUnifiedCatalog } from '../../utils/ieltsLoader';
import { getBandBadgeStyle } from '../../utils/ieltsScoring';
import {
  getEffectiveGeminiKey,
  getSavedGeminiModel,
} from '../../utils/geminiWritingService';
import { evaluateIeltsSpeakingWithGemini } from '../../utils/geminiSpeakingService';
import { speakText } from '../../utils/speech';
import { playSuccess } from '../../lib/soundEffects';
import { GeminiSettingsModal } from '../writing/GeminiSettingsModal';

type SpeakingPartTab = 'part1' | 'part2' | 'part3';
type CueCardPhase = 'idle' | 'prep' | 'speak' | 'done';

interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: {
    length: number;
    [idx: number]: {
      isFinal: boolean;
      [altIdx: number]: { transcript: string };
    };
  };
}

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function formatClock(sec: number): string {
  const safe = Math.max(0, sec);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

function getVerdictClasses(verdict: IeltsSpeakingEvaluationResult['verdictLabel']): string {
  if (verdict === 'Xuất sắc') {
    return 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/45 dark:bg-emerald-500/20 dark:text-emerald-200';
  }
  if (verdict === 'Tốt') {
    return 'border-cyan-300 bg-cyan-50 text-cyan-800 dark:border-cyan-500/45 dark:bg-cyan-500/20 dark:text-cyan-200';
  }
  if (verdict === 'Khá ổn') {
    return 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-500/45 dark:bg-amber-500/20 dark:text-amber-200';
  }
  return 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-500/45 dark:bg-rose-500/20 dark:text-rose-200';
}

export const IeltsSpeakingView: React.FC = () => {
  const { testId: routeTestId } = useParams<{ testId?: string }>();
  const navigate = useNavigate();

  const [speakingTests, setSpeakingTests] = useState<IeltsUnifiedCatalogItem[]>([]);
  const [selectedTestId, setSelectedTestId] = useState<string>(routeTestId || '');
  const [fullTest, setFullTest] = useState<IeltsFullTest | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Examiner & Tab state
  const [activePart, setActivePart] = useState<SpeakingPartTab>('part1');
  const [examinerAccent, setExaminerAccent] = useState<'en-GB' | 'en-AU'>('en-GB');
  const [selectedQuestionIdx, setSelectedQuestionIdx] = useState<number>(0);
  const [revealedSamples, setRevealedSamples] = useState<Record<string, boolean>>({});
  const [showSampleNotes, setShowSampleNotes] = useState(false);

  // Part 2 Cue Card timer & scratchpad
  const [cuePhase, setCuePhase] = useState<CueCardPhase>('idle');
  const [cueSecondsLeft, setCueSecondsLeft] = useState<number>(60);
  const [cueTimerPaused, setCueTimerPaused] = useState(false);
  const [cueNotes, setCueNotes] = useState<string>('');

  // Recording & Speech-to-Text state (per part + question key)
  const [transcripts, setTranscripts] = useState<Record<string, string>>({});
  const [interimText, setInterimText] = useState<string>('');
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [recordDurations, setRecordDurations] = useState<Record<string, number>>({});
  const [audioUrls, setAudioUrls] = useState<Record<string, string>>({});
  const [micError, setMicError] = useState<string | null>(null);
  const speechSupported = useMemo(() => Boolean(getSpeechRecognitionCtor()), []);

  // Gemini AI Grading state
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [geminiModel, setGeminiModel] = useState<GeminiModelId>(() => getSavedGeminiModel());
  const [keyStatus, setKeyStatus] = useState(() => getEffectiveGeminiKey());
  const [grading, setGrading] = useState(false);
  const [gradeError, setGradeError] = useState<string | null>(null);
  const [evaluations, setEvaluations] = useState<Record<string, IeltsSpeakingEvaluationResult>>({});
  const [copiedUpgrade, setCopiedUpgrade] = useState(false);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const recordSecondsRef = useRef<number>(0);
  const evalRef = useRef<HTMLDivElement | null>(null);

  // 1. Load catalog & select speaking-enabled test
  useEffect(() => {
    let mounted = true;
    loadIeltsUnifiedCatalog()
      .then((list) => {
        if (!mounted) return;
        const withSpeaking = list.filter((t) => t.status === 'ready' && t.hasSpeaking);
        setSpeakingTests(withSpeaking);
        if (routeTestId) {
          setSelectedTestId(routeTestId);
        } else if (withSpeaking.length > 0) {
          setSelectedTestId(withSpeaking[0].id);
        } else {
          setLoading(false);
          setError('Hiện chưa có đề thi IELTS nào chứa dữ liệu Speaking.');
        }
      })
      .catch((err) => {
        if (mounted) {
          setLoading(false);
          setError(err instanceof Error ? err.message : 'Không thể tải danh mục IELTS Speaking.');
        }
      });
    return () => {
      mounted = false;
    };
  }, [routeTestId]);

  // 2. Load selected Full Test payload
  useEffect(() => {
    if (!selectedTestId) return;
    let mounted = true;
    setLoading(true);
    setError(null);
    loadIeltsFullTest(selectedTestId)
      .then((data) => {
        if (!mounted) return;
        if (!data.speaking?.part1 || !data.speaking?.part2 || !data.speaking?.part3) {
          setError(`Đề "${data.title}" chưa có dữ liệu IELTS Speaking.`);
          setFullTest(null);
        } else {
          setFullTest(data);
          setActivePart('part1');
          setSelectedQuestionIdx(0);
          setCuePhase('idle');
          setCueSecondsLeft(data.speaking.part2.prepSeconds || 60);
          setCueTimerPaused(false);
          setGradeError(null);
        }
      })
      .catch((err) => {
        if (mounted) {
          setError(err instanceof Error ? err.message : 'Không thể tải đề IELTS Speaking.');
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [selectedTestId]);

  const speaking = fullTest?.speaking;

  // Compute unique key for the currently focused prompt (Part 1 question / Part 2 Cue Card / Part 3 question)
  const activePromptContext = useMemo(() => {
    if (!speaking || !fullTest) {
      return { key: '', topic: '', promptText: '', label: '' };
    }
    if (activePart === 'part1') {
      const qs = speaking.part1.questions || [];
      const q = qs[selectedQuestionIdx] || qs[0];
      return {
        key: `${fullTest.id}:p1:${q?.id || '0'}`,
        topic: speaking.part1.topic,
        promptText: q?.question || '',
        label: `Part 1 • Câu ${Math.min(selectedQuestionIdx + 1, qs.length)}/${qs.length}`,
      };
    }
    if (activePart === 'part2') {
      const p2 = speaking.part2;
      const fullCue = `${p2.prompt}\nYou should say:\n- ${p2.bullets.join('\n- ')}${
        p2.endingLine ? `\n${p2.endingLine}` : ''
      }`;
      return {
        key: `${fullTest.id}:p2:cue`,
        topic: p2.topic,
        promptText: fullCue,
        label: 'Part 2 • Cue Card (2 phút)',
      };
    }
    const qs3 = speaking.part3.questions || [];
    const q3 = qs3[selectedQuestionIdx] || qs3[0];
    return {
      key: `${fullTest.id}:p3:${q3?.id || '0'}`,
      topic: speaking.part3.topic,
      promptText: q3?.question || '',
      label: `Part 3 • Câu ${Math.min(selectedQuestionIdx + 1, qs3.length)}/${qs3.length}`,
    };
  }, [speaking, fullTest, activePart, selectedQuestionIdx]);

  const currentTranscript = transcripts[activePromptContext.key] || '';
  const currentAudioUrl = audioUrls[activePromptContext.key] || '';
  const currentEvaluation = evaluations[activePromptContext.key] || null;
  const currentWordCount = countWords(currentTranscript + (interimText ? ` ${interimText}` : ''));

  // Stop recording cleanly helper
  const stopRecording = () => {
    if (recordTimerRef.current !== null) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {
        // Ignore
      }
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // Ignore
      }
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((tr) => tr.stop());
      mediaStreamRef.current = null;
    }
    setIsRecording(false);
    setInterimText('');
  };

  // Cleanup on unmount or when switching test/part/question
  useEffect(() => {
    return () => {
      stopRecording();
    };
  }, [activePromptContext.key]);

  // Part 2 Cue Card Countdown Timer (1 min Prep -> 2 min Speak)
  useEffect(() => {
    if (activePart !== 'part2' || cueTimerPaused || (cuePhase !== 'prep' && cuePhase !== 'speak')) {
      return;
    }
    const id = window.setInterval(() => {
      setCueSecondsLeft((prev) => {
        if (prev <= 1) {
          if (cuePhase === 'prep') {
            setCuePhase('speak');
            return speaking?.part2.speakSeconds || 120;
          }
          setCuePhase('done');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [activePart, cuePhase, cueTimerPaused, speaking]);

  const startRecording = async () => {
    if (!activePromptContext.key) return;
    setMicError(null);
    setGradeError(null);
    const targetKey = activePromptContext.key;

    // 1. Start MediaRecorder for real audio playback
    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;
        audioChunksRef.current = [];
        const recorder = new MediaRecorder(stream);
        mediaRecorderRef.current = recorder;

        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) {
            audioChunksRef.current.push(ev.data);
          }
        };
        recorder.onstop = () => {
          if (audioChunksRef.current.length > 0) {
            const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
            const url = URL.createObjectURL(blob);
            setAudioUrls((prev) => {
              if (prev[targetKey]) URL.revokeObjectURL(prev[targetKey]);
              return { ...prev, [targetKey]: url };
            });
          }
          setRecordDurations((prev) => ({
            ...prev,
            [targetKey]: recordSecondsRef.current,
          }));
        };
        recorder.start();
      } catch {
        setMicError(
          'Trình duyệt chưa cấp quyền Micro hoặc không tìm thấy micro. Bạn vẫn có thể gõ/chỉnh sửa câu trả lời trực tiếp ở khung Transcript bên dưới.'
        );
      }
    }

    // 2. Start Web Speech Recognition (live English transcription)
    const RecognitionCtor = getSpeechRecognitionCtor();
    if (RecognitionCtor) {
      try {
        const rec = new RecognitionCtor();
        rec.lang = examinerAccent === 'en-AU' ? 'en-AU' : 'en-GB';
        rec.continuous = true;
        rec.interimResults = true;

        rec.onresult = (event) => {
          let finalChunk = '';
          let interimChunk = '';
          for (let i = event.resultIndex; i < event.results.length; i += 1) {
            const seg = event.results[i][0]?.transcript || '';
            if (event.results[i].isFinal) {
              finalChunk += seg;
            } else {
              interimChunk += seg;
            }
          }
          if (finalChunk.trim()) {
            setTranscripts((prev) => {
              const existing = (prev[targetKey] || '').trim();
              return {
                ...prev,
                [targetKey]: existing ? `${existing} ${finalChunk.trim()}` : finalChunk.trim(),
              };
            });
          }
          setInterimText(interimChunk.trim());
        };

        rec.onerror = (ev) => {
          if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
            setMicError('Quyền nhận diện giọng nói bị chặn. Hãy cho phép Micro hoặc nhập/chỉnh transcript thủ công.');
          }
        };

        rec.start();
        recognitionRef.current = rec;
      } catch {
        // Fallback smoothly to MediaRecorder / manual editing
      }
    }

    setRecordSeconds(0);
    recordSecondsRef.current = 0;
    setIsRecording(true);
    recordTimerRef.current = window.setInterval(() => {
      recordSecondsRef.current += 1;
      setRecordSeconds(recordSecondsRef.current);
    }, 1000);
  };

  const handleClearRecording = () => {
    stopRecording();
    const k = activePromptContext.key;
    if (!k) return;
    setTranscripts((prev) => ({ ...prev, [k]: '' }));
    setAudioUrls((prev) => {
      if (prev[k]) URL.revokeObjectURL(prev[k]);
      const next = { ...prev };
      delete next[k];
      return next;
    });
    setRecordDurations((prev) => {
      const next = { ...prev };
      delete next[k];
      return next;
    });
    setGradeError(null);
  };

  const handleGradeSpeaking = async () => {
    if (isRecording) stopRecording();
    if (!activePromptContext.key || !currentTranscript.trim()) return;
    setGrading(true);
    setGradeError(null);
    try {
      const result = await evaluateIeltsSpeakingWithGemini({
        part: activePart,
        topic: activePromptContext.topic,
        questionOrCueCard: activePromptContext.promptText,
        transcript: currentTranscript,
        durationSec: recordDurations[activePromptContext.key],
        model: geminiModel,
      });
      setEvaluations((prev) => ({ ...prev, [activePromptContext.key]: result }));
      playSuccess();
      window.setTimeout(() => {
        evalRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    } catch (err) {
      setGradeError(err instanceof Error ? err.message : 'Lỗi chấm điểm IELTS Speaking.');
    } finally {
      setGrading(false);
    }
  };

  const handleCopyUpgrade = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedUpgrade(true);
      window.setTimeout(() => setCopiedUpgrade(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const speakAsExaminer = (text: string) => {
    speakText(text, {
      accent: examinerAccent,
      rate: 0.95,
    });
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-12 flex items-center justify-center gap-3 text-slate-600 dark:text-slate-300">
        <Loader2 className="h-5 w-5 animate-spin text-emerald-600 dark:text-emerald-400" />
        Đang mở phòng thi IELTS Speaking...
      </div>
    );
  }

  if (error || !fullTest || !speaking) {
    return (
      <div className="rounded-2xl border border-rose-300 bg-rose-50 dark:border-rose-500/40 dark:bg-rose-950/30 p-6 space-y-3">
        <p className="text-sm font-bold text-rose-800 dark:text-rose-200">
          {error || 'Không tìm thấy dữ liệu IELTS Speaking.'}
        </p>
        <Link
          to="/ielts/tests"
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-xs font-extrabold text-white transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Quay lại Kho đề thi IELTS
        </Link>
      </div>
    );
  }

  const activePartQuestions =
    activePart === 'part1'
      ? speaking.part1.questions
      : activePart === 'part3'
      ? speaking.part3.questions
      : [];

  const activePartVocab =
    activePart === 'part1'
      ? speaking.part1.band75Vocab
      : activePart === 'part2'
      ? speaking.part2.band75Vocab
      : speaking.part3.band75Vocab;

  return (
    <div className="space-y-5">
      {/* Top Exam Room Header Banner */}
      <div className="rounded-3xl border border-emerald-200 dark:border-emerald-500/35 bg-gradient-to-br from-emerald-50 via-white to-teal-50/70 dark:from-[#10243C] dark:via-[#111827] dark:to-[#0F172A] p-4 sm:p-6 shadow-sm dark:shadow-card space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-100 px-3 py-0.5 text-[11px] font-extrabold text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200">
                <Mic className="h-3.5 w-3.5" />
                IELTS Speaking Exam Simulator • AI Chấm Band 9.0
              </span>
              <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {fullTest.source} • {fullTest.year}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {fullTest.title} — Speaking (Part 1, 2 &amp; 3)
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Test Switcher */}
            {speakingTests.length > 1 && (
              <select
                value={selectedTestId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setSelectedTestId(nextId);
                  navigate(`/ielts/speaking/${nextId}`);
                }}
                aria-label="Chọn đề thi IELTS Speaking"
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 focus:border-emerald-500 focus:outline-none"
              >
                {speakingTests.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            )}

            {/* Examiner Accent */}
            <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5">
              {(
                [
                  { id: 'en-GB', label: 'Giọng UK' },
                  { id: 'en-AU', label: 'Giọng AU' },
                ] as const
              ).map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => setExaminerAccent(acc.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                    examinerAccent === acc.id
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {acc.label}
                </button>
              ))}
            </div>

            {/* Zero-Config AI Status Badge (click for optional personal key override) */}
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              title="Tùy chọn Google Gemini AI (dùng khóa mặc định hoặc nhập key cá nhân)"
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-extrabold transition ${
                keyStatus.source !== 'none'
                  ? 'border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 dark:border-emerald-500/45 dark:bg-emerald-500/15 dark:hover:bg-emerald-500/25 dark:text-emerald-200'
                  : 'border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 dark:border-amber-400/50 dark:bg-amber-500/15 dark:text-amber-200'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  keyStatus.source !== 'none' ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              <span>{keyStatus.source !== 'none' ? 'AI Đã sẵn sàng' : 'Tùy chọn AI'}</span>
              <Settings className="h-3.5 w-3.5 opacity-75" />
            </button>

            <Link
              to="/ielts/tests"
              className="inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Kho đề
            </Link>
          </div>
        </div>

        {/* 3 Part Switcher Tabs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-slate-200/80 dark:border-slate-800/80">
          {(
            [
              {
                id: 'part1',
                title: 'Part 1 • Interview',
                sub: `${speaking.part1.questions.length} câu hỏi • 4–5 phút`,
              },
              {
                id: 'part2',
                title: 'Part 2 • Cue Card',
                sub: '1p chuẩn bị + 2p nói & nháp',
              },
              {
                id: 'part3',
                title: 'Part 3 • Discussion',
                sub: `${speaking.part3.questions.length} câu phân tích sâu • 4–5p`,
              },
            ] as const
          ).map((tab) => {
            const active = activePart === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  stopRecording();
                  setActivePart(tab.id);
                  setSelectedQuestionIdx(0);
                  setGradeError(null);
                }}
                className={`rounded-2xl border p-3 text-left transition ${
                  active
                    ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                    : 'border-slate-200 bg-white hover:border-emerald-400 text-slate-800 dark:border-slate-800 dark:bg-slate-900/80 dark:hover:border-emerald-500/50 dark:text-slate-200'
                }`}
              >
                <div className={`text-sm font-extrabold ${active ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
                  {tab.title}
                </div>
                <div className={`text-xs mt-0.5 ${active ? 'text-white/90' : 'text-slate-500 dark:text-slate-400'}`}>
                  {tab.sub}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Two-Column Exam Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN: Examiner Prompt, Questions / Cue Card & Band 7.5+ Vocab */}
        <div className="xl:col-span-6 space-y-4">
          {/* PART 1 & PART 3 QUESTION CARDS */}
          {(activePart === 'part1' || activePart === 'part3') && (
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-4 shadow-sm dark:shadow-none">
              <div className="flex items-start justify-between gap-3 flex-wrap border-b border-slate-100 dark:border-slate-800 pb-3">
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                    {activePart === 'part1' ? 'Part 1 • Everyday Interview' : 'Part 3 • Abstract Discussion'}
                  </span>
                  <h2 className="text-lg font-extrabold text-slate-900 dark:text-white mt-0.5">
                    Topic: {activePart === 'part1' ? speaking.part1.topic : speaking.part3.topic}
                  </h2>
                  {activePart === 'part1' && speaking.part1.introEn && (
                    <p className="text-xs italic text-slate-600 dark:text-slate-400 mt-1">
                      “{speaking.part1.introEn}”
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-3">
                {activePartQuestions.map((q, idx) => {
                  const isFocused = idx === selectedQuestionIdx;
                  const sampleKey = `${fullTest.id}-${q.id}`;
                  const sampleOpen = Boolean(revealedSamples[sampleKey]);
                  const qPromptKey = `${fullTest.id}:${activePart === 'part1' ? 'p1' : 'p3'}:${q.id}`;
                  const qEval = evaluations[qPromptKey];

                  return (
                    <div
                      key={q.id}
                      onClick={() => {
                        if (idx !== selectedQuestionIdx) {
                          stopRecording();
                          setSelectedQuestionIdx(idx);
                          setGradeError(null);
                        }
                      }}
                      className={`rounded-2xl border p-4 cursor-pointer transition space-y-2.5 ${
                        isFocused
                          ? 'border-emerald-500 bg-emerald-50/60 dark:border-emerald-500/60 dark:bg-emerald-950/25 ring-1 ring-emerald-500/30'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold ${
                              isFocused
                                ? 'bg-emerald-600 text-white'
                                : 'bg-white border border-slate-300 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <p className="text-sm sm:text-[15px] font-bold text-slate-900 dark:text-white leading-snug">
                            {q.question}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {qEval && (
                            <span
                              className={`rounded-md border px-2 py-0.5 text-[10px] font-black ${getBandBadgeStyle(
                                qEval.overallBand
                              )}`}
                            >
                              Band {qEval.overallBand.toFixed(1)}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              speakAsExaminer(q.question);
                            }}
                            title="Giám khảo đọc câu hỏi"
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white hover:bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:hover:bg-emerald-500/25 dark:text-emerald-200 transition"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                            Đọc đề
                          </button>
                        </div>
                      </div>

                      {q.followUpHintVi && (
                        <p className="text-xs text-slate-600 dark:text-slate-400 pl-8">
                          💡 <strong>Gợi ý ý tưởng:</strong> {q.followUpHintVi}
                        </p>
                      )}

                      {q.sampleAnswer && (
                        <div className="pl-8 pt-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setRevealedSamples((prev) => ({ ...prev, [sampleKey]: !prev[sampleKey] }));
                            }}
                            className="inline-flex items-center gap-1 text-xs font-bold text-indigo-700 hover:text-indigo-900 dark:text-indigo-300 dark:hover:text-indigo-200"
                          >
                            {sampleOpen ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                            {sampleOpen ? 'Ẩn câu trả lời mẫu' : 'Xem câu trả lời mẫu Band 7.5+'}
                          </button>
                          {sampleOpen && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="mt-2 rounded-xl border border-indigo-200 bg-white p-3 text-xs sm:text-sm text-slate-800 dark:border-indigo-500/30 dark:bg-slate-950/70 dark:text-slate-200 leading-relaxed space-y-2"
                            >
                              <p>{q.sampleAnswer}</p>
                              <button
                                type="button"
                                onClick={() => speakAsExaminer(q.sampleAnswer || '')}
                                className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 px-2.5 py-1 text-[11px] font-bold text-indigo-800 dark:border-indigo-500/35 dark:bg-indigo-500/15 dark:text-indigo-200"
                              >
                                <Volume2 className="h-3 w-3" />
                                Nghe câu mẫu
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* PART 2 CUE CARD + 1-MIN PREP / 2-MIN SPEAK TIMER + SCRATCHPAD */}
          {activePart === 'part2' && (
            <div className="space-y-4">
              {/* Official Cue Card Box */}
              <div className="rounded-3xl border-2 border-amber-300 dark:border-amber-500/45 bg-gradient-to-br from-amber-50/80 via-white to-orange-50/40 dark:from-[#1B192E] dark:via-[#111827] dark:to-[#0F172A] p-5 sm:p-6 shadow-sm space-y-4">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/20 dark:text-amber-200">
                      CANDIDATE TASK CARD • PART 2
                    </span>
                    <h2 className="text-lg font-extrabold text-slate-900 dark:text-white mt-1.5">
                      {speaking.part2.topic}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => speakAsExaminer(activePromptContext.promptText)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-white hover:bg-amber-50 px-3 py-2 text-xs font-extrabold text-amber-900 shadow-sm dark:border-amber-500/40 dark:bg-amber-500/15 dark:hover:bg-amber-500/25 dark:text-amber-200 transition"
                  >
                    <Volume2 className="h-4 w-4" />
                    Giám khảo đọc Cue Card
                  </button>
                </div>

                <div className="rounded-2xl border border-amber-200/90 dark:border-slate-700/80 bg-white dark:bg-slate-950/60 p-4 space-y-2.5 text-sm text-slate-900 dark:text-slate-100">
                  <p className="font-extrabold text-base leading-snug">{speaking.part2.prompt}</p>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 pt-1">
                    You should say:
                  </p>
                  <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-800 dark:text-slate-200">
                    {speaking.part2.bullets.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                  {speaking.part2.endingLine && (
                    <p className="font-semibold italic text-slate-700 dark:text-slate-300 pt-1">
                      {speaking.part2.endingLine}
                    </p>
                  )}
                </div>

                {/* Two-Phase Countdown Timer (1 min Prep -> 2 min Speak) */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-2xl border font-black ${
                        cuePhase === 'speak'
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-500/20 dark:text-emerald-300'
                          : cuePhase === 'prep'
                          ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/20 dark:text-amber-300'
                          : 'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      <Clock className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {cuePhase === 'prep'
                          ? 'Giai đoạn 1: Chuẩn bị dàn ý (1 phút)'
                          : cuePhase === 'speak'
                          ? 'Giai đoạn 2: Trình bày Cue Card (2 phút)'
                          : cuePhase === 'done'
                          ? 'Hết giờ 2 phút nói!'
                          : 'Đồng hồ mô phỏng Part 2'}
                      </div>
                      <div className="text-2xl font-black font-mono text-slate-900 dark:text-white leading-tight">
                        {formatClock(cueSecondsLeft)}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {cuePhase === 'idle' || cuePhase === 'done' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setCuePhase('prep');
                            setCueSecondsLeft(speaking.part2.prepSeconds || 60);
                            setCueTimerPaused(false);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 px-3 py-2 text-xs font-extrabold text-white transition"
                        >
                          <Play className="h-3.5 w-3.5" />
                          Bắt đầu 1p chuẩn bị
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setCuePhase('speak');
                            setCueSecondsLeft(speaking.part2.speakSeconds || 120);
                            setCueTimerPaused(false);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-3 py-2 text-xs font-extrabold text-white transition"
                        >
                          <Mic className="h-3.5 w-3.5" />
                          Nói ngay 2 phút
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => setCueTimerPaused((p) => !p)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-200"
                        >
                          {cueTimerPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                          {cueTimerPaused ? 'Tiếp tục' : 'Tạm dừng'}
                        </button>
                        {cuePhase === 'prep' && (
                          <button
                            type="button"
                            onClick={() => {
                              setCuePhase('speak');
                              setCueSecondsLeft(speaking.part2.speakSeconds || 120);
                              setCueTimerPaused(false);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-3 py-2 text-xs font-extrabold text-white"
                          >
                            Chuyển sang 2p nói
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setCuePhase('idle');
                            setCueSecondsLeft(speaking.part2.prepSeconds || 60);
                            setCueTimerPaused(false);
                          }}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs font-bold text-slate-600 dark:text-slate-300"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* 1-Minute Scratchpad */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-800 dark:text-slate-200">
                      <NotebookPen className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                      Khung ghi chú nháp (1 phút chuẩn bị từ khóa)
                    </label>
                    {speaking.part2.sampleNotes && speaking.part2.sampleNotes.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowSampleNotes((v) => !v)}
                        className="text-xs font-bold text-indigo-700 dark:text-indigo-300 hover:underline"
                      >
                        {showSampleNotes ? 'Ẩn dàn ý mẫu' : 'Xem dàn ý nháp mẫu'}
                      </button>
                    )}
                  </div>
                  <textarea
                    rows={4}
                    value={cueNotes}
                    onChange={(e) => setCueNotes(e.target.value)}
                    placeholder="Ghi nhanh từ khóa cho từng gạch đầu dòng (Who / Where / Details / Feelings)..."
                    className="w-full rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950/90 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                  />
                  {showSampleNotes && speaking.part2.sampleNotes && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50/70 dark:border-amber-500/30 dark:bg-amber-950/25 p-3 text-xs text-amber-950 dark:text-amber-200 space-y-1">
                      <div className="font-extrabold">Gợi ý ghi chú 1 phút:</div>
                      {speaking.part2.sampleNotes.map((n, idx) => (
                        <div key={idx}>• {n}</div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Collapsible Band 8.0 Model Answer */}
                {speaking.part2.modelAnswer && (
                  <div className="pt-1 border-t border-amber-200/80 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() =>
                        setRevealedSamples((prev) => ({
                          ...prev,
                          [`${fullTest.id}-p2-model`]: !prev[`${fullTest.id}-p2-model`],
                        }))
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-extrabold text-indigo-700 dark:text-indigo-300 hover:underline"
                    >
                      {revealedSamples[`${fullTest.id}-p2-model`] ? (
                        <EyeOff className="h-3.5 w-3.5" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" />
                      )}
                      {revealedSamples[`${fullTest.id}-p2-model`]
                        ? 'Ẩn bài nói mẫu Band 8.0'
                        : 'Xem bài nói mẫu Band 8.0 (tham khảo sau khi nói)'}
                    </button>
                    {revealedSamples[`${fullTest.id}-p2-model`] && (
                      <div className="mt-2.5 rounded-2xl border border-indigo-200 bg-white dark:border-indigo-500/30 dark:bg-slate-950/70 p-4 space-y-2.5 text-sm text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                        <p>{speaking.part2.modelAnswer}</p>
                        <button
                          type="button"
                          onClick={() => speakAsExaminer(speaking.part2.modelAnswer)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 text-xs font-bold text-indigo-800 dark:border-indigo-500/35 dark:bg-indigo-500/20 dark:text-indigo-200"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          Nghe giám khảo đọc bài mẫu
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Band 7.5+ Vocabulary & Idioms Box */}
          {activePartVocab && activePartVocab.length > 0 && (
            <div className="rounded-3xl border border-indigo-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-3 shadow-sm dark:shadow-none">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                <BookOpen className="h-4 w-4" />
                Từ vựng &amp; Cụm diễn đạt ăn điểm Band 7.5+ (Bấm để nghe phát âm)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {activePartVocab.map((v, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => speakAsExaminer(v.phrase)}
                    className="rounded-xl border border-slate-200 bg-slate-50/80 hover:border-indigo-400 hover:bg-indigo-50/50 dark:border-slate-800 dark:bg-slate-900/70 dark:hover:border-indigo-500/50 p-3 text-left transition group"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm font-extrabold text-indigo-800 dark:text-indigo-300">
                        {v.phrase}
                      </span>
                      <Volume2 className="h-3.5 w-3.5 text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-300 shrink-0" />
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{v.meaningVi}</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Recording Studio, Real-Time Transcript & Gemini AI Band Grader */}
        <div className="xl:col-span-6 space-y-4">
          <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-4 shadow-sm dark:shadow-none">
            <div className="flex items-center justify-between gap-2 flex-wrap border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
                  Phòng thu &amp; Chuyển giọng nói thành văn bản
                </span>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                  {activePromptContext.label}
                </h2>
              </div>
              <span className="rounded-full border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-900 px-2.5 py-1 text-xs font-bold text-slate-700 dark:text-slate-300">
                {currentWordCount} từ
              </span>
            </div>

            {/* Active Question Preview */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/60 p-3.5 text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-line">
              {activePromptContext.promptText}
            </div>

            {!speechSupported && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 dark:border-amber-500/35 dark:bg-amber-950/30 p-3 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
                <span>
                  Trình duyệt này chưa hỗ trợ Web Speech API nhận diện giọng nói tự động (khuyên dùng Chrome/Edge). Bạn vẫn có thể bấm thu âm để nghe lại giọng mình và gõ/chỉnh sửa câu trả lời ở khung bên dưới để chấm AI.
                </span>
              </div>
            )}

            {micError && (
              <div className="rounded-xl border border-rose-300 bg-rose-50 dark:border-rose-500/40 dark:bg-rose-950/30 p-3 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
                <span>{micError}</span>
              </div>
            )}

            {/* Mic Controls + Live Status */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/60 dark:bg-emerald-950/20 p-3.5">
              <div className="flex items-center gap-2.5">
                {!isRecording ? (
                  <button
                    type="button"
                    onClick={startRecording}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2.5 text-xs sm:text-sm font-extrabold text-white shadow-sm transition active:scale-[0.98]"
                  >
                    <Mic className="h-4 w-4" />
                    Bắt đầu nói (Thu âm + STT)
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopRecording}
                    className="inline-flex items-center gap-2 rounded-xl bg-rose-600 hover:bg-rose-500 px-4 py-2.5 text-xs sm:text-sm font-extrabold text-white shadow-sm transition animate-pulse"
                  >
                    <Square className="h-4 w-4 fill-current" />
                    Dừng thu âm ({formatClock(recordSeconds)})
                  </button>
                )}

                {(currentTranscript || currentAudioUrl) && !isRecording && (
                  <button
                    type="button"
                    onClick={handleClearRecording}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-3 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-300 transition"
                    title="Xóa bản ghi & transcript hiện tại"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Làm lại
                  </button>
                )}
              </div>

              <div className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                {isRecording ? (
                  <>
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-500 animate-ping" />
                    Đang lắng nghe ({examinerAccent})...
                  </>
                ) : (
                  <>
                    <MicOff className="h-3.5 w-3.5 text-slate-400" />
                    <span className="text-slate-600 dark:text-slate-400">
                      {recordDurations[activePromptContext.key]
                        ? `Đã thu ${recordDurations[activePromptContext.key]}s`
                        : 'Sẵn sàng thu âm'}
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Recorded Audio Playback */}
            {currentAudioUrl && (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 p-3 space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  Nghe lại bản ghi giọng nói của bạn
                </div>
                <audio controls src={currentAudioUrl} className="w-full h-9" />
              </div>
            )}

            {/* Editable Real-Time Transcript */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-extrabold text-slate-700 dark:text-slate-300">
                  Transcript câu trả lời (tự động nhận diện — có thể chỉnh nhẹ trước khi chấm)
                </label>
              </div>
              <textarea
                rows={activePart === 'part2' ? 8 : 5}
                value={currentTranscript}
                onChange={(e) =>
                  setTranscripts((prev) => ({ ...prev, [activePromptContext.key]: e.target.value }))
                }
                placeholder="Bấm 'Bắt đầu nói' để nói trực tiếp bằng tiếng Anh, hoặc gõ câu trả lời của bạn vào đây..."
                className="w-full rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950/90 px-4 py-3 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 leading-relaxed focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              {interimText && (
                <p className="text-xs italic text-emerald-700 dark:text-emerald-300 px-1">
                  Đang nhận diện: “{interimText}...”
                </p>
              )}
            </div>

            {gradeError && (
              <div className="rounded-xl border border-rose-300 bg-rose-50 dark:border-rose-500/40 dark:bg-rose-950/30 p-3 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
                <span>{gradeError}</span>
              </div>
            )}

            {/* AI Grade Button */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Chấm 4 tiêu chí chuẩn IDP/BC: FC • LR • GRA • Pronunciation/Naturalness
              </span>
              <button
                type="button"
                disabled={grading || currentWordCount < 4}
                onClick={handleGradeSpeaking}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 via-violet-600 to-emerald-600 hover:brightness-110 disabled:cursor-not-allowed px-5 py-3 text-xs sm:text-sm font-extrabold text-white shadow-sm transition"
              >
                {grading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Gemini AI đang chấm Band Speaking...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Chấm điểm IELTS Speaking bằng Gemini AI
                  </>
                )}
              </button>
            </div>
          </div>

          {/* GEMINI SPEAKING EVALUATION PANEL */}
          {currentEvaluation && (
            <div
              ref={evalRef}
              className="rounded-3xl border border-indigo-200 dark:border-indigo-500/35 bg-white dark:bg-[#111827] p-5 sm:p-6 shadow-sm dark:shadow-card space-y-5"
            >
              {/* Overall Band Banner */}
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
                <div className="flex items-center gap-4">
                  <div
                    className={`flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-2xl border-2 font-black ${getBandBadgeStyle(
                      currentEvaluation.overallBand
                    )}`}
                  >
                    <span className="text-[10px] uppercase tracking-wider">Band</span>
                    <span className="text-3xl leading-none">
                      {currentEvaluation.overallBand.toFixed(1)}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-extrabold ${getVerdictClasses(
                          currentEvaluation.verdictLabel
                        )}`}
                      >
                        {currentEvaluation.verdictLabel}
                      </span>
                      <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-800 dark:border-indigo-500/35 dark:bg-indigo-500/20 dark:text-indigo-200">
                        CEFR {currentEvaluation.cefrLevel}
                      </span>
                      {currentEvaluation.modelUsed && (
                        <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-mono text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          {currentEvaluation.modelUsed}
                        </span>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                      {currentEvaluation.summaryFeedbackVi}
                    </p>
                  </div>
                </div>
              </div>

              {/* 4 IELTS Speaking Criteria */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(
                  [
                    {
                      key: 'fluencyCoherence',
                      title: 'Fluency & Coherence',
                      vi: 'Độ trôi chảy & Mạch lạc',
                      band: currentEvaluation.criteriaBands.fluencyCoherence,
                      note: currentEvaluation.criteriaFeedbackVi.fluencyCoherence,
                    },
                    {
                      key: 'lexicalResource',
                      title: 'Lexical Resource',
                      vi: 'Vốn từ & Collocations',
                      band: currentEvaluation.criteriaBands.lexicalResource,
                      note: currentEvaluation.criteriaFeedbackVi.lexicalResource,
                    },
                    {
                      key: 'grammaticalRange',
                      title: 'Grammatical Range',
                      vi: 'Đa dạng & Chính xác ngữ pháp',
                      band: currentEvaluation.criteriaBands.grammaticalRange,
                      note: currentEvaluation.criteriaFeedbackVi.grammaticalRange,
                    },
                    {
                      key: 'pronunciationNaturalness',
                      title: 'Pronunciation / Naturalness',
                      vi: 'Độ tự nhiên & Nhịp câu nói',
                      band: currentEvaluation.criteriaBands.pronunciationNaturalness,
                      note: currentEvaluation.criteriaFeedbackVi.pronunciationNaturalness,
                    },
                  ] as const
                ).map((c) => (
                  <div
                    key={c.key}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/70 p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                          {c.title}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">{c.vi}</div>
                      </div>
                      <span
                        className={`rounded-lg border px-2 py-0.5 text-xs font-black ${getBandBadgeStyle(
                          c.band
                        )}`}
                      >
                        {c.band.toFixed(1)}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500"
                        style={{ width: `${Math.min(100, (c.band / 9) * 100)}%` }}
                      />
                    </div>
                    {c.note && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {c.note}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              {/* Issues: Repetition / Grammar / Unnatural Phrasing */}
              {currentEvaluation.issues.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
                    <Award className="h-4 w-4" />
                    Lỗi lặp từ, ngữ pháp &amp; diễn đạt cần sửa ({currentEvaluation.issues.length})
                  </h3>
                  <div className="space-y-2">
                    {currentEvaluation.issues.map((it, idx) => (
                      <div
                        key={idx}
                        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 p-3.5 space-y-1.5 text-xs"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-extrabold text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/20 dark:text-rose-200">
                            {it.category}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
                          <span className="line-through text-rose-700 dark:text-rose-300 font-medium">
                            {it.original}
                          </span>
                          <span className="text-slate-400">→</span>
                          <span className="font-bold text-emerald-700 dark:text-emerald-300">
                            {it.corrected}
                          </span>
                        </div>
                        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                          {it.explanationVi}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Natural Expressions (Idioms / Collocations) */}
              {currentEvaluation.naturalExpressions.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-violet-700 dark:text-violet-300 flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4" />
                    Cụm từ tự nhiên (Idioms &amp; Collocations gợi ý nâng Band)
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {currentEvaluation.naturalExpressions.map((exp, idx) => (
                      <div
                        key={idx}
                        className="rounded-2xl border border-violet-200 bg-violet-50/50 dark:border-violet-500/30 dark:bg-violet-950/20 p-3 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs sm:text-sm font-extrabold text-violet-900 dark:text-violet-200">
                            {exp.phrase}
                          </span>
                          <button
                            type="button"
                            onClick={() => speakAsExaminer(exp.phrase)}
                            className="p-1 rounded-lg hover:bg-violet-100 dark:hover:bg-violet-500/20 text-violet-700 dark:text-violet-300"
                            title="Nghe phát âm"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="text-[10px] font-bold uppercase tracking-wider text-violet-700 dark:text-violet-400">
                          {exp.type} • {exp.meaningVi}
                        </div>
                        {exp.exampleEn && (
                          <p className="text-xs italic text-slate-700 dark:text-slate-300">
                            “{exp.exampleEn}”
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Upgraded Band 7.5-8.0 Response */}
              {currentEvaluation.upgradedResponse && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 dark:border-emerald-500/35 dark:bg-emerald-950/25 p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                      <CheckCircle2 className="h-4 w-4" />
                      Bản nâng cấp chuẩn Band 7.5–8.0 (Giữ nguyên ý của bạn)
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => speakAsExaminer(currentEvaluation.upgradedResponse)}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white hover:bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/20 dark:text-emerald-200"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        Nghe &amp; Nhại theo
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopyUpgrade(currentEvaluation.upgradedResponse)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                      >
                        {copiedUpgrade ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                            Đã sao chép
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Sao chép
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                  <p className="text-sm text-slate-900 dark:text-slate-100 leading-relaxed whitespace-pre-line">
                    {currentEvaluation.upgradedResponse}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Shared Optional Gemini AI Settings Modal */}
      <GeminiSettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        currentModel={geminiModel}
        onConfigUpdated={(m) => {
          setGeminiModel(m);
          setKeyStatus(getEffectiveGeminiKey());
        }}
      />
    </div>
  );
};
