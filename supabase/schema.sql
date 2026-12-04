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
