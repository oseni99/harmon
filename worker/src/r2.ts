import { S3Client } from '@aws-sdk/client-s3'
import { workerEnv } from './env'

let cached: S3Client | null = null

export function getR2Client() {
  if (cached) return cached
  if (!workerEnv.R2_ACCOUNT_ID || !workerEnv.R2_ACCESS_KEY_ID || !workerEnv.R2_SECRET_ACCESS_KEY) {
    throw new Error('Missing R2 credentials.')
  }

  cached = new S3Client({
    region: 'auto',
    endpoint: `https://${workerEnv.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: workerEnv.R2_ACCESS_KEY_ID,
      secretAccessKey: workerEnv.R2_SECRET_ACCESS_KEY,
    },
  })

  return cached
}

export function getR2Bucket() {
  if (!workerEnv.R2_BUCKET_NAME) throw new Error('Missing R2_BUCKET_NAME.')
  return workerEnv.R2_BUCKET_NAME
}

export function getR2PublicUrl() {
  if (!workerEnv.R2_PUBLIC_URL) throw new Error('Missing R2_PUBLIC_URL.')
  return workerEnv.R2_PUBLIC_URL.replace(/\/+$/, '')
}
