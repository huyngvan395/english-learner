import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Award, HelpCircle, Loader2, RotateCcw, Send, Trash2, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import {
  COMMUNITY_CATEGORIES,
  CommunityCategory,
  CommunityPost,
  PostAttachmentType,
  QuestionRefAttachment,
  TestResultAttachment,
} from '../../types/community';
import { createCommunityPost, updateCommunityPost } from '../../services/communityService';
import { CommunityRichEditor } from './CommunityRichEditor';
import { PostAttachmentCard } from './PostAttachmentCard';
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock';

const DRAFT_STORAGE_KEY = 'tmh_community_rich_draft_v1';

interface SavedDraft {
  category: CommunityCategory;
  title: string;
  contentHtml: string;
  updatedAt: number;
}

interface PostComposerModalProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (post: CommunityPost) => void;
  onUpdated?: (post: CommunityPost) => void;
  editingPost?: CommunityPost | null;
  groupId?: string | null;
  groupName?: string | null;
  defaultCategory?: CommunityCategory;
  initialTitle?: string;
  initialContent?: string;
  initialTestResult?: TestResultAttachment | null;
  initialQuestionRef?: QuestionRefAttachment | null;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function markdownToSimpleHtml(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return '';
  if (/<\/?(p|h[1-6]|ul|ol|li|table|blockquote|strong|em|div|br)\b/i.test(trimmed)) {
    return trimmed;
  }
  const blocks = trimmed.replace(/\r\n/g, '\n').split(/\n{2,}/);
  return blocks
    .map((block) => {
      const lines = block.split('\n').filter((l) => l.trim().length > 0);
      if (lines.every((l) => /^[-*•]\s+/.test(l.trim()))) {
        const items = lines
          .map((l) => {
            const inner = escapeHtml(l.trim().replace(/^[-*•]\s+/, ''))
              .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
              .replace(/`([^`]+)`/g, '<code>$1</code>');
            return `<li><p>${inner}</p></li>`;
          })
          .join('');
        return `<ul>${items}</ul>`;
      }
      const joined = lines
        .map((l) =>
          escapeHtml(l)
            .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
            .replace(/`([^`]+)`/g, '<code>$1</code>')
        )
        .join('<br>');
      return `<p>${joined}</p>`;
    })
    .join('');
}

function stripHtmlText(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export const PostComposerModal: React.FC<PostComposerModalProps> = ({
  open,
  onClose,
  onCreated,
  onUpdated,
  editingPost = null,
  groupId = null,
  groupName = null,
  defaultCategory = 'qa',
  initialTitle = '',
  initialContent = '',
  initialTestResult = null,
  initialQuestionRef = null,
}) => {
  const { user, openAuthModal } = useAuth();
  const { examHistory } = useApp();
  useBodyScrollLock(open);

  const isEditMode = Boolean(editingPost);

  const [category, setCategory] = useState<CommunityCategory>(defaultCategory);
  const [title, setTitle] = useState(initialTitle);
  const [contentHtml, setContentHtml] = useState('');
  const [attachedResult, setAttachedResult] = useState<TestResultAttachment | null>(
    initialTestResult
  );
  const [attachedQuestion, setAttachedQuestion] = useState<QuestionRefAttachment | null>(
    initialQuestionRef
  );

  const [showExamPicker, setShowExamPicker] = useState(false);
  const [showQuestionPicker, setShowQuestionPicker] = useState(false);
  const [qRefTestTitle, setQRefTestTitle] = useState('ETS 2024 — Test 1');
  const [qRefNumber, setQRefNumber] = useState('101');
  const [qRefPart, setQRefPart] = useState('5');
  const [qRefExcerpt, setQRefExcerpt] = useState('');

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [draftLabel, setDraftLabel] = useState<string | null>(null);
  const [hasRestoredDraft, setHasRestoredDraft] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initialize modal state on open
  useEffect(() => {
    if (!open) return;
    setIsFullscreen(false);
    setShowExamPicker(false);
    setShowQuestionPicker(false);
    setError(null);
    setHasRestoredDraft(false);
    setDraftLabel(null);

    if (editingPost) {
      setCategory(editingPost.category);
      setTitle(editingPost.title);
      setContentHtml(markdownToSimpleHtml(editingPost.content));
      if (editingPost.attachment_type === 'test_result') {
        setAttachedResult(editingPost.attachment_data as unknown as TestResultAttachment);
        setAttachedQuestion(null);
      } else if (editingPost.attachment_type === 'question_ref') {
        setAttachedQuestion(editingPost.attachment_data as unknown as QuestionRefAttachment);
        setAttachedResult(null);
      } else {
        setAttachedResult(null);
        setAttachedQuestion(null);
      }
      return;
    }

    const hasPrefill = Boolean(
      initialTitle || initialContent || initialTestResult || initialQuestionRef
    );
    if (hasPrefill) {
      setCategory(initialTestResult ? 'score' : defaultCategory);
      setTitle(initialTitle);
      setContentHtml(markdownToSimpleHtml(initialContent));
      setAttachedResult(initialTestResult);
      setAttachedQuestion(initialQuestionRef);
      return;
    }

    // Try restoring saved localStorage draft
    try {
      const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SavedDraft;
        if (parsed && (parsed.title?.trim() || stripHtmlText(parsed.contentHtml || ''))) {
          setCategory(parsed.category || defaultCategory);
          setTitle(parsed.title || '');
          setContentHtml(parsed.contentHtml || '');
          setAttachedResult(null);
          setAttachedQuestion(null);
          setHasRestoredDraft(true);
          setDraftLabel('Đã khôi phục bản nháp');
          return;
        }
      }
    } catch {
      // ignore storage errors
    }

    setCategory(defaultCategory);
    setTitle('');
    setContentHtml('');
    setAttachedResult(null);
    setAttachedQuestion(null);
  }, [
    open,
    editingPost,
    defaultCategory,
    initialTitle,
    initialContent,
    initialTestResult,
    initialQuestionRef,
  ]);

  // Auto-save draft to localStorage when creating a fresh post
  useEffect(() => {
    if (!open || isEditMode || initialTestResult || initialQuestionRef) return;
    const hasContent = Boolean(title.trim() || stripHtmlText(contentHtml));
    const timer = window.setTimeout(() => {
      try {
        if (hasContent) {
          const payload: SavedDraft = {
            category,
            title,
            contentHtml,
            updatedAt: Date.now(),
          };
          localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(payload));
          setDraftLabel('Đã lưu bản nháp tự động');
        }
      } catch {
        // ignore quota errors
      }
    }, 500);
    return () => window.clearTimeout(timer);
  }, [open, isEditMode, initialTestResult, initialQuestionRef, category, title, contentHtml]);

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

  const handleClearDraft = () => {
    try {
      localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // ignore
    }
    setTitle('');
    setContentHtml('');
    setHasRestoredDraft(false);
    setDraftLabel(null);
  };

  const handleAttachQuestionRef = () => {
    const qNum = Math.max(1, Math.min(200, Number(qRefNumber) || 1));
    const part = Math.max(1, Math.min(7, Number(qRefPart) || 5));
    setAttachedQuestion({
      testId: qRefTestTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      testTitle: qRefTestTitle.trim() || 'Đề luyện TOEIC',
      questionNumber: qNum,
      part,
      excerpt: qRefExcerpt.trim() || undefined,
    });
    setAttachedResult(null);
    setShowQuestionPicker(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('signin');
      return;
    }

    const cleanTitle = title.trim();
    const plainText = stripHtmlText(contentHtml);
    const hasImage = /<img\b/i.test(contentHtml);

    if (cleanTitle.length < 3) {
      setError('Tiêu đề cần ít nhất 3 ký tự.');
      return;
    }
    if (!plainText && !hasImage) {
      setError('Vui lòng nhập nội dung bài viết.');
      return;
    }

    setSubmitting(true);
    setError(null);

    let attachmentType: PostAttachmentType = 'none';
    let attachmentData: Record<string, unknown> = {};
    if (attachedResult) {
      attachmentType = 'test_result';
      attachmentData = { ...attachedResult } as Record<string, unknown>;
    } else if (attachedQuestion) {
      attachmentType = 'question_ref';
      attachmentData = { ...attachedQuestion } as Record<string, unknown>;
    }

    if (isEditMode && editingPost) {
      const { post, error: apiErr } = await updateCommunityPost({
        postId: editingPost.id,
        authorId: user.id,
        category,
        title: cleanTitle,
        content: contentHtml,
        contentFormat: 'html',
        attachmentType,
        attachmentData,
      });
      setSubmitting(false);
      if (apiErr || !post) {
        setError(apiErr || 'Không thể cập nhật bài viết.');
        return;
      }
      onUpdated?.(post);
      onClose();
      return;
    }

    const { post, error: apiErr } = await createCommunityPost({
      authorId: user.id,
      category,
      title: cleanTitle,
      content: contentHtml,
      contentFormat: 'html',
      groupId: groupId || null,
      attachmentType,
      attachmentData,
    });

    setSubmitting(false);

    if (apiErr || !post) {
      setError(apiErr || 'Không thể đăng bài lúc này. Vui lòng thử lại.');
      return;
    }

    try {
      localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // ignore
    }

    onCreated?.(post);
    onClose();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[75] flex items-end sm:items-center justify-center bg-zinc-950/60 backdrop-blur-[2px] p-0 sm:p-4 overscroll-none"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isEditMode ? 'Chỉnh sửa bài viết' : 'Tạo bài viết mới'}
        onClick={(e) => e.stopPropagation()}
        className={`w-full flex flex-col rounded-t-2xl sm:rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111318] shadow-2xl overflow-hidden transition-all ${
          isFullscreen
            ? 'sm:max-w-5xl h-[94dvh]'
            : 'sm:max-w-3xl max-h-[92dvh]'
        }`}
      >
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-3 border-b border-zinc-200 dark:border-zinc-800 px-5 py-3.5">
          <div className="min-w-0">
            <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100 truncate">
              {isEditMode
                ? 'Chỉnh sửa bài viết'
                : groupName
                ? `Viết bài trong nhóm · ${groupName}`
                : 'Tạo bài viết mới'}
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Trình soạn thảo đầy đủ hỗ trợ tiêu đề, bảng từ vựng, checklist và ảnh chụp màn hình
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {hasRestoredDraft && !isEditMode && (
              <button
                type="button"
                onClick={handleClearDraft}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-700 px-2.5 py-1.5 text-[11px] font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
              >
                <RotateCcw className="h-3 w-3" />
                Xóa nháp
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng hộp tạo bài viết"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <div
            className={`flex-1 min-h-0 overflow-y-auto px-5 py-4 space-y-4 ${
              isFullscreen ? 'flex flex-col' : ''
            }`}
          >
            {!user && (
              <div className="shrink-0 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 px-4 py-3 flex items-center justify-between gap-3">
                <p className="text-xs text-zinc-600 dark:text-zinc-300">
                  Bạn cần đăng nhập tài khoản để đăng bài và lưu ảnh lên cộng đồng.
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
            <div className="shrink-0 flex flex-wrap items-center gap-1.5">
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

            {/* Title */}
            <div className="shrink-0">
              <input
                id="community-post-title"
                type="text"
                maxLength={200}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Nhập tiêu đề bài viết rõ ràng, súc tích..."
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0D1016] px-3.5 py-2.5 text-sm sm:text-base font-semibold text-zinc-900 dark:text-zinc-100 placeholder:font-normal placeholder:text-zinc-400 focus:border-blue-500 focus:outline-none transition"
              />
            </div>

            {/* Rich Text Editor (Tiptap) */}
            <CommunityRichEditor
              value={contentHtml}
              onChange={setContentHtml}
              userId={user?.id}
              draftSavedLabel={draftLabel}
              isFullscreen={isFullscreen}
              onToggleFullscreen={() => setIsFullscreen((v) => !v)}
              minHeightClass={isFullscreen ? 'min-h-[340px]' : 'min-h-[180px]'}
            />

            {/* Contextual Learning Attachments: Test Result OR Question Ref */}
            <div className="shrink-0 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowQuestionPicker(false);
                      setShowExamPicker((v) => !v);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 hover:border-blue-500/60 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 transition"
                  >
                    <Award className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                    Đính kèm kết quả đề thi
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowExamPicker(false);
                      setShowQuestionPicker((v) => !v);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 hover:border-blue-500/60 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 transition"
                  >
                    <HelpCircle className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" />
                    Trích dẫn câu hỏi
                  </button>
                </div>

                {(attachedResult || attachedQuestion) && (
                  <button
                    type="button"
                    onClick={() => {
                      setAttachedResult(null);
                      setAttachedQuestion(null);
                    }}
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
                      Kho đề TOEIC để đính kèm kết quả.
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
                            setAttachedQuestion(null);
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
                            {item.totalScore !== null
                              ? `${item.totalScore} điểm`
                              : `${totalCorrect}/${totalQ}`}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              )}

              {showQuestionPicker && (
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0D1016] p-3 space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={qRefTestTitle}
                      onChange={(e) => setQRefTestTitle(e.target.value)}
                      placeholder="Tên đề (vd: ETS 2024 Test 1)"
                      className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#111318] px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 focus:border-blue-500 focus:outline-none"
                    />
                    <input
                      type="number"
                      min={1}
                      max={200}
                      value={qRefNumber}
                      onChange={(e) => setQRefNumber(e.target.value)}
                      placeholder="Câu số (1–200)"
                      className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#111318] px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 focus:border-blue-500 focus:outline-none"
                    />
                    <select
                      value={qRefPart}
                      onChange={(e) => setQRefPart(e.target.value)}
                      className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#111318] px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 focus:border-blue-500 focus:outline-none"
                    >
                      {[1, 2, 3, 4, 5, 6, 7].map((p) => (
                        <option key={p} value={p}>
                          Part {p}
                        </option>
                      ))}
                    </select>
                  </div>
                  <input
                    type="text"
                    value={qRefExcerpt}
                    onChange={(e) => setQRefExcerpt(e.target.value)}
                    placeholder="Đoạn câu hỏi ngắn (không bắt buộc)..."
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#111318] px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 focus:border-blue-500 focus:outline-none"
                  />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleAttachQuestionRef}
                      className="rounded-lg bg-blue-600 hover:bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white transition"
                    >
                      Đính kèm câu hỏi
                    </button>
                  </div>
                </div>
              )}

              {attachedResult && (
                <PostAttachmentCard
                  type="test_result"
                  data={attachedResult as unknown as Record<string, unknown>}
                />
              )}

              {attachedQuestion && (
                <PostAttachmentCard
                  type="question_ref"
                  data={attachedQuestion as unknown as Record<string, unknown>}
                />
              )}
            </div>

            {error && (
              <div className="shrink-0 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300">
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
              {isEditMode ? 'Lưu chỉnh sửa' : 'Đăng bài'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};
