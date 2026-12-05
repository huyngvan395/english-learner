import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import DOMPurify from 'dompurify';
import { X } from 'lucide-react';
import { MarkdownContent } from './MarkdownContent';
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock';

interface CommunityRichContentProps {
  content: string;
  format?: 'html' | 'markdown';
  className?: string;
}

const HTML_TAG_REGEX =
  /<\/?(p|h[1-6]|ul|ol|li|table|thead|tbody|tr|th|td|blockquote|strong|b|em|i|u|s|mark|img|pre|code|hr|div|br|a|input)\b/i;

function sanitizeRichHtml(rawHtml: string): string {
  const clean = DOMPurify.sanitize(rawHtml, {
    ALLOWED_TAGS: [
      'p',
      'br',
      'h2',
      'h3',
      'strong',
      'b',
      'em',
      'i',
      'u',
      's',
      'mark',
      'code',
      'pre',
      'ul',
      'ol',
      'li',
      'blockquote',
      'hr',
      'a',
      'img',
      'table',
      'thead',
      'tbody',
      'tr',
      'th',
      'td',
      'label',
      'input',
      'div',
      'span',
    ],
    ALLOWED_ATTR: [
      'href',
      'target',
      'rel',
      'src',
      'alt',
      'title',
      'style',
      'data-type',
      'data-checked',
      'type',
      'checked',
      'disabled',
      'colspan',
      'rowspan',
    ],
    ALLOW_DATA_ATTR: false,
  });

  // Ensure task checkboxes are read-only in rendered feed cards
  return clean.replace(/<input([^>]*type="checkbox"[^>]*)>/gi, (match) =>
    match.includes('disabled') ? match : match.replace('>', ' disabled>')
  );
}

export const CommunityRichContent: React.FC<CommunityRichContentProps> = ({
  content,
  format,
  className = '',
}) => {
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);
  useBodyScrollLock(Boolean(lightboxSrc));

  const isHtml = useMemo(() => {
    if (format === 'html') return true;
    return HTML_TAG_REGEX.test(content);
  }, [content, format]);

  const sanitizedHtml = useMemo(() => {
    if (!isHtml) return '';
    return sanitizeRichHtml(content);
  }, [content, isHtml]);

  if (!isHtml) {
    return <MarkdownContent content={content} className={className} />;
  }

  return (
    <>
      <div
        className={`community-prose is-readable ${className}`}
        onClick={(e) => {
          const target = e.target as HTMLElement;
          if (target.tagName === 'IMG') {
            const src = (target as HTMLImageElement).src;
            if (src) setLightboxSrc(src);
          }
        }}
        dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
      />

      {lightboxSrc &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Xem ảnh phóng to"
            onClick={() => setLightboxSrc(null)}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-zinc-950/85 backdrop-blur-sm p-4 overscroll-none"
          >
            <button
              type="button"
              onClick={() => setLightboxSrc(null)}
              aria-label="Đóng xem ảnh"
              className="fixed top-4 right-4 flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-700 bg-zinc-900/90 text-zinc-100 hover:bg-zinc-800 transition"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={lightboxSrc}
              alt="Ảnh minh họa bài viết"
              onClick={(e) => e.stopPropagation()}
              className="max-h-[88vh] max-w-[92vw] rounded-xl border border-zinc-700 object-contain shadow-2xl"
            />
          </div>,
          document.body
        )}
    </>
  );
};
