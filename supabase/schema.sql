-- ============================================================================
-- TOEIC Mastery Hub — Supabase Database Schema & Row Level Security (RLS)
-- Copy toàn bộ file này và chạy 1 lần duy nhất trong Supabase SQL Editor.
-- ============================================================================

-- 1. Helper trigger tự động cập nhật cột updated_at mỗi khi bản ghi thay đổi
create or replace function public.set_current_timestamp_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- ============================================================================
-- 2. Bảng PROFILES — Hồ sơ người học (khớp 1-1 với auth.users)
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  avatar_url text,
  target_score integer not null default 750 check (target_score >= 10 and target_score <= 990),
  daily_goal integer not null default 20 check (daily_goal >= 5 and daily_goal <= 200),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row
  execute function public.set_current_timestamp_updated_at();

-- ============================================================================
-- 3. Bảng USER_PROGRESS — Tiến độ học tập tách từng mảng JSONB rõ ràng
-- Lưu ý bảo mật: KHÔNG lưu Gemini API Key cá nhân lên bảng này.
-- ============================================================================
create table if not exists public.user_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  vocab_srs jsonb not null default '{}'::jsonb,
  saved_words jsonb not null default '[]'::jsonb,
  user_notes jsonb not null default '[]'::jsonb,
  toeic_history jsonb not null default '{}'::jsonb,
  reading_progress jsonb not null default '{}'::jsonb,
  listening_progress jsonb not null default '{}'::jsonb,
  writing_history jsonb not null default '{}'::jsonb,
  stats jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_user_progress_updated_at on public.user_progress;
create trigger trg_user_progress_updated_at
  before update on public.user_progress
  for each row
  execute function public.set_current_timestamp_updated_at();

-- ============================================================================
-- 4. Trigger tự động tạo hồ sơ (profiles) & bản ghi tiến độ (user_progress)
-- ngay khi user đăng ký mới bằng Email/Mật khẩu hoặc Google OAuth
-- ============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  derived_name text;
  derived_avatar text;
begin
  derived_name := coalesce(
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'name',
    split_part(coalesce(new.email, ''), '@', 1),
    'Học viên TOEIC'
  );

  derived_avatar := coalesce(
    new.raw_user_meta_data ->> 'avatar_url',
    new.raw_user_meta_data ->> 'picture',
    null
  );

  insert into public.profiles (id, email, full_name, avatar_url, target_score, daily_goal)
  values (new.id, new.email, derived_name, derived_avatar, 750, 20)
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(public.profiles.full_name, excluded.full_name),
        avatar_url = coalesce(public.profiles.avatar_url, excluded.avatar_url),
        updated_at = timezone('utc', now());

  insert into public.user_progress (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  insert into public.user_profiles (id, display_name, avatar_url, target_goal)
  values (new.id, derived_name, derived_avatar, 'TOEIC 750+')
  on conflict (id) do update
    set display_name = coalesce(nullif(public.user_profiles.display_name, ''), excluded.display_name),
        avatar_url = coalesce(public.user_profiles.avatar_url, excluded.avatar_url),
        updated_at = timezone('utc', now());

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- ============================================================================
-- 5. Bật ROW LEVEL SECURITY (RLS) & Policies chặt chẽ cho từng người dùng
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.user_progress enable row level security;

-- Policies cho bảng profiles
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles
  for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Policies cho bảng user_progress
drop policy if exists "user_progress_select_own" on public.user_progress;
create policy "user_progress_select_own"
  on public.user_progress
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "user_progress_insert_own" on public.user_progress;
create policy "user_progress_insert_own"
  on public.user_progress
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "user_progress_update_own" on public.user_progress;
create policy "user_progress_update_own"
  on public.user_progress
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Cấp quyền thao tác cơ bản cho role authenticated (RLS vẫn kiểm soát từng dòng)
grant usage on schema public to authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update on public.user_progress to authenticated;


-- ============================================================================
-- 6. HỆ SINH THÁI CỘNG ĐỒNG HỌC TẬP (STUDY-FIRST SOCIAL NETWORK — PHASE 1)
-- ============================================================================

-- 6.1. Bảng USER_PROFILES — Hồ sơ công khai của người học (không lộ email)
create table if not exists public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Học viên TOEIC',
  avatar_url text,
  bio text not null default '',
  target_goal text not null default 'TOEIC 750+',
  streak_days integer not null default 0 check (streak_days >= 0),
  xp integer not null default 0 check (xp >= 0),
  tests_completed integer not null default 0 check (tests_completed >= 0),
  is_public boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_user_profiles_updated_at on public.user_profiles;
create trigger trg_user_profiles_updated_at
  before update on public.user_profiles
  for each row
  execute function public.set_current_timestamp_updated_at();

create index if not exists idx_user_profiles_leaderboard
  on public.user_profiles (is_public, xp desc, tests_completed desc);

create index if not exists idx_user_profiles_target_goal
  on public.user_profiles (target_goal)
  where is_public = true;

-- Backfill user_profiles từ bảng profiles hiện có (nếu có tài khoản cũ)
insert into public.user_profiles (id, display_name, avatar_url, target_goal)
select
  p.id,
  coalesce(nullif(trim(p.full_name), ''), split_part(coalesce(p.email, ''), '@', 1), 'Học viên TOEIC'),
  p.avatar_url,
  'TOEIC ' || coalesce(p.target_score, 750)::text || '+'
from public.profiles p
on conflict (id) do nothing;

-- 6.2. Bảng COMMUNITY_POSTS — Bài viết thảo luận, hỏi đáp, khoe điểm, chia sẻ
create table if not exists public.community_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.user_profiles(id) on delete cascade,
  category text not null check (category in ('qa', 'score', 'tips', 'vocab', 'buddy')),
  title text not null check (char_length(trim(title)) >= 3 and char_length(title) <= 200),
  content text not null check (char_length(trim(content)) >= 1 and char_length(content) <= 10000),
  attachment_type text not null default 'none' check (attachment_type in ('none', 'test_result', 'question_ref')),
  attachment_data jsonb not null default '{}'::jsonb,
  likes_count integer not null default 0 check (likes_count >= 0),
  comments_count integer not null default 0 check (comments_count >= 0),
  accepted_comment_id uuid,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_community_posts_updated_at on public.community_posts;
create trigger trg_community_posts_updated_at
  before update on public.community_posts
  for each row
  execute function public.set_current_timestamp_updated_at();

create index if not exists idx_community_posts_created_at
  on public.community_posts (created_at desc);

create index if not exists idx_community_posts_category_created
  on public.community_posts (category, created_at desc);

create index if not exists idx_community_posts_author
  on public.community_posts (author_id, created_at desc);

create index if not exists idx_community_posts_popular
  on public.community_posts (likes_count desc, comments_count desc, created_at desc);

-- 6.3. Bảng COMMUNITY_COMMENTS — Bình luận bài viết (hỗ trợ trả lời 1 cấp qua parent_id)
create table if not exists public.community_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  author_id uuid not null references public.user_profiles(id) on delete cascade,
  parent_id uuid references public.community_comments(id) on delete cascade,
  content text not null check (char_length(trim(content)) >= 1 and char_length(content) <= 4000),
  likes_count integer not null default 0 check (likes_count >= 0),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_community_comments_updated_at on public.community_comments;
create trigger trg_community_comments_updated_at
  before update on public.community_comments
  for each row
  execute function public.set_current_timestamp_updated_at();

create index if not exists idx_community_comments_post_created
  on public.community_comments (post_id, created_at asc);

create index if not exists idx_community_comments_parent
  on public.community_comments (parent_id)
  where parent_id is not null;

-- Gắn khóa ngoại accepted_comment_id sau khi bảng community_comments đã tồn tại
do $$
begin
  if not exists (
    select 1
    from information_schema.table_constraints
    where constraint_schema = 'public'
      and table_name = 'community_posts'
      and constraint_name = 'fk_community_posts_accepted_comment'
  ) then
    alter table public.community_posts
      add constraint fk_community_posts_accepted_comment
      foreign key (accepted_comment_id)
      references public.community_comments(id)
      on delete set null;
  end if;
end $$;

-- 6.4. Bảng COMMUNITY_LIKES — Lượt thích chống trùng lặp cho bài viết / bình luận / thảo luận câu hỏi
create table if not exists public.community_likes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.user_profiles(id) on delete cascade,
  target_type text not null check (target_type in ('post', 'comment', 'discussion')),
  target_id uuid not null,
  created_at timestamptz not null default timezone('utc', now()),
  constraint uq_community_likes_user_target unique (user_id, target_type, target_id)
);

create index if not exists idx_community_likes_target
  on public.community_likes (target_type, target_id);

create index if not exists idx_community_likes_user
  on public.community_likes (user_id, target_type);

-- 6.5. Bảng COMMUNITY_BOOKMARKS — Lưu bài viết để ôn tập sau
create table if not exists public.community_bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.user_profiles(id) on delete cascade,
  post_id uuid not null references public.community_posts(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  constraint uq_community_bookmarks_user_post unique (user_id, post_id)
);

create index if not exists idx_community_bookmarks_user_created
  on public.community_bookmarks (user_id, created_at desc);

