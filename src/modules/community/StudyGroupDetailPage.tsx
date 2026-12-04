import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Loader2,
  LogOut,
  PenSquare,
  Target,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  COMMUNITY_CATEGORIES,
  CommunityFilterTab,
  CommunityPost,
  StudyGroup,
  StudyGroupMember,
} from '../../types/community';
import { fetchFeedPosts } from '../../services/communityService';
import {
  fetchStudyGroupBySlug,
  fetchStudyGroupMembers,
  toggleJoinStudyGroup,
} from '../../services/communityPhase2Service';
import { CommunityAvatar } from './CommunityAvatar';
import { CommunityPostCard } from './CommunityPostCard';
import { PostComposerModal } from './PostComposerModal';

export const StudyGroupDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { user, openAuthModal } = useAuth();

  const [group, setGroup] = useState<StudyGroup | null>(null);
  const [members, setMembers] = useState<StudyGroupMember[]>([]);
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [isPreviewMode, setIsPreviewMode] = useState(false);

  const [activeFilter, setActiveFilter] = useState<CommunityFilterTab>('all');
  const [loading, setLoading] = useState(true);
  const [loadingPosts, setLoadingPosts] = useState(false);

  const [composerOpen, setComposerOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<CommunityPost | null>(null);

  const loadGroup = useCallback(async () => {
    if (!slug) return;
    setLoading(true);
    const res = await fetchStudyGroupBySlug(slug, user?.id);
    setGroup(res.group);
    setIsPreviewMode(res.isPreviewMode);
    if (res.group) {
      const mems = await fetchStudyGroupMembers(res.group.id);
      setMembers(mems);
    }
    setLoading(false);
  }, [slug, user?.id]);

  useEffect(() => {
    void loadGroup();
  }, [loadGroup]);

  useEffect(() => {
    if (!group) return;
    let active = true;
    const loadGroupPosts = async () => {
      setLoadingPosts(true);
      const res = await fetchFeedPosts({
        filter: activeFilter,
        sort: 'newest',
        viewerId: user?.id,
        groupId: group.id,
      });
      if (active) {
        setPosts(res.posts);
        setLoadingPosts(false);
      }
    };
    void loadGroupPosts();
    return () => {
      active = false;
    };
  }, [group, activeFilter, user?.id]);

  const handleToggleMembership = async () => {
    if (!group) return;
    if (!user) {
      openAuthModal('signin');
      return;
    }
    const nextMember = !group.is_member;
    const delta = nextMember ? 1 : -1;
    setGroup((prev) =>
      prev
        ? {
            ...prev,
            is_member: nextMember,
            members_count: Math.max(0, prev.members_count + delta),
          }
        : prev
    );
    if (!isPreviewMode) {
      const res = await toggleJoinStudyGroup({
        groupId: group.id,
        userId: user.id,
        currentlyMember: Boolean(group.is_member),
      });
      if (!res.ok) {
        setGroup((prev) =>
          prev
            ? {
                ...prev,
                is_member: !nextMember,
                members_count: Math.max(0, prev.members_count - delta),
              }
            : prev
        );
      } else {
        const mems = await fetchStudyGroupMembers(group.id);
        setMembers(mems);
      }
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl py-16 flex justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!group) {
    return (
      <div className="mx-auto max-w-3xl py-16 text-center space-y-3">
        <h1 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
          Không tìm thấy nhóm học
        </h1>
        <Link
          to="/community/groups"
          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-semibold text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Quay lại danh sách nhóm
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-12">
      <div>
        <Link
          to="/community/groups"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Tất cả nhóm học
        </Link>
      </div>

      {/* Group Header */}
      <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111318] p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-2 py-0.5 text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                <Target className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                {group.goal_tag}
              </span>
              <span className="inline-flex items-center gap-1 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                <Users className="h-3.5 w-3.5" />
                {group.members_count} thành viên
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
              {group.name}
            </h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              {group.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleToggleMembership()}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                group.is_member
                  ? 'border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                  : 'border border-blue-600 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/15'
              }`}
            >
              {group.is_member ? (
                <>
                  <LogOut className="h-3.5 w-3.5" />
                  Rời nhóm
                </>
              ) : (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Tham gia nhóm
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                if (!user) {
                  openAuthModal('signin');
                  return;
                }
                setEditingPost(null);
                setComposerOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition"
            >
              <PenSquare className="h-3.5 w-3.5" />
              Viết bài trong nhóm
            </button>
          </div>
        </div>
      </section>

      {/* Main 2-Column Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Group Feed */}
        <div className="lg:col-span-8 space-y-4 min-w-0">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {[
              { id: 'all' as CommunityFilterTab, label: 'Tất cả' },
              ...COMMUNITY_CATEGORIES.map((c) => ({
                id: c.id as CommunityFilterTab,
                label: c.label,
              })),
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveFilter(tab.id)}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  activeFilter === tab.id
                    ? 'bg-blue-600 text-white'
                    : 'border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111318] text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {loadingPosts ? (
            <div className="py-12 flex justify-center">
              <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
            </div>
          ) : posts.length === 0 ? (
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111318] p-10 text-center space-y-2.5">
              <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Chưa có bài viết nào trong nhóm này
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Hãy mở đầu cuộc thảo luận hoặc chia sẻ lộ trình ôn tập của bạn.
              </p>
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
        </div>

        {/* Group Members Sidebar */}
        <aside className="lg:col-span-4 lg:sticky lg:top-20 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111318] p-4 sm:p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              Thành viên nổi bật
            </h2>
            <span className="text-xs text-zinc-500 tabular-nums">{group.members_count}</span>
          </div>

          {members.length === 0 ? (
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Hãy là người đầu tiên tham gia nhóm này.
            </p>
          ) : (
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
              {members.slice(0, 12).map((m) => (
                <Link
                  key={m.id}
                  to={`/profile/${m.user_id}`}
                  className="py-2.5 first:pt-0 last:pb-0 flex items-center gap-2.5 group"
                >
                  <CommunityAvatar
                    name={m.profile?.display_name}
                    avatarUrl={m.profile?.avatar_url}
                    size="sm"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 truncate transition">
                        {m.profile?.display_name || 'Học viên TOEIC'}
                      </p>
                      {m.role === 'admin' && (
                        <span className="rounded bg-blue-50 dark:bg-blue-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700 dark:text-blue-300">
                          Quản trị
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                      {m.profile?.target_goal || group.goal_tag}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </aside>
      </div>

      <PostComposerModal
        open={composerOpen}
        onClose={() => {
          setComposerOpen(false);
          setEditingPost(null);
        }}
        editingPost={editingPost}
        groupId={group.id}
        groupName={group.name}
        onCreated={(created) => setPosts((prev) => [created, ...prev])}
        onUpdated={(updated) =>
          setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
        }
      />
    </div>
  );
};
