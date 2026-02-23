import { PutObjectCommand } from '@aws-sdk/client-s3'
import { nanoid } from 'nanoid'
import { requireAuthContext } from '@/lib/auth'
import { getSupabaseAdminClient } from '@/lib/supabase/admin'
import { getR2BucketName, getR2Client, getR2PublicUrl } from '@/lib/r2'
import { json, jsonError } from '@/lib/api/response'

export const runtime = 'nodejs'

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const admin = getSupabaseAdminClient()
  const { supabaseUserId } = await requireAuthContext().catch(() => Promise.reject(new Error('Unauthorized')))

  const { data: song, error: songErr } = await admin
    .from('songs')
    .select('id')
    .eq('id', id)
    .eq('user_id', supabaseUserId)
    .single()
  if (songErr || !song) return jsonError('Song not found.', 404)

  const form = await req.formData().catch(() => null)
  if (!form) return jsonError('Invalid form data.', 400)

  const file = form.get('file')
  if (!(file instanceof File)) return jsonError('Missing file.', 400)

  const buf = Buffer.from(await file.arrayBuffer())
  const contentType = file.type || 'application/octet-stream'

  const r2 = getR2Client()
  const bucket = getR2BucketName()
  const key = `songs/${id}/dedication-${Date.now()}-${nanoid(6)}`

  await r2.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: buf,
      ContentType: contentType,
    }),
  )

  const dedicationUrl = `${getR2PublicUrl()}/${key}`
  const { error: updateErr } = await admin
    .from('songs')
    .update({ dedication_url: dedicationUrl })
    .eq('id', id)
    .eq('user_id', supabaseUserId)

  if (updateErr) return jsonError('Failed to save dedication URL.', 500, { details: updateErr.message })
  return json({ dedicationUrl })
}