-- 6.6. Bảng USER_FOLLOWS — Theo dõi bạn học
create table if not exists public.user_follows (
  id uuid primary key default gen_random_uuid(),
  follower_id uuid not null references public.user_profiles(id) on delete cascade,
  following_id uuid not null references public.user_profiles(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  constraint uq_user_follows_pair unique (follower_id, following_id),
  constraint chk_user_follows_no_self check (follower_id <> following_id)
);

create index if not exists idx_user_follows_follower
  on public.user_follows (follower_id);

create index if not exists idx_user_follows_following
  on public.user_follows (following_id);

-- 6.7. Bảng QUESTION_DISCUSSIONS — Thảo luận gắn trực tiếp theo từng câu hỏi trong đề thi
create table if not exists public.question_discussions (
  id uuid primary key default gen_random_uuid(),
  test_id text not null,
  question_number integer not null check (question_number >= 1 and question_number <= 300),
  author_id uuid not null references public.user_profiles(id) on delete cascade,
  content text not null check (char_length(trim(content)) >= 1 and char_length(content) <= 3000),
  likes_count integer not null default 0 check (likes_count >= 0),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_question_discussions_lookup
  on public.question_discussions (test_id, question_number, created_at desc);

-- 6.8. Bảng NOTIFICATIONS — Thông báo tương tác trong cộng đồng
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.user_profiles(id) on delete cascade,
  actor_id uuid references public.user_profiles(id) on delete set null,
  type text not null check (type in ('reply', 'like', 'follow', 'accepted')),
  entity_id uuid,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_notifications_user_unread
  on public.notifications (user_id, is_read, created_at desc);

-- ============================================================================
-- 7. TRIGGERS ĐỒNG BỘ BỘ ĐẾM (LIKES / COMMENTS) & TẠO THÔNG BÁO TỰ ĐỘNG
-- ============================================================================

-- 7.1. Đồng bộ likes_count + tạo thông báo 'like'
create or replace function public.handle_community_like_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner_id uuid;
  v_actor_name text;
  v_title text;
begin
  if tg_op = 'INSERT' then
    select display_name into v_actor_name from public.user_profiles where id = new.user_id;
    v_actor_name := coalesce(v_actor_name, 'Một học viên');

    if new.target_type = 'post' then
      update public.community_posts
        set likes_count = likes_count + 1
        where id = new.target_id
        returning author_id, title into v_owner_id, v_title;

      if v_owner_id is not null and v_owner_id <> new.user_id then
        insert into public.notifications (user_id, actor_id, type, entity_id, message)
        values (
          v_owner_id,
          new.user_id,
          'like',
          new.target_id,
          v_actor_name || ' đã thích bài viết "' || left(coalesce(v_title, ''), 60) || '"'
        );
      end if;
    elsif new.target_type = 'comment' then
      update public.community_comments
        set likes_count = likes_count + 1
        where id = new.target_id
        returning author_id into v_owner_id;

      if v_owner_id is not null and v_owner_id <> new.user_id then
        insert into public.notifications (user_id, actor_id, type, entity_id, message)
        values (
          v_owner_id,
          new.user_id,
          'like',
          new.target_id,
          v_actor_name || ' đã thích bình luận của bạn'
        );
      end if;
    elsif new.target_type = 'discussion' then
      update public.question_discussions
        set likes_count = likes_count + 1
        where id = new.target_id
        returning author_id into v_owner_id;

      if v_owner_id is not null and v_owner_id <> new.user_id then
        insert into public.notifications (user_id, actor_id, type, entity_id, message)
        values (
          v_owner_id,
          new.user_id,
          'like',
          new.target_id,
          v_actor_name || ' thấy thảo luận câu hỏi của bạn hữu ích'
        );
      end if;
    end if;
    return new;
  elsif tg_op = 'DELETE' then
    if old.target_type = 'post' then
      update public.community_posts
        set likes_count = greatest(0, likes_count - 1)
        where id = old.target_id;
    elsif old.target_type = 'comment' then
      update public.community_comments
        set likes_count = greatest(0, likes_count - 1)
        where id = old.target_id;
    elsif old.target_type = 'discussion' then
      update public.question_discussions
        set likes_count = greatest(0, likes_count - 1)
        where id = old.target_id;
    end if;
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_community_likes_sync on public.community_likes;
create trigger trg_community_likes_sync
  after insert or delete on public.community_likes
  for each row
  execute function public.handle_community_like_change();

-- 7.2. Đồng bộ comments_count + tạo thông báo 'reply'
create or replace function public.handle_community_comment_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_post_author_id uuid;
  v_post_title text;
  v_parent_author_id uuid;
  v_actor_name text;
begin
  if tg_op = 'INSERT' then
    update public.community_posts
      set comments_count = comments_count + 1
      where id = new.post_id
      returning author_id, title into v_post_author_id, v_post_title;

    select display_name into v_actor_name from public.user_profiles where id = new.author_id;
    v_actor_name := coalesce(v_actor_name, 'Một học viên');

    if v_post_author_id is not null and v_post_author_id <> new.author_id then
      insert into public.notifications (user_id, actor_id, type, entity_id, message)
      values (
        v_post_author_id,
        new.author_id,
        'reply',
        new.post_id,
        v_actor_name || ' đã bình luận vào bài viết "' || left(coalesce(v_post_title, ''), 55) || '"'
      );
    end if;

    if new.parent_id is not null then
      select author_id into v_parent_author_id
      from public.community_comments
      where id = new.parent_id;

      if v_parent_author_id is not null
         and v_parent_author_id <> new.author_id
         and v_parent_author_id <> coalesce(v_post_author_id, '00000000-0000-0000-0000-000000000000'::uuid) then
        insert into public.notifications (user_id, actor_id, type, entity_id, message)
        values (
          v_parent_author_id,
          new.author_id,
          'reply',
          new.post_id,
          v_actor_name || ' đã trả lời bình luận của bạn'
        );
      end if;
    end if;

    return new;
  elsif tg_op = 'DELETE' then
    update public.community_posts
      set comments_count = greatest(0, comments_count - 1)
      where id = old.post_id;
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_community_comments_sync on public.community_comments;
create trigger trg_community_comments_sync
  after insert or delete on public.community_comments
  for each row
  execute function public.handle_community_comment_change();

-- 7.3. Tạo thông báo 'follow' khi có người theo dõi
create or replace function public.handle_user_follow_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor_name text;
begin
  select display_name into v_actor_name from public.user_profiles where id = new.follower_id;
  v_actor_name := coalesce(v_actor_name, 'Một học viên');

  insert into public.notifications (user_id, actor_id, type, entity_id, message)
  values (
    new.following_id,
    new.follower_id,
    'follow',
    new.follower_id,
    v_actor_name || ' đã bắt đầu theo dõi bạn'
  );
  return new;
end;
$$;

drop trigger if exists trg_user_follows_notify on public.user_follows;
create trigger trg_user_follows_notify
  after insert on public.user_follows
  for each row
  execute function public.handle_user_follow_insert();

-- 7.4. Tạo thông báo 'accepted' khi chủ bài Hỏi đáp chọn Câu trả lời hữu ích nhất
create or replace function public.handle_accepted_comment_notify()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_comment_author_id uuid;
  v_actor_name text;
begin
  if new.accepted_comment_id is not null
     and new.accepted_comment_id is distinct from old.accepted_comment_id then
    select author_id into v_comment_author_id
    from public.community_comments
    where id = new.accepted_comment_id;

    if v_comment_author_id is not null and v_comment_author_id <> new.author_id then
      select display_name into v_actor_name from public.user_profiles where id = new.author_id;
      insert into public.notifications (user_id, actor_id, type, entity_id, message)
      values (
        v_comment_author_id,
        new.author_id,
        'accepted',
        new.id,
        coalesce(v_actor_name, 'Tác giả') || ' đã chọn câu trả lời của bạn là hữu ích nhất'
      );
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_post_accepted_answer_notify on public.community_posts;
create trigger trg_post_accepted_answer_notify
  after update of accepted_comment_id on public.community_posts
  for each row
  execute function public.handle_accepted_comment_notify();

-- ============================================================================
-- 8. ROW LEVEL SECURITY (RLS) CHO TOÀN BỘ CÁC BẢNG CỘNG ĐỒNG
-- ============================================================================
alter table public.user_profiles enable row level security;
alter table public.community_posts enable row level security;
alter table public.community_comments enable row level security;
alter table public.community_likes enable row level security;
alter table public.community_bookmarks enable row level security;
alter table public.user_follows enable row level security;
alter table public.question_discussions enable row level security;
alter table public.notifications enable row level security;

-- 8.1. user_profiles
drop policy if exists "user_profiles_select_public" on public.user_profiles;
create policy "user_profiles_select_public"
  on public.user_profiles
  for select
  to anon, authenticated
  using (is_public = true or auth.uid() = id);

drop policy if exists "user_profiles_insert_own" on public.user_profiles;
create policy "user_profiles_insert_own"
  on public.user_profiles
  for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "user_profiles_update_own" on public.user_profiles;
create policy "user_profiles_update_own"
  on public.user_profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- 8.2. community_posts
drop policy if exists "community_posts_select_all" on public.community_posts;
create policy "community_posts_select_all"
  on public.community_posts
  for select
  to anon, authenticated
  using (true);

drop policy if exists "community_posts_insert_own" on public.community_posts;
create policy "community_posts_insert_own"
  on public.community_posts
  for insert
  to authenticated
  with check (auth.uid() = author_id);

drop policy if exists "community_posts_update_own" on public.community_posts;
create policy "community_posts_update_own"
  on public.community_posts
  for update
  to authenticated
  using (auth.uid() = author_id)
  with check (auth.uid() = author_id);

drop policy if exists "community_posts_delete_own" on public.community_posts;
create policy "community_posts_delete_own"
  on public.community_posts
  for delete
  to authenticated
  using (auth.uid() = author_id);

-- 8.3. community_comments
drop policy if exists "community_comments_select_all" on public.community_comments;
create policy "community_comments_select_all"
  on public.community_comments
  for select
  to anon, authenticated
  using (true);

drop policy if exists "community_comments_insert_own" on public.community_comments;
create policy "community_comments_insert_own"
  on public.community_comments
  for insert
  to authenticated
  with check (auth.uid() = author_id);

drop policy if exists "community_comments_update_own" on public.community_comments;
create policy "community_comments_update_own"
  on public.community_comments
  for update
  to authenticated
  using (auth.uid() = author_id)
  with check (auth.uid() = author_id);

drop policy if exists "community_comments_delete_own" on public.community_comments;
create policy "community_comments_delete_own"
  on public.community_comments
  for delete
  to authenticated
  using (auth.uid() = author_id);

-- 8.4. community_likes
drop policy if exists "community_likes_select_all" on public.community_likes;
create policy "community_likes_select_all"
  on public.community_likes
  for select
  to anon, authenticated
  using (true);

drop policy if exists "community_likes_insert_own" on public.community_likes;
create policy "community_likes_insert_own"
  on public.community_likes
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "community_likes_delete_own" on public.community_likes;
create policy "community_likes_delete_own"
  on public.community_likes
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- 8.5. community_bookmarks (riêng tư theo từng user)
drop policy if exists "community_bookmarks_select_own" on public.community_bookmarks;
create policy "community_bookmarks_select_own"
  on public.community_bookmarks
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "community_bookmarks_insert_own" on public.community_bookmarks;
create policy "community_bookmarks_insert_own"
  on public.community_bookmarks
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "community_bookmarks_delete_own" on public.community_bookmarks;
create policy "community_bookmarks_delete_own"
  on public.community_bookmarks
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- 8.6. user_follows
drop policy if exists "user_follows_select_all" on public.user_follows;
create policy "user_follows_select_all"
  on public.user_follows
  for select
  to anon, authenticated
  using (true);

drop policy if exists "user_follows_insert_own" on public.user_follows;
create policy "user_follows_insert_own"
  on public.user_follows
  for insert
  to authenticated
  with check (auth.uid() = follower_id);

drop policy if exists "user_follows_delete_own" on public.user_follows;
create policy "user_follows_delete_own"
  on public.user_follows
  for delete
  to authenticated
  using (auth.uid() = follower_id);

-- 8.7. question_discussions
drop policy if exists "question_discussions_select_all" on public.question_discussions;
create policy "question_discussions_select_all"
  on public.question_discussions
  for select
  to anon, authenticated
  using (true);

drop policy if exists "question_discussions_insert_own" on public.question_discussions;
create policy "question_discussions_insert_own"
  on public.question_discussions
  for insert
  to authenticated
  with check (auth.uid() = author_id);

drop policy if exists "question_discussions_update_own" on public.question_discussions;
create policy "question_discussions_update_own"
  on public.question_discussions
  for update
  to authenticated
  using (auth.uid() = author_id)
  with check (auth.uid() = author_id);

drop policy if exists "question_discussions_delete_own" on public.question_discussions;
create policy "question_discussions_delete_own"
  on public.question_discussions
  for delete
  to authenticated
  using (auth.uid() = author_id);

-- 8.8. notifications (chỉ chủ sở hữu được xem / đánh dấu đã đọc / xóa)
drop policy if exists "notifications_select_own" on public.notifications;
create policy "notifications_select_own"
  on public.notifications
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "notifications_update_own" on public.notifications;
create policy "notifications_update_own"
  on public.notifications
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "notifications_delete_own" on public.notifications;
create policy "notifications_delete_own"
  on public.notifications
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- ============================================================================
-- 9. CẤP QUYỀN ROLE ANON & AUTHENTICATED
-- ============================================================================
grant usage on schema public to anon, authenticated;

grant select on public.user_profiles to anon, authenticated;
grant insert, update on public.user_profiles to authenticated;

grant select on public.community_posts to anon, authenticated;
grant insert, update, delete on public.community_posts to authenticated;

grant select on public.community_comments to anon, authenticated;
grant insert, update, delete on public.community_comments to authenticated;

grant select on public.community_likes to anon, authenticated;
grant insert, delete on public.community_likes to authenticated;

grant select, insert, delete on public.community_bookmarks to authenticated;

grant select on public.user_follows to anon, authenticated;
grant insert, delete on public.user_follows to authenticated;

grant select on public.question_discussions to anon, authenticated;
grant insert, update, delete on public.question_discussions to authenticated;

grant select, update, delete on public.notifications to authenticated;


-- ============================================================================
-- 10. GIAI ĐOẠN 2: RICH TEXT MEDIA, NHÓM HỌC, PHÒNG TỰ HỌC POMODORO & NHẮN TIN 1-1
-- ============================================================================

-- 10.1. Storage Bucket 'community-media' (ảnh bài viết <= 5MB, public read, auth upload)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'community-media',
  'community-media',
  true,
  5242880,
  array['image/webp', 'image/png', 'image/jpeg', 'image/gif']
)
on conflict (id) do update
  set public = true,
      file_size_limit = 5242880,
      allowed_mime_types = array['image/webp', 'image/png', 'image/jpeg', 'image/gif'];

drop policy if exists "community_media_public_read" on storage.objects;
create policy "community_media_public_read"
  on storage.objects
  for select
  to public
  using (bucket_id = 'community-media');

drop policy if exists "community_media_auth_upload" on storage.objects;
create policy "community_media_auth_upload"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'community-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "community_media_owner_delete" on storage.objects;
create policy "community_media_owner_delete"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'community-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- 10.2. Bảng STUDY_GROUPS & STUDY_GROUP_MEMBERS — Nhóm học theo mục tiêu
create table if not exists public.study_groups (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null check (char_length(trim(name)) >= 3 and char_length(name) <= 100),
  description text not null default '',
  goal_tag text not null default 'TOEIC 750+',
  cover_color text not null default 'slate' check (cover_color in ('blue', 'slate', 'zinc', 'emerald')),
  creator_id uuid references public.user_profiles(id) on delete set null,
  members_count integer not null default 0 check (members_count >= 0),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_study_groups_members
  on public.study_groups (members_count desc, created_at desc);

create table if not exists public.study_group_members (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.study_groups(id) on delete cascade,
  user_id uuid not null references public.user_profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('admin', 'member')),
  joined_at timestamptz not null default timezone('utc', now()),
  constraint uq_study_group_member unique (group_id, user_id)
);

create index if not exists idx_study_group_members_group
  on public.study_group_members (group_id, joined_at desc);

create index if not exists idx_study_group_members_user
  on public.study_group_members (user_id);

-- Mở rộng community_posts hỗ trợ group_id & content_format ('html' | 'markdown')
alter table public.community_posts
  add column if not exists group_id uuid references public.study_groups(id) on delete set null;

alter table public.community_posts
  add column if not exists content_format text not null default 'markdown';

do $$
begin
  if not exists (
    select 1
    from information_schema.table_constraints
    where constraint_schema = 'public'
      and table_name = 'community_posts'
      and constraint_name = 'chk_community_posts_content_format'
  ) then
    alter table public.community_posts
      add constraint chk_community_posts_content_format
      check (content_format in ('html', 'markdown'));
  end if;
end $$;

-- Nới giới hạn độ dài content lên 40,000 ký tự để hỗ trợ bài viết Rich Text dài có bảng/ảnh
do $$
declare
  v_conname text;
begin
  select c.conname into v_conname
  from pg_constraint c
  join pg_class t on t.oid = c.conrelid
  join pg_namespace n on n.oid = t.relnamespace
  where n.nspname = 'public'
    and t.relname = 'community_posts'
    and c.contype = 'c'
    and pg_get_constraintdef(c.oid) ilike '%char_length(content) <= 10000%';

  if v_conname is not null then
    execute format('alter table public.community_posts drop constraint %I', v_conname);
    alter table public.community_posts
      add constraint chk_community_posts_content_len
      check (char_length(trim(content)) >= 1 and char_length(content) <= 40000);
  end if;
end $$;

create index if not exists idx_community_posts_group_created
  on public.community_posts (group_id, created_at desc)
  where group_id is not null;

-- Trigger đồng bộ members_count trên study_groups
create or replace function public.handle_study_group_member_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.study_groups
      set members_count = members_count + 1
      where id = new.group_id;
    return new;
  elsif tg_op = 'DELETE' then
    update public.study_groups
      set members_count = greatest(0, members_count - 1)
      where id = old.group_id;
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_study_group_members_count on public.study_group_members;
create trigger trg_study_group_members_count
  after insert or delete on public.study_group_members
  for each row
  execute function public.handle_study_group_member_change();

-- Seed 4 nhóm học mặc định
insert into public.study_groups (slug, name, description, goal_tag, cover_color)
values
  (
    'chinh-phuc-toeic-750',
    'Chinh phục TOEIC 750+',
    'Trao đổi lộ trình ôn tập từ mốc 550 lên 750+, chia sẻ chiến thuật quản lý thời gian và chữa câu khó Part 5–7.',
    'TOEIC 750+',
    'blue'
  ),
  (
    'luyen-de-ets-2016-2026',
    'Luyện đề ETS 2016–2026',
    'Cập nhật phân tích độ khó các bộ đề ETS qua từng năm, tổng hợp bẫy nghe Part 2–4 và paraphrase hay gặp.',
    'ETS Thực chiến',
    'slate'
  ),
  (
    'ielts-academic-7-0',
    'IELTS Academic 7.0+',
    'Chia sẻ dàn ý Writing Task 1–2, chiến lược xử lý Reading T/F/NG và từ vựng học thuật theo chủ đề.',
    'IELTS 7.0+',
    'zinc'
  ),
  (
    'goc-tu-vung-ngu-phap',
    'Góc Từ Vựng & Ngữ Pháp',
    'Tổng hợp collocations thương mại, bảng so sánh ngữ pháp dễ nhầm và mẹo ôn tập lặp lại ngắt quãng (SRS).',
    'Từ vựng',
    'emerald'
  )
on conflict (slug) do nothing;

-- 10.3. Bảng STUDY_ROOMS & STUDY_ROOM_MESSAGES — Phòng tự học Pomodoro Realtime
create table if not exists public.study_rooms (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) >= 3 and char_length(name) <= 80),
  topic text not null default '',
  pomodoro_minutes integer not null default 25 check (pomodoro_minutes in (25, 50)),
  break_minutes integer not null default 5 check (break_minutes in (5, 10)),
  is_active boolean not null default true,
  creator_id uuid references public.user_profiles(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_study_rooms_active
  on public.study_rooms (is_active, created_at asc);

create table if not exists public.study_room_messages (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.study_rooms(id) on delete cascade,
  author_id uuid not null references public.user_profiles(id) on delete cascade,
  content text not null check (char_length(trim(content)) >= 1 and char_length(content) <= 2000),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_study_room_messages_room_created
  on public.study_room_messages (room_id, created_at desc);

-- Seed 3 phòng tự học mặc định (không trùng tên)
insert into public.study_rooms (name, topic, pomodoro_minutes, break_minutes, is_active)
select v.name, v.topic, v.pomodoro_minutes, v.break_minutes, true
from (
  values
    ('Phòng im lặng 25/5', 'Tập trung sâu — 25 phút học nghiêm túc, 5 phút thư giãn', 25, 5),
    ('Cày đề TOEIC 50/10', 'Phiên dài 50 phút phù hợp làm Reading hoặc chữa 1 đề ETS hoàn chỉnh', 50, 10),
    ('Ôn từ vựng buổi tối', 'Ôn SRS, luyện nghe chép chính tả và tổng hợp từ mới mỗi ngày', 25, 5)
) as v(name, topic, pomodoro_minutes, break_minutes)
where not exists (
  select 1 from public.study_rooms r where r.name = v.name
);

-- 10.4. Bảng DIRECT_CONVERSATIONS & DIRECT_MESSAGES — Nhắn tin 1-1 Realtime
create table if not exists public.direct_conversations (
  id uuid primary key default gen_random_uuid(),
  user_a_id uuid not null references public.user_profiles(id) on delete cascade,
  user_b_id uuid not null references public.user_profiles(id) on delete cascade,
  last_message_text text not null default '',
  last_message_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  constraint chk_direct_conversations_order check (user_a_id < user_b_id),
  constraint uq_direct_conversations_pair unique (user_a_id, user_b_id)
);

create index if not exists idx_direct_conversations_user_a
  on public.direct_conversations (user_a_id, last_message_at desc);

create index if not exists idx_direct_conversations_user_b
  on public.direct_conversations (user_b_id, last_message_at desc);

create table if not exists public.direct_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.direct_conversations(id) on delete cascade,
  sender_id uuid not null references public.user_profiles(id) on delete cascade,
  content text not null check (char_length(trim(content)) >= 1 and char_length(content) <= 4000),
  is_read boolean not null default false,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_direct_messages_conv_created
  on public.direct_messages (conversation_id, created_at asc);

create index if not exists idx_direct_messages_unread
  on public.direct_messages (conversation_id, is_read)
  where is_read = false;

-- Trigger cập nhật tin nhắn cuối cùng cho hội thoại 1-1
create or replace function public.handle_direct_message_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.direct_conversations
    set last_message_text = left(new.content, 160),
        last_message_at = new.created_at
    where id = new.conversation_id;
  return new;
end;
$$;

drop trigger if exists trg_direct_messages_update_conv on public.direct_messages;
create trigger trg_direct_messages_update_conv
  after insert on public.direct_messages
  for each row
  execute function public.handle_direct_message_insert();

-- ============================================================================
-- 11. ROW LEVEL SECURITY (RLS) CHO GIAI ĐOẠN 2
-- ============================================================================
alter table public.study_groups enable row level security;
alter table public.study_group_members enable row level security;
alter table public.study_rooms enable row level security;
alter table public.study_room_messages enable row level security;
alter table public.direct_conversations enable row level security;
alter table public.direct_messages enable row level security;

-- 11.1. study_groups
drop policy if exists "study_groups_select_all" on public.study_groups;
create policy "study_groups_select_all"
  on public.study_groups
  for select
  to anon, authenticated
  using (true);

drop policy if exists "study_groups_insert_auth" on public.study_groups;
create policy "study_groups_insert_auth"
  on public.study_groups
  for insert
  to authenticated
  with check (auth.uid() = creator_id);

drop policy if exists "study_groups_update_creator" on public.study_groups;
create policy "study_groups_update_creator"
  on public.study_groups
  for update
  to authenticated
  using (auth.uid() = creator_id)
  with check (auth.uid() = creator_id);

drop policy if exists "study_groups_delete_creator" on public.study_groups;
create policy "study_groups_delete_creator"
  on public.study_groups
  for delete
  to authenticated
  using (auth.uid() = creator_id);

-- 11.2. study_group_members
drop policy if exists "study_group_members_select_all" on public.study_group_members;
create policy "study_group_members_select_all"
  on public.study_group_members
  for select
  to anon, authenticated
  using (true);

drop policy if exists "study_group_members_insert_own" on public.study_group_members;
create policy "study_group_members_insert_own"
  on public.study_group_members
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "study_group_members_delete_own" on public.study_group_members;
create policy "study_group_members_delete_own"
  on public.study_group_members
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- 11.3. study_rooms
drop policy if exists "study_rooms_select_all" on public.study_rooms;
create policy "study_rooms_select_all"
  on public.study_rooms
  for select
  to anon, authenticated
  using (is_active = true or auth.uid() = creator_id);

drop policy if exists "study_rooms_insert_auth" on public.study_rooms;
create policy "study_rooms_insert_auth"
  on public.study_rooms
  for insert
  to authenticated
  with check (auth.uid() = creator_id);

drop policy if exists "study_rooms_update_creator" on public.study_rooms;
create policy "study_rooms_update_creator"
  on public.study_rooms
  for update
  to authenticated
  using (auth.uid() = creator_id)
  with check (auth.uid() = creator_id);

drop policy if exists "study_rooms_delete_creator" on public.study_rooms;
create policy "study_rooms_delete_creator"
  on public.study_rooms
  for delete
  to authenticated
  using (auth.uid() = creator_id);

-- 11.4. study_room_messages
drop policy if exists "study_room_messages_select_all" on public.study_room_messages;
create policy "study_room_messages_select_all"
  on public.study_room_messages
  for select
  to anon, authenticated
  using (true);

drop policy if exists "study_room_messages_insert_own" on public.study_room_messages;
create policy "study_room_messages_insert_own"
  on public.study_room_messages
  for insert
  to authenticated
  with check (auth.uid() = author_id);

drop policy if exists "study_room_messages_delete_own" on public.study_room_messages;
create policy "study_room_messages_delete_own"
  on public.study_room_messages
  for delete
  to authenticated
  using (auth.uid() = author_id);

-- 11.5. direct_conversations (chỉ 2 thành viên hội thoại mới được đọc / tạo)
drop policy if exists "direct_conversations_select_participants" on public.direct_conversations;
create policy "direct_conversations_select_participants"
  on public.direct_conversations
  for select
  to authenticated
  using (auth.uid() = user_a_id or auth.uid() = user_b_id);

drop policy if exists "direct_conversations_insert_participants" on public.direct_conversations;
create policy "direct_conversations_insert_participants"
  on public.direct_conversations
  for insert
  to authenticated
  with check (auth.uid() = user_a_id or auth.uid() = user_b_id);

drop policy if exists "direct_conversations_update_participants" on public.direct_conversations;
create policy "direct_conversations_update_participants"
  on public.direct_conversations
  for update
  to authenticated
  using (auth.uid() = user_a_id or auth.uid() = user_b_id)
  with check (auth.uid() = user_a_id or auth.uid() = user_b_id);

-- 11.6. direct_messages (chỉ 2 thành viên của hội thoại tương ứng mới được đọc / gửi / đánh dấu đã đọc)
drop policy if exists "direct_messages_select_participants" on public.direct_messages;
create policy "direct_messages_select_participants"
  on public.direct_messages
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.direct_conversations dc
      where dc.id = conversation_id
        and (dc.user_a_id = auth.uid() or dc.user_b_id = auth.uid())
    )
  );

