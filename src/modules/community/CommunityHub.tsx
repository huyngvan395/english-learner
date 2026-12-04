import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Flame,
  Info,
  Loader2,
  PenSquare,
  Search,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import {
  COMMUNITY_CATEGORIES,
  CommunityFilterTab,
  CommunityPost,
  CommunitySortMode,
  CommunityUserProfile,
} from '../../types/community';
import {
  fetchFeedPosts,
  fetchStudyBuddies,
  fetchWeeklyLeaderboard,
  syncCurrentUserCommunityProfile,
  toggleFollowUser,
} from '../../services/communityService';
import { CommunityAvatar } from './CommunityAvatar';
import { CommunityPostCard } from './CommunityPostCard';
import { CommunitySubNav } from './CommunitySubNav';
import { PostComposerModal } from './PostComposerModal';

const FILTER_TABS: { id: CommunityFilterTab; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'following', label: 'Đang theo dõi' },
  ...COMMUNITY_CATEGORIES.map((c) => ({ id: c.id as CommunityFilterTab, label: c.label })),
];

export const CommunityHub: React.FC = () => {
  const { user, userProfile, openAuthModal } = useAuth();
  const { profile, examHistory } = useApp();

  const [activeFilter, setActiveFilter] = useState<CommunityFilterTab>('all');
  const [sortMode, setSortMode] = useState<CommunitySortMode>('newest');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [isPreviewMode, setIsPreviewMode] = useState(false);

  const [leaderboard, setLeaderboard] = useState<CommunityUserProfile[]>([]);
  const [buddies, setBuddies] = useState<CommunityUserProfile[]>([]);
  const [loadingSidebar, setLoadingSidebar] = useState(true);

  const [composerOpen, setComposerOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<CommunityPost | null>(null);

  // Sync current user's public stats quietly on login/visit
  useEffect(() => {
    if (!user) return;
    void syncCurrentUserCommunityProfile({
      userId: user.id,
      displayName: userProfile?.full_name || user.email?.split('@')[0],
      avatarUrl: userProfile?.avatar_url || null,
      targetScore: userProfile?.target_score || 750,
      streakDays: profile.streak,
      xp: profile.xp,
      testsCompleted: examHistory.length,
    });
  }, [user, userProfile, profile.streak, profile.xp, examHistory.length]);

  // Debounce search input
  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(searchQuery), 260);
    return () => window.clearTimeout(t);
  }, [searchQuery]);

  const loadFeed = useCallback(async () => {
    setLoadingPosts(true);
    const res = await fetchFeedPosts({
      filter: activeFilter,
      sort: sortMode,
      search: debouncedSearch,
      viewerId: user?.id,
    });
    setPosts(res.posts);
    setIsPreviewMode(res.isPreviewMode);
    setLoadingPosts(false);
  }, [activeFilter, sortMode, debouncedSearch, user?.id]);

  useEffect(() => {
    void loadFeed();
  }, [loadFeed]);

  useEffect(() => {
    let active = true;
    const loadSideData = async () => {
      setLoadingSidebar(true);
      const targetGoal = userProfile?.target_score ? `TOEIC ${userProfile.target_score}+` : null;
      const [lb, bd] = await Promise.all([
        fetchWeeklyLeaderboard(7),
        fetchStudyBuddies({ viewerId: user?.id, targetGoal, limit: 5 }),
      ]);
      if (!active) return;
      setLeaderboard(lb);
      setBuddies(bd);
      setLoadingSidebar(false);
    };
    void loadSideData();
    return () => {
      active = false;
    };
  }, [user?.id, userProfile?.target_score]);

  const handleToggleBuddyFollow = async (targetUser: CommunityUserProfile) => {
    if (!user) {
      openAuthModal('signin');
      return;
    }
    const nextFollowing = !targetUser.is_following;
    setBuddies((prev) =>
      prev.map((b) => (b.id === targetUser.id ? { ...b, is_following: nextFollowing } : b))
    );

    if (!isPreviewMode) {
      const res = await toggleFollowUser({
        followerId: user.id,
        followingId: targetUser.id,
        currentlyFollowing: Boolean(targetUser.is_following),
      });
      if (!res.ok) {
        setBuddies((prev) =>
          prev.map((b) =>
            b.id === targetUser.id ? { ...b, is_following: !nextFollowing } : b
          )
        );
      }
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-12">
      {/* Page Header + Community Sub-Navigation */}
      <header className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
              Cộng đồng học tập
            </h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Hỏi đáp bài khó, chia sẻ điểm luyện đề và tìm bạn đồng hành cùng mục tiêu.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {user && (
              <Link
                to={`/profile/${user.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111318] hover:border-zinc-300 dark:hover:border-zinc-700 px-3.5 py-2.5 text-xs font-semibold text-zinc-700 dark:text-zinc-200 transition"
              >
                Hồ sơ của tôi
              </Link>
            )}
            <button
              type="button"
              onClick={() => {
                setEditingPost(null);
                setComposerOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white transition active:scale-[0.99]"
            >
              <PenSquare className="h-4 w-4" />
              Viết bài mới
            </button>
          </div>
        </div>
        <CommunitySubNav />
      </header>

      {/* Non-blocking Preview Mode Notice (only if SQL not yet applied or Supabase unconfigured) */}
      {isPreviewMode && (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#111318] px-4 py-3 flex items-start gap-2.5 text-xs text-zinc-600 dark:text-zinc-400">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-blue-600 dark:text-blue-400" />
          <p className="leading-relaxed">
            Đang hiển thị dữ liệu cộng đồng mẫu. Để kích hoạt lưu bài viết, bình luận và thông báo trực tuyến, hãy chạy file{' '}
            <code className="rounded bg-zinc-200/70 dark:bg-zinc-800 px-1.5 py-0.5 font-mono text-[11px] text-zinc-800 dark:text-zinc-200">
              supabase/schema.sql
            </code>{' '}
            trong Supabase SQL Editor.
          </p>
        </div>
      )}

      {/* Main 2-Column Layout (8 / 4) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Feed Column */}
        <section className="lg:col-span-8 space-y-4 min-w-0">
          {/* Filters + Search + Sort Bar */}
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111318] p-3.5 sm:p-4 space-y-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {FILTER_TABS.map((tab) => {
                const active = activeFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      if (tab.id === 'following' && !user) {
                        openAuthModal('signin');
                        return;
                      }
                      setActiveFilter(tab.id);
                    }}
                    className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      active
                        ? 'bg-blue-600 text-white'
                        : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 hover:text-zinc-900 dark:hover:text-zinc-100'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
              <div className="relative flex-1 min-w-0">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm câu hỏi, từ vựng, mã đề ETS..."
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0D1016] pl-9 pr-3.5 py-2 text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:border-blue-500 focus:bg-white dark:focus:bg-[#111318] focus:outline-none transition"
                />
              </div>

              <div className="inline-flex shrink-0 items-center rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0D1016] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setSortMode('newest')}
                  className={`rounded-lg px-3 py-1.5 font-medium transition ${
                    sortMode === 'newest'
                      ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-sm'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                  }`}
                >
                  Mới nhất
                </button>
                <button
                  type="button"
                  onClick={() => setSortMode('popular')}
                  className={`rounded-lg px-3 py-1.5 font-medium transition ${
                    sortMode === 'popular'
                      ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-sm'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                  }`}
                >
                  Nổi bật
                </button>
              </div>
            </div>
          </div>

          {/* Feed Stream */}
          {loadingPosts ? (
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111318] py-14 flex flex-col items-center justify-center gap-2 text-xs text-zinc-500">
              <Loader2 className="h-5 w-5 animate-spin text-blue-600 dark:text-blue-400" />
              Đang tải bài viết cộng đồng...
            </div>
          ) : posts.length === 0 ? (
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111318] px-6 py-12 text-center space-y-3">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-zinc-500">
                <Users className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {activeFilter === 'following'
                    ? 'Chưa có bài viết từ người bạn theo dõi'
                    : 'Chưa tìm thấy bài viết phù hợp'}
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-sm mx-auto">
                  {activeFilter === 'following'
                    ? 'Theo dõi thêm bạn học ở danh sách gợi ý bên cạnh để cập nhật tiến độ mỗi ngày.'
                    : 'Hãy thử đổi bộ lọc hoặc bắt đầu một chủ đề thảo luận mới.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!user) {
                    openAuthModal('signin');
                    return;
                  }
                  setComposerOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white transition"
              >
                <PenSquare className="h-3.5 w-3.5" />
                Tạo bài viết đầu tiên
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {posts.map((post) => (
                <CommunityPostCard
                  key={post.id}
                  post={post}
                  isPreviewMode={isPreviewMode}
                  onEditPost={(target) => {
                    setEditingPost(target);
                    setComposerOpen(true);
                  }}
                  onPostUpdated={(updated) =>
                    setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
                  }
                  onPostDeleted={(postId) =>
                    setPosts((prev) => prev.filter((p) => p.id !== postId))
                  }
                />
              ))}
            </div>
          )}
        </section>

        {/* Sticky Right Rail: Leaderboard + Study Buddies */}
        <aside className="lg:col-span-4 lg:sticky lg:top-20 space-y-5 min-w-0">
          {/* Weekly Leaderboard */}
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111318] p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trophy className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  Bảng xếp hạng tuần
                </h2>
              </div>
              <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Theo XP
              </span>
            </div>

            {loadingSidebar ? (
              <div className="py-6 flex justify-center">
                <Loader2 className="h-4 w-4 animate-spin text-zinc-400" />
              </div>
            ) : leaderboard.length === 0 ? (
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Chưa có dữ liệu xếp hạng.</p>
            ) : (
              <ol className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                {leaderboard.map((member, idx) => (
                  <li key={member.id} className="py-2.5 first:pt-0 last:pb-0">
                    <Link
                      to={`/profile/${member.id}`}
                      className="flex items-center gap-2.5 group"
                    >
                      <span
                        className={`w-5 text-center text-xs font-bold tabular-nums shrink-0 ${
                          idx === 0
                            ? 'text-blue-600 dark:text-blue-400'
                            : 'text-zinc-400 dark:text-zinc-500'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <CommunityAvatar
                        name={member.display_name}
                        avatarUrl={member.avatar_url}
                        size="sm"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 truncate transition">
                          {member.display_name}
                        </p>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
                          {member.tests_completed} đề · {member.streak_days} ngày streak
                        </p>
                      </div>
                      <span className="shrink-0 text-xs font-bold tabular-nums text-zinc-800 dark:text-zinc-200">
                        {member.xp.toLocaleString('vi-VN')} XP
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </div>

          {/* Study Buddies */}
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111318] p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  Gợi ý bạn học cùng mục tiêu
                </h2>
              </div>
            </div>

            {loadingSidebar ? (
              <div className="py-6 flex justify-center">
                <Loader2 className="h-4 w-4 animate-spin text-zinc-400" />
              </div>
            ) : buddies.length === 0 ? (
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Chưa có gợi ý bạn học mới.
              </p>
            ) : (
              <div className="space-y-3">
                {buddies.map((buddy) => (
                  <div
                    key={buddy.id}
                    className="flex items-center justify-between gap-2.5"
                  >
                    <Link
                      to={`/profile/${buddy.id}`}
                      className="flex items-center gap-2.5 min-w-0 group"
                    >
                      <CommunityAvatar
                        name={buddy.display_name}
                        avatarUrl={buddy.avatar_url}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 truncate transition">
                          {buddy.display_name}
                        </p>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5 truncate">
                          <span>{buddy.target_goal}</span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-0.5 tabular-nums">
                            <Flame className="h-3 w-3 text-zinc-400" />
                            {buddy.streak_days}d
                          </span>
                        </p>
                      </div>
                    </Link>

                    <button
                      type="button"
                      onClick={() => void handleToggleBuddyFollow(buddy)}
                      className={`shrink-0 inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                        buddy.is_following
                          ? 'border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300'
                          : 'bg-blue-600 hover:bg-blue-700 text-white'
                      }`}
                    >
                      {buddy.is_following ? (
                        <>
                          <UserCheck className="h-3.5 w-3.5" />
                          Đang theo dõi
                        </>
                      ) : (
                        <>
                          <UserPlus className="h-3.5 w-3.5" />
                          Theo dõi
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Post Composer Modal (Create & Edit with Tiptap Rich Editor) */}
      <PostComposerModal
        open={composerOpen}
        onClose={() => {
          setComposerOpen(false);
          setEditingPost(null);
        }}
        editingPost={editingPost}
        onCreated={(createdPost) => {
          setPosts((prev) => [createdPost, ...prev]);
        }}
        onUpdated={(updatedPost) => {
          setPosts((prev) => prev.map((p) => (p.id === updatedPost.id ? updatedPost : p)));
        }}
      />
    </div>
  );
};
