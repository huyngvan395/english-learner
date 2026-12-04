import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Volume2 } from 'lucide-react';

const SEGMENT_AUDIO_PLAY_EVENT = 'toeic-segment-audio-play';
const SEGMENT_AUDIO_STOP_ALL_EVENT = 'toeic-segment-audio-stop-all';

export function stopAllSegmentAudioPlayers() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SEGMENT_AUDIO_STOP_ALL_EVENT));
  }
}

function formatSegmentTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const total = Math.floor(sec);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export interface SegmentAudioPlayerProps {
  audioUrl: string;
  start: number;
  end: number;
  label?: string;
  compact?: boolean;
  className?: string;
}

const SPEED_OPTIONS = [0.8, 1, 1.2] as const;

export const SegmentAudioPlayer: React.FC<SegmentAudioPlayerProps> = ({
  audioUrl,
  start,
  end,
  label,
  compact = false,
  className = '',
}) => {
  const instanceId = useId();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const safeStart = Math.max(0, Number.isFinite(start) ? start : 0);
  const safeEnd = Math.max(safeStart + 0.5, Number.isFinite(end) ? end : safeStart + 10);
  const segmentDuration = Math.max(0.5, safeEnd - safeStart);

  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [rate, setRate] = useState<number>(1);
  const [isSeeking, setIsSeeking] = useState(false);

  // Reset position if segment bounds change
  useEffect(() => {
    const el = audioRef.current;
    if (el) {
      el.pause();
    }
    setIsPlaying(false);
    setElapsed(0);
  }, [audioUrl, safeStart, safeEnd]);

  // Pause this player if another player starts or stop-all is dispatched
  useEffect(() => {
    const handleOtherPlay = (e: Event) => {
      const detail = (e as CustomEvent<{ id?: string }>).detail;
      if (detail?.id && detail.id !== instanceId) {
        if (audioRef.current && !audioRef.current.paused) {
          audioRef.current.pause();
        }
        setIsPlaying(false);
      }
    };
    const handleStopAll = () => {
      if (audioRef.current && !audioRef.current.paused) {
        audioRef.current.pause();
      }
      setIsPlaying(false);
    };

    window.addEventListener(SEGMENT_AUDIO_PLAY_EVENT, handleOtherPlay);
    window.addEventListener(SEGMENT_AUDIO_STOP_ALL_EVENT, handleStopAll);
    return () => {
      window.removeEventListener(SEGMENT_AUDIO_PLAY_EVENT, handleOtherPlay);
      window.removeEventListener(SEGMENT_AUDIO_STOP_ALL_EVENT, handleStopAll);
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, [instanceId]);

  // High-precision end-of-segment monitor while playing
  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      const el = audioRef.current;
      if (!el || el.paused) return;
      if (el.currentTime >= safeEnd - 0.04) {
        el.pause();
        setIsPlaying(false);
        setElapsed(segmentDuration);
        return;
      }
      if (!isSeeking) {
        const rel = Math.max(0, Math.min(segmentDuration, el.currentTime - safeStart));
        setElapsed(rel);
      }
    }, 80);
    return () => window.clearInterval(timer);
  }, [isPlaying, isSeeking, safeEnd, safeStart, segmentDuration]);

  const startAtOffset = useCallback(
    (offsetSec: number) => {
      const el = audioRef.current;
      if (!el) return;
      const clampedOffset = Math.max(0, Math.min(segmentDuration - 0.1, offsetSec));
      const targetTime = safeStart + clampedOffset;

      window.dispatchEvent(
        new CustomEvent(SEGMENT_AUDIO_PLAY_EVENT, { detail: { id: instanceId } })
      );

      const begin = () => {
        try {
          el.currentTime = targetTime;
          el.playbackRate = rate;
          setElapsed(clampedOffset);
          el.play()
            .then(() => setIsPlaying(true))
            .catch(() => setIsPlaying(false));
        } catch {
          setIsPlaying(false);
        }
      };

      if (el.readyState >= 1) {
        begin();
      } else {
        const onMeta = () => {
          el.removeEventListener('loadedmetadata', onMeta);
          begin();
        };
        el.addEventListener('loadedmetadata', onMeta);
        el.load();
      }
    },
    [instanceId, rate, safeStart, segmentDuration]
  );

  const handleTogglePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    if (isPlaying) {
      el.pause();
      setIsPlaying(false);
      return;
    }
    const atEnd = elapsed >= segmentDuration - 0.15;
    startAtOffset(atEnd ? 0 : elapsed);
  };

  const handleRewind5s = () => {
    const el = audioRef.current;
    const nextOffset = Math.max(0, elapsed - 5);
    setElapsed(nextOffset);
    if (el && el.readyState >= 1) {
      el.currentTime = safeStart + nextOffset;
    }
  };

  const handleScrub = (nextOffset: number) => {
    const clamped = Math.max(0, Math.min(segmentDuration, nextOffset));
    setElapsed(clamped);
    const el = audioRef.current;
    if (el && el.readyState >= 1) {
      el.currentTime = safeStart + clamped;
    }
  };

  const handleRateChange = (nextRate: number) => {
    setRate(nextRate);
    if (audioRef.current) {
      audioRef.current.playbackRate = nextRate;
    }
  };

  return (
    <div
      data-segment-player="true"
      className={`rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#0D1117] ${
        compact ? 'px-3 py-2' : 'px-3.5 py-2.5'
      } ${className}`}
    >
      <audio
        ref={audioRef}
        src={audioUrl}
        preload="none"
        onEnded={() => {
          setIsPlaying(false);
          setElapsed(segmentDuration);
        }}
      />

      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
        {/* Play/Pause + Rewind 5s */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleTogglePlay}
            aria-label={isPlaying ? `Tạm dừng ${label || 'đoạn audio'}` : `Phát ${label || 'đoạn audio'}`}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 hover:bg-blue-700 text-white dark:text-white transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 ml-0.5 fill-current" />}
          </button>

          <button
            type="button"
            onClick={handleRewind5s}
            title="Tua lại 5 giây"
            aria-label="Tua lại 5 giây"
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition active:scale-95"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>-5s</span>
          </button>
        </div>

        {/* Bounded Progress Bar & Real Segment Duration */}
        <div className="flex-1 min-w-[140px] flex items-center gap-2">
          {label && !compact && (
            <span className="hidden md:inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-400 shrink-0">
              <Volume2 className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
              {label}
            </span>
          )}
          <span className="font-mono tabular-nums text-xs font-semibold text-slate-700 dark:text-slate-200 shrink-0">
            {formatSegmentTime(elapsed)}
          </span>
          <input
            type="range"
            min={0}
            max={segmentDuration}
            step={0.1}
            value={Math.min(segmentDuration, elapsed)}
            onMouseDown={() => setIsSeeking(true)}
            onMouseUp={() => setIsSeeking(false)}
            onTouchStart={() => setIsSeeking(true)}
            onTouchEnd={() => setIsSeeking(false)}
            onChange={(e) => handleScrub(Number(e.target.value))}
            aria-label={`Tiến trình audio ${label || ''}`}
            className="w-full h-1.5 accent-blue-600 cursor-pointer rounded-full bg-slate-200 dark:bg-slate-700"
          />
          <span
            data-segment-duration="true"
            className="font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400 shrink-0"
          >
            {formatSegmentTime(segmentDuration)}
          </span>
        </div>

        {/* Speed Toggle */}
        <div
          role="group"
          aria-label="Tốc độ phát"
          className="flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5 shrink-0"
        >
          {SPEED_OPTIONS.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => handleRateChange(r)}
              className={`px-2 py-1 rounded-md text-[11px] font-semibold tabular-nums transition ${
                rate === r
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
  );
};