drop policy if exists "direct_messages_insert_participants" on public.direct_messages;
create policy "direct_messages_insert_participants"
  on public.direct_messages
  for insert
  to authenticated
  with check (
    auth.uid() = sender_id
    and exists (
      select 1
      from public.direct_conversations dc
      where dc.id = conversation_id
        and (dc.user_a_id = auth.uid() or dc.user_b_id = auth.uid())
    )
  );

drop policy if exists "direct_messages_update_read_recipient" on public.direct_messages;
create policy "direct_messages_update_read_recipient"
  on public.direct_messages
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.direct_conversations dc
      where dc.id = conversation_id
        and (dc.user_a_id = auth.uid() or dc.user_b_id = auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.direct_conversations dc
      where dc.id = conversation_id
        and (dc.user_a_id = auth.uid() or dc.user_b_id = auth.uid())
    )
  );

-- ============================================================================
-- 12. CẤP QUYỀN & BẬT SUPABASE REALTIME PUBLICATION
-- ============================================================================
grant select on public.study_groups to anon, authenticated;
grant insert, update, delete on public.study_groups to authenticated;

grant select on public.study_group_members to anon, authenticated;
grant insert, delete on public.study_group_members to authenticated;

grant select on public.study_rooms to anon, authenticated;
grant insert, update, delete on public.study_rooms to authenticated;

