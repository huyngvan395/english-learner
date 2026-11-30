import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { NavLink, useLocation } from 'react-router-dom';
import {
  BarChart3,
  BookMarked,
  BookOpen,
  BookmarkCheck,
  CheckCircle2,
  ChevronDown,
  Cloud,
  CloudAlert,
  Compass,
  FileText,
  Film,
  Flame,
  GraduationCap,
  Headphones,
  Layers,
  Library,
  LogIn,
  LogOut,
  Mic,
  NotebookPen,
  PanelLeftClose,
  PanelLeftOpen,
  PenTool,
  RefreshCw,
  Sparkles,
  Target,
  Trophy,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from './BrandLogo';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItemDef {
  to: string;
  label: string;
  sublabel: string;
  icon: React.FC<{ className?: string }>;
  badge?: number | string;
  end?: boolean;
  customIsActive?: (path: string) => boolean;
}

interface TooltipState {
  label: string;
  badge?: string | number;
  top: number;
  left: number;
}

interface FlyoutState {
  groupId: 'toeic' | 'ielts';
  top: number;
  left: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) => {
  const { vocabProgress, notes, wrongQuestions, profile, syncNow, signOutAndClear } = useApp();
  const { user, userProfile, syncStatus, syncError, openAuthModal } = useAuth();
  const { pathname } = useLocation();

  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const [flyout, setFlyout] = useState<FlyoutState | null>(null);
  const flyoutRef = useRef<HTMLDivElement | null>(null);
  const flyoutCloseTimerRef = useRef<number | null>(null);

  const cancelFlyoutClose = useCallback(() => {
    if (flyoutCloseTimerRef.current) {
      window.clearTimeout(flyoutCloseTimerRef.current);
      flyoutCloseTimerRef.current = null;
    }
  }, []);

  const scheduleFlyoutClose = useCallback(() => {
    cancelFlyoutClose();
    flyoutCloseTimerRef.current = window.setTimeout(() => {
      setFlyout(null);
      flyoutCloseTimerRef.current = null;
    }, 180);
  }, [cancelFlyoutClose]);

  const showTooltipForEl = useCallback(
    (el: HTMLElement | null, label: string, badge?: string | number) => {
      if (!el) return;
      const rect = el.getBoundingClientRect();
      setTooltip({
        label,
        badge,
        top: rect.top + rect.height / 2,
        left: rect.right + 10,
      });
    },
    []
  );

  const hideTooltip = useCallback(() => {
    setTooltip(null);
  }, []);

  const openFlyoutForEl = useCallback(
    (el: HTMLElement | null, groupId: 'toeic' | 'ielts') => {
      if (!el) return;
      cancelFlyoutClose();
      setTooltip(null);
      const rect = el.getBoundingClientRect();
      setFlyout({
        groupId,
        top: rect.top,
        left: rect.right + 10,
      });
    },
    [cancelFlyoutClose]
  );

  // Close floating tooltip & flyout whenever sidebar expands or route changes
  useEffect(() => {
    if (!collapsed) {
      setTooltip(null);
      setFlyout(null);
    }
  }, [collapsed]);

  useEffect(() => {
    setTooltip(null);
    setFlyout(null);
    if (mobileOpen) {
      onCloseMobile();
    }
  }, [pathname]);

  // Dismiss flyout on Escape or outside click
  useEffect(() => {
    if (!flyout) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFlyout(null);
    };
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as HTMLElement | null;
      if (flyoutRef.current && target && flyoutRef.current.contains(target)) return;
      if (target?.closest('[data-sidebar-flyout-trigger="true"]')) return;
      setFlyout(null);
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown, { passive: true });
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
    };
  }, [flyout]);

  useEffect(() => {
    return () => cancelFlyoutClose();
  }, [cancelFlyoutClose]);

  // Lock background page scroll while mobile slide-over drawer is open
  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileOpen]);

  const displayName =
    userProfile?.full_name ||
    (user?.user_metadata?.full_name as string | undefined) ||
    (user?.user_metadata?.name as string | undefined) ||
    user?.email?.split('@')[0] ||
    'Học viên';
  const avatarUrl =
    userProfile?.avatar_url ||
    (user?.user_metadata?.avatar_url as string | undefined) ||
    (user?.user_metadata?.picture as string | undefined) ||
    null;
  const initials = displayName.trim().slice(0, 1).toUpperCase() || 'U';

  const savedCount = Object.values(vocabProgress).filter(
    (p) => p.saved || p.status === 'forgotten' || p.status === 'vague'
  ).length;

  const isToeicRoute =
    pathname.startsWith('/tests') ||
    pathname.startsWith('/listening') ||
    pathname.startsWith('/reading');
  const isIeltsRoute =
    pathname.startsWith('/ielts') || pathname.startsWith('/writing/ielts');

  const [toeicOpen, setToeicOpen] = useState<boolean>(() => isToeicRoute);
  const [ieltsOpen, setIeltsOpen] = useState<boolean>(() => isIeltsRoute);

  // Auto-open the matching exam accordion whenever navigating into any of its child routes
  useEffect(() => {
    if (isToeicRoute) setToeicOpen(true);
  }, [isToeicRoute]);

  useEffect(() => {
    if (isIeltsRoute) setIeltsOpen(true);
  }, [isIeltsRoute]);

  const topSharedItems: NavItemDef[] = [
    { to: '/vocabulary', label: 'Từ vựng', sublabel: '16 Bộ thẻ • 10.996 từ', icon: BookOpen },
    {
      to: '/grammar',
      label: 'Ngữ pháp',
      sublabel: 'Nền tảng • TOEIC • IELTS',
      icon: BookMarked,
    },
    {
      to: '/videos',
      label: 'Video luyện tập',
      sublabel: 'Dictation, Shadowing & Quiz',
      icon: Film,
    },
  ];

  const toeicSubItems: NavItemDef[] = [
    {
      to: '/tests',
      label: 'Đề thi TOEIC (ETS 24–26)',
      sublabel: 'Full Test, 7 Part & Câu sai',
      icon: Trophy,
      badge: wrongQuestions.length > 0 ? wrongQuestions.length : 'ETS',
    },
    {
      to: '/listening',
      label: 'TOEIC Listening',
      sublabel: 'Part 1, 2, 3, 4 chuẩn ETS',
      icon: Headphones,
    },
    {
      to: '/reading',
      label: 'TOEIC Reading',
      sublabel: 'Part 5, 6, 7 chuyên sâu',
      icon: FileText,
    },
  ];

  const ieltsSubItems: NavItemDef[] = [
    {
      to: '/ielts',
      label: 'Tổng quan & Cấu trúc IELTS',
      sublabel: '4 kỹ năng, Band 1–9 & Lộ trình',
      icon: Compass,
      end: true,
    },
    {
      to: '/ielts/practice',
      label: 'Luyện dạng bài & Kiến thức nền',
      sublabel: 'TFNG, Matching, Fill-in, Distractors',
      icon: Layers,
    },
    {
      to: '/ielts/tests',
      label: 'Kho đề thi IELTS (Cambridge & Actual)',
      sublabel: 'Cambridge 10–21 & Actual Tests',
      icon: Library,
    },
    {
      to: '/ielts/reading',
      label: 'IELTS Reading',
      sublabel: 'Split-Screen chuẩn Computer-Delivered',
      icon: FileText,
    },
    {
      to: '/ielts/listening',
      label: 'IELTS Listening',
      sublabel: 'Part 1–4, Audio Script & Distractor',
      icon: Headphones,
    },
    {
      to: '/writing/ielts',
      label: 'IELTS Writing',
      sublabel: 'Task 1 & Task 2 • Chấm Band 9.0',
      icon: PenTool,
      badge: 'AI',
    },
    {
      to: '/ielts/speaking',
      label: 'IELTS Speaking',
      sublabel: 'Part 1–3 • Thu âm & Chấm AI',
      icon: Mic,
      badge: 'AI',
    },
  ];

  const writingItem: NavItemDef = {
    to: '/writing',
    label: 'Writing & AI Chấm',
    sublabel: 'Dịch Việt–Anh, TOEIC & IELTS',
    icon: PenTool,
    badge: 'AI',
    customIsActive: (path) => path.startsWith('/writing') && !path.startsWith('/writing/ielts'),
  };

  const personalItems: NavItemDef[] = [
    {
      to: '/my-vocabulary',
      label: 'Từ vựng của tôi',
      sublabel: 'SRS & Từ đã lưu',
      icon: BookmarkCheck,
      badge: savedCount || undefined,
    },
    {
      to: '/notes',
      label: 'Ghi chú của tôi',
      sublabel: 'Từ vựng & Câu hỏi',
      icon: NotebookPen,
      badge: notes.length || undefined,
    },
    {
      to: '/stats',
      label: 'Thống kê học tập',
      sublabel: 'Phân tích điểm yếu',
      icon: BarChart3,
    },
  ];

  const renderCollapsedIconButton = (item: NavItemDef) => {
    const Icon = item.icon;
    return (
      <NavLink
        key={item.to}
        to={item.to}
        end={item.end}
        onClick={() => {
          setFlyout(null);
          onCloseMobile();
        }}
        onMouseEnter={(e) => {
          setFlyout(null);
          showTooltipForEl(e.currentTarget, item.label, item.badge);
        }}
        onMouseLeave={hideTooltip}
        onFocus={(e) => showTooltipForEl(e.currentTarget, item.label, item.badge)}
        onBlur={hideTooltip}
        aria-label={item.label}
        className={({ isActive }) => {
          const active = item.customIsActive ? item.customIsActive(pathname) : isActive;
          return `group relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-all duration-200 ${
            active
              ? 'bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200/80 dark:bg-indigo-500/20 dark:text-indigo-300 dark:ring-indigo-400/30 shadow-sm'
              : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/80 dark:hover:text-slate-100'
          }`;
        }}
      >
        <Icon className="h-[19px] w-[19px] shrink-0 transition-transform duration-200 group-hover:scale-105" />
      </NavLink>
    );
  };

  const renderCollapsedExamTrigger = (opts: {
    groupId: 'toeic' | 'ielts';
    label: string;
    icon: React.FC<{ className?: string }>;
    isGroupActive: boolean;
  }) => {
    const GroupIcon = opts.icon;
    const isFlyoutOpen = flyout?.groupId === opts.groupId;
    const highlighted = opts.isGroupActive || isFlyoutOpen;

    return (
      <button
        key={opts.groupId}
        type="button"
        data-sidebar-flyout-trigger="true"
        aria-label={opts.label}
        aria-haspopup="menu"
        aria-expanded={isFlyoutOpen}
        onMouseEnter={(e) => openFlyoutForEl(e.currentTarget, opts.groupId)}
        onMouseLeave={scheduleFlyoutClose}
        onFocus={(e) => showTooltipForEl(e.currentTarget, opts.label)}
        onBlur={hideTooltip}
        onClick={(e) => {
          if (isFlyoutOpen) {
            setFlyout(null);
          } else {
            openFlyoutForEl(e.currentTarget, opts.groupId);
          }
        }}
        className={`group relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-all duration-200 ${
          highlighted
            ? 'bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200/80 dark:bg-indigo-500/20 dark:text-indigo-300 dark:ring-indigo-400/30 shadow-sm'
            : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/80 dark:hover:text-slate-100'
        }`}
      >
        <GroupIcon className="h-[19px] w-[19px] shrink-0 transition-transform duration-200 group-hover:scale-105" />
        {/* Subtle submenu indicator dot */}
        <span
          className={`absolute bottom-1.5 right-1.5 h-1 w-1 rounded-full transition-colors ${
            highlighted
              ? 'bg-indigo-500 dark:bg-indigo-300'
              : 'bg-slate-400/70 dark:bg-slate-500/80 group-hover:bg-slate-600 dark:group-hover:bg-slate-300'
          }`}
        />
      </button>
    );
  };

  const renderExpandedNavItem = (item: NavItemDef, nested = false) => {
    const Icon = item.icon;
    return (
      <NavLink
        key={item.to}
        to={item.to}
        end={item.end}
        onClick={onCloseMobile}
        className={({ isActive }) => {
          const active = item.customIsActive ? item.customIsActive(pathname) : isActive;
          return `group relative flex w-full items-center gap-2.5 rounded-xl text-left transition-all duration-200 ${
            nested ? 'px-2.5 py-2' : 'px-3 py-2.5'
          } ${
            active
              ? 'bg-indigo-50 border border-indigo-200 text-indigo-700 font-semibold dark:bg-indigo-500/20 dark:border-indigo-400/40 dark:text-indigo-100 shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white border border-transparent'
          }`;
        }}
      >
        {({ isActive }) => {
          const active = item.customIsActive ? item.customIsActive(pathname) : isActive;
          return (
            <>
              <Icon
                className={`${nested ? 'h-4 w-4' : 'h-5 w-5'} shrink-0 transition ${
                  active
                    ? 'text-indigo-600 dark:text-indigo-300'
                    : 'text-slate-500 group-hover:text-slate-800 dark:text-slate-400 dark:group-hover:text-slate-200'
                }`}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1.5">
                  <span
                    className={`truncate ${nested ? 'text-xs' : 'text-sm'} font-semibold ${
                      active ? 'text-indigo-700 dark:text-indigo-100' : ''
                    }`}
                  >
                    {item.label}
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                        active
                          ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-400/25 dark:text-indigo-200'
                          : 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </div>
                <p
                  className={`truncate text-[10.5px] ${
                    active
                      ? 'text-slate-600 dark:text-slate-300'
                      : 'text-slate-500 group-hover:text-slate-700 dark:text-slate-400 dark:group-hover:text-slate-300'
                  }`}
                >
                  {item.sublabel}
                </p>
              </div>
            </>
          );
        }}
      </NavLink>
    );
  };

  const renderExpandedAccordionGroup = (opts: {
    id: string;
    label: string;
    sublabel: string;
    badge: string;
    icon: React.FC<{ className?: string }>;
    accentClass: string;
    activeBorderClass: string;
    isGroupActive: boolean;
    isOpen: boolean;
    onToggle: () => void;
    items: NavItemDef[];
  }) => {
    const GroupIcon = opts.icon;
    return (
      <div
        key={opts.id}
        className={`rounded-2xl border transition-colors ${
          opts.isGroupActive
            ? opts.activeBorderClass
            : 'border-slate-200/80 dark:border-slate-800/80 bg-slate-50/60 dark:bg-slate-900/35'
        }`}
      >
        <button
          type="button"
          onClick={opts.onToggle}
          aria-expanded={opts.isOpen}
          className="flex w-full items-center justify-between gap-2.5 rounded-2xl px-3 py-2.5 text-left transition hover:bg-slate-100/80 dark:hover:bg-slate-800/60"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${opts.accentClass}`}
            >
              <GroupIcon className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
                  {opts.label}
                </span>
                <span className="shrink-0 rounded-full bg-indigo-500/20 px-1.5 py-0.5 text-[9.5px] font-extrabold text-indigo-700 dark:text-indigo-200">
                  {opts.badge}
                </span>
              </div>
              <p className="truncate text-[10.5px] text-slate-500 dark:text-slate-400">
                {opts.sublabel}
              </p>
            </div>
          </div>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
              opts.isOpen ? 'rotate-180 text-indigo-500 dark:text-indigo-400' : ''
            }`}
          />
        </button>

        {opts.isOpen && (
          <div className="px-2 pb-2 pt-0.5 space-y-1 border-t border-slate-200/70 dark:border-slate-800/70">
            {opts.items.map((sub) => renderExpandedNavItem(sub, true))}
          </div>
        )}
      </div>
    );
  };

  const renderContent = (isMobile: boolean) => {
    const isCollapsed = !isMobile && collapsed;

    return (
      <div className="flex h-full flex-col bg-white dark:bg-[#111827] border-r border-slate-200 dark:border-slate-800/90 transition-colors duration-200">
        {/* Brand Header (Gemini-style smart morph on Collapsed) */}
        <div
          className={`flex h-16 shrink-0 items-center border-b border-slate-200 dark:border-slate-800/80 transition-all duration-200 ${
            isCollapsed ? 'justify-center px-0' : 'justify-between px-4'
          }`}
        >
          {isCollapsed ? (
            <button
              type="button"
              onClick={() => {
                hideTooltip();
                setFlyout(null);
                onToggleCollapse();
              }}
              onMouseEnter={(e) => {
                setFlyout(null);
                showTooltipForEl(e.currentTarget, 'Mở thanh bên');
              }}
              onMouseLeave={hideTooltip}
              onFocus={(e) => showTooltipForEl(e.currentTarget, 'Mở thanh bên')}
              onBlur={hideTooltip}
              aria-label="Mở thanh bên"
              className="group relative flex h-10 w-10 items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/85 active:scale-95 transition-all duration-200"
            >
              <span className="flex items-center justify-center transition-all duration-200 group-hover:opacity-0 group-hover:scale-75 group-focus-visible:opacity-0 group-focus-visible:scale-75">
                <BrandLogo className="h-9 w-9 shadow-glow rounded-[11px]" />
              </span>
              <PanelLeftOpen className="absolute h-5 w-5 text-slate-700 dark:text-slate-200 opacity-0 scale-75 transition-all duration-200 group-hover:opacity-100 group-hover:scale-100 group-focus-visible:opacity-100 group-focus-visible:scale-100" />
            </button>
          ) : (
            <>
              <div className="flex items-center gap-2.5 overflow-hidden">
                <BrandLogo className="h-9 w-9 shadow-glow rounded-[11px]" />
                <div className="min-w-0">
                  <h1 className="truncate text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">
                    English Mastery Hub
                  </h1>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                    TOEIC • IELTS • SRS
                  </p>
                </div>
              </div>

              {isMobile ? (
                <button
                  type="button"
                  onClick={onCloseMobile}
                  aria-label="Đóng menu"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onToggleCollapse}
                  aria-label="Thu gọn thanh bên"
                  title="Thu gọn thanh bên"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/85 hover:text-slate-900 dark:hover:text-white active:scale-95 transition-all duration-200"
                >
                  <PanelLeftClose className="h-[18px] w-[18px]" />
                </button>
              )}
            </>
          )}
        </div>

        {/* Compact Mobile Stats Strip */}
        {isMobile && (
          <div className="shrink-0 grid grid-cols-3 gap-1.5 px-3 py-2.5 border-b border-slate-200 dark:border-slate-800/80 bg-slate-50/80 dark:bg-[#0B1120]/50">
            <div className="flex items-center justify-center gap-1 rounded-xl border border-amber-300/70 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 px-2 py-1.5 text-amber-800 dark:text-amber-300">
              <Flame className="h-3.5 w-3.5 fill-amber-500 text-amber-500 dark:fill-amber-400 dark:text-amber-400 shrink-0" />
              <span className="text-xs font-extrabold">{profile.streak}</span>
              <span className="text-[10px] opacity-80">ngày</span>
            </div>
            <div className="flex items-center justify-center gap-1 rounded-xl border border-violet-300/70 dark:border-violet-500/30 bg-violet-50 dark:bg-violet-500/10 px-2 py-1.5 text-violet-800 dark:text-violet-300">
              <Sparkles className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400 shrink-0" />
              <span className="text-xs font-extrabold">{profile.xp}</span>
              <span className="text-[10px] opacity-80">XP</span>
            </div>
            <div className="flex items-center justify-center gap-1 rounded-xl border border-cyan-300/70 dark:border-cyan-500/30 bg-cyan-50 dark:bg-cyan-500/10 px-2 py-1.5 text-cyan-800 dark:text-cyan-300">
              <Target className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
              <span className="text-xs font-extrabold">
                {profile.todayWordsStudied}/{profile.dailyGoal}
              </span>
            </div>
          </div>
        )}

        {/* Navigation Links */}
        {isCollapsed ? (
          <nav
            onScroll={() => {
              hideTooltip();
              setFlyout(null);
            }}
            className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden py-3 flex flex-col items-center gap-1.5"
          >
            {/* Group 1: Học tập chung */}
            {topSharedItems.map((item) => renderCollapsedIconButton(item))}

            <div className="w-7 h-px bg-slate-200 dark:bg-slate-800/90 my-1.5 shrink-0" />

            {/* Group 2: Luyện thi (TOEIC, IELTS, Writing) */}
            {renderCollapsedExamTrigger({
              groupId: 'toeic',
              label: 'Luyện thi TOEIC',
              icon: Trophy,
              isGroupActive: isToeicRoute,
            })}
            {renderCollapsedExamTrigger({
              groupId: 'ielts',
              label: 'Luyện thi IELTS',
              icon: GraduationCap,
              isGroupActive: isIeltsRoute,
            })}
            {renderCollapsedIconButton(writingItem)}

            <div className="w-7 h-px bg-slate-200 dark:bg-slate-800/90 my-1.5 shrink-0" />

            {/* Group 3: Cá nhân */}
            {personalItems.map((item) => renderCollapsedIconButton(item))}
          </nav>
        ) : (
          <nav className="flex-1 min-h-0 space-y-2 overflow-y-auto p-3">
            {/* Shared Top Navigation */}
            <div className="space-y-1">
              {topSharedItems.map((item) => renderExpandedNavItem(item))}
            </div>

            {/* Collapsible Exam Group: TOEIC */}
            {renderExpandedAccordionGroup({
              id: 'toeic-group',
              label: 'Luyện thi TOEIC',
              sublabel: 'ETS 24–26 • Listening & Reading',
              badge: 'ETS',
              icon: Trophy,
              accentClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-300',
              activeBorderClass:
                'border-amber-300/70 dark:border-amber-500/35 bg-amber-50/40 dark:bg-amber-500/5',
              isGroupActive: isToeicRoute,
              isOpen: toeicOpen,
              onToggle: () => setToeicOpen((v) => !v),
              items: toeicSubItems,
            })}

            {/* Collapsible Exam Group: IELTS */}
            {renderExpandedAccordionGroup({
              id: 'ielts-group',
              label: 'Luyện thi IELTS',
              sublabel: 'Academic • Cambridge & Actual',
              badge: 'Mới',
              icon: GraduationCap,
              accentClass: 'bg-violet-500/15 text-violet-600 dark:text-violet-300',
              activeBorderClass:
                'border-violet-300/70 dark:border-violet-500/40 bg-violet-50/40 dark:bg-violet-500/5',
              isGroupActive: isIeltsRoute,
              isOpen: ieltsOpen,
              onToggle: () => setIeltsOpen((v) => !v),
              items: ieltsSubItems,
            })}

            {/* Writing & Personal Navigation */}
            <div className="space-y-1 pt-1.5 border-t border-slate-200/80 dark:border-slate-800/80">
              {renderExpandedNavItem(writingItem)}
              {personalItems.map((item) => renderExpandedNavItem(item))}
            </div>
          </nav>
        )}

        {/* Bottom Account & Cloud Sync Footer */}
        <div
          className={`shrink-0 pb-safe border-t border-slate-200 dark:border-slate-800/90 bg-slate-50/70 dark:bg-[#0B1120]/60 transition-all duration-200 ${
            isCollapsed ? 'py-3 px-0 flex flex-col items-center gap-2' : 'p-3'
          }`}
        >
          {!user ? (
            isCollapsed ? (
              <button
                type="button"
                onClick={() => {
                  hideTooltip();
                  openAuthModal('signin');
                }}
                onMouseEnter={(e) => {
                  setFlyout(null);
                  showTooltipForEl(e.currentTarget, 'Đăng nhập / Đồng bộ Cloud');
                }}
                onMouseLeave={hideTooltip}
                onFocus={(e) => showTooltipForEl(e.currentTarget, 'Đăng nhập / Đồng bộ Cloud')}
                onBlur={hideTooltip}
                aria-label="Đăng nhập / Đồng bộ Cloud"
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-600 text-white shadow-sm hover:brightness-110 active:scale-95 transition-all duration-200"
              >
                <LogIn className="h-[18px] w-[18px]" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onCloseMobile();
                  openAuthModal('signin');
                }}
                className="group w-full rounded-2xl border border-indigo-300/70 dark:border-indigo-500/40 bg-gradient-to-br from-blue-50 via-indigo-50 to-violet-50 hover:from-blue-100/80 hover:to-violet-100/80 dark:from-blue-600/25 dark:via-indigo-600/20 dark:to-violet-600/25 dark:hover:from-blue-600/35 dark:hover:to-violet-600/35 p-3.5 text-left transition shadow-sm"
              >
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 via-indigo-600 to-violet-600 text-white shadow-sm">
                    <Cloud className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                      Đăng nhập / Đồng bộ Cloud
                    </p>
                    <p className="truncate text-[11px] text-indigo-700/80 dark:text-indigo-200/80">
                      Lưu tiến độ nhiều thiết bị
                    </p>
                  </div>
                </div>
              </button>
            )
          ) : isCollapsed ? (
            <>
              <button
                type="button"
                onClick={() => syncNow()}
                onMouseEnter={(e) => {
                  setFlyout(null);
                  const syncLabel =
                    syncStatus === 'syncing'
                      ? `${displayName} · Đang đồng bộ...`
                      : syncStatus === 'error'
                      ? `${displayName} · Lỗi mạng (bấm để thử lại)`
                      : `${displayName} · Bấm để đồng bộ Cloud`;
                  showTooltipForEl(e.currentTarget, syncLabel);
                }}
                onMouseLeave={hideTooltip}
                onFocus={(e) => showTooltipForEl(e.currentTarget, `${displayName} · Đồng bộ Cloud`)}
                onBlur={hideTooltip}
                aria-label={`${displayName} — Đồng bộ Cloud`}
                className="relative flex h-10 w-10 items-center justify-center rounded-full border border-indigo-400/50 bg-gradient-to-br from-blue-600 to-violet-600 text-sm font-extrabold text-white shadow-sm hover:brightness-110 active:scale-95 transition-all duration-200"
              >
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={displayName}
                    className="h-full w-full rounded-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  initials
                )}
                <span
                  className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full ring-2 ring-white dark:ring-[#111827] ${
                    syncStatus === 'error'
                      ? 'bg-amber-400'
                      : syncStatus === 'syncing'
                      ? 'bg-cyan-400 animate-pulse'
                      : 'bg-emerald-400'
                  }`}
                />
              </button>

              <button
                type="button"
                onClick={() => {
                  hideTooltip();
                  signOutAndClear();
                }}
                onMouseEnter={(e) => {
                  setFlyout(null);
                  showTooltipForEl(e.currentTarget, 'Đăng xuất');
                }}
                onMouseLeave={hideTooltip}
                onFocus={(e) => showTooltipForEl(e.currentTarget, 'Đăng xuất')}
                onBlur={hideTooltip}
                aria-label="Đăng xuất"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 hover:text-rose-600 dark:hover:text-rose-300 active:scale-95 transition-all duration-200"
              >
                <LogOut className="h-[18px] w-[18px]" />
              </button>
            </>
          ) : (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-3 space-y-2.5 shadow-sm dark:shadow-none">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-indigo-400/40 bg-gradient-to-br from-blue-600 to-violet-600 text-xs font-extrabold text-white overflow-hidden">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={displayName}
                      className="h-full w-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    initials
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                    {displayName}
                  </p>
                  <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                    {user.email}
                  </p>
                </div>
              </div>

              {/* Sync Status Badge */}
              <div
                title={syncError || undefined}
                className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold ${
                  syncStatus === 'syncing'
                    ? 'border-cyan-300 dark:border-cyan-500/35 bg-cyan-50 dark:bg-cyan-500/10 text-cyan-800 dark:text-cyan-300'
                    : syncStatus === 'error'
                    ? 'border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-300'
                    : 'border-emerald-300 dark:border-emerald-500/35 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                }`}
              >
                {syncStatus === 'syncing' ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 animate-spin shrink-0" />
                    <span className="truncate">Đang lưu lên Cloud...</span>
                  </>
                ) : syncStatus === 'error' ? (
                  <>
                    <CloudAlert className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">Lỗi mạng / Chưa đồng bộ</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">☁ Đã đồng bộ Cloud</span>
                  </>
                )}
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  disabled={syncStatus === 'syncing'}
                  onClick={() => syncNow()}
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 disabled:opacity-50 py-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-200 transition"
                >
                  <RefreshCw className={`h-3 w-3 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                  Đồng bộ ngay
                </button>
                <button
                  type="button"
                  onClick={() => signOutAndClear()}
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/70 hover:border-rose-300 dark:hover:border-rose-500/40 hover:text-rose-600 dark:hover:text-rose-300 py-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400 transition"
                >
                  <LogOut className="h-3 w-3" />
                  Đăng xuất
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  // Portal: Floating Tooltip (never clipped by overflow-y-auto)
  const tooltipPortal =
    collapsed && tooltip
      ? createPortal(
          <div
            role="tooltip"
            style={{ top: `${tooltip.top}px`, left: `${tooltip.left}px` }}
            className="pointer-events-none fixed z-[80] -translate-y-1/2 flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-white dark:text-slate-900 shadow-lg ring-1 ring-black/10 dark:ring-white/20 whitespace-nowrap"
          >
            <span>{tooltip.label}</span>
            {tooltip.badge !== undefined && (
              <span className="rounded-full bg-indigo-500/30 dark:bg-indigo-600/15 px-1.5 py-0.5 text-[10px] font-bold text-indigo-200 dark:text-indigo-700">
                {tooltip.badge}
              </span>
            )}
          </div>,
          document.body
        )
      : null;

  // Portal: Floating Flyout Submenu for TOEIC / IELTS when Collapsed
  const flyoutMeta =
    flyout?.groupId === 'toeic'
      ? {
          label: 'Luyện thi TOEIC',
          sublabel: 'ETS 24–26 • Listening & Reading',
          badge: 'ETS',
          icon: Trophy,
          accentClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-300',
          items: toeicSubItems,
          onExpandAndOpen: () => {
            setToeicOpen(true);
            setFlyout(null);
            onToggleCollapse();
          },
        }
      : flyout?.groupId === 'ielts'
      ? {
          label: 'Luyện thi IELTS',
          sublabel: 'Academic • Cambridge & Actual',
          badge: 'Mới',
          icon: GraduationCap,
          accentClass: 'bg-violet-500/15 text-violet-600 dark:text-violet-300',
          items: ieltsSubItems,
          onExpandAndOpen: () => {
            setIeltsOpen(true);
            setFlyout(null);
            onToggleCollapse();
          },
        }
      : null;

  const flyoutPortal =
    collapsed && flyout && flyoutMeta
      ? createPortal(
          (() => {
            const FlyoutIcon = flyoutMeta.icon;
            const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
            const estH = flyoutMeta.items.length * 56 + 76;
            const clampedTop = Math.max(12, Math.min(flyout.top, vh - estH - 12));

            return (
              <div
                ref={flyoutRef}
                role="menu"
                onMouseEnter={cancelFlyoutClose}
                onMouseLeave={scheduleFlyoutClose}
                style={{ top: `${clampedTop}px`, left: `${flyout.left}px` }}
                className="fixed z-[80] w-72 max-h-[calc(100dvh-24px)] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-700/90 bg-white dark:bg-[#131C31] shadow-2xl overflow-hidden animate-fade-up"
              >
                <div className="shrink-0 flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#0F172A]/90 px-3.5 py-2.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <div
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${flyoutMeta.accentClass}`}
                    >
                      <FlyoutIcon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                          {flyoutMeta.label}
                        </span>
                        <span className="shrink-0 rounded-full bg-indigo-500/15 px-1.5 py-0.5 text-[9.5px] font-extrabold text-indigo-700 dark:text-indigo-200">
                          {flyoutMeta.badge}
                        </span>
                      </div>
                      <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                        {flyoutMeta.sublabel}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={flyoutMeta.onExpandAndOpen}
                    title="Mở rộng thanh bên"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-200/80 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition"
                  >
                    <PanelLeftOpen className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto p-2 space-y-1">
                  {flyoutMeta.items.map((sub) => {
                    const SubIcon = sub.icon;
                    return (
                      <NavLink
                        key={sub.to}
                        to={sub.to}
                        end={sub.end}
                        onClick={() => setFlyout(null)}
                        className={({ isActive }) => {
                          const active = sub.customIsActive
                            ? sub.customIsActive(pathname)
                            : isActive;
                          return `group flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition ${
                            active
                              ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-100 font-semibold'
                              : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800/75'
                          }`;
                        }}
                      >
                        {({ isActive }) => {
                          const active = sub.customIsActive
                            ? sub.customIsActive(pathname)
                            : isActive;
                          return (
                            <>
                              <SubIcon
                                className={`h-4 w-4 shrink-0 ${
                                  active
                                    ? 'text-indigo-600 dark:text-indigo-300'
                                    : 'text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200'
                                }`}
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-1.5">
                                  <span className="truncate text-xs font-semibold">
                                    {sub.label}
                                  </span>
                                  {sub.badge !== undefined && (
                                    <span className="shrink-0 rounded-full bg-indigo-100 dark:bg-indigo-500/25 px-1.5 py-0.5 text-[9.5px] font-bold text-indigo-700 dark:text-indigo-200">
                                      {sub.badge}
                                    </span>
                                  )}
                                </div>
                                <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                                  {sub.sublabel}
                                </p>
                              </div>
                            </>
                          );
                        }}
                      </NavLink>
                    );
                  })}
                </div>
              </div>
            );
          })(),
          document.body
        )
      : null;

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-[width] duration-200 ease-out ${
          collapsed ? 'w-[68px]' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-[100dvh]">{renderContent(false)}</div>
      </aside>

      {/* Mobile Slide-over Drawer (100dvh prevents address-bar clipping) */}
      <div
        className={`fixed inset-0 z-50 flex lg:hidden transition-opacity duration-200 ${
          mobileOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        aria-hidden={!mobileOpen}
      >
        <div
          className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm"
          onClick={onCloseMobile}
        />
        <div
          className={`relative z-10 w-72 max-w-[85vw] h-[100dvh] shadow-2xl transition-transform duration-200 ease-out ${
            mobileOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {renderContent(true)}
        </div>
      </div>

      {tooltipPortal}
      {flyoutPortal}
    </>
  );
};
