import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Loader2,
  Lock,
  MessageSquare,
  Mic,
  MicOff,
  PhoneOff,
  RefreshCw,
  Send,
  Settings2,
  Sparkles,
  Users,
  Video,
  VideoOff,
} from 'lucide-react';
import type {
  IAgoraRTCClient,
  IAgoraRTCRemoteUser,
  ICameraVideoTrack,
  IMicrophoneAudioTrack,
} from 'agora-rtc-sdk-ng';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import {
  formatRelativeTimeVi,
  StudyRoom,
  StudyRoomMessage,
} from '../../types/community';
import {
  fetchStudyRoomMessages,
  sendStudyRoomMessage,
} from '../../services/communityPhase2Service';
import { CommunityAvatar } from './CommunityAvatar';

interface SpeakingRoomViewProps {
  room: StudyRoom;
  roomPassword?: string;
  onLeave: () => void;
}

interface RemotePeerTile {
  uid: number;
  hasAudio: boolean;
  hasVideo: boolean;
  user: IAgoraRTCRemoteUser;
}

const SPEAKING_PROMPTS = [
  {
    tag: 'IELTS Part 2',
    prompt: 'Describe a skill you learned recently that has helped you in work or study.',
    hints: ['What the skill is', 'How you practiced it', 'Why it is useful today'],
  },
  {
    tag: 'TOEIC Speaking',
    prompt: 'Do you prefer working remotely or in a traditional office? Give two clear reasons.',
    hints: ['State your opinion clearly', 'Give 2 supporting examples', 'Summarize briefly'],
  },
  {
    tag: 'IELTS Part 3',
    prompt: 'How has technology changed the way people learn foreign languages over the past decade?',
    hints: ['Access to authentic audio', 'Self-paced practice vs classroom', 'Future trends'],
  },
  {
    tag: 'Giao tiếp công sở',
    prompt: 'Role-play: A client requests an urgent deadline change. Negotiate a realistic schedule politely.',
    hints: ['Acknowledge urgency', 'Explain constraints clearly', 'Propose a concrete timeline'],
  },
  {
    tag: 'IELTS Part 2',
    prompt: 'Talk about a memorable trip or city you visited and would recommend to friends.',
    hints: ['Where & when you went', 'What stood out most', 'Why others would enjoy it'],
  },
];

function userIdToAgoraUid(userId: string | undefined): number {
  if (!userId) return Math.floor(100000 + Math.random() * 800000);
  let hash = 0;
  for (let i = 0; i < userId.length; i += 1) {
    hash = (hash * 31 + userId.charCodeAt(i)) | 0;
  }
  return (Math.abs(hash) % 2000000000) + 1;
}

const RemoteVideoTile: React.FC<{
  peer: RemotePeerTile;
  isSpeaking: boolean;
}> = ({ peer, isSpeaking }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !peer.hasVideo || !peer.user.videoTrack) return;
    peer.user.videoTrack.play(el);
    return () => {
      try {
        peer.user.videoTrack?.stop();
      } catch {
        // Ignore stop errors on unmount
      }
    };
  }, [peer.hasVideo, peer.user]);

  return (
    <div
      className={`relative aspect-video rounded-2xl border bg-zinc-900 overflow-hidden flex items-center justify-center transition ${
        isSpeaking
          ? 'border-blue-500 ring-2 ring-blue-500/60'
          : 'border-zinc-800'
      }`}
    >
      {peer.hasVideo ? (
        <div ref={containerRef} className="h-full w-full" />
      ) : (
        <div className="flex flex-col items-center gap-1.5 pb-6 text-zinc-300">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-zinc-800 border border-zinc-700 text-sm font-bold text-zinc-100">
            U{String(peer.uid).slice(-2)}
          </div>
          <span className="text-[11px] font-medium text-zinc-400">Camera đang tắt</span>
        </div>
      )}

      <div className="absolute inset-x-2.5 bottom-2.5 flex items-center justify-between gap-2">
        <span className="rounded-lg bg-zinc-950/75 backdrop-blur-sm px-2.5 py-1 text-[11px] font-semibold text-zinc-100">
          Học viên #{String(peer.uid).slice(-4)}
        </span>
        <span
          className={`flex h-6 w-6 items-center justify-center rounded-md ${
            peer.hasAudio ? 'bg-zinc-950/75 text-emerald-400' : 'bg-rose-600/90 text-white'
          }`}
        >
          {peer.hasAudio ? <Mic className="h-3.5 w-3.5" /> : <MicOff className="h-3.5 w-3.5" />}
        </span>
      </div>
    </div>
  );
};