grant select on public.study_room_messages to anon, authenticated;
grant insert, delete on public.study_room_messages to authenticated;

grant select, insert, update on public.direct_conversations to authenticated;
grant select, insert, update on public.direct_messages to authenticated;

do $$
declare
  v_tbl text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach v_tbl in array array[
      'study_room_messages',
      'direct_messages',
      'direct_conversations',
      'notifications'
    ]
    loop
      if not exists (
        select 1
        from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename = v_tbl
      ) then
        execute format('alter publication supabase_realtime add table public.%I', v_tbl);
      end if;
    end loop;
  end if;
end $$;


-- ============================================================================
-- 13. NÂNG CẤP TỔNG HỢP: CÀI ĐẶT, PHÒNG LUYỆN NÓI AGORA (<=5), ĐẤU TỪ VỰNG 1VS1
--     (An toàn chạy lại nhiều lần — chạy đoạn này trong Supabase SQL Editor)
-- ============================================================================

-- 13.1. Mở rộng USER_PROFILES + Bảng USER_SETTINGS & USER_BLOCKS
alter table public.user_profiles
  add column if not exists username text;

alter table public.user_profiles
  add column if not exists username_updated_at timestamptz;

alter table public.user_profiles
  add column if not exists invite_code text;

alter table public.user_profiles
  add column if not exists hide_from_leaderboard boolean not null default false;

