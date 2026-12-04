import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { TRACKS } from '../src/data/tracks.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const songsDir = path.resolve(__dirname, '../public/songs')
const force = process.argv.includes('--force')

function ensureBinary(name) {
  const check = spawnSync('which', [name], { encoding: 'utf8' })
  if (check.status !== 0) {
    console.error(`Missing required binary "${name}". Please install it and retry.`)
    process.exit(1)
  }
}

ensureBinary('yt-dlp')
ensureBinary('ffmpeg')

fs.mkdirSync(songsDir, { recursive: true })

console.log(`Downloading ${TRACKS.length} songs into ${songsDir} ...`)

let downloaded = 0
let skipped = 0
let failed = 0

for (const [index, track] of TRACKS.entries()) {
  const finalMp3 = path.join(songsDir, `${track.id}.mp3`)
  if (!force && fs.existsSync(finalMp3) && fs.statSync(finalMp3).size > 0) {
    console.log(`[${index + 1}/${TRACKS.length}] Skipping existing: ${track.id}.mp3`)
    skipped += 1
    continue
  }

  const outputTemplate = path.join(songsDir, `${track.id}.%(ext)s`)
  const query = `ytsearch1:${track.ytQuery}`
  console.log(`[${index + 1}/${TRACKS.length}] Downloading "${track.title}" (${query})...`)

  const result = spawnSync(
    'yt-dlp',
    [
      '--no-playlist',
      '--extract-audio',
      '--audio-format',
      'mp3',
      '--audio-quality',
      '0',
      '--output',
      outputTemplate,
      query,
    ],
    { stdio: 'inherit' }
  )

  if (result.status === 0 && fs.existsSync(finalMp3) && fs.statSync(finalMp3).size > 0) {
    downloaded += 1
  } else {
    console.error(`Failed to download "${track.title}"`)
    failed += 1
  }
}

console.log(
  `\nDone. Total: ${TRACKS.length}, Downloaded: ${downloaded}, Skipped: ${skipped}, Failed: ${failed}`
)

if (failed > 0) {
  process.exit(1)
}