export const SpeakingRoomView: React.FC<SpeakingRoomViewProps> = ({
  room,
  roomPassword,
  onLeave,
}) => {
  const { user, userProfile, openAuthModal } = useAuth();

  const [connectionState, setConnectionState] = useState<'connecting' | 'connected' | 'error'>(
    'connecting'
  );
  const [statusError, setStatusError] = useState<string | null>(null);
  const [micEnabled, setMicEnabled] = useState(false);
  const [camEnabled, setCamEnabled] = useState(false);
  const [remotePeers, setRemotePeers] = useState<RemotePeerTile[]>([]);
  const [speakingUids, setSpeakingUids] = useState<Set<number>>(new Set());

  const [mics, setMics] = useState<MediaDeviceInfo[]>([]);
  const [cams, setCams] = useState<MediaDeviceInfo[]>([]);
  const [selectedMicId, setSelectedMicId] = useState<string>('');
  const [selectedCamId, setSelectedCamId] = useState<string>('');
  const [devicePanelOpen, setDevicePanelOpen] = useState(false);

  const [promptIdx, setPromptIdx] = useState(0);
  const [messages, setMessages] = useState<StudyRoomMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [sendingChat, setSendingChat] = useState(false);

  const clientRef = useRef<IAgoraRTCClient | null>(null);
  const audioTrackRef = useRef<IMicrophoneAudioTrack | null>(null);
  const videoTrackRef = useRef<ICameraVideoTrack | null>(null);
  const localVideoContainerRef = useRef<HTMLDivElement | null>(null);
  const localUidRef = useRef<number>(userIdToAgoraUid(user?.id));
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const displayName =
    userProfile?.full_name ||
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email?.split('@')[0] ||
    'Bạn';
  const avatarUrl =
    userProfile?.avatar_url ||
    (user?.user_metadata?.avatar_url as string | undefined) ||
    null;

  const cleanupAgora = useCallback(async () => {
    try {
      if (audioTrackRef.current) {
        audioTrackRef.current.stop();
        audioTrackRef.current.close();
        audioTrackRef.current = null;
      }
    } catch {
      // Ignore
    }
    try {
      if (videoTrackRef.current) {
        videoTrackRef.current.stop();
        videoTrackRef.current.close();
        videoTrackRef.current = null;
      }
    } catch {
      // Ignore
    }
    try {
      if (clientRef.current) {
        await clientRef.current.leave();
        clientRef.current.removeAllListeners();
        clientRef.current = null;
      }
    } catch {
      // Ignore
    }
    setMicEnabled(false);
    setCamEnabled(false);
    setRemotePeers([]);
  }, []);

  // Connect to Agora RTC channel cleanly
  useEffect(() => {
    let cancelled = false;

    const connect = async () => {
      setConnectionState('connecting');
      setStatusError(null);

      try {
        const sessionRes = supabase ? await supabase.auth.getSession() : null;
        const accessToken = sessionRes?.data?.session?.access_token || '';

        const tokenRes = await fetch('/api/agora-token', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
          },
          body: JSON.stringify({
            roomId: room.id,
            uid: localUidRef.current,
            password: roomPassword || '',
            currentParticipants: 0,
          }),
        });

        const payload = (await tokenRes.json().catch(() => ({}))) as {
          appId?: string;
          token?: string;
          channelName?: string;
          uid?: number;
          error?: string;
        };

        if (!tokenRes.ok || !payload.appId || !payload.token || !payload.channelName) {
          if (!cancelled) {
            setConnectionState('error');
            setStatusError(
              payload.error ||
                'Không thể lấy mã kết nối kênh thoại Agora. Bạn vẫn có thể sử dụng chat & chủ đề nói bên cạnh.'
            );
          }
          return;
        }

        const AgoraRTC = (await import('agora-rtc-sdk-ng')).default;
        AgoraRTC.setLogLevel(3); // Warning & Error only

        if (cancelled) return;

        const client = AgoraRTC.createClient({ mode: 'rtc', codec: 'vp8' });
        clientRef.current = client;

        client.on('user-published', async (remoteUser, mediaType) => {
          try {
            await client.subscribe(remoteUser, mediaType);
            if (mediaType === 'audio') {
              remoteUser.audioTrack?.play();
            }
            const numericUid = Number(remoteUser.uid);
            setRemotePeers((prev) => {
              const idx = prev.findIndex((p) => p.uid === numericUid);
              const nextTile: RemotePeerTile = {
                uid: numericUid,
                hasAudio: Boolean(remoteUser.hasAudio),
                hasVideo: Boolean(remoteUser.hasVideo),
                user: remoteUser,
              };
              if (idx >= 0) {
                const clone = [...prev];
                clone[idx] = nextTile;
                return clone;
              }
              return [...prev, nextTile].slice(0, 4);
            });
          } catch {
            // Ignore subscribe race
          }
        });

        client.on('user-unpublished', (remoteUser) => {
          const numericUid = Number(remoteUser.uid);
          setRemotePeers((prev) =>
            prev.map((p) =>
              p.uid === numericUid
                ? {
                    ...p,
                    hasAudio: Boolean(remoteUser.hasAudio),
                    hasVideo: Boolean(remoteUser.hasVideo),
                    user: remoteUser,
                  }
                : p
            )
          );
        });

        client.on('user-left', (remoteUser) => {
          const numericUid = Number(remoteUser.uid);
          setRemotePeers((prev) => prev.filter((p) => p.uid !== numericUid));
        });

        client.enableAudioVolumeIndicator();
        client.on('volume-indicator', (volumes) => {
          const active = new Set<number>();
          for (const v of volumes) {
            if (v.level > 12) {
              const uidNum = Number(v.uid) === 0 ? localUidRef.current : Number(v.uid);
              active.add(uidNum);
            }
          }
          setSpeakingUids(active);
        });

        await client.join(payload.appId, payload.channelName, payload.token, payload.uid || localUidRef.current);

        if (cancelled) {
          await cleanupAgora();
          return;
        }

        // Enumerate devices safely (without forcing permission popup until user clicks Mic/Cam)
        try {
          const [micList, camList] = await Promise.all([
            AgoraRTC.getMicrophones().catch(() => []),
            AgoraRTC.getCameras().catch(() => []),
          ]);
          if (!cancelled) {
            setMics(micList);
            setCams(camList);
            if (micList[0]?.deviceId) setSelectedMicId(micList[0].deviceId);
            if (camList[0]?.deviceId) setSelectedCamId(camList[0].deviceId);
          }
        } catch {
          // Ignore enumeration denial
        }

        setConnectionState('connected');
      } catch (err) {
        if (!cancelled) {
          setConnectionState('error');
          setStatusError(
            err instanceof Error
              ? err.message
              : 'Không thể kết nối phòng luyện nói Agora lúc này.'
          );
        }
      }
    };

    void connect();

    return () => {
      cancelled = true;
      void cleanupAgora();
    };
  }, [room.id, roomPassword, cleanupAgora]);

  // Play local video into container when enabled
  useEffect(() => {
    if (camEnabled && videoTrackRef.current && localVideoContainerRef.current) {
      videoTrackRef.current.play(localVideoContainerRef.current);
    }
  }, [camEnabled]);

  // Load room messages & subscribe realtime
  useEffect(() => {
    let active = true;
    void fetchStudyRoomMessages(room.id).then((list) => {
      if (active) setMessages(list);
    });

    if (!supabase || room.id.startsWith('preview-')) {
      return () => {
        active = false;
      };
    }

    const ch = supabase
      .channel(`speaking-chat-${room.id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'study_room_messages', filter: `room_id=eq.${room.id}` },
        () => {
          void fetchStudyRoomMessages(room.id).then((list) => {
            if (active) setMessages(list);
          });
        }
      )
      .subscribe();

    return () => {
      active = false;
      void supabase?.removeChannel(ch);
    };
  }, [room.id]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleToggleMic = async () => {
    const client = clientRef.current;
    if (!client || connectionState !== 'connected') {
      setStatusError('Kênh thoại chưa sẵn sàng. Kiểm tra cấu hình Agora hoặc tải lại phòng.');
      return;
    }

    if (micEnabled && audioTrackRef.current) {
      await audioTrackRef.current.setEnabled(false);
      setMicEnabled(false);
      return;
    }

    try {
      setStatusError(null);
      if (audioTrackRef.current) {
        await audioTrackRef.current.setEnabled(true);
        setMicEnabled(true);
        return;
      }
      const AgoraRTC = (await import('agora-rtc-sdk-ng')).default;
      const track = await AgoraRTC.createMicrophoneAudioTrack(
        selectedMicId ? { microphoneId: selectedMicId } : undefined
      );
      audioTrackRef.current = track;
      await client.publish([track]);
      setMicEnabled(true);
    } catch {
      setStatusError('Trình duyệt từ chối quyền Micro hoặc không tìm thấy thiết bị thu âm.');
    }
  };

  const handleToggleCam = async () => {
    const client = clientRef.current;
    if (!client || connectionState !== 'connected') {
      setStatusError('Kênh thoại chưa sẵn sàng. Kiểm tra cấu hình Agora hoặc tải lại phòng.');
      return;
    }

    if (camEnabled && videoTrackRef.current) {
      await videoTrackRef.current.setEnabled(false);
      setCamEnabled(false);
      return;
    }

    try {
      setStatusError(null);
      if (videoTrackRef.current) {
        await videoTrackRef.current.setEnabled(true);
        setCamEnabled(true);
        return;
      }
      const AgoraRTC = (await import('agora-rtc-sdk-ng')).default;
      const track = await AgoraRTC.createCameraVideoTrack(
        selectedCamId ? { cameraId: selectedCamId } : undefined
      );
      videoTrackRef.current = track;
      await client.publish([track]);
      setCamEnabled(true);
    } catch {
      setStatusError('Trình duyệt từ chối quyền Camera hoặc không tìm thấy webcam.');
    }
  };

  const handleSwitchMic = async (deviceId: string) => {
    setSelectedMicId(deviceId);
    if (audioTrackRef.current && deviceId) {
      try {
        await audioTrackRef.current.setDevice(deviceId);
      } catch {
        // Ignore
      }
    }
  };

  const handleSwitchCam = async (deviceId: string) => {
    setSelectedCamId(deviceId);
    if (videoTrackRef.current && deviceId) {
      try {
        await videoTrackRef.current.setDevice(deviceId);
      } catch {
        // Ignore
      }
    }
  };

  const handleLeaveClean = async () => {
    await cleanupAgora();
    onLeave();
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    if (!user) {
      openAuthModal('signin');
      return;
    }
    setSendingChat(true);
    const { message } = await sendStudyRoomMessage({
      roomId: room.id,
      authorId: user.id,
      content: chatInput.trim(),
    });
    setSendingChat(false);
    if (message) {
      setMessages((prev) => [...prev, message]);
      setChatInput('');
    }
  };

  const totalOnline = 1 + remotePeers.length;
  const maxCap = Math.min(5, room.max_participants || 5);
  const activePrompt = SPEAKING_PROMPTS[promptIdx % SPEAKING_PROMPTS.length];
  const localIsSpeaking = speakingUids.has(localUidRef.current) && micEnabled;

  return (
    <div data-speaking-room-view="true" className="space-y-4">
      {/* Top Room Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--g-surface)] px-4 py-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={handleLeaveClean}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--g-main)] hover:border-blue-500 px-3 py-1.5 text-xs font-semibold text-[var(--ink)] transition shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Danh sách phòng</span>
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="truncate text-sm sm:text-base font-bold text-[var(--ink)]">
                {room.name}
              </h2>
              <span className="inline-flex items-center gap-1 rounded-md border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 px-2 py-0.5 text-[11px] font-semibold text-blue-700 dark:text-blue-300">
                <Mic className="h-3 w-3" />
                Phòng luyện nói
              </span>
              {room.is_private && (
                <span className="inline-flex items-center gap-1 rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                  <Lock className="h-3 w-3" />
                  Riêng tư
                </span>
              )}
            </div>
            <p className="text-xs text-[var(--ink-muted)] truncate">{room.topic}</p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--g-main)] px-3 py-1.5 text-xs font-semibold tabular-nums text-[var(--ink-2)]">
          <Users className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
          {totalOnline}/{maxCap} người
        </span>
      </div>

      {/* Warning / Status Banner */}
      {statusError && (
        <div className="rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/25 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <p className="leading-relaxed">{statusError}</p>
        </div>
      )}

      {/* Main Layout: Left Video Grid + Controls | Right Speaking Prompt + Chat */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <div className="xl:col-span-8 space-y-4">
          {/* Video / Audio Tiles Grid (Max 5) */}
          <div className="rounded-2xl border border-[var(--border)] bg-zinc-950 p-3.5 sm:p-4 space-y-3" data-preserve-dark="true">
            {connectionState === 'connecting' && (
              <div className="flex items-center gap-2 text-xs text-zinc-400 px-1">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-400" />
                <span>Đang kết nối kênh thoại Agora...</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {/* Local Participant Tile */}
              <div
                className={`relative aspect-video rounded-2xl border bg-zinc-900 overflow-hidden flex items-center justify-center transition ${
                  localIsSpeaking
                    ? 'border-blue-500 ring-2 ring-blue-500/60'
                    : 'border-zinc-800'
                }`}
              >
                {camEnabled ? (
                  <div ref={localVideoContainerRef} className="h-full w-full" />
                ) : (
                  <div className="flex flex-col items-center gap-1.5 pb-6">
                    <CommunityAvatar name={displayName} avatarUrl={avatarUrl} size="md" />
                    <span className="text-[11px] font-medium text-zinc-400">
                      Camera đang tắt
                    </span>
                  </div>
                )}

                <div className="absolute inset-x-2.5 bottom-2.5 flex items-center justify-between gap-2">
                  <span className="rounded-lg bg-zinc-950/75 backdrop-blur-sm px-2.5 py-1 text-[11px] font-semibold text-zinc-100 truncate max-w-[75%]">
                    {displayName === 'Bạn' ? 'Bạn' : `${displayName} (Bạn)`}
                  </span>
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-md ${
                      micEnabled ? 'bg-zinc-950/75 text-emerald-400' : 'bg-rose-600/90 text-white'
                    }`}
                  >
                    {micEnabled ? <Mic className="h-3.5 w-3.5" /> : <MicOff className="h-3.5 w-3.5" />}
                  </span>
                </div>
              </div>

              {/* Remote Participants */}
              {remotePeers.map((peer) => (
                <RemoteVideoTile
                  key={peer.uid}
                  peer={peer}
                  isSpeaking={speakingUids.has(peer.uid) && peer.hasAudio}
                />
              ))}

              {/* Remaining Empty Seats up to maxCap */}
              {Array.from({ length: Math.max(0, maxCap - totalOnline) }).map((_, i) => (
                <div
                  key={`empty-${i}`}
                  className="aspect-video rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/40 flex flex-col items-center justify-center gap-1 text-zinc-500"
                >
                  <Users className="h-5 w-5 opacity-50" />
                  <span className="text-[11px] font-medium">Chỗ trống #{totalOnline + i + 1}</span>
                </div>
              ))}
            </div>

            {/* Clean Control Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-zinc-800/90">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-speaking-mic-btn="true"
                  onClick={handleToggleMic}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                    micEnabled
                      ? 'bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border border-zinc-700'
                      : 'bg-rose-600 hover:bg-rose-700 text-white'
                  }`}
                >
                  {micEnabled ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
                  <span>{micEnabled ? 'Tắt Micro' : 'Bật Micro'}</span>
                </button>

                <button
                  type="button"
                  data-speaking-cam-btn="true"
                  onClick={handleToggleCam}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                    camEnabled
                      ? 'bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border border-zinc-700'
                      : 'bg-zinc-800/80 hover:bg-zinc-700 text-zinc-300 border border-zinc-700'
                  }`}
                >
                  {camEnabled ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
                  <span>{camEnabled ? 'Tắt Camera' : 'Bật Camera'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setDevicePanelOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 px-3 py-2 text-xs font-semibold text-zinc-300 transition"
                >
                  <Settings2 className="h-4 w-4" />
                  <span className="hidden sm:inline">Thiết bị</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleLeaveClean}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 px-4 py-2 text-xs font-semibold text-white transition"
              >
                <PhoneOff className="h-4 w-4" />
                <span>Rời phòng</span>
              </button>
            </div>

            {devicePanelOpen && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-zinc-800 bg-zinc-900/90 p-3 text-xs">
                <div className="space-y-1">
                  <label className="block font-semibold text-zinc-400">Micro đầu vào</label>
                  <select
                    value={selectedMicId}
                    onChange={(e) => handleSwitchMic(e.target.value)}
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100"
                  >
                    {mics.length === 0 ? (
                      <option value="">Mặc định hệ thống</option>
                    ) : (
                      mics.map((m) => (
                        <option key={m.deviceId} value={m.deviceId}>
                          {m.label || `Micro ${m.deviceId.slice(0, 6)}`}
                        </option>
                      ))
                    )}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block font-semibold text-zinc-400">Camera đầu vào</label>
                  <select
                    value={selectedCamId}
                    onChange={(e) => handleSwitchCam(e.target.value)}
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100"
                  >
                    {cams.length === 0 ? (
                      <option value="">Mặc định hệ thống</option>
                    ) : (
                      cams.map((c) => (
                        <option key={c.deviceId} value={c.deviceId}>
                          {c.label || `Camera ${c.deviceId.slice(0, 6)}`}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Panel: Speaking Topic Prompts + Quick Room Chat */}
        <div className="xl:col-span-4 space-y-4">
          {/* Speaking Topic Cue Card */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--g-surface)] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 dark:text-blue-400">
                <Sparkles className="h-3.5 w-3.5" />
                Gợi ý chủ đề Speaking · {activePrompt.tag}
              </span>
              <button
                type="button"
                onClick={() => setPromptIdx((i) => i + 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2 py-1 text-[11px] font-semibold text-[var(--ink-2)] hover:border-blue-500 transition"
              >
                <RefreshCw className="h-3 w-3" />
                Đổi đề
              </button>
            </div>
            <p className="text-sm font-semibold text-[var(--ink)] leading-relaxed">
              {activePrompt.prompt}
            </p>
            <ul className="space-y-1 text-xs text-[var(--ink-muted)] list-disc pl-4">
              {activePrompt.hints.map((h, i) => (
                <li key={i}>{h}</li>
              ))}
            </ul>
          </div>

          {/* Quick Chat */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--g-surface)] flex flex-col h-[340px] overflow-hidden">
            <div className="shrink-0 flex items-center gap-2 border-b border-[var(--border)] px-4 py-3">
              <MessageSquare className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <h3 className="text-xs font-bold text-[var(--ink)]">Chat nhanh trong phòng</h3>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 space-y-2.5">
              {messages.length === 0 ? (
                <p className="text-xs text-[var(--ink-muted)] text-center py-8">
                  Gửi lời chào hoặc từ vựng hay cho mọi người trong phòng luyện nói.
                </p>
              ) : (
                messages.map((m) => (
                  <div key={m.id} className="space-y-0.5">
                    <div className="flex items-baseline gap-2">
                      <span className="text-xs font-semibold text-[var(--ink)]">
                        {m.author?.display_name || 'Học viên'}
                      </span>
                      <span className="text-[10px] text-[var(--ink-muted)]">
                        {formatRelativeTimeVi(m.created_at)}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--ink-2)] leading-relaxed break-words">
                      {m.content}
                    </p>
                  </div>
                ))
              )}
              <div ref={chatEndRef} />
            </div>

            <form
              onSubmit={handleSendChat}
              className="shrink-0 flex items-center gap-2 border-t border-[var(--border)] p-2.5"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Nhắn tin..."
                className="flex-1 min-w-0 rounded-lg border border-[var(--border)] bg-[var(--g-main)] px-3 py-1.5 text-xs text-[var(--ink)] focus:border-blue-600 focus:outline-none"
              />
              <button
                type="submit"
                disabled={sendingChat || !chatInput.trim()}
                aria-label="Gửi tin nhắn"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white transition"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
