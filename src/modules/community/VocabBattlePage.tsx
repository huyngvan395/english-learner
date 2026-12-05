import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'react-router-dom';
import {
  BookmarkCheck,
  BookmarkPlus,
  Check,
  CheckCircle2,
  Clock,
  CloudRain,
  Copy,
  Flame,
  Globe,
  Info,
  Keyboard,
  ListChecks,
  Loader2,
  Lock,
  Plus,
  RotateCcw,
  Search,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Volume2,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import { useSettings } from '../../context/SettingsContext';
import { useGamification } from '../../context/GamificationContext';
import { playCorrect, playSuccess, playWrong } from '../../lib/soundEffects';
import { playWordAudio } from '../../utils/speech';
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock';
import { CommunitySubNav } from './CommunitySubNav';
import { DiamondIcon } from '../../components/GamificationStatusWidgets';
import { RankBadge } from '../../components/RankBadge';
import { Avatar3DStage } from '../avatar3d/Avatar3DStage';
import { UserAvatarConfig } from '../../types/avatar3d';
import { WordRainBattleView, WordRainFinishPayload } from './WordRainBattleView';
import {
  BATTLE_DECK_OPTIONS,
  BATTLE_MODE_OPTIONS,
  BattleDeckFilter,
  BattleMode,
  cancelVocabMatchmaking,
  createCustomBattleRoom,
  fetchOpenBattleRooms,
  findOrCreateQuickMatch,
  generateBattleQuestions,
  joinVocabBattleRoom,
  saveBattleParticipantResult,
  VocabBattleQuestion,
  VocabBattleRoom,
} from '../../services/vocabBattleService';

interface OpponentProgress {
  displayName: string;
  score: number;
  currentIndex: number;
  correctCount: number;
  hearts?: number;
  isTyping?: boolean;
  finished: boolean;
}

interface AnswerLogEntry {
  question: VocabBattleQuestion;
  chosenIndex: number | null;
  correct: boolean;
  earnedPoints: number;
}

export const VocabBattlePage: React.FC = () => {
  const { user, userProfile, openAuthModal } = useAuth();
  const { searchIndex, saveRelatedVocab, isVocabTextSaved, addXp } = useApp();
  const { prefs } = useSettings();
  const { inventory, avatarConfig: myAvatarConfig, consumeBattleItem, recordBattleCompletion } = useGamification();
  const [searchParams, setSearchParams] = useSearchParams();

  // Lobby state
  const [openRooms, setOpenRooms] = useState<VocabBattleRoom[]>([]);
  const [loadingLobby, setLoadingLobby] = useState(true);
  const [isPreviewMode, setIsPreviewMode] = useState(false);

  // Quick match settings
  const [quickMode, setQuickMode] = useState<BattleMode>('multiple_choice');
  const [quickDeck, setQuickDeck] = useState<BattleDeckFilter>('all');
  const [quickCount, setQuickCount] = useState<10 | 15 | 20>(10);
  const [quickSec, setQuickSec] = useState<10 | 15>(10);
  const [searchingMatch, setSearchingMatch] = useState(false);
  const [searchWaitSec, setSearchWaitSec] = useState(0);

  // Custom Duel modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [customMode, setCustomMode] = useState<BattleMode>('multiple_choice');
  const [customDeck, setCustomDeck] = useState<BattleDeckFilter>('toeic');
  const [customCount, setCustomCount] = useState<10 | 15 | 20>(10);
  const [customSec, setCustomSec] = useState<10 | 15>(10);
  const [customPrivate, setCustomPrivate] = useState(false);
  const [customPassword, setCustomPassword] = useState('');
  const [creatingRoom, setCreatingRoom] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Join by room code / password modal
  const [joinCodeInput, setJoinCodeInput] = useState(searchParams.get('code') || '');
  const [passwordPromptTarget, setPasswordPromptTarget] = useState<VocabBattleRoom | null>(null);
  const [joinPasswordInput, setJoinPasswordInput] = useState('');
  const [joinError, setJoinError] = useState<string | null>(null);
  const [joiningRoom, setJoiningRoom] = useState(false);

  // Active Battle state
  const [activeRoom, setActiveRoom] = useState<VocabBattleRoom | null>(null);
  const opponentAvatarConfig = useMemo<UserAvatarConfig>(
    () => ({
      character:
        activeRoom?.battle_mode === 'word_rain'
          ? 'astro_bot'
          : activeRoom?.battle_mode === 'typing'
          ? 'crystal_fox'
          : 'scholar_owl',
      hat: activeRoom?.battle_mode === 'word_rain' ? 'hat_halo' : 'hat_headphones',
      glasses: activeRoom?.battle_mode === 'typing' ? 'glasses_cyber' : 'glasses_round',
      companion_orbit: 'orbit_star',
      pedestal: 'pedestal_crystal',
      skin: activeRoom?.battle_mode === 'word_rain' ? 'skin_galaxy' : 'skin_sunset',
      frame: 'frame_cobalt',
      title: 'title_none',
    }),
    [activeRoom?.battle_mode]
  );
  const [phase, setPhase] = useState<'lobby' | 'waiting' | 'countdown' | 'playing' | 'summary'>('lobby');
  const [countdownVal, setCountdownVal] = useState(3);
  const [qIndex, setQIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(10);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [myScore, setMyScore] = useState(0);
  const [myCorrect, setMyCorrect] = useState(0);
  const [myCombo, setMyCombo] = useState(0);
  const [typingInput, setTypingInput] = useState('');
  const [typingRevealedCount, setTypingRevealedCount] = useState(1);
  const [eliminatedOptions, setEliminatedOptions] = useState<number[]>([]);
  const [hintUsedOnCurrent, setHintUsedOnCurrent] = useState(false);
  const [answerLog, setAnswerLog] = useState<AnswerLogEntry[]>([]);
  const [opponent, setOpponent] = useState<OpponentProgress>({
    displayName: 'Đối thủ',
    score: 0,
    currentIndex: 0,
    correctCount: 0,
    hearts: 5,
    isTyping: false,
    finished: false,
  });
  const [copiedCode, setCopiedCode] = useState(false);
  const [xpAwarded, setXpAwarded] = useState(0);
  const [diamondsAwarded, setDiamondsAwarded] = useState(0);
  const typingInputRef = useRef<HTMLInputElement | null>(null);

  const channelRef = useRef<ReturnType<NonNullable<typeof supabase>['channel']> | null>(null);
  const nextTimerRef = useRef<number | null>(null);
  const userId = user?.id || 'guest-player';
  const displayName =
    userProfile?.full_name ||
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email?.split('@')[0] ||
    'Bạn';

  useBodyScrollLock(createOpen || Boolean(passwordPromptTarget));

  const loadLobby = useCallback(async () => {
    setLoadingLobby(true);
    const res = await fetchOpenBattleRooms();
    setOpenRooms(res.rooms);
    setIsPreviewMode(res.isPreviewMode);
    setLoadingLobby(false);
  }, []);

  useEffect(() => {
    void loadLobby();
  }, [loadLobby]);

  useEffect(() => {
    return () => {
      if (nextTimerRef.current) window.clearTimeout(nextTimerRef.current);
      if (channelRef.current && supabase) {
        void supabase.removeChannel(channelRef.current);
      }
    };
  }, []);

  // Increment waiting timer while searching for a match
  useEffect(() => {
    if (!searchingMatch) {
      setSearchWaitSec(0);
      return;
    }
    const t = window.setInterval(() => setSearchWaitSec((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [searchingMatch]);

  const startCountdownForRoom = useCallback(
    (room: VocabBattleRoom) => {
      const mode: BattleMode = room.battle_mode || 'multiple_choice';
      const ensuredQuestions =
        room.questions.length > 0
          ? room.questions
          : generateBattleQuestions(searchIndex, room.deck_filter, room.question_count, mode);
      const readyRoom: VocabBattleRoom = { ...room, battle_mode: mode, questions: ensuredQuestions };
      const oppName =
        readyRoom.host_id === userId
          ? readyRoom.guest_name || 'Đối thủ'
          : readyRoom.host_name || 'Đối thủ';

      setActiveRoom(readyRoom);
      setSearchingMatch(false);
      setQIndex(0);
      setTimeLeft(mode === 'typing' ? Math.max(15, readyRoom.seconds_per_question) : readyRoom.seconds_per_question);
      setSelectedOpt(null);
      setMyScore(0);
      setMyCorrect(0);
      setMyCombo(0);
      setTypingInput('');
      setTypingRevealedCount(1);
      setEliminatedOptions([]);
      setHintUsedOnCurrent(false);
      setAnswerLog([]);
      setXpAwarded(0);
      setDiamondsAwarded(0);
      setOpponent({
        displayName: oppName,
        score: 0,
        currentIndex: 0,
        correctCount: 0,
        hearts: 5,
        isTyping: false,
        finished: false,
      });
      setCountdownVal(3);
      setPhase('countdown');
    },
    [searchIndex, userId]
  );

  // Realtime subscription for active online battle room (waiting -> playing + live opponent score)
  useEffect(() => {
    if (!activeRoom || activeRoom.is_bot_match || !supabase) return;

    const ch = supabase.channel(`vocab-battle-${activeRoom.id}`);
    channelRef.current = ch;

    ch.on('broadcast', { event: 'progress' }, ({ payload }) => {
      const p = payload as OpponentProgress & { userId?: string };
      if (!p || p.userId === userId) return;
      setOpponent((prev) => ({
        displayName: p.displayName || prev.displayName || 'Đối thủ',
        score: Number(p.score) || 0,
        currentIndex: Number(p.currentIndex) || 0,
        correctCount: Number(p.correctCount) || 0,
        hearts: typeof p.hearts === 'number' ? p.hearts : prev.hearts,
        isTyping: Boolean(p.isTyping),
        finished: Boolean(p.finished),
      }));
    }).on('broadcast', { event: 'typing_state' }, ({ payload }) => {
      const p = payload as { userId?: string; isTyping?: boolean };
      if (!p || p.userId === userId) return;
      setOpponent((prev) => ({ ...prev, isTyping: Boolean(p.isTyping) }));
    }).on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'vocab_battle_rooms',
        filter: `id=eq.${activeRoom.id}`,
      },
      (change) => {
        const nextRow = change.new as Record<string, unknown>;
        if (nextRow.status === 'playing' && phase === 'waiting') {
          startCountdownForRoom({
            ...activeRoom,
            guest_id: typeof nextRow.guest_id === 'string' ? nextRow.guest_id : activeRoom.guest_id,
            guest_name:
              typeof nextRow.guest_name === 'string' ? nextRow.guest_name : activeRoom.guest_name,
            status: 'playing',
          });
        }
      }
    );

    ch.subscribe();

    return () => {
      channelRef.current = null;
      void supabase?.removeChannel(ch);
    };
  }, [activeRoom, phase, userId, startCountdownForRoom]);

  // Countdown 3-2-1
  useEffect(() => {
    if (phase !== 'countdown') return;
    if (countdownVal <= 0) {
      setPhase('playing');
      return;
    }
    const t = window.setTimeout(() => setCountdownVal((v) => v - 1), 750);
    return () => window.clearTimeout(t);
  }, [phase, countdownVal]);

  // Bot opponent simulation for preview / offline practice matches (MCQ & Typing only; WordRain manages its own bot)
  useEffect(() => {
    if (phase !== 'playing' || !activeRoom?.is_bot_match || activeRoom.battle_mode === 'word_rain') return;
    const total = activeRoom.questions.length;
    let botIdx = 0;
    let botScore = 0;
    let botCorrect = 0;

    const tickInterval = Math.max(2200, Math.round((activeRoom.seconds_per_question * 1000) * 0.55));
    const timer = window.setInterval(() => {
      if (botIdx >= total) {
        window.clearInterval(timer);
        return;
      }
      botIdx += 1;
      const gotRight = Math.random() < 0.72;
      if (gotRight) {
        botCorrect += 1;
        botScore += 100 + Math.floor(Math.random() * 42);
      }
      setOpponent((prev) => ({
        ...prev,
        score: botScore,
        currentIndex: botIdx,
        correctCount: botCorrect,
        isTyping: activeRoom.battle_mode === 'typing' && botIdx < total,
        finished: botIdx >= total,
      }));
    }, tickInterval);

    return () => window.clearInterval(timer);
  }, [phase, activeRoom]);

  const currentQuestion = activeRoom?.questions[qIndex] || null;

  const emitProgress = useCallback(
    (
      nextScore: number,
      nextIndex: number,
      nextCorrect: number,
      finished: boolean,
      hearts?: number
    ) => {
      if (!channelRef.current || !activeRoom || activeRoom.is_bot_match) return;
      void channelRef.current.send({
        type: 'broadcast',
        event: 'progress',
        payload: {
          userId,
          displayName,
          score: nextScore,
          currentIndex: nextIndex,
          correctCount: nextCorrect,
          hearts,
          isTyping: false,
          finished,
        },
      });
    },
    [activeRoom, userId, displayName]
  );

  const emitTypingIndicator = useCallback(
    (isTyping: boolean) => {
      if (!channelRef.current || !activeRoom || activeRoom.is_bot_match) return;
      void channelRef.current.send({
        type: 'broadcast',
        event: 'typing_state',
        payload: { userId, isTyping },
      });
    },
    [activeRoom, userId]
  );

  const finishMatch = useCallback(
    (finalScore: number, finalCorrect: number, overrideOppScore?: number, overrideWon?: boolean) => {
      if (!activeRoom) return;
      const oppFinal = typeof overrideOppScore === 'number' ? overrideOppScore : opponent.score;
      const didWin = typeof overrideWon === 'boolean' ? overrideWon : finalScore > oppFinal;
      setPhase('summary');
      playSuccess();
      const gained = Math.max(15, finalCorrect * 6 + (didWin ? 25 : finalScore === oppFinal ? 10 : 0));
      setXpAwarded(gained);
      addXp(gained);

      const modeOpt = BATTLE_MODE_OPTIONS.find((m) => m.id === activeRoom.battle_mode);
      const rewardRes = recordBattleCompletion({
        won: didWin,
        modeLabel: modeOpt?.shortLabel,
      });
      setDiamondsAwarded(rewardRes.diamondsEarned);
      emitProgress(finalScore, activeRoom.questions.length, finalCorrect, true);

      const winnerId = didWin
        ? userId
        : finalScore < oppFinal
        ? activeRoom.host_id === userId
          ? activeRoom.guest_id
          : activeRoom.host_id
        : null;

      void saveBattleParticipantResult({
        roomId: activeRoom.id,
        userId,
        displayName,
        score: finalScore,
        correctCount: finalCorrect,
        totalQuestions: activeRoom.questions.length,
        winnerId,
      });
    },
    [activeRoom, opponent.score, addXp, recordBattleCompletion, emitProgress, userId, displayName]
  );

  const handleWordRainFinish = useCallback(
    (res: WordRainFinishPayload) => {
      setMyScore(res.myScore);
      setMyCorrect(res.myCorrect);
      setOpponent((prev) => ({
        ...prev,
        score: res.opponentScore,
        hearts: res.opponentHearts,
        correctCount: res.opponentCorrect,
        finished: true,
      }));
      const combinedLog: AnswerLogEntry[] = [
        ...res.missedWords.map((q) => ({
          question: q,
          chosenIndex: null,
          correct: false,
          earnedPoints: 0,
        })),
        ...res.hitWords.map((h) => ({
          question: h.question,
          chosenIndex: 0,
          correct: true,
          earnedPoints: h.points,
        })),
      ];
      setAnswerLog(combinedLog);
      const survivedWin =
        res.myHearts > 0 && (res.opponentHearts <= 0 || res.myScore > res.opponentScore);
      finishMatch(res.myScore, res.myCorrect, res.opponentScore, survivedWin);
    },
    [finishMatch]
  );

  const handleSubmitTyping = useCallback(
    (rawVal: string | null) => {
      if (phase !== 'playing' || !activeRoom || !currentQuestion || selectedOpt !== null) return;
      const typed = (rawVal || '').trim().toLowerCase();
      const target = currentQuestion.word.trim().toLowerCase();
      const isRight = typed.length > 0 && typed === target;

      const nextCombo = isRight ? myCombo + 1 : 0;
      const comboMult = nextCombo >= 5 ? 1.5 : nextCombo >= 3 ? 1.2 : 1.0;
      const maxSec = Math.max(15, activeRoom.seconds_per_question);
      const speedBonus = isRight ? Math.round((timeLeft / maxSec) * 60) : 0;
      const earned = isRight ? Math.round((100 + speedBonus) * comboMult) : 0;

      const nextScore = myScore + earned;
      const nextCorrect = myCorrect + (isRight ? 1 : 0);

      setSelectedOpt(isRight ? 1 : -1);
      setMyCombo(nextCombo);
      setMyScore(nextScore);
      setMyCorrect(nextCorrect);
      setAnswerLog((prev) => [
        ...prev,
        { question: currentQuestion, chosenIndex: isRight ? 1 : null, correct: isRight, earnedPoints: earned },
      ]);

      if (isRight) playCorrect();
      else playWrong();

      const nextIndex = qIndex + 1;
      const isLast = nextIndex >= activeRoom.questions.length;
      emitProgress(nextScore, nextIndex, nextCorrect, isLast);

      nextTimerRef.current = window.setTimeout(() => {
        if (isLast) {
          finishMatch(nextScore, nextCorrect);
        } else {
          setQIndex(nextIndex);
          setSelectedOpt(null);
          setTypingInput('');
          setTypingRevealedCount(1);
          setHintUsedOnCurrent(false);
          setTimeLeft(Math.max(15, activeRoom.seconds_per_question));
          window.setTimeout(() => typingInputRef.current?.focus(), 40);
        }
      }, 950);
    },
    [phase, activeRoom, currentQuestion, selectedOpt, myCombo, timeLeft, myScore, myCorrect, qIndex, emitProgress, finishMatch]
  );

  const handleUseBattleHint = () => {
    if (!activeRoom || !currentQuestion || selectedOpt !== null || hintUsedOnCurrent) return;
    if (!consumeBattleItem('battle_hint')) return;
    setHintUsedOnCurrent(true);
    if (activeRoom.battle_mode === 'typing') {
      setTypingRevealedCount((c) => Math.min(currentQuestion.word.length - 1, c + 2));
    } else if (activeRoom.battle_mode === 'multiple_choice') {
      const wrongIndices = currentQuestion.options
        .map((_, idx) => idx)
        .filter((idx) => idx !== currentQuestion.correctIndex);
      setEliminatedOptions(wrongIndices.slice(0, 2));
    }
  };

  const handleSelectOption = useCallback(
    (optIdx: number | null) => {
      if (phase !== 'playing' || !activeRoom || !currentQuestion || selectedOpt !== null) return;
      const isRight = optIdx !== null && optIdx === currentQuestion.correctIndex;
      const speedBonus = isRight
        ? Math.round((timeLeft / Math.max(1, activeRoom.seconds_per_question)) * 50)
        : 0;
      const earned = isRight ? 100 + speedBonus : 0;

      const nextScore = myScore + earned;
      const nextCorrect = myCorrect + (isRight ? 1 : 0);

      setSelectedOpt(optIdx === null ? -1 : optIdx);
      setMyScore(nextScore);
      setMyCorrect(nextCorrect);
      setAnswerLog((prev) => [
        ...prev,
        { question: currentQuestion, chosenIndex: optIdx, correct: isRight, earnedPoints: earned },
      ]);

      if (isRight) playCorrect();
      else playWrong();

      const nextIndex = qIndex + 1;
      const isLast = nextIndex >= activeRoom.questions.length;
      emitProgress(nextScore, nextIndex, nextCorrect, isLast);

      nextTimerRef.current = window.setTimeout(() => {
        if (isLast) {
          finishMatch(nextScore, nextCorrect);
        } else {
          setQIndex(nextIndex);
          setSelectedOpt(null);
          setEliminatedOptions([]);
          setHintUsedOnCurrent(false);
          setTimeLeft(activeRoom.seconds_per_question);
        }
      }, 850);
    },
    [
      phase,
      activeRoom,
      currentQuestion,
      selectedOpt,
      timeLeft,
      myScore,
      myCorrect,
      qIndex,
      emitProgress,
      finishMatch,
    ]
  );

  // Per-question countdown timer (MCQ & Typing only; WordRain manages its own 75s timer)
  useEffect(() => {
    if (phase !== 'playing' || !activeRoom || activeRoom.battle_mode === 'word_rain' || selectedOpt !== null) return;
    if (timeLeft <= 0) {
      if (activeRoom.battle_mode === 'typing') {
        handleSubmitTyping(null);
      } else {
        handleSelectOption(null);
      }
      return;
    }
    const t = window.setTimeout(() => setTimeLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
  }, [phase, activeRoom, selectedOpt, timeLeft, handleSelectOption, handleSubmitTyping]);

  // Actions
  const handleStartQuickMatch = async () => {
    setSearchingMatch(true);
    setJoinError(null);
    const qs = generateBattleQuestions(searchIndex, quickDeck, quickCount, quickMode);
    const res = await findOrCreateQuickMatch({
      userId,
      displayName,
      battleMode: quickMode,
      deckFilter: quickDeck,
      questionCount: quickCount,
      secondsPerQuestion: quickSec,
      questions: qs,
    });

    if (res.status === 'matched' || res.status === 'bot_fallback') {
      startCountdownForRoom(res.room);
    } else {
      setActiveRoom(res.room);
      setPhase('waiting');
    }
  };

  const handleCancelSearch = async () => {
    setSearchingMatch(false);
    if (activeRoom) {
      await cancelVocabMatchmaking(userId, activeRoom.id);
    }
    setActiveRoom(null);
    setPhase('lobby');
    void loadLobby();
  };

  const handleCreateCustomDuel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (customPrivate && customPassword.trim().length < 3) {
      setCreateError('Mật khẩu phòng riêng tư cần ít nhất 3 ký tự.');
      return;
    }
    setCreatingRoom(true);
    setCreateError(null);
    const qs = generateBattleQuestions(searchIndex, customDeck, customCount, customMode);
    const res = await createCustomBattleRoom({
      hostId: userId,
      hostName: displayName,
      battleMode: customMode,
      deckFilter: customDeck,
      questionCount: customCount,
      secondsPerQuestion: customSec,
      isPrivate: customPrivate,
      password: customPrivate ? customPassword.trim() : undefined,
      questions: qs,
    });
    setCreatingRoom(false);
    if (res.error || !res.room) {
      setCreateError(res.error || 'Không thể tạo phòng đấu.');
      return;
    }
    setCreateOpen(false);
    setCustomPassword('');
    if (res.room.status === 'playing') {
      startCountdownForRoom(res.room);
    } else {
      setActiveRoom(res.room);
      setPhase('waiting');
    }
  };

  const handleJoinRoom = async (roomOrCode: VocabBattleRoom | string, password?: string) => {
    if (typeof roomOrCode !== 'string' && roomOrCode.is_private && !password) {
      setPasswordPromptTarget(roomOrCode);
      setJoinPasswordInput('');
      setJoinError(null);
      return;
    }

    setJoiningRoom(true);
    setJoinError(null);
    const idOrCode = typeof roomOrCode === 'string' ? roomOrCode : roomOrCode.id;
    const deckF = typeof roomOrCode === 'string' ? 'all' : roomOrCode.deck_filter;
    const qCnt = typeof roomOrCode === 'string' ? 10 : roomOrCode.question_count;
    const bMode: BattleMode = typeof roomOrCode === 'string' ? 'multiple_choice' : roomOrCode.battle_mode || 'multiple_choice';
    const fallbackQs = generateBattleQuestions(searchIndex, deckF, qCnt, bMode);

    const res = await joinVocabBattleRoom({
      roomIdOrCode: idOrCode,
      userId,
      displayName,
      password,
      fallbackQuestions: fallbackQs,
    });
    setJoiningRoom(false);
    if (res.error || !res.room) {
      setJoinError(res.error || 'Không thể tham gia phòng đấu.');
      return;
    }
    setPasswordPromptTarget(null);
    setJoinPasswordInput('');
    if (searchParams.get('code')) {
      setSearchParams({}, { replace: true });
    }
    startCountdownForRoom(res.room);
  };

  const handleCopyInviteCode = async () => {
    if (!activeRoom) return;
    const link = `${window.location.origin}/community/battle?code=${activeRoom.room_code}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Ignore
    }
  };

  const handleBackToLobby = () => {
    if (nextTimerRef.current) window.clearTimeout(nextTimerRef.current);
    setActiveRoom(null);
    setPhase('lobby');
    setSearchingMatch(false);
    void loadLobby();
  };

  const deckLabel = useMemo(() => {
    const map = new Map(BATTLE_DECK_OPTIONS.map((d) => [d.id, d.label]));
    return (id: BattleDeckFilter) => map.get(id) || 'Tất cả';
  }, []);

  const modeMeta = useMemo(() => {
    const map = new Map(BATTLE_MODE_OPTIONS.map((m) => [m.id, m]));
    return (id?: BattleMode) => map.get(id || 'multiple_choice') || BATTLE_MODE_OPTIONS[0];
  }, []);

  const renderModeIcon = (mode: BattleMode, cls = 'h-4 w-4') => {
    if (mode === 'typing') return <Keyboard className={cls} />;
    if (mode === 'word_rain') return <CloudRain className={cls} />;
    return <ListChecks className={cls} />;
  };

  const outcome =
    myScore > opponent.score ? 'win' : myScore < opponent.score ? 'lose' : 'draw';

  return (
    <div data-vocab-battle-page="true" className="mx-auto max-w-6xl space-y-5 pb-12">
      {/* Header + SubNav */}
      <header className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-[var(--ink)]">
              Đấu trường Từ vựng 1vs1
            </h1>
            <p className="text-sm text-[var(--ink-muted)]">
              So tài phản xạ từ vựng trực tiếp theo thời gian thực với bộ câu hỏi đồng bộ giống hệt nhau.
            </p>
          </div>
          {phase === 'lobby' && (
            <button
              type="button"
              data-open-create-battle="true"
              onClick={() => {
                setCreateError(null);
                setCreateOpen(true);
              }}
              className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white dark:text-white transition"
            >
              <Plus className="h-4 w-4" />
              Tạo phòng đấu 1vs1
            </button>
          )}
        </div>
        <CommunitySubNav />
      </header>

      {isPreviewMode && phase === 'lobby' && (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--g-surface)] px-4 py-3 flex items-start gap-2.5 text-xs text-[var(--ink-muted)]">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-blue-600 dark:text-blue-400" />
          <p className="leading-relaxed">
            Đấu trường online đang sẵn sàng ở chế độ luyện đấu 1vs1. Chạy thêm đoạn SQL mới trong{' '}
            <code className="rounded bg-[var(--g-alt)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--ink)]">
              supabase/schema.sql
            </code>{' '}
            để kích hoạt ghép trận người thật Realtime trên Supabase.
          </p>
        </div>
      )}

      {/* ==================== PHASE 1: LOBBY ==================== */}
      {phase === 'lobby' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Quick Match 1v1 */}
          <section
            data-battle-quick-match="true"
            className="lg:col-span-5 rounded-2xl border border-[var(--border)] bg-[var(--g-surface)] p-5 space-y-5"
          >
            <div className="flex items-center gap-2.5 border-b border-[var(--border)] pb-3.5">
              <Zap className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              <div>
                <h2 className="text-base font-bold text-[var(--ink)]">
                  Ghép trận ngẫu nhiên 1vs1
                </h2>
                <p className="text-xs text-[var(--ink-muted)]">
                  Tự động ghép cặp với 1 đối thủ bất kỳ theo bộ từ bạn chọn
                </p>
              </div>
            </div>

            {/* Battle Mode Selector (3 Modes) */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[var(--ink-2)]">Chế độ thi đấu (3 chế độ)</p>
              <div className="grid grid-cols-1 gap-2">
                {BATTLE_MODE_OPTIONS.map((m) => {
                  const active = quickMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      data-quick-mode={m.id}
                      onClick={() => setQuickMode(m.id)}
                      className={`rounded-xl border p-3 text-left transition flex items-start gap-2.5 ${
                        active
                          ? 'border-blue-600 bg-blue-50/80 dark:bg-blue-950/35 text-blue-700 dark:text-blue-300'
                          : 'border-[var(--border)] bg-[var(--g-main)] text-[var(--ink-2)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <span className="mt-0.5 shrink-0">{renderModeIcon(m.id, 'h-4 w-4')}</span>
                      <span className="min-w-0">
                        <span className="block text-xs font-bold">{m.label}</span>
                        <span className="block mt-0.5 text-[11px] opacity-80 leading-snug">
                          {m.desc}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[var(--ink-2)]">Bộ từ vựng / Trình độ</p>
              <div className="grid grid-cols-2 gap-2">
                {BATTLE_DECK_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setQuickDeck(opt.id)}
                    className={`rounded-xl border p-3 text-left transition ${
                      quickDeck === opt.id
                        ? 'border-blue-600 bg-blue-50/80 dark:bg-blue-950/35 text-blue-700 dark:text-blue-300'
                        : 'border-[var(--border)] bg-[var(--g-main)] text-[var(--ink-2)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <p className="text-xs font-bold">{opt.label}</p>
                    <p className="mt-0.5 text-[11px] opacity-75">{opt.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[var(--ink-2)]">Số câu đấu</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {([10, 15, 20] as const).map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setQuickCount(cnt)}
                      className={`rounded-lg border py-1.5 text-xs font-semibold tabular-nums transition ${
                        quickCount === cnt
                          ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                          : 'border-[var(--border)] bg-[var(--g-main)] text-[var(--ink-2)]'
                      }`}
                    >
                      {cnt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[var(--ink-2)]">Mỗi câu</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {([10, 15] as const).map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => setQuickSec(sec)}
                      className={`rounded-lg border py-1.5 text-xs font-semibold tabular-nums transition ${
                        quickSec === sec
                          ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                          : 'border-[var(--border)] bg-[var(--g-main)] text-[var(--ink-2)]'
                      }`}
                    >
                      {sec}s
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {searchingMatch ? (
              <div className="rounded-xl border border-blue-200 dark:border-blue-800/60 bg-blue-50/60 dark:bg-blue-950/25 p-4 text-center space-y-3">
                <div className="inline-flex items-center gap-2 text-xs font-bold text-blue-700 dark:text-blue-300">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Đang tìm đối thủ 1vs1... ({searchWaitSec}s)</span>
                </div>
                <button
                  type="button"
                  onClick={handleCancelSearch}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--g-surface)] px-3 py-2 text-xs font-semibold text-[var(--ink)] hover:border-rose-500 hover:text-rose-600 transition"
                >
                  Hủy tìm trận
                </button>
              </div>
            ) : (
              <button
                type="button"
                data-battle-find-match-btn="true"
                onClick={handleStartQuickMatch}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-3 text-sm font-semibold text-white dark:text-white transition"
              >
                <Swords className="h-4 w-4" />
                <span>Tìm đối thủ ngay</span>
              </button>
            )}
          </section>

          {/* Right: Custom 1v1 Duel Rooms + Join by Code */}
          <section
            data-battle-custom-rooms="true"
            className="lg:col-span-7 rounded-2xl border border-[var(--border)] bg-[var(--g-surface)] p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3.5">
              <div className="flex items-center gap-2.5">
                <Shield className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                <div>
                  <h2 className="text-base font-bold text-[var(--ink)]">
                    Phòng thi đấu 1vs1 đang chờ
                  </h2>
                  <p className="text-xs text-[var(--ink-muted)]">
                    Thách đấu công khai hoặc nhập mã phòng riêng tư từ bạn bè
                  </p>
                </div>
              </div>
            </div>

            {/* Join by Room Code */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (joinCodeInput.trim()) void handleJoinRoom(joinCodeInput.trim());
              }}
              className="flex items-center gap-2"
            >
              <div className="relative flex-1 min-w-0">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--ink-muted)]" />
                <input
                  type="text"
                  maxLength={12}
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                  placeholder="Nhập mã phòng 6 ký tự (vd: TOEIC1)..."
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--g-main)] pl-9 pr-3 py-2 text-xs font-mono text-[var(--ink)] focus:border-blue-600 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={joiningRoom || !joinCodeInput.trim()}
                className="rounded-xl border border-[var(--border)] bg-[var(--g-main)] hover:border-blue-500 disabled:opacity-40 px-4 py-2 text-xs font-semibold text-[var(--ink)] transition shrink-0"
              >
                Vào mã phòng
              </button>
            </form>

            {joinError && <p className="text-xs text-rose-600 dark:text-rose-400">{joinError}</p>}

            {/* Open Waiting Rooms List */}
            {loadingLobby ? (
              <div className="py-10 flex justify-center">
                <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
              </div>
            ) : openRooms.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border)] p-8 text-center space-y-2">
                <Swords className="mx-auto h-7 w-7 text-[var(--ink-muted)] opacity-60" />
                <p className="text-sm font-semibold text-[var(--ink)]">
                  Chưa có phòng đấu 1vs1 nào đang chờ
                </p>
                <p className="text-xs text-[var(--ink-muted)]">
                  Bấm <b>Tạo phòng đấu 1vs1</b> ở góc trên để mở phòng Công khai hoặc Riêng tư mới.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {openRooms.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-xl border border-[var(--border)] bg-[var(--g-main)] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400">
                          #{r.room_code}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-md border border-blue-200 dark:border-blue-800/70 bg-blue-50 dark:bg-blue-950/35 px-2 py-0.5 text-[11px] font-semibold text-blue-700 dark:text-blue-300">
                          {renderModeIcon(r.battle_mode, 'h-3 w-3')}
                          {modeMeta(r.battle_mode).shortLabel}
                        </span>
                        <span className="rounded-md border border-[var(--border)] bg-[var(--g-surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink-2)]">
                          {deckLabel(r.deck_filter)}
                        </span>
                        <span className="rounded-md border border-[var(--border)] bg-[var(--g-surface)] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[var(--ink-2)]">
                          {r.battle_mode === 'word_rain'
                            ? '75s · 5 tim'
                            : `${r.question_count} câu · ${r.seconds_per_question}s`}
                        </span>
                        {r.is_private ? (
                          <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/35 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                            <Lock className="h-3 w-3" />
                            Riêng tư
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-950/35 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                            <Globe className="h-3 w-3" />
                            Công khai
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[var(--ink-muted)] truncate flex items-center gap-1.5 flex-wrap">
                        <span>
                          Chủ phòng: <b className="text-[var(--ink)]">{r.host_name}</b>
                        </span>
                        {r.host_id === 'preview-thao-vy' && <RankBadge rank={1} compact />}
                        {r.host_id === 'preview-minh-anh' && <RankBadge rank={2} compact />}
                        {r.host_id === 'preview-hoang-nam' && <RankBadge rank={3} compact />}
                        <span>· 1/2 người chơi</span>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleJoinRoom(r)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white dark:text-white transition shrink-0"
                    >
                      {r.is_private ? <Lock className="h-3.5 w-3.5" /> : <Swords className="h-3.5 w-3.5" />}
                      <span>Thách đấu</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ==================== PHASE 2: WAITING ROOM ==================== */}
      {phase === 'waiting' && activeRoom && (
        <div className="mx-auto max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--g-surface)] p-6 text-center space-y-5">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-[var(--ink)]">Đang chờ đối thủ vào phòng 1vs1</h2>
            <p className="text-xs text-[var(--ink-muted)]">
              {deckLabel(activeRoom.deck_filter)} · {activeRoom.question_count} câu ·{' '}
              {activeRoom.seconds_per_question}s/câu ·{' '}
              {activeRoom.is_private ? 'Riêng tư' : 'Công khai'}
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--g-main)] p-4 space-y-2">
            <p className="text-[11px] font-medium text-[var(--ink-muted)]">Mã phòng mời bạn bè</p>
            <p className="text-2xl font-bold font-mono tracking-widest text-blue-600 dark:text-blue-400">
              {activeRoom.room_code}
            </p>
            <button
              type="button"
              onClick={handleCopyInviteCode}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--g-surface)] hover:border-blue-500 px-3 py-1.5 text-xs font-semibold text-[var(--ink)] transition"
            >
              {copiedCode ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedCode ? 'Đã sao chép link mời' : 'Sao chép link mời đấu'}</span>
            </button>
          </div>

          <div className="flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() =>
                startCountdownForRoom({
                  ...activeRoom,
                  guest_id: 'bot-opponent',
                  guest_name: 'Đối thủ Luyện tập',
                  status: 'playing',
                  is_bot_match: true,
                })
              }
              className="rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition"
            >
              Đấu ngay với Bot luyện tập
            </button>
            <button
              type="button"
              onClick={handleCancelSearch}
              className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-semibold text-[var(--ink-2)] hover:text-rose-600 transition"
            >
              Hủy phòng
            </button>
          </div>
        </div>
      )}

      {/* ==================== PHASE 3: COUNTDOWN 3-2-1 ==================== */}
      {phase === 'countdown' && activeRoom && (
        <div className="mx-auto max-w-2xl rounded-2xl border border-[var(--border)] bg-[var(--g-surface)] p-6 sm:p-8 text-center space-y-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
            Trận đấu 1vs1 chuẩn bị bắt đầu · {modeMeta(activeRoom.battle_mode).label}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-11 gap-3 items-center">
            <div className="sm:col-span-5 space-y-1.5">
              <Avatar3DStage
                config={myAvatarConfig}
                heightClass="h-40"
                compact
                interactive={false}
                label={displayName === 'Bạn' ? 'Bạn' : `${displayName} (Bạn)`}
              />
            </div>
            <div className="sm:col-span-1 flex flex-col items-center justify-center">
              <p className="text-5xl font-black tabular-nums text-[var(--ink)]">
                {countdownVal > 0 ? countdownVal : 'GO'}
              </p>
              <span className="text-[11px] font-bold text-[var(--ink-muted)]">VS</span>
            </div>
            <div className="sm:col-span-5 space-y-1.5">
              <Avatar3DStage
                config={opponentAvatarConfig}
                heightClass="h-40"
                compact
                interactive={false}
                label={opponent.displayName}
              />
            </div>
          </div>
        </div>
      )}

      {/* ==================== PHASE 4A: PLAYING WORD RAIN 1v1 ==================== */}
      {phase === 'playing' && activeRoom && activeRoom.battle_mode === 'word_rain' && (
        <WordRainBattleView
          room={activeRoom}
          displayName={displayName}
          opponentName={opponent.displayName}
          onBroadcastState={(payload) =>
            emitProgress(payload.score, payload.correctCount, payload.correctCount, payload.finished, payload.hearts)
          }
          remoteOpponentState={
            !activeRoom.is_bot_match
              ? {
                  score: opponent.score,
                  hearts: opponent.hearts ?? 5,
                  correctCount: opponent.correctCount,
                  finished: opponent.finished,
                }
              : null
          }
          onFinish={handleWordRainFinish}
          onExit={handleBackToLobby}
        />
      )}

      {/* ==================== PHASE 4B: PLAYING MCQ / TYPING 1v1 ==================== */}
      {phase === 'playing' && activeRoom && activeRoom.battle_mode !== 'word_rain' && currentQuestion && (
        <div className="mx-auto max-w-3xl space-y-4">
          {/* Live Scoreboard */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--g-surface)] p-4 grid grid-cols-1 sm:grid-cols-11 gap-3 items-center">
            <div className="sm:col-span-5 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="truncate text-[var(--ink)]">
                  {displayName === 'Bạn' ? 'Bạn' : `${displayName} (Bạn)`}
                </span>
                <span className="tabular-nums text-blue-600 dark:text-blue-400">{myScore} điểm</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--g-alt)]">
                <div
                  className="h-full rounded-full bg-blue-600 transition-all duration-300"
                  style={{
                    width: `${Math.round(((qIndex + (selectedOpt !== null ? 1 : 0)) / Math.max(1, activeRoom.questions.length)) * 100)}%`,
                  }}
                />
              </div>
            </div>

            <div className="sm:col-span-1 flex justify-center">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--g-main)] font-mono text-sm font-bold tabular-nums text-[var(--ink)]">
                {timeLeft}s
              </span>
            </div>

            <div className="sm:col-span-5 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="truncate text-[var(--ink-2)] flex items-center gap-1.5">
                  <span>{opponent.displayName}</span>
                  {activeRoom.battle_mode === 'typing' && opponent.isTyping && !opponent.finished && (
                    <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                      Đang gõ...
                    </span>
                  )}
                </span>
                <span className="tabular-nums text-emerald-600 dark:text-emerald-400">
                  {opponent.score} điểm
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--g-alt)]">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                  style={{
                    width: `${Math.round((opponent.currentIndex / Math.max(1, activeRoom.questions.length)) * 100)}%`,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Question Card */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--g-surface)] p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
              <span className="font-semibold tabular-nums">
                Câu {qIndex + 1}/{activeRoom.questions.length} ·{' '}
                {activeRoom.battle_mode === 'typing'
                  ? 'Gõ chính xác từ tiếng Anh tương ứng'
                  : currentQuestion.direction === 'en_to_vi'
                  ? 'Chọn nghĩa tiếng Việt đúng'
                  : 'Chọn từ tiếng Anh tương ứng'}
              </span>

              <div className="flex items-center gap-2">
                {activeRoom.battle_mode === 'typing' && myCombo >= 2 && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/35 px-2 py-0.5 text-[11px] font-bold text-amber-700 dark:text-amber-300 tabular-nums">
                    <Flame className="h-3 w-3" />
                    Combo {myCombo}
                    {myCombo >= 5 ? ' (x1.5)' : myCombo >= 3 ? ' (x1.2)' : ''}
                  </span>
                )}

                <button
                  type="button"
                  data-battle-hint-btn="true"
                  disabled={
                    selectedOpt !== null ||
                    hintUsedOnCurrent ||
                    (inventory.battle_hint || 0) <= 0
                  }
                  onClick={handleUseBattleHint}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--g-main)] hover:border-blue-500 disabled:opacity-45 px-2.5 py-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 transition tabular-nums"
                  title={
                    activeRoom.battle_mode === 'typing'
                      ? 'Mở thêm 2 ký tự gợi ý'
                      : 'Loại 2 đáp án sai'
                  }
                >
                  <Sparkles className="h-3 w-3" />
                  <span>Gợi ý ({inventory.battle_hint || 0})</span>
                </button>

                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Clock className="h-3.5 w-3.5" />
                  {timeLeft}s
                </span>
              </div>
            </div>

            {activeRoom.battle_mode === 'typing' ? (
              /* -------- TYPING MODE 1v1 -------- */
              <div className="space-y-5" data-battle-typing-panel="true">
                <div className="text-center space-y-2 py-1">
                  <div className="flex items-center justify-center gap-2 flex-wrap">
                    <span className="rounded-md border border-[var(--border)] bg-[var(--g-main)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink-muted)]">
                      {currentQuestion.pos}
                    </span>
                    {(prefs.englishAccent === 'en-GB'
                      ? currentQuestion.ipaUK || currentQuestion.ipa
                      : currentQuestion.ipa) && (
                      <span className="font-mono text-xs text-[var(--ink-muted)]">
                        {prefs.englishAccent === 'en-GB'
                          ? currentQuestion.ipaUK || currentQuestion.ipa
                          : currentQuestion.ipa}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        playWordAudio(currentQuestion.word, { accent: prefs.englishAccent })
                      }
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--g-main)] hover:border-blue-500 px-2 py-0.5 text-[11px] font-semibold text-blue-600 dark:text-blue-400 transition"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      Nghe ({prefs.englishAccent === 'en-GB' ? 'UK' : 'US'})
                    </button>
                  </div>

                  <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ink)]">
                    {currentQuestion.meaningVi}
                  </h3>

                  {/* Letter Slot Hint Boxes */}
                  <div className="flex flex-wrap items-center justify-center gap-1.5 pt-2">
                    {currentQuestion.word.split('').map((ch, idx) => {
                      const typedChar = typingInput[idx];
                      const revealed = idx < typingRevealedCount || selectedOpt !== null;
                      return (
                        <span
                          key={idx}
                          className={`inline-flex h-9 w-8 sm:h-10 sm:w-9 items-center justify-center rounded-lg border font-mono text-base font-bold uppercase transition ${
                            selectedOpt === 1
                              ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                              : selectedOpt === -1
                              ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                              : typedChar
                              ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/35 text-[var(--ink)]'
                              : revealed
                              ? 'border-[var(--border-strong)] bg-[var(--g-alt)] text-blue-600 dark:text-blue-400'
                              : 'border-[var(--border)] bg-[var(--g-main)] text-transparent'
                          }`}
                        >
                          {selectedOpt !== null
                            ? ch
                            : typedChar || (revealed ? ch : '_')}
                        </span>
                      );
                    })}
                  </div>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSubmitTyping(typingInput);
                  }}
                  className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
                >
                  <input
                    ref={typingInputRef}
                    type="text"
                    autoFocus
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck={false}
                    disabled={selectedOpt !== null}
                    data-battle-typing-input="true"
                    value={typingInput}
                    onChange={(e) => {
                      const v = e.target.value;
                      setTypingInput(v);
                      emitTypingIndicator(v.trim().length > 0);
                    }}
                    placeholder={`Gõ từ gồm ${currentQuestion.word.length} chữ cái...`}
                    className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--g-main)] px-4 py-3 text-base font-semibold text-[var(--ink)] focus:border-blue-600 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={selectedOpt !== null || !typingInput.trim()}
                    className="rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-45 px-5 py-3 text-sm font-semibold text-white dark:text-white transition"
                  >
                    Gửi đáp án
                  </button>
                </form>

                {selectedOpt !== null && (
                  <p
                    className={`text-center text-xs font-semibold ${
                      selectedOpt === 1
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {selectedOpt === 1
                      ? `Chính xác! "${currentQuestion.word}"`
                      : `Đáp án đúng: "${currentQuestion.word}"`}
                  </p>
                )}
              </div>
            ) : (
              /* -------- MULTIPLE CHOICE MODE 1v1 -------- */
              <>
                <div className="text-center space-y-2 py-2">
                  <div className="flex items-center justify-center gap-2">
                    <span className="rounded-md border border-[var(--border)] bg-[var(--g-main)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink-muted)]">
                      {currentQuestion.pos}
                    </span>
                    {currentQuestion.direction === 'en_to_vi' && (
                      <button
                        type="button"
                        onClick={() =>
                          playWordAudio(currentQuestion.word, { accent: prefs.englishAccent })
                        }
                        className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--g-main)] hover:border-blue-500 px-2 py-0.5 text-[11px] font-semibold text-blue-600 dark:text-blue-400 transition"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        Nghe
                      </button>
                    )}
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ink)]">
                    {currentQuestion.prompt}
                  </h3>
                  {currentQuestion.direction === 'en_to_vi' && currentQuestion.ipa && (
                    <p className="font-mono text-xs text-[var(--ink-muted)]">{currentQuestion.ipa}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {currentQuestion.options.map((opt, idx) => {
                    const isEliminated = eliminatedOptions.includes(idx) && selectedOpt === null;
                    const isSelected = selectedOpt === idx;
                    const isRight = idx === currentQuestion.correctIndex;
                    let cls =
                      'border-[var(--border)] bg-[var(--g-main)] text-[var(--ink)] hover:border-blue-500';
                    if (isEliminated) {
                      cls = 'border-[var(--border)] bg-[var(--g-alt)] text-[var(--ink-muted)] opacity-35 line-through cursor-not-allowed';
                    } else if (selectedOpt !== null) {
                      if (isRight) {
                        cls =
                          'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-800 dark:text-emerald-200';
                      } else if (isSelected) {
                        cls =
                          'border-rose-500 bg-rose-50 dark:bg-rose-950/35 text-rose-800 dark:text-rose-200';
                      } else {
                        cls = 'border-[var(--border)] bg-[var(--g-main)] text-[var(--ink-muted)] opacity-60';
                      }
                    }
                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={selectedOpt !== null || isEliminated}
                        onClick={() => handleSelectOption(idx)}
                        className={`rounded-xl border px-4 py-3 text-left text-sm font-semibold transition flex items-center gap-2.5 ${cls}`}
                      >
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-current/20 text-xs font-bold">
                          {['A', 'B', 'C', 'D'][idx]}
                        </span>
                        <span className="leading-snug">{opt}</span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ==================== PHASE 5: MATCH SUMMARY ==================== */}
      {phase === 'summary' && activeRoom && (
        <div className="mx-auto max-w-3xl space-y-5">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--g-surface)] p-6 text-center space-y-5">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400">
              <Trophy className="h-7 w-7" />
            </div>
            <div className="space-y-1">
              <h2 className="text-2xl font-bold text-[var(--ink)]">
                {outcome === 'win'
                  ? 'Chiến thắng!'
                  : outcome === 'lose'
                  ? 'Chưa vượt qua đối thủ'
                  : 'Hòa điểm kịch tính'}
              </h2>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-xs text-[var(--ink-muted)]">
                <span className="rounded-md border border-[var(--border)] bg-[var(--g-alt)] px-2.5 py-1 font-bold text-blue-600 dark:text-blue-400 tabular-nums">
                  +{xpAwarded} XP
                </span>
                {diamondsAwarded > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-sky-200 dark:border-sky-800/70 bg-sky-50 dark:bg-sky-950/35 px-2.5 py-1 font-bold text-sky-700 dark:text-sky-300 tabular-nums">
                    <DiamondIcon className="h-3.5 w-3.5" />+{diamondsAwarded} Kim cương
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
              <div className="rounded-xl border border-blue-200 dark:border-blue-800/60 bg-blue-50/50 dark:bg-blue-950/20 p-4 space-y-3">
                <Avatar3DStage
                  config={myAvatarConfig}
                  heightClass="h-40"
                  compact
                  autoCelebrateOnMount={outcome === 'win' || outcome === 'draw'}
                  label={outcome === 'win' ? 'Chiến thắng!' : undefined}
                />
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-blue-700 dark:text-blue-300">
                    {displayName === 'Bạn' ? 'Bạn' : `${displayName} (Bạn)`}
                  </p>
                  <p className="text-2xl font-bold tabular-nums text-[var(--ink)]">{myScore} điểm</p>
                  <p className="text-xs tabular-nums text-[var(--ink-muted)]">
                    Đúng {myCorrect}/{activeRoom.questions.length} câu (
                    {Math.round((myCorrect / Math.max(1, activeRoom.questions.length)) * 100)}%)
                  </p>
                </div>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--g-main)] p-4 space-y-3">
                <Avatar3DStage
                  config={opponentAvatarConfig}
                  heightClass="h-40"
                  compact
                  autoCelebrateOnMount={outcome === 'lose'}
                  label={outcome === 'lose' ? 'Chiến thắng!' : undefined}
                />
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-[var(--ink-2)]">{opponent.displayName}</p>
                  <p className="text-2xl font-bold tabular-nums text-[var(--ink)]">
                    {opponent.score} điểm
                  </p>
                  <p className="text-xs tabular-nums text-[var(--ink-muted)]">
                    Đúng {opponent.correctCount}/{activeRoom.questions.length} câu
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() =>
                  startCountdownForRoom({
                    ...activeRoom,
                    questions: generateBattleQuestions(
                      searchIndex,
                      activeRoom.deck_filter,
                      activeRoom.question_count,
                      activeRoom.battle_mode
                    ),
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white transition"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Tái đấu
              </button>
              <button
                type="button"
                onClick={handleBackToLobby}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--g-main)] hover:border-blue-500 px-4 py-2.5 text-xs font-semibold text-[var(--ink)] transition"
              >
                <Swords className="h-3.5 w-3.5" />
                Tìm trận mới
              </button>
            </div>
          </div>

          {/* Review Battle Words + Save Wrong Words */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--g-surface)] p-5 space-y-3">
            <h3 className="text-sm font-bold text-[var(--ink)]">
              Danh sách từ vựng trong trận ({answerLog.length} từ)
            </h3>
            <div className="divide-y divide-[var(--border)]">
              {answerLog.map((entry, idx) => {
                const saved = isVocabTextSaved(entry.question.word);
                return (
                  <div
                    key={idx}
                    className="py-3 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      {entry.correct ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-[var(--ink)]">
                            {entry.question.word}
                          </span>
                          <span className="text-xs text-[var(--ink-muted)]">
                            ({entry.question.pos})
                          </span>
                          {entry.question.ipa && (
                            <span className="font-mono text-xs text-[var(--ink-muted)]">
                              {entry.question.ipa}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              playWordAudio(entry.question.word, { accent: prefs.englishAccent })
                            }
                            className="text-[var(--ink-muted)] hover:text-blue-600"
                            aria-label={`Nghe ${entry.question.word}`}
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <p className="text-xs text-[var(--ink-2)]">{entry.question.meaningVi}</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={saved}
                      onClick={() =>
                        saveRelatedVocab({
                          id: entry.question.wordId,
                          deckId: entry.question.deckId,
                          word: entry.question.word,
                          ipaUS: entry.question.ipa,
                          meaning: entry.question.meaningVi,
                        })
                      }
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition shrink-0 ${
                        saved
                          ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
                          : 'border-[var(--border)] bg-[var(--g-main)] hover:border-blue-500 text-[var(--ink)]'
                      }`}
                    >
                      {saved ? (
                        <BookmarkCheck className="h-3.5 w-3.5" />
                      ) : (
                        <BookmarkPlus className="h-3.5 w-3.5" />
                      )}
                      <span>{saved ? 'Đã lưu' : 'Lưu vào Từ vựng của tôi'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ==================== CREATE CUSTOM DUEL MODAL ==================== */}
      {createOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[75] flex items-center justify-center bg-zinc-950/60 backdrop-blur-[2px] p-4 overscroll-none"
            onClick={() => setCreateOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Tạo phòng thi đấu 1vs1"
              data-create-battle-modal="true"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md max-h-[90dvh] flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--g-surface)] shadow-2xl overflow-hidden"
            >
              <div className="shrink-0 flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
                <h3 className="text-sm font-bold text-[var(--ink)]">Tạo phòng thi đấu 1vs1</h3>
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="text-[var(--ink-muted)] hover:text-[var(--ink)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleCreateCustomDuel} className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--ink-2)]">Chế độ thi đấu</label>
                  <div className="grid grid-cols-1 gap-1.5">
                    {BATTLE_MODE_OPTIONS.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        data-custom-mode={m.id}
                        onClick={() => setCustomMode(m.id)}
                        className={`rounded-xl border px-3 py-2 text-left text-xs transition flex items-start gap-2 ${
                          customMode === m.id
                            ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/35 text-blue-700 dark:text-blue-300'
                            : 'border-[var(--border)] bg-[var(--g-main)] text-[var(--ink-2)]'
                        }`}
                      >
                        <span className="mt-0.5 shrink-0">{renderModeIcon(m.id, 'h-3.5 w-3.5')}</span>
                        <span className="min-w-0">
                          <span className="block font-bold">{m.label}</span>
                          <span className="block text-[11px] opacity-80">{m.desc}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--ink-2)]">Bộ từ vựng</label>
                  <div className="grid grid-cols-2 gap-2">
                    {BATTLE_DECK_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setCustomDeck(opt.id)}
                        className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                          customDeck === opt.id
                            ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/35 text-blue-700 dark:text-blue-300'
                            : 'border-[var(--border)] bg-[var(--g-main)] text-[var(--ink-2)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[var(--ink-2)]">Số câu hỏi</label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {([10, 15, 20] as const).map((cnt) => (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => setCustomCount(cnt)}
                          className={`rounded-lg border py-1.5 text-xs font-semibold tabular-nums ${
                            customCount === cnt
                              ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/35 text-blue-700 dark:text-blue-300'
                              : 'border-[var(--border)] bg-[var(--g-main)] text-[var(--ink-2)]'
                          }`}
                        >
                          {cnt}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[var(--ink-2)]">Thời gian / câu</label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {([10, 15] as const).map((sec) => (
                        <button
                          key={sec}
                          type="button"
                          onClick={() => setCustomSec(sec)}
                          className={`rounded-lg border py-1.5 text-xs font-semibold tabular-nums ${
                            customSec === sec
                              ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/35 text-blue-700 dark:text-blue-300'
                              : 'border-[var(--border)] bg-[var(--g-main)] text-[var(--ink-2)]'
                          }`}
                        >
                          {sec}s
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-2 border-t border-[var(--border)] pt-3">
                  <label className="text-xs font-semibold text-[var(--ink-2)]">
                    Quyền riêng tư (1vs1)
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setCustomPrivate(false)}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold ${
                        !customPrivate
                          ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/35 text-blue-700 dark:text-blue-300'
                          : 'border-[var(--border)] bg-[var(--g-main)] text-[var(--ink-2)]'
                      }`}
                    >
                      <Globe className="h-3.5 w-3.5" />
                      Công khai
                    </button>
                    <button
                      type="button"
                      onClick={() => setCustomPrivate(true)}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold ${
                        customPrivate
                          ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/35 text-blue-700 dark:text-blue-300'
                          : 'border-[var(--border)] bg-[var(--g-main)] text-[var(--ink-2)]'
                      }`}
                    >
                      <Lock className="h-3.5 w-3.5" />
                      Riêng tư
                    </button>
                  </div>

                  {customPrivate && (
                    <input
                      type="password"
                      value={customPassword}
                      onChange={(e) => setCustomPassword(e.target.value)}
                      placeholder="Đặt mật khẩu phòng đấu (tối thiểu 3 ký tự)..."
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--g-main)] px-3 py-2 text-sm text-[var(--ink)] focus:border-blue-600 focus:outline-none"
                    />
                  )}
                </div>

                {!user && (
                  <p className="text-[11px] text-[var(--ink-muted)]">
                    Bạn chưa đăng nhập — có thể đấu thử ngay hoặc{' '}
                    <button
                      type="button"
                      onClick={() => openAuthModal('signin')}
                      className="font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      đăng nhập
                    </button>{' '}
                    để lưu bảng điểm online.
                  </p>
                )}

                {createError && <p className="text-xs text-rose-600 dark:text-rose-400">{createError}</p>}

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setCreateOpen(false)}
                    className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-xs font-semibold text-[var(--ink-2)]"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={creatingRoom}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-4 py-2 text-xs font-semibold text-white dark:text-white"
                  >
                    {creatingRoom && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Tạo phòng đấu
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* ==================== PRIVATE BATTLE ROOM PASSWORD MODAL ==================== */}
      {passwordPromptTarget &&
        createPortal(
          <div
            className="fixed inset-0 z-[75] flex items-center justify-center bg-zinc-950/60 backdrop-blur-[2px] p-4 overscroll-none"
            onClick={() => setPasswordPromptTarget(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Nhập mật khẩu phòng đấu 1vs1"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl border border-[var(--border)] bg-[var(--g-surface)] shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
                <div className="flex items-center gap-2">
                  <Lock className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  <h3 className="text-sm font-bold text-[var(--ink)]">Phòng đấu riêng tư</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPasswordPromptTarget(null)}
                  className="text-[var(--ink-muted)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleJoinRoom(passwordPromptTarget, joinPasswordInput);
                }}
                className="p-5 space-y-4"
              >
                <p className="text-xs text-[var(--ink-muted)]">
                  Nhập mật khẩu để thách đấu phòng <b className="font-mono text-[var(--ink)]">#{passwordPromptTarget.room_code}</b> của {passwordPromptTarget.host_name}.
                </p>
                <input
                  type="password"
                  autoFocus
                  value={joinPasswordInput}
                  onChange={(e) => setJoinPasswordInput(e.target.value)}
                  placeholder="Nhập mật khẩu..."
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--g-main)] px-3 py-2 text-sm text-[var(--ink)] focus:border-blue-600 focus:outline-none"
                />
                {joinError && <p className="text-xs text-rose-600 dark:text-rose-400">{joinError}</p>}
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setPasswordPromptTarget(null)}
                    className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-xs font-semibold text-[var(--ink-2)]"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={joiningRoom || !joinPasswordInput.trim()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-4 py-2 text-xs font-semibold text-white"
                  >
                    {joiningRoom && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Vào đấu
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
