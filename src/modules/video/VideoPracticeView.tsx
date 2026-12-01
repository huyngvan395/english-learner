import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  HelpCircle,
  Keyboard,
  Languages,
  LayoutGrid,
  Lightbulb,
  Loader2,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Star,
  Subtitles,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  SearchIndexEntry,
  VideoDetailItem,
  VideoPracticeMode,
  VideoSentence,
  WordPOS,
} from '../../types';
import { useApp } from '../../context/AppContext';
import { formatVideoDuration, loadVideoDetail } from '../../utils/videoLoader';
import { loadVocabSearchIndex } from '../../utils/vocabLoader';
import { generateFullVideoQuiz } from '../../utils/videoQuizGenerator';
import { playCorrect, playFlip, playKeyTick, playSuccess, playWrong } from '../../lib/soundEffects';
import { QuickWordTarget, VocabQuickDetailModal } from '../../components/VocabQuickDetailModal';
import {
  findContainingPhrase,
  MatchedPhrase,
  matchPhrasesInSentence,
} from '../../utils/phraseMatcher';
import { CEFR_BADGE_STYLES } from './VideoHub';
import {
  readSavedVideoSyncOffset,
  saveVideoSyncOffset,
  SYNC_OFFSET_OPTIONS,
  YouTubePlayerBox,
  YouTubePlayerHandle,
} from './YouTubePlayerBox';

interface VideoPracticeViewProps {
  videoId: string;
}

const VALID_MODES: VideoPracticeMode[] = ['dictation', 'shadowing', 'quiz', 'subtitles'];

const MODE_TABS: {
  id: VideoPracticeMode;
  label: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'dictation', label: 'Dictation', icon: Keyboard },
  { id: 'shadowing', label: 'Shadowing', icon: Mic },
  { id: 'quiz', label: 'Quiz', icon: HelpCircle },
  { id: 'subtitles', label: 'Subtitles', icon: Subtitles },
];

const SHADOWING_PAUSES = [
  { label: 'Nghỉ 1s', ms: 1000 },
  { label: 'Nghỉ 1.5s', ms: 1500 },
  { label: 'Nghỉ 2s', ms: 2000 },
  { label: 'Nghỉ 3s', ms: 3000 },
];

function normalizeToken(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[^a-z0-9']/g, '')
    .replace(/^'+|'+$/g, '');
}

function tokenizeSentence(text: string): string[] {
  return text
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => normalizeToken(t).length > 0);
}

function evaluateWords(targetText: string, userInput: string) {
  const targetTokens = tokenizeSentence(targetText);
  const userNorms = tokenizeSentence(userInput).map(normalizeToken);

  const states = targetTokens.map((tok, i) => {
    const tNorm = normalizeToken(tok);
    const uNorm = userNorms[i];
    if (uNorm === undefined) {
      return { token: tok, status: 'pending' as const, typed: '' };
    }
    const exactMatch =
      uNorm === tNorm ||
      uNorm.replace(/'/g, '') === tNorm.replace(/'/g, '');
    return {
      token: tok,
      status: exactMatch ? ('correct' as const) : ('wrong' as const),
      typed: uNorm,
    };
  });

  const matchedCount = states.filter((s) => s.status === 'correct').length;
  const allMatched = targetTokens.length > 0 && matchedCount === targetTokens.length && userNorms.length <= targetTokens.length + 1;
  return { states, matchedCount, total: targetTokens.length, allMatched };
}

