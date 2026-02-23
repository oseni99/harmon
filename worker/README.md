# HarmonyGift Worker

This is a separate long-running BullMQ worker process for:
- Audio generation (`generate_audio`)
- Timed delivery + emails (`deliver_song`)

## Run locally
From repo root:
- Install deps: `pnpm -C worker install`
- Start: `pnpm -C worker dev`

The worker expects the same environment variables as the Next.js app (see `.env.example`).

### Audio generation
- By default, `generate_audio` prefers Eleven Music (requires `ELEVENLABS_API_KEY`, paid feature).
- Set `ELEVEN_MUSIC_ENABLED=false` to force the beat+TTS fallback (requires `ELEVENLABS_VOICE_ID` + beats in R2).

### Env loading
For local development, the worker will automatically load:
- repo root `.env` / `.env.local`
- and optionally `worker/.env` / `worker/.env.local` (overrides)
