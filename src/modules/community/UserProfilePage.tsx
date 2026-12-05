import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  Bookmark,
  Check,
  Edit3,
  FileText,
  Loader2,
  MessageCircle,
  Sparkles,
  Target,
  Trophy,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useGamification } from '../../context/GamificationContext';
import { Avatar3DStage } from '../avatar3d/Avatar3DStage';
import {
  DEFAULT_AVATAR_CONFIG,
  getCosmeticById,
  UserAvatarConfig,
} from '../../types/avatar3d';
import { fetchUserAvatarConfig } from '../../services/shop3dService';
import {
  CommunityPost,
  CommunityUserProfile,
  TARGET_GOAL_PRESETS,
} from '../../types/community';
import {
  fetchBookmarkedPosts,
  fetchUserPosts,
  fetchUserProfile,
  toggleFollowUser,
  updateUserProfile,
} from '../../services/communityService';
import { CommunityAvatar } from './CommunityAvatar';
import { CommunityPostCard } from './CommunityPostCard';
import {
  RichBioEditor,
  sanitizeBioHtml,
  stripBioHtmlToPlain,
} from '../../components/RichBioEditor';
import {
  DiamondIcon,
  StreakFlameIcon,
} from '../../components/GamificationStatusWidgets';
import { RankBadge } from '../../components/RankBadge';
import { calculateLevelInfo } from '../../types/gamification';
import { getLocalBioHtml, saveProfileBio } from '../../services/settingsService';

