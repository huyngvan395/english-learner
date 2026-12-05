import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { NavLink, useLocation } from 'react-router-dom';
import {
  BarChart3,
  BookMarked,
  BookOpen,
  BookmarkCheck,
  Cloud,
  CloudAlert,
  Compass,
  FileText,
  Film,
  Gift,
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
  Settings,
  Store,
  Swords,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from './BrandLogo';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItemDef {
  to: string;
  label: string;
  icon: React.FC<{ className?: string }>;
  count?: number;
  end?: boolean;
  customIsActive?: (path: string) => boolean;
}

interface NavGroupDef {
  id: string;
  title: string;
  items: NavItemDef[];
}

interface TooltipState {
  label: string;
  top: number;
  left: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) => {
  const { vocabProgress, notes, wrongQuestions, syncNow, signOutAndClear } = useApp();
  const { user, userProfile, syncStatus, openAuthModal } = useAuth();
  const { pathname } = useLocation();

  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  const showTooltipForEl = useCallback((el: HTMLElement | null, label: string) => {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setTooltip({
      label,
      top: rect.top + rect.height / 2,
      left: rect.right + 10,
    });
  }, []);

  const hideTooltip = useCallback(() => setTooltip(null), []);

  useEffect(() => {
    setTooltip(null);
    if (mobileOpen) onCloseMobile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useEffect(() => {
    if (!collapsed) setTooltip(null);
  }, [collapsed]);

  useBodyScrollLock(mobileOpen);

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

  const navGroups: NavGroupDef[] = [
    {
      id: 'core',
      title: 'Học tập',
      items: [
        { to: '/vocabulary', label: 'Từ vựng', icon: BookOpen },
        { to: '/grammar', label: 'Ngữ pháp', icon: BookMarked },
        { to: '/videos', label: 'Video luyện tập', icon: Film },
        {
          to: '/writing',
          label: 'Luyện viết',
          icon: PenTool,
          customIsActive: (p) => p.startsWith('/writing') && !p.startsWith('/writing/ielts'),
        },
        {
          to: '/community',
          label: 'Cộng đồng',
          icon: Users,
          customIsActive: (p) =>
            (p.startsWith('/community') && !p.startsWith('/community/battle')) ||
            p.startsWith('/profile/') ||
            p.startsWith('/messages'),
        },
        {
          to: '/community/battle',
          label: 'Đấu từ vựng 1vs1',
          icon: Swords,
          customIsActive: (p) => p.startsWith('/community/battle') || p.startsWith('/vocab-battle'),
        },
      ],
    },
    {
      id: 'toeic',
      title: 'Luyện thi TOEIC',
      items: [
        {
          to: '/tests',
          label: 'Kho đề TOEIC',
          icon: Trophy,
          count: wrongQuestions.length > 0 ? wrongQuestions.length : undefined,
        },
        { to: '/listening', label: 'TOEIC Listening', icon: Headphones },
        { to: '/reading', label: 'TOEIC Reading', icon: FileText },
      ],
    },
    {
      id: 'ielts',
      title: 'Luyện thi IELTS',
      items: [
        { to: '/ielts', label: 'Tổng quan IELTS', icon: Compass, end: true },
        { to: '/ielts/practice', label: 'Luyện dạng bài', icon: Layers },
        { to: '/ielts/tests', label: 'Kho đề IELTS', icon: Library },
        { to: '/ielts/reading', label: 'IELTS Reading', icon: FileText },
        { to: '/ielts/listening', label: 'IELTS Listening', icon: Headphones },
        { to: '/writing/ielts', label: 'IELTS Writing', icon: GraduationCap },
        { to: '/ielts/speaking', label: 'IELTS Speaking', icon: Mic },
      ],
    },
    {
      id: 'personal',
      title: 'Cá nhân',
      items: [
        {
          to: '/my-vocabulary',
          label: 'Từ vựng của tôi',
          icon: BookmarkCheck,
          count: savedCount > 0 ? savedCount : undefined,
        },
        {
          to: '/notes',
          label: 'Ghi chú',
          icon: NotebookPen,
          count: notes.length > 0 ? notes.length : undefined,
        },
        {
          to: '/quests',
          label: 'Nhiệm vụ & Túi đồ',
          icon: Gift,
          customIsActive: (p) => p.startsWith('/quests') || p.startsWith('/inventory'),
        },
        {
          to: '/shop',
          label: 'Cửa hàng & 3D',
          icon: Store,
          customIsActive: (p) => p.startsWith('/shop'),
        },
        { to: '/stats', label: 'Thống kê', icon: BarChart3 },
      ],
    },
  ];

  const renderExpandedItem = (item: NavItemDef) => {
    const Icon = item.icon;
    return (
      <NavLink
        key={item.to}
        to={item.to}
        end={item.end}
        onClick={onCloseMobile}
        data-sidebar-nav-item="true"
        className={({ isActive }) => {
          const active = item.customIsActive ? item.customIsActive(pathname) : isActive;
          return `group flex w-full items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] leading-tight transition-colors ${
            active
              ? 'bg-blue-50/90 dark:bg-blue-500/15 text-blue-700 dark:text-blue-400 font-semibold'
              : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-[#1A1D24] hover:text-zinc-950 dark:hover:text-zinc-100 font-medium'
          }`;
        }}
      >
        {({ isActive }) => {
          const active = item.customIsActive ? item.customIsActive(pathname) : isActive;
          return (
            <>
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active
                      ? 'text-blue-600 dark:text-blue-400'
                      : 'text-zinc-400 dark:text-zinc-500 group-hover:text-zinc-700 dark:group-hover:text-zinc-300'
                  }`}
                />
                <span className="whitespace-nowrap">{item.label}</span>
              </span>
              {item.count !== undefined && (
                <span className="text-[11px] font-medium tabular-nums text-zinc-400 dark:text-zinc-500 shrink-0">
                  {item.count}
                </span>
              )}
            </>
          );
        }}
      </NavLink>
    );
  };

  const renderCollapsedItem = (item: NavItemDef) => {
    const Icon = item.icon;
    return (
      <NavLink
        key={item.to}
        to={item.to}
        end={item.end}
        onClick={onCloseMobile}
        onMouseEnter={(e) => showTooltipForEl(e.currentTarget, item.label)}
        onMouseLeave={hideTooltip}
        onFocus={(e) => showTooltipForEl(e.currentTarget, item.label)}
        onBlur={hideTooltip}
        aria-label={item.label}
        className={({ isActive }) => {
          const active = item.customIsActive ? item.customIsActive(pathname) : isActive;
          return `flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors ${
            active
              ? 'bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400'
              : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-[#1A1D24] hover:text-zinc-900 dark:hover:text-zinc-100'
          }`;
        }}
      >
        <Icon className="h-[18px] w-[18px]" />
      </NavLink>
    );
  };

  const renderContent = (isMobile: boolean) => {
    const isCollapsed = !isMobile && collapsed;

    return (
      <div className="flex h-full flex-col bg-[var(--g-surface)] border-r border-[var(--border)]">
        {/* Brand Header */}
        <div
          className={`flex h-14 shrink-0 items-center border-b border-[var(--border)] ${
            isCollapsed ? 'justify-center px-0' : 'justify-between px-4'
          }`}
        >
          {isCollapsed ? (
            <button
              type="button"
              onClick={() => {
                hideTooltip();
                onToggleCollapse();
              }}
              onMouseEnter={(e) => showTooltipForEl(e.currentTarget, 'Mở thanh điều hướng')}
              onMouseLeave={hideTooltip}
              aria-label="Mở thanh điều hướng"
              className="group relative flex h-9 w-9 items-center justify-center rounded-lg hover:bg-zinc-100 dark:hover:bg-[#1A1D24] transition-colors"
            >
              <span className="transition-opacity group-hover:opacity-0">
                <BrandLogo className="h-7 w-7" />
              </span>
              <PanelLeftOpen className="absolute h-4 w-4 text-zinc-700 dark:text-zinc-200 opacity-0 transition-opacity group-hover:opacity-100" />
            </button>
          ) : (
            <>
              <div className="flex items-center gap-2.5 min-w-0">
                <BrandLogo className="h-7 w-7" />
                <span className="text-sm font-bold tracking-tight text-zinc-950 dark:text-zinc-50 whitespace-nowrap">
                  English Mastery
                </span>
              </div>

              {isMobile ? (
                <button
                  type="button"
                  onClick={onCloseMobile}
                  aria-label="Đóng menu"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-[#1A1D24] hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onToggleCollapse}
                  aria-label="Thu gọn thanh điều hướng"
                  title="Thu gọn thanh điều hướng"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 dark:hover:bg-[#1A1D24] hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
                >
                  <PanelLeftClose className="h-4 w-4" />
                </button>
              )}
            </>
          )}
        </div>

        {/* Navigation List */}
        {isCollapsed ? (
          <nav
            onScroll={hideTooltip}
            className="flex-1 min-h-0 overflow-y-auto overscroll-contain overflow-x-hidden py-3 flex flex-col items-center gap-1"
          >
            {navGroups.map((group, gIdx) => (
              <React.Fragment key={group.id}>
                {gIdx > 0 && <div className="w-6 h-px bg-[var(--border)] my-1.5 shrink-0" />}
                {group.items.map((item) => renderCollapsedItem(item))}
              </React.Fragment>
            ))}
          </nav>
        ) : (
          <nav className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y px-3 py-3 space-y-4">
            {navGroups.map((group) => (
              <div key={group.id} className="space-y-0.5">
                <p className="px-2.5 pb-1 text-[11px] font-semibold text-zinc-400 dark:text-zinc-500">
                  {group.title}
                </p>
                {group.items.map((item) => renderExpandedItem(item))}
              </div>
            ))}
          </nav>
        )}

        {/* Minimal Account / Cloud Sync Footer */}
        <div
          className={`shrink-0 pb-safe border-t border-[var(--border)] ${
            isCollapsed ? 'py-2.5 flex flex-col items-center gap-1.5' : 'px-3 py-2.5'
          }`}
        >
          {!user ? (
            isCollapsed ? (
              <div className="flex flex-col items-center gap-1.5">
                <NavLink
                  to="/settings"
                  onClick={() => {
                    hideTooltip();
                    onCloseMobile();
                  }}
                  onMouseEnter={(e) => showTooltipForEl(e.currentTarget, 'Cài đặt')}
                  onMouseLeave={hideTooltip}
                  aria-label="Cài đặt"
                  className={({ isActive }) =>
                    `flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
                      isActive
                        ? 'bg-blue-600/15 text-blue-600 dark:text-blue-400'
                        : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-[#1A1D24] hover:text-zinc-900 dark:hover:text-zinc-100'
                    }`
                  }
                >
                  <Settings className="h-4 w-4" />
                </NavLink>
                <button
                  type="button"
                  onClick={() => {
                    hideTooltip();
                    openAuthModal('signin');
                  }}
                  onMouseEnter={(e) => showTooltipForEl(e.currentTarget, 'Đăng nhập · Đồng bộ')}
                  onMouseLeave={hideTooltip}
                  aria-label="Đăng nhập"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-[#1A1D24] hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
                >
                  <LogIn className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onCloseMobile();
                    openAuthModal('signin');
                  }}
                  className="flex flex-1 min-w-0 items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-[#1A1D24] transition-colors"
                >
                  <Cloud className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                  <span className="truncate">Đăng nhập · Đồng bộ</span>
                </button>
                <NavLink
                  to="/settings"
                  onClick={onCloseMobile}
                  aria-label="Cài đặt"
                  title="Cài đặt"
                  data-sidebar-settings-link="true"
                  className={({ isActive }) =>
                    `flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                      isActive
                        ? 'border-blue-500/40 bg-blue-600/12 text-blue-600 dark:text-blue-400'
                        : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-[#1A1D24] hover:text-zinc-900 dark:hover:text-zinc-100'
                    }`
                  }
                >
                  <Settings className="h-4 w-4" />
                </NavLink>
              </div>
            )
          ) : isCollapsed ? (
            <div className="flex flex-col items-center gap-1.5">
              <NavLink
                to="/settings"
                onClick={() => {
                  hideTooltip();
                  onCloseMobile();
                }}
                onMouseEnter={(e) => showTooltipForEl(e.currentTarget, 'Cài đặt')}
                onMouseLeave={hideTooltip}
                aria-label="Cài đặt"
                className={({ isActive }) =>
                  `flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
                    isActive
                      ? 'bg-blue-600/15 text-blue-600 dark:text-blue-400'
                      : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-[#1A1D24] hover:text-zinc-900 dark:hover:text-zinc-100'
                  }`
                }
              >
                <Settings className="h-4 w-4" />
              </NavLink>
              <button
                type="button"
                onClick={() => syncNow()}
                onMouseEnter={(e) => showTooltipForEl(e.currentTarget, `${displayName} · Đồng bộ`)}
                onMouseLeave={hideTooltip}
                aria-label={`${displayName} — Đồng bộ`}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white"
              >
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={displayName}
                    className="h-full w-full rounded-full object-cover"
                  />
                ) : (
                  initials
                )}
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-1.5 px-1 py-1">
              <NavLink
                to={`/profile/${user.id}`}
                onClick={onCloseMobile}
                className="flex items-center gap-2 min-w-0 flex-1 rounded-lg px-1 py-0.5 hover:bg-zinc-100 dark:hover:bg-[#1A1D24] transition-colors"
              >
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white overflow-hidden">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt={displayName} className="h-full w-full object-cover" />
                  ) : (
                    initials
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    {displayName}
                  </p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    {syncStatus === 'syncing'
                      ? 'Đang đồng bộ...'
                      : syncStatus === 'error'
                      ? 'Lỗi đồng bộ'
                      : 'Đã đồng bộ'}
                  </p>
                </div>
              </NavLink>
              <div className="flex items-center gap-0.5 shrink-0">
                <NavLink
                  to="/settings"
                  onClick={onCloseMobile}
                  aria-label="Cài đặt"
                  title="Cài đặt"
                  data-sidebar-settings-link="true"
                  className={({ isActive }) =>
                    `flex h-7 w-7 items-center justify-center rounded-md transition-colors ${
                      isActive
                        ? 'bg-blue-600/15 text-blue-600 dark:text-blue-400'
                        : 'text-zinc-500 hover:bg-zinc-100 dark:hover:bg-[#1A1D24] hover:text-zinc-900 dark:hover:text-zinc-100'
                    }`
                  }
                >
                  <Settings className="h-3.5 w-3.5" />
                </NavLink>
                <button
                  type="button"
                  onClick={() => syncNow()}
                  aria-label="Đồng bộ ngay"
                  title="Đồng bộ ngay"
                  className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-100 dark:hover:bg-[#1A1D24] hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
                >
                  {syncStatus === 'error' ? (
                    <CloudAlert className="h-3.5 w-3.5 text-rose-500" />
                  ) : (
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`}
                    />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => signOutAndClear()}
                  aria-label="Đăng xuất"
                  title="Đăng xuất"
                  className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-100 dark:hover:bg-[#1A1D24] hover:text-rose-600 transition-colors"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Permanently Fixed Sidebar */}
      <aside
        data-desktop-sidebar="true"
        className={`hidden lg:flex fixed top-0 left-0 z-30 h-[100dvh] flex-col shrink-0 transition-[width] duration-200 ${
          collapsed ? 'w-16' : 'w-60'
        }`}
      >
        {renderContent(false)}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div
          data-mobile-sidebar-backdrop="true"
          className="lg:hidden fixed inset-0 z-50 flex bg-zinc-950/55 backdrop-blur-[2px] overscroll-none"
          onClick={onCloseMobile}
        >
          <div className="w-64 max-w-[82vw] h-full overscroll-contain" onClick={(e) => e.stopPropagation()}>
            {renderContent(true)}
          </div>
        </div>
      )}

      {/* Collapsed Hover Tooltip */}
      {collapsed &&
        tooltip &&
        createPortal(
          <div
            style={{ top: tooltip.top, left: tooltip.left }}
            className="pointer-events-none fixed z-[80] -translate-y-1/2 rounded-lg border border-[var(--border)] bg-[var(--g-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink)] shadow-md whitespace-nowrap"
          >
            {tooltip.label}
          </div>,
          document.body
        )}
    </>
  );
};
