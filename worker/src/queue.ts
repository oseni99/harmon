import type { ConnectionOptions } from 'bullmq'
import IORedis from 'ioredis'
import { workerEnv } from './env'

export function createRedisConnection(): ConnectionOptions {
  return new IORedis(workerEnv.UPSTASH_REDIS_URL, { maxRetriesPerRequest: null }) as unknown as ConnectionOptions
}
