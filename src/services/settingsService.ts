import { supabase } from '../lib/supabase';

export const USERNAME_REGEX = /^[a-z0-9._]{3,20}$/;
export const USERNAME_COOLDOWN_DAYS = 30;

export interface AccountProfileDetails {
  id: string;
  display_name: string;
  avatar_url: string | null;
  bio?: string | null;
  bio_html?: string | null;
  username: string | null;
  username_updated_at: string | null;
  invite_code: string | null;
  target_goal: string | null;
  hide_from_leaderboard: boolean;
}

const LOCAL_BIO_KEY_PREFIX = 'tmh_profile_bio_html_v1_';

export function getLocalBioHtml(userId?: string | null): string {
  try {
    return localStorage.getItem(`${LOCAL_BIO_KEY_PREFIX}${userId || 'guest'}`) || '';
  } catch {
    return '';
  }
}

export function setLocalBioHtml(userId: string | null | undefined, html: string): void {
  try {
    localStorage.setItem(`${LOCAL_BIO_KEY_PREFIX}${userId || 'guest'}`, html);
  } catch {
    // Ignore storage quota
  }
}

export interface BlockedUserRow {
  blocked_id: string;
  created_at: string;
  profile?: {
    id: string;
    display_name: string;
    avatar_url: string | null;
    username?: string | null;
  };
}

function generateInviteCode(): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let code = '';
  const bytes = new Uint8Array(10);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
    for (let i = 0; i < bytes.length; i += 1) {
      code += chars[bytes[i] % chars.length];
    }
  } else {
    for (let i = 0; i < 10; i += 1) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
  }
  return code;
}

export function getLocalInviteCode(userId: string): string {
  const key = `tmh_invite_code_${userId}`;
  try {
    const existing = localStorage.getItem(key);
    if (existing) return existing;
    const next = generateInviteCode();
    localStorage.setItem(key, next);
    return next;
  } catch {
    return generateInviteCode();
  }
}

export function setLocalInviteCode(userId: string, code: string): void {
  try {
    localStorage.setItem(`tmh_invite_code_${userId}`, code);
  } catch {
    // Ignore
  }
}

export async function compressAvatarToWebp(file: File): Promise<Blob> {
  const img = new Image();
  const objectUrl = URL.createObjectURL(file);
  try {
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Không thể đọc tệp ảnh đại diện.'));
      img.src = objectUrl;
    });

    const size = 360;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Trình duyệt không hỗ trợ xử lý ảnh.');

    // Center-crop square avatar
    const minSide = Math.min(img.width, img.height);
    const sx = Math.round((img.width - minSide) / 2);
    const sy = Math.round((img.height - minSide) / 2);
    ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/webp', 0.85)
    );
    if (!blob) throw new Error('Không thể nén ảnh đại diện sang WebP.');
    return blob;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function fetchAccountProfileDetails(
  userId: string
): Promise<AccountProfileDetails | null> {
  if (!supabase || !userId) return null;
  try {
    const { data, error } = await supabase
      .from('user_profiles')
      .select(
        'id, display_name, avatar_url, bio, bio_html, username, username_updated_at, invite_code, target_goal, hide_from_leaderboard'
      )
      .eq('id', userId)
      .maybeSingle();

    if (error || !data) {
      // Fallback if new columns haven't been migrated yet
      const fallback = await supabase
        .from('user_profiles')
        .select('id, display_name, avatar_url, bio, target_goal')
        .eq('id', userId)
        .maybeSingle();
      if (!fallback.data) return null;
      return {
        id: fallback.data.id,
        display_name: fallback.data.display_name || 'Học viên',
        avatar_url: fallback.data.avatar_url || null,
        bio: fallback.data.bio || '',
        bio_html: getLocalBioHtml(userId) || null,
        username: null,
        username_updated_at: null,
        invite_code: getLocalInviteCode(userId),
        target_goal: fallback.data.target_goal || null,
        hide_from_leaderboard: false,
      };
    }

    return {
      id: data.id,
      display_name: data.display_name || 'Học viên',
      avatar_url: data.avatar_url || null,
      bio: data.bio || '',
      bio_html: data.bio_html || getLocalBioHtml(userId) || null,
      username: data.username || null,
      username_updated_at: data.username_updated_at || null,
      invite_code: data.invite_code || getLocalInviteCode(userId),
      target_goal: data.target_goal || null,
      hide_from_leaderboard: Boolean(data.hide_from_leaderboard),
    };
  } catch {
    return null;
  }
}

