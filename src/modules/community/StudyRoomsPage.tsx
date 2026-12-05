import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Clock,
  Globe,
  Info,
  Loader2,
  Lock,
  MessageSquare,
  Mic,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Send,
  Target,
  Timer,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import {
  formatRelativeTimeVi,
  PomodoroSyncState,
  RoomPresenceParticipant,
  StudyRoom,
  StudyRoomMessage,
  StudyRoomType,
} from '../../types/community';
import {
  createStudyRoom,
  fetchStudyRoomMessages,
  fetchStudyRooms,
  sendStudyRoomMessage,
  verifyStudyRoomPassword,
} from '../../services/communityPhase2Service';
import { CommunityAvatar } from './CommunityAvatar';
import { CommunitySubNav } from './CommunitySubNav';
import { SpeakingRoomView } from './SpeakingRoomView';
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock';
import { useSettings } from '../../context/SettingsContext';

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function playGentlePomodoroBell(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99]; // C5 - E5 - G5 soft bell
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = ctx.currentTime + idx * 0.14;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.12, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.75);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.8);
    });
  } catch {
    // ignore WebAudio restrictions
  }
}

const PREVIEW_PARTICIPANTS: RoomPresenceParticipant[] = [
  {
    user_id: 'preview-minh-anh',
    display_name: 'Nguyễn Minh Anh',
    avatar_url: null,
    target_goal: 'TOEIC 850+',
    session_goal: 'Làm xong Part 5–6 ETS 2024 Test 4',
    joined_at: new Date().toISOString(),
  },
  {
    user_id: 'preview-hoang-nam',
    display_name: 'Trần Hoàng Nam',
    avatar_url: null,
    target_goal: 'TOEIC 750+',
    session_goal: 'Ôn 40 từ vựng SRS + nghe lại Part 3',
    joined_at: new Date().toISOString(),
  },
];

