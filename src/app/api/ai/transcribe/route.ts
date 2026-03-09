import { NextRequest } from 'next/server'
import OpenAI from 'openai'
import { writeFile, readFile, unlink, mkdir } from 'fs/promises'
import { execFile } from 'child_process'
import { promisify } from 'util'
import path from 'path'
import os from 'os'

const execFileAsync = promisify(execFile)

export const maxDuration = 120
export const dynamic = 'force-dynamic'

const ALLOWED_TYPES = [
  'audio/mpeg', 'audio/mp4', 'audio/wav', 'audio/webm',
  'audio/x-m4a', 'audio/aac', 'audio/ogg',
  'video/mp4', 'video/webm', 'video/quicktime', 'video/x-matroska',
]

const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-matroska']
const MAX_WHISPER_SIZE = 25 * 1024 * 1024 // 25MB

function needsConversion(file: File): boolean {
  return VIDEO_TYPES.includes(file.type) || file.size > MAX_WHISPER_SIZE
}

async function convertToSpeechMP3(inputPath: string, outputPath: string): Promise<void> {
  // Mono MP3, 16kHz, 64kbps — optimized for speech transcription
  await execFileAsync('ffmpeg', [
    '-i', inputPath,
    '-vn',              // strip video
    '-ac', '1',         // mono
    '-ar', '16000',     // 16kHz sample rate
    '-b:a', '64k',      // 64kbps bitrate
    '-f', 'mp3',
    '-y',               // overwrite
    outputPath,
  ])
}

export async function POST(req: NextRequest) {
  const tmpFiles: string[] = []

  try {
    const apiKey = process.env.OPENAI_API_KEY
    if (!apiKey) {
      return Response.json({ error: 'OPENAI_API_KEY is not set' }, { status: 500 })
    }

    const formData = await req.formData()
    const file = formData.get('file') as File | null

    if (!file) {
      return Response.json({ error: 'No file provided' }, { status: 400 })
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return Response.json({
        error: 'Unsupported file type. Use mp3, m4a, wav, webm, mp4, mov, or mkv.',
      }, { status: 400 })
    }

    const client = new OpenAI({ apiKey })
    let whisperFile: File | ReturnType<typeof OpenAI.toFile> extends Promise<infer T> ? T : never

    if (needsConversion(file)) {
      // Write uploaded file to tmp
      const tmpDir = path.join(os.tmpdir(), 'transcribe')
      await mkdir(tmpDir, { recursive: true })

      const ext = file.name.split('.').pop() || 'bin'
      const inputPath = path.join(tmpDir, `input-${Date.now()}.${ext}`)
      const outputPath = path.join(tmpDir, `output-${Date.now()}.mp3`)
      tmpFiles.push(inputPath, outputPath)

      const buffer = Buffer.from(await file.arrayBuffer())
      await writeFile(inputPath, buffer)

      // Convert with ffmpeg
      await convertToSpeechMP3(inputPath, outputPath)

      // Read converted file
      const mp3Buffer = await readFile(outputPath)
      whisperFile = await OpenAI.toFile(mp3Buffer, 'audio.mp3', { type: 'audio/mpeg' }) as typeof whisperFile
    } else {
      whisperFile = file as typeof whisperFile
    }

    const transcription = await client.audio.transcriptions.create({
      model: 'whisper-1',
      file: whisperFile,
    })

    return Response.json({ transcript: transcription.text })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Transcription failed'

    // Check for ffmpeg not found
    if (message.includes('ENOENT') && message.includes('ffmpeg')) {
      return Response.json({
        error: 'ffmpeg is not installed. Required for video/large file transcription.',
      }, { status: 500 })
    }

    return Response.json({ error: message }, { status: 500 })
  } finally {
    // Clean up tmp files
    for (const f of tmpFiles) {
      unlink(f).catch(() => {})
    }
  }
}