function evaluateShadowingSpeech(targetText: string, spokenText: string) {
  const targetTokens = tokenizeSentence(targetText);
  const spokenSet = new Set(
    tokenizeSentence(spokenText)
      .map(normalizeToken)
      .map((s) => s.replace(/'/g, ''))
  );
  const results = targetTokens.map((tok) => {
    const norm = normalizeToken(tok).replace(/'/g, '');
    return { token: tok, matched: spokenSet.has(norm) };
  });
  const hitCount = results.filter((r) => r.matched).length;
  const pct = Math.round((hitCount / Math.max(1, targetTokens.length)) * 100);
  return { results, pct };
}

function cleanLookupWord(raw: string): string {
  return raw
    .replace(/^[“”"'(\[{]+|[“”"')\]}.,!?;:—–-]+$/g, '')
    .trim();
}

function mapPos(raw?: string): WordPOS {
  if (raw === 'v' || raw === 'adj' || raw === 'adv' || raw === 'phrase') return raw;
  return 'n';
}

type QuizNavigatorFilter = 'all' | 'unanswered' | 'wrong' | 'correct';

interface SavedVideoQuizProgress {
  answers: Record<string, string>;
  currentIndex: number;
  updatedAt: number;
}

const VIDEO_QUIZ_PROGRESS_STORAGE_KEY = 'tmh_video_quiz_progress_v1';
const MAX_STORED_VIDEO_QUIZZES = 80;

function readAllSavedVideoQuizProgress(): Record<string, SavedVideoQuizProgress> {
  try {
    const raw = window.localStorage.getItem(VIDEO_QUIZ_PROGRESS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed as Record<string, SavedVideoQuizProgress>;
  } catch {
    return {};
  }
}

function readSavedVideoQuizProgress(videoId: string): SavedVideoQuizProgress | null {
  const all = readAllSavedVideoQuizProgress();
  const rec = all[videoId];
  if (!rec || typeof rec !== 'object') return null;
  const answers =
    rec.answers && typeof rec.answers === 'object' && !Array.isArray(rec.answers)
      ? rec.answers
      : {};
  const currentIndex = typeof rec.currentIndex === 'number' && rec.currentIndex >= 0 ? rec.currentIndex : 0;
  return {
    answers,
    currentIndex,
    updatedAt: typeof rec.updatedAt === 'number' ? rec.updatedAt : Date.now(),
  };
}

function writeSavedVideoQuizProgress(
  videoId: string,
  answers: Record<string, string>,
  currentIndex: number
): void {
  try {
    const all = readAllSavedVideoQuizProgress();
    const hasProgress = Object.keys(answers).length > 0 || currentIndex > 0;
    if (!hasProgress) {
      if (videoId in all) {
        delete all[videoId];
        window.localStorage.setItem(VIDEO_QUIZ_PROGRESS_STORAGE_KEY, JSON.stringify(all));
      }
      return;
    }

    all[videoId] = {
      answers,
      currentIndex,
      updatedAt: Date.now(),
    };

    const keys = Object.keys(all);
    if (keys.length > MAX_STORED_VIDEO_QUIZZES) {
      keys
        .sort((a, b) => (all[b]?.updatedAt || 0) - (all[a]?.updatedAt || 0))
        .slice(MAX_STORED_VIDEO_QUIZZES)
        .forEach((staleId) => {
          delete all[staleId];
        });
    }

    window.localStorage.setItem(VIDEO_QUIZ_PROGRESS_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

function clearSavedVideoQuizProgress(videoId: string): void {
  try {
    const all = readAllSavedVideoQuizProgress();
    if (videoId in all) {
      delete all[videoId];
      window.localStorage.setItem(VIDEO_QUIZ_PROGRESS_STORAGE_KEY, JSON.stringify(all));
    }
  } catch {
    // Ignore storage errors
  }
}

export const VideoPracticeView: React.FC<VideoPracticeViewProps> = ({ videoId }) => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    videoProgress,
    customVideos,
    phrases,
    markVideoSentenceCompleted,
    setVideoLastSentence,
    recordVideoQuizScore,
    toggleFavoriteVideo,
    saveRelatedVocab,
    isVocabTextSaved,
  } = useApp();

  const rawMode = searchParams.get('mode') as VideoPracticeMode | null;
  const activeMode: VideoPracticeMode =
    rawMode && VALID_MODES.includes(rawMode) ? rawMode : 'dictation';

  const setActiveMode = (mode: VideoPracticeMode) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set('mode', mode);
        return next;
      },
      { replace: true }
    );
  };

  const [video, setVideo] = useState<VideoDetailItem | null>(null);
  const [vocabSearchIndex, setVocabSearchIndex] = useState<SearchIndexEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const playerRef = useRef<YouTubePlayerHandle | null>(null);
  const dictationInputRef = useRef<HTMLInputElement | null>(null);
  const dictationCardRef = useRef<HTMLDivElement | null>(null);
  const subtitlesListRef = useRef<HTMLDivElement | null>(null);
  const subtitleRowRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const autoAdvanceTimerRef = useRef<number | null>(null);
  const quizHydratedVideoIdRef = useRef<string | null>(null);
  const settingsPopoverRef = useRef<HTMLDivElement | null>(null);

  // Top-bar Sync & Keyboard Shortcuts Popover
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [syncOffset, setSyncOffset] = useState<number>(() => readSavedVideoSyncOffset(videoId));

  // Shared active sentence pointer
  const [sentenceIdx, setSentenceIdx] = useState(0);
  const [loopSingle, setLoopSingle] = useState(false);
  const [playerIsPlaying, setPlayerIsPlaying] = useState(false);

  // Dictation state
  const [dictationInput, setDictationInput] = useState('');
  const [dictationRevealed, setDictationRevealed] = useState(false);
  const [dictationSubmitted, setDictationSubmitted] = useState(false);
  const [revealedWordIndices, setRevealedWordIndices] = useState<number[]>([]);
  const [showDictationVi, setShowDictationVi] = useState(true);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [quickWordTarget, setQuickWordTarget] = useState<QuickWordTarget | null>(null);

  // Shadowing state
  const [shadowPauseMs, setShadowPauseMs] = useState(1500);
  const [showShadowVi, setShowShadowVi] = useState(true);
  const [isRecording, setIsRecording] = useState(false);
  const [spokenTranscript, setSpokenTranscript] = useState('');
  const [speechError, setSpeechError] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);

  // Quiz state
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});
  const [quizFinished, setQuizFinished] = useState(false);
  const [quizGridOpen, setQuizGridOpen] = useState(false);
  const [quizFilter, setQuizFilter] = useState<QuizNavigatorFilter>('all');

  // Subtitles state
  const [showSubVi, setShowSubVi] = useState(true);
  const [autoScrollSub, setAutoScrollSub] = useState(true);

  const clearAutoAdvanceTimer = useCallback(() => {
    if (autoAdvanceTimerRef.current !== null) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
  }, []);

  // Reload saved sync offset when video changes
  useEffect(() => {
    setSyncOffset(readSavedVideoSyncOffset(video?.id || videoId));
  }, [video?.id, videoId]);

  const handleChangeSyncOffset = useCallback(
    (nextVal: number) => {
      setSyncOffset(nextVal);
      saveVideoSyncOffset(video?.id || videoId, nextVal);
    },
    [video?.id, videoId]
  );

  // Close Sync & Shortcuts popover on outside click or Escape
  useEffect(() => {
    if (!settingsOpen) return;
    const handlePointer = (e: MouseEvent) => {
      if (settingsPopoverRef.current && !settingsPopoverRef.current.contains(e.target as Node)) {
        setSettingsOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSettingsOpen(false);
    };
    document.addEventListener('mousedown', handlePointer);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      window.removeEventListener('keydown', handleKey);
    };
  }, [settingsOpen]);

  // Stop speech recognition & pending timers cleanly on unmount
  useEffect(() => {
    return () => {
      clearAutoAdvanceTimer();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignore
        }
      }
    };
  }, [clearAutoAdvanceTimer]);

  // Load video detail JSON + internal dictionary index in parallel, hydrating saved Quiz progress
  useEffect(() => {
    let mounted = true;
    clearAutoAdvanceTimer();
    quizHydratedVideoIdRef.current = null;
    setLoading(true);
    setError(null);
    setDictationInput('');
    setDictationRevealed(false);
    setDictationSubmitted(false);
    setRevealedWordIndices([]);
    setSpokenTranscript('');
    setSpeechError(null);
    setQuizIndex(0);
    setQuizAnswers({});
    setQuizFinished(false);
    setQuizGridOpen(false);
    setQuizFilter('all');

    Promise.all([
      loadVideoDetail(videoId, customVideos),
      loadVocabSearchIndex().catch(() => [] as SearchIndexEntry[]),
    ])
      .then(([detail, searchIdx]) => {
        if (!mounted) return;
        setVocabSearchIndex(searchIdx);
        setVideo(detail);
        const savedProg = videoProgress[detail.id];
        const initialIdx =
          savedProg &&
          savedProg.lastSentenceIndex >= 0 &&
          savedProg.lastSentenceIndex < detail.sentences.length
            ? savedProg.lastSentenceIndex
            : 0;
        setSentenceIdx(initialIdx);

        // Restore saved Quiz answers & question pointer for this video
        const savedQuiz = readSavedVideoQuizProgress(detail.id);
        const totalQuestions = detail.sentences.length;
        if (savedQuiz && totalQuestions > 0) {
          const clampedQuizIdx = Math.min(
            Math.max(0, savedQuiz.currentIndex),
            Math.max(0, totalQuestions - 1)
          );
          setQuizAnswers(savedQuiz.answers);
          setQuizIndex(clampedQuizIdx);
          setQuizFinished(Object.keys(savedQuiz.answers).length >= totalQuestions);
        }
        quizHydratedVideoIdRef.current = detail.id;
      })
      .catch((err) => {
        if (mounted) setError(err instanceof Error ? err.message : 'Không thể tải bài học video.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [videoId, customVideos, clearAutoAdvanceTimer]);

  // Auto-save per-video Quiz answers & active question index to localStorage
  useEffect(() => {
    if (!video || quizHydratedVideoIdRef.current !== video.id) return;
    writeSavedVideoQuizProgress(video.id, quizAnswers, quizIndex);
  }, [video?.id, quizAnswers, quizIndex]);

  // Reset per-mode defaults smoothly when switching tabs
  useEffect(() => {
    clearAutoAdvanceTimer();
    setLoopSingle(activeMode === 'shadowing');
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore
      }
      setIsRecording(false);
    }
  }, [activeMode, clearAutoAdvanceTimer]);

  // Persist last studied pointer cleanly
  useEffect(() => {
    if (!video) return;
    setVideoLastSentence(video.id, sentenceIdx, activeMode);
  }, [video?.id, sentenceIdx, activeMode]);

  const sentences = video?.sentences || [];
  const currentSentence: VideoSentence | null = sentences[sentenceIdx] || null;
  const quizItems = useMemo(() => {
    if (!video || sentences.length === 0) return [];
    return generateFullVideoQuiz(video.id, sentences, video.quizItems || [], vocabSearchIndex);
  }, [video, sentences, vocabSearchIndex]);
  const currentQuiz = quizItems[quizIndex] || null;

  const quizStats = useMemo(() => {
    let answeredCount = 0;
    let correctCount = 0;
    let wrongCount = 0;
    const wrongIndices: number[] = [];
    const unansweredIndices: number[] = [];
    const correctIndices: number[] = [];

    for (let i = 0; i < quizItems.length; i += 1) {
      const q = quizItems[i];
      const chosen = quizAnswers[q.id];
      if (!chosen) {
        unansweredIndices.push(i);
      } else {
        answeredCount += 1;
        if (chosen.toLowerCase() === q.answer.toLowerCase()) {
          correctCount += 1;
          correctIndices.push(i);
        } else {
          wrongCount += 1;
          wrongIndices.push(i);
        }
      }
    }

    const total = quizItems.length;
    const quizPct = total > 0 ? Math.min(100, Math.round((answeredCount / total) * 100)) : 0;
    return {
      total,
      answeredCount,
      correctCount,
      wrongCount,
      unansweredCount: unansweredIndices.length,
      quizPct,
      wrongIndices,
      unansweredIndices,
      correctIndices,
    };
  }, [quizItems, quizAnswers]);

  const filteredQuizIndices = useMemo(() => {
    if (quizFilter === 'unanswered') return quizStats.unansweredIndices;
    if (quizFilter === 'wrong') return quizStats.wrongIndices;
    if (quizFilter === 'correct') return quizStats.correctIndices;
    return quizItems.map((_, idx) => idx);
  }, [quizFilter, quizItems, quizStats]);

  const progressRec = video ? videoProgress[video.id] : undefined;
  const completedSet = useMemo(
    () => new Set(progressRec?.completedSentences || []),
    [progressRec?.completedSentences]
  );
  const completedCount = completedSet.size;
  const progressPct = video
    ? Math.min(100, Math.round((completedCount / Math.max(1, video.sentences.length)) * 100))
    : 0;
  const isFav = Boolean(progressRec?.favorite);

  // Determine active playback window + neighbor boundaries for smart lead-in & hard-stop
  const activeSegment = useMemo(() => {
    if (activeMode === 'quiz' && currentQuiz) {
      const qSentIdx = currentQuiz.sentenceIndex;
      const prevS = qSentIdx > 0 ? sentences[qSentIdx - 1] : null;
      const nextS = qSentIdx >= 0 && qSentIdx + 1 < sentences.length ? sentences[qSentIdx + 1] : null;
      return {
        start: currentQuiz.start,
        end: currentQuiz.end,
        prevEnd: prevS ? prevS.end : null,
        nextStart: nextS ? nextS.start : null,
      };
    }
    if (currentSentence) {
      const prevS = sentenceIdx > 0 ? sentences[sentenceIdx - 1] : null;
      const nextS = sentenceIdx + 1 < sentences.length ? sentences[sentenceIdx + 1] : null;
      return {
        start: currentSentence.start,
        end: currentSentence.end,
        prevEnd: prevS ? prevS.end : null,
        nextStart: nextS ? nextS.start : null,
      };
    }
    return {
      start: 0,
      end: null as number | null,
      prevEnd: null as number | null,
      nextStart: null as number | null,
    };
  }, [activeMode, currentQuiz, currentSentence, sentenceIdx, sentences]);

  const jumpToSentence = useCallback(
    (nextIdx: number, shouldPlay = true) => {
      if (!video || nextIdx < 0 || nextIdx >= video.sentences.length) return;
      clearAutoAdvanceTimer();
      setSentenceIdx(nextIdx);
      setDictationInput('');
      setDictationRevealed(false);
      setDictationSubmitted(false);
      setRevealedWordIndices([]);
      setSpokenTranscript('');
      setSpeechError(null);

      const target = video.sentences[nextIdx];
      const prevS = nextIdx > 0 ? video.sentences[nextIdx - 1] : null;
      const nextS = nextIdx + 1 < video.sentences.length ? video.sentences[nextIdx + 1] : null;
      if (shouldPlay && target) {
        playerRef.current?.playSegment(
          target.start,
          activeMode === 'subtitles' ? null : target.end,
          prevS ? prevS.end : null,
          nextS ? nextS.start : null
        );
      }
      if (activeMode === 'dictation' && window.innerWidth >= 768) {
        window.setTimeout(() => dictationInputRef.current?.focus(), 60);
      }
    },
    [video, activeMode, clearAutoAdvanceTimer]
  );

  const handleReplayCurrent = useCallback(() => {
    if (activeMode === 'quiz' && currentQuiz) {
      const qSentIdx = currentQuiz.sentenceIndex;
      const prevS = qSentIdx > 0 ? sentences[qSentIdx - 1] : null;
      const nextS = qSentIdx >= 0 && qSentIdx + 1 < sentences.length ? sentences[qSentIdx + 1] : null;
      playerRef.current?.playSegment(
        currentQuiz.start,
        currentQuiz.end,
        prevS ? prevS.end : null,
        nextS ? nextS.start : null
      );
      return;
    }
    if (currentSentence) {
      const prevS = sentenceIdx > 0 ? sentences[sentenceIdx - 1] : null;
      const nextS = sentenceIdx + 1 < sentences.length ? sentences[sentenceIdx + 1] : null;
      playerRef.current?.playSegment(
        currentSentence.start,
        activeMode === 'subtitles' ? null : currentSentence.end,
        prevS ? prevS.end : null,
        nextS ? nextS.start : null
      );
    }
  }, [activeMode, currentQuiz, currentSentence, sentenceIdx, sentences]);

  const jumpToQuizQuestion = useCallback(
    (nextIdx: number, shouldPlay = true) => {
      if (nextIdx < 0 || nextIdx >= quizItems.length) return;
      setQuizIndex(nextIdx);
      const q = quizItems[nextIdx];
      if (shouldPlay && q) {
        const prevS = q.sentenceIndex > 0 ? sentences[q.sentenceIndex - 1] : null;
        const nextS = q.sentenceIndex + 1 < sentences.length ? sentences[q.sentenceIndex + 1] : null;
        playerRef.current?.playSegment(q.start, q.end, prevS?.end ?? null, nextS?.start ?? null);
      }
    },
    [quizItems, sentences]
  );

  const handleResetQuiz = useCallback(() => {
    if (!video) return;
    clearSavedVideoQuizProgress(video.id);
    setQuizAnswers({});
    setQuizIndex(0);
    setQuizFinished(false);
    setQuizFilter('all');
    const firstQ = quizItems[0];
    if (firstQ) {
      const nextS = firstQ.sentenceIndex + 1 < sentences.length ? sentences[firstQ.sentenceIndex + 1] : null;
      playerRef.current?.playSegment(firstQ.start, firstQ.end, null, nextS?.start ?? null);
    }
  }, [video, quizItems, sentences]);

  const handleJumpNextWrong = useCallback(() => {
    if (quizStats.wrongIndices.length === 0) return;
    const afterCurrent = quizStats.wrongIndices.find((idx) => idx > quizIndex);
    const targetIdx = afterCurrent !== undefined ? afterCurrent : quizStats.wrongIndices[0];
    jumpToQuizQuestion(targetIdx, true);
  }, [quizStats.wrongIndices, quizIndex, jumpToQuizQuestion]);

  const handlePrev = useCallback(() => {
    if (activeMode === 'quiz') {
      if (quizIndex > 0) {
        jumpToQuizQuestion(quizIndex - 1, true);
      }
      return;
    }
    jumpToSentence(sentenceIdx - 1, true);
  }, [activeMode, quizIndex, jumpToQuizQuestion, jumpToSentence, sentenceIdx]);

  const handleNext = useCallback(() => {
    if (activeMode === 'quiz') {
      if (quizIndex + 1 < quizItems.length) {
        jumpToQuizQuestion(quizIndex + 1, true);
      }
      return;
    }
    jumpToSentence(sentenceIdx + 1, true);
  }, [activeMode, quizIndex, quizItems.length, jumpToQuizQuestion, jumpToSentence, sentenceIdx]);

  // Live subtitle time sync in Subtitles mode (container-scoped smooth scroll; switches immediately at next sentence start)
  const handlePlayerTimeUpdate = useCallback(
    (timeSec: number) => {
      if (activeMode !== 'subtitles' || sentences.length === 0) return;
      let foundIdx = -1;
      for (let i = sentences.length - 1; i >= 0; i -= 1) {
        const s = sentences[i];
        if (timeSec >= s.start - 0.05 && timeSec <= s.end + 0.15) {
          foundIdx = i;
          break;
        }
      }
      if (foundIdx !== -1 && foundIdx !== sentenceIdx) {
        setSentenceIdx(foundIdx);
        if (autoScrollSub) {
          const rowEl = subtitleRowRefs.current[foundIdx];
          const containerEl = subtitlesListRef.current;
          if (rowEl && containerEl) {
            const targetTop = Math.max(0, rowEl.offsetTop - containerEl.offsetTop - 12);
            containerEl.scrollTo({ top: targetTop, behavior: 'smooth' });
          } else {
            rowEl?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
        }
      }
    },
    [activeMode, sentences, sentenceIdx, autoScrollSub]
  );

  // ================= DICTATION LOGIC =================
  const dictationEval = useMemo(() => {
    if (!currentSentence) return { states: [], matchedCount: 0, total: 0, allMatched: false };
    return evaluateWords(currentSentence.textEn, dictationInput);
  }, [currentSentence, dictationInput]);

  const revealedWordSet = useMemo(() => new Set(revealedWordIndices), [revealedWordIndices]);

  const isAllSlotsSolved = useCallback(
    (evalStates: ReturnType<typeof evaluateWords>['states'], revealedSet: Set<number>) => {
      return (
        evalStates.length > 0 &&
        evalStates.every((st, idx) => st.status === 'correct' || revealedSet.has(idx))
      );
    },
    []
  );

  // Auto-complete dictation as soon as all words match accurately (or combined with revealed words)
  const handleDictationInputChange = (val: string) => {
    setDictationInput(val);
    if (!video || !currentSentence || dictationRevealed) return;
    const ev = evaluateWords(currentSentence.textEn, val);
    if (ev.allMatched || isAllSlotsSolved(ev.states, revealedWordSet)) {
      playCorrect();
      setDictationRevealed(true);
      setDictationSubmitted(true);
      markVideoSentenceCompleted(video.id, currentSentence.index, video.sentences.length, 'dictation');
      if (autoAdvance && sentenceIdx + 1 < video.sentences.length) {
        clearAutoAdvanceTimer();
        autoAdvanceTimerRef.current = window.setTimeout(() => {
          autoAdvanceTimerRef.current = null;
          jumpToSentence(sentenceIdx + 1, true);
        }, 700);
      }
    }
  };

  const handleDictationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!video || !currentSentence) return;

    if (dictationRevealed) {
      if (sentenceIdx + 1 < video.sentences.length) {
        jumpToSentence(sentenceIdx + 1, true);
      }
      return;
    }

    setDictationSubmitted(true);
    if (dictationEval.allMatched || isAllSlotsSolved(dictationEval.states, revealedWordSet)) {
      playCorrect();
      setDictationRevealed(true);
      markVideoSentenceCompleted(video.id, currentSentence.index, video.sentences.length, 'dictation');
      if (autoAdvance && sentenceIdx + 1 < video.sentences.length) {
        clearAutoAdvanceTimer();
        autoAdvanceTimerRef.current = window.setTimeout(() => {
          autoAdvanceTimerRef.current = null;
          jumpToSentence(sentenceIdx + 1, true);
        }, 650);
      }
    } else {
      playWrong();
      dictationInputRef.current?.focus();
    }
  };

  const handleRevealSingleSlot = (targetIdx: number, syncInputPrefix = false) => {
    if (!video || !currentSentence || dictationRevealed) return;
    const targetState = dictationEval.states[targetIdx];
    if (!targetState) return;

    const nextRevealedList = revealedWordSet.has(targetIdx)
      ? revealedWordIndices
      : [...revealedWordIndices, targetIdx];
    const nextRevealedSet = new Set(nextRevealedList);

    playFlip();
    setRevealedWordIndices(nextRevealedList);

    let nextInput = dictationInput;
    if (syncInputPrefix) {
      // Fill/correct up to targetIdx smoothly so user can continue typing from targetIdx + 1
      const currentWords = tokenizeSentence(dictationInput);
      const rebuilt: string[] = [];
      for (let i = 0; i <= targetIdx; i += 1) {
        const st = dictationEval.states[i];
        if (!st) break;
        if (i === targetIdx || st.status === 'correct' || nextRevealedSet.has(i)) {
          rebuilt.push(cleanLookupWord(st.token) || st.token);
        } else {
          rebuilt.push(currentWords[i] || cleanLookupWord(st.token) || st.token);
        }
      }
      for (let j = targetIdx + 1; j < currentWords.length; j += 1) {
        rebuilt.push(currentWords[j]);
      }
      nextInput = rebuilt.join(' ') + (targetIdx >= currentWords.length - 1 ? ' ' : '');
      setDictationInput(nextInput);
    }

    const reEval = evaluateWords(currentSentence.textEn, nextInput);
    if (reEval.allMatched || isAllSlotsSolved(reEval.states, nextRevealedSet)) {
      setDictationRevealed(true);
      setDictationSubmitted(true);
      markVideoSentenceCompleted(video.id, currentSentence.index, video.sentences.length, 'dictation');
    } else {
      dictationInputRef.current?.focus();
    }
  };

  const handleRevealNextWord = () => {
    if (!currentSentence || dictationRevealed) return;
    const nextIdx = dictationEval.states.findIndex(
      (st, idx) => st.status !== 'correct' && !revealedWordSet.has(idx)
    );
    if (nextIdx === -1) return;
    handleRevealSingleSlot(nextIdx, true);
  };

  const handleRevealSentence = () => {
    if (!video || !currentSentence) return;
    playFlip();
    setDictationInput(currentSentence.textEn);
    setRevealedWordIndices(dictationEval.states.map((_, idx) => idx));
    setDictationRevealed(true);
    setDictationSubmitted(true);
    markVideoSentenceCompleted(video.id, currentSentence.index, video.sentences.length, 'dictation');
  };

  // Detect phrasal verbs, idioms & collocations in the active sentence and subtitles list
  const currentSentencePhrases = useMemo(() => {
    if (!currentSentence || phrases.length === 0) return [];
    return matchPhrasesInSentence(currentSentence.textEn, phrases);
  }, [currentSentence, phrases]);

  // In Dictation, show a phrase chip as soon as the sentence is revealed OR all key words of that phrase are unlocked
  const visibleDictationPhrases = useMemo(() => {
    if (currentSentencePhrases.length === 0) return [];
    if (dictationRevealed) return currentSentencePhrases;
    return currentSentencePhrases.filter((mp) =>
      mp.keyTokenIndices.every((kIdx) => {
        const st = dictationEval.states[kIdx];
        return (st && st.status === 'correct') || revealedWordSet.has(kIdx);
      })
    );
  }, [currentSentencePhrases, dictationRevealed, dictationEval.states, revealedWordSet]);

  const subtitlesPhrasesMap = useMemo(() => {
    const map = new Map<number, MatchedPhrase[]>();
    if (activeMode !== 'subtitles' || phrases.length === 0) return map;
    for (const s of sentences) {
      const matched = matchPhrasesInSentence(s.textEn, phrases);
      if (matched.length > 0) map.set(s.index, matched);
    }
    return map;
  }, [activeMode, sentences, phrases]);

  const handleLookupDictationWord = (
    rawToken: string,
    tokenIdx?: number,
    sentenceOverride?: VideoSentence | null
  ) => {
    const cleaned = cleanLookupWord(rawToken);
    if (!cleaned) return;
    const sent = sentenceOverride || currentSentence;
    const contextPhrase = sent
      ? findContainingPhrase(sent.textEn, cleaned, tokenIdx, phrases)
      : null;
    setQuickWordTarget({
      word: cleaned,
      contextPhrase,
      contextSentence: sent ? { en: sent.textEn, vi: sent.textVi } : null,
    });
  };

  const handleOpenPhraseChip = (matched: MatchedPhrase, sentenceOverride?: VideoSentence | null) => {
    const sent = sentenceOverride || currentSentence;
    setQuickWordTarget({
      word: matched.entry.phrase,
      phraseEntry: matched.entry,
      contextSentence: sent ? { en: sent.textEn, vi: sent.textVi } : null,
    });
  };

  // ================= SHADOWING WEB SPEECH API =================
  const shadowingEval = useMemo(() => {
    if (!currentSentence || !spokenTranscript.trim()) return null;
    return evaluateShadowingSpeech(currentSentence.textEn, spokenTranscript);
  }, [currentSentence, spokenTranscript]);

  const handleToggleSpeechRecognition = () => {
    setSpeechError(null);
    if (isRecording && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore
      }
      setIsRecording(false);
      return;
    }

    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setSpeechError('Trình duyệt hiện tại chưa hỗ trợ Web Speech API (khuyên dùng Chrome/Edge).');
      return;
    }

    playerRef.current?.pause();
    const rec = new SpeechRec();
    rec.lang = 'en-US';
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;

    rec.onstart = () => {
      setIsRecording(true);
      setSpokenTranscript('');
    };
    rec.onresult = (event: any) => {
      let full = '';
      for (let i = 0; i < event.results.length; i += 1) {
        full += event.results[i][0].transcript + ' ';
      }
      const trimmed = full.trim();
      setSpokenTranscript(trimmed);

      const isFinal = event.results[event.results.length - 1]?.isFinal;
      if (isFinal && video && currentSentence) {
        const res = evaluateShadowingSpeech(currentSentence.textEn, trimmed);
        if (res.pct >= 75) {
          playCorrect();
          markVideoSentenceCompleted(video.id, currentSentence.index, video.sentences.length, 'shadowing');
        } else {
          playWrong();
        }
      }
    };
    rec.onerror = (event: any) => {
      setIsRecording(false);
      if (event.error === 'not-allowed') {
        setSpeechError('Vui lòng cấp quyền Micro cho trình duyệt để kiểm tra phát âm.');
      } else if (event.error !== 'no-speech') {
        setSpeechError(`Không nhận diện được giọng nói (${event.error}). Hãy thử lại.`);
      }
    };
    rec.onend = () => {
      setIsRecording(false);
    };

    recognitionRef.current = rec;
    try {
      rec.start();
    } catch {
      setIsRecording(false);
    }
  };

  // ================= QUIZ LOGIC =================
  const handleSelectQuizOption = (option: string) => {
    if (!video || !currentQuiz || quizAnswers[currentQuiz.id]) return;
    const ok = option.toLowerCase() === currentQuiz.answer.toLowerCase();
    if (ok) playCorrect();
    else playWrong();

    const nextAnswers = { ...quizAnswers, [currentQuiz.id]: option };
    setQuizAnswers(nextAnswers);

    if (Object.keys(nextAnswers).length === quizItems.length) {
      const score = quizItems.filter(
        (q) => (nextAnswers[q.id] || '').toLowerCase() === q.answer.toLowerCase()
      ).length;
      recordVideoQuizScore(video.id, score, quizItems.length);
      setQuizFinished(true);
      window.setTimeout(() => playSuccess(), 350);
    }
  };

  if (loading) {
    return (
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-12 flex items-center justify-center gap-3 text-slate-600 dark:text-slate-300">
        <Loader2 className="h-5 w-5 animate-spin text-indigo-500" />
        Đang tải bài học video &amp; phụ đề song ngữ...
      </div>
    );
  }

  if (error || !video) {
    return (
      <div className="rounded-3xl border border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/30 p-8 text-center space-y-3">
        <p className="text-sm font-bold text-rose-700 dark:text-rose-200">
          {error || 'Không tìm thấy bài học video này.'}
        </p>
        <button
          type="button"
          onClick={() => navigate('/videos')}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại Kho Video
        </button>
      </div>
    );
  }

  const currentDurSec = currentSentence
    ? Math.max(1, Math.round(currentSentence.end - currentSentence.start))
    : 0;

  const activeViVisible =
    activeMode === 'dictation'
      ? showDictationVi
      : activeMode === 'shadowing'
      ? showShadowVi
      : showSubVi;

  const handleToggleActiveVi = () => {
    if (activeMode === 'dictation') setShowDictationVi((v) => !v);
    else if (activeMode === 'shadowing') setShowShadowVi((v) => !v);
    else setShowSubVi((v) => !v);
  };

  const playerStatusBadge =
    activeMode === 'quiz'
      ? `Quiz ${quizIndex + 1}/${quizItems.length}`
      : activeMode === 'dictation'
      ? dictationRevealed
        ? `Câu ${sentenceIdx + 1}/${sentences.length}`
        : `Câu ${sentenceIdx + 1}/${sentences.length} · Phụ đề đang ẩn`
      : activeMode === 'shadowing'
      ? `Shadowing ${sentenceIdx + 1}/${sentences.length}`
      : `Subtitles ${sentenceIdx + 1}/${sentences.length}`;

  return (
    <div className="space-y-3 min-w-0">
      {/* ================= COMPACT SINGLE-ROW TOP HEADER BAR (Desktop 1-row, Mobile 2-row) ================= */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-2.5 sm:px-3.5 py-2 shadow-card">
        <div className="flex flex-wrap lg:flex-nowrap items-center justify-between gap-2 lg:gap-2.5">
          {/* Left: Back Button + CEFR Badge + Truncated Title */}
          <div className="order-1 flex items-center gap-2 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => navigate('/videos')}
              className="shrink-0 h-9 inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/90 hover:border-indigo-400 px-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 active:scale-95 transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Video</span>
            </button>

            <span
              className={`shrink-0 rounded-md border px-1.5 py-0.5 text-[10px] font-extrabold ${
                CEFR_BADGE_STYLES[video.level]
              }`}
            >
              {video.level}
            </span>

            <h2
              title={`${video.titleEn} · ${video.channel} (${video.wpm} WPM)`}
              className="min-w-0 truncate text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white"
            >
              {video.titleEn}
            </h2>
          </div>

          {/* Center on Desktop (Row 2 on Mobile): 4 Practice Mode Tabs */}
          <div className="order-3 lg:order-2 w-full lg:w-auto flex flex-nowrap overflow-x-auto no-scrollbar items-center gap-1 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100 dark:border-slate-800/80 shrink-0">
            {MODE_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveMode(tab.id)}
                  className={`shrink-0 h-9 inline-flex items-center gap-1.5 rounded-xl px-2.5 xl:px-3 text-xs font-extrabold transition active:scale-95 ${
                    active
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm'
                      : 'border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/85 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                  {tab.id === 'quiz' && quizItems.length > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-black leading-none ${
                        active
                          ? 'bg-white/20 text-white'
                          : 'bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300'
                      }`}
                    >
                      {quizItems.length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Right: Sync & Shortcuts Settings Popover + Favorite Toggle */}
          <div className="order-2 lg:order-3 flex items-center gap-1.5 shrink-0">
            <div ref={settingsPopoverRef} className="relative">
              <button
                type="button"
                onClick={() => setSettingsOpen((open) => !open)}
                title="Cài đặt Sync âm thanh & Phím tắt"
                aria-label="Cài đặt Sync âm thanh và phím tắt"
                aria-expanded={settingsOpen}
                className={`relative h-9 w-9 inline-flex items-center justify-center rounded-xl border transition active:scale-95 ${
                  settingsOpen
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300'
                }`}
              >
                <SlidersHorizontal className="h-4 w-4" />
                {syncOffset !== 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-amber-500 ring-2 ring-white dark:ring-[#111827]"
                  />
                )}
              </button>

              {settingsOpen && (
                <div className="absolute right-0 top-full mt-2 z-40 w-72 sm:w-80 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F172A] p-3.5 shadow-2xl space-y-3">
                  {/* Video metadata line */}
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                      Cài đặt phát &amp; Phím tắt
                    </span>
                    <span className="truncate text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      {video.channel} · {video.wpm} WPM
                    </span>
                  </div>

                  {/* Sync Offset Adjust */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200">
                      <span className="inline-flex items-center gap-1.5">
                        <SlidersHorizontal className="h-3.5 w-3.5 text-indigo-500" />
                        Đồng bộ âm thanh (Sync)
                      </span>
                      <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        {syncOffset > 0 ? `+${syncOffset.toFixed(1)}s` : `${syncOffset.toFixed(1)}s`}
                      </span>
                    </div>
                    <div
                      role="group"
                      aria-label="Tinh chỉnh đồng bộ âm thanh"
                      className="grid grid-cols-3 gap-1 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900 p-1"
                    >
                      {SYNC_OFFSET_OPTIONS.map((opt) => {
                        const active = syncOffset === opt;
                        const label = opt > 0 ? `+${opt.toFixed(1)}s` : `${opt.toFixed(1)}s`;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => handleChangeSyncOffset(opt)}
                            aria-pressed={active}
                            className={`h-8 rounded-lg font-mono text-xs font-bold transition ${
                              active
                                ? opt === 0
                                  ? 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900 shadow-sm'
                                  : 'bg-amber-500 text-white shadow-sm'
                                : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                      Tự động lưu cho riêng video này nếu phụ đề hơi lệch nhịp.
                    </p>
                  </div>

                  {/* Keyboard Shortcuts */}
                  <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                      <Keyboard className="h-3.5 w-3.5 text-indigo-500" />
                      Phím tắt nhanh
                    </div>
                    <div className="space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                      <div className="flex items-center justify-between">
                        <span>Nghe lại câu hiện tại</span>
                        <kbd className="rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-800 dark:text-slate-200">
                          Ctrl
                        </kbd>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Phát / Tạm dừng video</span>
                        <kbd className="rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-800 dark:text-slate-200">
                          Space
                        </kbd>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Chuyển câu trước / câu tiếp</span>
                        <span className="inline-flex items-center gap-1">
                          <kbd className="rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-800 dark:text-slate-200">
                            ←
                          </kbd>
                          <kbd className="rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-800 dark:text-slate-200">
                            →
                          </kbd>
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => toggleFavoriteVideo(video.id)}
              title={isFav ? 'Bỏ lưu video' : 'Lưu video'}
              aria-label={isFav ? 'Bỏ lưu video' : 'Lưu video'}
              className={`shrink-0 h-9 min-w-[36px] inline-flex items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs font-bold active:scale-95 transition ${
                isFav
                  ? 'border-amber-400 bg-amber-100 text-amber-900 dark:border-amber-400/60 dark:bg-amber-500/20 dark:text-amber-200'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-amber-500'
              }`}
            >
              <Star className={`h-4 w-4 ${isFav ? 'fill-amber-500 text-amber-500' : ''}`} />
              <span className="hidden xl:inline">{isFav ? 'Đã lưu' : 'Lưu video'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* ================= 2-COLUMN WORKSPACE (Balanced 7/5 Desktop Split: Video Left, Interactive Panel Right) ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-4 items-start">
        {/* LEFT COLUMN (7/12): Wide 16:9 YouTube Player + Slim Progress Bar */}
        <div
          className={`lg:col-span-7 ${
            activeMode === 'dictation' ? 'lg:sticky lg:top-20' : 'sticky top-14 md:top-16 lg:top-20 z-20'
          } space-y-2.5`}
        >
          <YouTubePlayerBox
            ref={playerRef}
            videoId={video.id}
            youtubeId={video.youtubeId}
            durationSec={video.durationSec}
            segmentStart={activeSegment.start}
            segmentEnd={activeMode === 'subtitles' ? null : activeSegment.end}
            prevSegmentEnd={activeSegment.prevEnd}
            nextSegmentStart={activeSegment.nextStart}
            autoStopAtSegmentEnd={activeMode !== 'subtitles'}
            highPrecisionStop={activeMode !== 'subtitles'}
            loopSegment={loopSingle}
            onToggleLoop={() => setLoopSingle((v) => !v)}
            loopPauseMs={activeMode === 'shadowing' ? shadowPauseMs : 0}
            onPrevSentence={handlePrev}
            onNextSentence={handleNext}
            onReplaySentence={handleReplayCurrent}
            canPrev={activeMode === 'quiz' ? quizIndex > 0 : sentenceIdx > 0}
            canNext={
              activeMode === 'quiz'
                ? quizIndex + 1 < quizItems.length
                : sentenceIdx + 1 < sentences.length
            }
            onTimeUpdate={handlePlayerTimeUpdate}
            onPlayingChange={setPlayerIsPlaying}
            showSubVi={activeMode !== 'quiz' ? activeViVisible : undefined}
            onToggleSubVi={activeMode !== 'quiz' ? handleToggleActiveVi : undefined}
            sentenceLabel={playerStatusBadge}
            syncOffset={syncOffset}
          />

          {/* Compact Progress Bar */}
          <div className="hidden sm:block rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-3.5 py-2.5 space-y-1.5 shadow-card">
            <div className="flex items-center justify-between text-xs font-bold">
              {activeMode === 'quiz' ? (
                <>
                  <span className="text-slate-600 dark:text-slate-300">
                    Tiến độ Quiz:{' '}
                    <b className="text-slate-900 dark:text-white">
                      {quizStats.answeredCount}/{quizItems.length} câu đã làm
                    </b>
                  </span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-extrabold">
                    {quizStats.quizPct}%
                  </span>
                </>
              ) : (
                <>
                  <span className="text-slate-600 dark:text-slate-300">
                    Tiến độ: <b className="text-slate-900 dark:text-white">{completedCount}/{sentences.length} câu đã chép</b>
                  </span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-extrabold">{progressPct}%</span>
                </>
              )}
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-400 transition-all duration-300"
                style={{ width: `${activeMode === 'quiz' ? quizStats.quizPct : progressPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (5/12): ACTIVE PRACTICE MODE */}
        <div className="lg:col-span-5 min-w-0 space-y-3.5">
          {/* ================= MODE 1: DICTATION ================= */}
          {activeMode === 'dictation' && currentSentence && (
            <div className="space-y-3.5 sm:space-y-4">
              {/* Slim Sticky Mobile Audio Bar (keeps replay/play/prev/next reachable when virtual keyboard pops up!) */}
              <div className="lg:hidden sticky top-14 z-20 rounded-2xl border border-indigo-200/80 dark:border-indigo-500/35 bg-white/95 dark:bg-[#111827]/95 backdrop-blur-md px-2.5 py-2 shadow-md flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="shrink-0 rounded-lg bg-indigo-100 dark:bg-indigo-500/20 px-2 py-1 text-[11px] font-extrabold text-indigo-800 dark:text-indigo-200">
                    Câu {sentenceIdx + 1}/{sentences.length}
                  </span>
                  <span className="truncate text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {progressPct}%
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={sentenceIdx <= 0}
                    onClick={handlePrev}
                    aria-label="Câu trước"
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 disabled:opacity-35 active:scale-95 transition"
                  >
                    <SkipBack className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleReplayCurrent}
                    className="min-h-[36px] inline-flex items-center gap-1 rounded-xl border border-cyan-300 dark:border-cyan-500/40 bg-cyan-50 dark:bg-cyan-500/15 px-2.5 py-1 text-xs font-extrabold text-cyan-800 dark:text-cyan-200 active:scale-95 transition"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Nghe lại
                  </button>
                  <button
                    type="button"
                    onClick={() => playerRef.current?.togglePlay()}
                    aria-label={playerIsPlaying ? 'Tạm dừng' : 'Phát'}
                    className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm active:scale-95 transition"
                  >
                    {playerIsPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
                  </button>
                  <button
                    type="button"
                    disabled={sentenceIdx + 1 >= sentences.length}
                    onClick={handleNext}
                    aria-label="Câu sau"
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 disabled:opacity-35 active:scale-95 transition"
                  >
                    <SkipForward className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div
                ref={dictationCardRef}
                className="rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#111827] p-3.5 sm:p-5 shadow-card space-y-3.5 sm:space-y-4 scroll-mt-28"
              >
                {/* Sentence Header & Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                    <span className="rounded-lg bg-indigo-100 dark:bg-indigo-500/20 border border-indigo-200 dark:border-indigo-400/35 px-2.5 py-1 text-xs font-extrabold text-indigo-800 dark:text-indigo-200">
                      Câu {sentenceIdx + 1}/{sentences.length}
                    </span>
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {currentSentence.wordCount} từ · {currentDurSec}s
                    </span>
                    {completedSet.has(currentSentence.index) && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 dark:bg-emerald-500/20 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        Đã chép
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer select-none text-xs font-bold text-slate-600 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={autoAdvance}
                        onChange={(e) => setAutoAdvance(e.target.checked)}
                        className="h-4 w-4 accent-indigo-600 rounded"
                      />
                      Tự sang câu
                    </label>

                    <button
                      type="button"
                      onClick={() => setShowDictationVi((v) => !v)}
                      className="min-h-[34px] inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1 text-[11px] font-bold text-slate-600 dark:text-slate-300"
                    >
                      {showDictationVi ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      Dịch Việt
                    </button>
                  </div>
                </div>

                {/* Word-by-Word Live Grading & Interactive Reveal Slots */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1120]/80 p-3 sm:p-4 space-y-2.5">
                  <div className="flex flex-wrap gap-1.5 leading-relaxed">
                    {dictationEval.states.map((st, idx) => {
                      const isIndividuallyRevealed = revealedWordSet.has(idx);
                      if (dictationRevealed || st.status === 'correct') {
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => handleLookupDictationWord(st.token, idx)}
                            title="Bấm để tra nghĩa chi tiết & lưu vào Từ vựng của tôi"
                            className="min-h-[34px] rounded-lg border border-emerald-300 dark:border-emerald-500/45 bg-emerald-100/80 dark:bg-emerald-500/20 hover:border-emerald-500 hover:brightness-105 px-2 sm:px-2.5 py-1 text-[13px] sm:text-sm font-extrabold text-emerald-800 dark:text-emerald-200 break-words transition active:scale-95 cursor-pointer"
                          >
                            {st.token}
                          </button>
                        );
                      }
                      if (isIndividuallyRevealed) {
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => handleLookupDictationWord(st.token, idx)}
                            title="Từ đã hé lộ — bấm để tra nghĩa & lưu vào Từ vựng của tôi"
                            className="min-h-[34px] animate-hint-pop rounded-lg border border-sky-400 dark:border-sky-400/60 bg-sky-100 dark:bg-sky-500/20 hover:border-indigo-500 px-2 sm:px-2.5 py-1 text-[13px] sm:text-sm font-extrabold text-sky-900 dark:text-sky-200 break-words transition active:scale-95 cursor-pointer"
                          >
                            {st.token}
                          </button>
                        );
                      }
                      if (st.status === 'wrong') {
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => handleRevealSingleSlot(idx, false)}
                            title="Đang gõ chưa khớp — bấm để hé lộ riêng từ này"
                            className="min-h-[34px] rounded-lg border border-rose-300 dark:border-rose-500/50 bg-rose-100/80 dark:bg-rose-500/20 hover:border-amber-400 px-2 sm:px-2.5 py-1 text-[13px] sm:text-sm font-bold text-rose-700 dark:text-rose-200 break-words transition active:scale-95 cursor-pointer"
                          >
                            {st.typed || '___'}
                          </button>
                        );
                      }
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleRevealSingleSlot(idx, false)}
                          title="Bấm để mở riêng từ này"
                          className={`min-h-[34px] rounded-lg border px-2 sm:px-2.5 py-1 text-xs font-mono font-bold select-none transition active:scale-95 cursor-pointer ${
                            dictationSubmitted
                              ? 'border-amber-300 dark:border-amber-500/45 bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:border-amber-500'
                              : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-slate-400 dark:text-slate-500 hover:border-indigo-400 hover:text-indigo-500 dark:hover:text-sky-300'
                          }`}
                        >
                          {'_'.repeat(Math.min(7, Math.max(3, normalizeToken(st.token).length)))}
                        </button>
                      );
                    })}
                  </div>

                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                    Chạm ô <span className="font-mono font-bold">____</span> để mở riêng 1 từ · Chạm từ đã mở để tra nghĩa &amp; lưu SRS.
                  </p>

                  {/* Recognized Phrase Chips for Dictation (shown once phrase/sentence is unlocked) */}
                  {visibleDictationPhrases.length > 0 && (
                    <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-amber-700 dark:text-amber-300 mr-0.5">
                        <Sparkles className="h-3.5 w-3.5" />
                        Cụm từ trong câu:
                      </span>
                      {visibleDictationPhrases.map((mp) => {
                        const isPhraseSaved = isVocabTextSaved(mp.entry.phrase);
                        return (
                          <button
                            key={mp.entry.id}
                            type="button"
                            onClick={() => handleOpenPhraseChip(mp)}
                            title={`${mp.entry.meanings[0]?.meaningVi || ''} — Bấm để xem chi tiết & lưu SRS`}
                            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-extrabold transition active:scale-95 ${
                              isPhraseSaved
                                ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/45 dark:bg-emerald-500/20 dark:text-emerald-200'
                                : 'border-amber-300 bg-amber-50/90 text-amber-900 hover:bg-amber-100 dark:border-amber-400/45 dark:bg-amber-500/15 dark:text-amber-200 dark:hover:bg-amber-500/25'
                            }`}
                          >
                            <span>{mp.entry.phrase}</span>
                            {isPhraseSaved && <Check className="h-3 w-3 stroke-[3]" />}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {showDictationVi && (
                    <p className="pt-2 border-t border-slate-200 dark:border-slate-800 text-xs sm:text-sm italic text-slate-600 dark:text-slate-400 leading-relaxed">
                      <Languages className="inline h-3.5 w-3.5 mr-1 text-cyan-500" />
                      {currentSentence.textVi}
                    </p>
                  )}
                </div>

                {/* Virtual-Keyboard-First Typing Form */}
                <form onSubmit={handleDictationSubmit} className="space-y-2.5 sm:space-y-3">
                  <input
                    ref={dictationInputRef}
                    type="text"
                    enterKeyHint="done"
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    value={dictationInput}
                    onFocus={() => {
                      if (window.innerWidth < 768) {
                        window.setTimeout(() => {
                          dictationCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                        }, 180);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.length === 1) {
                        playKeyTick();
                      }
                    }}
                    onChange={(e) => handleDictationInputChange(e.target.value)}
                    placeholder="Nghe câu hiện tại và gõ lại tiếng Anh..."
                    className={`w-full min-h-[48px] rounded-2xl border-2 px-3.5 sm:px-4 py-2.5 sm:py-3 text-base font-semibold transition focus:outline-none ${
                      dictationRevealed
                        ? 'border-emerald-400 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-100'
                        : dictationSubmitted && !dictationEval.allMatched
                        ? 'border-rose-400 bg-rose-50/60 dark:bg-rose-950/25 text-slate-900 dark:text-white'
                        : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] text-slate-900 dark:text-white focus:border-indigo-500'
                    }`}
                  />

                  <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2">
                    <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2">
                      <button
                        type="button"
                        onClick={handleReplayCurrent}
                        className="min-h-[42px] inline-flex items-center justify-center gap-1 sm:gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 sm:px-3 py-2 text-[11px] sm:text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-indigo-400 transition active:scale-95"
                      >
                        <Volume2 className="h-4 w-4 text-cyan-500 shrink-0" />
                        <span className="truncate">Nghe lại</span>
                      </button>

                      <button
                        type="button"
                        disabled={dictationRevealed}
                        onClick={handleRevealNextWord}
                        className="min-h-[42px] inline-flex items-center justify-center gap-1 sm:gap-1.5 rounded-xl border border-sky-300 dark:border-sky-500/45 bg-sky-50 dark:bg-sky-500/15 disabled:opacity-40 px-2 sm:px-3 py-2 text-[11px] sm:text-xs font-bold text-sky-800 dark:text-sky-200 hover:brightness-105 transition active:scale-95"
                      >
                        <Lightbulb className="h-4 w-4 text-amber-500 dark:text-amber-400 shrink-0" />
                        <span className="truncate">Hiện 1 từ</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleRevealSentence}
                        className="min-h-[42px] inline-flex items-center justify-center gap-1 sm:gap-1.5 rounded-xl border border-amber-300 dark:border-amber-500/45 bg-amber-50 dark:bg-amber-500/15 px-2 sm:px-3 py-2 text-[11px] sm:text-xs font-bold text-amber-800 dark:text-amber-200 hover:brightness-105 transition active:scale-95"
                      >
                        <Eye className="h-4 w-4 shrink-0" />
                        <span className="truncate">Hiện câu</span>
                      </button>
                    </div>

                    <button
                      type="submit"
                      className="w-full sm:w-auto min-h-[44px] sm:min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-2 text-xs sm:text-sm font-extrabold text-white shadow-sm hover:brightness-110 transition active:scale-95"
                    >
                      {dictationRevealed ? (
                        <>
                          Câu tiếp theo
                          <ArrowRight className="h-4 w-4" />
                        </>
                      ) : (
                        <>
                          <Check className="h-4 w-4 stroke-[3]" />
                          Kiểm tra ({dictationEval.states.filter((s, idx) => s.status === 'correct' || revealedWordSet.has(idx)).length}/{dictationEval.total})
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>

              {/* Masked / Revealed Dictation Progress List */}
              <div className="rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 shadow-card space-y-2.5">
                <div className="flex items-center justify-between text-xs font-extrabold text-slate-700 dark:text-slate-200">
                  <span>Danh sách câu ({completedCount}/{sentences.length} đã mở khóa)</span>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Câu chưa chép sẽ được che mờ
                  </span>
                </div>

                <div className="space-y-1.5 max-h-[380px] overflow-y-auto pr-1">
                  {sentences.map((s) => {
                    const isCurrent = s.index === sentenceIdx;
                    const isDone = completedSet.has(s.index);
                    return (
                      <button
                        key={s.index}
                        type="button"
                        onClick={() => jumpToSentence(s.index, true)}
                        className={`w-full rounded-xl border p-3 text-left transition ${
                          isCurrent
                            ? 'border-indigo-400 bg-indigo-50/90 dark:border-indigo-400/60 dark:bg-indigo-500/15 ring-1 ring-indigo-300 dark:ring-indigo-400/30'
                            : isDone
                            ? 'border-emerald-200 dark:border-emerald-500/25 bg-emerald-50/40 dark:bg-emerald-950/15 hover:border-emerald-400'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] mb-1">
                          <span className="font-mono font-bold text-slate-500 dark:text-slate-400">
                            #{s.index + 1} · {formatVideoDuration(s.start)}
                          </span>
                          {isDone ? (
                            <span className="inline-flex items-center gap-1 font-bold text-emerald-600 dark:text-emerald-400">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Đã chép
                            </span>
                          ) : (
                            <span className="text-slate-400 dark:text-slate-500">
                              {s.wordCount} từ
                            </span>
                          )}
                        </div>

                        {isDone ? (
                          <div className="space-y-0.5">
                            <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                              {s.textEn}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {s.textVi}
                            </p>
                          </div>
                        ) : (
                          <div className="space-y-1.5 py-0.5">
                            <div className="h-2.5 w-4/5 rounded-full bg-slate-200 dark:bg-slate-800" />
                            <div className="h-2 w-1/2 rounded-full bg-slate-200/70 dark:bg-slate-800/60" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ================= MODE 2: SHADOWING ================= */}
          {activeMode === 'shadowing' && currentSentence && (
            <div className="space-y-3.5 sm:space-y-4">
              <div className="rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#111827] p-3.5 sm:p-6 shadow-card space-y-3.5 sm:space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center justify-between sm:justify-start gap-2">
                    <span className="rounded-lg bg-emerald-100 dark:bg-emerald-500/20 border border-emerald-200 dark:border-emerald-400/35 px-2.5 py-1 text-xs font-extrabold text-emerald-800 dark:text-emerald-200">
                      Shadowing • Câu {sentenceIdx + 1}/{sentences.length}
                    </span>
                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                      {formatVideoDuration(currentSentence.start)} – {formatVideoDuration(currentSentence.end)}
                    </span>
                  </div>

                  {/* Loop Pause Gap Selector (horizontal scroll on narrow mobile) */}
                  <div className="flex flex-nowrap overflow-x-auto no-scrollbar sm:flex-wrap items-center gap-1.5">
                    {SHADOWING_PAUSES.map((p) => (
                      <button
                        key={p.ms}
                        type="button"
                        onClick={() => setShadowPauseMs(p.ms)}
                        className={`shrink-0 min-h-[34px] rounded-lg px-2.5 py-1 text-[11px] font-bold transition active:scale-95 ${
                          shadowPauseMs === p.ms
                            ? 'bg-indigo-600 text-white'
                            : 'border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Main Shadowing Target Sentence (clickable words for instant lookup + phrase chips) */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1120]/85 p-4 sm:p-5 space-y-3 select-text">
                  <div className="flex flex-wrap gap-x-1.5 gap-y-1 text-base sm:text-xl font-extrabold text-slate-900 dark:text-white leading-relaxed">
                    {currentSentence.textEn
                      .trim()
                      .split(/\s+/)
                      .filter(Boolean)
                      .map((tok, wIdx) => {
                        const inPhrase = currentSentencePhrases.some((mp) =>
                          mp.keyTokenIndices.includes(wIdx)
                        );
                        return (
                          <button
                            key={wIdx}
                            type="button"
                            onClick={() => {
                              if (window.getSelection()?.toString().trim()) return;
                              handleLookupDictationWord(tok, wIdx);
                            }}
                            title="Bấm để tra nghĩa chi tiết & lưu SRS"
                            className={`rounded-md px-0.5 text-left transition cursor-pointer hover:bg-indigo-100 dark:hover:bg-indigo-500/25 ${
                              inPhrase
                                ? 'underline decoration-amber-400 decoration-2 underline-offset-4 hover:text-amber-700 dark:hover:text-amber-300'
                                : 'hover:text-indigo-700 dark:hover:text-cyan-300'
                            }`}
                          >
                            {tok}
                          </button>
                        );
                      })}
                  </div>

                  {currentSentencePhrases.length > 0 && (
                    <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-amber-700 dark:text-amber-300 mr-0.5">
                        <Sparkles className="h-3.5 w-3.5" />
                        Cụm từ trong câu:
                      </span>
                      {currentSentencePhrases.map((mp) => {
                        const isPhraseSaved = isVocabTextSaved(mp.entry.phrase);
                        return (
                          <button
                            key={mp.entry.id}
                            type="button"
                            onClick={() => handleOpenPhraseChip(mp)}
                            title={`${mp.entry.meanings[0]?.meaningVi || ''} — Bấm để xem chi tiết & lưu SRS`}
                            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-extrabold transition active:scale-95 ${
                              isPhraseSaved
                                ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/45 dark:bg-emerald-500/20 dark:text-emerald-200'
                                : 'border-amber-300 bg-amber-50/90 text-amber-900 hover:bg-amber-100 dark:border-amber-400/45 dark:bg-amber-500/15 dark:text-amber-200 dark:hover:bg-amber-500/25'
                            }`}
                          >
                            <span>{mp.entry.phrase}</span>
                            {isPhraseSaved && <Check className="h-3 w-3 stroke-[3]" />}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {showShadowVi && (
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 italic border-t border-slate-200 dark:border-slate-800 pt-2.5 leading-relaxed">
                      {currentSentence.textVi}
                    </p>
                  )}
                </div>

                {/* Action Row: Replay + Record Speech API + Toggle Vi */}
                <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2">
                  <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleReplayCurrent}
                      className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-3 sm:px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:brightness-110 transition active:scale-95"
                    >
                      <Play className="h-4 w-4 fill-white shrink-0" />
                      <span className="truncate">Phát &amp; Lặp</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleToggleSpeechRecognition}
                      className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 sm:px-4 py-2 text-xs font-extrabold transition active:scale-95 ${
                        isRecording
                          ? 'border-rose-500 bg-rose-600 text-white animate-pulse shadow-glow'
                          : 'border-emerald-300 dark:border-emerald-500/45 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 hover:brightness-105'
                      }`}
                    >
                      {isRecording ? <MicOff className="h-4 w-4 shrink-0" /> : <Mic className="h-4 w-4 shrink-0" />}
                      <span className="truncate">{isRecording ? 'Dừng ghi âm' : 'Chấm phát âm'}</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowShadowVi((v) => !v)}
                    className="w-full sm:w-auto min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-600 dark:text-slate-300"
                  >
                    {showShadowVi ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    {showShadowVi ? 'Ẩn dịch Việt' : 'Hiện dịch Việt'}
                  </button>
                </div>

                {speechError && (
                  <p className="rounded-xl border border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-950/30 px-3.5 py-2 text-xs font-semibold text-amber-800 dark:text-amber-200">
                    {speechError}
                  </p>
                )}

                {/* Pronunciation Match Feedback */}
                {shadowingEval && (
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900/70 p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                        Kết quả nhận diện giọng nói:
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                          shadowingEval.pct >= 75
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                        }`}
                      >
                        Khớp {shadowingEval.pct}%
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {shadowingEval.results.map((r, i) => (
                        <span
                          key={i}
                          className={`rounded-lg px-2 py-0.5 text-xs font-bold ${
                            r.matched
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200'
                              : 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-200'
                          }`}
                        >
                          {r.token}
                        </span>
                      ))}
                    </div>

                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Bạn vừa đọc: <span className="italic">&ldquo;{spokenTranscript}&rdquo;</span>
                    </p>
                  </div>
                )}
              </div>

              {/* Quick Sentence Picker */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 shadow-card space-y-2">
                <p className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                  Chọn nhanh câu luyện nói ({sentences.length} câu):
                </p>
                <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
                  {sentences.map((s) => (
                    <button
                      key={s.index}
                      type="button"
                      onClick={() => jumpToSentence(s.index, true)}
                      className={`h-8 min-w-[36px] rounded-lg px-2 text-xs font-bold transition ${
                        s.index === sentenceIdx
                          ? 'bg-indigo-600 text-white'
                          : completedSet.has(s.index)
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {s.index + 1}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ================= MODE 3: QUIZ ================= */}
          {activeMode === 'quiz' && (
            <div className="rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#111827] p-4 sm:p-6 shadow-card space-y-4 sm:space-y-5">
              {quizItems.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-8">
                  Video này chưa có câu hỏi Quiz tự động. Hãy chuyển sang chế độ Dictation hoặc Subtitles!
                </p>
              ) : (
                <>
                  {/* Compact Quiz Progress Summary & Question Navigator Toggle */}
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/70 p-3 sm:p-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                        <span className="text-slate-700 dark:text-slate-200">
                          Đã làm{' '}
                          <b className="text-slate-900 dark:text-white">
                            {quizStats.answeredCount}/{quizItems.length}
                          </b>
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 dark:bg-emerald-500/20 border border-emerald-200 dark:border-emerald-400/35 px-2 py-0.5 text-[11px] font-extrabold text-emerald-800 dark:text-emerald-200">
                          <CheckCircle2 className="h-3 w-3" />
                          {quizStats.correctCount} đúng
                        </span>
                        {quizStats.wrongCount > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-rose-100 dark:bg-rose-500/20 border border-rose-200 dark:border-rose-400/35 px-2 py-0.5 text-[11px] font-extrabold text-rose-800 dark:text-rose-200">
                            <XCircle className="h-3 w-3" />
                            {quizStats.wrongCount} sai
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {quizStats.wrongCount > 0 && (
                          <button
                            type="button"
                            onClick={handleJumpNextWrong}
                            className="min-h-[34px] inline-flex items-center gap-1 rounded-xl border border-rose-300 dark:border-rose-400/40 bg-rose-50 dark:bg-rose-500/15 px-2.5 py-1 text-[11px] font-bold text-rose-700 dark:text-rose-200 hover:brightness-105 active:scale-95 transition"
                          >
                            Câu sai tiếp →
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => setQuizGridOpen((open) => !open)}
                          aria-expanded={quizGridOpen}
                          className={`min-h-[34px] inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-bold active:scale-95 transition ${
                            quizGridOpen
                              ? 'border-indigo-500 bg-indigo-600 text-white shadow-sm'
                              : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-indigo-400'
                          }`}
                        >
                          <LayoutGrid className="h-3.5 w-3.5" />
                          <span>Bảng câu hỏi (1–{quizItems.length})</span>
                          {quizGridOpen ? (
                            <ChevronUp className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )}
                        </button>

                        {(quizStats.answeredCount > 0 || quizIndex > 0) && (
                          <button
                            type="button"
                            onClick={handleResetQuiz}
                            title="Xóa tiến độ Quiz của video này và làm lại từ câu 1"
                            className="min-h-[34px] inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:border-rose-400 hover:text-rose-700 dark:hover:text-rose-300 active:scale-95 transition"
                          >
                            <RotateCcw className="h-3 w-3" />
                            <span>Làm lại từ đầu</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Slim Progress Bar */}
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-blue-500 to-emerald-500 transition-all duration-300"
                        style={{ width: `${quizStats.quizPct}%` }}
                      />
                    </div>

                    {/* Collapsible Question Navigator Grid */}
                    {quizGridOpen && (
                      <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                        {/* Filter Pills */}
                        <div className="flex flex-wrap items-center gap-1.5">
                          {(
                            [
                              { id: 'all', label: 'Tất cả', count: quizItems.length },
                              { id: 'unanswered', label: 'Chưa làm', count: quizStats.unansweredCount },
                              { id: 'wrong', label: 'Làm sai', count: quizStats.wrongCount },
                              { id: 'correct', label: 'Làm đúng', count: quizStats.correctCount },
                            ] as const
                          ).map((tab) => {
                            const active = quizFilter === tab.id;
                            return (
                              <button
                                key={tab.id}
                                type="button"
                                onClick={() => setQuizFilter(tab.id)}
                                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                                  active
                                    ? 'bg-indigo-600 text-white shadow-sm'
                                    : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:border-indigo-400'
                                }`}
                              >
                                {tab.label} ({tab.count})
                              </button>
                            );
                          })}
                        </div>

                        {/* Numbered Question Grid */}
                        {filteredQuizIndices.length === 0 ? (
                          <p className="py-3 text-center text-xs font-medium text-slate-500 dark:text-slate-400">
                            Không có câu hỏi nào trong mục này.
                          </p>
                        ) : (
                          <div className="max-h-52 overflow-y-auto pr-1 grid grid-cols-6 sm:grid-cols-8 xl:grid-cols-9 gap-1.5">
                            {filteredQuizIndices.map((idx) => {
                              const q = quizItems[idx];
                              const ans = quizAnswers[q.id];
                              const isCurrent = idx === quizIndex;
                              const isCorrect =
                                Boolean(ans) && ans.toLowerCase() === q.answer.toLowerCase();
                              const isWrong = Boolean(ans) && !isCorrect;

                              let tileCls =
                                'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/90 text-slate-700 dark:text-slate-200 hover:border-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/20';
                              if (isCorrect) {
                                tileCls =
                                  'border-emerald-300 dark:border-emerald-400/50 bg-emerald-100 dark:bg-emerald-500/20 text-emerald-900 dark:text-emerald-200';
                              } else if (isWrong) {
                                tileCls =
                                  'border-rose-300 dark:border-rose-400/50 bg-rose-100 dark:bg-rose-500/20 text-rose-900 dark:text-rose-200';
                              }

                              if (isCurrent) {
                                tileCls +=
                                  ' ring-2 ring-indigo-600 dark:ring-indigo-400 ring-offset-1 ring-offset-slate-50 dark:ring-offset-slate-900 font-black';
                              }

                              return (
                                <button
                                  key={q.id}
                                  type="button"
                                  onClick={() => jumpToQuizQuestion(idx, true)}
                                  title={`Câu ${idx + 1}${isCorrect ? ' (Đúng)' : isWrong ? ' (Sai)' : ' (Chưa làm)'}`}
                                  className={`h-8 rounded-lg border text-xs font-bold transition active:scale-95 ${tileCls}`}
                                >
                                  {idx + 1}
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {/* Compact Legend */}
                        <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1.5">
                            <span className="h-2.5 w-2.5 rounded-sm bg-white dark:bg-slate-800 ring-2 ring-indigo-600 dark:ring-indigo-400" />
                            Đang xem
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-200 dark:bg-emerald-500/40 border border-emerald-400" />
                            Đúng
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="h-2.5 w-2.5 rounded-sm bg-rose-200 dark:bg-rose-500/40 border border-rose-400" />
                            Sai
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="h-2.5 w-2.5 rounded-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600" />
                            Chưa làm
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Active Question Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-amber-100 dark:bg-amber-500/20 border border-amber-200 dark:border-amber-400/35 px-2.5 py-1 text-xs font-extrabold text-amber-800 dark:text-amber-200">
                        Câu hỏi {quizIndex + 1}/{quizItems.length}
                      </span>
                      {currentQuiz?.cefr ? (
                        <span className="rounded-md bg-indigo-50 dark:bg-indigo-500/20 border border-indigo-200/80 dark:border-indigo-400/30 px-2 py-0.5 text-[11px] font-bold text-indigo-700 dark:text-indigo-200">
                          Từ khóa {currentQuiz.cefr}
                        </span>
                      ) : (
                        <span className="rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2 py-0.5 text-[11px] font-bold text-slate-700 dark:text-slate-300">
                          Từ khóa trong câu
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={handleReplayCurrent}
                      className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200 dark:border-indigo-400/35 px-3 py-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-200 hover:brightness-105 active:scale-95 transition"
                    >
                      <Volume2 className="h-4 w-4" />
                      Nghe đoạn câu hỏi
                    </button>
                  </div>

                  {currentQuiz && (() => {
                    const chosen = quizAnswers[currentQuiz.id];
                    const isAnswered = Boolean(chosen);
                    const isSaved = isVocabTextSaved(currentQuiz.answer);
                    const letters = ['A', 'B', 'C', 'D'];

                    return (
                      <div className="space-y-3.5 sm:space-y-4">
                        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1120]/85 p-3.5 sm:p-5">
                          <p className="text-[15px] sm:text-lg font-bold text-slate-900 dark:text-white leading-relaxed">
                            {currentQuiz.prompt.split('____').map((part, idx, arr) => (
                              <React.Fragment key={idx}>
                                {part}
                                {idx < arr.length - 1 && (
                                  <span
                                    className={`inline-block mx-1 rounded-lg px-2.5 py-0.5 font-extrabold ${
                                      isAnswered
                                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/25 dark:text-emerald-200 border border-emerald-400/50'
                                        : 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/25 dark:text-indigo-200 border border-dashed border-indigo-400'
                                    }`}
                                  >
                                    {isAnswered ? currentQuiz.answer : '______'}
                                  </span>
                                )}
                              </React.Fragment>
                            ))}
                          </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {currentQuiz.options.map((opt, oi) => {
                            const isSelected = chosen === opt;
                            const isCorrectOpt = opt.toLowerCase() === currentQuiz.answer.toLowerCase();
                            let cls =
                              'border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900/75 text-slate-800 dark:text-slate-100 hover:border-indigo-400';
                            if (isAnswered) {
                              if (isCorrectOpt) {
                                cls =
                                  'border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-100';
                              } else if (isSelected) {
                                cls =
                                  'border-rose-500 bg-rose-50 text-rose-900 dark:bg-rose-500/20 dark:text-rose-100';
                              } else {
                                cls =
                                  'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 text-slate-500 dark:text-slate-400';
                              }
                            }

                            return (
                              <button
                                key={`${currentQuiz.id}-${oi}-${opt}`}
                                type="button"
                                disabled={isAnswered}
                                onClick={() => handleSelectQuizOption(opt)}
                                className={`w-full min-h-[48px] flex items-center gap-3 rounded-2xl border px-3.5 py-3 text-left text-sm font-bold transition active:scale-[0.98] ${cls}`}
                              >
                                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-extrabold">
                                  {letters[oi] || oi + 1}
                                </span>
                                <span className="whitespace-normal break-words leading-snug">{opt}</span>
                              </button>
                            );
                          })}
                        </div>

                        {/* Explanation + Save to My Vocab */}
                        {isAnswered && (
                          <div className="rounded-2xl border border-indigo-200 dark:border-indigo-500/35 bg-indigo-50/70 dark:bg-indigo-950/25 p-3.5 sm:p-4 space-y-2.5 sm:space-y-3">
                            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-base font-extrabold text-indigo-800 dark:text-sky-300">
                                    {currentQuiz.answer}
                                  </span>
                                  {currentQuiz.ipa && (
                                    <span className="font-mono text-xs text-slate-600 dark:text-slate-300">
                                      {currentQuiz.ipa}
                                    </span>
                                  )}
                                  <span className="rounded bg-indigo-100 dark:bg-indigo-500/25 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:text-indigo-200">
                                    {currentQuiz.pos}
                                  </span>
                                </div>
                                <p className="mt-1 text-sm font-bold text-slate-800 dark:text-white leading-snug">
                                  {currentQuiz.meaningVi}
                                </p>
                              </div>

                              <button
                                type="button"
                                onClick={() =>
                                  saveRelatedVocab({
                                    word: currentQuiz.answer,
                                    pos: mapPos(currentQuiz.pos),
                                    ipaUS: currentQuiz.ipa,
                                    ipaUK: currentQuiz.ipa,
                                    meaning: currentQuiz.meaningVi,
                                    deckId: 'listening-saved',
                                    examples: [
                                      {
                                        en: currentQuiz.prompt.replace('____', currentQuiz.answer),
                                        vi: currentQuiz.sentenceVi,
                                      },
                                    ],
                                  })
                                }
                                className={`w-full sm:w-auto min-h-[40px] shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition active:scale-95 ${
                                  isSaved
                                    ? 'border-amber-400 bg-amber-100 text-amber-900 dark:border-amber-400/60 dark:bg-amber-500/20 dark:text-amber-200'
                                    : 'border-indigo-300 dark:border-indigo-400/40 bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-200 hover:brightness-105'
                                }`}
                              >
                                <Bookmark className={`h-3.5 w-3.5 ${isSaved ? 'fill-amber-500 text-amber-500' : ''}`} />
                                {isSaved ? 'Đã lưu SRS' : 'Lưu vào Từ vựng của tôi'}
                              </button>
                            </div>

                            <p className="text-xs sm:text-sm italic text-slate-600 dark:text-slate-300 border-t border-indigo-200/80 dark:border-indigo-500/20 pt-2 leading-relaxed">
                              {currentQuiz.sentenceVi}
                            </p>
                          </div>
                        )}

                        {/* Quiz Navigation */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                          <button
                            type="button"
                            disabled={quizIndex === 0}
                            onClick={handlePrev}
                            className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 disabled:opacity-35 px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 active:scale-95 transition"
                          >
                            ← Câu trước
                          </button>

                          {quizFinished ? (
                            <div className="flex items-center gap-2">
                              <span className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                                <Sparkles className="h-4 w-4" />
                                Hoàn thành {quizStats.correctCount}/{quizItems.length}
                              </span>
                              <button
                                type="button"
                                onClick={handleResetQuiz}
                                className="min-h-[42px] inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white active:scale-95 transition"
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                Làm lại từ đầu
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={quizIndex + 1 >= quizItems.length}
                              onClick={handleNext}
                              className="min-h-[42px] rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 disabled:opacity-35 px-4 py-2 text-xs font-extrabold text-white active:scale-95 transition"
                            >
                              Câu tiếp →
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })()}
                </>
              )}
            </div>
          )}

          {/* ================= MODE 4: INTERACTIVE SUBTITLES ================= */}
          {activeMode === 'subtitles' && (
            <div className="rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#111827] p-3.5 sm:p-5 shadow-card space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800">
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Phụ đề song ngữ ({sentences.length} câu)
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                    Chạm câu để nhảy mốc · Bôi đen từ tiếng Anh để tra nghĩa &amp; lưu SRS
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <label className="min-h-[34px] inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoScrollSub}
                      onChange={(e) => setAutoScrollSub(e.target.checked)}
                      className="h-4 w-4 accent-indigo-600 rounded"
                    />
                    Tự cuộn
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowSubVi((v) => !v)}
                    className="min-h-[34px] inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1 text-[11px] font-bold text-slate-600 dark:text-slate-300"
                  >
                    <Languages className="h-3.5 w-3.5 text-cyan-500" />
                    {showSubVi ? 'Ẩn Việt' : 'Hiện Việt'}
                  </button>
                </div>
              </div>

              <div
                ref={subtitlesListRef}
                className="relative space-y-2 max-h-[52dvh] lg:max-h-[68dvh] overflow-y-auto pr-1"
              >
                {sentences.map((s) => {
                  const isActive = s.index === sentenceIdx;
                  const rowPhrases = subtitlesPhrasesMap.get(s.index) || [];
                  return (
                    <div
                      key={s.index}
                      ref={(el) => {
                        subtitleRowRefs.current[s.index] = el;
                      }}
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        if (window.getSelection()?.toString().trim()) return;
                        setSentenceIdx(s.index);
                        playerRef.current?.seekTo(s.start, true);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          setSentenceIdx(s.index);
                          playerRef.current?.seekTo(s.start, true);
                        }
                      }}
                      className={`w-full min-h-[52px] cursor-pointer rounded-2xl border p-3 sm:p-3.5 text-left transition select-text ${
                        isActive
                          ? 'border-indigo-400 bg-indigo-50/90 dark:border-indigo-400/60 dark:bg-indigo-500/15 shadow-sm'
                          : 'border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 hover:border-indigo-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start gap-2.5 sm:gap-3">
                        <span
                          className={`mt-0.5 shrink-0 rounded-lg px-2 py-0.5 font-mono text-[11px] font-bold select-none ${
                            isActive
                              ? 'bg-indigo-600 text-white'
                              : 'bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {formatVideoDuration(s.start)}
                        </span>
                        <div className="min-w-0 flex-1 space-y-1.5">
                          {isActive ? (
                            <div className="flex flex-wrap gap-x-1 gap-y-0.5 text-[14px] sm:text-[15px] font-bold text-indigo-950 dark:text-white leading-relaxed">
                              {s.textEn
                                .trim()
                                .split(/\s+/)
                                .filter(Boolean)
                                .map((tok, wIdx) => {
                                  const inPhrase = rowPhrases.some((mp) =>
                                    mp.keyTokenIndices.includes(wIdx)
                                  );
                                  return (
                                    <span
                                      key={wIdx}
                                      role="button"
                                      tabIndex={0}
                                      onClick={(e) => {
                                        if (window.getSelection()?.toString().trim()) return;
                                        e.stopPropagation();
                                        handleLookupDictationWord(tok, wIdx, s);
                                      }}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                          e.stopPropagation();
                                          handleLookupDictationWord(tok, wIdx, s);
                                        }
                                      }}
                                      title="Chạm từ để tra nghĩa chi tiết"
                                      className={`rounded px-0.5 transition hover:bg-indigo-200/70 dark:hover:bg-indigo-500/30 ${
                                        inPhrase
                                          ? 'underline decoration-amber-500 decoration-2 underline-offset-4'
                                          : ''
                                      }`}
                                    >
                                      {tok}
                                    </span>
                                  );
                                })}
                            </div>
                          ) : (
                            <p className="text-[14px] sm:text-[15px] leading-relaxed font-medium text-slate-800 dark:text-slate-200">
                              {s.textEn}
                            </p>
                          )}

                          {rowPhrases.length > 0 && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="flex flex-wrap items-center gap-1 pt-0.5"
                            >
                              <span className="text-[10px] font-extrabold text-amber-700 dark:text-amber-300">
                                Cụm từ:
                              </span>
                              {rowPhrases.map((mp) => {
                                const isPhraseSaved = isVocabTextSaved(mp.entry.phrase);
                                return (
                                  <button
                                    key={mp.entry.id}
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleOpenPhraseChip(mp, s);
                                    }}
                                    title={`${mp.entry.meanings[0]?.meaningVi || ''} — Bấm để xem chi tiết`}
                                    className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-extrabold transition active:scale-95 ${
                                      isPhraseSaved
                                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/20 dark:text-emerald-200'
                                        : 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-200 dark:hover:bg-amber-500/25'
                                    }`}
                                  >
                                    <span>{mp.entry.phrase}</span>
                                    {isPhraseSaved && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          {showSubVi && (
                            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed pt-0.5 border-t border-slate-200/60 dark:border-slate-800/70">
                              {s.textVi}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
      <VocabQuickDetailModal
        target={quickWordTarget}
        onClose={() => setQuickWordTarget(null)}
        onSelectAnotherWord={(next) => setQuickWordTarget(next)}
      />
    </div>
  );
};
