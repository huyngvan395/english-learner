import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  CheckCircle2,
  CornerDownRight,
  Edit3,
  Flag,
  Heart,
  Loader2,
  MessageSquare,
  Send,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  CommunityComment,
  CommunityPost,
  formatRelativeTimeVi,
  getCategoryMeta,
} from '../../types/community';
import {
  createPostComment,
  deleteCommunityPost,
  deletePostComment,
  fetchPostComments,
  setAcceptedComment,
  toggleCommunityBookmark,
  toggleCommunityLike,
} from '../../services/communityService';
import { CommunityAvatar } from './CommunityAvatar';
import { CommunityRichContent } from './CommunityRichContent';
import { MarkdownContent } from './MarkdownContent';
import { PostAttachmentCard } from './PostAttachmentCard';
import { RankBadge } from '../../components/RankBadge';

interface CommunityPostCardProps {
  post: CommunityPost;
  authorRank?: number | null;
  isPreviewMode?: boolean;
  onEditPost?: (post: CommunityPost) => void;
  onPostUpdated?: (updated: CommunityPost) => void;
  onPostDeleted?: (postId: string) => void;
}

export const CommunityPostCard: React.FC<CommunityPostCardProps> = ({
  post,
  authorRank,
  isPreviewMode = false,
  onEditPost,
  onPostUpdated,
  onPostDeleted,
}) => {
  const { user, openAuthModal } = useAuth();
  const isOwner = Boolean(user && user.id === post.author_id);
  const categoryMeta = getCategoryMeta(post.category);

  const [liked, setLiked] = useState(Boolean(post.viewer_has_liked));
  const [likesCount, setLikesCount] = useState(post.likes_count);
  const [bookmarked, setBookmarked] = useState(Boolean(post.viewer_has_bookmarked));
  const [commentsCount, setCommentsCount] = useState(post.comments_count);
  const [acceptedCommentId, setAcceptedCommentId] = useState<string | null>(
    post.accepted_comment_id
  );

  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsLoaded, setCommentsLoaded] = useState(false);
  const [comments, setComments] = useState<CommunityComment[]>([]);

  const [newComment, setNewComment] = useState('');
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [commentError, setCommentError] = useState<string | null>(null);

  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [replySubmitting, setReplySubmitting] = useState(false);

  const [reported, setReported] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const sortedComments = useMemo(() => {
    if (!acceptedCommentId) return comments;
    const accepted = comments.filter((c) => c.id === acceptedCommentId);
    const others = comments.filter((c) => c.id !== acceptedCommentId);
    return [...accepted, ...others];
  }, [comments, acceptedCommentId]);

  const handleToggleComments = async () => {
    const nextOpen = !commentsOpen;
    setCommentsOpen(nextOpen);
    if (nextOpen && !commentsLoaded) {
      setCommentsLoading(true);
      const list = await fetchPostComments(post.id, user?.id);
      setComments(list);
      setCommentsLoaded(true);
      setCommentsLoading(false);
    }
  };

  const handleLikePost = async () => {
    if (!user) {
      openAuthModal('signin');
      return;
    }
    const nextLiked = !liked;
    setLiked(nextLiked);
    setLikesCount((c) => Math.max(0, c + (nextLiked ? 1 : -1)));

    if (!isPreviewMode) {
      const res = await toggleCommunityLike({
        userId: user.id,
        targetType: 'post',
        targetId: post.id,
        currentlyLiked: liked,
      });
      if (!res.ok) {
        setLiked(liked);
        setLikesCount(likesCount);
      }
    }
  };

  const handleBookmarkPost = async () => {
    if (!user) {
      openAuthModal('signin');
      return;
    }
    const next = !bookmarked;
    setBookmarked(next);
    if (!isPreviewMode) {
      const res = await toggleCommunityBookmark({
        userId: user.id,
        postId: post.id,
        currentlyBookmarked: bookmarked,
      });
      if (!res.ok) setBookmarked(bookmarked);
    }
  };

  const handleDeletePost = async () => {
    if (!user || !isOwner) return;
    if (!window.confirm('Bạn có chắc muốn xóa bài viết này?')) return;
    setDeleting(true);
    const res = await deleteCommunityPost(post.id, user.id);
    setDeleting(false);
    if (res.ok) {
      onPostDeleted?.(post.id);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('signin');
      return;
    }
    const text = newComment.trim();
    if (!text) return;

    setCommentSubmitting(true);
    setCommentError(null);
    const { comment, error } = await createPostComment({
      postId: post.id,
      authorId: user.id,
      parentId: null,
      content: text,
    });
    setCommentSubmitting(false);

    if (error || !comment) {
      setCommentError(error || 'Không thể gửi bình luận.');
      return;
    }

    setComments((prev) => [...prev, comment]);
    setCommentsCount((c) => c + 1);
    setNewComment('');
  };

  const handleAddReply = async (parentId: string) => {
    if (!user) {
      openAuthModal('signin');
      return;
    }
    const text = replyDraft.trim();
    if (!text) return;

    setReplySubmitting(true);
    setCommentError(null);
    const { comment, error } = await createPostComment({
      postId: post.id,
      authorId: user.id,
      parentId,
      content: text,
    });
    setReplySubmitting(false);

    if (error || !comment) {
      setCommentError(error || 'Không thể gửi phản hồi.');
      return;
    }

    setComments((prev) =>
      prev.map((c) =>
        c.id === parentId ? { ...c, replies: [...(c.replies || []), comment] } : c
      )
    );
    setCommentsCount((c) => c + 1);
    setReplyDraft('');
    setReplyingToId(null);
  };

  const handleToggleCommentLike = async (commentId: string, currentlyLiked: boolean) => {
    if (!user) {
      openAuthModal('signin');
      return;
    }
    const updateTree = (list: CommunityComment[], nextLiked: boolean): CommunityComment[] =>
      list.map((c) => {
        if (c.id === commentId) {
          return {
            ...c,
            viewer_has_liked: nextLiked,
            likes_count: Math.max(0, c.likes_count + (nextLiked ? 1 : -1)),
          };
        }
        if (c.replies && c.replies.length > 0) {
          return { ...c, replies: updateTree(c.replies, nextLiked) };
        }
        return c;
      });

    setComments((prev) => updateTree(prev, !currentlyLiked));

    if (!isPreviewMode) {
      const res = await toggleCommunityLike({
        userId: user.id,
        targetType: 'comment',
        targetId: commentId,
        currentlyLiked,
      });
      if (!res.ok) {
        setComments((prev) => updateTree(prev, currentlyLiked));
      }
    }
  };

  const handleAcceptComment = async (commentId: string) => {
    if (!user || !isOwner) return;
    const nextId = acceptedCommentId === commentId ? null : commentId;
    setAcceptedCommentId(nextId);

    if (!isPreviewMode) {
      const res = await setAcceptedComment(post.id, nextId, user.id);
      if (!res.ok) {
        setAcceptedCommentId(acceptedCommentId);
        return;
      }
    }
    onPostUpdated?.({ ...post, accepted_comment_id: nextId });
  };

  const handleDeleteComment = async (commentId: string, parentId: string | null) => {
    if (!user) return;
    const res = await deletePostComment(commentId, user.id);
    if (!res.ok) return;

    if (!parentId) {
      const target = comments.find((c) => c.id === commentId);
      const removedTotal = 1 + (target?.replies?.length || 0);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      setCommentsCount((c) => Math.max(0, c - removedTotal));
      if (acceptedCommentId === commentId) setAcceptedCommentId(null);
    } else {
      setComments((prev) =>
        prev.map((c) =>
          c.id === parentId
            ? { ...c, replies: (c.replies || []).filter((r) => r.id !== commentId) }
            : c
        )
      );
      setCommentsCount((c) => Math.max(0, c - 1));
    }
  };

  return (
    <article className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111318] transition hover:border-zinc-300 dark:hover:border-zinc-700">
      <div className="p-4 sm:p-5 space-y-3.5">
        {/* Author Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link to={`/profile/${post.author_id}`} className="shrink-0">
              <CommunityAvatar
                name={post.author?.display_name}
                avatarUrl={post.author?.avatar_url}
                size="md"
              />
            </Link>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <Link
                  to={`/profile/${post.author_id}`}
                  className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 hover:text-blue-600 dark:hover:text-blue-400 truncate transition"
                >
                  {post.author?.display_name || 'Học viên TOEIC'}
                </Link>
                <RankBadge rank={authorRank} badgeCode={post.author?.rank_badge} compact />
                {post.author?.target_goal && (
                  <span className="inline-flex items-center rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-1.5 py-0.5 text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
                    {post.author.target_goal}
                  </span>
                )}
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                <span>{formatRelativeTimeVi(post.created_at)}</span>
                <span>·</span>
                <span className="font-medium text-zinc-600 dark:text-zinc-300">
                  {categoryMeta.label}
                </span>
                {post.category === 'qa' && acceptedCommentId && (
                  <>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Đã có lời giải
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {isOwner ? (
              <>
                {onEditPost && (
                  <button
                    type="button"
                    onClick={() => onEditPost(post)}
                    title="Chỉnh sửa bài viết"
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 transition"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleDeletePost}
                  title="Xóa bài viết"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 transition"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setReported(true)}
                title="Báo cáo bài viết"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 transition"
              >
                <Flag className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {reported && (
          <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-xs text-zinc-600 dark:text-zinc-400 flex items-center justify-between">
            <span>Đã ghi nhận phản hồi báo cáo nội dung. Cảm ơn bạn đã giữ cộng đồng sạch sẽ.</span>
            <button
              type="button"
              onClick={() => setReported(false)}
              className="text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 font-medium ml-2"
            >
              Đóng
            </button>
          </div>
        )}

        {/* Title & Content */}
        <div className="space-y-2">
          <h3 className="text-[15px] sm:text-base font-bold leading-snug text-zinc-900 dark:text-zinc-100">
            {post.title}
          </h3>
          <CommunityRichContent content={post.content} format={post.content_format} />
        </div>

        {/* Optional Attachment */}
        {post.attachment_type !== 'none' && (
          <PostAttachmentCard type={post.attachment_type} data={post.attachment_data} />
        )}

        {/* Action Strip */}
        <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-zinc-100 dark:border-zinc-800/80">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleLikePost}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                liked
                  ? 'bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400'
                  : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              <Heart className={`h-4 w-4 ${liked ? 'fill-current' : ''}`} />
              <span className="tabular-nums">{likesCount}</span>
              <span className="hidden sm:inline">Thích</span>
            </button>

            <button
              type="button"
              onClick={handleToggleComments}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                commentsOpen
                  ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100'
                  : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              <MessageSquare className="h-4 w-4" />
              <span className="tabular-nums">{commentsCount}</span>
              <span className="hidden sm:inline">Bình luận</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleBookmarkPost}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
              bookmarked
                ? 'bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400'
                : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 hover:text-zinc-900 dark:hover:text-zinc-100'
            }`}
          >
            <Bookmark className={`h-4 w-4 ${bookmarked ? 'fill-current' : ''}`} />
            <span>{bookmarked ? 'Đã lưu' : 'Lưu'}</span>
          </button>
        </div>
      </div>

      {/* Comments Section (1-level nested + Accepted Answer) */}
      {commentsOpen && (
        <div className="border-t border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#0D1016] px-4 sm:px-5 py-4 space-y-4 rounded-b-2xl">
          {commentsLoading ? (
            <div className="flex items-center justify-center gap-2 py-4 text-xs text-zinc-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              Đang tải bình luận...
            </div>
          ) : sortedComments.length === 0 ? (
            <p className="text-xs text-zinc-500 dark:text-zinc-400 py-1">
              Chưa có bình luận nào. Hãy là người đầu tiên đóng góp ý kiến!
            </p>
          ) : (
            <div className="space-y-3.5">
              {sortedComments.map((comment) => {
                const isAccepted = acceptedCommentId === comment.id;
                const isCommentOwner = Boolean(user && user.id === comment.author_id);

                return (
                  <div
                    key={comment.id}
                    className={`rounded-xl border p-3.5 space-y-2.5 ${
                      isAccepted
                        ? 'border-emerald-300 dark:border-emerald-800/80 bg-emerald-50/40 dark:bg-emerald-950/20'
                        : 'border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111318]'
                    }`}
                  >
                    {isAccepted && (
                      <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Câu trả lời hữu ích nhất
                      </div>
                    )}

                    <div className="flex items-start gap-2.5">
                      <Link to={`/profile/${comment.author_id}`} className="shrink-0 mt-0.5">
                        <CommunityAvatar
                          name={comment.author?.display_name}
                          avatarUrl={comment.author?.avatar_url}
                          size="xs"
                        />
                      </Link>
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 text-xs min-w-0">
                            <Link
                              to={`/profile/${comment.author_id}`}
                              className="font-semibold text-zinc-900 dark:text-zinc-100 hover:text-blue-600 dark:hover:text-blue-400 truncate"
                            >
                              {comment.author?.display_name || 'Học viên TOEIC'}
                            </Link>
                            <span className="text-zinc-400">·</span>
                            <span className="text-zinc-500 dark:text-zinc-400">
                              {formatRelativeTimeVi(comment.created_at)}
                            </span>
                          </div>

                          {isOwner && post.category === 'qa' && (
                            <button
                              type="button"
                              onClick={() => handleAcceptComment(comment.id)}
                              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium transition ${
                                isAccepted
                                  ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300'
                                  : 'border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:border-emerald-500 hover:text-emerald-700 dark:hover:text-emerald-400'
                              }`}
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              {isAccepted ? 'Bỏ chọn' : 'Chọn hữu ích nhất'}
                            </button>
                          )}
                        </div>

                        <MarkdownContent content={comment.content} className="text-[13px]" />

                        <div className="flex items-center gap-3 pt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                          <button
                            type="button"
                            onClick={() =>
                              handleToggleCommentLike(comment.id, Boolean(comment.viewer_has_liked))
                            }
                            className={`inline-flex items-center gap-1 font-medium transition ${
                              comment.viewer_has_liked
                                ? 'text-blue-600 dark:text-blue-400'
                                : 'hover:text-zinc-900 dark:hover:text-zinc-200'
                            }`}
                          >
                            <Heart
                              className={`h-3 w-3 ${comment.viewer_has_liked ? 'fill-current' : ''}`}
                            />
                            <span className="tabular-nums">{comment.likes_count}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              if (!user) {
                                openAuthModal('signin');
                                return;
                              }
                              setReplyingToId(replyingToId === comment.id ? null : comment.id);
                              setReplyDraft('');
                            }}
                            className="inline-flex items-center gap-1 font-medium hover:text-zinc-900 dark:hover:text-zinc-200 transition"
                          >
                            <CornerDownRight className="h-3 w-3" />
                            Trả lời
                          </button>

                          {isCommentOwner && !isPreviewMode && (
                            <button
                              type="button"
                              onClick={() => handleDeleteComment(comment.id, null)}
                              className="font-medium hover:text-rose-600 dark:hover:text-rose-400 transition"
                            >
                              Xóa
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* 1-Level Nested Replies */}
                    {comment.replies && comment.replies.length > 0 && (
                      <div className="ml-6 sm:ml-9 pl-3 border-l border-zinc-200 dark:border-zinc-800 space-y-2.5 pt-1">
                        {comment.replies.map((reply) => {
                          const isReplyOwner = Boolean(user && user.id === reply.author_id);
                          return (
                            <div key={reply.id} className="flex items-start gap-2">
                              <Link to={`/profile/${reply.author_id}`} className="shrink-0 mt-0.5">
                                <CommunityAvatar
                                  name={reply.author?.display_name}
                                  avatarUrl={reply.author?.avatar_url}
                                  size="xs"
                                />
                              </Link>
                              <div className="flex-1 min-w-0 space-y-0.5">
                                <div className="flex items-center gap-1.5 text-xs">
                                  <Link
                                    to={`/profile/${reply.author_id}`}
                                    className="font-semibold text-zinc-900 dark:text-zinc-100 hover:text-blue-600 dark:hover:text-blue-400 truncate"
                                  >
                                    {reply.author?.display_name || 'Học viên TOEIC'}
                                  </Link>
                                  <span className="text-zinc-400">·</span>
                                  <span className="text-zinc-500 dark:text-zinc-400">
                                    {formatRelativeTimeVi(reply.created_at)}
                                  </span>
                                </div>
                                <MarkdownContent content={reply.content} className="text-[13px]" />
                                <div className="flex items-center gap-3 pt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleToggleCommentLike(
                                        reply.id,
                                        Boolean(reply.viewer_has_liked)
                                      )
                                    }
                                    className={`inline-flex items-center gap-1 font-medium transition ${
                                      reply.viewer_has_liked
                                        ? 'text-blue-600 dark:text-blue-400'
                                        : 'hover:text-zinc-900 dark:hover:text-zinc-200'
                                    }`}
                                  >
                                    <Heart
                                      className={`h-3 w-3 ${
                                        reply.viewer_has_liked ? 'fill-current' : ''
                                      }`}
                                    />
                                    <span className="tabular-nums">{reply.likes_count}</span>
                                  </button>
                                  {isReplyOwner && !isPreviewMode && (
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteComment(reply.id, comment.id)}
                                      className="font-medium hover:text-rose-600 dark:hover:text-rose-400 transition"
                                    >
                                      Xóa
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Inline Reply Box */}
                    {replyingToId === comment.id && (
                      <div className="ml-6 sm:ml-9 flex items-center gap-2 pt-1">
                        <input
                          type="text"
                          value={replyDraft}
                          onChange={(e) => setReplyDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault();
                              void handleAddReply(comment.id);
                            }
                          }}
                          placeholder={`Trả lời ${comment.author?.display_name || 'bình luận'}...`}
                          className="flex-1 min-w-0 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 focus:border-blue-500 focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={replySubmitting || !replyDraft.trim()}
                          onClick={() => void handleAddReply(comment.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-3 py-1.5 text-xs font-semibold text-white transition"
                        >
                          {replySubmitting ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Send className="h-3.5 w-3.5" />
                          )}
                          Gửi
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {commentError && (
            <p className="text-xs text-rose-600 dark:text-rose-400">{commentError}</p>
          )}

          {/* New Root Comment Input */}
          {user ? (
            <form onSubmit={handleAddComment} className="flex items-center gap-2">
              <input
                type="text"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Viết bình luận hoặc gợi ý lời giải..."
                className="flex-1 min-w-0 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111318] px-3.5 py-2 text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:border-blue-500 focus:outline-none transition"
              />
              <button
                type="submit"
                disabled={commentSubmitting || !newComment.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-3.5 py-2 text-xs font-semibold text-white transition"
              >
                {commentSubmitting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                Gửi
              </button>
            </form>
          ) : (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111318] px-3.5 py-2.5">
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                Đăng nhập để bình luận và đánh dấu câu trả lời hữu ích.
              </span>
              <button
                type="button"
                onClick={() => openAuthModal('signin')}
                className="shrink-0 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 hover:border-blue-500 px-3 py-1 text-xs font-semibold text-zinc-800 dark:text-zinc-200 transition"
              >
                Đăng nhập
              </button>
            </div>
          )}
        </div>
      )}
    </article>
  );
};
