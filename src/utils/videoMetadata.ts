interface MP4ArrayBuffer extends ArrayBuffer {
  fileStart: number
}

export interface VideoTiming {
  fps: number
  duration: number
  totalFrames: number
}

function roundFps(value: number): number {
  const common = [24, 25, 30, 48, 50, 60]
  const nearest = common.reduce((best, fps) =>
    Math.abs(fps - value) < Math.abs(best - value) ? fps : best,
  common[0])
  return Math.abs(nearest - value) < 1 ? nearest : Math.round(value * 100) / 100
}

async function probeFpsFromFile(file: File): Promise<number | null> {
  if (!/\.(mp4|m4v|mov)$/i.test(file.name) && !file.type.includes('mp4')) {
    return null
  }

  try {
    const MP4Box = (await import('mp4box')).default
    return await new Promise((resolve) => {
      const mp4box = MP4Box.createFile()
      mp4box.onReady = (info: {
        videoTracks?: Array<{ nb_samples?: number; timescale?: number; duration?: number }>
      }) => {
        const track = info.videoTracks?.[0]
        if (!track?.nb_samples || !track.timescale || !track.duration) {
          resolve(null)
          return
        }
        const fps = track.nb_samples / (track.duration / track.timescale)
        resolve(roundFps(fps))
      }
      mp4box.onError = () => resolve(null)

      const reader = new FileReader()
      reader.onload = () => {
        const buffer = reader.result as MP4ArrayBuffer
        buffer.fileStart = 0
        mp4box.appendBuffer(buffer)
        mp4box.flush()
      }
      reader.onerror = () => resolve(null)
      // 只读取文件头部即可解析 fps，避免大文件占用过多内存
      reader.readAsArrayBuffer(file.slice(0, 32 * 1024 * 1024))
    })
  } catch {
    return null
  }
}

export async function getVideoTiming(
  file: File,
  video: HTMLVideoElement,
): Promise<VideoTiming> {
  const duration = video.duration
  if (!Number.isFinite(duration) || duration <= 0) {
    throw new Error('无法读取视频时长')
  }

  const probedFps = await probeFpsFromFile(file)
  const fps = probedFps ?? 30
  const totalFrames = Math.max(1, Math.round(duration * fps))

  return { fps, duration, totalFrames }
}
