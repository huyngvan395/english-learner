import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Headphones,
  ListChecks,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Send,
  Trophy,
  X,
} from 'lucide-react';
import {
  OptionKey,
  Part2OptionKey,
  ToeicPartNumber,
  ToeicTestData,
} from '../../types';
import { useApp } from '../../context/AppContext';
import {
  getToeicFormatLabel,
  getToeicLevelBadge,
  resolveToeicExamFormat,
  scaleSectionScore,
  TOEIC_PART_LABELS,
} from '../../utils/toeicScore';
import { playSuccess } from '../../lib/soundEffects';
import {
  Part1QuestionBlock,
  Part2QuestionBlock,
  Part34SetBlock,
  Part5QuestionBlock,
  Part6PassageBlock,
  Part7SetBlock,
} from './ToeicQuestionRenderers';
import { stopAllSegmentAudioPlayers } from './SegmentAudioPlayer';
import { ToeicExplanationModal, ToeicExplanationTarget } from './ToeicExplanationModal';

export interface ToeicExamLaunchConfig {
  mode: 'full' | 'mini' | 'custom';
  selectedParts: ToeicPartNumber[];
  durationMinutes: number;
}

interface ToeicTestRunnerProps {
  test: ToeicTestData;
  config: ToeicExamLaunchConfig;
  onExit: () => void;
}

interface PlaylistTrack {
  url: string;
  part: ToeicPartNumber;
  label: string;
  estimatedSec: number;
}

function estimateClipDurationSec(
  transcript: { endMs?: number }[] | undefined,
  fallbackSec: number
): number {
  if (!transcript || transcript.length === 0) return fallbackSec;
  let maxEndMs = 0;
  for (const line of transcript) {
    if (typeof line.endMs === 'number' && Number.isFinite(line.endMs) && line.endMs > maxEndMs) {
      maxEndMs = line.endMs;
    }
  }
  return maxEndMs > 1000 ? Math.ceil(maxEndMs / 1000) : fallbackSec;
}

function sliceHalf<T>(arr: T[]): T[] {
  if (arr.length <= 1) return arr;
  return arr.slice(0, Math.max(1, Math.ceil(arr.length / 2)));
}

