# Supabase setup

This repo includes SQL migrations under `supabase/migrations/`.

## Apply schema + RLS
1. Create a Supabase project.
2. Open **SQL Editor**.
3. Run migrations in order:
   - `supabase/migrations/0001_init.sql`
   - `supabase/migrations/0002_rls.sql`

## Realtime
`0002_rls.sql` adds `songs` + `activity` to the `supabase_realtime` publication. If your project uses a different publication name, add the tables in the Supabase Dashboard:
- Database → Replication → Publications

## Clerk → Supabase JWT (required for RLS)
This project assumes Clerk issues a JWT with a `user_id` UUID claim (the mirrored `users.id` value in Postgres).

### Clerk
1. Create a JWT template named `supabase`:
   - `aud`: `authenticated`
   - `role`: `authenticated`
   - Custom claim: `user_id = {{user.public_metadata.supabase_user_id}}`
2. Configure the Clerk webhook to call `POST /api/webhooks/clerk`.

### Supabase
**Recommended (simplest):** use **HS256** for the Clerk JWT template and set the signing key to your Supabase project’s **JWT secret** (Supabase Dashboard → Settings → API → JWT Secret). Supabase will then be able to verify the Clerk-issued token automatically.

If you have a Supabase setup that supports verifying **RS256** JWTs via a JWKS URL, you can instead configure Supabase to accept Clerk’s JWKS.

The goal is: Supabase must validate the JWT and expose the payload via `auth.jwt()`, so RLS policies can use `((auth.jwt() ->> 'user_id')::uuid)`.
