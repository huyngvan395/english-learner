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