export async function uploadAndSaveAvatar(
  userId: string,
  file: File
): Promise<{ url: string | null; error: string | null }> {
  if (!supabase) return { url: null, error: 'Chưa cấu hình kết nối Supabase.' };
  if (!file.type.startsWith('image/')) {
    return { url: null, error: 'Vui lòng chọn tệp ảnh hợp lệ (JPG, PNG, WebP).' };
  }
  if (file.size > 5 * 1024 * 1024) {
    return { url: null, error: 'Ảnh vượt quá giới hạn 5MB.' };
  }

  try {
    const webpBlob = await compressAvatarToWebp(file);
    const path = `${userId}/avatar-${Date.now()}.webp`;
    const { error: uploadErr } = await supabase.storage
      .from('community-media')
      .upload(path, webpBlob, {
        contentType: 'image/webp',
        cacheControl: '31536000',
        upsert: true,
      });

    if (uploadErr) {
      return { url: null, error: uploadErr.message || 'Không thể tải ảnh đại diện lên.' };
    }

    const { data: pub } = supabase.storage.from('community-media').getPublicUrl(path);
    const avatarUrl = pub.publicUrl;

    await Promise.allSettled([
      supabase.from('user_profiles').update({ avatar_url: avatarUrl }).eq('id', userId),
      supabase.from('profiles').update({ avatar_url: avatarUrl }).eq('id', userId),
      supabase.auth.updateUser({ data: { avatar_url: avatarUrl } }),
    ]);

    return { url: avatarUrl, error: null };
  } catch (err) {
    return {
      url: null,
      error: err instanceof Error ? err.message : 'Lỗi xử lý ảnh đại diện.',
    };
  }
}

export async function updateDisplayName(
  userId: string,
  displayName: string
): Promise<{ ok: boolean; error?: string }> {
  const trimmed = displayName.trim();
  if (trimmed.length < 2 || trimmed.length > 50) {
    return { ok: false, error: 'Tên hiển thị cần từ 2 đến 50 ký tự.' };
  }
  if (!supabase) return { ok: false, error: 'Chưa cấu hình Supabase.' };

  const { error } = await supabase
    .from('user_profiles')
    .update({ display_name: trimmed })
    .eq('id', userId);
  if (error) return { ok: false, error: error.message };

  await Promise.allSettled([
    supabase.from('profiles').update({ full_name: trimmed }).eq('id', userId),
    supabase.auth.updateUser({ data: { full_name: trimmed } }),
  ]);
  return { ok: true };
}

export async function saveProfileBio(
  userId: string | null | undefined,
  params: { bioHtml: string; bioPlain: string }
): Promise<{ ok: boolean; syncedCloud: boolean; error?: string }> {
  const cleanHtml = params.bioHtml.trim();
  const cleanPlain = params.bioPlain.trim();
  setLocalBioHtml(userId, cleanHtml);

  if (!supabase || !userId) {
    return { ok: true, syncedCloud: false };
  }

  try {
    const primary = await supabase
      .from('user_profiles')
      .update({
        bio: cleanPlain,
        bio_html: cleanHtml,
      })
      .eq('id', userId);

    if (!primary.error) {
      return { ok: true, syncedCloud: true };
    }

    // Fallback when bio_html column is not migrated yet: persist plain bio cleanly
    const fallback = await supabase
      .from('user_profiles')
      .update({ bio: cleanPlain })
      .eq('id', userId);

    return {
      ok: !fallback.error,
      syncedCloud: !fallback.error,
      error: fallback.error ? fallback.error.message : undefined,
    };
  } catch {
    return { ok: true, syncedCloud: false };
  }
}

export function getNextUsernameChangeDate(updatedAt: string | null): Date | null {
  if (!updatedAt) return null;
  const ts = Date.parse(updatedAt);
  if (!Number.isFinite(ts)) return null;
  const nextTs = ts + USERNAME_COOLDOWN_DAYS * 24 * 60 * 60 * 1000;
  return nextTs > Date.now() ? new Date(nextTs) : null;
}

export async function updateUsername(
  userId: string,
  rawUsername: string,
  currentUpdatedAt: string | null
): Promise<{ ok: boolean; username?: string; updatedAt?: string; error?: string }> {
  const clean = rawUsername.trim().toLowerCase().replace(/^@+/, '');
  if (!USERNAME_REGEX.test(clean)) {
    return {
      ok: false,
      error: 'ID phải dài 3–20 ký tự, chỉ gồm chữ thường a-z, số 0-9, dấu chấm (.) hoặc gạch dưới (_).',
    };
  }

  const nextAllowed = getNextUsernameChangeDate(currentUpdatedAt);
  if (nextAllowed) {
    return {
      ok: false,
      error: `Bạn chỉ có thể đổi ID mỗi 30 ngày một lần (lần tiếp theo: ${nextAllowed.toLocaleDateString('vi-VN')}).`,
    };
  }

  if (!supabase) return { ok: false, error: 'Cần đăng nhập để lưu @ID lên hệ thống.' };

  // Check uniqueness
  const { data: conflict, error: checkErr } = await supabase
    .from('user_profiles')
    .select('id')
    .eq('username', clean)
    .neq('id', userId)
    .maybeSingle();

  if (checkErr) {
    return {
      ok: false,
      error: 'Cột username chưa được kích hoạt trên Supabase. Vui lòng chạy đoạn SQL cập nhật mới.',
    };
  }
  if (conflict) {
    return { ok: false, error: `ID @${clean} đã được người học khác sử dụng.` };
  }

  const nowIso = new Date().toISOString();
  const { error: updErr } = await supabase
    .from('user_profiles')
    .update({ username: clean, username_updated_at: nowIso })
    .eq('id', userId);

  if (updErr) return { ok: false, error: updErr.message };
  return { ok: true, username: clean, updatedAt: nowIso };
}

