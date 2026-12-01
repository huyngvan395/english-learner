import React, { useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { GeminiModelId } from '../../types';
import {
  DEFAULT_GEMINI_MODEL,
  GEMINI_MODELS,
  getEnvGeminiKey,
  getSavedLocalGeminiKey,
  saveGeminiModel,
  saveLocalGeminiKey,
  testGeminiConnection,
} from '../../utils/geminiWritingService';

interface GeminiSettingsModalProps {
  open: boolean;
  onClose: () => void;
  currentModel: GeminiModelId;
  onConfigUpdated: (model: GeminiModelId) => void;
}

export const GeminiSettingsModal: React.FC<GeminiSettingsModalProps> = ({
  open,
  onClose,
  currentModel,
  onConfigUpdated,
}) => {
  const [apiKeyInput, setApiKeyInput] = useState<string>(() => getSavedLocalGeminiKey());
  const [selectedModel, setSelectedModel] = useState<GeminiModelId>(currentModel);
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  const hasBuiltInKey = Boolean(getEnvGeminiKey());
  const usingCustomKey = Boolean(apiKeyInput.trim());

  if (!open) return null;

  const handleSave = () => {
    saveLocalGeminiKey(apiKeyInput);
    saveGeminiModel(selectedModel);
    onConfigUpdated(selectedModel);
    onClose();
  };

  const handleResetToSystemDefault = () => {
    setApiKeyInput('');
    saveLocalGeminiKey('');
    setSelectedModel(DEFAULT_GEMINI_MODEL);
    saveGeminiModel(DEFAULT_GEMINI_MODEL);
    setTestResult(null);
    onConfigUpdated(DEFAULT_GEMINI_MODEL);
  };

  const handleTest = async () => {
    const keyToTest = apiKeyInput.trim() || getEnvGeminiKey();
    setTesting(true);
    setTestResult(null);
    try {
      const res = await testGeminiConnection(keyToTest, selectedModel);
      setTestResult({ ok: res.ok, message: res.message });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/65 dark:bg-slate-950/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Tùy chọn Google Gemini AI"
        className="relative w-full max-w-xl max-h-[90dvh] flex flex-col rounded-3xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0F172A] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 sm:px-6 py-4 bg-gradient-to-r from-emerald-50 via-white to-indigo-50/70 dark:from-indigo-950/70 dark:via-slate-900 dark:to-slate-900">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 border border-emerald-300 text-emerald-700 dark:bg-emerald-500/20 dark:border-emerald-400/40 dark:text-emerald-300">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Tùy chọn Google Gemini AI
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {hasBuiltInKey
                  ? 'Hệ thống đã tích hợp sẵn AI dùng ngay • Tự động chuyển đổi thông minh qua 6 model'
                  : 'Dán API Key cá nhân (lưu cục bộ trên trình duyệt) để kích hoạt AI'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5 flex-1 overflow-y-auto">
          {/* Built-in AI Ready Banner */}
          {hasBuiltInKey && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 dark:border-emerald-500/35 dark:bg-emerald-950/25 p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-xs leading-relaxed">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
                <div>
                  <p className="font-extrabold text-emerald-900 dark:text-emerald-200">
                    {usingCustomKey
                      ? 'Đang dùng API Key cá nhân (Ghi đè khóa hệ thống)'
                      : 'AI Đã sẵn sàng — Đang dùng khóa mặc định của hệ thống'}
                  </p>
                  <p className="text-emerald-800/90 dark:text-slate-300 mt-0.5">
                    Chuỗi dự phòng tự động: <span className="font-mono font-semibold">gemini-3.5-flash-lite</span> →{' '}
                    <span className="font-mono font-semibold">3.1-flash-lite</span> →{' '}
                    <span className="font-mono font-semibold">3.8/3.6/2.5</span> →{' '}
                    <span className="font-mono font-semibold">gemma-4-26b-a4b-it</span>.
                  </p>
                </div>
              </div>
              {usingCustomKey && (
                <button
                  type="button"
                  onClick={handleResetToSystemDefault}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white hover:bg-emerald-50 dark:border-emerald-500/40 dark:bg-emerald-500/20 dark:hover:bg-emerald-500/30 px-3 py-1.5 text-xs font-extrabold text-emerald-800 dark:text-emerald-200 transition shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Quay lại khóa mặc định
                </button>
              )}
            </div>
          )}

          {/* Optional Personal API Key Override */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Dùng API Key cá nhân (không bắt buộc)
              </label>
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-800 dark:text-cyan-300 dark:hover:text-cyan-200"
              >
                Lấy Free Key tại Google AI Studio
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <div className="relative flex items-center">
              <input
                type={showKey ? 'text' : 'password'}
                value={apiKeyInput}
                onChange={(e) => {
                  setApiKeyInput(e.target.value);
                  setTestResult(null);
                }}
                placeholder={
                  hasBuiltInKey
                    ? 'Để trống để dùng khóa mặc định của hệ thống (hoặc dán AIzaSy...)'
                    : 'Dán Gemini API Key (AIzaSy...)'
                }
                autoComplete="off"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950/90 pl-4 pr-20 py-2.5 text-sm font-mono text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
              />
              <div className="absolute right-2 flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setShowKey((v) => !v)}
                  title={showKey ? 'Ẩn khóa' : 'Hiện khóa'}
                  className="rounded-lg p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                >
                  {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
                {apiKeyInput && (
                  <button
                    type="button"
                    onClick={handleResetToSystemDefault}
                    title="Xóa khóa cá nhân và dùng khóa mặc định"
                    className="rounded-lg p-1.5 text-slate-500 dark:text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-500/20 hover:text-rose-600 dark:hover:text-rose-300"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Khóa cá nhân (nếu bạn nhập) chỉ lưu cục bộ trên trình duyệt này và không đồng bộ lên máy chủ.
            </p>
          </div>

          {/* Preferred First Model in Cascade */}
          <div className="space-y-2">
            <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Model ưu tiên đầu tiên (tự động dự phòng nếu chạm hạn mức)
            </label>
            <div className="grid grid-cols-1 gap-2 max-h-56 overflow-y-auto pr-0.5">
              {GEMINI_MODELS.map((m) => {
                const active = selectedModel === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setSelectedModel(m.id);
                      setTestResult(null);
                    }}
                    className={`rounded-2xl border p-3 text-left transition ${
                      active
                        ? 'border-indigo-500 bg-indigo-50/80 dark:bg-indigo-500/15 ring-1 ring-indigo-500/40'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white font-mono">
                        {m.label}
                      </span>
                      <span
                        className={`h-4 w-4 shrink-0 rounded-full border flex items-center justify-center ${
                          active ? 'border-indigo-500 bg-indigo-600' : 'border-slate-400 dark:border-slate-600'
                        }`}
                      >
                        {active && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">{m.note}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Test Connection Result */}
          {testResult && (
            <div
              className={`rounded-2xl border p-3.5 flex items-start gap-2.5 text-xs leading-relaxed ${
                testResult.ok
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-950/35 dark:text-emerald-200'
                  : 'border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-500/40 dark:bg-rose-950/35 dark:text-rose-200'
              }`}
            >
              {testResult.ok ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
              ) : (
                <XCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
              )}
              <span>{testResult.message}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 px-5 sm:px-6 py-3.5 sm:py-4">
          <button
            type="button"
            disabled={testing || (!apiKeyInput.trim() && !hasBuiltInKey)}
            onClick={handleTest}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 px-4 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 transition"
          >
            {testing ? (
              <Loader2 className="h-4 w-4 animate-spin text-indigo-600 dark:text-indigo-400" />
            ) : (
              <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            )}
            Kiểm tra kết nối AI
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:text-white transition"
            >
              Đóng
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:brightness-110 px-5 py-2 text-xs font-extrabold text-white shadow-sm transition"
            >
              Lưu tùy chọn
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
