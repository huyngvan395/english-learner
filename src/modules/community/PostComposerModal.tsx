import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Award, Eye, Loader2, PenLine, Send, Trash2, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import {
  COMMUNITY_CATEGORIES,
  CommunityCategory,
  CommunityPost,
  PostAttachmentType,
  TestResultAttachment,
} from '../../types/community';
import { createCommunityPost } from '../../services/communityService';
import { MarkdownContent } from './MarkdownContent';
import { PostAttachmentCard } from './PostAttachmentCard';

interface PostComposerModalProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (post: CommunityPost) => void;
  defaultCategory?: CommunityCategory;
  initialTitle?: string;
  initialContent?: string;
  initialTestResult?: TestResultAttachment | null;
}

export const PostComposerModal: React.FC<PostComposerModalProps> = ({
  open,
  onClose,
  onCreated,
  defaultCategory = 'qa',
  initialTitle = '',
  initialContent = '',
  initialTestResult = null,
}) => {
  const { user, openAuthModal } = useAuth();
  const { examHistory } = useApp();

  const [category, setCategory] = useState<CommunityCategory>(defaultCategory);
  const [title, setTitle] = useState(initialTitle);
  const [content, setContent] = useState(initialContent);
  const [previewMode, setPreviewMode] = useState(false);
  const [attachedResult, setAttachedResult] = useState<TestResultAttachment | null>(
    initialTestResult
  );
  const [showExamPicker, setShowExamPicker] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setCategory(initialTestResult ? 'score' : defaultCategory);
    setTitle(initialTitle);
    setContent(initialContent);
    setAttachedResult(initialTestResult);
    setPreviewMode(false);
    setShowExamPicker(false);
    setError(null);
  }, [open, defaultCategory, initialTitle, initialContent, initialTestResult]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const recentExams = examHistory.slice(0, 8);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('signin');
      return;
    }
    const cleanTitle = title.trim();
    const cleanContent = content.trim();
    if (cleanTitle.length < 3) {
      setError('Tiêu đề cần ít nhất 3 ký tự.');
      return;
    }
    if (!cleanContent) {
      setError('Vui lòng nhập nội dung bài viết.');
      return;
    }

    setSubmitting(true);
    setError(null);

    const attachmentType: PostAttachmentType = attachedResult ? 'test_result' : 'none';
    const attachmentData: Record<string, unknown> = attachedResult
      ? ({ ...attachedResult } as Record<string, unknown>)
      : {};

    const { post, error: apiErr } = await createCommunityPost({
      authorId: user.id,
      category,
      title: cleanTitle,
      content: cleanContent,
      attachmentType,
      attachmentData,
    });

    setSubmitting(false);

    if (apiErr || !post) {
      setError(apiErr || 'Không thể đăng bài lúc này. Vui lòng thử lại.');
      return;
    }

    onCreated?.(post);
    onClose();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[75] flex items-end sm:items-center justify-center bg-zinc-950/60 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Tạo bài viết mới"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-2xl max-h-[92dvh] flex flex-col rounded-t-2xl sm:rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111318] shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-3 border-b border-zinc-200 dark:border-zinc-800 px-5 py-4">
          <div>
            <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
              Tạo bài viết mới
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Đặt câu hỏi, chia sẻ kinh nghiệm hoặc khoe kết quả luyện đề cùng cộng đồng
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp tạo bài viết"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 space-y-4">
            {!user && (
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 px-4 py-3 flex items-center justify-between gap-3">
                <p className="text-xs text-zinc-600 dark:text-zinc-300">
                  Bạn cần đăng nhập tài khoản để đăng bài và tương tác trong cộng đồng.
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

            {/* Category Selector */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Chuyên mục
              </label>
              <div className="flex flex-wrap gap-1.5">
                {COMMUNITY_CATEGORIES.map((cat) => {
                  const active = category === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategory(cat.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium border transition ${
                        active
                          ? 'border-blue-600 bg-blue-600 text-white'
                          : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Title */}
            <div className="space-y-1.5">
              <label
                htmlFor="community-post-title"
                className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
              >
                Tiêu đề
              </label>
              <input
                id="community-post-title"
                type="text"
                maxLength={200}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ví dụ: Mẹo xử lý nhanh câu hỏi suy luận ở Part 7 ETS 2024..."
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0D1016] px-3.5 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:border-blue-500 focus:outline-none transition"
              />
            </div>

            {/* Content with Write/Preview Tabs */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="community-post-content"
                  className="text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                >
                  Nội dung
                </label>
                <div className="inline-flex items-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setPreviewMode(false)}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium transition ${
                      !previewMode
                        ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-sm'
                        : 'text-zinc-500 dark:text-zinc-400'
                    }`}
                  >
                    <PenLine className="h-3 w-3" />
                    Soạn thảo
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode(true)}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium transition ${
                      previewMode
                        ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-sm'
                        : 'text-zinc-500 dark:text-zinc-400'
                    }`}
                  >
                    <Eye className="h-3 w-3" />
                    Xem trước
                  </button>
                </div>
              </div>

              {previewMode ? (
                <div className="min-h-[140px] rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#0D1016] p-3.5">
                  {content.trim() ? (
                    <MarkdownContent content={content} />
                  ) : (
                    <p className="text-xs text-zinc-400">Chưa có nội dung để xem trước.</p>
                  )}
                </div>
              ) : (
                <textarea
                  id="community-post-content"
                  rows={5}
                  maxLength={10000}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Hỗ trợ Markdown cơ bản: **in đậm**, *in nghiêng*, `từ khóa`, gạch đầu dòng (- )..."
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0D1016] px-3.5 py-2.5 text-sm leading-relaxed text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:border-blue-500 focus:outline-none transition resize-y"
                />
              )}
            </div>

            {/* Attach Exam Result */}
            <div className="space-y-2 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setShowExamPicker((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 hover:border-blue-500/60 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 transition"
                >
                  <Award className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                  Đính kèm kết quả đề vừa làm
                </button>
                {attachedResult && (
                  <button
                    type="button"
                    onClick={() => setAttachedResult(null)}
                    className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-rose-600 dark:hover:text-rose-400 transition"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Gỡ đính kèm
                  </button>
                )}
              </div>

              {showExamPicker && (
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0D1016] p-2.5 space-y-1.5">
                  {recentExams.length === 0 ? (
                    <p className="px-2 py-2 text-xs text-zinc-500 dark:text-zinc-400">
                      Bạn chưa có lịch sử làm đề TOEIC trên máy này. Hãy hoàn thành 1 bài thi ở mục
                      Luyện đề để đính kèm kết quả.
                    </p>
                  ) : (
                    recentExams.map((item) => {
                      const totalCorrect = item.listeningCorrect + item.readingCorrect;
                      const totalQ = item.listeningTotal + item.readingTotal;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setAttachedResult({
                              testId: item.testId,
                              testTitle: item.testTitle,
                              mode: item.mode,
                              totalScore: item.totalScore,
                              listeningScore: item.listeningScore,
                              readingScore: item.readingScore,
                              listeningCorrect: item.listeningCorrect,
                              listeningTotal: item.listeningTotal,
                              readingCorrect: item.readingCorrect,
                              readingTotal: item.readingTotal,
                              elapsedSeconds: item.elapsedSeconds,
                            });
                            setShowExamPicker(false);
                          }}
                          className="w-full flex items-center justify-between gap-2 rounded-lg border border-transparent hover:border-zinc-200 dark:hover:border-zinc-700 hover:bg-white dark:hover:bg-zinc-900 px-3 py-2 text-left transition"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                              {item.testTitle}
                            </p>
                            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
                              Đúng {totalCorrect}/{totalQ} câu
                            </p>
                          </div>
                          <span className="shrink-0 rounded-md bg-blue-50 dark:bg-blue-500/15 px-2 py-0.5 text-xs font-bold tabular-nums text-blue-700 dark:text-blue-300">
                            {item.totalScore !== null ? `${item.totalScore} điểm` : `${totalCorrect}/${totalQ}`}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              )}

              {attachedResult && (
                <PostAttachmentCard
                  type="test_result"
                  data={attachedResult as unknown as Record<string, unknown>}
                />
              )}
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300">
                {error}
              </div>
            )}
          </div>

          {/* Sticky Footer */}
          <div className="shrink-0 flex items-center justify-end gap-2.5 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-[#0D1016] px-5 py-3.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 px-4 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-200 transition"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-4 py-2 text-xs font-semibold text-white transition"
            >
              {submitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              Đăng bài
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};
