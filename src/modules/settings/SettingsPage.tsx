import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  AtSign,
  Ban,
  Camera,
  Check,
  Copy,
  Download,
  EyeOff,
  Globe,
  GraduationCap,
  Keyboard,
  Link2,
  Loader2,
  LogOut,
  Monitor,
  Moon,
  Palette,
  RefreshCw,
  Shield,
  Sliders,
  Sun,
  Target,
  Trash2,
  User,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import { MotionPreference, ThemePreference, useTheme } from '../../context/ThemeContext';
import {
  DailyMinutesGoal,
  EnglishAccentPref,
  ExamTrack,
  FeedVisibility,
  minutesGoalToDailyWords,
  useSettings,
} from '../../context/SettingsContext';
import { isKeyTickEnabled, setKeyTickEnabled, subscribeKeyTickEnabled } from '../../lib/soundEffects';
import { speakText } from '../../utils/speech';
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock';
import {
  AccountProfileDetails,
  BlockedUserRow,
  deleteMyAccountData,
  exportMyLearningDataJson,
  fetchAccountProfileDetails,
  fetchBlockedUsers,
  getLocalBioHtml,
  getLocalInviteCode,
  getNextUsernameChangeDate,
  regenerateInviteCode,
  saveProfileBio,
  signOutOtherDevices,
  unblockUser,
  updateDisplayName,
  updateUsername,
  uploadAndSaveAvatar,
  USERNAME_REGEX,
} from '../../services/settingsService';
import {
  RichBioEditor,
  sanitizeBioHtml,
  stripBioHtmlToPlain,
} from '../../components/RichBioEditor';

const ANCHOR_TABS = [
  { id: 'ho-so', label: 'Hồ sơ', icon: User },
  { id: 'ban-be', label: 'Bạn bè', icon: Users },
  { id: 'trinh-do', label: 'Trình độ', icon: GraduationCap },
  { id: 'muc-tieu', label: 'Mục tiêu', icon: Target },
  { id: 'giong', label: 'Giọng tiếng Anh', icon: Volume2 },
  { id: 'giao-dien', label: 'Giao diện', icon: Palette },
  { id: 'quyen-rieng-tu', label: 'Quyền riêng tư', icon: Shield },
  { id: 'tai-khoan', label: 'Tài khoản', icon: Sliders },
] as const;

const LEVELS_BY_TRACK: Record<ExamTrack, { label: string; sub: string }[]> = {
  toeic: [
    { label: '≤220', sub: 'Mới bắt đầu (A1)' },
    { label: '225–549', sub: 'Nền tảng (A2–B1)' },
    { label: '550–784', sub: 'Trung cấp (B1+)' },
    { label: '785–944', sub: 'Thành thạo (B2)' },
    { label: '945–990', sub: 'Chuyên nghiệp (C1)' },
  ],
  ielts: [
    { label: '≤4.5', sub: 'Nền tảng' },
    { label: '5.0–5.5', sub: 'Tiền trung cấp' },
    { label: '6.0–6.5', sub: 'Trung cấp khá' },
    { label: '7.0–7.5', sub: 'Khá giỏi' },
    { label: '8.0+', sub: 'Xuất sắc' },
  ],
  general: [
    { label: 'A1', sub: 'Sơ cấp' },
    { label: 'A2', sub: 'Cơ bản' },
    { label: 'B1', sub: 'Trung cấp' },
    { label: 'B2', sub: 'Trung cao cấp' },
    { label: 'C1+', sub: 'Nâng cao' },
  ],
};

const TARGET_PRESETS: Record<ExamTrack, string[]> = {
  toeic: ['TOEIC 550', 'TOEIC 650', 'TOEIC 750', 'TOEIC 850', 'TOEIC 900+'],
  ielts: ['IELTS 6.0', 'IELTS 6.5', 'IELTS 7.0', 'IELTS 7.5', 'IELTS 8.0+'],
  general: ['Giao tiếp tự tin (B1)', 'Thành thạo công sở (B2)', 'Học thuật nâng cao (C1)'],
};

