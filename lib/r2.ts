import { S3Client } from '@aws-sdk/client-s3'
import { getServerEnv } from '@/lib/env'

let cachedR2Client: S3Client | null = null

export function getR2Client() {
  if (cachedR2Client) return cachedR2Client

  const {
    R2_ACCOUNT_ID,
    R2_ACCESS_KEY_ID,
    R2_SECRET_ACCESS_KEY,
    R2_BUCKET_NAME: _bucket,
  } = getServerEnv()

  if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY) {
    throw new Error('Missing R2 credentials (R2_ACCOUNT_ID / R2_ACCESS_KEY_ID / R2_SECRET_ACCESS_KEY).')
  }

  cachedR2Client = new S3Client({
    region: 'auto',
    endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: R2_ACCESS_KEY_ID,
      secretAccessKey: R2_SECRET_ACCESS_KEY,
    },
  })

  return cachedR2Client
}

export function getR2BucketName() {
  const { R2_BUCKET_NAME } = getServerEnv()
  if (!R2_BUCKET_NAME) throw new Error('Missing R2_BUCKET_NAME.')
  return R2_BUCKET_NAME
}

export function getR2PublicUrl() {
  const { R2_PUBLIC_URL } = getServerEnv()
  if (!R2_PUBLIC_URL) throw new Error('Missing R2_PUBLIC_URL.')
  return R2_PUBLIC_URL.replace(/\/+$/, '')
}

