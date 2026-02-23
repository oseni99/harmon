-- RLS policies for direct browser Supabase access (Clerk JWT template `supabase`)

alter table public.users enable row level security;
alter table public.recipients enable row level security;
alter table public.occasions enable row level security;
alter table public.songs enable row level security;
alter table public.song_plays enable row level security;
alter table public.activity enable row level security;
alter table public.unlock_notifications enable row level security;
alter table public.biographer_sessions enable row level security;

-- Helper expression: ((auth.jwt() ->> 'user_id')::uuid)

-- users
drop policy if exists "Users can read own row" on public.users;
create policy "Users can read own row"
on public.users for select
using (id = (auth.jwt() ->> 'user_id')::uuid);

drop policy if exists "Users can update own row" on public.users;
create policy "Users can update own row"
on public.users for update
using (id = (auth.jwt() ->> 'user_id')::uuid)
with check (id = (auth.jwt() ->> 'user_id')::uuid);

-- recipients
drop policy if exists "Users can CRUD own recipients" on public.recipients;
create policy "Users can CRUD own recipients"
on public.recipients
for all
using (user_id = (auth.jwt() ->> 'user_id')::uuid)
with check (user_id = (auth.jwt() ->> 'user_id')::uuid);

-- occasions
drop policy if exists "Users can CRUD own occasions" on public.occasions;
create policy "Users can CRUD own occasions"
on public.occasions
for all
using (user_id = (auth.jwt() ->> 'user_id')::uuid)
with check (user_id = (auth.jwt() ->> 'user_id')::uuid);

-- songs
drop policy if exists "Users can read own songs" on public.songs;
create policy "Users can read own songs"
on public.songs for select
using (user_id = (auth.jwt() ->> 'user_id')::uuid);

drop policy if exists "Users can insert own songs" on public.songs;
create policy "Users can insert own songs"
on public.songs for insert
with check (user_id = (auth.jwt() ->> 'user_id')::uuid);

drop policy if exists "Users can update own songs" on public.songs;
create policy "Users can update own songs"
on public.songs for update
using (user_id = (auth.jwt() ->> 'user_id')::uuid)
with check (user_id = (auth.jwt() ->> 'user_id')::uuid);

drop policy if exists "Users can delete drafting songs" on public.songs;
create policy "Users can delete drafting songs"
on public.songs for delete
using (
  user_id = (auth.jwt() ->> 'user_id')::uuid
  and status = 'drafting'
);

-- activity
drop policy if exists "Users can CRUD own activity" on public.activity;
create policy "Users can CRUD own activity"
on public.activity
for all
using (user_id = (auth.jwt() ->> 'user_id')::uuid)
with check (user_id = (auth.jwt() ->> 'user_id')::uuid);

-- biographer_sessions
drop policy if exists "Users can CRUD own biographer sessions" on public.biographer_sessions;
create policy "Users can CRUD own biographer sessions"
on public.biographer_sessions
for all
using (user_id = (auth.jwt() ->> 'user_id')::uuid)
with check (user_id = (auth.jwt() ->> 'user_id')::uuid);

-- song_plays (creator can read plays for their songs)
drop policy if exists "Users can read plays for their songs" on public.song_plays;
create policy "Users can read plays for their songs"
on public.song_plays for select
using (
  exists (
    select 1 from public.songs
    where public.songs.id = public.song_plays.song_id
      and public.songs.user_id = (auth.jwt() ->> 'user_id')::uuid
  )
);

-- unlock_notifications (creator can read opt-ins for their songs)
drop policy if exists "Users can read unlock notifications for their songs" on public.unlock_notifications;
create policy "Users can read unlock notifications for their songs"
on public.unlock_notifications for select
using (
  exists (
    select 1 from public.songs
    where public.songs.id = public.unlock_notifications.song_id
      and public.songs.user_id = (auth.jwt() ->> 'user_id')::uuid
  )
);

-- Realtime publication (best-effort; may be a no-op depending on project configuration)
do $$
begin
  begin
    alter publication supabase_realtime add table public.songs;
  exception when duplicate_object then
    null;
  end;

  begin
    alter publication supabase_realtime add table public.activity;
  exception when duplicate_object then
    null;
  end;
end;
$$;

