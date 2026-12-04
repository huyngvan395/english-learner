import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Info,
  Loader2,
  MessageCircle,
  Search,
  Send,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import {
  DirectConversation,
  DirectMessage,
  formatRelativeTimeVi,
} from '../../types/community';
import {
  fetchDirectConversations,
  fetchDirectMessages,
  getOrCreateDirectConversation,
  markDirectConversationRead,
  sendDirectMessage,
} from '../../services/communityPhase2Service';
import { CommunityAvatar } from './CommunityAvatar';
import { CommunitySubNav } from './CommunitySubNav';

export const DirectMessagesPage: React.FC = () => {
  const { user, openAuthModal } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const targetUserId = searchParams.get('to');

  const [conversations, setConversations] = useState<DirectConversation[]>([]);
  const [loadingConvs, setLoadingConvs] = useState(true);
  const [isPreviewMode, setIsPreviewMode] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);

  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const viewerId = user?.id || 'preview-viewer';

  const loadConversations = useCallback(async () => {
    setLoadingConvs(true);
    const res = await fetchDirectConversations(viewerId);
    let list = res.conversations;
    setIsPreviewMode(res.isPreviewMode);

    if (targetUserId && user && targetUserId !== user.id) {
      const opened = await getOrCreateDirectConversation(user.id, targetUserId);
      if (opened.conversation) {
        if (!list.some((c) => c.id === opened.conversation!.id)) {
          list = [opened.conversation, ...list];
        }
        setActiveConvId(opened.conversation.id);
      }
      setSearchParams({}, { replace: true });
    } else if (!activeConvId && list.length > 0 && window.innerWidth >= 768) {
      setActiveConvId(list[0].id);
    }

    setConversations(list);
    setLoadingConvs(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewerId, targetUserId, user?.id]);

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConvId) || null,
    [conversations, activeConvId]
  );

  // Load messages + mark read when selecting a conversation
  useEffect(() => {
    if (!activeConvId) {
      setMessages([]);
      return;
    }
    let active = true;
    setLoadingMessages(true);
    setSendError(null);

    void fetchDirectMessages(activeConvId).then((list) => {
      if (!active) return;
      setMessages(list);
      setLoadingMessages(false);
    });

    if (user && !isPreviewMode) {
      void markDirectConversationRead(activeConvId, user.id).then(() => {
        if (!active) return;
        setConversations((prev) =>
          prev.map((c) => (c.id === activeConvId ? { ...c, unread_count: 0 } : c))
        );
      });
    } else {
      setConversations((prev) =>
        prev.map((c) => (c.id === activeConvId ? { ...c, unread_count: 0 } : c))
      );
    }

    return () => {
      active = false;
    };
  }, [activeConvId, user, isPreviewMode]);

  // Realtime Postgres Changes subscription for direct_messages
  useEffect(() => {
    if (!user || isPreviewMode || !supabase) return;

    const channel = supabase
      .channel(`direct-messages:${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'direct_messages',
        },
        (payload) => {
          const row = payload.new as Record<string, unknown>;
          const convId = String(row.conversation_id || '');
          const incoming: DirectMessage = {
            id: String(row.id),
            conversation_id: convId,
            sender_id: String(row.sender_id),
            content: String(row.content || ''),
            is_read: Boolean(row.is_read),
            created_at: String(row.created_at || new Date().toISOString()),
          };

          if (convId === activeConvId) {
            setMessages((prev) =>
              prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]
            );
            if (incoming.sender_id !== user.id) {
              void markDirectConversationRead(convId, user.id);
            }
          }

          setConversations((prev) => {
            const exists = prev.some((c) => c.id === convId);
            if (!exists) {
              void loadConversations();
              return prev;
            }
            const updated = prev.map((c) => {
              if (c.id !== convId) return c;
              const addUnread =
                incoming.sender_id !== user.id && convId !== activeConvId ? 1 : 0;
              return {
                ...c,
                last_message_text: incoming.content,
                last_message_at: incoming.created_at,
                unread_count: (c.unread_count || 0) + addUnread,
              };
            });
            return updated.sort(
              (a, b) =>
                new Date(b.last_message_at).getTime() - new Date(a.last_message_at).getTime()
            );
          });
        }
      )
      .subscribe();

    return () => {
      void supabase?.removeChannel(channel);
    };
  }, [user, isPreviewMode, activeConvId, loadConversations]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activeConvId]);

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        (c.other_user?.display_name || '').toLowerCase().includes(q) ||
        (c.last_message_text || '').toLowerCase().includes(q)
    );
  }, [conversations, searchQuery]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConvId) return;
    const text = draft.trim();
    if (!text) return;

    if (!user) {
      openAuthModal('signin');
      return;
    }

    setSending(true);
    setSendError(null);
    const res = await sendDirectMessage({
      conversationId: activeConvId,
      senderId: user.id,
      content: text,
    });
    setSending(false);

    if (res.error || !res.message) {
      setSendError(res.error || 'Không thể gửi tin nhắn.');
      return;
    }

    setMessages((prev) =>
      prev.some((m) => m.id === res.message!.id) ? prev : [...prev, res.message!]
    );
    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConvId
          ? {
              ...c,
              last_message_text: res.message!.content,
              last_message_at: res.message!.created_at,
            }
          : c
      )
    );
    setDraft('');
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-12">
      <header className="space-y-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            Tin nhắn trực tiếp
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Trao đổi 1-1 cùng bạn học về lịch chữa đề, tài liệu và mục tiêu TOEIC / IELTS.
          </p>
        </div>
        <CommunitySubNav />
      </header>

      {isPreviewMode && (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#111318] px-4 py-3 flex items-start gap-2.5 text-xs text-zinc-600 dark:text-zinc-400">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-blue-600 dark:text-blue-400" />
          <p className="leading-relaxed">
            Đang hiển thị hội thoại minh họa. Chạy file{' '}
            <code className="rounded bg-zinc-200/70 dark:bg-zinc-800 px-1.5 py-0.5 font-mono text-[11px] text-zinc-800 dark:text-zinc-200">
              supabase/schema.sql
            </code>{' '}
            và đăng nhập tài khoản để nhắn tin 1-1 realtime bảo mật theo RLS.
          </p>
        </div>
      )}

      {!user && !isPreviewMode ? (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111318] p-10 text-center space-y-3">
          <MessageCircle className="h-7 w-7 mx-auto text-zinc-400" />
          <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
            Đăng nhập để sử dụng Tin nhắn 1-1
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-sm mx-auto">
            Tin nhắn cá nhân được bảo vệ bằng Row Level Security — chỉ bạn và người nhận mới có quyền đọc.
          </p>
          <button
            type="button"
            onClick={() => openAuthModal('signin')}
            className="rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition"
          >
            Đăng nhập ngay
          </button>
        </div>
      ) : (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111318] overflow-hidden grid grid-cols-1 md:grid-cols-12 h-[600px]">
          {/* Left Column: Conversation List */}
          <aside
            className={`md:col-span-4 border-r border-zinc-200 dark:border-zinc-800 flex flex-col min-h-0 ${
              activeConvId ? 'hidden md:flex' : 'flex'
            }`}
          >
            <div className="shrink-0 p-3 border-b border-zinc-200 dark:border-zinc-800">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm kiếm hội thoại..."
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0D1016] pl-8 pr-3 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800/80">
              {loadingConvs ? (
                <div className="py-10 flex justify-center">
                  <Loader2 className="h-4 w-4 animate-spin text-zinc-400" />
                </div>
              ) : filteredConversations.length === 0 ? (
                <div className="p-6 text-center space-y-2">
                  <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Chưa có cuộc trò chuyện nào
                  </p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Vào hồ sơ của một bạn học trong Cộng đồng rồi bấm <b>Nhắn tin</b> để bắt đầu.
                  </p>
                </div>
              ) : (
                filteredConversations.map((conv) => {
                  const active = conv.id === activeConvId;
                  return (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => setActiveConvId(conv.id)}
                      className={`w-full flex items-center gap-3 px-3.5 py-3 text-left transition ${
                        active
                          ? 'bg-blue-50/70 dark:bg-blue-500/15'
                          : 'hover:bg-zinc-50 dark:hover:bg-zinc-900/60'
                      }`}
                    >
                      <CommunityAvatar
                        name={conv.other_user?.display_name}
                        avatarUrl={conv.other_user?.avatar_url}
                        size="sm"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                            {conv.other_user?.display_name || 'Học viên TOEIC'}
                          </span>
                          <span className="text-[10px] text-zinc-400 shrink-0">
                            {formatRelativeTimeVi(conv.last_message_at)}
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center justify-between gap-2">
                          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                            {conv.last_message_text || 'Bắt đầu cuộc trò chuyện...'}
                          </p>
                          {(conv.unread_count || 0) > 0 && (
                            <span className="shrink-0 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white tabular-nums">
                              {conv.unread_count}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* Right Column: Active Chat Thread */}
          <section
            className={`md:col-span-8 flex flex-col min-h-0 ${
              activeConvId ? 'flex' : 'hidden md:flex'
            }`}
          >
            {activeConversation ? (
              <>
                <div className="shrink-0 flex items-center justify-between gap-3 border-b border-zinc-200 dark:border-zinc-800 px-4 py-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => setActiveConvId(null)}
                      aria-label="Quay lại danh sách hội thoại"
                      className="md:hidden flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <Link
                      to={`/profile/${activeConversation.other_user?.id || ''}`}
                      className="flex items-center gap-2.5 min-w-0 group"
                    >
                      <CommunityAvatar
                        name={activeConversation.other_user?.display_name}
                        avatarUrl={activeConversation.other_user?.avatar_url}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 truncate transition">
                          {activeConversation.other_user?.display_name || 'Học viên TOEIC'}
                        </p>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                          {activeConversation.other_user?.target_goal || 'TOEIC 750+'}
                        </p>
                      </div>
                    </Link>
                  </div>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4 space-y-3 bg-zinc-50/50 dark:bg-[#0B0D12]">
                  {loadingMessages ? (
                    <div className="py-12 flex justify-center">
                      <Loader2 className="h-4 w-4 animate-spin text-zinc-400" />
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="py-12 text-center text-xs text-zinc-500 dark:text-zinc-400">
                      Hãy gửi lời chào để bắt đầu trao đổi học tập!
                    </div>
                  ) : (
                    messages.map((m) => {
                      const isMine = m.sender_id === viewerId;
                      return (
                        <div
                          key={m.id}
                          className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                        >
                          <div
                            className={`max-w-[78%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed break-words ${
                              isMine
                                ? 'bg-blue-600 text-white rounded-br-md'
                                : 'border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111318] text-zinc-800 dark:text-zinc-200 rounded-bl-md'
                            }`}
                          >
                            {m.content}
                          </div>
                          <span className="mt-1 text-[10px] text-zinc-400 px-1">
                            {formatRelativeTimeVi(m.created_at)}
                          </span>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                <div className="shrink-0 border-t border-zinc-200 dark:border-zinc-800 p-3 bg-white dark:bg-[#111318] space-y-1.5">
                  {sendError && (
                    <p className="text-[11px] text-rose-600 dark:text-rose-400">{sendError}</p>
                  )}
                  <form onSubmit={handleSend} className="flex items-center gap-2">
                    <input
                      type="text"
                      maxLength={4000}
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder="Nhập tin nhắn..."
                      className="flex-1 min-w-0 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0D1016] px-3.5 py-2 text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:border-blue-500 focus:bg-white dark:focus:bg-[#111318] focus:outline-none transition"
                    />
                    <button
                      type="submit"
                      disabled={sending || !draft.trim()}
                      aria-label="Gửi tin nhắn"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-3.5 py-2 text-xs font-semibold text-white transition"
                    >
                      {sending ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Send className="h-3.5 w-3.5" />
                      )}
                      <span className="hidden sm:inline">Gửi</span>
                    </button>
                  </form>
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-2">
                <MessageCircle className="h-7 w-7 text-zinc-400" />
                <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                  Chọn một cuộc trò chuyện
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-xs">
                  Hoặc mở hồ sơ một thành viên trong Cộng đồng và bấm <b>Nhắn tin</b> để kết nối học cùng nhau.
                </p>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