export async function regenerateInviteCode(
  userId: string
): Promise<{ code: string; persistedCloud: boolean }> {
  const code = generateInviteCode();
  setLocalInviteCode(userId, code);
  if (!supabase) return { code, persistedCloud: false };

  const { error } = await supabase
    .from('user_profiles')
    .update({ invite_code: code })
    .eq('id', userId);

  return { code, persistedCloud: !error };
}

export async function acceptFriendInvite(params: {
  handle: string;
  code: string;
  currentUserId: string;
}): Promise<{ ok: boolean; inviterId?: string; inviterName?: string; error?: string }> {
  if (!supabase) return { ok: false, error: 'Chưa cấu hình kết nối Supabase.' };

  try {
    const rpcRes = await supabase.rpc('accept_friend_invite', {
      p_invite_code: params.code,
    });
    if (!rpcRes.error && rpcRes.data) {
      const d = rpcRes.data as { ok?: boolean; inviter_id?: string; inviter_name?: string; error?: string };
      if (d.ok) {
        return { ok: true, inviterId: d.inviter_id, inviterName: d.inviter_name };
      }
      if (d.error) return { ok: false, error: d.error };
    }
  } catch {
    // Fall through to direct lookup
  }

  // Fallback lookup by invite_code or username
  const cleanHandle = params.handle.replace(/^@+/, '').trim().toLowerCase();
  const { data: inviter } = await supabase
    .from('user_profiles')
    .select('id, display_name')
    .or(params.code ? `invite_code.eq.${params.code},username.eq.${cleanHandle}` : `username.eq.${cleanHandle}`)
    .maybeSingle();

  if (!inviter) {
    return { ok: false, error: 'Liên kết mời không hợp lệ hoặc đã được tạo lại.' };
  }
  if (inviter.id === params.currentUserId) {
    return { ok: false, error: 'Đây là liên kết mời của chính bạn.' };
  }

  await supabase
    .from('user_follows')
    .upsert(
      { follower_id: params.currentUserId, following_id: inviter.id },
      { onConflict: 'follower_id,following_id' }
    );

  return { ok: true, inviterId: inviter.id, inviterName: inviter.display_name };
}

export async function fetchBlockedUsers(userId: string): Promise<BlockedUserRow[]> {
  if (!supabase || !userId) return [];
  try {
    const { data, error } = await supabase
      .from('user_blocks')
      .select('blocked_id, created_at')
      .eq('blocker_id', userId)
      .order('created_at', { ascending: false });

    if (error || !data || data.length === 0) return [];
    const ids = data.map((r) => r.blocked_id);
    const { data: profiles } = await supabase
      .from('user_profiles')
      .select('id, display_name, avatar_url, username')
      .in('id', ids);

    const pMap = new Map(
      (profiles || []).map((p) => [
        p.id,
        {
          id: p.id,
          display_name: p.display_name || 'Học viên',
          avatar_url: p.avatar_url || null,
          username: (p as { username?: string | null }).username || null,
        },
      ])
    );

    return data.map((r) => ({
      blocked_id: r.blocked_id,
      created_at: r.created_at,
      profile: pMap.get(r.blocked_id),
    }));
  } catch {
    return [];
  }
}

export async function unblockUser(
  userId: string,
  blockedId: string
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Chưa cấu hình Supabase.' };
  const { error } = await supabase
    .from('user_blocks')
    .delete()
    .eq('blocker_id', userId)
    .eq('blocked_id', blockedId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function signOutOtherDevices(): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Chưa cấu hình Supabase.' };
  const { error } = await supabase.auth.signOut({ scope: 'others' });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function deleteMyAccountData(): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Chưa cấu hình Supabase.' };
  try {
    const { error } = await supabase.rpc('delete_my_account_data');
    if (error) {
      return {
        ok: false,
        error:
          error.message ||
          'Hàm xóa tài khoản chưa được kích hoạt trên Supabase. Vui lòng chạy SQL mới nhất.',
      };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Không thể xóa dữ liệu tài khoản.',
    };
  }
}

export function exportMyLearningDataJson(payload: Record<string, unknown>): void {
  const json = JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      app: 'English Mastery Hub',
      ...payload,
    },
    null,
    2
  );
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const today = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `english-mastery-data-${today}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
