import { Muxer as Mp4Muxer, ArrayBufferTarget as Mp4BufferTarget } from 'mp4-muxer'
import { Muxer as WebmMuxer, ArrayBufferTarget as WebmBufferTarget } from 'webm-muxer'
import type { OutputFormat } from './videoFormat'

export interface EncodeOptions {
  format: OutputFormat
  width: number
  height: number
  fps: number
  totalFrames: number
  renderFrame: (index: number) => Promise<void>
  onFrame?: (index: number) => void
  signal?: AbortSignal
}

async function pickH264Codec(width: number, height: number, fps: number) {
  const candidates = ['avc1.42001E', 'avc1.640028', 'avc1.4d0032']
  for (const codec of candidates) {
    const result = await VideoEncoder.isConfigSupported({
      codec,
      width,
      height,
      bitrate: 8_000_000,
      framerate: fps,
    })
    if (result.supported) return codec
  }
  throw new Error('当前浏览器不支持 H.264 编码，请使用 Chrome / Edge 最新版')
}

async function pickWebmCodec(width: number, height: number, fps: number) {
  const vp9 = await VideoEncoder.isConfigSupported({
    codec: 'vp09.00.10.08',
    width,
    height,
    bitrate: 8_000_000,
    framerate: fps,
  })
  if (vp9.supported) {
    return { codec: 'vp09.00.10.08', muxCodec: 'V_VP9' as const }
  }

  const vp8 = await VideoEncoder.isConfigSupported({
    codec: 'vp8',
    width,
    height,
    bitrate: 6_000_000,
    framerate: fps,
  })
  if (vp8.supported) {
    return { codec: 'vp8', muxCodec: 'V_VP8' as const }
  }

  throw new Error('当前浏览器不支持 WebM 视频编码，请使用 Chrome / Edge 最新版')
}

async function encodeToMp4(canvas: HTMLCanvasElement, options: EncodeOptions): Promise<Blob> {
  const { width, height, fps, totalFrames, renderFrame, onFrame, signal } = options
  const h264Codec = await pickH264Codec(width, height, fps)

  const target = new Mp4BufferTarget()
  const muxer = new Mp4Muxer({
    target,
    video: {
      codec: 'avc',
      width,
      height,
      frameRate: fps,
    },
    fastStart: 'in-memory',
    firstTimestampBehavior: 'offset',
  })

  const encoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (error) => {
      throw error
    },
  })

  encoder.configure({
    codec: h264Codec,
    width,
    height,
    bitrate: 8_000_000,
    framerate: fps,
  })

  await encodeFrames(canvas, encoder, fps, totalFrames, renderFrame, onFrame, signal)

  await encoder.flush()
  encoder.close()
  muxer.finalize()

  return new Blob([target.buffer!], { type: 'video/mp4' })
}

async function encodeToWebm(canvas: HTMLCanvasElement, options: EncodeOptions): Promise<Blob> {
  const { width, height, fps, totalFrames, renderFrame, onFrame, signal } = options
  const { codec, muxCodec } = await pickWebmCodec(width, height, fps)

  const target = new WebmBufferTarget()
  const muxer = new WebmMuxer({
    target,
    video: {
      codec: muxCodec,
      width,
      height,
      frameRate: fps,
    },
    firstTimestampBehavior: 'offset',
  })

  const encoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (error) => {
      throw error
    },
  })

  encoder.configure({
    codec,
    width,
    height,
    bitrate: 8_000_000,
    framerate: fps,
  })

  await encodeFrames(canvas, encoder, fps, totalFrames, renderFrame, onFrame, signal)

  await encoder.flush()
  encoder.close()
  muxer.finalize()

  return new Blob([target.buffer!], { type: 'video/webm' })
}

async function encodeFrames(
  canvas: HTMLCanvasElement,
  encoder: VideoEncoder,
  fps: number,
  totalFrames: number,
  renderFrame: (index: number) => Promise<void>,
  onFrame: ((index: number) => void) | undefined,
  signal: AbortSignal | undefined,
) {
  const frameDurationUs = Math.round(1_000_000 / fps)
  const keyFrameInterval = Math.max(1, Math.round(fps * 2))

  for (let i = 0; i < totalFrames; i++) {
    if (signal?.aborted) {
      encoder.close()
      throw new Error('已取消处理')
    }

    await renderFrame(i)

    const videoFrame = new VideoFrame(canvas, {
      timestamp: i * frameDurationUs,
      duration: frameDurationUs,
    })

    encoder.encode(videoFrame, { keyFrame: i % keyFrameInterval === 0 })
    videoFrame.close()
    onFrame?.(i)
  }
}

export async function encodeProcessedFrames(
  canvas: HTMLCanvasElement,
  options: EncodeOptions,
): Promise<Blob> {
  if (options.format === 'webm') {
    return encodeToWebm(canvas, options)
  }
  return encodeToMp4(canvas, options)
}
