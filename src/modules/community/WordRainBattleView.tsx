import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Clock,
  CloudRain,
  Flame,
  Heart,
  Shield,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { playCorrect, playWrong } from '../../lib/soundEffects';
import { VocabBattleQuestion, VocabBattleRoom } from '../../services/vocabBattleService';
import { useGamification } from '../../context/GamificationContext';

interface FallingWordCard {
  uid: string;
  question: VocabBattleQuestion;
  lanePct: number;
  y: number; // px from top
  speed: number; // px per second
}

export interface WordRainFinishPayload {
  myScore: number;
  myCorrect: number;
  myHearts: number;
  opponentScore: number;
  opponentHearts: number;
  opponentCorrect: number;
  missedWords: VocabBattleQuestion[];
  hitWords: { question: VocabBattleQuestion; points: number }[];
}

interface WordRainBattleViewProps {
  room: VocabBattleRoom;
  displayName: string;
  opponentName: string;
  onBroadcastState: (payload: {
    score: number;
    hearts: number;
    correctCount: number;
    finished: boolean;
  }) => void;
  remoteOpponentState?: {
    score: number;
    hearts: number;
    correctCount: number;
    finished: boolean;
  } | null;
  onFinish: (result: WordRainFinishPayload) => void;
  onExit: () => void;
}

const MATCH_DURATION_SEC = 75;
const MAX_HEARTS = 5;
const ARENA_HEIGHT_PX = 380;

