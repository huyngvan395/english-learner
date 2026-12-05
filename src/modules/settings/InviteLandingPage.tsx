import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Loader2, UserPlus, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { acceptFriendInvite } from '../../services/settingsService';

export const InviteLandingPage: React.FC = () => {
  const { handle = '' } = useParams<{ handle: string }>();
  const [searchParams] = useSearchParams();
  const code = searchParams.get('code') || '';
  const navigate = useNavigate();
  const { user, openAuthModal } = useAuth();

  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState<string>('');
  const [inviterId, setInviterId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setStatus('loading');
    void acceptFriendInvite({ handle, code, currentUserId: user.id }).then((res) => {
      if (!active) return;
      if (res.ok) {
        setStatus('success');
        setInviterId(res.inviterId || null);
        setMessage(`Bạn đã kết nối thành công với ${res.inviterName || handle}!`);
      } else {
        setStatus('error');
        setMessage(res.error || 'Không thể xử lý liên kết mời.');
      }
    });
    return () => {
      active = false;
    };
  }, [user, handle, code]);

  return (
    <div className="mx-auto max-w-md py-12">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--g-surface)] p-6 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400">
          {status === 'loading' ? (
            <Loader2 className="h-6 w-6 animate-spin" />
          ) : status === 'success' ? (
            <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
          ) : status === 'error' ? (
            <AlertCircle className="h-6 w-6 text-rose-600 dark:text-rose-400" />
          ) : (
            <UserPlus className="h-6 w-6" />
          )}
        </div>

        <div className="space-y-1.5">
          <h1 className="text-lg font-bold text-[var(--ink)]">Lời mời kết bạn học tập</h1>
          <p className="text-sm text-[var(--ink-muted)]">
            {!user
              ? `Đăng nhập để kết bạn và theo dõi tiến độ học cùng ${handle || 'người bạn này'}.`
              : status === 'loading'
              ? 'Đang xác nhận liên kết mời...'
              : message}
          </p>
        </div>

        {!user ? (
          <button
            type="button"
            onClick={() => openAuthModal('signin')}
            className="w-full rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white dark:text-white transition"
          >
            Đăng nhập để kết bạn
          </button>
        ) : status === 'success' && inviterId ? (
          <button
            type="button"
            onClick={() => navigate(`/profile/${inviterId}`)}
            className="w-full rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white dark:text-white transition"
          >
            Xem hồ sơ bạn bè
          </button>
        ) : (
          <Link
            to="/community"
            className="inline-flex w-full items-center justify-center rounded-xl border border-[var(--border)] px-4 py-2.5 text-sm font-semibold text-[var(--ink)] hover:bg-[var(--g-hover)] transition"
          >
            Về Cộng đồng học tập
          </Link>
        )}
      </div>
    </div>
  );
};
