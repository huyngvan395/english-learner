import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Loader2, MessageSquare, Send, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { formatRelativeTimeVi, QuestionDiscussion } from '../../types/community';
import {
  createQuestionDiscussion,
  deleteQuestionDiscussion,
  fetchQuestionDiscussions,
  toggleCommunityLike,
} from '../../services/communityService';
import { CommunityAvatar } from './CommunityAvatar';
import { MarkdownContent } from './MarkdownContent';

interface QuestionDiscussionPanelProps {
  testId: string;
  questionNumber: number;
  onCountChange?: (count: number) => void;
}

export const QuestionDiscussionPanel: React.FC<QuestionDiscussionPanelProps> = ({
  testId,
  questionNumber,
  onCountChange,
}) => {
  const { user, openAuthModal } = useAuth();
  const [items, setItems] = useState<QuestionDiscussion[]>([]);
  const [loading, setLoading] = useState(true);
  const [isPreviewMode, setIsPreviewMode] = useState(false);

  const [draft, setDraft] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      const res = await fetchQuestionDiscussions(testId, questionNumber, user?.id);
      if (!active) return;
      setItems(res.items);
      setIsPreviewMode(res.isPreviewMode);
      onCountChange?.(res.items.length);
      setLoading(false);
    };
    void load();
    return () => {
      active = false;
    };
  }, [testId, questionNumber, user?.id, onCountChange]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('signin');
      return;
    }
    const text = draft.trim();
    if (!text) return;

    setSubmitting(true);
    setError(null);
    const res = await createQuestionDiscussion({
      testId,
      questionNumber,
      authorId: user.id,
      content: text,
    });
    setSubmitting(false);

    if (res.error || !res.item) {
      setError(res.error || 'Không thể gửi thảo luận lúc này.');
      return;
    }

    setItems((prev) => {
      const next = [res.item!, ...prev];
      onCountChange?.(next.length);
      return next;
    });
    setDraft('');
  };

  const handleToggleLike = async (item: QuestionDiscussion) => {
    if (!user) {
      openAuthModal('signin');
      return;
    }
    const nextLiked = !item.viewer_has_liked;
    setItems((prev) =>
      prev.map((x) =>
        x.id === item.id
          ? {
              ...x,
              viewer_has_liked: nextLiked,
              likes_count: Math.max(0, x.likes_count + (nextLiked ? 1 : -1)),
            }
          : x
      )
    );
    if (!isPreviewMode) {
      const res = await toggleCommunityLike({
        userId: user.id,
        targetType: 'discussion',
        targetId: item.id,
        currentlyLiked: Boolean(item.viewer_has_liked),
      });
      if (!res.ok) {
        setItems((prev) =>
          prev.map((x) =>
            x.id === item.id
              ? {
                  ...x,
                  viewer_has_liked: item.viewer_has_liked,
                  likes_count: item.likes_count,
                }
              : x
          )
        );
      }
    }
  };

  const handleDelete = async (id: string) => {
    if (!user || isPreviewMode) return;
    const res = await deleteQuestionDiscussion(id, user.id);
    if (res.ok) {
      setItems((prev) => {
        const next = prev.filter((x) => x.id !== id);
        onCountChange?.(next.length);
        return next;
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
          Thảo luận Câu {questionNumber}
        </h4>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Đặt thắc mắc về bẫy đáp án, cách dịch hoặc mẹo loại trừ cho riêng câu hỏi này.
        </p>
      </div>

      {/* Composer */}
      {user ? (
        <form onSubmit={handleSubmit} className="space-y-2">
          <textarea
            rows={3}
            maxLength={3000}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={`Chia sẻ góc nhìn hoặc câu hỏi của bạn về Câu ${questionNumber}...`}
            className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0D1016] px-3.5 py-2.5 text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:border-blue-500 focus:bg-white dark:focus:bg-[#111318] focus:outline-none transition resize-none"
          />
          {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting || !draft.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-3.5 py-2 text-xs font-semibold text-white transition"
            >
              {submitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              Gửi thảo luận
            </button>
          </div>
        </form>
      ) : (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0D1016] px-4 py-3 flex items-center justify-between gap-3">
          <p className="text-xs text-zinc-600 dark:text-zinc-400">
            Đăng nhập để đặt câu hỏi hoặc chia sẻ mẹo giải cho câu này.
          </p>
          <button
            type="button"
            onClick={() => openAuthModal('signin')}
            className="shrink-0 rounded-lg bg-blue-600 hover:bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white transition"
          >
            Đăng nhập
          </button>
        </div>
      )}

      {/* List */}
      {loading ? (
        <div className="py-8 flex justify-center">
          <Loader2 className="h-4 w-4 animate-spin text-zinc-400" />
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#0D1016] px-4 py-8 text-center space-y-1.5">
          <MessageSquare className="h-5 w-5 mx-auto text-zinc-400" />
          <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
            Chưa có thảo luận nào cho Câu {questionNumber}.
          </p>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
            Bạn có thể để lại câu hỏi hoặc ghi chú mẹo làm bài để giúp các bạn học sau.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const isOwner = Boolean(user && user.id === item.author_id);
            return (
              <div
                key={item.id}
                className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0D1016] p-3.5 space-y-2"
              >
                <div className="flex items-start gap-2.5">
                  <Link to={`/profile/${item.author_id}`} className="shrink-0 mt-0.5">
                    <CommunityAvatar
                      name={item.author?.display_name}
                      avatarUrl={item.author?.avatar_url}
                      size="xs"
                    />
                  </Link>
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs min-w-0">
                        <Link
                          to={`/profile/${item.author_id}`}
                          className="font-semibold text-zinc-900 dark:text-zinc-100 hover:text-blue-600 dark:hover:text-blue-400 truncate"
                        >
                          {item.author?.display_name || 'Học viên TOEIC'}
                        </Link>
                        <span className="text-zinc-400">·</span>
                        <span className="text-zinc-500 dark:text-zinc-400">
                          {formatRelativeTimeVi(item.created_at)}
                        </span>
                      </div>
                      {isOwner && !isPreviewMode && (
                        <button
                          type="button"
                          onClick={() => void handleDelete(item.id)}
                          aria-label="Xóa thảo luận"
                          className="text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 transition"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                    <MarkdownContent content={item.content} className="text-[13px]" />

                    <div className="pt-0.5">
                      <button
                        type="button"
                        onClick={() => void handleToggleLike(item)}
                        className={`inline-flex items-center gap-1 text-[11px] font-medium transition ${
                          item.viewer_has_liked
                            ? 'text-blue-600 dark:text-blue-400'
                            : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                        }`}
                      >
                        <Heart
                          className={`h-3 w-3 ${item.viewer_has_liked ? 'fill-current' : ''}`}
                        />
                        <span className="tabular-nums">{item.likes_count}</span>
                        <span>Hữu ích</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
