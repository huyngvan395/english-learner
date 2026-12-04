import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import {
  fetchTotalUnreadDirectMessages,
  isPhase2SchemaReady,
} from '../../services/communityPhase2Service';

export const MessagesTopbarButton: React.FC = () => {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      return;
    }

    let active = true;
    const refresh = async () => {
      const cnt = await fetchTotalUnreadDirectMessages(user.id);
      if (active) setUnreadCount(cnt);
    };
    void refresh();

    let channel: ReturnType<NonNullable<typeof supabase>['channel']> | null = null;
    void isPhase2SchemaReady().then((ready) => {
      if (!active || !ready || !supabase) return;
      channel = supabase
        .channel(`topbar-dm-badge:${user.id}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'direct_messages' },
          () => {
            void refresh();
          }
        )
        .subscribe();
    });

    return () => {
      active = false;
      if (channel && supabase) void supabase.removeChannel(channel);
    };
  }, [user, pathname]);

  const isActive = pathname.startsWith('/messages');

  return (
    <Link
      to="/messages"
      aria-label="Tin nhắn trực tiếp"
      title="Tin nhắn 1-1"
      className={`relative flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
        isActive
          ? 'border-blue-600 bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400'
          : 'border-[var(--border)] bg-[var(--g-surface)] text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-[#1A1D24]'
      }`}
    >
      <MessageCircle className="h-4 w-4" />
      {unreadCount > 0 && (
        <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold tabular-nums text-white">
          {unreadCount > 9 ? '9+' : unreadCount}
        </span>
      )}
    </Link>
  );
};
