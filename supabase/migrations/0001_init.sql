-- HarmonyGift schema (tables + indexes)

create extension if not exists pgcrypto;

-- Users (managed by Clerk, mirrored here for relations)
create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  clerk_id text unique not null,
  email text not null,
  name text,
  credits int not null default 1,
  stripe_customer_id text,
  stripe_subscription_id text,
  created_at timestamptz not null default now()
);

-- Recipients
create table if not exists public.recipients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id),
  name text not null,
  relationship text,
  email text,
  created_at timestamptz not null default now()
);

-- Occasions
create table if not exists public.occasions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id),
  recipient_id uuid references public.recipients(id),
  label text not null,
  date date,
  created_at timestamptz not null default now()
);

-- Songs
create table if not exists public.songs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id),
  recipient_id uuid references public.recipients(id),
  occasion_id uuid references public.occasions(id),
  title text,
  slug text unique not null,
  genre text not null,
  mood text not null,
  status text not null default 'drafting',
  memory_object jsonb,
  lyric_variants jsonb,
  selected_lyrics jsonb,
  lyric_timestamps jsonb,
  audio_url text,
  dedication_url text,
  beat_id text,
  photos jsonb,
  creator_note text,
  drop_at timestamptz,
  delivered_at timestamptz,
  play_count int not null default 0,
  created_at timestamptz not null default now(),
  constraint songs_genre_check check (genre in ('afrobeat', 'rap', 'rnb', 'soul')),
  constraint songs_mood_check check (mood in ('nostalgic', 'hype', 'romantic')),
  constraint songs_status_check check (status in ('drafting', 'mastering', 'delivered'))
);

-- Song plays (for activity feed and analytics)
create table if not exists public.song_plays (
  id uuid primary key default gen_random_uuid(),
  song_id uuid references public.songs(id),
  played_at timestamptz not null default now(),
  is_first_listen boolean not null default false
);

-- Activity feed
create table if not exists public.activity (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id),
  song_id uuid references public.songs(id),
  type text not null,
  metadata jsonb,
  created_at timestamptz not null default now()
);

-- Unlock notification opt-ins
create table if not exists public.unlock_notifications (
  id uuid primary key default gen_random_uuid(),
  song_id uuid references public.songs(id),
  email text not null,
  sent boolean not null default false,
  created_at timestamptz not null default now(),
  constraint unlock_notifications_song_email_unique unique (song_id, email)
);

-- Biographer sessions (pre-song, progressive memory capture)
create table if not exists public.biographer_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id),
  messages jsonb not null default '[]'::jsonb,
  memory_object jsonb not null default '{}'::jsonb,
  memories_captured int not null default 0,
  finalized boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_biographer_sessions_updated_at on public.biographer_sessions;
create trigger trg_biographer_sessions_updated_at
before update on public.biographer_sessions
for each row execute function public.set_updated_at();

-- Indexes
create index if not exists songs_user_created_at_idx on public.songs (user_id, created_at desc);
create index if not exists songs_slug_idx on public.songs (slug);
create index if not exists activity_user_created_at_idx on public.activity (user_id, created_at desc);
create index if not exists song_plays_song_played_at_idx on public.song_plays (song_id, played_at desc);
create index if not exists unlock_notifications_song_sent_idx on public.unlock_notifications (song_id, sent);

