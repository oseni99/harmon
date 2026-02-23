-- Add name column to biographer_sessions for better identification
ALTER TABLE public.biographer_sessions ADD COLUMN IF NOT EXISTS name text;

-- Comment for documentation
COMMENT ON COLUMN public.biographer_sessions.name IS 'Optional user-provided name/tag for the session';