export const StudyRoomsPage: React.FC = () => {
  const { user, userProfile, openAuthModal } = useAuth();
  const { prefs } = useSettings();

  const [rooms, setRooms] = useState<StudyRoom[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [roomFilter, setRoomFilter] = useState<'all' | StudyRoomType>('all');

  const [activeRoom, setActiveRoom] = useState<StudyRoom | null>(null);
  const [verifiedRoomPassword, setVerifiedRoomPassword] = useState('');
  const [roomOnlineCounts, setRoomOnlineCounts] = useState<Record<string, number>>({});

  // Private room password prompt modal
  const [passwordModalRoom, setPasswordModalRoom] = useState<StudyRoom | null>(null);
  const [passwordInput, setPasswordInput] = useState('');
  const [verifyingPassword, setVerifyingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  // Create room modal
  const [createOpen, setCreateOpen] = useState(false);
  useBodyScrollLock(createOpen || Boolean(passwordModalRoom));
  const [newName, setNewName] = useState('');
  const [newTopic, setNewTopic] = useState('');
  const [newRoomType, setNewRoomType] = useState<StudyRoomType>('study');
  const [newIsPrivate, setNewIsPrivate] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [newMaxParticipants, setNewMaxParticipants] = useState<number>(5);
  const [newCadence, setNewCadence] = useState<'25-5' | '50-10'>('25-5');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Active room state
  const [timerState, setTimerState] = useState<PomodoroSyncState>({
    phase: 'focus',
    isRunning: false,
    remainingSeconds: 25 * 60,
    updatedAt: Date.now(),
  });
  const [displaySeconds, setDisplaySeconds] = useState(25 * 60);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [chatOpen, setChatOpen] = useState(true);

  const [sessionGoalInput, setSessionGoalInput] = useState('');
  const [activeSessionGoal, setActiveSessionGoal] = useState('Hoàn thành 1 phiên tập trung sâu');
  const [goalSavedToast, setGoalSavedToast] = useState(false);

  const [participants, setParticipants] = useState<RoomPresenceParticipant[]>([]);
  const [messages, setMessages] = useState<StudyRoomMessage[]>([]);
  const [msgDraft, setMsgDraft] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const [msgError, setMsgError] = useState<string | null>(null);

  const channelRef = useRef<ReturnType<NonNullable<typeof supabase>['channel']> | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const completedChimeFiredRef = useRef(false);

  const viewerName =
    userProfile?.full_name || user?.email?.split('@')[0] || 'Khách tham quan';
  const viewerGoal = userProfile?.target_score ? `TOEIC ${userProfile.target_score}+` : 'TOEIC 750+';

  // Load room list
  const loadRooms = useCallback(async () => {
    setLoadingRooms(true);
    const res = await fetchStudyRooms();
    setRooms(res.rooms);
    setIsPreviewMode(res.isPreviewMode);
    setLoadingRooms(false);
  }, []);

  useEffect(() => {
    void loadRooms();
  }, [loadRooms]);

  // Lobby Presence tracker (tracks online counts per room when live)
  useEffect(() => {
    if (isPreviewMode || !supabase || activeRoom) return;
    const lobbyChannel = supabase.channel('community-study-rooms-lobby');
    lobbyChannel
      .on('presence', { event: 'sync' }, () => {
        const state = lobbyChannel.presenceState<{ room_id?: string }>();
        const counts: Record<string, number> = {};
        Object.values(state).forEach((entries) => {
          entries.forEach((entry) => {
            if (entry.room_id) {
              counts[entry.room_id] = (counts[entry.room_id] || 0) + 1;
            }
          });
        });
        setRoomOnlineCounts(counts);
      })
      .subscribe();

    return () => {
      void supabase?.removeChannel(lobbyChannel);
    };
  }, [isPreviewMode, activeRoom]);

  // Enter room: setup Presence, Broadcast (Pomodoro sync), and Room Chat Postgres Changes
  useEffect(() => {
    if (!activeRoom) return;

    const initialSecs = activeRoom.pomodoro_minutes * 60;
    const baseState: PomodoroSyncState = {
      phase: 'focus',
      isRunning: false,
      remainingSeconds: initialSecs,
      updatedAt: Date.now(),
    };
    setTimerState(baseState);
    setDisplaySeconds(initialSecs);
    completedChimeFiredRef.current = false;
    setMsgError(null);

    void fetchStudyRoomMessages(activeRoom.id).then((list) => {
      setMessages(list);
    });

    if (isPreviewMode || !supabase) {
      const selfEntry: RoomPresenceParticipant = {
        user_id: user?.id || 'guest-self',
        display_name: user ? viewerName : 'Bạn (Chế độ xem trước)',
        avatar_url: userProfile?.avatar_url || null,
        target_goal: viewerGoal,
        session_goal: activeSessionGoal,
        joined_at: new Date().toISOString(),
      };
      setParticipants([selfEntry, ...PREVIEW_PARTICIPANTS]);
      return;
    }

    const clientKey = user?.id || `guest-${Math.random().toString(36).slice(2, 8)}`;
    const roomChannel = supabase.channel(`study-room:${activeRoom.id}`, {
      config: {
        presence: { key: clientKey },
        broadcast: { self: false },
      },
    });
    const lobbyChannel = supabase.channel('community-study-rooms-lobby', {
      config: { presence: { key: clientKey } },
    });

    roomChannel
      .on('presence', { event: 'sync' }, () => {
        const state = roomChannel.presenceState<RoomPresenceParticipant>();
        const list: RoomPresenceParticipant[] = [];
        Object.values(state).forEach((entries) => {
          if (entries[0]) list.push(entries[0]);
        });
        setParticipants(list);
      })
      .on('broadcast', { event: 'pomodoro_sync' }, ({ payload }) => {
        const next = payload as PomodoroSyncState;
        if (next && typeof next.remainingSeconds === 'number') {
          completedChimeFiredRef.current = false;
          setTimerState(next);
        }
      })
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'study_room_messages',
          filter: `room_id=eq.${activeRoom.id}`,
        },
        () => {
          void fetchStudyRoomMessages(activeRoom.id).then((list) => setMessages(list));
        }
      )
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED' && !prefs.hideOnlineStatus) {
          await roomChannel.track({
            user_id: user?.id || clientKey,
            display_name: viewerName,
            avatar_url: userProfile?.avatar_url || null,
            target_goal: viewerGoal,
            session_goal: activeSessionGoal,
            joined_at: new Date().toISOString(),
          } satisfies RoomPresenceParticipant);
        }
      });

    lobbyChannel.subscribe(async (status) => {
      if (status === 'SUBSCRIBED' && !prefs.hideOnlineStatus) {
        await lobbyChannel.track({ room_id: activeRoom.id });
      }
    });

    channelRef.current = roomChannel;

    return () => {
      channelRef.current = null;
      void supabase?.removeChannel(roomChannel);
      void supabase?.removeChannel(lobbyChannel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeRoom?.id, isPreviewMode, user?.id]);

  // Keep local preview participant session goal synced
  useEffect(() => {
    if (!activeRoom) return;
    if (isPreviewMode || !supabase) {
      setParticipants((prev) =>
        prev.map((p, idx) => (idx === 0 ? { ...p, session_goal: activeSessionGoal } : p))
      );
      return;
    }
    if (channelRef.current && !prefs.hideOnlineStatus) {
      void channelRef.current.track({
        user_id: user?.id || 'guest',
        display_name: viewerName,
        avatar_url: userProfile?.avatar_url || null,
        target_goal: viewerGoal,
        session_goal: activeSessionGoal,
        joined_at: new Date().toISOString(),
      } satisfies RoomPresenceParticipant);
    }
  }, [activeSessionGoal, activeRoom, isPreviewMode, user?.id, viewerName, userProfile?.avatar_url, viewerGoal, prefs.hideOnlineStatus]);

  // Local countdown tick derived from synchronized timerState
  useEffect(() => {
    if (!activeRoom) return;

    const computeRemaining = () => {
      if (!timerState.isRunning) return timerState.remainingSeconds;
      const elapsedSec = Math.floor((Date.now() - timerState.updatedAt) / 1000);
      return Math.max(0, timerState.remainingSeconds - elapsedSec);
    };

    const nextVal = computeRemaining();
    setDisplaySeconds(nextVal);

    if (!timerState.isRunning) return;

    const interval = window.setInterval(() => {
      const rem = computeRemaining();
      setDisplaySeconds(rem);
      if (rem === 0 && !completedChimeFiredRef.current) {
        completedChimeFiredRef.current = true;
        if (soundEnabled) playGentlePomodoroBell();
        setTimerState((prev) => ({
          ...prev,
          isRunning: false,
          remainingSeconds: 0,
          updatedAt: Date.now(),
        }));
      }
    }, 500);

    return () => window.clearInterval(interval);
  }, [activeRoom, timerState, soundEnabled]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const emitTimerState = (next: PomodoroSyncState) => {
    completedChimeFiredRef.current = false;
    setTimerState(next);
    setDisplaySeconds(next.remainingSeconds);
    if (channelRef.current && !isPreviewMode) {
      void channelRef.current.send({
        type: 'broadcast',
        event: 'pomodoro_sync',
        payload: next,
      });
    }
  };

  const handleToggleTimer = () => {
    if (!activeRoom) return;
    const baseDuration =
      (timerState.phase === 'focus' ? activeRoom.pomodoro_minutes : activeRoom.break_minutes) * 60;
    const currentRem = displaySeconds > 0 ? displaySeconds : baseDuration;
    emitTimerState({
      phase: timerState.phase,
      isRunning: !timerState.isRunning,
      remainingSeconds: currentRem,
      updatedAt: Date.now(),
      updatedBy: viewerName,
    });
  };

  const handleResetTimer = () => {
    if (!activeRoom) return;
    const baseDuration =
      (timerState.phase === 'focus' ? activeRoom.pomodoro_minutes : activeRoom.break_minutes) * 60;
    emitTimerState({
      phase: timerState.phase,
      isRunning: false,
      remainingSeconds: baseDuration,
      updatedAt: Date.now(),
      updatedBy: viewerName,
    });
  };

  const handleSwitchPhase = (phase: 'focus' | 'break') => {
    if (!activeRoom) return;
    const baseDuration =
      (phase === 'focus' ? activeRoom.pomodoro_minutes : activeRoom.break_minutes) * 60;
    emitTimerState({
      phase,
      isRunning: false,
      remainingSeconds: baseDuration,
      updatedAt: Date.now(),
      updatedBy: viewerName,
    });
  };

  const handleUpdateGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = sessionGoalInput.trim();
    if (!cleaned) return;
    setActiveSessionGoal(cleaned);
    setGoalSavedToast(true);
    window.setTimeout(() => setGoalSavedToast(false), 1800);
  };

  const handleSendRoomMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoom) return;
    const text = msgDraft.trim();
    if (!text) return;

    if (!user) {
      openAuthModal('signin');
      return;
    }

    setSendingMsg(true);
    setMsgError(null);
    const res = await sendStudyRoomMessage({
      roomId: activeRoom.id,
      authorId: user.id,
      content: text,
    });
    setSendingMsg(false);

    if (res.error || !res.message) {
      setMsgError(res.error || 'Không thể gửi tin nhắn.');
      return;
    }
    setMessages((prev) =>
      prev.some((m) => m.id === res.message!.id) ? prev : [...prev, res.message!]
    );
    setMsgDraft('');
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('signin');
      return;
    }
    if (newName.trim().length < 3) {
      setCreateError('Tên phòng cần ít nhất 3 ký tự.');
      return;
    }
    if (newIsPrivate && newPassword.trim().length < 3) {
      setCreateError('Mật khẩu phòng riêng tư cần ít nhất 3 ký tự.');
      return;
    }
    const clampedMax =
      newRoomType === 'speaking' ? Math.max(2, Math.min(5, newMaxParticipants)) : 50;

    setCreating(true);
    setCreateError(null);
    const [pomo, brk] = newCadence === '50-10' ? ([50, 10] as const) : ([25, 5] as const);
    const res = await createStudyRoom({
      name: newName,
      topic:
        newTopic ||
        (newRoomType === 'speaking'
          ? 'Luyện nói tiếng Anh trực tiếp cùng nhóm nhỏ'
          : `Phiên tập trung ${pomo}/${brk} phút`),
      roomType: newRoomType,
      isPrivate: newIsPrivate,
      password: newIsPrivate ? newPassword.trim() : undefined,
      maxParticipants: clampedMax,
      pomodoroMinutes: pomo,
      breakMinutes: brk,
      creatorId: user.id,
    });
    setCreating(false);
    if (res.error || !res.room) {
      setCreateError(res.error || 'Không thể tạo phòng.');
      return;
    }
    setRooms((prev) => [...prev, res.room!]);
    const createdPass = newIsPrivate ? newPassword.trim() : '';
    setCreateOpen(false);
    setNewName('');
    setNewTopic('');
    setNewPassword('');
    setNewIsPrivate(false);
    setVerifiedRoomPassword(createdPass);
    setActiveRoom(res.room);
  };

  const handleRequestEnterRoom = (room: StudyRoom, liveOnline: number) => {
    if (room.room_type === 'speaking' && liveOnline >= Math.min(5, room.max_participants || 5)) {
      return;
    }
    if (room.is_private) {
      setPasswordModalRoom(room);
      setPasswordInput('');
      setPasswordError(null);
      return;
    }
    setVerifiedRoomPassword('');
    setActiveRoom(room);
  };

  const handleSubmitRoomPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordModalRoom) return;
    setVerifyingPassword(true);
    setPasswordError(null);
    const res = await verifyStudyRoomPassword(passwordModalRoom.id, passwordInput);
    setVerifyingPassword(false);
    if (!res.ok) {
      setPasswordError(res.error || 'Mật khẩu không chính xác.');
      return;
    }
    const targetRoom = passwordModalRoom;
    const pass = passwordInput.trim();
    setPasswordModalRoom(null);
    setPasswordInput('');
    setVerifiedRoomPassword(pass);
    setActiveRoom(targetRoom);
  };

  const filteredRooms = useMemo(() => {
    if (roomFilter === 'all') return rooms;
    return rooms.filter((r) => r.room_type === roomFilter);
  }, [rooms, roomFilter]);

  const progressPct = useMemo(() => {
    if (!activeRoom) return 0;
    const total =
      (timerState.phase === 'focus' ? activeRoom.pomodoro_minutes : activeRoom.break_minutes) * 60;
    if (total <= 0) return 0;
    return Math.min(100, Math.max(0, Math.round(((total - displaySeconds) / total) * 100)));
  }, [activeRoom, timerState.phase, displaySeconds]);

  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-12">
      {/* Header + SubNav */}
      <header className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
              Phòng tự học &amp; Luyện nói
            </h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Học Pomodoro đồng bộ cùng cộng đồng hoặc luyện nói tiếng Anh trực tiếp qua Mic/Camera (tối đa 5 người).
            </p>
          </div>
          {!activeRoom && (
            <button
              type="button"
              data-open-create-room="true"
              onClick={() => {
                setCreateError(null);
                setCreateOpen(true);
              }}
              className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white transition"
            >
              <Plus className="h-4 w-4" />
              Tạo phòng mới
            </button>
          )}
        </div>
        <CommunitySubNav />
      </header>

      {isPreviewMode && (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#111318] px-4 py-3 flex items-start gap-2.5 text-xs text-zinc-600 dark:text-zinc-400">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-blue-600 dark:text-blue-400" />
          <p className="leading-relaxed">
            Đang ở chế độ xem trước phòng tự học. Chạy file{' '}
            <code className="rounded bg-zinc-200/70 dark:bg-zinc-800 px-1.5 py-0.5 font-mono text-[11px] text-zinc-800 dark:text-zinc-200">
              supabase/schema.sql
            </code>{' '}
            để đồng bộ đồng hồ, danh sách người đang online và chat trực tuyến giữa các thiết bị.
          </p>
        </div>
      )}

      {/* ACTIVE ROOM VIEW (Speaking Agora RTC OR Pomodoro Study) */}
      {activeRoom && activeRoom.room_type === 'speaking' ? (
        <SpeakingRoomView
          room={activeRoom}
          roomPassword={verifiedRoomPassword}
          onLeave={() => {
            setActiveRoom(null);
            setVerifiedRoomPassword('');
          }}
        />
      ) : activeRoom ? (
        <div className="space-y-5">
          {/* Top Room Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111318] px-4 py-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setActiveRoom(null)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 px-2.5 py-1.5 text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Rời phòng
              </button>
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-bold text-zinc-900 dark:text-zinc-100 truncate">
                  {activeRoom.name}
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                  {activeRoom.topic}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setSoundEnabled((v) => !v)}
                aria-label={soundEnabled ? 'Tắt chuông hết phiên' : 'Bật chuông hết phiên'}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 px-2.5 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
              >
                {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5 text-zinc-400" />}
                <span className="hidden sm:inline">{soundEnabled ? 'Chuông bật' : 'Đã tắt chuông'}</span>
              </button>

              <button
                type="button"
                onClick={() => setChatOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 px-2.5 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
              >
                {chatOpen ? <PanelRightClose className="h-3.5 w-3.5" /> : <PanelRightOpen className="h-3.5 w-3.5" />}
                <span>{chatOpen ? 'Ẩn chat' : 'Mở chat'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Main Focus Column */}
            <div className={`${chatOpen ? 'lg:col-span-8' : 'lg:col-span-12'} space-y-5`}>
              {/* Synchronized Pomodoro Timer */}
              <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111318] p-6 sm:p-8 text-center space-y-6">
                <div className="inline-flex items-center rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0D1016] p-1 text-xs">
                  <button
                    type="button"
                    onClick={() => handleSwitchPhase('focus')}
                    className={`rounded-lg px-4 py-1.5 font-semibold transition ${
                      timerState.phase === 'focus'
                        ? 'bg-blue-600 text-white'
                        : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                    }`}
                  >
                    Tập trung ({activeRoom.pomodoro_minutes}p)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchPhase('break')}
                    className={`rounded-lg px-4 py-1.5 font-semibold transition ${
                      timerState.phase === 'break'
                        ? 'bg-emerald-600 text-white'
                        : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                    }`}
                  >
                    Nghỉ ngắn ({activeRoom.break_minutes}p)
                  </button>
                </div>

                <div className="space-y-3">
                  <p className="font-mono text-6xl sm:text-7xl font-bold tracking-tight tabular-nums text-zinc-900 dark:text-zinc-100">
                    {formatClock(displaySeconds)}
                  </p>
                  <div className="mx-auto max-w-md h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 ${
                        timerState.phase === 'focus' ? 'bg-blue-600' : 'bg-emerald-600'
                      }`}
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {timerState.isRunning
                      ? 'Đồng hồ đang chạy đồng bộ với tất cả thành viên trong phòng'
                      : 'Bấm Bắt đầu để khởi chạy phiên học đồng bộ'}
                  </p>
                </div>

                <div className="flex items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleToggleTimer}
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-6 py-2.5 text-sm font-semibold text-white transition"
                  >
                    {timerState.isRunning ? (
                      <>
                        <Pause className="h-4 w-4" />
                        Tạm dừng
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4" />
                        Bắt đầu
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleResetTimer}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 px-4 py-2.5 text-sm font-semibold text-zinc-700 dark:text-zinc-200 transition"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Đặt lại
                  </button>
                </div>
              </section>

              {/* My Session Goal */}
              <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111318] p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Target className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                    <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                      Mục tiêu phiên học của bạn
                    </h3>
                  </div>
                  {goalSavedToast && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                      <Check className="h-3.5 w-3.5" />
                      Đã cập nhật
                    </span>
                  )}
                </div>
                <form onSubmit={handleUpdateGoal} className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    maxLength={120}
                    value={sessionGoalInput}
                    onChange={(e) => setSessionGoalInput(e.target.value)}
                    placeholder={`Hiện tại: "${activeSessionGoal}" — nhập mục tiêu mới...`}
                    className="flex-1 min-w-0 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0D1016] px-3.5 py-2 text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:border-blue-500 focus:bg-white dark:focus:bg-[#111318] focus:outline-none transition"
                  />
                  <button
                    type="submit"
                    className="shrink-0 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-blue-500 px-4 py-2 text-xs font-semibold text-zinc-800 dark:text-zinc-200 transition"
                  >
                    Đặt mục tiêu
                  </button>
                </form>
              </section>

              {/* Online Participants */}
              <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111318] p-4 sm:p-5 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                    <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                      Đang học cùng nhau
                    </h3>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    {participants.length} online
                  </span>
                </div>

                <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                  {participants.map((p) => (
                    <div key={p.user_id} className="py-2.5 first:pt-0 last:pb-0 flex items-start gap-3">
                      <CommunityAvatar name={p.display_name} avatarUrl={p.avatar_url} size="sm" />
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          {p.user_id.startsWith('guest') ? (
                            <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                              {p.display_name}
                            </span>
                          ) : (
                            <Link
                              to={`/profile/${p.user_id}`}
                              className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 hover:text-blue-600 dark:hover:text-blue-400 transition"
                            >
                              {p.display_name}
                            </Link>
                          )}
                          <span className="rounded border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-1.5 py-0.5 text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
                            {p.target_goal}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-400">
                          {p.session_goal || 'Đang tập trung tự học'}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            {/* Collapsible Quick Chat Panel */}
            {chatOpen && (
              <aside className="lg:col-span-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111318] flex flex-col h-[520px] overflow-hidden">
                <div className="shrink-0 flex items-center justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                    <h3 className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                      Chat nhanh trong phòng
                    </h3>
                  </div>
                  <span className="text-[11px] text-zinc-400">Giữ gọn gàng</span>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto px-3.5 py-3 space-y-3">
                  {messages.length === 0 ? (
                    <p className="text-center text-xs text-zinc-500 dark:text-zinc-400 py-8">
                      Chưa có tin nhắn. Hãy chia sẻ mục tiêu phiên học của bạn!
                    </p>
                  ) : (
                    messages.map((m) => (
                      <div key={m.id} className="flex items-start gap-2">
                        <CommunityAvatar
                          name={m.author?.display_name}
                          avatarUrl={m.author?.avatar_url}
                          size="xs"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-baseline gap-1.5">
                            <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                              {m.author?.display_name || 'Học viên'}
                            </span>
                            <span className="text-[10px] text-zinc-400 shrink-0">
                              {formatRelativeTimeVi(m.created_at)}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300 break-words">
                            {m.content}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                  <div ref={chatEndRef} />
                </div>

                <div className="shrink-0 border-t border-zinc-200 dark:border-zinc-800 p-3 space-y-1.5 bg-zinc-50/70 dark:bg-[#0D1016]">
                  {msgError && <p className="text-[11px] text-rose-600 dark:text-rose-400">{msgError}</p>}
                  <form onSubmit={handleSendRoomMessage} className="flex items-center gap-2">
                    <input
                      type="text"
                      maxLength={2000}
                      value={msgDraft}
                      onChange={(e) => setMsgDraft(e.target.value)}
                      placeholder={user ? 'Nhắn nhanh trong giờ nghỉ...' : 'Đăng nhập để nhắn tin...'}
                      className="flex-1 min-w-0 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111318] px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:border-blue-500 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={sendingMsg || !msgDraft.trim()}
                      aria-label="Gửi tin nhắn phòng học"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white transition"
                    >
                      {sendingMsg ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                    </button>
                  </form>
                </div>
              </aside>
            )}
          </div>
        </div>
      ) : loadingRooms ? (
        <div className="py-16 flex justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
        </div>
      ) : (
        /* ROOM LOBBY GRID */
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all' as const, label: `Tất cả (${rooms.length})` },
                {
                  id: 'study' as const,
                  label: `Phòng tự học (${rooms.filter((r) => r.room_type === 'study').length})`,
                },
                {
                  id: 'speaking' as const,
                  label: `Phòng luyện nói (${rooms.filter((r) => r.room_type === 'speaking').length})`,
                },
              ]
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setRoomFilter(f.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  roomFilter === f.id
                    ? 'bg-blue-600 text-white dark:text-white'
                    : 'border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111318] text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredRooms.map((room) => {
              const liveOnline = isPreviewMode
                ? room.online_count || 1
                : roomOnlineCounts[room.id] || 0;
              const isSpeaking = room.room_type === 'speaking';
              const speakingCap = Math.min(5, room.max_participants || 5);
              const isFull = isSpeaking && liveOnline >= speakingCap;

              return (
                <div
                  key={room.id}
                  data-room-card-type={room.room_type}
                  className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111318] p-5 flex flex-col justify-between gap-4 hover:border-zinc-300 dark:hover:border-zinc-700 transition"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {isSpeaking ? (
                          <span className="inline-flex items-center gap-1 rounded-md border border-blue-200 dark:border-blue-800/70 bg-blue-50 dark:bg-blue-950/40 px-2 py-0.5 text-[11px] font-semibold text-blue-700 dark:text-blue-300">
                            <Mic className="h-3 w-3" />
                            Luyện nói · Tối đa {speakingCap}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-zinc-700 dark:text-zinc-300">
                            <Clock className="h-3 w-3 text-blue-600 dark:text-blue-400" />
                            {room.pomodoro_minutes}p · {room.break_minutes}p
                          </span>
                        )}
                        {room.is_private && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/35 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                            <Lock className="h-3 w-3" />
                            Riêng tư
                          </span>
                        )}
                      </div>

                      <span className="inline-flex items-center gap-1.5 text-xs font-medium tabular-nums text-zinc-500 dark:text-zinc-400">
                        <span
                          className={`h-2 w-2 rounded-full ${
                            isFull
                              ? 'bg-rose-500'
                              : liveOnline > 0
                              ? 'bg-emerald-500'
                              : 'bg-zinc-400'
                          }`}
                        />
                        {isSpeaking ? `${liveOnline}/${speakingCap} người` : `${liveOnline} đang học`}
                      </span>
                    </div>

                    <div>
                      <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                        {room.name}
                      </h2>
                      <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                        {room.topic}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isFull}
                    data-join-room-btn={room.id}
                    onClick={() => handleRequestEnterRoom(room, liveOnline)}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-zinc-400 dark:disabled:bg-zinc-700 disabled:cursor-not-allowed px-4 py-2.5 text-xs font-semibold text-white transition"
                  >
                    {room.is_private ? (
                      <Lock className="h-3.5 w-3.5" />
                    ) : isSpeaking ? (
                      <Mic className="h-4 w-4" />
                    ) : (
                      <Timer className="h-4 w-4" />
                    )}
                    <span>
                      {isFull
                        ? `Phòng đã đầy (${speakingCap}/${speakingCap})`
                        : isSpeaking
                        ? 'Vào phòng luyện nói'
                        : 'Vào phòng học'}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Private Room Password Modal */}
      {passwordModalRoom &&
        createPortal(
          <div
            className="fixed inset-0 z-[75] flex items-center justify-center bg-zinc-950/60 backdrop-blur-[2px] p-4 overscroll-none"
            onClick={() => setPasswordModalRoom(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Nhập mật khẩu phòng riêng tư"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111318] shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 px-5 py-4">
                <div className="flex items-center gap-2 min-w-0">
                  <Lock className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 truncate">
                    Phòng riêng tư
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPasswordModalRoom(null)}
                  className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleSubmitRoomPassword} className="p-5 space-y-4">
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  Nhập mật khẩu để vào phòng <b className="text-zinc-900 dark:text-zinc-100">{passwordModalRoom.name}</b>.
                </p>
                <input
                  type="password"
                  autoFocus
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Nhập mật khẩu phòng..."
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0D1016] px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 focus:border-blue-500 focus:outline-none"
                />
                {passwordError && (
                  <p className="text-xs text-rose-600 dark:text-rose-400">{passwordError}</p>
                )}
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setPasswordModalRoom(null)}
                    className="rounded-lg border border-zinc-200 dark:border-zinc-700 px-3.5 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-200"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={verifyingPassword || !passwordInput.trim()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-4 py-2 text-xs font-semibold text-white"
                  >
                    {verifyingPassword && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Xác nhận
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* Create Room Modal */}
      {createOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[75] flex items-center justify-center bg-zinc-950/60 backdrop-blur-[2px] p-4 overscroll-none"
            onClick={() => setCreateOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Tạo phòng mới"
              data-create-room-modal="true"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md max-h-[90dvh] flex flex-col rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111318] shadow-2xl overflow-hidden"
            >
              <div className="shrink-0 flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 px-5 py-4">
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  Tạo phòng học / luyện nói mới
                </h3>
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleCreateRoom} className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 space-y-4">
                {/* Room Type Selection */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Loại phòng
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      data-room-type-option="study"
                      onClick={() => setNewRoomType('study')}
                      className={`rounded-xl border px-3 py-2.5 text-left transition ${
                        newRoomType === 'study'
                          ? 'border-blue-600 bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300'
                          : 'border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-bold">
                        <Timer className="h-3.5 w-3.5" />
                        Phòng học
                      </div>
                      <p className="mt-0.5 text-[11px] opacity-75">Pomodoro + Chat</p>
                    </button>
                    <button
                      type="button"
                      data-room-type-option="speaking"
                      onClick={() => {
                        setNewRoomType('speaking');
                        setNewMaxParticipants(5);
                      }}
                      className={`rounded-xl border px-3 py-2.5 text-left transition ${
                        newRoomType === 'speaking'
                          ? 'border-blue-600 bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300'
                          : 'border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-bold">
                        <Mic className="h-3.5 w-3.5" />
                        Phòng luyện nói
                      </div>
                      <p className="mt-0.5 text-[11px] opacity-75">Mic/Cam · Tối đa 5 người</p>
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Tên phòng
                  </label>
                  <input
                    type="text"
                    maxLength={80}
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder={
                      newRoomType === 'speaking'
                        ? 'Ví dụ: Luyện nói IELTS Part 2 buổi tối'
                        : 'Ví dụ: Cày Reading Part 7 sáng sớm'
                    }
                    className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0D1016] px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Chủ đề / Mô tả ngắn
                  </label>
                  <input
                    type="text"
                    maxLength={140}
                    value={newTopic}
                    onChange={(e) => setNewTopic(e.target.value)}
                    placeholder="Ví dụ: Giao tiếp tiếng Anh 100%, sửa phát âm cùng nhau"
                    className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0D1016] px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                {/* Speaking Capacity (Hard-capped at 5) OR Pomodoro Cadence */}
                {newRoomType === 'speaking' ? (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <label className="font-semibold text-zinc-700 dark:text-zinc-300">
                        Số người tối đa (giới hạn cứng ≤ 5)
                      </label>
                      <span className="font-bold tabular-nums text-blue-600 dark:text-blue-400">
                        {newMaxParticipants} người
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      {[2, 3, 4, 5].map((cap) => (
                        <button
                          key={cap}
                          type="button"
                          data-speaking-cap={cap}
                          onClick={() => setNewMaxParticipants(cap)}
                          className={`rounded-xl border py-2 text-xs font-semibold tabular-nums transition ${
                            newMaxParticipants === cap
                              ? 'border-blue-600 bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300'
                              : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300'
                          }`}
                        >
                          {cap} người
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                      Nhịp Pomodoro
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { id: '25-5' as const, label: '25p học / 5p nghỉ' },
                        { id: '50-10' as const, label: '50p học / 10p nghỉ' },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setNewCadence(opt.id)}
                          className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                            newCadence === opt.id
                              ? 'border-blue-600 bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300'
                              : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Privacy Toggle: Public vs Private (with Password) */}
                <div className="space-y-2 border-t border-zinc-200 dark:border-zinc-800 pt-3">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Quyền truy cập phòng
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      data-room-privacy="public"
                      onClick={() => setNewIsPrivate(false)}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                        !newIsPrivate
                          ? 'border-blue-600 bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300'
                          : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300'
                      }`}
                    >
                      <Globe className="h-3.5 w-3.5" />
                      Công khai
                    </button>
                    <button
                      type="button"
                      data-room-privacy="private"
                      onClick={() => setNewIsPrivate(true)}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                        newIsPrivate
                          ? 'border-blue-600 bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300'
                          : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300'
                      }`}
                    >
                      <Lock className="h-3.5 w-3.5" />
                      Riêng tư (Mật khẩu)
                    </button>
                  </div>

                  {newIsPrivate && (
                    <input
                      type="password"
                      data-room-password-input="true"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Đặt mật khẩu vào phòng (tối thiểu 3 ký tự)..."
                      className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0D1016] px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 focus:border-blue-500 focus:outline-none"
                    />
                  )}
                </div>

                {createError && <p className="text-xs text-rose-600 dark:text-rose-400">{createError}</p>}
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setCreateOpen(false)}
                    className="rounded-lg border border-zinc-200 dark:border-zinc-700 px-3.5 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-200"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={creating}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-4 py-2 text-xs font-semibold text-white"
                  >
                    {creating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Tạo &amp; Vào phòng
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
