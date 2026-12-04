import React, { useCallback, useEffect, useRef, useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Highlight from '@tiptap/extension-highlight';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import Placeholder from '@tiptap/extension-placeholder';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table';
import TextAlign from '@tiptap/extension-text-align';
import {
  AlignCenter,
  AlignLeft,
  Bold,
  Check,
  Code,
  Heading2,
  Heading3,
  Highlighter,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListChecks,
  ListOrdered,
  Loader2,
  Maximize2,
  Minimize2,
  Minus,
  Pilcrow,
  Plus,
  Quote,
  Redo2,
  Strikethrough,
  Table2,
  Trash2,
  Underline as UnderlineIcon,
  Undo2,
  Unlink,
  X,
} from 'lucide-react';
import { uploadCommunityImage } from '../../services/communityMedia';

interface CommunityRichEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  userId?: string | null;
  draftSavedLabel?: string | null;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  minHeightClass?: string;
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

export const CommunityRichEditor: React.FC<CommunityRichEditorProps> = ({
  value,
  onChange,
  placeholder = 'Viết nội dung bài chia sẻ, đặt câu hỏi, chèn bảng từ vựng hoặc dán ảnh chụp màn hình...',
  userId,
  draftSavedLabel,
  isFullscreen = false,
  onToggleFullscreen,
  minHeightClass = 'min-h-[190px]',
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const lastEmittedHtmlRef = useRef<string>(value || '');
  const [linkPopoverOpen, setLinkPopoverOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [imageUrlPopoverOpen, setImageUrlPopoverOpen] = useState(false);
  const [imageUrlDraft, setImageUrlDraft] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [wordCount, setWordCount] = useState(0);

  const handleImageFile = useCallback(
    async (file: File, insertFn: (url: string) => void) => {
      setMediaError(null);
      setUploadingImage(true);
      const res = await uploadCommunityImage(file, userId);
      setUploadingImage(false);
      if (res.error || !res.url) {
        setMediaError(res.error || 'Không thể tải ảnh lên.');
        return;
      }
      insertFn(res.url);
    },
    [userId]
  );

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: false,
        underline: false,
      }),
      Underline,
      Highlight.configure({ multicolor: false }),
      Link.configure({
        openOnClick: false,
        autolink: true,
        HTMLAttributes: {
          rel: 'noopener noreferrer nofollow',
          target: '_blank',
        },
      }),
      Image.configure({
        inline: false,
        allowBase64: false,
      }),
      Placeholder.configure({
        placeholder,
      }),
      TaskList,
      TaskItem.configure({
        nested: false,
      }),
      Table.configure({
        resizable: false,
      }),
      TableRow,
      TableHeader,
      TableCell,
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
    ],
    content: value || '',
    onUpdate: ({ editor: ed }) => {
      const html = ed.getHTML();
      lastEmittedHtmlRef.current = html;
      setWordCount(countWords(ed.getText()));
      onChange(html);
    },
    editorProps: {
      attributes: {
        class: `community-prose ${minHeightClass} px-3.5 py-3 focus:outline-none`,
      },
      handlePaste: (_view, event) => {
        const items = event.clipboardData?.items;
        if (!items) return false;
        for (const item of Array.from(items)) {
          if (item.type.startsWith('image/')) {
            const file = item.getAsFile();
            if (file) {
              event.preventDefault();
              void handleImageFile(file, (url) => {
                editor?.chain().focus().setImage({ src: url }).run();
              });
              return true;
            }
          }
        }
        return false;
      },
    },
  });

  // Sync ONLY genuine external resets (e.g. modal reopen, edit mode, or clear draft)
  useEffect(() => {
    if (!editor) return;
    const normalized = value || '';
    if (normalized === lastEmittedHtmlRef.current) return;
    if (!normalized && editor.isEmpty) {
      lastEmittedHtmlRef.current = normalized;
      setWordCount(0);
      return;
    }
    lastEmittedHtmlRef.current = normalized;
    queueMicrotask(() => {
      if (editor.isDestroyed) return;
      editor.commands.setContent(normalized, { emitUpdate: false });
      setWordCount(countWords(editor.getText()));
    });
  }, [value, editor]);

  if (!editor) return null;

  const isInTable = editor.isActive('table');

  const btnClass = (active: boolean) =>
    `inline-flex h-7 w-7 items-center justify-center rounded-md text-xs transition ${
      active
        ? 'bg-blue-600 text-white'
        : 'text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100'
    }`;

  const divider = <span className="mx-0.5 h-4 w-px bg-zinc-200 dark:bg-zinc-800 shrink-0" />;

  const applyLink = () => {
    const clean = linkUrl.trim();
    if (!clean) {
      editor.chain().focus().unsetLink().run();
      setLinkPopoverOpen(false);
      return;
    }
    const normalized = /^https?:\/\//i.test(clean) ? clean : `https://${clean}`;
    editor.chain().focus().extendMarkRange('link').setLink({ href: normalized }).run();
    setLinkUrl('');
    setLinkPopoverOpen(false);
  };

  const applyImageUrl = () => {
    const clean = imageUrlDraft.trim();
    if (!clean) return;
    if (!/^https?:\/\//i.test(clean)) {
      setMediaError('Đường dẫn ảnh cần bắt đầu bằng http:// hoặc https://');
      return;
    }
    editor.chain().focus().setImage({ src: clean }).run();
    setImageUrlDraft('');
    setImageUrlPopoverOpen(false);
    setMediaError(null);
  };

  const keepEditorFocus = (e: React.MouseEvent) => {
    e.preventDefault();
  };

  return (
    <div
      data-rich-editor="true"
      className={`rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0D1016] overflow-hidden flex flex-col ${
        isFullscreen ? 'flex-1 min-h-0' : ''
      }`}
    >
      {/* Toolbar */}
      <div
        onMouseDown={keepEditorFocus}
        className="shrink-0 flex flex-wrap items-center gap-0.5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/90 dark:bg-[#111318] px-2 py-1.5"
      >
        {/* Text styles */}
        <button
          type="button"
          title="Đoạn văn bản thường"
          aria-label="Đoạn thường"
          onClick={() => editor.chain().focus().setParagraph().run()}
          className={btnClass(editor.isActive('paragraph'))}
        >
          <Pilcrow className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Tiêu đề lớn (H2)"
          aria-label="Tiêu đề H2"
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          className={btnClass(editor.isActive('heading', { level: 2 }))}
        >
          <Heading2 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Tiêu đề phụ (H3)"
          aria-label="Tiêu đề H3"
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          className={btnClass(editor.isActive('heading', { level: 3 }))}
        >
          <Heading3 className="h-3.5 w-3.5" />
        </button>

        {divider}

        {/* Inline formatting */}
        <button
          type="button"
          title="In đậm (Ctrl+B)"
          aria-label="In đậm"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={btnClass(editor.isActive('bold'))}
        >
          <Bold className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="In nghiêng (Ctrl+I)"
          aria-label="In nghiêng"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={btnClass(editor.isActive('italic'))}
        >
          <Italic className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Gạch chân (Ctrl+U)"
          aria-label="Gạch chân"
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          className={btnClass(editor.isActive('underline'))}
        >
          <UnderlineIcon className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Gạch ngang"
          aria-label="Gạch ngang"
          onClick={() => editor.chain().focus().toggleStrike().run()}
          className={btnClass(editor.isActive('strike'))}
        >
          <Strikethrough className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Đánh dấu từ khóa (Highlight)"
          aria-label="Highlight"
          onClick={() => editor.chain().focus().toggleHighlight().run()}
          className={btnClass(editor.isActive('highlight'))}
        >
          <Highlighter className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Mã / Cụm từ khóa (Inline code)"
          aria-label="Inline code"
          onClick={() => editor.chain().focus().toggleCode().run()}
          className={btnClass(editor.isActive('code'))}
        >
          <Code className="h-3.5 w-3.5" />
        </button>

        {divider}

        {/* Alignment */}
        <button
          type="button"
          title="Căn trái"
          aria-label="Căn trái"
          onClick={() => editor.chain().focus().setTextAlign('left').run()}
          className={btnClass(editor.isActive({ textAlign: 'left' }))}
        >
          <AlignLeft className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Căn giữa"
          aria-label="Căn giữa"
          onClick={() => editor.chain().focus().setTextAlign('center').run()}
          className={btnClass(editor.isActive({ textAlign: 'center' }))}
        >
          <AlignCenter className="h-3.5 w-3.5" />
        </button>

        {divider}

        {/* Structure */}
        <button
          type="button"
          title="Danh sách dấu chấm"
          aria-label="Danh sách chấm"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={btnClass(editor.isActive('bulletList'))}
        >
          <List className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Danh sách đánh số"
          aria-label="Danh sách số"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={btnClass(editor.isActive('orderedList'))}
        >
          <ListOrdered className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Checklist kế hoạch học tập"
          aria-label="Checklist"
          onClick={() => editor.chain().focus().toggleTaskList().run()}
          className={btnClass(editor.isActive('taskList'))}
        >
          <ListChecks className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Trích dẫn (Blockquote)"
          aria-label="Trích dẫn"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={btnClass(editor.isActive('blockquote'))}
        >
          <Quote className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Đường kẻ phân cách"
          aria-label="Đường kẻ ngang"
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
          className={btnClass(false)}
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Chèn bảng từ vựng / so sánh (3×3)"
          aria-label="Chèn bảng"
          onClick={() =>
            editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
          }
          className={btnClass(isInTable)}
        >
          <Table2 className="h-3.5 w-3.5" />
        </button>

        {divider}

        {/* Link & Image */}
        <button
          type="button"
          title="Chèn hoặc sửa liên kết"
          aria-label="Chèn liên kết"
          onClick={() => {
            setImageUrlPopoverOpen(false);
            setLinkUrl(String(editor.getAttributes('link').href || ''));
            setLinkPopoverOpen((v) => !v);
          }}
          className={btnClass(editor.isActive('link') || linkPopoverOpen)}
        >
          <Link2 className="h-3.5 w-3.5" />
        </button>
        {editor.isActive('link') && (
          <button
            type="button"
            title="Gỡ liên kết"
            aria-label="Gỡ liên kết"
            onClick={() => editor.chain().focus().unsetLink().run()}
            className={btnClass(false)}
          >
            <Unlink className="h-3.5 w-3.5" />
          </button>
        )}

        <button
          type="button"
          title="Tải ảnh lên từ máy (tự nén WebP) hoặc dán từ clipboard"
          aria-label="Tải ảnh lên"
          disabled={uploadingImage}
          onClick={() => fileInputRef.current?.click()}
          className={btnClass(false)}
        >
          {uploadingImage ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />
          ) : (
            <ImagePlus className="h-3.5 w-3.5" />
          )}
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) {
              void handleImageFile(file, (url) => {
                editor.chain().focus().setImage({ src: url }).run();
              });
            }
          }}
        />

        {divider}

        {/* Undo / Redo */}
        <button
          type="button"
          title="Hoàn tác (Ctrl+Z)"
          aria-label="Hoàn tác"
          disabled={!editor.can().undo()}
          onClick={() => editor.chain().focus().undo().run()}
          className={`${btnClass(false)} disabled:opacity-35`}
        >
          <Undo2 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Làm lại (Ctrl+Y)"
          aria-label="Làm lại"
          disabled={!editor.can().redo()}
          onClick={() => editor.chain().focus().redo().run()}
          className={`${btnClass(false)} disabled:opacity-35`}
        >
          <Redo2 className="h-3.5 w-3.5" />
        </button>

        {onToggleFullscreen && (
          <button
            type="button"
            title={isFullscreen ? 'Thu gọn trình soạn thảo' : 'Mở rộng toàn màn hình (Focus Writer)'}
            aria-label={isFullscreen ? 'Thu gọn' : 'Mở rộng toàn màn hình'}
            onClick={onToggleFullscreen}
            className={`${btnClass(isFullscreen)} ml-auto`}
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>
        )}
      </div>

      {/* Contextual Table Actions */}
      {isInTable && (
        <div className="shrink-0 flex flex-wrap items-center gap-1.5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70 px-3 py-1 text-[11px]">
          <span className="font-medium text-zinc-500 dark:text-zinc-400">Bảng:</span>
          <button
            type="button"
            onClick={() => editor.chain().focus().addRowAfter().run()}
            className="inline-flex items-center gap-0.5 rounded px-2 py-0.5 border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:border-blue-500"
          >
            <Plus className="h-3 w-3" /> Hàng
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().addColumnAfter().run()}
            className="inline-flex items-center gap-0.5 rounded px-2 py-0.5 border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:border-blue-500"
          >
            <Plus className="h-3 w-3" /> Cột
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().deleteTable().run()}
            className="inline-flex items-center gap-0.5 rounded px-2 py-0.5 border border-zinc-200 dark:border-zinc-700 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
          >
            <Trash2 className="h-3 w-3" /> Xóa bảng
          </button>
        </div>
      )}

      {/* Inline Link Input Strip */}
      {linkPopoverOpen && (
        <div className="shrink-0 flex items-center gap-2 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/80 px-3 py-2">
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                applyLink();
              }
            }}
            placeholder="https://example.com"
            className="flex-1 min-w-0 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0D1016] px-2.5 py-1 text-xs text-zinc-900 dark:text-zinc-100 focus:border-blue-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={applyLink}
            className="inline-flex items-center gap-1 rounded-lg bg-blue-600 hover:bg-blue-700 px-2.5 py-1 text-xs font-semibold text-white"
          >
            <Check className="h-3 w-3" /> Áp dụng
          </button>
          <button
            type="button"
            onClick={() => setLinkPopoverOpen(false)}
            className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Inline Image URL Fallback Strip */}
      {imageUrlPopoverOpen && (
        <div className="shrink-0 flex items-center gap-2 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/80 px-3 py-2">
          <input
            type="url"
            value={imageUrlDraft}
            onChange={(e) => setImageUrlDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                applyImageUrl();
              }
            }}
            placeholder="Dán đường dẫn ảnh (https://...)"
            className="flex-1 min-w-0 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0D1016] px-2.5 py-1 text-xs text-zinc-900 dark:text-zinc-100 focus:border-blue-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={applyImageUrl}
            className="inline-flex items-center gap-1 rounded-lg bg-blue-600 hover:bg-blue-700 px-2.5 py-1 text-xs font-semibold text-white"
          >
            Chèn ảnh
          </button>
          <button
            type="button"
            onClick={() => setImageUrlPopoverOpen(false)}
            className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Editor Surface */}
      <div className={`flex-1 min-h-0 overflow-y-auto ${isFullscreen ? '' : 'max-h-[360px]'}`}>
        <EditorContent editor={editor} />
      </div>

      {/* Media Error + Quick URL Fallback */}
      {mediaError && (
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-t border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/25 px-3 py-1.5 text-[11px] text-rose-700 dark:text-rose-300">
          <span>{mediaError}</span>
          <button
            type="button"
            onClick={() => {
              setMediaError(null);
              setImageUrlPopoverOpen(true);
            }}
            className="font-semibold underline hover:no-underline"
          >
            Chèn bằng URL ảnh
          </button>
        </div>
      )}

      {/* Footer Status Strip */}
      <div className="shrink-0 flex items-center justify-between gap-2 border-t border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#111318] px-3 py-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
        <div className="flex items-center gap-2">
          <span className="tabular-nums font-medium">{wordCount} từ</span>
          {draftSavedLabel && (
            <>
              <span>·</span>
              <span>{draftSavedLabel}</span>
            </>
          )}
        </div>
        <button
          type="button"
          onClick={() => {
            setLinkPopoverOpen(false);
            setImageUrlPopoverOpen((v) => !v);
          }}
          className="hover:text-zinc-800 dark:hover:text-zinc-200 transition"
        >
          Chèn URL ảnh
        </button>
      </div>
    </div>
  );
};
