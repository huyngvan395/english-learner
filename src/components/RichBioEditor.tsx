import React, { useEffect, useRef, useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import { TextStyle } from '@tiptap/extension-text-style';
import Color from '@tiptap/extension-color';
import Highlight from '@tiptap/extension-highlight';
import LinkExt from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import DOMPurify from 'dompurify';
import {
  Bold,
  Check,
  Heading3,
  Highlighter,
  Italic,
  Link2,
  List,
  Palette,
  Quote,
  RemoveFormatting,
  Tag,
  Underline as UnderlineIcon,
  X,
} from 'lucide-react';

export const BIO_TEXT_COLORS: { name: string; value: string; swatch: string }[] = [
  { name: 'Mặc định', value: '', swatch: 'bg-zinc-900 dark:bg-zinc-100' },
  { name: 'Xanh Cobalt', value: '#2563EB', swatch: 'bg-blue-600' },
  { name: 'Xanh Ngọc', value: '#059669', swatch: 'bg-emerald-600' },
  { name: 'Hổ Phách', value: '#D97706', swatch: 'bg-amber-600' },
  { name: 'Đỏ San Hô', value: '#E11D48', swatch: 'bg-rose-600' },
  { name: 'Tím Indigo', value: '#4F46E5', swatch: 'bg-indigo-600' },
  { name: 'Xanh Thiên Thanh', value: '#0284C7', swatch: 'bg-sky-600' },
  { name: 'Xám Chì', value: '#64748B', swatch: 'bg-slate-500' },
];

export const BIO_HIGHLIGHT_COLORS: { name: string; value: string; preview: string }[] = [
  { name: 'Không nền', value: '', preview: 'transparent' },
  { name: 'Vàng dịu', value: 'rgba(250, 204, 21, 0.28)', preview: '#FDE047' },
  { name: 'Xanh dương dịu', value: 'rgba(59, 130, 246, 0.22)', preview: '#60A5FA' },
  { name: 'Xanh lá dịu', value: 'rgba(16, 185, 129, 0.22)', preview: '#34D399' },
  { name: 'Hồng san hô', value: 'rgba(244, 63, 94, 0.20)', preview: '#FB7185' },
  { name: 'Cam ấm', value: 'rgba(245, 158, 11, 0.24)', preview: '#FBBF24' },
];

export const BIO_INTEREST_TAGS = [
  'TOEIC 750+',
  'TOEIC 900+',
  'IELTS 7.0+',
  'Giao tiếp công sở',
  'Luyện nghe mỗi ngày',
  'Đấu từ vựng 1vs1',
  'Từ vựng học thuật',
  'Tự học kỷ luật',
];

export function sanitizeBioHtml(rawHtml: string): string {
  if (!rawHtml || !rawHtml.trim()) return '';
  return DOMPurify.sanitize(rawHtml, {
    ALLOWED_TAGS: [
      'p',
      'br',
      'h3',
      'strong',
      'b',
      'em',
      'i',
      'u',
      's',
      'mark',
      'span',
      'ul',
      'ol',
      'li',
      'blockquote',
      'a',
    ],
    ALLOWED_ATTR: ['href', 'target', 'rel', 'style', 'data-color'],
    ALLOW_DATA_ATTR: false,
  });
}

export function stripBioHtmlToPlain(html: string): string {
  if (!html) return '';
  const clean = html
    .replace(/<\/(p|h3|li|blockquote|div)>/gi, ' ')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
  return clean.slice(0, 320);
}

interface RichBioEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
}