export const ToeicTestRunner: React.FC<ToeicTestRunnerProps> = ({ test, config, onExit }) => {
  const { recordAttempt, recordWrongQuestion, recordExamHistory } = useApp();

  // Build active slices based on Full / Mini (50%) / Custom Selected Parts
  const activeData = useMemo(() => {
    const has = (p: ToeicPartNumber) => config.selectedParts.includes(p);
    const isMini = config.mode === 'mini';
    return {
      part1: has(1) ? (isMini ? sliceHalf(test.parts.part1) : test.parts.part1) : [],
      part2: has(2) ? (isMini ? sliceHalf(test.parts.part2) : test.parts.part2) : [],
      part3: has(3) ? (isMini ? sliceHalf(test.parts.part3) : test.parts.part3) : [],
      part4: has(4) ? (isMini ? sliceHalf(test.parts.part4) : test.parts.part4) : [],
      part5: has(5) ? (isMini ? sliceHalf(test.parts.part5) : test.parts.part5) : [],
      part6: has(6) ? (isMini ? sliceHalf(test.parts.part6) : test.parts.part6) : [],
      part7: has(7) ? (isMini ? sliceHalf(test.parts.part7) : test.parts.part7) : [],
    };
  }, [test, config]);

  const orderedParts = useMemo(
    () => ([1, 2, 3, 4, 5, 6, 7] as ToeicPartNumber[]).filter((p) => config.selectedParts.includes(p)),
    [config.selectedParts]
  );

  // Flat list of all questions in order for numbering, navigator, & scoring
  const flatItems = useMemo(() => {
    const list: { id: string; num: number; part: ToeicPartNumber; correct: string; topic: string }[] = [];
    let num = 1;
    activeData.part1.forEach((q) => list.push({ id: q.id, num: num++, part: 1, correct: q.correctAnswer, topic: `Part 1 — ${q.sceneType}` }));
    activeData.part2.forEach((q) => list.push({ id: q.id, num: num++, part: 2, correct: q.correctAnswer, topic: `Part 2 — ${q.questionType}` }));
    activeData.part3.forEach((s) => s.questions.forEach((q) => list.push({ id: q.id, num: num++, part: 3, correct: q.correctAnswer, topic: `Part 3 — ${q.questionType}` })));
    activeData.part4.forEach((s) => s.questions.forEach((q) => list.push({ id: q.id, num: num++, part: 4, correct: q.correctAnswer, topic: `Part 4 — ${q.questionType}` })));
    activeData.part5.forEach((q) => list.push({ id: q.id, num: num++, part: 5, correct: q.correctAnswer, topic: `Part 5 — ${q.topic}` }));
    activeData.part6.forEach((p) => p.questions.forEach((q) => list.push({ id: q.id, num: num++, part: 6, correct: q.correctAnswer, topic: `Part 6 — ${q.questionType}` })));
    activeData.part7.forEach((s) => s.questions.forEach((q) => list.push({ id: q.id, num: num++, part: 7, correct: q.correctAnswer, topic: `Part 7 — ${q.questionType}` })));
    return list;
  }, [activeData]);

  const questionNumById = useMemo(() => {
    const m = new Map<string, number>();
    flatItems.forEach((x) => m.set(x.id, x.num));
    return m;
  }, [flatItems]);

  const [activePart, setActivePart] = useState<ToeicPartNumber>(orderedParts[0] || 1);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'wrong' | 'correct'>('all');
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [explanationTarget, setExplanationTarget] = useState<ToeicExplanationTarget | null>(null);

  // Build seamless Listening playlist queue for legacy multi-clip tests (no fullAudioUrl)
  const legacyPlaylist = useMemo<PlaylistTrack[]>(() => {
    if (test.fullAudioUrl) return [];
    const queue: PlaylistTrack[] = [];
    const pushTrack = (url: string | undefined, part: ToeicPartNumber, label: string, estimatedSec: number) => {
      if (!url) return;
      if (queue.length > 0 && queue[queue.length - 1].url === url) return;
      queue.push({ url, part, label, estimatedSec });
    };

    const optionalDirectionsUrl = (test as ToeicTestData & { directionsAudioUrl?: string }).directionsAudioUrl;
    if (optionalDirectionsUrl) {
      pushTrack(optionalDirectionsUrl, 1, 'Giới thiệu đề thi', 60);
    }

    activeData.part1.forEach((item) => {
      const qNum = questionNumById.get(item.id) || 1;
      pushTrack(item.audioUrl, 1, `Part 1 · Câu ${qNum}`, estimateClipDurationSec(item.transcript, 22));
    });
    activeData.part2.forEach((item) => {
      const qNum = questionNumById.get(item.id) || 1;
      pushTrack(item.audioUrl, 2, `Part 2 · Câu ${qNum}`, estimateClipDurationSec(item.questionLine ? [item.questionLine] : undefined, 18));
    });
    activeData.part3.forEach((set) => {
      const firstNum = questionNumById.get(set.questions[0]?.id) || 1;
      const lastNum = firstNum + Math.max(0, set.questions.length - 1);
      pushTrack(set.audioUrl, 3, `Part 3 · Câu ${firstNum}–${lastNum}`, estimateClipDurationSec(set.transcript, 45));
    });
    activeData.part4.forEach((set) => {
      const firstNum = questionNumById.get(set.questions[0]?.id) || 1;
      const lastNum = firstNum + Math.max(0, set.questions.length - 1);
      pushTrack(set.audioUrl, 4, `Part 4 · Câu ${firstNum}–${lastNum}`, estimateClipDurationSec(set.transcript, 50));
    });
    return queue;
  }, [test, activeData, questionNumById]);

  // Strict Audio Mode Split (applies uniformly to BOTH R2 fullAudioUrl tests AND legacy multi-clip tests):
  // - Full Test (`config.mode === 'full'`): 1 continuous master audio bar fixed at top (single full MP3 from 00:00 OR seamless Part 1→4 playlist queue), ZERO inline per-question audio controls.
  // - Practice / Mini (`config.mode !== 'full'`): Master top bar is COMPLETELY HIDDEN; every P1/P2 question & P3/P4 set has its own inline mini player.
  const isFullTestMode = config.mode === 'full';
  const hasSingleFullAudio = Boolean(test.fullAudioUrl);
  const usePlaylistQueue = isFullTestMode && !hasSingleFullAudio && legacyPlaylist.length > 0;
  const showMasterAudioBar = isFullTestMode && !submitted && (hasSingleFullAudio || legacyPlaylist.length > 0);
  const showInlinePracticeAudio = !isFullTestMode && !submitted;

  // Full-test continuous master player state (supports both single full MP3 and seamless multi-clip queue)
  const fullAudioRef = useRef<HTMLAudioElement | null>(null);
  const preloadAudioRef = useRef<HTMLAudioElement | null>(null);
  const [fullAudioPlaying, setFullAudioPlaying] = useState(false);
  const [fullAudioTime, setFullAudioTime] = useState(0);
  const [fullAudioDuration, setFullAudioDuration] = useState(0);
  const [fullAudioRate, setFullAudioRate] = useState(1);
  const [queueIndex, setQueueIndex] = useState(0);
  const [clipDurations, setClipDurations] = useState<Record<number, number>>({});

  const fullAudioRateRef = useRef(1);
  const fullAudioPlayingRef = useRef(false);
  const pendingPlayRef = useRef(false);
  const pendingSeekRef = useRef<number | null>(null);
  const consecutiveErrorRef = useRef(0);

  useEffect(() => {
    fullAudioRateRef.current = fullAudioRate;
  }, [fullAudioRate]);

  useEffect(() => {
    fullAudioPlayingRef.current = fullAudioPlaying;
  }, [fullAudioPlaying]);

  const currentQueueTrack = usePlaylistQueue ? legacyPlaylist[queueIndex] ?? legacyPlaylist[0] : null;
  const activeMasterAudioUrl = hasSingleFullAudio ? test.fullAudioUrl : currentQueueTrack?.url;

  const playlistTimeline = useMemo(() => {
    if (!usePlaylistQueue) {
      return { offsets: [] as number[], totalDuration: 0 };
    }
    const offsets: number[] = [];
    let acc = 0;
    for (let i = 0; i < legacyPlaylist.length; i += 1) {
      offsets.push(acc);
      acc += clipDurations[i] ?? legacyPlaylist[i].estimatedSec;
    }
    return { offsets, totalDuration: acc };
  }, [usePlaylistQueue, legacyPlaylist, clipDurations]);

  const displayMasterTime = usePlaylistQueue
    ? (playlistTimeline.offsets[queueIndex] || 0) + fullAudioTime
    : fullAudioTime;
  const displayMasterDuration = usePlaylistQueue
    ? playlistTimeline.totalDuration
    : fullAudioDuration;

  // Reset playlist state if switching to a different test
  useEffect(() => {
    setQueueIndex(0);
    setClipDurations({});
    setFullAudioTime(0);
    setFullAudioDuration(0);
    setFullAudioPlaying(false);
    pendingPlayRef.current = false;
    pendingSeekRef.current = null;
    consecutiveErrorRef.current = 0;
  }, [test.id]);

  // Preload next clip in background for near-zero transition gap in seamless playlist mode
  useEffect(() => {
    if (!usePlaylistQueue) return;
    const nextTrack = legacyPlaylist[queueIndex + 1];
    if (!nextTrack?.url || typeof Audio === 'undefined') return;
    const preloader = new Audio();
    preloader.preload = 'auto';
    preloader.src = nextTrack.url;
    preloadAudioRef.current = preloader;
    return () => {
      preloader.src = '';
    };
  }, [usePlaylistQueue, legacyPlaylist, queueIndex]);

  // Trigger track load & seamless auto-play when playlist advances or seeks to another clip
  useEffect(() => {
    if (!usePlaylistQueue) return;
    const el = fullAudioRef.current;
    if (!el || !activeMasterAudioUrl) return;
    if (!pendingPlayRef.current && pendingSeekRef.current === null) return;
    el.load();
  }, [usePlaylistQueue, activeMasterAudioUrl, queueIndex]);

  // Cleanup all audio cleanly on unmount (e.g. clicking "← Thoát đề")
  useEffect(() => {
    return () => {
      pendingPlayRef.current = false;
      pendingSeekRef.current = null;
      if (fullAudioRef.current) {
        fullAudioRef.current.pause();
      }
      if (preloadAudioRef.current) {
        preloadAudioRef.current.src = '';
      }
      stopAllSegmentAudioPlayers();
    };
  }, []);

  // Pause master audio if any segment player (e.g. inside Explanation Modal) begins playing
  useEffect(() => {
    const onSegmentPlay = () => {
      pendingPlayRef.current = false;
      if (fullAudioRef.current && !fullAudioRef.current.paused) {
        fullAudioRef.current.pause();
        setFullAudioPlaying(false);
      }
    };
    window.addEventListener('toeic-segment-audio-play', onSegmentPlay);
    return () => window.removeEventListener('toeic-segment-audio-play', onSegmentPlay);
  }, []);

  const examFormat = useMemo(
    () =>
      resolveToeicExamFormat({
        examFormat: test.examFormat,
        year: test.year,
        partCounts: {
          1: test.parts.part1.length,
          2: test.parts.part2.length,
          3: test.parts.part3.reduce((s, x) => s + x.questions.length, 0),
          4: test.parts.part4.reduce((s, x) => s + x.questions.length, 0),
          5: test.parts.part5.length,
          6: test.parts.part6.reduce((s, x) => s + x.questions.length, 0),
          7: test.parts.part7.reduce((s, x) => s + x.questions.length, 0),
        },
      }),
    [test]
  );

  const handleToggleFullAudio = () => {
    const el = fullAudioRef.current;
    if (!el) return;
    if (fullAudioPlaying) {
      pendingPlayRef.current = false;
      el.pause();
      setFullAudioPlaying(false);
      return;
    }
    stopAllSegmentAudioPlayers();
    consecutiveErrorRef.current = 0;
    el.playbackRate = fullAudioRate;
    el.play()
      .then(() => setFullAudioPlaying(true))
      .catch(() => setFullAudioPlaying(false));
  };

  const seekMasterAudio = useCallback(
    (targetOverallSec: number) => {
      const el = fullAudioRef.current;
      if (!el) return;

      if (!usePlaylistQueue) {
        const maxDur = el.duration || fullAudioDuration || 0;
        const clamped = Math.max(0, Math.min(maxDur, targetOverallSec));
        el.currentTime = clamped;
        setFullAudioTime(clamped);
        return;
      }

      const totalDur = playlistTimeline.totalDuration;
      const clampedOverall = Math.max(0, Math.min(totalDur, targetOverallSec));
      let targetIdx = legacyPlaylist.length - 1;
      for (let i = 0; i < legacyPlaylist.length; i += 1) {
        const start = playlistTimeline.offsets[i];
        const end = start + (clipDurations[i] ?? legacyPlaylist[i].estimatedSec);
        if (clampedOverall < end || i === legacyPlaylist.length - 1) {
          targetIdx = i;
          break;
        }
      }
      const offsetInTrack = Math.max(0, clampedOverall - (playlistTimeline.offsets[targetIdx] || 0));

      if (targetIdx === queueIndex) {
        const maxTrack = el.duration || clipDurations[targetIdx] || legacyPlaylist[targetIdx].estimatedSec;
        const clampedTrack = Math.max(0, Math.min(maxTrack, offsetInTrack));
        el.currentTime = clampedTrack;
        setFullAudioTime(clampedTrack);
        return;
      }

      pendingSeekRef.current = offsetInTrack;
      pendingPlayRef.current = fullAudioPlayingRef.current;
      setFullAudioTime(offsetInTrack);
      setQueueIndex(targetIdx);
    },
    [usePlaylistQueue, fullAudioDuration, playlistTimeline, legacyPlaylist, clipDurations, queueIndex]
  );

  const handleStepFullAudio = (deltaSec: number) => {
    seekMasterAudio(displayMasterTime + deltaSec);
  };

  const handleChangeFullAudioRate = (nextRate: number) => {
    setFullAudioRate(nextRate);
    fullAudioRateRef.current = nextRate;
    if (fullAudioRef.current) {
      fullAudioRef.current.playbackRate = nextRate;
    }
  };

  // Lock background scroll while Question Palette Drawer is open & allow Esc to close
  useEffect(() => {
    if (!paletteOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPaletteOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [paletteOpen]);

  const jumpToQuestion = useCallback((part: ToeicPartNumber, qId: string) => {
    setActivePart(part);
    setPaletteOpen(false);
    window.setTimeout(() => {
      const el = document.getElementById(`exam-q-${qId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        window.scrollTo({ top: 120, behavior: 'smooth' });
      }
    }, 80);
  }, []);

  const initialSeconds = Math.max(60, config.durationMinutes * 60);
  const [timeLeft, setTimeLeft] = useState(initialSeconds);
  const submittedRef = useRef(false);

  const computeScoreSummary = useCallback(
    (ansMap: Record<string, string>) => {
      const partBreakdown = orderedParts.map((part) => {
        const items = flatItems.filter((x) => x.part === part);
        const correct = items.filter((x) => ansMap[x.id] === x.correct).length;
        return { part, correct, total: items.length };
      });
      const listeningItems = flatItems.filter((x) => x.part <= 4);
      const readingItems = flatItems.filter((x) => x.part >= 5);
      const listeningCorrect = listeningItems.filter((x) => ansMap[x.id] === x.correct).length;
      const readingCorrect = readingItems.filter((x) => ansMap[x.id] === x.correct).length;
      const listeningScore = scaleSectionScore(listeningCorrect, listeningItems.length, 'listening');
      const readingScore = scaleSectionScore(readingCorrect, readingItems.length, 'reading');
      const totalScore =
        listeningScore !== null && readingScore !== null ? listeningScore + readingScore : null;
      return {
        partBreakdown,
        listeningCorrect,
        listeningTotal: listeningItems.length,
        readingCorrect,
        readingTotal: readingItems.length,
        listeningScore,
        readingScore,
        totalScore,
      };
    },
    [flatItems, orderedParts]
  );

  const handleSubmit = useCallback(() => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    pendingPlayRef.current = false;
    pendingSeekRef.current = null;
    if (fullAudioRef.current) {
      fullAudioRef.current.pause();
      setFullAudioPlaying(false);
    }
    stopAllSegmentAudioPlayers();
    playSuccess();
    setSubmitted(true);

    const summary = computeScoreSummary(answers);
    const elapsedSeconds = Math.max(1, initialSeconds - timeLeft);

    if (summary.listeningTotal > 0) {
      const lItems = flatItems.filter((x) => x.part <= 4);
      recordAttempt({
        module: 'listening',
        partLabel: config.mode === 'full' ? 'ETS Full Test' : 'ETS Listening',
        correctCount: summary.listeningCorrect,
        totalCount: summary.listeningTotal,
        topics: lItems.map((x) => ({ topic: x.topic, correct: answers[x.id] === x.correct })),
      });
    }
    if (summary.readingTotal > 0) {
      const rItems = flatItems.filter((x) => x.part >= 5);
      recordAttempt({
        module: 'reading',
        partLabel: config.mode === 'full' ? 'ETS Full Test' : 'ETS Reading',
        correctCount: summary.readingCorrect,
        totalCount: summary.readingTotal,
        topics: rItems.map((x) => ({ topic: x.topic, correct: answers[x.id] === x.correct })),
      });
    }

    recordExamHistory({
      testId: test.id,
      testTitle: test.title,
      mode: config.mode,
      selectedParts: orderedParts,
      elapsedSeconds,
      ...summary,
    });

    activeData.part1.forEach((item) => {
      if (answers[item.id] !== item.correctAnswer) {
        recordWrongQuestion({
          id: item.id,
          part: 1,
          sourceTitle: test.title,
          topicLabel: item.title,
          userWrongAnswer: answers[item.id] || 'Chưa chọn',
          correctAnswer: item.correctAnswer,
          payload: { kind: 'part1', item },
        });
      }
    });
    activeData.part2.forEach((item) => {
      if (answers[item.id] !== item.correctAnswer) {
        recordWrongQuestion({
          id: item.id,
          part: 2,
          sourceTitle: test.title,
          topicLabel: item.title,
          userWrongAnswer: answers[item.id] || 'Chưa chọn',
          correctAnswer: item.correctAnswer,
          payload: { kind: 'part2', item },
        });
      }
    });
    activeData.part3.forEach((set) => {
      set.questions.forEach((q) => {
        if (answers[q.id] !== q.correctAnswer) {
          recordWrongQuestion({
            id: q.id,
            part: 3,
            sourceTitle: test.title,
            topicLabel: `${set.title} — ${q.questionType}`,
            userWrongAnswer: answers[q.id] || 'Chưa chọn',
            correctAnswer: q.correctAnswer,
            payload: { kind: 'part3', set, questionId: q.id },
          });
        }
      });
    });
    activeData.part4.forEach((set) => {
      set.questions.forEach((q) => {
        if (answers[q.id] !== q.correctAnswer) {
          recordWrongQuestion({
            id: q.id,
            part: 4,
            sourceTitle: test.title,
            topicLabel: `${set.title} — ${q.questionType}`,
            userWrongAnswer: answers[q.id] || 'Chưa chọn',
            correctAnswer: q.correctAnswer,
            payload: { kind: 'part4', set, questionId: q.id },
          });
        }
      });
    });
    activeData.part5.forEach((item) => {
      if (answers[item.id] !== item.correctAnswer) {
        recordWrongQuestion({
          id: item.id,
          part: 5,
          sourceTitle: test.title,
          topicLabel: item.topic,
          userWrongAnswer: answers[item.id] || 'Chưa chọn',
          correctAnswer: item.correctAnswer,
          payload: { kind: 'part5', item },
        });
      }
    });
    activeData.part6.forEach((passage) => {
      passage.questions.forEach((q) => {
        if (answers[q.id] !== q.correctAnswer) {
          recordWrongQuestion({
            id: q.id,
            part: 6,
            sourceTitle: test.title,
            topicLabel: `${passage.title} — ${q.questionType}`,
            userWrongAnswer: answers[q.id] || 'Chưa chọn',
            correctAnswer: q.correctAnswer,
            payload: { kind: 'part6', passage, questionId: q.id },
          });
        }
      });
    });
    activeData.part7.forEach((set) => {
      set.questions.forEach((q) => {
        if (answers[q.id] !== q.correctAnswer) {
          recordWrongQuestion({
            id: q.id,
            part: 7,
            sourceTitle: test.title,
            topicLabel: `${set.title} — ${q.questionType}`,
            userWrongAnswer: answers[q.id] || 'Chưa chọn',
            correctAnswer: q.correctAnswer,
            payload: { kind: 'part7', set, questionId: q.id },
          });
        }
      });
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [
    activeData,
    answers,
    computeScoreSummary,
    config.mode,
    flatItems,
    initialSeconds,
    orderedParts,
    recordAttempt,
    recordExamHistory,
    recordWrongQuestion,
    test.id,
    test.title,
    timeLeft,
  ]);

  // Countdown timer
  useEffect(() => {
    if (submitted) return;
    const t = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          handleSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [submitted, handleSubmit]);

  const summary = useMemo(() => computeScoreSummary(answers), [answers, computeScoreSummary]);
  const levelBadge = getToeicLevelBadge(summary.totalScore);
  const answeredCount = flatItems.filter((x) => Boolean(answers[x.id])).length;
  const wrongItems = useMemo(
    () => flatItems.filter((x) => answers[x.id] !== x.correct),
    [flatItems, answers]
  );

  const formatTime = (s: number) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return h > 0
      ? `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
      : `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  };

  const handleRetake = () => {
    submittedRef.current = false;
    setAnswers({});
    setSubmitted(false);
    setReviewFilter('all');
    setExplanationTarget(null);
    setTimeLeft(initialSeconds);
    setActivePart(orderedParts[0] || 1);
    stopAllSegmentAudioPlayers();
    pendingPlayRef.current = false;
    pendingSeekRef.current = null;
    consecutiveErrorRef.current = 0;
    setQueueIndex(0);
    setFullAudioTime(0);
    setFullAudioPlaying(false);
    if (fullAudioRef.current) {
      fullAudioRef.current.pause();
      fullAudioRef.current.currentTime = 0;
    }
  };

  const handleExitClean = () => {
    pendingPlayRef.current = false;
    pendingSeekRef.current = null;
    if (fullAudioRef.current) {
      fullAudioRef.current.pause();
    }
    stopAllSegmentAudioPlayers();
    onExit();
  };

  const openExplanationModal = useCallback((target: ToeicExplanationTarget) => {
    pendingPlayRef.current = false;
    if (fullAudioRef.current && !fullAudioRef.current.paused) {
      fullAudioRef.current.pause();
      setFullAudioPlaying(false);
    }
    stopAllSegmentAudioPlayers();
    setExplanationTarget(target);
  }, []);

  const matchesReviewFilter = (qIds: string[]) => {
    if (!submitted || reviewFilter === 'all') return true;
    if (reviewFilter === 'wrong') {
      return qIds.some((id) => {
        const item = flatItems.find((f) => f.id === id);
        return item ? answers[id] !== item.correct : false;
      });
    }
    return qIds.some((id) => {
      const item = flatItems.find((f) => f.id === id);
      return item ? answers[id] === item.correct : false;
    });
  };

  const activePartIdx = orderedParts.indexOf(activePart);
  const canGoPrevPart = activePartIdx > 0;
  const canGoNextPart = activePartIdx >= 0 && activePartIdx < orderedParts.length - 1;
  const modeLabel =
    config.mode === 'full'
      ? 'Thi thật (Full Test)'
      : config.mode === 'mini'
      ? 'Mini Test (50%)'
      : 'Luyện tập (Chọn Part)';

  return (
    <div className="mx-auto max-w-[1360px] space-y-5 pb-24 lg:pb-8">
      {/* Sticky Minimal Exam Top Bar */}
      <div className="sticky top-14 md:top-16 z-20 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0F141D]/95 backdrop-blur-sm px-4 py-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={handleExitClean}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 transition shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Thoát đề</span>
            </button>

            <div className="min-w-0">
              <h2 className="truncate text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                {test.title}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate tabular-nums">
                {modeLabel} · {getToeicFormatLabel(examFormat)} · {answeredCount}/{flatItems.length} câu đã làm
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!submitted && (
              <div
                className={`hidden lg:inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono tabular-nums text-xs sm:text-sm font-semibold ${
                  timeLeft < 180
                    ? 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200'
                }`}
              >
                <Clock className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                {formatTime(timeLeft)}
              </div>
            )}

            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="hidden lg:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 transition"
            >
              <ListChecks className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
              <span>Bảng câu hỏi</span>
            </button>

            {!submitted ? (
              <button
                type="button"
                onClick={handleSubmit}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-white dark:text-white transition active:scale-[0.99]"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Nộp bài</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleRetake}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 px-3.5 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 transition"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Làm lại
              </button>
            )}
          </div>
        </div>

        {/* Part Switcher Strip */}
        <div className="flex flex-nowrap overflow-x-auto no-scrollbar sm:flex-wrap items-center gap-1.5 pt-2 border-t border-slate-200/80 dark:border-slate-800/80">
          {orderedParts.map((part) => {
            const items = flatItems.filter((x) => x.part === part);
            const done = items.filter((x) => Boolean(answers[x.id])).length;
            const correct = submitted ? items.filter((x) => answers[x.id] === x.correct).length : 0;
            const active = activePart === part;
            return (
              <button
                key={part}
                type="button"
                onClick={() => setActivePart(part)}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold tabular-nums transition ${
                  active
                    ? 'bg-blue-600 text-white dark:text-white'
                    : 'border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                Part {part}{' '}
                <span className={active ? 'opacity-90' : 'text-slate-500 dark:text-slate-400'}>
                  ({submitted ? `${correct}/${items.length}` : `${done}/${items.length}`})
                </span>
              </button>
            );
          })}
        </div>

        {/* FULL TEST ONLY: Single Continuous Master Audio Bar (NEVER shown in Practice / Mini mode) */}
        {showMasterAudioBar && activeMasterAudioUrl && (
          <div
            data-master-audio-bar="true"
            data-master-audio-mode={usePlaylistQueue ? 'playlist' : 'single'}
            className="pt-2 border-t border-slate-200/80 dark:border-slate-800/80"
          >
            <audio
              ref={fullAudioRef}
              src={activeMasterAudioUrl}
              preload="metadata"
              onLoadedMetadata={(e) => {
                const el = e.currentTarget;
                const dur = Number.isFinite(el.duration) ? el.duration : 0;
                consecutiveErrorRef.current = 0;
                el.playbackRate = fullAudioRateRef.current;

                if (usePlaylistQueue) {
                  if (dur > 0) {
                    setClipDurations((prev) =>
                      prev[queueIndex] === dur ? prev : { ...prev, [queueIndex]: dur }
                    );
                  }
                } else {
                  setFullAudioDuration(dur);
                }

                if (pendingSeekRef.current !== null) {
                  const targetSec = Math.max(0, Math.min(dur || pendingSeekRef.current, pendingSeekRef.current));
                  el.currentTime = targetSec;
                  setFullAudioTime(targetSec);
                  pendingSeekRef.current = null;
                }

                if (pendingPlayRef.current) {
                  pendingPlayRef.current = false;
                  el.play()
                    .then(() => setFullAudioPlaying(true))
                    .catch(() => setFullAudioPlaying(false));
                }
              }}
              onTimeUpdate={(e) => {
                setFullAudioTime(e.currentTarget.currentTime || 0);
              }}
              onEnded={() => {
                if (usePlaylistQueue && queueIndex < legacyPlaylist.length - 1) {
                  pendingSeekRef.current = 0;
                  pendingPlayRef.current = true;
                  setFullAudioTime(0);
                  setQueueIndex((prev) => prev + 1);
                } else {
                  pendingPlayRef.current = false;
                  setFullAudioPlaying(false);
                }
              }}
              onError={() => {
                if (
                  usePlaylistQueue &&
                  fullAudioPlayingRef.current &&
                  queueIndex < legacyPlaylist.length - 1 &&
                  consecutiveErrorRef.current < 3
                ) {
                  consecutiveErrorRef.current += 1;
                  pendingSeekRef.current = 0;
                  pendingPlayRef.current = true;
                  setFullAudioTime(0);
                  setQueueIndex((prev) => prev + 1);
                } else {
                  pendingPlayRef.current = false;
                  setFullAudioPlaying(false);
                }
              }}
            />
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1117] px-3 py-2">
              <div className="flex items-center gap-1.5 shrink-0">
                <Headphones className="h-4 w-4 text-blue-600 dark:text-blue-400 hidden sm:block" />
                <button
                  type="button"
                  onClick={() => handleStepFullAudio(-10)}
                  title="Tua lại 10 giây"
                  aria-label="Tua lại 10 giây"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleToggleFullAudio}
                  aria-label={fullAudioPlaying ? 'Tạm dừng Audio Listening' : 'Phát Audio Listening'}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 hover:bg-blue-700 text-white dark:text-white transition"
                >
                  {fullAudioPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5 fill-current" />}
                </button>
                <button
                  type="button"
                  onClick={() => handleStepFullAudio(10)}
                  title="Tua tới 10 giây"
                  aria-label="Tua tới 10 giây"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex-1 min-w-[160px] flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2 text-[11px] leading-none">
                  <span className="truncate font-medium text-slate-600 dark:text-slate-300">
                    {usePlaylistQueue && currentQueueTrack
                      ? `Phần Nghe liên tục · ${currentQueueTrack.label} (${queueIndex + 1}/${legacyPlaylist.length})`
                      : 'Phần Nghe liên tục · Part 1 → Part 4'}
                  </span>
                  <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                    {formatTime(Math.floor(displayMasterTime))} / {formatTime(Math.floor(displayMasterDuration))}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={Math.max(1, displayMasterDuration)}
                  step={0.5}
                  value={Math.min(Math.max(1, displayMasterDuration), displayMasterTime)}
                  onChange={(e) => {
                    seekMasterAudio(Number(e.target.value));
                  }}
                  aria-label="Thanh tiến trình audio Listening toàn bài"
                  className="w-full h-1.5 accent-blue-600 cursor-pointer rounded-full bg-slate-200 dark:bg-slate-700"
                />
              </div>

              <div className="flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5 shrink-0">
                {[0.8, 1, 1.2].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => handleChangeFullAudioRate(r)}
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold tabular-nums transition ${
                      fullAudioRate === r
                        ? 'bg-blue-600 text-white dark:text-white'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    {r}x
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ================= POST-SUBMISSION TOEIC 990 SCORE SUMMARY ================= */}
      {submitted && (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141923] p-5 sm:p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                Kết quả chấm điểm TOEIC · {levelBadge.label} ({levelBadge.cefr})
              </p>
              <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                {test.title}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                Đúng{' '}
                <b className="text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {summary.listeningCorrect + summary.readingCorrect}/{flatItems.length}
                </b>{' '}
                câu · Thời gian:{' '}
                <b className="text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatTime(Math.max(1, initialSeconds - timeLeft))}
                </b>
                {wrongItems.length > 0 && (
                  <>
                    {' '}
                    · Đã lưu{' '}
                    <b className="text-rose-700 dark:text-rose-400 tabular-nums">
                      {wrongItems.length} câu sai
                    </b>{' '}
                    vào Sổ tay câu sai.
                  </>
                )}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2.5 shrink-0">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1117] px-4 py-3 text-center">
                <p className="text-xs text-slate-500 dark:text-slate-400">Tổng điểm</p>
                <p className="mt-0.5 text-2xl sm:text-3xl font-bold tabular-nums text-blue-600 dark:text-blue-400">
                  {summary.totalScore !== null ? summary.totalScore : '—'}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">/ 990</p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1117] px-4 py-3 text-center">
                <p className="text-xs text-slate-500 dark:text-slate-400">Listening</p>
                <p className="mt-0.5 text-2xl sm:text-3xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
                  {summary.listeningScore !== null ? summary.listeningScore : '—'}
                </p>
                <p className="text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                  {summary.listeningTotal > 0
                    ? `${summary.listeningCorrect}/${summary.listeningTotal}`
                    : 'Không chọn'}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1117] px-4 py-3 text-center">
                <p className="text-xs text-slate-500 dark:text-slate-400">Reading</p>
                <p className="mt-0.5 text-2xl sm:text-3xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
                  {summary.readingScore !== null ? summary.readingScore : '—'}
                </p>
                <p className="text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                  {summary.readingTotal > 0
                    ? `${summary.readingCorrect}/${summary.readingTotal}`
                    : 'Không chọn'}
                </p>
              </div>
            </div>
          </div>

          {/* Per-Part Accuracy Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-4 border-t border-slate-200 dark:border-slate-800">
            {summary.partBreakdown.map((pb) => {
              const pct = Math.round((pb.correct / Math.max(1, pb.total)) * 100);
              return (
                <button
                  key={pb.part}
                  type="button"
                  onClick={() => setActivePart(pb.part)}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1117] hover:border-blue-500/60 p-3 text-left transition"
                >
                  <div className="flex items-center justify-between text-xs font-semibold tabular-nums">
                    <span className="text-slate-900 dark:text-slate-100">Part {pb.part}</span>
                    <span
                      className={
                        pct >= 80
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : pct >= 50
                          ? 'text-slate-700 dark:text-slate-300'
                          : 'text-rose-700 dark:text-rose-400'
                      }
                    >
                      {pb.correct}/{pb.total} ({pct}%)
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full ${
                        pct >= 80
                          ? 'bg-emerald-600'
                          : pct >= 50
                          ? 'bg-blue-600'
                          : 'bg-rose-600'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Review Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-1.5 flex-wrap">
              {[
                { id: 'all' as const, label: `Tất cả (${flatItems.length})` },
                { id: 'wrong' as const, label: `Câu sai (${wrongItems.length})` },
                { id: 'correct' as const, label: `Câu đúng (${flatItems.length - wrongItems.length})` },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setReviewFilter(f.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold tabular-nums transition ${
                    reviewFilter === f.id
                      ? 'bg-blue-600 text-white dark:text-white'
                      : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Bấm <b className="text-slate-700 dark:text-slate-200">Xem giải thích chi tiết</b> dưới mỗi câu để mở transcript &amp; lời giải.
            </p>
          </div>
        </section>
      )}

      {/* ================= ACTIVE PART QUESTION LIST ================= */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            {(() => {
              const partItems = flatItems.filter((x) => x.part === activePart);
              const firstNum = partItems[0]?.num;
              const lastNum = partItems[partItems.length - 1]?.num;
              const rangeLabel =
                partItems.length > 0 && firstNum !== undefined && lastNum !== undefined
                  ? ` · ${partItems.length} câu (Q${firstNum}–Q${lastNum})`
                  : '';
              return (
                <>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    {TOEIC_PART_LABELS[activePart].name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {TOEIC_PART_LABELS[activePart].shortDesc}
                    {rangeLabel}
                  </p>
                </>
              );
            })()}
          </div>

          {canGoNextPart && (
            <button
              type="button"
              onClick={() => {
                setActivePart(orderedParts[activePartIdx + 1]);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-500 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 transition"
            >
              Sang Part {orderedParts[activePartIdx + 1]} →
            </button>
          )}
        </div>

        {activePart === 1 &&
          activeData.part1
            .filter((item) => matchesReviewFilter([item.id]))
            .map((item) => {
              const displayNumber = questionNumById.get(item.id) || 1;
              return (
                <div key={item.id} id={`exam-q-${item.id}`} className="scroll-mt-36">
                  <Part1QuestionBlock
                    item={item}
                    displayNumber={displayNumber}
                    selected={answers[item.id] as OptionKey | undefined}
                    onSelect={(opt) => setAnswers((p) => ({ ...p, [item.id]: opt }))}
                    showExplanation={submitted}
                    fullAudioUrl={test.fullAudioUrl}
                    showInlineAudio={showInlinePracticeAudio}
                    onOpenExplanation={
                      submitted
                        ? () =>
                            openExplanationModal({
                              kind: 'part1',
                              item,
                              displayNumber,
                              selected: answers[item.id] as OptionKey | undefined,
                            })
                        : undefined
                    }
                  />
                </div>
              );
            })}

        {activePart === 2 &&
          activeData.part2
            .filter((item) => matchesReviewFilter([item.id]))
            .map((item) => {
              const displayNumber = questionNumById.get(item.id) || 1;
              return (
                <div key={item.id} id={`exam-q-${item.id}`} className="scroll-mt-36">
                  <Part2QuestionBlock
                    item={item}
                    displayNumber={displayNumber}
                    selected={answers[item.id] as Part2OptionKey | undefined}
                    onSelect={(opt) => setAnswers((p) => ({ ...p, [item.id]: opt }))}
                    showExplanation={submitted}
                    fullAudioUrl={test.fullAudioUrl}
                    showInlineAudio={showInlinePracticeAudio}
                    onOpenExplanation={
                      submitted
                        ? () =>
                            openExplanationModal({
                              kind: 'part2',
                              item,
                              displayNumber,
                              selected: answers[item.id] as Part2OptionKey | undefined,
                            })
                        : undefined
                    }
                  />
                </div>
              );
            })}

        {activePart === 3 &&
          activeData.part3
            .filter((s) => matchesReviewFilter(s.questions.map((q) => q.id)))
            .map((set) => (
              <div key={set.id} id={`exam-q-${set.questions[0]?.id || set.id}`} className="scroll-mt-36">
                <Part34SetBlock
                  set={set}
                  startQuestionNumber={questionNumById.get(set.questions[0]?.id) || 1}
                  answers={answers as Record<string, OptionKey>}
                  onSelect={(qId, opt) => setAnswers((p) => ({ ...p, [qId]: opt }))}
                  showExplanation={submitted}
                  fullAudioUrl={test.fullAudioUrl}
                  showInlineAudio={showInlinePracticeAudio}
                  onOpenExplanation={
                    submitted
                      ? (question, displayNumber) =>
                          openExplanationModal({
                            kind: 'part34',
                            set,
                            question,
                            displayNumber,
                            selected: answers[question.id] as OptionKey | undefined,
                          })
                      : undefined
                  }
                />
              </div>
            ))}

        {activePart === 4 &&
          activeData.part4
            .filter((s) => matchesReviewFilter(s.questions.map((q) => q.id)))
            .map((set) => (
              <div key={set.id} id={`exam-q-${set.questions[0]?.id || set.id}`} className="scroll-mt-36">
                <Part34SetBlock
                  set={set}
                  startQuestionNumber={questionNumById.get(set.questions[0]?.id) || 1}
                  answers={answers as Record<string, OptionKey>}
                  onSelect={(qId, opt) => setAnswers((p) => ({ ...p, [qId]: opt }))}
                  showExplanation={submitted}
                  fullAudioUrl={test.fullAudioUrl}
                  showInlineAudio={showInlinePracticeAudio}
                  onOpenExplanation={
                    submitted
                      ? (question, displayNumber) =>
                          openExplanationModal({
                            kind: 'part34',
                            set,
                            question,
                            displayNumber,
                            selected: answers[question.id] as OptionKey | undefined,
                          })
                      : undefined
                  }
                />
              </div>
            ))}

        {activePart === 5 &&
          activeData.part5
            .filter((item) => matchesReviewFilter([item.id]))
            .map((item) => {
              const displayNumber = questionNumById.get(item.id) || 1;
              return (
                <div key={item.id} id={`exam-q-${item.id}`} className="scroll-mt-36">
                  <Part5QuestionBlock
                    item={item}
                    displayNumber={displayNumber}
                    selected={answers[item.id] as OptionKey | undefined}
                    onSelect={(opt) => setAnswers((p) => ({ ...p, [item.id]: opt }))}
                    showExplanation={submitted}
                    onOpenExplanation={
                      submitted
                        ? () =>
                            openExplanationModal({
                              kind: 'part5',
                              item,
                              displayNumber,
                              selected: answers[item.id] as OptionKey | undefined,
                            })
                        : undefined
                    }
                  />
                </div>
              );
            })}

        {activePart === 6 &&
          activeData.part6
            .filter((p) => matchesReviewFilter(p.questions.map((q) => q.id)))
            .map((passage) => (
              <div key={passage.id} id={`exam-q-${passage.questions[0]?.id || passage.id}`} className="scroll-mt-36">
                <Part6PassageBlock
                  passage={passage}
                  startQuestionNumber={questionNumById.get(passage.questions[0]?.id) || 1}
                  answers={answers as Record<string, OptionKey>}
                  onSelect={(qId, opt) => setAnswers((p) => ({ ...p, [qId]: opt }))}
                  showExplanation={submitted}
                  onOpenExplanation={
                    submitted
                      ? (question, displayNumber, onLocateEvidence) =>
                          openExplanationModal({
                            kind: 'part6',
                            passage,
                            question,
                            displayNumber,
                            selected: answers[question.id] as OptionKey | undefined,
                            onLocateEvidence,
                          })
                      : undefined
                  }
                />
              </div>
            ))}

        {activePart === 7 &&
          activeData.part7
            .filter((s) => matchesReviewFilter(s.questions.map((q) => q.id)))
            .map((set) => (
              <div key={set.id} id={`exam-q-${set.questions[0]?.id || set.id}`} className="scroll-mt-36">
                <Part7SetBlock
                  set={set}
                  startQuestionNumber={questionNumById.get(set.questions[0]?.id) || 1}
                  answers={answers as Record<string, OptionKey>}
                  onSelect={(qId, opt) => setAnswers((p) => ({ ...p, [qId]: opt }))}
                  showExplanation={submitted}
                  onOpenExplanation={
                    submitted
                      ? (question, displayNumber, onLocateEvidence) =>
                          openExplanationModal({
                            kind: 'part7',
                            set,
                            question,
                            displayNumber,
                            selected: answers[question.id] as OptionKey | undefined,
                            onLocateEvidence,
                          })
                      : undefined
                  }
                />
              </div>
            ))}
      </div>

      {/* Bottom Submit Strip */}
      {!submitted && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141923] px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Đã hoàn thành{' '}
            <b className="text-slate-900 dark:text-slate-100 tabular-nums">
              {answeredCount}/{flatItems.length}
            </b>{' '}
            câu hỏi.
          </p>
          <button
            type="button"
            onClick={handleSubmit}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white dark:text-white transition active:scale-[0.99]"
          >
            <CheckCircle2 className="h-4 w-4" />
            Nộp bài &amp; Chấm điểm 990
          </button>
        </div>
      )}

      {/* ================= STICKY MOBILE BOTTOM BAR (< lg) ================= */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0F141D]/95 backdrop-blur-sm px-3 pt-2.5 pb-safe">
        <div className="flex items-center justify-between gap-2 max-w-xl mx-auto">
          <div className="flex items-center gap-2 min-w-0">
            {!submitted ? (
              <span
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 font-mono tabular-nums text-xs font-semibold shrink-0 ${
                  timeLeft < 180
                    ? 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200'
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                {formatTime(timeLeft)}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1.5 text-xs font-bold tabular-nums text-emerald-700 dark:text-emerald-300 shrink-0">
                <Trophy className="h-3.5 w-3.5" />
                {summary.totalScore ??
                  `${summary.listeningCorrect + summary.readingCorrect}/${flatItems.length}`}
              </span>
            )}
            <span className="text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-400 truncate">
              {answeredCount}/{flatItems.length}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={!canGoPrevPart}
              onClick={() => {
                if (canGoPrevPart) {
                  setActivePart(orderedParts[activePartIdx - 1]);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
              aria-label="Part trước"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 disabled:opacity-35 transition"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-semibold text-slate-800 dark:text-slate-200 transition"
            >
              <ListChecks className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <span>Bảng câu</span>
            </button>

            <button
              type="button"
              disabled={!canGoNextPart}
              onClick={() => {
                if (canGoNextPart) {
                  setActivePart(orderedParts[activePartIdx + 1]);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
              aria-label="Part tiếp theo"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 disabled:opacity-35 transition"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* ================= COLLAPSIBLE QUESTION NAVIGATOR DRAWER (Desktop + Mobile) ================= */}
      {paletteOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/55 backdrop-blur-[2px]"
          onClick={() => setPaletteOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Bảng câu hỏi"
            className="w-full max-w-md h-full flex flex-col border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141923] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-4 shrink-0">
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Bảng câu hỏi ({answeredCount}/{flatItems.length})
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Chọn số câu để nhảy nhanh đến đúng vị trí
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPaletteOpen(false)}
                aria-label="Đóng bảng câu hỏi"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1 space-y-5">
              {orderedParts.map((part) => {
                const pItems = flatItems.filter((x) => x.part === part);
                const doneCnt = pItems.filter((x) => Boolean(answers[x.id])).length;
                return (
                  <div key={part} className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-900 dark:text-slate-100">Part {part}</span>
                      <span className="tabular-nums text-slate-500 dark:text-slate-400">
                        {doneCnt}/{pItems.length}
                      </span>
                    </div>
                    <div className="grid grid-cols-6 sm:grid-cols-8 gap-1.5">
                      {pItems.map((item) => {
                        const answered = Boolean(answers[item.id]);
                        const ok = submitted && answers[item.id] === item.correct;
                        let cls =
                          'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400';
                        if (submitted) {
                          cls = ok
                            ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                            : 'border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300';
                        } else if (answered) {
                          cls =
                            'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300';
                        }
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => jumpToQuestion(item.part, item.id)}
                            className={`h-9 rounded-lg border text-xs font-semibold tabular-nums transition ${cls}`}
                          >
                            {item.num}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ================= ON-DEMAND EXPLANATION POPUP MODAL ================= */}
      <ToeicExplanationModal
        target={explanationTarget}
        fullAudioUrl={test.fullAudioUrl}
        onClose={() => setExplanationTarget(null)}
      />
    </div>
  );
};
