import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Info,
  Loader2,
  Plus,
  Target,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { GroupCoverColor, StudyGroup, TARGET_GOAL_PRESETS } from '../../types/community';
import {
  createStudyGroup,
  fetchStudyGroups,
  toggleJoinStudyGroup,
} from '../../services/communityPhase2Service';
import { CommunitySubNav } from './CommunitySubNav';
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock';

const COVER_ACCENT_BAR: Record<GroupCoverColor, string> = {
  blue: 'bg-blue-600',
  slate: 'bg-slate-600 dark:bg-slate-400',
  zinc: 'bg-zinc-800 dark:bg-zinc-400',
  emerald: 'bg-emerald-600',
};

export const StudyGroupsPage: React.FC = () => {
  const { user, openAuthModal } = useAuth();
  const navigate = useNavigate();

  const [groups, setGroups] = useState<StudyGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [isPreviewMode, setIsPreviewMode] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  useBodyScrollLock(createOpen);
  const [name, setName] = useState('');
  const [goalTag, setGoalTag] = useState('TOEIC 750+');
  const [description, setDescription] = useState('');
  const [coverColor, setCoverColor] = useState<GroupCoverColor>('blue');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const loadGroups = useCallback(async () => {
    setLoading(true);
    const res = await fetchStudyGroups(user?.id);
    setGroups(res.groups);
    setIsPreviewMode(res.isPreviewMode);
    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    void loadGroups();
  }, [loadGroups]);

  const handleToggleJoin = async (group: StudyGroup) => {
    if (!user) {
      openAuthModal('signin');
      return;
    }
    const nextMember = !group.is_member;
    const delta = nextMember ? 1 : -1;
    setGroups((prev) =>
      prev.map((g) =>
        g.id === group.id
          ? { ...g, is_member: nextMember, members_count: Math.max(0, g.members_count + delta) }
          : g
      )
    );
    if (!isPreviewMode) {
      const res = await toggleJoinStudyGroup({
        groupId: group.id,
        userId: user.id,
        currentlyMember: Boolean(group.is_member),
      });
      if (!res.ok) {
        setGroups((prev) =>
          prev.map((g) =>
            g.id === group.id
              ? {
                  ...g,
                  is_member: !nextMember,
                  members_count: Math.max(0, g.members_count - delta),
                }
              : g
          )
        );
      }
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('signin');
      return;
    }
    if (name.trim().length < 3) {
      setCreateError('Tên nhóm cần ít nhất 3 ký tự.');
      return;
    }
    setCreating(true);
    setCreateError(null);
    const res = await createStudyGroup({
      name,
      description,
      goalTag,
      coverColor,
      creatorId: user.id,
    });
    setCreating(false);

    if (res.error || !res.group) {
      setCreateError(res.error || 'Không thể tạo nhóm.');
      return;
    }

    setGroups((prev) => [res.group!, ...prev]);
    setCreateOpen(false);
    setName('');
    setDescription('');
    navigate(`/community/groups/${res.group.slug}`);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-12">
      <header className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
              Nhóm học theo mục tiêu
            </h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Tham gia nhóm cùng mục tiêu điểm để chia sẻ tài liệu, chữa đề và giữ tiến độ hàng tuần.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (!user) {
                openAuthModal('signin');
                return;
              }
              setCreateOpen(true);
            }}
            className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white transition"
          >
            <Plus className="h-4 w-4" />
            Tạo nhóm mới
          </button>
        </div>
        <CommunitySubNav />
      </header>

      {isPreviewMode && (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#111318] px-4 py-3 flex items-start gap-2.5 text-xs text-zinc-600 dark:text-zinc-400">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-blue-600 dark:text-blue-400" />
          <p className="leading-relaxed">
            Đang hiển thị 4 nhóm học mẫu. Chạy file{' '}
            <code className="rounded bg-zinc-200/70 dark:bg-zinc-800 px-1.5 py-0.5 font-mono text-[11px] text-zinc-800 dark:text-zinc-200">
              supabase/schema.sql
            </code>{' '}
            trong Supabase SQL Editor để kích hoạt tạo nhóm và đồng bộ thành viên trực tuyến.
          </p>
        </div>
      )}

      {loading ? (
        <div className="py-16 flex justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {groups.map((group) => (
            <article
              key={group.id}
              className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111318] overflow-hidden flex flex-col justify-between hover:border-zinc-300 dark:hover:border-zinc-700 transition"
            >
              <div className={`h-1 w-full ${COVER_ACCENT_BAR[group.cover_color] || 'bg-blue-600'}`} />
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-2 py-0.5 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                      <Target className="h-3 w-3 text-blue-600 dark:text-blue-400" />
                      {group.goal_tag}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                      <Users className="h-3.5 w-3.5" />
                      {group.members_count} thành viên
                    </span>
                  </div>

                  <div>
                    <Link
                      to={`/community/groups/${group.slug}`}
                      className="text-base font-bold text-zinc-900 dark:text-zinc-100 hover:text-blue-600 dark:hover:text-blue-400 transition"
                    >
                      {group.name}
                    </Link>
                    <p className="mt-1 text-xs sm:text-sm leading-relaxed text-zinc-600 dark:text-zinc-400 line-clamp-2">
                      {group.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800/80">
                  <Link
                    to={`/community/groups/${group.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:text-blue-600 dark:hover:text-blue-400 transition"
                  >
                    Xem bảng tin
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>

                  <button
                    type="button"
                    onClick={() => void handleToggleJoin(group)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                      group.is_member
                        ? 'border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                        : 'bg-blue-600 hover:bg-blue-700 text-white'
                    }`}
                  >
                    {group.is_member ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        Đã tham gia
                      </>
                    ) : (
                      'Tham gia'
                    )}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Create Group Modal */}
      {createOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[75] flex items-center justify-center bg-zinc-950/60 backdrop-blur-[2px] p-4 overscroll-none"
            onClick={() => setCreateOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Tạo nhóm học mới"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111318] shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 px-5 py-4">
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  Tạo nhóm học mới
                </h3>
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleCreate} className="p-5 space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Tên nhóm học
                  </label>
                  <input
                    type="text"
                    maxLength={100}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ví dụ: Luyện TOEIC 850+ cấp tốc 60 ngày"
                    className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0D1016] px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Mục tiêu chính
                  </label>
                  <input
                    type="text"
                    maxLength={40}
                    value={goalTag}
                    onChange={(e) => setGoalTag(e.target.value)}
                    className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0D1016] px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 focus:border-blue-500 focus:outline-none"
                  />
                  <div className="flex flex-wrap gap-1">
                    {TARGET_GOAL_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setGoalTag(preset)}
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-medium transition ${
                          goalTag === preset
                            ? 'border-blue-600 bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300'
                            : 'border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Mô tả ngắn
                  </label>
                  <textarea
                    rows={3}
                    maxLength={280}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Nội dung nhóm sẽ trao đổi và lịch luyện đề chung..."
                    className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0D1016] px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 focus:border-blue-500 focus:outline-none resize-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Màu nhấn nhận diện
                  </label>
                  <div className="flex items-center gap-2">
                    {(['blue', 'slate', 'zinc', 'emerald'] as GroupCoverColor[]).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setCoverColor(c)}
                        aria-label={`Màu ${c}`}
                        className={`h-7 w-7 rounded-lg ${COVER_ACCENT_BAR[c]} flex items-center justify-center ring-offset-2 dark:ring-offset-[#111318] ${
                          coverColor === c ? 'ring-2 ring-blue-600' : 'opacity-70 hover:opacity-100'
                        }`}
                      >
                        {coverColor === c && <Check className="h-3.5 w-3.5 text-white" />}
                      </button>
                    ))}
                  </div>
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
                    Tạo nhóm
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