export const RichBioEditor: React.FC<RichBioEditorProps> = ({
  value,
  onChange,
  placeholder = 'Giới thiệu mục tiêu học tiếng Anh, phong cách ôn luyện, hoặc liên kết GitHub / Blog của bạn...',
}) => {
  const [colorMenuOpen, setColorMenuOpen] = useState(false);
  const [highlightMenuOpen, setHighlightMenuOpen] = useState(false);
  const [linkInputOpen, setLinkInputOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const toolbarRef = useRef<HTMLDivElement | null>(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [3] },
        codeBlock: false,
      }),
      Underline,
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      LinkExt.configure({
        openOnClick: false,
        autolink: true,
        HTMLAttributes: {
          rel: 'noopener noreferrer nofollow',
          target: '_blank',
        },
      }),
      Placeholder.configure({ placeholder }),
    ],
    content: value || '',
    editorProps: {
      attributes: {
        class:
          'community-prose min-h-[120px] max-h-[260px] overflow-y-auto px-3.5 py-3 text-sm text-[var(--ink)] focus:outline-none',
        'data-bio-editor-input': 'true',
      },
    },
    onUpdate: ({ editor: ed }) => {
      onChange(ed.getHTML());
    },
  });

  // Sync external initial load into editor without clobbering active cursor
  useEffect(() => {
    if (!editor) return;
    if (value && editor.isEmpty && value.replace(/<[^>]+>/g, '').trim().length > 0) {
      editor.commands.setContent(value, { emitUpdate: false });
    }
  }, [editor, value]);

  useEffect(() => {
    if (!colorMenuOpen && !highlightMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (toolbarRef.current && toolbarRef.current.contains(e.target as Node)) return;
      setColorMenuOpen(false);
      setHighlightMenuOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [colorMenuOpen, highlightMenuOpen]);

  if (!editor) return null;

  const activeTextColor = (editor.getAttributes('textStyle').color as string | undefined) || '';
  const activeHighlight = (editor.getAttributes('highlight').color as string | undefined) || '';

  const btnCls = (active: boolean) =>
    `inline-flex h-7 w-7 items-center justify-center rounded-md text-xs transition ${
      active
        ? 'bg-blue-600 text-white dark:text-white'
        : 'text-[var(--ink-2)] hover:bg-[var(--g-hover)] hover:text-[var(--ink)]'
    }`;

  const handleApplyLink = () => {
    const raw = linkUrl.trim();
    if (!raw) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      setLinkInputOpen(false);
      return;
    }
    const href = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    if (editor.state.selection.empty) {
      editor
        .chain()
        .focus()
        .insertContent(`<a href="${href}" target="_blank" rel="noopener noreferrer">${raw}</a> `)
        .run();
    } else {
      editor.chain().focus().extendMarkRange('link').setLink({ href }).run();
    }
    setLinkUrl('');
    setLinkInputOpen(false);
  };

  const handleInsertTag = (tag: string) => {
    const currentText = editor.getText();
    if (currentText.includes(`#${tag}`)) return;
    editor
      .chain()
      .focus()
      .insertContent(
        `<span style="color: #2563EB"><strong>#${tag}</strong></span> `
      )
      .run();
  };

  return (
    <div
      data-rich-bio-editor="true"
      className="rounded-xl border border-[var(--border)] bg-[var(--g-main)] overflow-visible focus-within:border-blue-600 transition-colors"
    >
      {/* Formatting Toolbar */}
      <div
        ref={toolbarRef}
        className="relative flex flex-wrap items-center gap-1 border-b border-[var(--border)] bg-[var(--g-surface)] px-2 py-1.5 rounded-t-xl"
      >
        <button
          type="button"
          title="Chữ đậm (Ctrl+B)"
          aria-label="Chữ đậm"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={btnCls(editor.isActive('bold'))}
        >
          <Bold className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Chữ nghiêng (Ctrl+I)"
          aria-label="Chữ nghiêng"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={btnCls(editor.isActive('italic'))}
        >
          <Italic className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Gạch chân (Ctrl+U)"
          aria-label="Gạch chân"
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          className={btnCls(editor.isActive('underline'))}
        >
          <UnderlineIcon className="h-3.5 w-3.5" />
        </button>

        <span className="mx-0.5 h-4 w-px bg-[var(--border)]" />

        {/* Text Color Picker */}
        <div className="relative">
          <button
            type="button"
            data-bio-color-trigger="true"
            title="Màu chữ"
            aria-label="Chọn màu chữ"
            onClick={() => {
              setHighlightMenuOpen(false);
              setColorMenuOpen((v) => !v);
            }}
            className={`inline-flex h-7 items-center gap-1 rounded-md px-1.5 text-xs transition ${
              colorMenuOpen || activeTextColor
                ? 'bg-[var(--g-hover)] text-[var(--ink)]'
                : 'text-[var(--ink-2)] hover:bg-[var(--g-hover)]'
            }`}
          >
            <Palette className="h-3.5 w-3.5" />
            <span
              className="h-2.5 w-2.5 rounded-full border border-zinc-400/50"
              style={{ backgroundColor: activeTextColor || 'currentColor' }}
            />
          </button>

          {colorMenuOpen && (
            <div className="absolute left-0 top-8 z-30 w-48 rounded-xl border border-[var(--border)] bg-[var(--g-surface)] p-2.5 shadow-lg space-y-2">
              <p className="text-[11px] font-semibold text-[var(--ink-muted)]">Màu chữ</p>
              <div className="grid grid-cols-4 gap-1.5">
                {BIO_TEXT_COLORS.map((c) => {
                  const isSel = activeTextColor.toLowerCase() === c.value.toLowerCase();
                  return (
                    <button
                      key={c.name}
                      type="button"
                      data-bio-color={c.value || 'default'}
                      title={c.name}
                      onClick={() => {
                        if (!c.value) {
                          editor.chain().focus().unsetColor().run();
                        } else {
                          editor.chain().focus().setColor(c.value).run();
                        }
                        setColorMenuOpen(false);
                      }}
                      className={`flex h-7 w-full items-center justify-center rounded-lg border transition ${
                        isSel
                          ? 'border-blue-600 ring-1 ring-blue-600'
                          : 'border-[var(--border)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <span className={`h-4 w-4 rounded-full ${c.swatch}`} />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Highlight Color Picker */}
        <div className="relative">
          <button
            type="button"
            data-bio-highlight-trigger="true"
            title="Highlight nền"
            aria-label="Chọn màu highlight"
            onClick={() => {
              setColorMenuOpen(false);
              setHighlightMenuOpen((v) => !v);
            }}
            className={`inline-flex h-7 items-center gap-1 rounded-md px-1.5 text-xs transition ${
              highlightMenuOpen || activeHighlight
                ? 'bg-[var(--g-hover)] text-[var(--ink)]'
                : 'text-[var(--ink-2)] hover:bg-[var(--g-hover)]'
            }`}
          >
            <Highlighter className="h-3.5 w-3.5" />
            <span
              className="h-2.5 w-2.5 rounded-sm border border-zinc-400/50"
              style={{ backgroundColor: activeHighlight || 'transparent' }}
            />
          </button>

          {highlightMenuOpen && (
            <div className="absolute left-0 top-8 z-30 w-44 rounded-xl border border-[var(--border)] bg-[var(--g-surface)] p-2.5 shadow-lg space-y-2">
              <p className="text-[11px] font-semibold text-[var(--ink-muted)]">Highlight nền</p>
              <div className="grid grid-cols-3 gap-1.5">
                {BIO_HIGHLIGHT_COLORS.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    data-bio-highlight={c.value || 'none'}
                    title={c.name}
                    onClick={() => {
                      if (!c.value) {
                        editor.chain().focus().unsetHighlight().run();
                      } else {
                        editor.chain().focus().setHighlight({ color: c.value }).run();
                      }
                      setHighlightMenuOpen(false);
                    }}
                    className="flex h-7 w-full items-center justify-center rounded-lg border border-[var(--border)] hover:border-blue-500 transition text-[10px] font-medium"
                  >
                    {c.value ? (
                      <span
                        className="h-4 w-7 rounded"
                        style={{ backgroundColor: c.preview, opacity: 0.75 }}
                      />
                    ) : (
                      <X className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <span className="mx-0.5 h-4 w-px bg-[var(--border)]" />

        <button
          type="button"
          title="Tiêu đề nhỏ"
          aria-label="Tiêu đề nhỏ"
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          className={btnCls(editor.isActive('heading', { level: 3 }))}
        >
          <Heading3 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Danh sách gạch đầu dòng"
          aria-label="Danh sách"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={btnCls(editor.isActive('bulletList'))}
        >
          <List className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Trích dẫn"
          aria-label="Trích dẫn"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={btnCls(editor.isActive('blockquote'))}
        >
          <Quote className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Chèn liên kết (GitHub, TikTok, Blog...)"
          aria-label="Chèn liên kết"
          onClick={() => {
            setLinkUrl((editor.getAttributes('link').href as string | undefined) || '');
            setLinkInputOpen((v) => !v);
          }}
          className={btnCls(editor.isActive('link') || linkInputOpen)}
        >
          <Link2 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Xóa định dạng"
          aria-label="Xóa định dạng"
          onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}
          className={btnCls(false)}
        >
          <RemoveFormatting className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Inline Link Input */}
      {linkInputOpen && (
        <div className="flex items-center gap-1.5 border-b border-[var(--border)] bg-[var(--g-alt)] px-2.5 py-2">
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleApplyLink();
              }
            }}
            placeholder="https://github.com/username"
            className="flex-1 min-w-0 rounded-lg border border-[var(--border)] bg-[var(--g-surface)] px-2.5 py-1 text-xs text-[var(--ink)] focus:border-blue-600 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleApplyLink}
            className="inline-flex items-center gap-1 rounded-lg bg-blue-600 hover:bg-blue-700 px-2.5 py-1 text-xs font-semibold text-white"
          >
            <Check className="h-3.5 w-3.5" />
            Gắn
          </button>
          <button
            type="button"
            onClick={() => setLinkInputOpen(false)}
            className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--ink-muted)] hover:text-[var(--ink)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Editor Content Area */}
      <EditorContent editor={editor} />

      {/* Goal / Interest Tags Quick Picker */}
      <div className="border-t border-[var(--border)] bg-[var(--g-surface)]/70 px-3 py-2 rounded-b-xl space-y-1.5">
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--ink-muted)]">
          <Tag className="h-3 w-3" />
          <span>Chèn nhanh nhãn mục tiêu &amp; sở thích:</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {BIO_INTEREST_TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => handleInsertTag(tag)}
              className="rounded-md border border-[var(--border)] bg-[var(--g-main)] hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 px-2 py-0.5 text-[11px] font-medium text-[var(--ink-2)] transition"
            >
              + {tag}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