export const WordRainBattleView: React.FC<WordRainBattleViewProps> = ({
  room,
  displayName,
  opponentName,
  onBroadcastState,
  remoteOpponentState,
  onFinish,
  onExit,
}) => {
  const { inventory, consumeBattleItem } = useGamification();

  const [timeLeft, setTimeLeft] = useState(MATCH_DURATION_SEC);
  const [myScore, setMyScore] = useState(0);
  const [myHearts, setMyHearts] = useState(MAX_HEARTS);
  const [myCombo, setMyCombo] = useState(0);
  const [myCorrect, setMyCorrect] = useState(0);

  const [oppScore, setOppScore] = useState(0);
  const [oppHearts, setOppHearts] = useState(MAX_HEARTS);
  const [oppCorrect, setOppCorrect] = useState(0);

  const [inputVal, setInputVal] = useState('');
  const [activeCards, setActiveCards] = useState<FallingWordCard[]>([]);
  const [shieldArmed, setShieldArmed] = useState<boolean>(() => (inventory.rain_shield || 0) > 0);
  const [eventBanner, setEventBanner] = useState<{
    type: 'hit' | 'miss' | 'shield';
    text: string;
  } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const finishedRef = useRef(false);
  const cardsRef = useRef<FallingWordCard[]>([]);
  const spawnIdxRef = useRef(0);
  const startTimeRef = useRef<number>(performance.now());
  const lastFrameRef = useRef<number>(performance.now());

  const myScoreRef = useRef(0);
  const myHeartsRef = useRef(MAX_HEARTS);
  const myCorrectRef = useRef(0);
  const myComboRef = useRef(0);
  const oppScoreRef = useRef(0);
  const oppHeartsRef = useRef(MAX_HEARTS);
  const oppCorrectRef = useRef(0);
  const shieldArmedRef = useRef(shieldArmed);
  const hitWordsRef = useRef<{ question: VocabBattleQuestion; points: number }[]>([]);
  const missedWordsRef = useRef<VocabBattleQuestion[]>([]);

  useEffect(() => {
    shieldArmedRef.current = shieldArmed;
  }, [shieldArmed]);

  // Sync external real opponent updates (Supabase Broadcast)
  useEffect(() => {
    if (!remoteOpponentState || room.is_bot_match) return;
    oppScoreRef.current = remoteOpponentState.score;
    oppHeartsRef.current = remoteOpponentState.hearts;
    oppCorrectRef.current = remoteOpponentState.correctCount;
    setOppScore(remoteOpponentState.score);
    setOppHearts(remoteOpponentState.hearts);
    setOppCorrect(remoteOpponentState.correctCount);

    if (remoteOpponentState.hearts <= 0 && !finishedRef.current) {
      finishedRef.current = true;
      onFinish({
        myScore: myScoreRef.current,
        myCorrect: myCorrectRef.current,
        myHearts: myHeartsRef.current,
        opponentScore: remoteOpponentState.score,
        opponentHearts: 0,
        opponentCorrect: remoteOpponentState.correctCount,
        missedWords: missedWordsRef.current,
        hitWords: hitWordsRef.current,
      });
    }
  }, [remoteOpponentState, room.is_bot_match, onFinish]);

  const flashBanner = useCallback((type: 'hit' | 'miss' | 'shield', text: string) => {
    setEventBanner({ type, text });
    window.setTimeout(() => {
      setEventBanner((cur) => (cur?.text === text ? null : cur));
    }, 1350);
  }, []);

  const triggerFinish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onBroadcastState({
      score: myScoreRef.current,
      hearts: myHeartsRef.current,
      correctCount: myCorrectRef.current,
      finished: true,
    });
    onFinish({
      myScore: myScoreRef.current,
      myCorrect: myCorrectRef.current,
      myHearts: myHeartsRef.current,
      opponentScore: oppScoreRef.current,
      opponentHearts: oppHeartsRef.current,
      opponentCorrect: oppCorrectRef.current,
      missedWords: missedWordsRef.current,
      hitWords: hitWordsRef.current,
    });
  }, [onBroadcastState, onFinish]);

  // Focus typing input immediately
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Bot simulation for Word Rain when playing practice / preview mode
  useEffect(() => {
    if (!room.is_bot_match) return;
    const id = window.setInterval(() => {
      if (finishedRef.current) return;
      const roll = Math.random();
      if (roll < 0.78) {
        const pts = 95 + Math.floor(Math.random() * 65);
        oppScoreRef.current += pts;
        oppCorrectRef.current += 1;
        setOppScore(oppScoreRef.current);
        setOppCorrect(oppCorrectRef.current);
      } else if (roll > 0.9) {
        oppHeartsRef.current = Math.max(0, oppHeartsRef.current - 1);
        setOppHearts(oppHeartsRef.current);
        if (oppHeartsRef.current <= 0) {
          triggerFinish();
        }
      }
    }, 2800);
    return () => window.clearInterval(id);
  }, [room.is_bot_match, triggerFinish]);

  // Countdown timer (75s -> 0s)
  useEffect(() => {
    const id = window.setInterval(() => {
      if (finishedRef.current) return;
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.setTimeout(() => triggerFinish(), 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [triggerFinish]);

  // 60fps requestAnimationFrame loop for falling cards + subtle canvas rain streaks
  useEffect(() => {
    startTimeRef.current = performance.now();
    lastFrameRef.current = performance.now();
    spawnIdxRef.current = 0;
    cardsRef.current = [];

    const drops = Array.from({ length: 28 }, (_, i) => ({
      x: (i * 37) % 100,
      y: (i * 53) % ARENA_HEIGHT_PX,
      len: 10 + (i % 4) * 5,
      spd: 55 + (i % 5) * 18,
    }));

    let rafId = 0;
    const step = (now: number) => {
      if (finishedRef.current) return;
      const dtSec = Math.min(0.05, Math.max(0.001, (now - lastFrameRef.current) / 1000));
      lastFrameRef.current = now;
      const elapsedMs = now - startTimeRef.current;

      // 1. Spawn scheduled words from shared room deck
      const deck = room.questions;
      while (spawnIdxRef.current < deck.length) {
        const q = deck[spawnIdxRef.current];
        const scheduledMs = q.rainSpawnMs ?? spawnIdxRef.current * 2200 + 350;
        if (elapsedMs < scheduledMs) break;

        // Progressive speed scaling over 75s (44px/s -> 88px/s)
        const progressFactor = Math.min(1, elapsedMs / (MATCH_DURATION_SEC * 1000));
        const speed = 44 + progressFactor * 44 + (spawnIdxRef.current % 3) * 4;
        cardsRef.current.push({
          uid: `${q.id}-${spawnIdxRef.current}`,
          question: q,
          lanePct: q.rainLanePct ?? 20 + ((spawnIdxRef.current * 23) % 62),
          y: -12,
          speed,
        });
        spawnIdxRef.current += 1;
      }

      // Recycle deck gently if player lasts beyond 32 words before 75s
      if (spawnIdxRef.current >= deck.length && cardsRef.current.length < 2 && deck.length > 0) {
        const q = deck[Math.floor(Math.random() * deck.length)];
        cardsRef.current.push({
          uid: `${q.id}-extra-${Math.floor(elapsedMs)}`,
          question: q,
          lanePct: 16 + Math.floor(Math.random() * 68),
          y: -12,
          speed: 78,
        });
      }

      // 2. Advance cards & detect bottom impact
      const surviving: FallingWordCard[] = [];
      let heartsLostNow = 0;
      for (const card of cardsRef.current) {
        const nextY = card.y + card.speed * dtSec;
        if (nextY >= ARENA_HEIGHT_PX - 54) {
          // Bottom hit! Check Rain Shield first
          if (shieldArmedRef.current && consumeBattleItem('rain_shield')) {
            flashBanner('shield', `Khiên Mưa Từ đã chặn "${card.question.word}"!`);
            if ((inventory.rain_shield || 0) <= 1) {
              setShieldArmed(false);
              shieldArmedRef.current = false;
            }
          } else {
            heartsLostNow += 1;
            missedWordsRef.current.push(card.question);
            flashBanner('miss', `Bỏ lỡ "${card.question.word}" (${card.question.meaningVi})`);
          }
        } else {
          surviving.push({ ...card, y: nextY });
        }
      }

      cardsRef.current = surviving;
      setActiveCards(surviving);

      if (heartsLostNow > 0) {
        playWrong();
        myComboRef.current = 0;
        setMyCombo(0);
        myHeartsRef.current = Math.max(0, myHeartsRef.current - heartsLostNow);
        setMyHearts(myHeartsRef.current);
        onBroadcastState({
          score: myScoreRef.current,
          hearts: myHeartsRef.current,
          correctCount: myCorrectRef.current,
          finished: myHeartsRef.current <= 0,
        });
        if (myHeartsRef.current <= 0) {
          triggerFinish();
          return;
        }
      }

      // 3. Draw subtle 60fps canvas rain streaks backdrop
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          ctx.clearRect(0, 0, w, h);
          ctx.strokeStyle = 'rgba(96, 165, 250, 0.14)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          for (const d of drops) {
            d.y = (d.y + d.spd * dtSec) % h;
            const px = (d.x / 100) * w;
            ctx.moveTo(px, d.y);
            ctx.lineTo(px, d.y + d.len);
          }
          ctx.stroke();
        }
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [room.questions, consumeBattleItem, inventory.rain_shield, flashBanner, onBroadcastState, triggerFinish]);

  const shootWordIfMatches = useCallback(
    (rawValue: string, isSubmit = false) => {
      const clean = rawValue.trim().toLowerCase();
      if (!clean) return;

      // Match lowest (most urgent) falling card first
      let matchIdx = -1;
      let lowestY = -Infinity;
      cardsRef.current.forEach((c, idx) => {
        if (c.question.word.trim().toLowerCase() === clean && c.y > lowestY) {
          lowestY = c.y;
          matchIdx = idx;
        }
      });

      if (matchIdx >= 0) {
        const hitCard = cardsRef.current[matchIdx];
        cardsRef.current = cardsRef.current.filter((_, idx) => idx !== matchIdx);
        setActiveCards([...cardsRef.current]);
        setInputVal('');

        playCorrect();
        const nextCombo = myComboRef.current + 1;
        myComboRef.current = nextCombo;
        setMyCombo(nextCombo);

        const multiplier = nextCombo >= 8 ? 2.0 : nextCombo >= 5 ? 1.5 : nextCombo >= 3 ? 1.2 : 1.0;
        const heightBonus = Math.max(0, Math.round((1 - Math.max(0, hitCard.y) / ARENA_HEIGHT_PX) * 40));
        const points = Math.round((100 + heightBonus) * multiplier);

        myScoreRef.current += points;
        myCorrectRef.current += 1;
        hitWordsRef.current.push({ question: hitCard.question, points });

        setMyScore(myScoreRef.current);
        setMyCorrect(myCorrectRef.current);
        flashBanner(
          'hit',
          `+${points} điểm · "${hitCard.question.word}"${multiplier > 1 ? ` (Combo x${multiplier})` : ''}`
        );

        onBroadcastState({
          score: myScoreRef.current,
          hearts: myHeartsRef.current,
          correctCount: myCorrectRef.current,
          finished: false,
        });
      } else if (isSubmit) {
        playWrong();
        setInputVal('');
      }
    },
    [flashBanner, onBroadcastState]
  );

  const renderHearts = (count: number) => (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: MAX_HEARTS }).map((_, idx) => (
        <Heart
          key={idx}
          className={`h-3.5 w-3.5 transition ${
            idx < count
              ? 'fill-rose-500 text-rose-500'
              : 'text-zinc-600/40 dark:text-zinc-700'
          }`}
        />
      ))}
    </div>
  );

  const normalizedInput = inputVal.trim().toLowerCase();

  return (
    <div className="mx-auto max-w-4xl space-y-4 pb-12" data-word-rain-view="true">
      {/* Live 1v1 Scoreboard & Hearts HUD */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--g-surface)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Me */}
          <div className="flex-1 min-w-[140px] space-y-1">
            <div className="flex items-center justify-between gap-2 text-xs font-bold">
              <span className="truncate text-[var(--ink)]">
                {displayName === 'Bạn' ? 'Bạn' : `${displayName} (Bạn)`}
              </span>
              <span className="text-blue-600 dark:text-blue-400 tabular-nums">{myScore} điểm</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              {renderHearts(myHearts)}
              <span className="text-[11px] font-semibold text-[var(--ink-muted)] tabular-nums">
                {myCorrect} từ hạ
              </span>
            </div>
          </div>

          {/* Center Timer */}
          <div className="flex flex-col items-center px-3 shrink-0">
            <span
              className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-sm font-bold tabular-nums ${
                timeLeft <= 12
                  ? 'border-rose-500/60 bg-rose-500/10 text-rose-600 dark:text-rose-400'
                  : 'border-[var(--border)] bg-[var(--g-alt)] text-[var(--ink)]'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              {timeLeft}s
            </span>
            <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-blue-600 dark:text-blue-400">
              <CloudRain className="h-3 w-3" />
              Cơn mưa từ vựng
            </span>
          </div>

          {/* Opponent */}
          <div className="flex-1 min-w-[140px] space-y-1">
            <div className="flex items-center justify-between gap-2 text-xs font-bold">
              <span className="text-emerald-600 dark:text-emerald-400 tabular-nums">{oppScore} điểm</span>
              <span className="truncate text-[var(--ink)]">{opponentName}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-[var(--ink-muted)] tabular-nums">
                {oppCorrect} từ hạ
              </span>
              {renderHearts(oppHearts)}
            </div>
          </div>
        </div>

        {/* Status strip: Combo + Rain Shield toggle + Exit */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[var(--border)]">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--g-alt)] px-2.5 py-1 text-[11px] font-bold text-[var(--ink)] tabular-nums">
              <Flame className="h-3.5 w-3.5 text-amber-500" />
              Combo: {myCombo}
              {myCombo >= 3 && (
                <span className="text-blue-600 dark:text-blue-400 ml-0.5">
                  x{myCombo >= 8 ? '2.0' : myCombo >= 5 ? '1.5' : '1.2'}
                </span>
              )}
            </span>

            <button
              type="button"
              data-rain-shield-toggle="true"
              disabled={(inventory.rain_shield || 0) <= 0}
              onClick={() => setShieldArmed((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition tabular-nums ${
                shieldArmed && (inventory.rain_shield || 0) > 0
                  ? 'border-emerald-500/70 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'border-[var(--border)] bg-[var(--g-alt)] text-[var(--ink-muted)] disabled:opacity-45'
              }`}
            >
              {shieldArmed && (inventory.rain_shield || 0) > 0 ? (
                <ShieldCheck className="h-3.5 w-3.5" />
              ) : (
                <Shield className="h-3.5 w-3.5" />
              )}
              <span>Khiên Mưa Từ ({inventory.rain_shield || 0})</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onExit}
            className="text-xs font-medium text-[var(--ink-muted)] hover:text-rose-500 transition"
          >
            Thoát trận
          </button>
        </div>
      </div>

      {/* 60fps Falling Arena */}
      <div
        data-word-rain-arena="true"
        data-preserve-dark="true"
        className="relative w-full overflow-hidden rounded-2xl border border-zinc-800 bg-[#0B0E14] select-none"
        style={{ height: `${ARENA_HEIGHT_PX}px` }}
      >
        <canvas
          ref={canvasRef}
          data-word-rain-canvas="true"
          width={860}
          height={ARENA_HEIGHT_PX}
          className="pointer-events-none absolute inset-0 h-full w-full"
        />

        {/* Event Banner */}
        {eventBanner && (
          <div className="pointer-events-none absolute left-1/2 top-3 z-20 -translate-x-1/2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-semibold shadow-md ${
                eventBanner.type === 'hit'
                  ? 'border-emerald-500/50 bg-emerald-950/90 text-emerald-200'
                  : eventBanner.type === 'shield'
                  ? 'border-sky-500/50 bg-sky-950/90 text-sky-200'
                  : 'border-rose-500/50 bg-rose-950/90 text-rose-200'
              }`}
            >
              {eventBanner.text}
            </span>
          </div>
        )}

        {/* Falling Word Cards */}
        {activeCards.map((card) => {
          const wordLower = card.question.word.toLowerCase();
          const isPrefixMatch =
            normalizedInput.length > 0 && wordLower.startsWith(normalizedInput);
          const dangerPct = card.y / (ARENA_HEIGHT_PX - 54);

          return (
            <div
              key={card.uid}
              data-rain-card="true"
              className={`absolute top-0 z-10 max-w-[190px] sm:max-w-[220px] rounded-xl border px-3 py-2 text-center shadow-lg will-change-transform ${
                isPrefixMatch
                  ? 'border-blue-400 bg-blue-950/90 ring-2 ring-blue-500/50'
                  : dangerPct > 0.72
                  ? 'border-rose-500/80 bg-rose-950/85'
                  : 'border-zinc-700/90 bg-zinc-900/95'
              }`}
              style={{
                left: `${card.lanePct}%`,
                transform: `translate3d(-50%, ${card.y}px, 0)`,
              }}
            >
              <p className="text-xs sm:text-sm font-bold text-zinc-100 leading-snug line-clamp-2">
                {card.question.meaningVi}
              </p>
              <div className="mt-1 flex items-center justify-center gap-1.5 text-[10px] font-mono text-zinc-400">
                <span className="uppercase">{card.question.pos}</span>
                <span>·</span>
                <span>
                  {card.question.word[0].toUpperCase()}
                  {'•'.repeat(Math.max(1, card.question.word.length - 1))} ({card.question.word.length})
                </span>
              </div>
            </div>
          );
        })}

        {/* Danger Zone Floor */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-11 bg-gradient-to-t from-rose-950/75 via-rose-950/25 to-transparent border-t border-rose-500/35 flex items-end justify-center pb-1.5">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-rose-300/85">
            {shieldArmed && (inventory.rain_shield || 0) > 0
              ? 'Khiên bảo vệ đang kích hoạt — Chặn 1 lượt chạm đáy'
              : 'Gõ từ tiếng Anh trước khi thẻ chạm vạch đỏ'}
          </span>
        </div>
      </div>

      {/* Fixed Typing Blaster Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          shootWordIfMatches(inputVal, true);
        }}
        className="flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--g-surface)] p-3"
      >
        <Zap className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0 ml-1" />
        <input
          ref={inputRef}
          type="text"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          data-word-rain-input="true"
          value={inputVal}
          onChange={(e) => {
            const val = e.target.value;
            setInputVal(val);
            shootWordIfMatches(val, false);
          }}
          placeholder="Gõ nhanh từ tiếng Anh để bắn hạ thẻ đang rơi (tự khớp ngay khi đúng)..."
          className="flex-1 min-w-0 bg-transparent text-sm sm:text-base font-semibold text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none"
        />
        <button
          type="submit"
          className="shrink-0 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-semibold text-white dark:text-white transition"
        >
          Bắn từ
        </button>
      </form>
    </div>
  );
};
