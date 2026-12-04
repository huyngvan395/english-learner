import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  Heart,
  Loader2,
  MessageSquare,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { CommunityNotification, formatRelativeTimeVi } from '../../types/community';
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../services/communityService';

export const NotificationBell: React.FC = () => {
  const { user, openAuthModal } = useAuth();
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notifications, setNotifications] = useState<CommunityNotification[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const loadNotifications = useCallback(async () => {
    if (!user) {
      setNotifications([]);
      return;
    }
    setLoading(true);
    const res = await fetchNotifications(user.id, 20);
    setNotifications(res.notifications);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    if (!open) return;
    if (user) void loadNotifications();

    const onMouseDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onMouseDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, user, loadNotifications]);

  const handleMarkAllRead = async () => {
    if (!user || unreadCount === 0) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    await markAllNotificationsRead(user.id);
  };

  const handleClickItem = async (item: CommunityNotification) => {
    if (user && !item.is_read) {
      setNotifications((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, is_read: true } : n))
      );
      void markNotificationRead(item.id, user.id);
    }
    setOpen(false);
    if (item.type === 'follow' && item.actor_id) {
      navigate(`/profile/${item.actor_id}`);
    } else {
      navigate('/community');
    }
  };

  const renderIcon = (type: CommunityNotification['type']) => {
    switch (type) {
      case 'like':
        return <Heart className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />;
      case 'follow':
        return <UserPlus className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />;
      case 'accepted':
        return <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />;
      default:
        return <MessageSquare className="h-3.5 w-3.5 text-zinc-600 dark:text-zinc-300" />;
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Thông báo cộng đồng"
        aria-expanded={open}
        title="Thông báo"
        className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--g-surface)] text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-[#1A1D24] transition-colors"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold tabular-nums text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Danh sách thông báo"
          className="fixed right-3 top-[60px] md:absolute md:right-0 md:top-11 z-50 w-80 max-w-[calc(100vw-24px)] rounded-xl border border-[var(--border)] bg-[var(--g-surface)] shadow-xl overflow-hidden"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] px-3.5 py-2.5">
            <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">Thông báo</span>
            {user && unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void handleMarkAllRead()}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Đánh dấu đã đọc
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto">
            {!user ? (
              <div className="p-4 text-center space-y-2.5">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Đăng nhập để nhận thông báo khi có người trả lời, thích bài viết hoặc theo dõi bạn.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    openAuthModal('signin');
                  }}
                  className="inline-flex items-center justify-center rounded-lg bg-blue-600 hover:bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white transition"
                >
                  Đăng nhập
                </button>
              </div>
            ) : loading && notifications.length === 0 ? (
              <div className="py-8 flex justify-center">
                <Loader2 className="h-4 w-4 animate-spin text-zinc-400" />
              </div>
            ) : notifications.length === 0 ? (
              <div className="p-5 text-center space-y-1.5">
                <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Chưa có thông báo mới
                </p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  Tương tác trong Cộng đồng để cập nhật câu trả lời và bạn học mới.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--border)]">
                {notifications.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => void handleClickItem(item)}
                    className={`w-full flex items-start gap-2.5 px-3.5 py-3 text-left transition hover:bg-zinc-50 dark:hover:bg-[#1A1D24] ${
                      !item.is_read ? 'bg-blue-50/40 dark:bg-blue-500/10' : ''
                    }`}
                  >
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
                      {renderIcon(item.type)}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs leading-snug text-zinc-800 dark:text-zinc-200">
                        {item.message}
                      </p>
                      <p className="mt-1 text-[11px] text-zinc-400">
                        {formatRelativeTimeVi(item.created_at)}
                      </p>
                    </div>
                    {!item.is_read && (
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-blue-600" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-[var(--border)] bg-zinc-50/70 dark:bg-[#0D1016] px-3.5 py-2 text-center">
            <Link
              to="/community"
              onClick={() => setOpen(false)}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              Mở Cộng đồng học tập
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};
