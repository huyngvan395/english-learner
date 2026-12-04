import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Menu,
  Moon,
  Search,
  Sun,
  Trophy,
  Volume1,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { SearchIndexEntry } from '../types';
import { speakText } from '../utils/speech';
import {
  getSoundVolume,
  isKeyTickEnabled,
  isSoundEnabled,
  playComplete,
  playCorrect,
  playWrong,
  setSoundVolume,
  subscribeKeyTickEnabled,
  subscribeSoundEnabled,
  subscribeSoundVolume,
  toggleKeyTickEnabled,
  toggleSoundEnabled,
} from '../lib/soundEffects';
import { BrandLogo } from './BrandLogo';
import { QuickWordTarget, VocabQuickDetailModal } from './VocabQuickDetailModal';
import { PhraseEntry, searchPhrases } from '../utils/phraseMatcher';
import { NotificationBell } from '../modules/community/NotificationBell';
import { MessagesTopbarButton } from '../modules/community/MessagesTopbarButton';

interface HeaderProps {
  onOpenMobileMenu: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenMobileMenu }) => {
  const { searchIndex, phrases, profile } = useApp();
  const { isDark, toggleTheme } = useTheme();
  const [soundOn, setSoundOn] = useState<boolean>(() => isSoundEnabled());
  const [soundVolume, setSoundVolumeState] = useState<number>(() => getSoundVolume());
  const [keyTickOn, setKeyTickOn] = useState<boolean>(() => isKeyTickEnabled());
  const [soundPopoverOpen, setSoundPopoverOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [quickModalTarget, setQuickModalTarget] = useState<QuickWordTarget | null>(null);
  const soundMenuRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const mobileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const unsubEnabled = subscribeSoundEnabled(setSoundOn);
    const unsubVolume = subscribeSoundVolume(setSoundVolumeState);
    const unsubKeyTick = subscribeKeyTickEnabled(setKeyTickOn);
    return () => {
      unsubEnabled();
      unsubVolume();
      unsubKeyTick();
    };
  }, []);

  useEffect(() => {
    if (!soundPopoverOpen) return;
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (soundMenuRef.current && target && soundMenuRef.current.contains(target)) return;
      setSoundPopoverOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSoundPopoverOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [soundPopoverOpen]);

  const wordResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    interface GroupedResult {
      primary: SearchIndexEntry;
      posList: string[];
      meanings: string[];
    }
    const exactMap = new Map<string, GroupedResult>();
    const containsMap = new Map<string, GroupedResult>();

    const upsert = (map: Map<string, GroupedResult>, item: SearchIndexEntry) => {
      const k = item.word.toLowerCase();
      const existing = map.get(k);
      if (existing) {
        if (!existing.posList.includes(item.partOfSpeech)) {
          existing.posList.push(item.partOfSpeech);
        }
        const cleanM = item.meaningVi.replace(/^\[[^\]]+\]\s*/, '').trim();
        if (cleanM && !existing.meanings.some((m) => m.toLowerCase() === cleanM.toLowerCase())) {
          existing.meanings.push(cleanM);
        }
      } else {
        map.set(k, {
          primary: item,
          posList: [item.partOfSpeech],
          meanings: [item.meaningVi.replace(/^\[[^\]]+\]\s*/, '').trim()].filter(Boolean),
        });
      }
    };

    for (const item of searchIndex) {
      const wLower = item.word.toLowerCase();
      if (wLower.startsWith(q)) {
        upsert(exactMap, item);
      } else if (wLower.includes(q) || item.meaningVi.toLowerCase().includes(q)) {
        if (!exactMap.has(wLower)) upsert(containsMap, item);
      }
      if (exactMap.size >= 10 && containsMap.size >= 10) break;
    }
    return [...exactMap.values(), ...containsMap.values()].slice(0, 8);
  }, [query, searchIndex]);

  const phraseResults = useMemo(() => {
    if (!query.trim() || phrases.length === 0) return [];
    return searchPhrases(query, 4, phrases);
  }, [query, phrases]);

  const handleOpenWordEntry = (entry: SearchIndexEntry) => {
    setIsOpen(false);
    setMobileSearchOpen(false);
    setQuickModalTarget({
      word: entry.word,
      pos: entry.partOfSpeech,
      fallbackMeaning: entry.meaningVi,
    });
  };

  const handleOpenPhraseEntry = (entry: PhraseEntry) => {
    setIsOpen(false);
    setMobileSearchOpen(false);
    setQuickModalTarget({
      word: entry.phrase,
      phraseEntry: entry,
    });
  };

  const handleDirectLookupQuery = () => {
    const clean = query.trim();
    if (!clean) return;
    setIsOpen(false);
    setMobileSearchOpen(false);
    setQuickModalTarget({ word: clean });
  };

  const renderSearchDropdown = () => {
    if (!isOpen || query.trim().length === 0) return null;
    return (
      <div className="absolute left-0 right-0 top-11 z-50 rounded-xl border border-[var(--border)] bg-[var(--g-surface)] shadow-lg overflow-hidden">
        {phraseResults.length === 0 && wordResults.length === 0 ? (
          <div className="p-4 text-center space-y-2">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Không tìm thấy &ldquo;{query.trim()}&rdquo; trong từ điển nội bộ.
            </p>
            <button
              type="button"
              onClick={handleDirectLookupQuery}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white dark:text-white transition"
            >
              <Search className="h-3.5 w-3.5" />
              Tra từ điển mở rộng
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border)] max-h-96 overflow-y-auto">
            {phraseResults.map((ph) => (
              <button
                key={ph.id}
                type="button"
                onClick={() => handleOpenPhraseEntry(ph)}
                className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-zinc-50 dark:hover:bg-[#191D26] transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                      {ph.phrase}
                    </span>
                    <span className="text-[11px] font-medium text-blue-600 dark:text-blue-400">
                      {ph.kind === 'phrasal-verb'
                        ? 'Phrasal verb'
                        : ph.kind === 'idiom'
                        ? 'Idiom'
                        : 'Collocation'}{' '}
                      · {ph.cefr}
                    </span>
                  </div>
                  <p className="truncate text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    {ph.meanings[0]?.meaningVi}
                  </p>
                </div>
                <span
                  onClick={(e) => {
                    e.stopPropagation();
                    speakText(ph.phrase.replace(/\([^)]*\)/g, '').trim(), { accent: 'en-US' });
                  }}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 dark:hover:bg-[#222630] hover:text-blue-600 transition-colors"
                  title="Nghe phát âm"
                >
                  <Volume2 className="h-4 w-4" />
                </span>
              </button>
            ))}

            {wordResults.map(({ primary: item, posList, meanings }) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleOpenWordEntry(item)}
                className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-zinc-50 dark:hover:bg-[#191D26] transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                      {item.word}
                    </span>
                    <span className="text-xs text-zinc-500 dark:text-zinc-400">
                      {posList.join(', ')}
                    </span>
                    {item.ipaUS && (
                      <span className="font-mono text-xs text-zinc-400 dark:text-zinc-500">
                        {item.ipaUS}
                      </span>
                    )}
                  </div>
                  <p className="truncate text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
                    {meanings.slice(0, 3).join('; ')}
                  </p>
                </div>
                <span
                  onClick={(e) => {
                    e.stopPropagation();
                    speakText(item.word, { accent: 'en-US' });
                  }}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 dark:hover:bg-[#222630] hover:text-blue-600 transition-colors"
                  title="Nghe phát âm"
                >
                  <Volume2 className="h-4 w-4" />
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--g-surface)]/95 backdrop-blur-sm">
        <div className="flex h-14 items-center justify-between gap-3 px-3 sm:px-5 lg:px-6">
          {/* Left: Mobile menu + Search */}
          <div className="flex flex-1 items-center gap-2.5 min-w-0 max-w-lg">
            <button
              type="button"
              onClick={onOpenMobileMenu}
              className="lg:hidden flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-[#1A1D24] transition-colors"
              aria-label="Mở menu điều hướng"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="flex md:hidden items-center gap-2 min-w-0">
              <BrandLogo className="h-7 w-7" />
              <span className="truncate text-sm font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
                English Mastery
              </span>
            </div>

            <div className="relative hidden md:block flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onFocus={() => setIsOpen(true)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && query.trim()) {
                    e.preventDefault();
                    if (phraseResults.length > 0 && query.trim().includes(' ')) {
                      handleOpenPhraseEntry(phraseResults[0]);
                    } else if (wordResults.length > 0) {
                      handleOpenWordEntry(wordResults[0].primary);
                    } else if (phraseResults.length > 0) {
                      handleOpenPhraseEntry(phraseResults[0]);
                    } else {
                      handleDirectLookupQuery();
                    }
                  }
                }}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setIsOpen(true);
                }}
                placeholder="Tra từ điển, cụm từ..."
                className="w-full h-9 rounded-lg border border-[var(--border)] bg-[var(--g-alt)] pl-9 pr-8 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 focus:border-blue-600 focus:bg-[var(--g-surface)] focus:outline-none transition-colors"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setIsOpen(false);
                  }}
                  aria-label="Xóa từ tìm kiếm"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
              {renderSearchDropdown()}
            </div>
          </div>

          {/* Right: Quiet neutral progress readout + Sound + Theme */}
          <div className="flex items-center gap-2 shrink-0">
            <div
              className="hidden md:flex items-center gap-2.5 text-xs font-medium tabular-nums text-zinc-500 dark:text-zinc-400 pr-2 border-r border-[var(--border)]"
              title="Tiến độ học tập"
            >
              <span>{profile.streak} ngày</span>
              <span className="text-zinc-300 dark:text-zinc-700">·</span>
              <span>{profile.xp.toLocaleString('vi-VN')} XP</span>
              <span className="text-zinc-300 dark:text-zinc-700">·</span>
              <span>
                {profile.todayWordsStudied}/{profile.dailyGoal} từ
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                setMobileSearchOpen((v) => {
                  const next = !v;
                  if (next) window.setTimeout(() => mobileInputRef.current?.focus(), 60);
                  else setIsOpen(false);
                  return next;
                });
              }}
              aria-label="Tra từ điển nhanh"
              className="md:hidden flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-[#1A1D24] transition-colors"
            >
              {mobileSearchOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
            </button>

            {/* Direct Messages + Notification Bell */}
            <MessagesTopbarButton />
            <NotificationBell />

            {/* Minimal Sound Button + Settings Popover */}
            <div ref={soundMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setSoundPopoverOpen((v) => !v)}
                aria-label="Cài đặt âm thanh"
                aria-expanded={soundPopoverOpen}
                title={soundOn ? `Âm thanh: ${soundVolume}%` : 'Âm thanh đang tắt'}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--g-surface)] text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-[#1A1D24] transition-colors"
              >
                {!soundOn || soundVolume === 0 ? (
                  <VolumeX className="h-4 w-4 text-zinc-400" />
                ) : soundVolume < 45 ? (
                  <Volume1 className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>

              {soundPopoverOpen && (
                <div className="fixed right-3 top-[60px] md:absolute md:right-0 md:top-11 z-50 w-60 rounded-xl border border-[var(--border)] bg-[var(--g-surface)] p-3.5 shadow-lg space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      Âm thanh phản hồi
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleSoundEnabled()}
                      className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      {soundOn ? 'Tắt' : 'Bật'}
                    </button>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                      <span>Âm lượng</span>
                      <span className="font-mono tabular-nums">{soundOn ? `${soundVolume}%` : '0%'}</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={soundOn ? soundVolume : 0}
                      onChange={(e) => setSoundVolume(Number(e.target.value))}
                      aria-label="Điều chỉnh âm lượng"
                      className="w-full h-1.5 accent-blue-600 cursor-pointer"
                    />
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[var(--border)]">
                    <span className="text-xs text-zinc-600 dark:text-zinc-300">Âm gõ phím</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={keyTickOn}
                      onClick={() => toggleKeyTickEnabled()}
                      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                        keyTickOn ? 'bg-blue-600' : 'bg-zinc-300 dark:bg-zinc-700'
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                          keyTickOn ? 'translate-x-4' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-[var(--border)]">
                    <button
                      type="button"
                      onClick={() => playCorrect({ isTest: true })}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-[var(--border)] py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-[#1A1D24]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      Đúng
                    </button>
                    <button
                      type="button"
                      onClick={() => playWrong({ isTest: true })}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-[var(--border)] py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-[#1A1D24]"
                    >
                      <XCircle className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
                      Sai
                    </button>
                    <button
                      type="button"
                      onClick={() => playComplete({ isTest: true })}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-[var(--border)] py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-[#1A1D24]"
                    >
                      <Trophy className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                      Xong
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Minimal Neutral Theme Icon Button */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
              title={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--g-surface)] text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-[#1A1D24] transition-colors"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Search Bar */}
        {mobileSearchOpen && (
          <div className="md:hidden border-t border-[var(--border)] px-3 py-2.5 bg-[var(--g-surface)]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
              <input
                ref={mobileInputRef}
                type="text"
                value={query}
                onFocus={() => setIsOpen(true)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && query.trim()) {
                    e.preventDefault();
                    if (phraseResults.length > 0 && query.trim().includes(' ')) {
                      handleOpenPhraseEntry(phraseResults[0]);
                    } else if (wordResults.length > 0) {
                      handleOpenWordEntry(wordResults[0].primary);
                    } else if (phraseResults.length > 0) {
                      handleOpenPhraseEntry(phraseResults[0]);
                    } else {
                      handleDirectLookupQuery();
                    }
                  }
                }}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setIsOpen(true);
                }}
                placeholder="Tra từ điển, cụm từ..."
                className="w-full h-10 rounded-lg border border-[var(--border)] bg-[var(--g-alt)] pl-9 pr-8 text-base text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:border-blue-600 focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setIsOpen(false);
                  }}
                  aria-label="Xóa"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-zinc-400"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
              {renderSearchDropdown()}
            </div>
          </div>
        )}
      </header>

      {isOpen && query.trim().length > 0 && (
        <div className="fixed inset-0 z-20" onClick={() => setIsOpen(false)} />
      )}

      <VocabQuickDetailModal
        target={quickModalTarget}
        onClose={() => setQuickModalTarget(null)}
        onSelectAnotherWord={(next) => setQuickModalTarget(next)}
      />
    </>
  );
};
