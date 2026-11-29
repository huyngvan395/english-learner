import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import {
  Languages,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatVideoDuration } from '../../utils/videoLoader';

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement | string,
        options: {
          videoId: string;
          width?: string | number;
          height?: string | number;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: (e: { target: YTPlayerInstance }) => void;
            onStateChange?: (e: { data: number; target: YTPlayerInstance }) => void;
          };
        }
      ) => YTPlayerInstance;
      PlayerState: {
        UNSTARTED: number;
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
        BUFFERING: number;
        CUED: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  setPlaybackRate: (rate: number) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  setVolume: (volume: number) => void;
  mute: () => void;
  unMute: () => void;
  loadVideoById: (videoId: string, startSeconds?: number) => void;
  destroy: () => void;
}

let ytApiPromise: Promise<void> | null = null;

function loadYouTubeIframeApi(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.YT && typeof window.YT.Player === 'function') return Promise.resolve();
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<void>((resolve) => {
    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prevCallback?.();
      resolve();
    };
    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      document.head.appendChild(tag);
    }
  });
  return ytApiPromise;
}

export interface YouTubePlayerHandle {
  playSegment: (
    start: number,
    end: number | null,
    prevEnd?: number | null,
    nextStart?: number | null
  ) => void;
  seekTo: (seconds: number, autoPlay?: boolean) => void;
  togglePlay: () => void;
  pause: () => void;
  play: () => void;
}

interface YouTubePlayerBoxProps {
  videoId?: string;
  youtubeId: string;
  durationSec: number;
  segmentStart: number;
  segmentEnd: number | null;
  prevSegmentEnd?: number | null;
  nextSegmentStart?: number | null;
  autoStopAtSegmentEnd: boolean;
  highPrecisionStop?: boolean;
  loopSegment: boolean;
  onToggleLoop: () => void;
  loopPauseMs?: number;
  onPrevSentence: () => void;
  onNextSentence: () => void;
  onReplaySentence: () => void;
  canPrev: boolean;
  canNext: boolean;
  onTimeUpdate?: (timeSec: number) => void;
  onSegmentEnd?: () => void;
  onPlayingChange?: (playing: boolean) => void;
  sentenceLabel?: string;
  showSubVi?: boolean;
  onToggleSubVi?: () => void;
}

const PLAYBACK_RATES = [0.75, 0.8, 1, 1.2];
const SYNC_OFFSET_OPTIONS = [-0.5, 0, 0.5] as const;

function readSavedSyncOffset(storageKey: string): number {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (raw === null) return 0;
    const parsed = Number(raw);
    if (SYNC_OFFSET_OPTIONS.includes(parsed as (typeof SYNC_OFFSET_OPTIONS)[number])) {
      return parsed;
    }
  } catch {
    // Ignore storage access errors
  }
  return 0;
}

/**
 * Compute playback start with smart -0.25s lead-in to absorb YouTube seekTo() audio wake-up
 * latency without intruding into the previous sentence's end.
 */
function computePlayStart(
  rawStart: number,
  rawPrevEnd: number | null | undefined,
  syncOffset: number,
  useLeadIn: boolean
): number {
  const adjStart = Math.max(0, rawStart + syncOffset);
  if (!useLeadIn) return adjStart;
  const leadCandidate = Math.max(0, adjStart - 0.25);
  if (rawPrevEnd !== null && rawPrevEnd !== undefined) {
    const adjPrevEnd = Math.max(0, rawPrevEnd + syncOffset);
    return Math.max(0, Math.max(leadCandidate, adjPrevEnd));
  }
  return leadCandidate;
}

/**
 * Compute hard-stop timestamp strictly clamped at least 80ms before next sentence's start
 * so pauseVideo() latency never bleeds into the following sentence.
 */
