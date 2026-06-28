import type { OpenCV } from './opencv'
import type { ProcessingProgress, WatermarkRegion } from '../types/watermark'
import { remuxWithOriginalTracks, detectFormat } from './remuxer'
import { inpaintImageData } from './inpaint'
import { encodeProcessedFrames } from './videoEncoder'
import { getVideoTiming } from './videoMetadata'

function seekTo(video: HTMLVideoElement, time: number): Promise<void> {
  return new Promise((resolve) => {
    if (Math.abs(video.currentTime - time) < 0.001 && !video.seeking) {
      resolve()
      return
    }
    video.addEventListener('seeked', () => resolve(), { once: true })
    video.currentTime = time
  })
}

function waitForMetadata(video: HTMLVideoElement): Promise<void> {
  if (video.readyState >= 1) return Promise.resolve()
  return new Promise((resolve) => {
    video.addEventListener('loadedmetadata', () => resolve(), { once: true })
  })
}

export interface ProcessVideoResult {
  blob: Blob
  extension: string
  mimeType: string
}

export interface ProcessVideoOptions {
  video: HTMLVideoElement
  sourceFile: File
  regions: WatermarkRegion[]
  cv: OpenCV
  onProgress: (progress: ProcessingProgress) => void
  signal?: AbortSignal
}

export async function processVideo({
  video,
  sourceFile,
  regions,
  cv,
  onProgress,
  signal,
}: ProcessVideoOptions): Promise<ProcessVideoResult> {
  await waitForMetadata(video)

  const width = video.videoWidth
  const height = video.videoHeight

  if (!width || !height) {
    throw new Error('无法读取视频信息，请换一个视频文件试试')
  }

  const formatInfo = detectFormat(sourceFile)
  const { fps, duration, totalFrames } = await getVideoTiming(sourceFile, video)

  const sourceCanvas = document.createElement('canvas')
  sourceCanvas.width = width
  sourceCanvas.height = height
  const sourceCtx = sourceCanvas.getContext('2d', { willReadFrequently: true })!

  const outputCanvas = document.createElement('canvas')
  outputCanvas.width = width
  outputCanvas.height = height
  const outputCtx = outputCanvas.getContext('2d')!

  video.pause()

  onProgress({
    stage: 'processing',
    progress: 0,
    message: `正在逐帧去水印（${fps} fps · 约 ${duration.toFixed(1)}s · 输出 ${formatInfo.extension.toUpperCase()}）…`,
  })

  const processedVideoBlob = await encodeProcessedFrames(outputCanvas, {
    format: formatInfo.format,
    width,
    height,
    fps,
    totalFrames,
    signal,
    renderFrame: async (index) => {
      const time = Math.min(index / fps, Math.max(0, duration - 0.0001))
      await seekTo(video, time)
      sourceCtx.drawImage(video, 0, 0, width, height)
      const frame = sourceCtx.getImageData(0, 0, width, height)
      const cleaned = inpaintImageData(cv, frame, regions)
      outputCtx.putImageData(cleaned, 0, 0)
    },
    onFrame: (index) => {
      onProgress({
        stage: 'processing',
        progress: Math.round(((index + 1) / totalFrames) * 80),
        message: `处理帧 ${index + 1} / ${totalFrames}`,
      })
    },
  })

  onProgress({ stage: 'encoding', progress: 90, message: '正在合并原视频音轨…' })

  const result = await remuxWithOriginalTracks(
    sourceFile,
    processedVideoBlob,
    (message) => {
      onProgress({ stage: 'encoding', progress: 95, message })
    },
  )

  onProgress({ stage: 'done', progress: 100, message: '处理完成' })
  return result
}