export const SettingsPage: React.FC = () => {
  const { user, userProfile, openAuthModal } = useAuth();
  const {
    vocabProgress,
    customWords,
    notes,
    examHistory,
    ieltsHistory,
    writingHistory,
    profile,
    setDailyGoal,
    signOutAndClear,
  } = useApp();
  const { themePreference, setTheme, motionPreference, setMotionPreference } = useTheme();
  const { prefs, updatePrefs } = useSettings();
  const navigate = useNavigate();

  const [activeAnchor, setActiveAnchor] = useState<string>('ho-so');
  const [accountDetails, setAccountDetails] = useState<AccountProfileDetails | null>(null);
  const [displayNameInput, setDisplayNameInput] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [bioHtmlInput, setBioHtmlInput] = useState<string>(() => getLocalBioHtml(null));
  const [savingBio, setSavingBio] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [usernameInput, setUsernameInput] = useState('');
  const [savingUsername, setSavingUsername] = useState(false);
  const [inviteCode, setInviteCode] = useState('');
  const [regeneratingLink, setRegeneratingLink] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);

  const [blockedUsers, setBlockedUsers] = useState<BlockedUserRow[]>([]);
  const [unblockingId, setUnblockingId] = useState<string | null>(null);

  const [editingGoal, setEditingGoal] = useState(false);
  const [goalDraft, setGoalDraft] = useState(prefs.targetGoalLabel);

  const [keyTickOn, setKeyTickOn] = useState<boolean>(() => isKeyTickEnabled());
  const [statusNotice, setStatusNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [signingOutOthers, setSigningOutOthers] = useState(false);

  // Delete account confirmation modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  useBodyScrollLock(deleteModalOpen);

  useEffect(() => {
    return subscribeKeyTickEnabled((v) => setKeyTickOn(v));
  }, []);

  useEffect(() => {
    setGoalDraft(prefs.targetGoalLabel);
  }, [prefs.targetGoalLabel]);

  useEffect(() => {
    const uid = user?.id;
    if (!uid) {
      setAccountDetails(null);
      setDisplayNameInput('');
      setBioHtmlInput(getLocalBioHtml(null));
      setUsernameInput('');
      setInviteCode('');
      setBlockedUsers([]);
      return;
    }

    let active = true;
    const fallbackName =
      userProfile?.full_name ||
      (user.user_metadata?.full_name as string | undefined) ||
      user.email?.split('@')[0] ||
      'Học viên';
    setDisplayNameInput(fallbackName);
    setBioHtmlInput(getLocalBioHtml(uid));
    setInviteCode(getLocalInviteCode(uid));

    void fetchAccountProfileDetails(uid).then((details) => {
      if (!active || !details) return;
      setAccountDetails(details);
      setDisplayNameInput(details.display_name || fallbackName);
      if (details.bio_html) {
        setBioHtmlInput(details.bio_html);
      } else if (details.bio) {
        setBioHtmlInput(`<p>${details.bio}</p>`);
      }
      setUsernameInput(details.username || '');
      if (details.invite_code) setInviteCode(details.invite_code);
    });

    void fetchBlockedUsers(uid).then((list) => {
      if (active) setBlockedUsers(list);
    });

    return () => {
      active = false;
    };
  }, [user, userProfile?.full_name]);

  const showNotice = (type: 'ok' | 'err', text: string) => {
    setStatusNotice({ type, text });
    window.setTimeout(() => {
      setStatusNotice((cur) => (cur?.text === text ? null : cur));
    }, 3600);
  };

  const scrollToSection = (id: string) => {
    setActiveAnchor(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: motionPreference === 'reduced' ? 'auto' : 'smooth', block: 'start' });
    }
  };

  const avatarUrl =
    accountDetails?.avatar_url ||
    userProfile?.avatar_url ||
    (user?.user_metadata?.avatar_url as string | undefined) ||
    null;

  const displayInitial = (displayNameInput || user?.email || 'U').trim().slice(0, 1).toUpperCase();
  const nextUsernameChangeDate = getNextUsernameChangeDate(
    accountDetails?.username_updated_at || null
  );

  const inviteHandle = accountDetails?.username || (user ? user.id.slice(0, 8) : 'ban-hoc');
  const inviteUrl =
    typeof window !== 'undefined' && user
      ? `${window.location.origin}/invite/@${inviteHandle}?code=${inviteCode || getLocalInviteCode(user.id)}`
      : '';

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !user) return;
    setUploadingAvatar(true);
    const res = await uploadAndSaveAvatar(user.id, file);
    setUploadingAvatar(false);
    if (res.error || !res.url) {
      showNotice('err', res.error || 'Không thể cập nhật ảnh đại diện.');
      return;
    }
    setAccountDetails((prev) =>
      prev ? { ...prev, avatar_url: res.url } : {
        id: user.id,
        display_name: displayNameInput || 'Học viên',
        avatar_url: res.url,
        username: null,
        username_updated_at: null,
        invite_code: inviteCode,
        target_goal: prefs.targetGoalLabel,
        hide_from_leaderboard: prefs.hideFromLeaderboard,
      }
    );
    showNotice('ok', 'Đã cập nhật ảnh đại diện (.webp).');
  };

  const handleSaveDisplayName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('signin');
      return;
    }
    setSavingName(true);
    const res = await updateDisplayName(user.id, displayNameInput);
    setSavingName(false);
    if (!res.ok) {
      showNotice('err', res.error || 'Không thể lưu tên hiển thị.');
      return;
    }
    setAccountDetails((prev) =>
      prev ? { ...prev, display_name: displayNameInput.trim() } : prev
    );
    showNotice('ok', 'Đã lưu tên hiển thị mới.');
  };

  const handleSaveUsername = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('signin');
      return;
    }
    setSavingUsername(true);
    const res = await updateUsername(
      user.id,
      usernameInput,
      accountDetails?.username_updated_at || null
    );
    setSavingUsername(false);
    if (!res.ok) {
      showNotice('err', res.error || 'Không thể cập nhật @ID.');
      return;
    }
    setUsernameInput(res.username || '');
    setAccountDetails((prev) =>
      prev
        ? {
            ...prev,
            username: res.username || prev.username,
            username_updated_at: res.updatedAt || prev.username_updated_at,
          }
        : prev
    );
    showNotice('ok', `Đã lưu ID @${res.username}.`);
  };

  const handleCopyInvite = async () => {
    if (!inviteUrl) return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedInvite(true);
      window.setTimeout(() => setCopiedInvite(false), 1800);
    } catch {
      showNotice('err', 'Không thể sao chép vào bộ nhớ tạm.');
    }
  };

  const handleRegenerateInvite = async () => {
    if (!user) return;
    setRegeneratingLink(true);
    const res = await regenerateInviteCode(user.id);
    setRegeneratingLink(false);
    setInviteCode(res.code);
    showNotice('ok', 'Đã tạo liên kết mời mới.');
  };

  const handleUnblock = async (blockedId: string) => {
    if (!user) return;
    setUnblockingId(blockedId);
    const res = await unblockUser(user.id, blockedId);
    setUnblockingId(null);
    if (res.ok) {
      setBlockedUsers((prev) => prev.filter((b) => b.blocked_id !== blockedId));
      showNotice('ok', 'Đã bỏ chặn tài khoản.');
    } else {
      showNotice('err', res.error || 'Không thể bỏ chặn.');
    }
  };

  const handleSelectTrack = (track: ExamTrack) => {
    const firstLevel = LEVELS_BY_TRACK[track][2]?.label || LEVELS_BY_TRACK[track][0].label;
    const defaultTarget = TARGET_PRESETS[track][2] || TARGET_PRESETS[track][0];
    updatePrefs({ examTrack: track, currentLevel: firstLevel, targetGoalLabel: defaultTarget });
  };

  const handleSelectDailyMinutes = (mins: DailyMinutesGoal) => {
    updatePrefs({ dailyMinutesGoal: mins });
    setDailyGoal(minutesGoalToDailyWords(mins));
    showNotice('ok', `Đã đặt mục tiêu ${mins} phút/ngày (${minutesGoalToDailyWords(mins)} từ/ngày).`);
  };

  const handleSaveTargetGoal = () => {
    const clean = goalDraft.trim();
    if (!clean) return;
    updatePrefs({ targetGoalLabel: clean });
    setEditingGoal(false);
    showNotice('ok', `Đã cập nhật cấp muốn đạt: ${clean}.`);
  };

  const handleExportData = () => {
    exportMyLearningDataJson({
      profile,
      preferences: prefs,
      vocabProgress,
      customWords,
      notes,
      examHistory,
      ieltsHistory,
      writingHistory,
    });
    showNotice('ok', 'Đã xuất tệp sao lưu dữ liệu học tập (.json).');
  };

  const handleSignOutOthers = async () => {
    if (!user) {
      openAuthModal('signin');
      return;
    }
    setSigningOutOthers(true);
    const res = await signOutOtherDevices();
    setSigningOutOthers(false);
    if (res.ok) {
      showNotice('ok', 'Đã đăng xuất khỏi tất cả thiết bị khác.');
    } else {
      showNotice('err', res.error || 'Không thể đăng xuất thiết bị khác.');
    }
  };

  const expectedDeletePhrase = user?.email || 'XOA TAI KHOAN';

  const handleConfirmDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (deleteConfirmText.trim() !== expectedDeletePhrase) return;
    setDeletingAccount(true);
    const res = await deleteMyAccountData();
    setDeletingAccount(false);
    if (!res.ok) {
      showNotice('err', res.error || 'Không thể xóa tài khoản lúc này.');
      return;
    }
    setDeleteModalOpen(false);
    await signOutAndClear();
    navigate('/vocabulary', { replace: true });
  };

  const sectionCardCls =
    'scroll-mt-28 rounded-2xl border border-[var(--border)] bg-[var(--g-surface)] p-5 sm:p-6 space-y-5 flex flex-col';

  const pillToggleCls = (active: boolean) =>
    `rounded-xl border px-3 py-2 text-xs font-semibold transition text-left ${
      active
        ? 'border-blue-600 dark:border-blue-500 bg-blue-50/80 dark:bg-blue-950/35 text-blue-700 dark:text-blue-300'
        : 'border-[var(--border)] bg-[var(--g-main)] text-[var(--ink-2)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]'
    }`;

  return (
    <div className="mx-auto max-w-[1280px] space-y-6 pb-12">
      {/* Header */}
      <header className="space-y-1.5">
        <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[var(--ink)]">
          Cài đặt
        </h1>
        <p className="text-sm text-[var(--ink-muted)]">
          Tùy chỉnh hồ sơ học viên, mục tiêu luyện thi, giọng phát âm mặc định, giao diện và quyền riêng tư.
        </p>
      </header>

      {/* Sticky Anchor Pills Bar */}
      <nav
        aria-label="Phân mục cài đặt"
        className="sticky top-14 md:top-16 z-20 -mx-1 px-1 py-2 bg-[var(--g-main)]/95 backdrop-blur-md border-b border-[var(--border)]"
      >
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {ANCHOR_TABS.map((t) => {
            const Icon = t.icon;
            const active = activeAnchor === t.id;
            return (
              <button
                key={t.id}
                type="button"
                data-settings-anchor={t.id}
                onClick={() => scrollToSection(t.id)}
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-blue-600 text-white dark:text-white'
                    : 'border border-[var(--border)] bg-[var(--g-surface)] text-[var(--ink-2)] hover:text-[var(--ink)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Live Status Toast Banner */}
      {statusNotice && (
        <div
          role="status"
          className={`rounded-xl border px-4 py-2.5 text-xs font-semibold flex items-center gap-2 ${
            statusNotice.type === 'ok'
              ? 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-800 dark:text-emerald-200'
              : 'border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/35 text-rose-800 dark:text-rose-200'
          }`}
        >
          {statusNotice.type === 'ok' ? (
            <Check className="h-4 w-4 shrink-0" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          )}
          <span>{statusNotice.text}</span>
        </div>
      )}

      {/* 2-Column Clean Settings Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* ==================== 1. HỒ SƠ (#ho-so) ==================== */}
        <section id="ho-so" className={sectionCardCls}>
          <div className="flex items-center gap-2.5 border-b border-[var(--border)] pb-3.5">
            <User className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <div>
              <h2 className="text-base font-bold text-[var(--ink)]">Hồ sơ</h2>
              <p className="text-xs text-[var(--ink-muted)]">
                Ảnh đại diện và tên hiển thị trên Cộng đồng &amp; phòng học
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="relative h-16 w-16 shrink-0 rounded-full bg-blue-600 text-white font-bold text-xl flex items-center justify-center overflow-hidden border border-[var(--border)]">
              {avatarUrl ? (
                <img src={avatarUrl} alt="Ảnh đại diện" className="h-full w-full object-cover" />
              ) : (
                displayInitial
              )}
              {uploadingAvatar && (
                <div className="absolute inset-0 bg-zinc-950/60 flex items-center justify-center">
                  <Loader2 className="h-5 w-5 animate-spin text-white" />
                </div>
              )}
            </div>

            <div className="space-y-1.5 min-w-0">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleAvatarChange}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingAvatar}
                onClick={() => {
                  if (!user) {
                    openAuthModal('signin');
                    return;
                  }
                  fileInputRef.current?.click();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--g-main)] hover:border-blue-500 px-3 py-1.5 text-xs font-semibold text-[var(--ink)] transition"
              >
                <Camera className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                <span>Đổi ảnh đại diện</span>
              </button>
              <p className="text-[11px] text-[var(--ink-muted)]">
                Tự động nén sang .webp gọn nhẹ, tối đa 5MB.
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveDisplayName} className="space-y-2.5">
            <label htmlFor="settings-display-name" className="block text-xs font-semibold text-[var(--ink-2)]">
              Tên hiển thị
            </label>
            <div className="flex gap-2">
              <input
                id="settings-display-name"
                type="text"
                value={displayNameInput}
                onChange={(e) => setDisplayNameInput(e.target.value)}
                placeholder="Nhập tên của bạn..."
                className="flex-1 min-w-0 rounded-xl border border-[var(--border)] bg-[var(--g-main)] px-3 py-2 text-sm text-[var(--ink)] focus:border-blue-600 focus:outline-none"
              />
              <button
                type="submit"
                disabled={savingName || !displayNameInput.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 px-4 py-2 text-xs font-semibold text-white dark:text-white transition shrink-0"
              >
                {savingName ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Lưu'}
              </button>
            </div>
          </form>

          {/* Rich Bio Editor (Color + Highlight + Links + Interest Tags) */}
          <div className="space-y-2.5 pt-2 border-t border-[var(--border)]">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="block text-xs font-semibold text-[var(--ink-2)]">
                  Giới thiệu bản thân (Bio đa sắc)
                </span>
                <p className="text-[11px] text-[var(--ink-muted)]">
                  Hỗ trợ màu chữ, highlight, danh sách, liên kết GitHub/Blog hiển thị trên hồ sơ công khai.
                </p>
              </div>
              <Link
                to={`/profile/${user?.id || 'me'}`}
                className="shrink-0 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline"
              >
                Xem hồ sơ
              </Link>
            </div>

            <RichBioEditor value={bioHtmlInput} onChange={setBioHtmlInput} />

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                data-save-bio-btn="true"
                disabled={savingBio}
                onClick={async () => {
                  setSavingBio(true);
                  const cleanHtml = sanitizeBioHtml(bioHtmlInput);
                  const plainText = stripBioHtmlToPlain(cleanHtml);
                  const res = await saveProfileBio(user?.id, {
                    bioHtml: cleanHtml,
                    bioPlain: plainText,
                  });
                  setSavingBio(false);
                  if (res.ok) {
                    showNotice(
                      'ok',
                      res.syncedCloud
                        ? 'Đã lưu lời giới thiệu lên hồ sơ công khai.'
                        : 'Đã lưu lời giới thiệu trên trình duyệt (đăng nhập để đồng bộ lên đám mây).'
                    );
                  } else {
                    showNotice('err', res.error || 'Không thể lưu lời giới thiệu.');
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-4 py-2 text-xs font-semibold text-white dark:text-white transition"
              >
                {savingBio ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                <span>Lưu giới thiệu</span>
              </button>
            </div>
          </div>
        </section>

        {/* ==================== 2. BẠN BÈ (#ban-be) ==================== */}
        <section id="ban-be" className={sectionCardCls}>
          <div className="flex items-center gap-2.5 border-b border-[var(--border)] pb-3.5">
            <Users className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <div>
              <h2 className="text-base font-bold text-[var(--ink)]">Bạn bè</h2>
              <p className="text-xs text-[var(--ink-muted)]">
                ID định danh, liên kết mời kết bạn và danh sách chặn
              </p>
            </div>
          </div>

          {/* @username form */}
          <form onSubmit={handleSaveUsername} className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="settings-username" className="text-xs font-semibold text-[var(--ink-2)]">
                ID của bạn (@username)
              </label>
              <span className="text-[11px] text-[var(--ink-muted)]">3–20 ký tự · a-z, 0-9, ., _</span>
            </div>
            <div className="flex gap-2">
              <div className="relative flex-1 min-w-0">
                <AtSign className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--ink-muted)]" />
                <input
                  id="settings-username"
                  data-settings-username-input="true"
                  type="text"
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value.toLowerCase().replace(/[^a-z0-9._]/g, ''))}
                  placeholder="vd: minh.anh_99"
                  maxLength={20}
                  disabled={Boolean(nextUsernameChangeDate)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--g-main)] pl-8 pr-3 py-2 text-sm font-mono text-[var(--ink)] focus:border-blue-600 focus:outline-none disabled:opacity-60"
                />
              </div>
              <button
                type="submit"
                disabled={
                  savingUsername ||
                  Boolean(nextUsernameChangeDate) ||
                  !USERNAME_REGEX.test(usernameInput.trim())
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 px-4 py-2 text-xs font-semibold text-white dark:text-white transition shrink-0"
              >
                {savingUsername ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Lưu ID'}
              </button>
            </div>
            <p className="text-[11px] text-[var(--ink-muted)]">
              {nextUsernameChangeDate
                ? `Bạn đã đổi ID gần đây. Có thể đổi lại sau ngày ${nextUsernameChangeDate.toLocaleDateString('vi-VN')}.`
                : 'ID là duy nhất trên toàn hệ thống, giới hạn đổi 1 lần mỗi 30 ngày.'}
            </p>
          </form>

          {/* Invite Friend Link */}
          <div className="space-y-2 border-t border-[var(--border)] pt-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-2)]">
                <Link2 className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                Link mời kết bạn
              </span>
              {user && (
                <button
                  type="button"
                  disabled={regeneratingLink}
                  onClick={handleRegenerateInvite}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline disabled:opacity-50"
                >
                  <RefreshCw className={`h-3 w-3 ${regeneratingLink ? 'animate-spin' : ''}`} />
                  Tạo link mới
                </button>
              )}
            </div>
            {user ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={inviteUrl}
                  aria-label="Liên kết mời kết bạn"
                  className="flex-1 min-w-0 rounded-xl border border-[var(--border)] bg-[var(--g-main)] px-3 py-2 text-xs font-mono text-[var(--ink-2)]"
                />
                <button
                  type="button"
                  onClick={handleCopyInvite}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--g-main)] hover:border-blue-500 px-3 py-2 text-xs font-semibold text-[var(--ink)] transition shrink-0"
                >
                  {copiedInvite ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedInvite ? 'Đã chép' : 'Sao chép'}</span>
                </button>
              </div>
            ) : (
              <p className="text-xs text-[var(--ink-muted)]">
                Đăng nhập để nhận link mời kết bạn riêng của bạn.
              </p>
            )}
          </div>

          {/* Blocked Users */}
          <div className="space-y-2 border-t border-[var(--border)] pt-4">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-2)]">
              <Ban className="h-3.5 w-3.5 text-rose-500" />
              Người đã chặn ({blockedUsers.length})
            </span>
            {blockedUsers.length === 0 ? (
              <p className="text-xs text-[var(--ink-muted)]">
                Bạn chưa chặn tài khoản nào.
              </p>
            ) : (
              <ul className="space-y-2">
                {blockedUsers.map((b) => (
                  <li
                    key={b.blocked_id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--g-main)] px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[var(--ink)]">
                        {b.profile?.display_name || 'Người dùng'}
                      </p>
                      {b.profile?.username && (
                        <p className="text-[11px] font-mono text-[var(--ink-muted)]">
                          @{b.profile.username}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={unblockingId === b.blocked_id}
                      onClick={() => handleUnblock(b.blocked_id)}
                      className="rounded-lg border border-[var(--border)] px-2.5 py-1 text-xs font-semibold text-[var(--ink-2)] hover:border-blue-500 hover:text-blue-600 transition"
                    >
                      Bỏ chặn
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* ==================== 3. TRÌNH ĐỘ (#trinh-do) ==================== */}
        <section id="trinh-do" className={sectionCardCls}>
          <div className="flex items-center gap-2.5 border-b border-[var(--border)] pb-3.5">
            <GraduationCap className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <div>
              <h2 className="text-base font-bold text-[var(--ink)]">Trình độ</h2>
              <p className="text-xs text-[var(--ink-muted)]">
                Chọn chứng chỉ mục tiêu và mức năng lực hiện tại của bạn
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-[var(--ink-2)]">Chứng chỉ mục tiêu</p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'toeic', label: 'TOEIC' },
                  { id: 'ielts', label: 'IELTS' },
                  { id: 'general', label: 'Chỉ muốn học' },
                ] as { id: ExamTrack; label: string }[]
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTrack(item.id)}
                  className={pillToggleCls(prefs.examTrack === item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-[var(--ink-2)]">Trình độ hiện tại</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {LEVELS_BY_TRACK[prefs.examTrack].map((lvl) => (
                <button
                  key={lvl.label}
                  type="button"
                  onClick={() => updatePrefs({ currentLevel: lvl.label })}
                  className={pillToggleCls(prefs.currentLevel === lvl.label)}
                >
                  <p className="text-xs font-bold tabular-nums">{lvl.label}</p>
                  <p className="mt-0.5 text-[11px] opacity-75 font-normal">{lvl.sub}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-[var(--ink-muted)]">
              Chưa chắc trình độ hiện tại của mình?
            </p>
            <Link
              to={prefs.examTrack === 'ielts' ? '/ielts/tests' : '/tests'}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--g-main)] hover:border-blue-500 px-3 py-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 transition"
            >
              Làm bài Kiểm tra xếp lớp / Mini Test
            </Link>
          </div>
        </section>

        {/* ==================== 4. MỤC TIÊU (#muc-tieu) ==================== */}
        <section id="muc-tieu" className={sectionCardCls}>
          <div className="flex items-center gap-2.5 border-b border-[var(--border)] pb-3.5">
            <Target className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <div>
              <h2 className="text-base font-bold text-[var(--ink)]">Mục tiêu</h2>
              <p className="text-xs text-[var(--ink-muted)]">
                Đồng bộ trực tiếp với bộ đếm mục tiêu ngày trên Topbar và Hồ sơ
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-[var(--ink-2)]">Thời gian học mỗi ngày</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  { mins: 30 as DailyMinutesGoal, label: '30 phút', words: '20 từ' },
                  { mins: 45 as DailyMinutesGoal, label: '45 phút', words: '30 từ' },
                  { mins: 60 as DailyMinutesGoal, label: '1 giờ', words: '40 từ' },
                  { mins: 180 as DailyMinutesGoal, label: '3 giờ', words: '80 từ' },
                ]
              ).map((opt) => (
                <button
                  key={opt.mins}
                  type="button"
                  onClick={() => handleSelectDailyMinutes(opt.mins)}
                  className={pillToggleCls(prefs.dailyMinutesGoal === opt.mins)}
                >
                  <p className="text-xs font-bold">{opt.label}</p>
                  <p className="mt-0.5 text-[11px] opacity-75 font-normal tabular-nums">
                    ~{opt.words}/ngày
                  </p>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5 border-t border-[var(--border)] pt-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[var(--ink-2)]">Cấp muốn đạt</p>
              {!editingGoal && (
                <button
                  type="button"
                  onClick={() => setEditingGoal(true)}
                  className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                >
                  Sửa
                </button>
              )}
            </div>

            {editingGoal ? (
              <div className="space-y-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {TARGET_PRESETS[prefs.examTrack].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setGoalDraft(preset)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                        goalDraft === preset
                          ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                          : 'border-[var(--border)] bg-[var(--g-main)] text-[var(--ink-2)]'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={goalDraft}
                    onChange={(e) => setGoalDraft(e.target.value)}
                    placeholder="vd: TOEIC 850 hoặc IELTS 7.0"
                    className="flex-1 min-w-0 rounded-xl border border-[var(--border)] bg-[var(--g-main)] px-3 py-2 text-sm text-[var(--ink)] focus:border-blue-600 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleSaveTargetGoal}
                    className="rounded-xl bg-blue-600 hover:bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white dark:text-white transition"
                  >
                    Lưu
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setGoalDraft(prefs.targetGoalLabel);
                      setEditingGoal(false);
                    }}
                    className="rounded-xl border border-[var(--border)] px-3 py-2 text-xs font-semibold text-[var(--ink-2)]"
                  >
                    Hủy
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--g-main)] px-3.5 py-2.5 flex items-center justify-between">
                <span className="text-sm font-bold text-[var(--ink)]">{prefs.targetGoalLabel}</span>
                <span className="text-xs tabular-nums text-[var(--ink-muted)]">
                  Mục tiêu ngày: {profile.dailyGoal} từ
                </span>
              </div>
            )}
          </div>
        </section>

        {/* ==================== 5. GIỌNG TIẾNG ANH (#giong) ==================== */}
        <section id="giong" className={sectionCardCls}>
          <div className="flex items-center gap-2.5 border-b border-[var(--border)] pb-3.5">
            <Volume2 className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <div>
              <h2 className="text-base font-bold text-[var(--ink)]">Giọng tiếng Anh</h2>
              <p className="text-xs text-[var(--ink-muted)]">
                Ưu tiên phát âm và phiên âm IPA trên toàn bộ Từ vựng, Flashcard và Popup tra từ
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(
              [
                {
                  id: 'en-GB' as EnglishAccentPref,
                  title: 'Anh-Anh (UK)',
                  ipa: '/təˈmɑːtəʊ/',
                  sample: 'tomato',
                },
                {
                  id: 'en-US' as EnglishAccentPref,
                  title: 'Anh-Mỹ (US)',
                  ipa: '/təˈmeɪtoʊ/',
                  sample: 'tomato',
                },
              ]
            ).map((acc) => {
              const active = prefs.englishAccent === acc.id;
              return (
                <div
                  key={acc.id}
                  data-accent-option={acc.id}
                  onClick={() => updatePrefs({ englishAccent: acc.id })}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      updatePrefs({ englishAccent: acc.id });
                    }
                  }}
                  className={`cursor-pointer rounded-xl border p-3.5 space-y-2.5 transition ${
                    active
                      ? 'border-blue-600 dark:border-blue-500 bg-blue-50/70 dark:bg-blue-950/30'
                      : 'border-[var(--border)] bg-[var(--g-main)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[var(--ink)]">{acc.title}</span>
                    {active && (
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-white">
                        <Check className="h-3 w-3 stroke-[3]" />
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--g-surface)] px-2.5 py-1.5">
                    <div className="text-xs">
                      <span className="font-semibold text-[var(--ink)]">{acc.sample}</span>{' '}
                      <span className="font-mono text-[var(--ink-muted)]">{acc.ipa}</span>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        speakText(acc.sample, { accent: acc.id });
                      }}
                      aria-label={`Nghe thử ${acc.title}`}
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] px-2 py-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition"
                    >
                      <Volume2 className="h-3 w-3" />
                      Nghe thử
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ==================== 6. GIAO DIỆN (#giao-dien) ==================== */}
        <section id="giao-dien" className={sectionCardCls}>
          <div className="flex items-center gap-2.5 border-b border-[var(--border)] pb-3.5">
            <Palette className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <div>
              <h2 className="text-base font-bold text-[var(--ink)]">Giao diện</h2>
              <p className="text-xs text-[var(--ink-muted)]">
                Chế độ màu sắc, hiệu ứng chuyển động và âm thanh gõ phím
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-[var(--ink-2)]">Chế độ hiển thị</p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'light' as ThemePreference, label: 'Sáng', icon: Sun },
                  { id: 'dark' as ThemePreference, label: 'Tối', icon: Moon },
                  { id: 'system' as ThemePreference, label: 'Hệ thống', icon: Monitor },
                ]
              ).map((m) => {
                const Icon = m.icon;
                return (
                  <button
                    key={m.id}
                    type="button"
                    data-theme-option={m.id}
                    onClick={() => setTheme(m.id)}
                    className={`${pillToggleCls(themePreference === m.id)} flex items-center gap-1.5`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--border)]">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[var(--ink-2)]">Chuyển động</p>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'full' as MotionPreference, label: 'Đầy đủ' },
                    { id: 'reduced' as MotionPreference, label: 'Giảm' },
                  ]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setMotionPreference(opt.id)}
                    className={pillToggleCls(motionPreference === opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-2)]">
                <Keyboard className="h-3.5 w-3.5" />
                Âm gõ phím
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setKeyTickEnabled(true)}
                  className={pillToggleCls(keyTickOn)}
                >
                  Bật
                </button>
                <button
                  type="button"
                  onClick={() => setKeyTickEnabled(false)}
                  className={pillToggleCls(!keyTickOn)}
                >
                  Tắt
                </button>
              </div>
            </div>
          </div>
          <p className="text-[11px] text-[var(--ink-muted)]">
            Tắt âm gõ phím chỉ tắt tiếng gõ khi luyện gõ từ, vẫn giữ âm báo trả lời đúng/sai.
          </p>
        </section>

        {/* ==================== 7. QUYỀN RIÊNG TƯ (#quyen-rieng-tu) ==================== */}
        <section id="quyen-rieng-tu" className={sectionCardCls}>
          <div className="flex items-center gap-2.5 border-b border-[var(--border)] pb-3.5">
            <Shield className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <div>
              <h2 className="text-base font-bold text-[var(--ink)]">Quyền riêng tư</h2>
              <p className="text-xs text-[var(--ink-muted)]">
                Kiểm soát dữ liệu AI, hiển thị trên Cộng đồng và bảo mật phiên đăng nhập
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {/* AI Sharing Toggle */}
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[var(--ink)]">Gửi nội dung cho AI</p>
                <p className="text-[11px] text-[var(--ink-muted)]">
                  Cho phép gửi bài viết / câu nói để AI chấm điểm và giải thích chi tiết
                </p>
              </div>
              <input
                type="checkbox"
                checked={prefs.allowAiSharing}
                onChange={(e) => updatePrefs({ allowAiSharing: e.target.checked })}
                className="h-4 w-4 accent-blue-600 rounded"
              />
            </label>

            {/* Feed Visibility */}
            <div className="space-y-1.5 border-t border-[var(--border)] pt-3">
              <p className="text-xs font-semibold text-[var(--ink)]">Hiển thị hoạt động trên Bảng tin</p>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'none' as FeedVisibility, label: 'Không đưa lên' },
                    { id: 'anonymous' as FeedVisibility, label: 'Ẩn danh' },
                    { id: 'username' as FeedVisibility, label: 'Hiện @ID' },
                  ]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updatePrefs({ feedVisibility: opt.id })}
                    className={pillToggleCls(prefs.feedVisibility === opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Hide Leaderboard */}
            <label className="flex items-center justify-between gap-3 border-t border-[var(--border)] pt-3 cursor-pointer">
              <div className="min-w-0">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]">
                  <EyeOff className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  Ẩn tôi khỏi bảng xếp hạng
                </p>
                <p className="text-[11px] text-[var(--ink-muted)]">
                  Không hiển thị tên và điểm XP trên Bảng xếp hạng tuần
                </p>
              </div>
              <input
                type="checkbox"
                data-privacy-hide-leaderboard="true"
                checked={prefs.hideFromLeaderboard}
                onChange={(e) => updatePrefs({ hideFromLeaderboard: e.target.checked })}
                className="h-4 w-4 accent-blue-600 rounded"
              />
            </label>

            {/* Hide Online Status */}
            <label className="flex items-center justify-between gap-3 border-t border-[var(--border)] pt-3 cursor-pointer">
              <div className="min-w-0">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]">
                  <Globe className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  Ẩn trạng thái online
                </p>
                <p className="text-[11px] text-[var(--ink-muted)]">
                  Không phát tín hiệu Presence trong các phòng tự học Pomodoro
                </p>
              </div>
              <input
                type="checkbox"
                checked={prefs.hideOnlineStatus}
                onChange={(e) => updatePrefs({ hideOnlineStatus: e.target.checked })}
                className="h-4 w-4 accent-blue-600 rounded"
              />
            </label>

            {/* Data Export + Sign Out Other Devices */}
            <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-3">
              <button
                type="button"
                onClick={handleExportData}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--g-main)] hover:border-blue-500 px-3 py-2 text-xs font-semibold text-[var(--ink)] transition"
              >
                <Download className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                Tải dữ liệu của tôi (.json)
              </button>
              <button
                type="button"
                disabled={signingOutOthers}
                onClick={handleSignOutOthers}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--g-main)] hover:border-blue-500 px-3 py-2 text-xs font-semibold text-[var(--ink)] transition disabled:opacity-50"
              >
                {signingOutOthers ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <LogOut className="h-3.5 w-3.5" />
                )}
                Đăng xuất thiết bị khác
              </button>
            </div>
          </div>
        </section>

        {/* ==================== 8. TÀI KHOẢN (#tai-khoan) ==================== */}
        <section id="tai-khoan" className={sectionCardCls}>
          <div className="flex items-center gap-2.5 border-b border-[var(--border)] pb-3.5">
            <Sliders className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <div>
              <h2 className="text-base font-bold text-[var(--ink)]">Tài khoản</h2>
              <p className="text-xs text-[var(--ink-muted)]">
                Thông tin đăng nhập, phiên làm việc và vùng quản lý tài khoản
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--g-main)] p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[var(--ink-muted)]">Email đăng nhập</p>
              <p className="truncate text-sm font-semibold text-[var(--ink)]">
                {user?.email || 'Chế độ khách (chưa đăng nhập)'}
              </p>
            </div>
            {user ? (
              <button
                type="button"
                onClick={() => signOutAndClear()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--g-surface)] hover:border-rose-500/60 hover:text-rose-600 px-3.5 py-2 text-xs font-semibold text-[var(--ink)] transition"
              >
                <LogOut className="h-3.5 w-3.5" />
                Đăng xuất
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal('signin')}
                className="rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-semibold text-white dark:text-white transition"
              >
                Đăng nhập ngay
              </button>
            )}
          </div>

          {/* Danger Zone */}
          <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/50 dark:bg-rose-950/15 p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-rose-700 dark:text-rose-400">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <p className="text-xs font-bold">Vùng nguy hiểm</p>
            </div>
            <p className="text-xs text-[var(--ink-2)] leading-relaxed">
              Xoá tài khoản sẽ xoá toàn bộ hồ sơ cộng đồng, tiến độ học tập, lịch sử đề thi và ghi chú cá nhân của bạn. Hành động này không thể hoàn tác.
            </p>
            <button
              type="button"
              onClick={() => {
                if (!user) {
                  openAuthModal('signin');
                  return;
                }
                setDeleteConfirmText('');
                setDeleteModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 dark:border-rose-800 bg-white dark:bg-rose-950/40 hover:bg-rose-600 hover:text-white dark:hover:bg-rose-600 px-3.5 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300 transition"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Xoá tài khoản
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-[var(--ink-muted)]">
            <a href="#quyen-rieng-tu" onClick={(e) => { e.preventDefault(); scrollToSection('quyen-rieng-tu'); }} className="hover:underline">
              Chính sách quyền riêng tư
            </a>
            <span>·</span>
            <a href="#tai-khoan" onClick={(e) => { e.preventDefault(); scrollToSection('tai-khoan'); }} className="hover:underline">
              Điều khoản sử dụng
            </a>
          </div>
        </section>
      </div>

      {/* Delete Account Confirmation Modal */}
      {deleteModalOpen && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-zinc-950/65 backdrop-blur-[2px] p-4 overscroll-none"
          onClick={() => setDeleteModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Xác nhận xoá tài khoản"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--g-surface)] shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
              <h3 className="text-sm font-bold text-rose-700 dark:text-rose-400">
                Xác nhận xoá tài khoản
              </h3>
              <button
                type="button"
                onClick={() => setDeleteModalOpen(false)}
                aria-label="Đóng"
                className="text-[var(--ink-muted)] hover:text-[var(--ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleConfirmDeleteAccount} className="p-5 space-y-4">
              <p className="text-xs text-[var(--ink-2)] leading-relaxed">
                Để xác nhận xoá vĩnh viễn toàn bộ dữ liệu học tập và hồ sơ của bạn, hãy nhập chính xác:{' '}
                <b className="font-mono text-[var(--ink)]">{expectedDeletePhrase}</b>
              </p>
              <input
                type="text"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder={expectedDeletePhrase}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--g-main)] px-3 py-2 text-sm text-[var(--ink)] focus:border-rose-500 focus:outline-none"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeleteModalOpen(false)}
                  className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-xs font-semibold text-[var(--ink-2)]"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={deletingAccount || deleteConfirmText.trim() !== expectedDeletePhrase}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-40 px-4 py-2 text-xs font-semibold text-white dark:text-white transition"
                >
                  {deletingAccount ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Xoá vĩnh viễn'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