function computeHardEnd(
  playStart: number,
  rawEnd: number | null,
  rawNextStart: number | null | undefined,
  syncOffset: number
): number | null {
  if (rawEnd === null) return null;
  const adjEnd = Math.max(0, rawEnd + syncOffset);
  let hardEnd: number;
  if (rawNextStart !== null && rawNextStart !== undefined) {
    const adjNextStart = Math.max(0, rawNextStart + syncOffset);
    hardEnd = Math.min(adjEnd, adjNextStart - 0.08);
  } else {
    hardEnd = adjEnd + 0.15;
  }
  return Math.max(playStart + 0.25, hardEnd);
}

export const YouTubePlayerBox = React.forwardRef<YouTubePlayerHandle, YouTubePlayerBoxProps>(
  (
    {
      videoId,
      youtubeId,
      durationSec,
      segmentStart,
      segmentEnd,
      prevSegmentEnd = null,
      nextSegmentStart = null,
      autoStopAtSegmentEnd,
      highPrecisionStop = false,
      loopSegment,
      onToggleLoop,
      loopPauseMs = 0,
      onPrevSentence,
      onNextSentence,
      onReplaySentence,
      canPrev,
      canNext,
      onTimeUpdate,
      onSegmentEnd,
      onPlayingChange,
      sentenceLabel,
      showSubVi,
      onToggleSubVi,
    },
    ref
  ) => {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const playerRef = useRef<YTPlayerInstance | null>(null);
    const loopTimerRef = useRef<number | null>(null);
    const seekGuardRef = useRef<{ target: number; armedAt: number; settled: boolean } | null>(null);
    const activeWindowRef = useRef<{ playStart: number; hardEnd: number | null } | null>(null);
    const lastUiEmitRef = useRef<number>(0);

    const syncStorageKey = `tmh_video_sync_offset_${videoId || youtubeId}`;
    const [syncOffset, setSyncOffset] = useState<number>(() => readSavedSyncOffset(syncStorageKey));
    const [playerReady, setPlayerReady] = useState(false);
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [totalDuration, setTotalDuration] = useState(durationSec);
    const [rate, setRate] = useState(1);
    const [volume, setVolume] = useState(100);
    const [muted, setMuted] = useState(false);

    // Reload saved per-video sync offset when switching videos
    useEffect(() => {
      setSyncOffset(readSavedSyncOffset(syncStorageKey));
    }, [syncStorageKey]);

    const handleChangeSyncOffset = (nextVal: number) => {
      setSyncOffset(nextVal);
      try {
        window.localStorage.setItem(syncStorageKey, String(nextVal));
      } catch {
        // Ignore storage quota / private mode
      }
    };

    // Sync playing status to parent (used by slim mobile mini-bar in Dictation mode)
    useEffect(() => {
      onPlayingChange?.(isPlaying);
    }, [isPlaying, onPlayingChange]);

    // Keep latest props & computed boundaries accessible inside high-frequency polling loop
    const computedPlayStart = computePlayStart(
      segmentStart,
      prevSegmentEnd,
      syncOffset,
      autoStopAtSegmentEnd
    );
    const computedHardEnd = computeHardEnd(
      computedPlayStart,
      segmentEnd,
      nextSegmentStart,
      syncOffset
    );

    const configRef = useRef({
      segmentStart,
      segmentEnd,
      prevSegmentEnd,
      nextSegmentStart,
      playStart: computedPlayStart,
      hardEnd: computedHardEnd,
      syncOffset,
      autoStopAtSegmentEnd,
      loopSegment,
      loopPauseMs,
      onTimeUpdate,
      onSegmentEnd,
    });
    configRef.current = {
      segmentStart,
      segmentEnd,
      prevSegmentEnd,
      nextSegmentStart,
      playStart: computedPlayStart,
      hardEnd: computedHardEnd,
      syncOffset,
      autoStopAtSegmentEnd,
      loopSegment,
      loopPauseMs,
      onTimeUpdate,
      onSegmentEnd,
    };

    // Keep activeWindowRef synchronized whenever parent updates current segment or syncOffset
    useEffect(() => {
      activeWindowRef.current = {
        playStart: computedPlayStart,
        hardEnd: computedHardEnd,
      };
    }, [computedPlayStart, computedHardEnd]);

    const clearLoopTimer = () => {
      if (loopTimerRef.current !== null) {
        window.clearTimeout(loopTimerRef.current);
        loopTimerRef.current = null;
      }
    };

    const armSeekGuard = (targetSec: number) => {
      seekGuardRef.current = {
        target: Math.max(0, targetSec),
        armedAt: Date.now(),
        settled: false,
      };
    };

    // Initialize YouTube IFrame Player once per youtubeId
    useEffect(() => {
      let cancelled = false;
      setPlayerReady(false);
      setIsPlaying(false);
      setCurrentTime(0);
      setTotalDuration(durationSec);
      clearLoopTimer();
      seekGuardRef.current = null;

      loadYouTubeIframeApi().then(() => {
        if (cancelled || !mountRef.current || !window.YT) return;

        // Clean mount container
        mountRef.current.innerHTML = '';
        const targetEl = document.createElement('div');
        mountRef.current.appendChild(targetEl);

        const player = new window.YT.Player(targetEl, {
          videoId: youtubeId,
          width: '100%',
          height: '100%',
          playerVars: {
            controls: 0,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            modestbranding: 1,
            rel: 0,
            cc_load_policy: 0,
            playsinline: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: (e) => {
              if (cancelled) return;
              playerRef.current = e.target;
              setPlayerReady(true);
              const d = e.target.getDuration?.();
              if (d && d > 0) setTotalDuration(d);
            },
            onStateChange: (e) => {
              if (cancelled || !window.YT) return;
              const playing = e.data === window.YT.PlayerState.PLAYING;
              setIsPlaying(playing);
              if (e.data === window.YT.PlayerState.ENDED) {
                setIsPlaying(false);
              }
            },
          },
        });
        playerRef.current = player;
      });

      return () => {
        cancelled = true;
        clearLoopTimer();
        seekGuardRef.current = null;
        try {
          playerRef.current?.destroy();
        } catch {
          // Ignore destroy errors during rapid unmount
        }
        playerRef.current = null;
      };
    }, [youtubeId]);

    // Apply playback rate changes smoothly
    useEffect(() => {
      if (playerReady && playerRef.current) {
        try {
          playerRef.current.setPlaybackRate(rate);
        } catch {
          // Ignore unsupported rate
        }
      }
    }, [rate, playerReady]);

    // Apply volume / mute smoothly
    useEffect(() => {
      if (!playerReady || !playerRef.current) return;
      try {
        if (muted || volume === 0) {
          playerRef.current.mute?.();
        } else {
          playerRef.current.unMute?.();
          playerRef.current.setVolume?.(volume);
        }
      } catch {
        // Ignore
      }
    }, [volume, muted, playerReady]);

    // High-precision playback polling (35ms in Dictation/Shadowing/Quiz for tight hard-stop,
    // 90ms in continuous Subtitles mode) with Seek Guard + UI state throttle (~100ms).
    useEffect(() => {
      if (!playerReady) return;
      const pollIntervalMs = highPrecisionStop ? 35 : 90;
      const timer = window.setInterval(() => {
        const p = playerRef.current;
        if (!p || typeof p.getCurrentTime !== 'function') return;
        const t = p.getCurrentTime() || 0;
        const cfg = configRef.current;
        const now = Date.now();

        if (now - lastUiEmitRef.current >= 90) {
          lastUiEmitRef.current = now;
          setCurrentTime(t);
          cfg.onTimeUpdate?.(Math.max(0, t - cfg.syncOffset));
        }

        const state = p.getPlayerState?.();
        const currentlyPlaying = Boolean(window.YT && state === window.YT.PlayerState.PLAYING);
        if (!currentlyPlaying) return;

        // Seek Guard: after seekTo(playStart), wait until YouTube reports PLAYING near playStart
        // before arming hardEnd stop detection (prevents stale pre-seek timestamps triggering instant pause).
        const guard = seekGuardRef.current;
        if (guard && !guard.settled) {
          const elapsed = now - guard.armedAt;
          if (Math.abs(t - guard.target) <= 1.2 || elapsed >= 1200) {
            guard.settled = true;
          } else {
            return;
          }
        }

        const win = activeWindowRef.current;
        const hardEnd = win ? win.hardEnd : cfg.hardEnd;
        const playStart = win ? win.playStart : cfg.playStart;

        if (hardEnd !== null && t >= hardEnd) {
          if (cfg.loopSegment) {
            p.pauseVideo();
            setCurrentTime(t);
            clearLoopTimer();
            const delay = Math.max(120, cfg.loopPauseMs || 0);
            loopTimerRef.current = window.setTimeout(() => {
              loopTimerRef.current = null;
              const latest = configRef.current;
              const restartPos = activeWindowRef.current?.playStart ?? latest.playStart;
              if (playerRef.current) {
                armSeekGuard(restartPos);
                playerRef.current.seekTo(restartPos, true);
                playerRef.current.playVideo();
              }
            }, delay);
          } else if (cfg.autoStopAtSegmentEnd) {
            // Hard-stop cleanly at end of sentence — NEVER auto-advance on playback end
            p.pauseVideo();
            setCurrentTime(t);
            cfg.onSegmentEnd?.();
          }
        } else if (hardEnd !== null && t < Math.max(0, playStart - 1.5)) {
          // User manually scrubbed far behind; keep UI updated without falsely pausing
          return;
        }
      }, pollIntervalMs);

      return () => window.clearInterval(timer);
    }, [playerReady, highPrecisionStop]);

    useImperativeHandle(
      ref,
      () => ({
        playSegment: (
          start: number,
          end: number | null,
          prevEnd?: number | null,
          nextStart?: number | null
        ) => {
          clearLoopTimer();
          const p = playerRef.current;
          if (!p) return;
          try {
            const cfg = configRef.current;
            const useLeadIn = end !== null || cfg.autoStopAtSegmentEnd;
            const resolvedPrevEnd = prevEnd !== undefined ? prevEnd : cfg.prevSegmentEnd;
            const resolvedNextStart = nextStart !== undefined ? nextStart : cfg.nextSegmentStart;
            const targetStart = computePlayStart(start, resolvedPrevEnd, cfg.syncOffset, useLeadIn);
            const targetHardEnd = computeHardEnd(targetStart, end, resolvedNextStart, cfg.syncOffset);

            activeWindowRef.current = {
              playStart: targetStart,
              hardEnd: targetHardEnd,
            };
            armSeekGuard(targetStart);
            p.seekTo(targetStart, true);
            p.setPlaybackRate(rate);
            p.playVideo();
            setCurrentTime(targetStart);
          } catch {
            // Ignore if player not yet ready
          }
        },
        seekTo: (seconds: number, autoPlay = true) => {
          clearLoopTimer();
          const p = playerRef.current;
          if (!p) return;
          try {
            const target = Math.max(0, seconds + configRef.current.syncOffset);
            armSeekGuard(target);
            p.seekTo(target, true);
            setCurrentTime(target);
            if (autoPlay) {
              p.setPlaybackRate(rate);
              p.playVideo();
            }
          } catch {
            // Ignore
          }
        },
        togglePlay: () => {
          clearLoopTimer();
          const p = playerRef.current;
          if (!p) return;
          try {
            if (isPlaying) {
              p.pauseVideo();
            } else {
              const cfg = configRef.current;
              const curT = p.getCurrentTime?.() || 0;
              const targetStart = cfg.playStart;
              const targetHardEnd = cfg.hardEnd;
              if (
                cfg.autoStopAtSegmentEnd &&
                targetHardEnd !== null &&
                (curT >= targetHardEnd - 0.12 || curT < Math.max(0, targetStart - 0.5))
              ) {
                activeWindowRef.current = { playStart: targetStart, hardEnd: targetHardEnd };
                armSeekGuard(targetStart);
                p.seekTo(targetStart, true);
                setCurrentTime(targetStart);
              }
              p.setPlaybackRate(rate);
              p.playVideo();
            }
          } catch {
            // Ignore
          }
        },
        pause: () => {
          clearLoopTimer();
          try {
            playerRef.current?.pauseVideo();
          } catch {
            // Ignore
          }
        },
        play: () => {
          clearLoopTimer();
          try {
            playerRef.current?.setPlaybackRate(rate);
            playerRef.current?.playVideo();
          } catch {
            // Ignore
          }
        },
      }),
      [isPlaying, rate]
    );

    // Desktop keyboard shortcuts: Ctrl = replay current sentence (works even inside typing input!),
    // Space = play/pause when not typing, ArrowLeft / ArrowRight = prev/next sentence when not typing.
    useEffect(() => {
      const onKeyDown = (e: KeyboardEvent) => {
        const target = e.target as HTMLElement | null;
        const isTypingField =
          target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.isContentEditable);

        if (e.key === 'Control' && !e.altKey && !e.metaKey && !e.shiftKey) {
          // Single Ctrl tap replays current sentence cleanly without disrupting dictation typing
          e.preventDefault();
          onReplaySentence();
          return;
        }

        if (isTypingField) return;

        if (e.code === 'Space') {
          e.preventDefault();
          if (isPlaying) {
            playerRef.current?.pauseVideo();
          } else {
            onReplaySentence();
          }
        } else if (e.key === 'ArrowLeft' && canPrev) {
          e.preventDefault();
          onPrevSentence();
        } else if (e.key === 'ArrowRight' && canNext) {
          e.preventDefault();
          onNextSentence();
        }
      };

      window.addEventListener('keydown', onKeyDown);
      return () => window.removeEventListener('keydown', onKeyDown);
    }, [isPlaying, canPrev, canNext, onPrevSentence, onNextSentence, onReplaySentence]);

    const handleTogglePlayClick = () => {
      clearLoopTimer();
      const p = playerRef.current;
      if (!p) return;
      if (isPlaying) {
        p.pauseVideo();
      } else {
        const cfg = configRef.current;
        const curT = p.getCurrentTime?.() ?? currentTime;
        const targetStart = cfg.playStart;
        const targetHardEnd = cfg.hardEnd;
        if (
          cfg.autoStopAtSegmentEnd &&
          targetHardEnd !== null &&
          (curT >= targetHardEnd - 0.12 || curT < Math.max(0, targetStart - 0.5))
        ) {
          activeWindowRef.current = { playStart: targetStart, hardEnd: targetHardEnd };
          armSeekGuard(targetStart);
          p.seekTo(targetStart, true);
          setCurrentTime(targetStart);
        }
        p.setPlaybackRate(rate);
        p.playVideo();
      }
    };

    const handleScrub = (val: number) => {
      clearLoopTimer();
      seekGuardRef.current = null;
      setCurrentTime(val);
      try {
        playerRef.current?.seekTo(val, true);
      } catch {
        // Ignore
      }
    };

    const safeMax = Math.max(1, totalDuration || durationSec || 1);

    return (
      <div className="rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#111827] shadow-card overflow-hidden">
        {/* 16:9 Responsive YouTube IFrame Embed (Pointer-locked + Transparent Play/Pause Overlay) */}
        <div
          data-preserve-dark="true"
          className="relative w-full aspect-video bg-black overflow-hidden select-none"
        >
          <div
            ref={mountRef}
            className="absolute inset-0 w-full h-full pointer-events-none [&>iframe]:w-full [&>iframe]:h-full [&>iframe]:pointer-events-none"
          />

          {/* Transparent interaction shield: blocks accidental clicks on CC, settings, title, "More videos", or YouTube logo */}
          {playerReady ? (
            <button
              type="button"
              onClick={handleTogglePlayClick}
              aria-label={isPlaying ? 'Tạm dừng video' : 'Phát video'}
              className={`absolute inset-0 z-10 w-full h-full cursor-pointer flex items-center justify-center transition-colors duration-150 focus:outline-none ${
                isPlaying ? 'bg-transparent' : 'bg-black/15 hover:bg-black/20'
              }`}
            >
              {!isPlaying && (
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-black/45 text-white ring-1 ring-white/30 shadow-md hover:bg-black/60 hover:scale-105 active:scale-95 transition">
                  <Play className="h-5 w-5 ml-0.5 fill-white text-white" />
                </span>
              )}
            </button>
          ) : (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/50 text-xs font-semibold text-white">
              Đang kết nối trình phát YouTube...
            </div>
          )}
        </div>

        {/* Custom Controls Deck (Compact & Thumb-Friendly on Mobile 360px-430px) */}
        <div className="p-2.5 sm:p-4 space-y-2 sm:space-y-3 bg-slate-50/90 dark:bg-[#0F172A]/95 border-t border-slate-200 dark:border-slate-800">
          {/* Scrubber + Timestamps */}
          <div className="space-y-1">
            <input
              type="range"
              min={0}
              max={safeMax}
              step={0.1}
              value={Math.min(safeMax, currentTime)}
              onChange={(e) => handleScrub(Number(e.target.value))}
              aria-label="Thanh tiến trình video"
              className="w-full h-1.5 accent-indigo-600 dark:accent-indigo-400 cursor-pointer rounded-lg bg-slate-300 dark:bg-slate-700"
            />
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-600 dark:text-slate-400">
              <span>{formatVideoDuration(currentTime)}</span>
              {sentenceLabel && (
                <span className="font-sans font-bold text-indigo-600 dark:text-indigo-300 truncate px-2">
                  {sentenceLabel}
                </span>
              )}
              <span>{formatVideoDuration(safeMax)}</span>
            </div>
          </div>

          {/* Primary Transport Buttons + Speed / Volume / EN-VI Toggle */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2">
            {/* Row 1 on Mobile: 5 Core Thumb-Friendly Transport Buttons */}
            <div className="grid grid-cols-5 sm:flex items-center gap-1.5">
              <button
                type="button"
                disabled={!canPrev}
                onClick={onPrevSentence}
                title="Câu trước (←)"
                aria-label="Câu trước"
                className="flex min-h-[40px] sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-35 transition active:scale-95"
              >
                <SkipBack className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={onReplaySentence}
                title="Nghe lại câu hiện tại (Ctrl)"
                aria-label="Nghe lại câu hiện tại"
                className="flex min-h-[40px] sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-indigo-600 dark:text-cyan-300 hover:bg-indigo-50 dark:hover:bg-slate-700 transition active:scale-95"
              >
                <RotateCcw className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={handleTogglePlayClick}
                title="Phát / Dừng (Space)"
                aria-label={isPlaying ? 'Tạm dừng' : 'Phát'}
                className="flex min-h-[42px] sm:h-11 sm:w-11 items-center justify-center rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-glow hover:brightness-110 transition active:scale-95"
              >
                {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 ml-0.5" />}
              </button>

              <button
                type="button"
                onClick={onToggleLoop}
                title="Lặp 1 câu"
                aria-label="Bật hoặc tắt lặp câu hiện tại"
                aria-pressed={loopSegment}
                className={`flex min-h-[40px] sm:h-10 sm:w-10 items-center justify-center rounded-xl border transition active:scale-95 ${
                  loopSegment
                    ? 'border-amber-400 bg-amber-100 text-amber-800 dark:border-amber-400/60 dark:bg-amber-500/20 dark:text-amber-300'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                <Repeat className="h-4 w-4" />
              </button>

              <button
                type="button"
                disabled={!canNext}
                onClick={onNextSentence}
                title="Câu sau (→)"
                aria-label="Câu sau"
                className="flex min-h-[40px] sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-35 transition active:scale-95"
              >
                <SkipForward className="h-4 w-4" />
              </button>
            </div>

            {/* Row 2 on Mobile: Volume + EN/VI Toggle + Speed Switcher */}
            <div className="flex items-center justify-between sm:justify-end gap-1.5 sm:gap-2">
              <div className="flex items-center gap-1.5">
                <div className="flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 px-2.5 py-1">
                  <button
                    type="button"
                    onClick={() => setMuted((m) => !m)}
                    title={muted ? 'Bật âm thanh video' : 'Tắt tiếng video'}
                    aria-label={muted ? 'Bật âm thanh video' : 'Tắt tiếng video'}
                    className="text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-cyan-300 transition"
                  >
                    {muted || volume === 0 ? (
                      <VolumeX className="h-4 w-4 text-rose-500" />
                    ) : (
                      <Volume2 className="h-4 w-4" />
                    )}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={muted ? 0 : volume}
                    onChange={(e) => {
                      const next = Number(e.target.value);
                      setVolume(next);
                      if (next > 0 && muted) setMuted(false);
                    }}
                    aria-label="Âm lượng video"
                    className="hidden sm:block w-14 h-1 accent-indigo-600 dark:accent-indigo-400 cursor-pointer"
                  />
                </div>

                {onToggleSubVi && (
                  <button
                    type="button"
                    onClick={onToggleSubVi}
                    title={showSubVi ? 'Ẩn dịch tiếng Việt' : 'Hiện dịch tiếng Việt'}
                    aria-pressed={Boolean(showSubVi)}
                    className={`min-h-[36px] inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-extrabold transition active:scale-95 ${
                      showSubVi
                        ? 'border-cyan-400 bg-cyan-50 text-cyan-800 dark:border-cyan-400/50 dark:bg-cyan-500/20 dark:text-cyan-200'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <Languages className="h-3.5 w-3.5" />
                    <span>VI</span>
                  </button>
                )}
              </div>

              <div className="flex items-center rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 p-0.5">
                {PLAYBACK_RATES.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRate(r)}
                    className={`min-h-[32px] px-2 py-1 rounded-lg text-[11px] font-bold transition ${
                      rate === r
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {r}x
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Sync Offset Quick Adjust (-0.5s / 0.0s / +0.5s) + Desktop Keyboard Shortcut Hint */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <div
              className="inline-flex items-center gap-1.5"
              title="Tinh chỉnh độ trễ âm thanh / phụ đề cho riêng video này (tự động lưu)"
            >
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                <SlidersHorizontal className="h-3 w-3" />
                <span>Sync:</span>
              </span>
              <div
                role="group"
                aria-label="Tinh chỉnh đồng bộ âm thanh"
                className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 p-0.5"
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
                      className={`min-h-[26px] px-2 py-0.5 rounded-md font-mono text-[10px] font-bold transition ${
                        active
                          ? opt === 0
                            ? 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900 shadow-sm'
                            : 'bg-amber-500 text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="hidden md:block text-[11px] text-slate-500 dark:text-slate-400">
              Phím tắt: <kbd className="rounded bg-slate-200 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-800 dark:text-slate-200">Ctrl</kbd> nghe lại câu ·{' '}
              <kbd className="rounded bg-slate-200 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-800 dark:text-slate-200">Space</kbd> phát/dừng ·{' '}
              <kbd className="rounded bg-slate-200 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-800 dark:text-slate-200">←</kbd>{' '}
              <kbd className="rounded bg-slate-200 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-800 dark:text-slate-200">→</kbd> chuyển câu
            </p>
          </div>
        </div>
      </div>
    );
  }
);

YouTubePlayerBox.displayName = 'YouTubePlayerBox';
