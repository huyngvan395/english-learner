import React from 'react';
import { AlertTriangle, RotateCcw, Trash2 } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  resetKey?: string;
  sectionName?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

/**
 * Lightweight React ErrorBoundary to prevent blank/black screen crashes.
 * Auto-resets when `resetKey` (e.g. route pathname) changes and offers safe recovery actions.
 */
export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const message =
      error instanceof Error
        ? error.message
        : typeof error === 'string'
        ? error
        : 'Đã xảy ra lỗi hiển thị không mong muốn.';
    return { hasError: true, errorMessage: message };
  }

  componentDidCatch(error: unknown, info: React.ErrorInfo): void {
    console.error('[ErrorBoundary caught]', error, info.componentStack);
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps): void {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, errorMessage: '' });
    }
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleClearPageCacheAndReload = () => {
    try {
      const path = window.location.pathname || '';
      const keysToClear: string[] = [];
      for (let i = 0; i < localStorage.length; i += 1) {
        const k = localStorage.key(i);
        if (!k) continue;
        // Never wipe Supabase auth session tokens or API keys
        if (k.startsWith('sb-') || k.includes('gemini_api_key')) continue;
        if (path.startsWith('/reading') && k.toLowerCase().includes('reading')) {
          keysToClear.push(k);
        } else if (path.startsWith('/ielts') && k.toLowerCase().includes('ielts')) {
          keysToClear.push(k);
        } else if (path.startsWith('/writing') && k.toLowerCase().includes('writing')) {
          keysToClear.push(k);
        } else if (k.includes('cache') || k.includes('draft')) {
          keysToClear.push(k);
        }
      }
      for (const k of keysToClear) {
        localStorage.removeItem(k);
      }
      sessionStorage.clear();
    } catch {
      // Ignore storage errors
    }
    window.location.reload();
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="mx-auto my-8 max-w-xl rounded-3xl border border-rose-200 dark:border-rose-500/35 bg-white dark:bg-gradient-to-br dark:from-[#1B192E] dark:via-[#111827] dark:to-[#0F172A] p-6 sm:p-8 shadow-2xl space-y-4">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-50 dark:bg-rose-500/20 border border-rose-200 dark:border-rose-500/40 text-rose-600 dark:text-rose-300">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="min-w-0 space-y-1">
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
              Trang {this.props.sectionName ? `(${this.props.sectionName}) ` : ''}vừa gặp sự cố hiển thị
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Ứng dụng đã chặn lỗi để tránh trắng/đen màn hình. Bạn có thể tải lại trang hoặc xóa bộ nhớ tạm của mục này (tiến độ tài khoản vẫn được giữ an toàn).
            </p>
          </div>
        </div>

        {this.state.errorMessage && (
          <div className="rounded-xl border border-rose-200 dark:border-slate-800 bg-rose-50/70 dark:bg-slate-950/80 px-3.5 py-2.5 font-mono text-xs text-rose-700 dark:text-rose-300 break-words">
            {this.state.errorMessage}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={this.handleReload}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:brightness-110 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition"
          >
            <RotateCcw className="h-4 w-4" />
            Tải lại trang
          </button>
          <button
            type="button"
            onClick={this.handleClearPageCacheAndReload}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 px-4 py-2.5 text-xs font-bold text-slate-800 dark:text-slate-200 transition"
          >
            <Trash2 className="h-4 w-4 text-amber-600 dark:text-amber-300" />
            Xóa bộ nhớ tạm trang này &amp; Tải lại
          </button>
        </div>
      </div>
    );
  }
}
