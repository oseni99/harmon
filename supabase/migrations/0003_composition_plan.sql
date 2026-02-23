-- Add composition_plan column for ElevenLabs Music integration
alter table public.songs 
add column if not exists composition_plan jsonb;

-- Add job_id to track audio generation job
alter table public.songs 
add column if not exists job_id text;

comment on column public.songs.composition_plan is 'ElevenLabs Music composition plan JSON structure';
comment on column public.songs.job_id is 'BullMQ job ID for audio generation tracking';