create unique index if not exists uq_user_profiles_username
  on public.user_profiles (lower(username))
  where username is not null;

create unique index if not exists uq_user_profiles_invite_code
  on public.user_profiles (invite_code)
  where invite_code is not null;

do $$
begin
  if not exists (
    select 1 from information_schema.table_constraints
    where constraint_schema = 'public'
      and table_name = 'user_profiles'
      and constraint_name = 'chk_user_profiles_username_format'
  ) then
    alter table public.user_profiles
      add constraint chk_user_profiles_username_format
      check (username is null or username ~ '^[a-z0-9._]{3,20}$');
  end if;
end $$;

create table if not exists public.user_settings (
  user_id uuid primary key references public.user_profiles(id) on delete cascade,
  exam_track text not null default 'toeic' check (exam_track in ('toeic', 'ielts', 'general')),
  current_level text not null default '550–784',
  daily_minutes_goal integer not null default 30 check (daily_minutes_goal in (30, 45, 60, 180)),
  target_goal_label text not null default 'TOEIC 750',
  english_accent text not null default 'en-US' check (english_accent in ('en-US', 'en-GB')),
  allow_ai_sharing boolean not null default true,
  feed_visibility text not null default 'username' check (feed_visibility in ('none', 'anonymous', 'username')),
  hide_from_leaderboard boolean not null default false,
  hide_online_status boolean not null default false,
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.user_blocks (
  blocker_id uuid not null references public.user_profiles(id) on delete cascade,
  blocked_id uuid not null references public.user_profiles(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (blocker_id, blocked_id),
  constraint chk_user_blocks_no_self check (blocker_id <> blocked_id)
);

create index if not exists idx_user_blocks_blocker on public.user_blocks (blocker_id);

alter table public.user_settings enable row level security;
alter table public.user_blocks enable row level security;

drop policy if exists "user_settings_own_all" on public.user_settings;
create policy "user_settings_own_all"
  on public.user_settings
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "user_blocks_own_all" on public.user_blocks;
create policy "user_blocks_own_all"
  on public.user_blocks
  for all
  to authenticated
  using (auth.uid() = blocker_id)
  with check (auth.uid() = blocker_id);

grant select, insert, update, delete on public.user_settings to authenticated;
grant select, insert, delete on public.user_blocks to authenticated;

-- RPC chấp nhận lời mời kết bạn (tự động follow 2 chiều)
create or replace function public.accept_friend_invite(p_invite_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_inviter record;
begin
  if v_me is null then
    return jsonb_build_object('ok', false, 'error', 'Vui lòng đăng nhập.');
  end if;

  select id, display_name into v_inviter
  from public.user_profiles
  where invite_code = trim(p_invite_code)
  limit 1;

  if v_inviter.id is null then
    return jsonb_build_object('ok', false, 'error', 'Liên kết mời không tồn tại hoặc đã hết hạn.');
  end if;

  if v_inviter.id = v_me then
    return jsonb_build_object('ok', false, 'error', 'Đây là liên kết mời của chính bạn.');
  end if;

  insert into public.user_follows (follower_id, following_id)
  values (v_me, v_inviter.id)
  on conflict do nothing;

  insert into public.user_follows (follower_id, following_id)
  values (v_inviter.id, v_me)
  on conflict do nothing;

  return jsonb_build_object(
    'ok', true,
    'inviter_id', v_inviter.id,
    'inviter_name', coalesce(v_inviter.display_name, 'Bạn học')
  );
end;
$$;

grant execute on function public.accept_friend_invite(text) to authenticated;

-- RPC xóa toàn bộ dữ liệu người dùng khi xác nhận Xóa tài khoản
create or replace function public.delete_my_account_data()
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
begin
  if v_me is null then
    raise exception 'Unauthenticated';
  end if;

  delete from public.user_progress where user_id = v_me;
  delete from public.user_settings where user_id = v_me;
  delete from public.user_blocks where blocker_id = v_me or blocked_id = v_me;
  delete from public.user_profiles where id = v_me;
  delete from public.profiles where id = v_me;
  return true;
end;
$$;

grant execute on function public.delete_my_account_data() to authenticated;

-- 13.2. Mở rộng STUDY_ROOMS: Phòng Luyện nói (Agora, giới hạn cứng <= 5) & Phòng Riêng tư
alter table public.study_rooms
  add column if not exists room_type text not null default 'study';

alter table public.study_rooms
  add column if not exists is_private boolean not null default false;

alter table public.study_rooms
  add column if not exists password_hash text;

alter table public.study_rooms
  add column if not exists max_participants integer not null default 50;

do $$
begin
  if not exists (
    select 1 from information_schema.table_constraints
    where constraint_schema = 'public'
      and table_name = 'study_rooms'
      and constraint_name = 'chk_study_rooms_room_type'
  ) then
    alter table public.study_rooms
      add constraint chk_study_rooms_room_type
      check (room_type in ('study', 'speaking'));
  end if;

  if not exists (
    select 1 from information_schema.table_constraints
    where constraint_schema = 'public'
      and table_name = 'study_rooms'
      and constraint_name = 'chk_study_rooms_speaking_cap'
  ) then
    alter table public.study_rooms
      add constraint chk_study_rooms_speaking_cap
      check (max_participants >= 2 and (room_type <> 'speaking' or max_participants <= 5));
  end if;
end $$;

-- Seed 1 phòng luyện nói công khai mẫu (tối đa 5 người)
insert into public.study_rooms (name, topic, room_type, is_private, max_participants, pomodoro_minutes, break_minutes, is_active)
select 'Phòng Luyện nói IELTS & Giao tiếp', 'Thực hành nói tiếng Anh trực tiếp qua Mic/Camera — tối đa 5 người', 'speaking', false, 5, 25, 5, true
where not exists (
  select 1 from public.study_rooms where room_type = 'speaking'
);

-- RPC xác thực mật khẩu phòng phía server DB (không lộ password_hash về client)
create or replace function public.verify_study_room_password(
  p_room_id uuid,
  p_password_hash text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room record;
begin
  select is_private, password_hash into v_room
  from public.study_rooms
  where id = p_room_id and is_active = true
  limit 1;

  if not found then
    return false;
  end if;

  if coalesce(v_room.is_private, false) = false then
    return true;
  end if;

  return v_room.password_hash is not null
    and p_password_hash is not null
    and v_room.password_hash = trim(p_password_hash);
end;
$$;

grant execute on function public.verify_study_room_password(uuid, text) to anon, authenticated;

-- 13.3. ĐẤU TRƯỜNG THI ĐẤU TỪ VỰNG 1VS1 (VOCAB BATTLE ARENA)
create table if not exists public.vocab_battle_rooms (
  id uuid primary key default gen_random_uuid(),
  room_code text not null unique,
  host_id uuid not null references public.user_profiles(id) on delete cascade,
  host_name text not null default 'Đấu thủ 1',
  guest_id uuid references public.user_profiles(id) on delete set null,
  guest_name text,
  deck_filter text not null default 'all' check (deck_filter in ('all', 'oxford-a1-b1', 'oxford-b2-c1', 'toeic')),
  question_count integer not null default 10 check (question_count in (10, 15, 20)),
  seconds_per_question integer not null default 10 check (seconds_per_question in (10, 15)),
  is_private boolean not null default false,
  password_hash text,
  status text not null default 'waiting' check (status in ('waiting', 'playing', 'finished')),
  questions jsonb not null default '[]'::jsonb,
  winner_id uuid references public.user_profiles(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_vocab_battle_rooms_status
  on public.vocab_battle_rooms (status, created_at desc);

create table if not exists public.vocab_battle_queue (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.user_profiles(id) on delete cascade,
  display_name text not null default 'Học viên',
  deck_filter text not null default 'all' check (deck_filter in ('all', 'oxford-a1-b1', 'oxford-b2-c1', 'toeic')),
  room_id uuid not null references public.vocab_battle_rooms(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_vocab_battle_queue_deck
  on public.vocab_battle_queue (deck_filter, created_at asc);

create table if not exists public.vocab_battle_participants (
  room_id uuid not null references public.vocab_battle_rooms(id) on delete cascade,
  user_id uuid not null references public.user_profiles(id) on delete cascade,
  display_name text not null default 'Học viên',
  score integer not null default 0 check (score >= 0),
  correct_count integer not null default 0 check (correct_count >= 0),
  total_questions integer not null default 10 check (total_questions > 0),
  finished_at timestamptz,
  primary key (room_id, user_id)
);

alter table public.vocab_battle_rooms enable row level security;
alter table public.vocab_battle_queue enable row level security;
alter table public.vocab_battle_participants enable row level security;

drop policy if exists "vocab_battle_rooms_select_all" on public.vocab_battle_rooms;
create policy "vocab_battle_rooms_select_all"
  on public.vocab_battle_rooms
  for select
  to anon, authenticated
  using (true);

drop policy if exists "vocab_battle_rooms_insert_auth" on public.vocab_battle_rooms;
create policy "vocab_battle_rooms_insert_auth"
  on public.vocab_battle_rooms
  for insert
  to authenticated
  with check (auth.uid() = host_id);

drop policy if exists "vocab_battle_rooms_update_participants" on public.vocab_battle_rooms;
create policy "vocab_battle_rooms_update_participants"
  on public.vocab_battle_rooms
  for update
  to authenticated
  using (
    auth.uid() = host_id
    or auth.uid() = guest_id
    or (status = 'waiting' and guest_id is null)
  );

drop policy if exists "vocab_battle_rooms_delete_host" on public.vocab_battle_rooms;
create policy "vocab_battle_rooms_delete_host"
  on public.vocab_battle_rooms
  for delete
  to authenticated
  using (auth.uid() = host_id and status = 'waiting');

drop policy if exists "vocab_battle_queue_own" on public.vocab_battle_queue;
create policy "vocab_battle_queue_own"
  on public.vocab_battle_queue
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "vocab_battle_participants_select_all" on public.vocab_battle_participants;
create policy "vocab_battle_participants_select_all"
  on public.vocab_battle_participants
  for select
  to anon, authenticated
  using (true);

drop policy if exists "vocab_battle_participants_upsert_own" on public.vocab_battle_participants;
create policy "vocab_battle_participants_upsert_own"
  on public.vocab_battle_participants
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select on public.vocab_battle_rooms to anon, authenticated;
grant insert, update, delete on public.vocab_battle_rooms to authenticated;
grant select, insert, delete on public.vocab_battle_queue to authenticated;
grant select on public.vocab_battle_participants to anon, authenticated;
grant insert, update on public.vocab_battle_participants to authenticated;

-- RPC kiểm tra mật khẩu phòng đấu 1vs1
create or replace function public.verify_battle_room_password(
  p_room_id uuid,
  p_password_hash text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room record;
begin
  select is_private, password_hash into v_room
  from public.vocab_battle_rooms
  where id = p_room_id
  limit 1;

  if not found then
    return false;
  end if;

  if coalesce(v_room.is_private, false) = false then
    return true;
  end if;

  return v_room.password_hash is not null
    and p_password_hash is not null
    and v_room.password_hash = trim(p_password_hash);
end;
$$;

grant execute on function public.verify_battle_room_password(uuid, text) to anon, authenticated;

-- RPC ghép trận ngẫu nhiên 1vs1 an toàn (FOR UPDATE SKIP LOCKED chống race condition)
create or replace function public.find_or_create_vocab_match(
  p_deck_filter text,
  p_question_count integer,
  p_seconds_per_question integer,
  p_questions jsonb,
  p_display_name text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_waiting record;
  v_new_room_id uuid;
  v_code text;
begin
  if v_me is null then
    raise exception 'Unauthenticated';
  end if;

  -- Dọn hàng đợi cũ quá 3 phút
  delete from public.vocab_battle_queue
  where created_at < timezone('utc', now()) - interval '3 minutes'
     or user_id = v_me;

  -- Tìm 1 đối thủ khác đang chờ cùng bộ từ (khóa dòng an toàn tránh race condition)
  select q.id as queue_id, q.room_id, q.user_id
  into v_waiting
  from public.vocab_battle_queue q
  join public.vocab_battle_rooms r on r.id = q.room_id
  where q.deck_filter = p_deck_filter
    and q.user_id <> v_me
    and r.status = 'waiting'
    and r.guest_id is null
  order by q.created_at asc
  limit 1
  for update of q skip locked;

  if v_waiting.room_id is not null then
    delete from public.vocab_battle_queue where id = v_waiting.queue_id;

    update public.vocab_battle_rooms
      set guest_id = v_me,
          guest_name = coalesce(nullif(trim(p_display_name), ''), 'Đối thủ'),
          status = 'playing'
      where id = v_waiting.room_id;

    return jsonb_build_object('matched', true, 'room_id', v_waiting.room_id);
  end if;

  v_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  insert into public.vocab_battle_rooms (
    room_code,
    host_id,
    host_name,
    deck_filter,
    question_count,
    seconds_per_question,
    is_private,
    status,
    questions
  )
  values (
    v_code,
    v_me,
    coalesce(nullif(trim(p_display_name), ''), 'Đấu thủ 1'),
    case when p_deck_filter in ('all', 'oxford-a1-b1', 'oxford-b2-c1', 'toeic') then p_deck_filter else 'all' end,
    case when p_question_count in (10, 15, 20) then p_question_count else 10 end,
    case when p_seconds_per_question in (10, 15) then p_seconds_per_question else 10 end,
    false,
    'waiting',
    coalesce(p_questions, '[]'::jsonb)
  )
  returning id into v_new_room_id;

  insert into public.vocab_battle_queue (user_id, display_name, deck_filter, room_id)
  values (
    v_me,
    coalesce(nullif(trim(p_display_name), ''), 'Đấu thủ 1'),
    case when p_deck_filter in ('all', 'oxford-a1-b1', 'oxford-b2-c1', 'toeic') then p_deck_filter else 'all' end,
    v_new_room_id
  );

  return jsonb_build_object('matched', false, 'room_id', v_new_room_id);
end;
$$;

grant execute on function public.find_or_create_vocab_match(text, integer, integer, jsonb, text) to authenticated;

-- Thêm bảng Battle vào Supabase Realtime publication
do $$
declare
  v_tbl text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach v_tbl in array array[
      'vocab_battle_rooms',
      'vocab_battle_participants'
    ]
    loop
      if not exists (
        select 1
        from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename = v_tbl
      ) then
        execute format('alter publication supabase_realtime add table public.%I', v_tbl);
      end if;
    end loop;
  end if;
end $$;


-- ============================================================================
-- 14. GAMIFICATION ĐỢT 1: BIO ĐA SẮC, KIM CƯƠNG, NHIỆM VỤ, TÚI ĐỒ,
--     ĐẤU 1VS1 (GÕ TỪ + CƠN MƯA TỪ VỰNG) & THƯỞNG BXH TUẦN / THÁNG
--     (An toàn chạy lại nhiều lần — chạy mục 14 trong Supabase SQL Editor)
-- ============================================================================

-- 14.1. Mở rộng USER_PROFILES (Bio HTML đa sắc, Kim cương, Level, XP Boost, BXH Tuần/Tháng)
alter table public.user_profiles
  add column if not exists bio_html text;

alter table public.user_profiles
  add column if not exists diamonds integer not null default 120;

alter table public.user_profiles
  add column if not exists level integer not null default 1;

alter table public.user_profiles
  add column if not exists active_xp_boost_until timestamptz;

alter table public.user_profiles
  add column if not exists weekly_xp integer not null default 0;

alter table public.user_profiles
  add column if not exists monthly_xp integer not null default 0;

alter table public.user_profiles
  add column if not exists rank_badge text;

create index if not exists idx_user_profiles_weekly_xp
  on public.user_profiles (weekly_xp desc, xp desc);

create index if not exists idx_user_profiles_monthly_xp
  on public.user_profiles (monthly_xp desc, xp desc);

-- 14.2. Mở rộng VOCAB_BATTLE_ROOMS & QUEUE hỗ trợ 3 chế độ đấu (multiple_choice | typing | word_rain)
alter table public.vocab_battle_rooms
  add column if not exists battle_mode text not null default 'multiple_choice';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'chk_vocab_battle_mode'
  ) then
    alter table public.vocab_battle_rooms
      add constraint chk_vocab_battle_mode
      check (battle_mode in ('multiple_choice', 'typing', 'word_rain'));
  end if;
end $$;

alter table public.vocab_battle_queue
  add column if not exists battle_mode text not null default 'multiple_choice';

-- Cập nhật RPC ghép trận nhanh có phân tách theo chế độ đấu (battle_mode)
create or replace function public.find_or_create_vocab_match(
  p_deck_filter text,
  p_question_count integer,
  p_seconds_per_question integer,
  p_questions jsonb,
  p_display_name text,
  p_battle_mode text default 'multiple_choice'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_mode text := case when p_battle_mode in ('multiple_choice', 'typing', 'word_rain') then p_battle_mode else 'multiple_choice' end;
  v_deck text := case when p_deck_filter in ('all', 'oxford-a1-b1', 'oxford-b2-c1', 'toeic') then p_deck_filter else 'all' end;
  v_queue_row record;
  v_new_room_id uuid;
  v_room_code text;
begin
  if v_me is null then
    raise exception 'Authentication required';
  end if;

  delete from public.vocab_battle_queue where user_id = v_me;

  select q.id, q.user_id, q.room_id
  into v_queue_row
  from public.vocab_battle_queue q
  join public.vocab_battle_rooms r on r.id = q.room_id
  where q.user_id <> v_me
    and q.battle_mode = v_mode
    and (q.deck_filter = v_deck or v_deck = 'all' or q.deck_filter = 'all')
    and r.status = 'waiting'
    and r.is_private = false
    and r.guest_id is null
  order by q.created_at asc
  for update skip locked
  limit 1;

  if found then
    update public.vocab_battle_rooms
    set guest_id = v_me,
        guest_name = coalesce(nullif(trim(p_display_name), ''), 'Đấu thủ 2'),
        status = 'playing'
    where id = v_queue_row.room_id
      and guest_id is null;

    delete from public.vocab_battle_queue where id = v_queue_row.id;

    return jsonb_build_object('matched', true, 'room_id', v_queue_row.room_id);
  end if;

  v_room_code := upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));

  insert into public.vocab_battle_rooms (
    room_code,
    host_id,
    host_name,
    battle_mode,
    deck_filter,
    question_count,
    seconds_per_question,
    is_private,
    status,
    questions
  )
  values (
    v_room_code,
    v_me,
    coalesce(nullif(trim(p_display_name), ''), 'Đấu thủ 1'),
    v_mode,
    v_deck,
    case when p_question_count in (10, 15, 20) then p_question_count else 10 end,
    case when p_seconds_per_question in (10, 15) then p_seconds_per_question else 10 end,
    false,
    'waiting',
    coalesce(p_questions, '[]'::jsonb)
  )
  returning id into v_new_room_id;

  insert into public.vocab_battle_queue (user_id, display_name, deck_filter, battle_mode, room_id)
  values (
    v_me,
    coalesce(nullif(trim(p_display_name), ''), 'Đấu thủ 1'),
    v_deck,
    v_mode,
    v_new_room_id
  );

  return jsonb_build_object('matched', false, 'room_id', v_new_room_id);
end;
$$;

grant execute on function public.find_or_create_vocab_match(text, integer, integer, jsonb, text, text) to authenticated;

-- 14.3. Bảng DIAMOND_TRANSACTIONS (Lịch sử thu chi Kim cương minh bạch)
create table if not exists public.diamond_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  source text not null,
  amount integer not null,
  description text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_diamond_tx_user_created
  on public.diamond_transactions (user_id, created_at desc);

alter table public.diamond_transactions enable row level security;

drop policy if exists "diamond_tx_select_own" on public.diamond_transactions;
create policy "diamond_tx_select_own"
  on public.diamond_transactions for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "diamond_tx_insert_own" on public.diamond_transactions;
create policy "diamond_tx_insert_own"
  on public.diamond_transactions for insert
  to authenticated
  with check (auth.uid() = user_id);

-- 14.4. Bảng USER_QUESTS (Tiến độ & nhận thưởng nhiệm vụ Ngày / Tuần / Tháng)
create table if not exists public.user_quests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  quest_id text not null,
  period text not null check (period in ('daily', 'weekly', 'monthly')),
  period_key text not null,
  progress integer not null default 0,
  claimed_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (user_id, quest_id, period_key)
);

create index if not exists idx_user_quests_user_period
  on public.user_quests (user_id, period, period_key);

alter table public.user_quests enable row level security;

drop policy if exists "user_quests_select_own" on public.user_quests;
create policy "user_quests_select_own"
  on public.user_quests for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "user_quests_upsert_own" on public.user_quests;
create policy "user_quests_upsert_own"
  on public.user_quests for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "user_quests_update_own" on public.user_quests;
create policy "user_quests_update_own"
  on public.user_quests for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 14.5. Bảng USER_INVENTORY (Kho thẻ vật phẩm: streak_freeze, xp_boost_2x, rain_shield, battle_hint)
create table if not exists public.user_inventory (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  item_id text not null check (item_id in ('streak_freeze', 'xp_boost_2x', 'rain_shield', 'battle_hint')),
  quantity integer not null default 0 check (quantity >= 0),
  updated_at timestamptz not null default now(),
  unique (user_id, item_id)
);

create index if not exists idx_user_inventory_user
  on public.user_inventory (user_id);

alter table public.user_inventory enable row level security;

drop policy if exists "user_inventory_select_own" on public.user_inventory;
create policy "user_inventory_select_own"
  on public.user_inventory for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "user_inventory_insert_own" on public.user_inventory;
create policy "user_inventory_insert_own"
  on public.user_inventory for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "user_inventory_update_own" on public.user_inventory;
create policy "user_inventory_update_own"
  on public.user_inventory for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 14.6. Bảng LEADERBOARD_REWARDS (Ghi nhận thưởng BXH Tuần & Tháng Top 1–10)
create table if not exists public.leaderboard_rewards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  period text not null check (period in ('weekly', 'monthly')),
  period_key text not null,
  rank_position integer not null check (rank_position between 1 and 10),
  diamonds_awarded integer not null default 0,
  badge_code text not null default 'top10',
  claimed_at timestamptz not null default now(),
  unique (user_id, period, period_key)
);

create index if not exists idx_leaderboard_rewards_user
  on public.leaderboard_rewards (user_id, claimed_at desc);

alter table public.leaderboard_rewards enable row level security;

drop policy if exists "leaderboard_rewards_select_own" on public.leaderboard_rewards;
create policy "leaderboard_rewards_select_own"
  on public.leaderboard_rewards for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "leaderboard_rewards_insert_own" on public.leaderboard_rewards;
create policy "leaderboard_rewards_insert_own"
  on public.leaderboard_rewards for insert
  to authenticated
  with check (auth.uid() = user_id);


-- ============================================================================
-- 15. GAMIFICATION ĐỢT 2: CỬA HÀNG VẬT PHẨM 3D, NHÂN VẬT 3D & RƯƠNG BÍ ẨN
--     (An toàn chạy lại nhiều lần — chạy mục 15 trong Supabase SQL Editor)
-- ============================================================================

-- 15.1. Danh mục vật phẩm Cửa hàng 3D (SHOP_ITEMS)
create table if not exists public.shop_items (
  id text primary key,
  slot text not null check (
    slot in ('character', 'hat', 'glasses', 'companion_orbit', 'pedestal', 'skin', 'frame', 'title')
  ),
  name text not null,
  rarity text not null check (rarity in ('common', 'rare', 'epic', 'legendary')),
  price_diamonds integer not null default 0 check (price_diamonds >= 0),
  unlock_level integer,
  is_default_free boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.shop_items enable row level security;

drop policy if exists "shop_items_public_read" on public.shop_items;
create policy "shop_items_public_read"
  on public.shop_items for select
  to anon, authenticated
  using (true);

-- Seed danh mục chuẩn (idempotent upsert)
insert into public.shop_items (id, slot, name, rarity, price_diamonds, unlock_level, is_default_free)
values
  ('scholar_owl', 'character', 'Cú Học Giả (Scholar Owl)', 'common', 0, null, true),
  ('crystal_fox', 'character', 'Cáo Tinh Thể (Crystal Fox)', 'epic', 180, 5, false),
  ('astro_bot', 'character', 'Phi Hành Gia Tri Thức (Astro Bot)', 'legendary', 260, 10, false),
  ('hat_none', 'hat', 'Không đội mũ', 'common', 0, null, true),
  ('hat_grad_cap', 'hat', 'Mũ Tốt Nghiệp', 'common', 60, null, false),
  ('hat_headphones', 'hat', 'Tai Nghe Studio', 'rare', 95, null, false),
  ('hat_wizard', 'hat', 'Mũ Phù Thủy Tri Thức', 'epic', 150, null, false),
  ('hat_halo', 'hat', 'Vòng Hào Quang', 'epic', 210, null, false),
  ('hat_royal_crown', 'hat', 'Vương Miện Hoàng Kim', 'legendary', 360, null, false),
  ('glasses_none', 'glasses', 'Không đeo kính', 'common', 0, null, true),
  ('glasses_round', 'glasses', 'Kính Tri Thức Gọng Tròn', 'common', 50, null, false),
  ('glasses_monocle', 'glasses', 'Kính Một Mắt Cổ Điển', 'rare', 110, null, false),
  ('glasses_cyber', 'glasses', 'Kính Râm Cyberpunk', 'epic', 175, null, false),
  ('orbit_none', 'companion_orbit', 'Không gắn vệ tinh', 'common', 0, null, true),
  ('orbit_book', 'companion_orbit', 'Sách Phép Bay Lơ Lửng', 'rare', 90, null, false),
  ('orbit_planet', 'companion_orbit', 'Quả Cầu Hành Tinh Mini', 'rare', 140, null, false),
  ('orbit_star', 'companion_orbit', 'Sao Kim Cương Xoay Quanh', 'epic', 220, null, false),
  ('orbit_trophy', 'companion_orbit', 'Cúp Vàng TOEIC', 'legendary', 340, null, false),
  ('pedestal_wood', 'pedestal', 'Bệ Gỗ Học Thuật', 'common', 0, null, true),
  ('pedestal_crystal', 'pedestal', 'Đế Pha Lê Xanh', 'rare', 100, null, false),
  ('pedestal_cloud', 'pedestal', 'Bệ Mây Lơ Lửng', 'epic', 160, null, false),
  ('pedestal_rune', 'pedestal', 'Vòng Ma Pháp Phát Sáng', 'legendary', 280, null, false),
  ('skin_cobalt', 'skin', 'Xanh Cobalt', 'common', 0, null, true),
  ('skin_emerald', 'skin', 'Ngọc Lục Bảo', 'common', 75, null, false),
  ('skin_sunset', 'skin', 'Hoàng Hôn', 'rare', 120, null, false),
  ('skin_galaxy', 'skin', 'Ngân Hà', 'epic', 195, null, false),
  ('skin_platinum', 'skin', 'Bạch Kim', 'legendary', 310, null, false),
  ('frame_none', 'frame', 'Khung mặc định', 'common', 0, null, true),
  ('frame_cobalt', 'frame', 'Khung Viền Cobalt', 'common', 60, null, false),
  ('frame_emerald', 'frame', 'Khung Ngọc Lục Bảo', 'rare', 90, null, false),
  ('frame_gold', 'frame', 'Khung Hào Quang Vàng', 'epic', 180, null, false),
  ('frame_prism', 'frame', 'Khung Lăng Kính Huyền Thoại', 'legendary', 280, null, false),
  ('title_none', 'title', 'Không gắn danh hiệu', 'common', 0, null, true),
  ('title_scholar', 'title', 'Học giả Chuyên cần', 'common', 50, null, false),
  ('title_speedster', 'title', 'Tia Chớp Từ Vựng', 'rare', 110, null, false),
  ('title_toeic_master', 'title', 'Chinh phục TOEIC 900+', 'epic', 190, null, false),
  ('title_legend', 'title', 'Huyền thoại Ngôn ngữ', 'legendary', 300, null, false)
on conflict (id) do update
set slot = excluded.slot,
    name = excluded.name,
    rarity = excluded.rarity,
    price_diamonds = excluded.price_diamonds,
    unlock_level = excluded.unlock_level,
    is_default_free = excluded.is_default_free;

-- 15.2. Tủ đồ vật phẩm đã sở hữu của học viên (USER_COSMETICS)
create table if not exists public.user_cosmetics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  item_id text not null references public.shop_items (id) on delete cascade,
  acquired_at timestamptz not null default now(),
  unique (user_id, item_id)
);

create index if not exists idx_user_cosmetics_user
  on public.user_cosmetics (user_id);

alter table public.user_cosmetics enable row level security;

drop policy if exists "user_cosmetics_select_own" on public.user_cosmetics;
create policy "user_cosmetics_select_own"
  on public.user_cosmetics for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "user_cosmetics_insert_own" on public.user_cosmetics;
create policy "user_cosmetics_insert_own"
  on public.user_cosmetics for insert
  to authenticated
  with check (auth.uid() = user_id);

-- 15.3. Cấu hình Nhân vật 3D công khai của học viên (USER_AVATAR_CONFIG)
create table if not exists public.user_avatar_config (
  user_id uuid primary key references auth.users (id) on delete cascade,
  config jsonb not null default '{
    "character": "scholar_owl",
    "hat": "hat_none",
    "glasses": "glasses_none",
    "companion_orbit": "orbit_none",
    "pedestal": "pedestal_wood",
    "skin": "skin_cobalt",
    "frame": "frame_none",
    "title": "title_none"
  }'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_avatar_config enable row level security;

drop policy if exists "user_avatar_config_public_read" on public.user_avatar_config;
create policy "user_avatar_config_public_read"
  on public.user_avatar_config for select
  to anon, authenticated
  using (true);

drop policy if exists "user_avatar_config_upsert_own" on public.user_avatar_config;
create policy "user_avatar_config_upsert_own"
  on public.user_avatar_config for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "user_avatar_config_update_own" on public.user_avatar_config;
create policy "user_avatar_config_update_own"
  on public.user_avatar_config for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 15.4. RPC nguyên tử mua vật phẩm 3D (trừ kim cương phía DB, chống mua âm tiền)
create or replace function public.purchase_shop_item(
  p_item_id text,
  p_price_diamonds integer default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_item record;
  v_price integer;
  v_balance integer;
begin
  if v_me is null then
    raise exception 'Authentication required';
  end if;

  select * into v_item from public.shop_items where id = p_item_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Vật phẩm không tồn tại');
  end if;

  if exists (
    select 1 from public.user_cosmetics where user_id = v_me and item_id = p_item_id
  ) then
    return jsonb_build_object('ok', true, 'already_owned', true);
  end if;

  v_price := greatest(0, coalesce(v_item.price_diamonds, p_price_diamonds, 0));

  select diamonds into v_balance
  from public.user_profiles
  where id = v_me
  for update;

  if v_balance is null then
    return jsonb_build_object('ok', false, 'error', 'Chưa tìm thấy hồ sơ người dùng');
  end if;

  if v_balance < v_price then
    return jsonb_build_object('ok', false, 'error', 'Không đủ Kim cương');
  end if;

  update public.user_profiles
  set diamonds = diamonds - v_price
  where id = v_me;

  insert into public.user_cosmetics (user_id, item_id)
  values (v_me, p_item_id)
  on conflict (user_id, item_id) do nothing;

  if v_price > 0 then
    insert into public.diamond_transactions (user_id, source, amount, description)
    values (v_me, 'shop_purchase', -v_price, 'Mua trang bị 3D: ' || v_item.name);
  end if;

  return jsonb_build_object(
    'ok', true,
    'item_id', p_item_id,
    'new_balance', v_balance - v_price
  );
end;
$$;

grant execute on function public.purchase_shop_item(text, integer) to authenticated;

-- 15.5. RPC nguyên tử mở Rương Bí Ẩn (trừ giá rương, hoàn 50% nếu trùng)
create or replace function public.open_mystery_crate(
  p_crate_id text,
  p_cost_diamonds integer,
  p_rolled_item_id text,
  p_refund_diamonds integer default 0
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_item record;
  v_balance integer;
  v_cost integer := greatest(0, coalesce(p_cost_diamonds, 0));
  v_is_dup boolean := false;
  v_refund integer := 0;
begin
  if v_me is null then
    raise exception 'Authentication required';
  end if;

  select * into v_item from public.shop_items where id = p_rolled_item_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Vật phẩm thưởng không hợp lệ');
  end if;

  select diamonds into v_balance
  from public.user_profiles
  where id = v_me
  for update;

  if v_balance is null or v_balance < v_cost then
    return jsonb_build_object('ok', false, 'error', 'Không đủ Kim cương để mở rương');
  end if;

  select exists (
    select 1 from public.user_cosmetics where user_id = v_me and item_id = p_rolled_item_id
  ) into v_is_dup;

  if v_is_dup then
    v_refund := greatest(0, round(v_item.price_diamonds * 0.5)::integer);
  else
    insert into public.user_cosmetics (user_id, item_id)
    values (v_me, p_rolled_item_id)
    on conflict (user_id, item_id) do nothing;
  end if;

  update public.user_profiles
  set diamonds = greatest(0, diamonds - v_cost + v_refund)
  where id = v_me;

  if v_cost > 0 then
    insert into public.diamond_transactions (user_id, source, amount, description)
    values (v_me, 'shop_purchase', -v_cost, 'Mở Rương Bí Ẩn: ' || p_crate_id);
  end if;

  if v_refund > 0 then
    insert into public.diamond_transactions (user_id, source, amount, description)
    values (v_me, 'quest_claim', v_refund, 'Hoàn 50% Kim cương trùng vật phẩm: ' || v_item.name);
  end if;

  return jsonb_build_object(
    'ok', true,
    'item_id', p_rolled_item_id,
    'is_duplicate', v_is_dup,
    'refund_diamonds', v_refund,
    'new_balance', greatest(0, v_balance - v_cost + v_refund)
  );
end;
$$;

grant execute on function public.open_mystery_crate(text, integer, text, integer) to authenticated;