export const UserProfilePage: React.FC = () => {
  const { userId } = useParams<{ userId: string }>();
  const { user, openAuthModal } = useAuth();
  const { avatarConfig: myAvatarConfig } = useGamification();
  const navigate = useNavigate();

  const [profile, setProfile] = useState<CommunityUserProfile | null>(null);
  const [profileAvatar, setProfileAvatar] = useState<UserAvatarConfig>(DEFAULT_AVATAR_CONFIG);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState<'posts' | 'saved'>('posts');
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [savedPosts, setSavedPosts] = useState<CommunityPost[]>([]);
  const [loadingTab, setLoadingTab] = useState(false);

  // Edit own profile state
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editBioHtml, setEditBioHtml] = useState('');
  const [editGoal, setEditGoal] = useState('TOEIC 750+');
  const [editPublic, setEditPublic] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const isOwnProfile = Boolean(
    userId === 'me' || (user && userId && user.id === userId)
  );

  const loadProfile = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    const [res, loadedAvatar] = await Promise.all([
      fetchUserProfile(userId, user?.id),
      fetchUserAvatarConfig(userId, user?.id),
    ]);
    setProfile(res.profile);
    setProfileAvatar(isOwnProfile ? myAvatarConfig : loadedAvatar);
    setIsPreviewMode(res.isPreviewMode);
    if (res.profile) {
      const localOwnBio = isOwnProfile ? getLocalBioHtml(user?.id) : '';
      const resolvedHtml = res.profile.bio_html || localOwnBio || '';
      setProfile({
        ...res.profile,
        bio_html: resolvedHtml || res.profile.bio_html,
      });
      setEditName(res.profile.display_name);
      setEditBioHtml(resolvedHtml || (res.profile.bio ? `<p>${res.profile.bio}</p>` : ''));
      setEditGoal(res.profile.target_goal || 'TOEIC 750+');
      setEditPublic(res.profile.is_public !== false);
    }
    setLoading(false);
  }, [userId, user?.id]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    if (isOwnProfile) {
      setProfileAvatar(myAvatarConfig);
    }
  }, [isOwnProfile, myAvatarConfig]);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    const loadTab = async () => {
      setLoadingTab(true);
      if (activeTab === 'posts') {
        const list = await fetchUserPosts(userId, user?.id);
        if (active) setPosts(list);
      } else if (isOwnProfile && user) {
        const list = await fetchBookmarkedPosts(user.id);
        if (active) setSavedPosts(list);
      } else if (active) {
        setSavedPosts([]);
      }
      if (active) setLoadingTab(false);
    };
    void loadTab();
    return () => {
      active = false;
    };
  }, [userId, activeTab, isOwnProfile, user]);

  const handleToggleFollow = async () => {
    if (!profile) return;
    if (!user) {
      openAuthModal('signin');
      return;
    }
    if (isOwnProfile) return;

    const nextFollowing = !profile.is_following;
    const delta = nextFollowing ? 1 : -1;
    setProfile((prev) =>
      prev
        ? {
            ...prev,
            is_following: nextFollowing,
            followers_count: Math.max(0, (prev.followers_count || 0) + delta),
          }
        : prev
    );

    if (!isPreviewMode) {
      const res = await toggleFollowUser({
        followerId: user.id,
        followingId: profile.id,
        currentlyFollowing: Boolean(profile.is_following),
      });
      if (!res.ok) {
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                is_following: !nextFollowing,
                followers_count: Math.max(0, (prev.followers_count || 0) - delta),
              }
            : prev
        );
      }
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOwnProfile) return;
    setSavingProfile(true);
    setSaveError(null);

    const cleanHtml = sanitizeBioHtml(editBioHtml);
    const plainBio = stripBioHtmlToPlain(cleanHtml);
    await saveProfileBio(user?.id, { bioHtml: cleanHtml, bioPlain: plainBio });

    if (!user) {
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              display_name: editName.trim() || prev.display_name,
              bio: plainBio,
              bio_html: cleanHtml,
              target_goal: editGoal,
              is_public: editPublic,
            }
          : prev
      );
      setSavingProfile(false);
      setEditing(false);
      return;
    }

    const res = await updateUserProfile(user.id, {
      display_name: editName,
      bio: plainBio,
      bio_html: cleanHtml,
      target_goal: editGoal,
      is_public: editPublic,
    });
    setSavingProfile(false);

    if (res.error || !res.profile) {
      setSaveError(res.error || 'Không thể cập nhật hồ sơ.');
      return;
    }

    setProfile((prev) => ({
      ...res.profile!,
      bio_html: cleanHtml,
      followers_count: prev?.followers_count ?? 0,
      following_count: prev?.following_count ?? 0,
    }));
    setEditing(false);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl py-16 flex flex-col items-center justify-center gap-2 text-xs text-zinc-500">
        <Loader2 className="h-5 w-5 animate-spin text-blue-600 dark:text-blue-400" />
        Đang tải hồ sơ học viên...
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-3xl py-14 space-y-4 text-center">
        <h1 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
          Không tìm thấy hồ sơ người học
        </h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Hồ sơ này có thể đang ở chế độ riêng tư hoặc chưa được kích hoạt.
        </p>
        <Link
          to="/community"
          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Quay lại Cộng đồng
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-12">
      {/* Back navigation */}
      <div>
        <Link
          to="/community"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Quay lại Cộng đồng
        </Link>
      </div>

      {/* Profile Header + 3D Avatar Showcase */}
      <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111318] p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Identity, Rich Bio, Actions */}
          <div className="lg:col-span-7 space-y-4 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="flex items-start gap-4 min-w-0">
                <div className={`rounded-full shrink-0 ${getCosmeticById(profileAvatar.frame)?.frameClass || ''}`}>
                  <CommunityAvatar
                    name={profile.display_name}
                    avatarUrl={profile.avatar_url}
                    size="lg"
                  />
                </div>
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100 truncate">
                      {profile.display_name}
                    </h1>
                    <RankBadge badgeCode={profile.rank_badge} />
                    <span className="inline-flex items-center rounded-md bg-blue-600 px-1.5 py-0.5 text-[11px] font-bold text-white tabular-nums">
                      Lv.{profile.level || calculateLevelInfo(profile.xp).level}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2 py-0.5 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      <Target className="h-3 w-3 text-blue-600 dark:text-blue-400" />
                      {profile.target_goal}
                    </span>
                  </div>

                  {getCosmeticById(profileAvatar.title)?.titleText && (
                    <span className="inline-flex items-center gap-1 rounded-md border border-blue-200 dark:border-blue-800/70 bg-blue-50 dark:bg-blue-950/35 px-2 py-0.5 text-[11px] font-semibold text-blue-700 dark:text-blue-300">
                      <Award className="h-3 w-3" />
                      {getCosmeticById(profileAvatar.title)?.titleText}
                    </span>
                  )}

                  {profile.bio_html && stripBioHtmlToPlain(profile.bio_html).length > 0 ? (
                    <div
                      data-profile-rich-bio="true"
                      className="community-prose text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed max-w-xl"
                      dangerouslySetInnerHTML={{ __html: sanitizeBioHtml(profile.bio_html) }}
                    />
                  ) : (
                    <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-xl">
                      {profile.bio || 'Chưa có lời giới thiệu. Đang tập trung ôn luyện mỗi ngày.'}
                    </p>
                  )}

                  <div className="flex items-center gap-4 pt-1 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                    <span>
                      <b className="text-zinc-900 dark:text-zinc-100">
                        {profile.followers_count ?? 0}
                      </b>{' '}
                      người theo dõi
                    </span>
                    <span>
                      <b className="text-zinc-900 dark:text-zinc-100">
                        {profile.following_count ?? 0}
                      </b>{' '}
                      đang theo dõi
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isOwnProfile ? (
                <>
                  <button
                    type="button"
                    onClick={() => setEditing((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-zinc-300 dark:hover:border-zinc-600 px-3.5 py-2 text-xs font-semibold text-zinc-800 dark:text-zinc-200 transition"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    {editing ? 'Đóng chỉnh sửa' : 'Chỉnh sửa hồ sơ'}
                  </button>
                  <Link
                    to="/shop"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white dark:text-white transition"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Tùy biến nhân vật 3D
                  </Link>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      if (!user) {
                        openAuthModal('signin');
                        return;
                      }
                      navigate(`/messages?to=${profile.id}`);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-blue-500 px-3.5 py-2 text-xs font-semibold text-zinc-800 dark:text-zinc-200 transition"
                  >
                    <MessageCircle className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                    Nhắn tin
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleToggleFollow()}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                      profile.is_following
                        ? 'border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                        : 'bg-blue-600 hover:bg-blue-700 text-white'
                    }`}
                  >
                    {profile.is_following ? (
                      <>
                        <UserCheck className="h-4 w-4" />
                        Đang theo dõi
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-4 w-4" />
                        Theo dõi
                      </>
                    )}
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Right: Interactive 360° 3D Character Stage */}
          <div className="lg:col-span-5" data-profile-3d-stage="true">
            <Avatar3DStage
              config={profileAvatar}
              heightClass="h-60 sm:h-64"
              label={getCosmeticById(profileAvatar.character)?.name}
            />
          </div>
        </div>

        {/* Inline Edit Profile Form (Own profile only) */}
        {editing && isOwnProfile && (
          <form
            onSubmit={handleSaveProfile}
            className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0D1016] p-4 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                Cập nhật hồ sơ công khai
              </h2>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Tên hiển thị
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#111318] px-3 py-2 text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Mục tiêu điểm
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={editGoal}
                  onChange={(e) => setEditGoal(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#111318] px-3 py-2 text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 focus:border-blue-500 focus:outline-none"
                />
                <div className="flex flex-wrap gap-1 pt-1">
                  {TARGET_GOAL_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setEditGoal(preset)}
                      className={`rounded-md px-2 py-0.5 text-[11px] font-medium border transition ${
                        editGoal === preset
                          ? 'border-blue-600 bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300'
                          : 'border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Giới thiệu bản thân (Bio đa sắc)
              </label>
              <RichBioEditor value={editBioHtml} onChange={setEditBioHtml} />
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={editPublic}
                onChange={(e) => setEditPublic(e.target.checked)}
                className="rounded border-zinc-300 text-blue-600 focus:ring-blue-500"
              />
              Hiển thị hồ sơ trong Bảng xếp hạng &amp; Gợi ý bạn học
            </label>

            {saveError && (
              <p className="text-xs text-rose-600 dark:text-rose-400">{saveError}</p>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="rounded-lg border border-zinc-200 dark:border-zinc-700 px-3 py-1.5 text-xs font-semibold text-zinc-600 dark:text-zinc-300"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={savingProfile}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-3.5 py-1.5 text-xs font-semibold text-white transition"
              >
                {savingProfile ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Check className="h-3.5 w-3.5" />
                )}
                Lưu thay đổi
              </button>
            </div>
          </form>
        )}

        {/* Study Stats Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-zinc-100 dark:border-zinc-800/80">
          <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#0D1016] px-3.5 py-3">
            <div className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
              <StreakFlameIcon streak={profile.streak_days} className="h-4 w-4" />
              <span>Chuỗi ngày học</span>
            </div>
            <p className="mt-1 text-xl sm:text-2xl font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
              {profile.streak_days}{' '}
              <span className="text-xs font-medium text-zinc-500">ngày</span>
            </p>
          </div>

          <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#0D1016] px-3.5 py-3">
            <div className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
              <DiamondIcon className="h-3.5 w-3.5" />
              <span>Kim cương</span>
            </div>
            <p className="mt-1 text-xl sm:text-2xl font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
              {(profile.diamonds ?? 120).toLocaleString('vi-VN')}
            </p>
          </div>

          <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#0D1016] px-3.5 py-3">
            <div className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
              <Trophy className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
              <span>Điểm kinh nghiệm</span>
            </div>
            <p className="mt-1 text-xl sm:text-2xl font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
              {profile.xp.toLocaleString('vi-VN')}{' '}
              <span className="text-xs font-medium text-zinc-500">XP</span>
            </p>
          </div>

          <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#0D1016] px-3.5 py-3">
            <div className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
              <FileText className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" />
              <span>Đề đã làm</span>
            </div>
            <p className="mt-1 text-xl sm:text-2xl font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
              {profile.tests_completed}{' '}
              <span className="text-xs font-medium text-zinc-500">đề</span>
            </p>
          </div>
        </div>
      </section>

      {/* Tabs: Bài viết / Đã lưu */}
      <div className="space-y-4">
        <div className="flex items-center gap-1 border-b border-zinc-200 dark:border-zinc-800">
          <button
            type="button"
            onClick={() => setActiveTab('posts')}
            className={`inline-flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-xs sm:text-sm font-semibold transition ${
              activeTab === 'posts'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
            }`}
          >
            <FileText className="h-4 w-4" />
            Bài viết
          </button>

          {isOwnProfile && (
            <button
              type="button"
              onClick={() => setActiveTab('saved')}
              className={`inline-flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-xs sm:text-sm font-semibold transition ${
                activeTab === 'saved'
                  ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              <Bookmark className="h-4 w-4" />
              Đã lưu
            </button>
          )}
        </div>

        {loadingTab ? (
          <div className="py-10 flex justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-zinc-400" />
          </div>
        ) : activeTab === 'posts' ? (
          posts.length === 0 ? (
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111318] p-8 text-center text-xs text-zinc-500 dark:text-zinc-400">
              Người học này chưa đăng bài viết nào.
            </div>
          ) : (
            <div className="space-y-4">
              {posts.map((post) => (
                <CommunityPostCard
                  key={post.id}
                  post={post}
                  isPreviewMode={isPreviewMode}
                  onPostDeleted={(postId) =>
                    setPosts((prev) => prev.filter((p) => p.id !== postId))
                  }
                />
              ))}
            </div>
          )
        ) : savedPosts.length === 0 ? (
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111318] p-8 text-center text-xs text-zinc-500 dark:text-zinc-400">
            Bạn chưa lưu bài viết nào. Hãy bấm nút <b>Lưu</b> ở các bài từ vựng hoặc mẹo hay để xem lại tại đây.
          </div>
        ) : (
          <div className="space-y-4">
            {savedPosts.map((post) => (
              <CommunityPostCard
                key={post.id}
                post={post}
                isPreviewMode={isPreviewMode}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
