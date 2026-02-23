import { Worker } from 'bullmq'
import { createRedisConnection } from './queue'
import { processGenerateAudio } from './processors/generate-audio'
import { processDeliverSong } from './processors/deliver-song'
import { supabaseAdmin } from './supabase'
import { workerEnv } from './env'

const connection = createRedisConnection()

const worker = new Worker(
  'harmonygift',
  async (job) => {
    if (job.name === 'generate_audio') {
      await processGenerateAudio(job.data.songId as string)
      return
    }
    if (job.name === 'deliver_song') {
      await processDeliverSong(job.data.songId as string)
      return
    }
    throw new Error(`Unknown job: ${job.name}`)
  },
  { connection },
)

worker.on('ready', () => {
  // eslint-disable-next-line no-console
  console.log('HarmonyGift worker ready')
})

worker.on('completed', async (job) => {
  // eslint-disable-next-line no-console
  console.log(`\n✅ Completed job ${job.name} (${job.id})`)
  
  // Output gift URL when a song job completes
  if (job.name === 'generate-audio' || job.name === 'deliver-song') {
    const songId = job.data?.songId
    if (songId) {
      const { data: song } = await supabaseAdmin.from('songs').select('slug').eq('id', songId).single()
      if (song?.slug) {
        const url = `${workerEnv.NEXT_PUBLIC_APP_URL.replace(/\/+$/, '')}/s/${song.slug}`
        console.log(`\n🎁 GIFT URL: ${url}\n`)
      }
    }
  }
})

worker.on('failed', (job, err) => {
  // eslint-disable-next-line no-console
  console.error(`Failed job ${job?.name} (${job?.id}):`, err)
})

