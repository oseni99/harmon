import { Queue, type ConnectionOptions } from 'bullmq'
import IORedis from 'ioredis'
import { getServerEnv } from '@/lib/env'

let cachedQueue: Queue | null = null

export function getHarmonyQueue() {
  if (cachedQueue) return cachedQueue

  const { UPSTASH_REDIS_URL } = getServerEnv()
  if (!UPSTASH_REDIS_URL) {
    throw new Error('Missing UPSTASH_REDIS_URL (required for BullMQ).')
  }

  const connection = new IORedis(UPSTASH_REDIS_URL, { maxRetriesPerRequest: null }) as unknown as ConnectionOptions
  cachedQueue = new Queue('harmonygift', { connection })
  return cachedQueue
}
