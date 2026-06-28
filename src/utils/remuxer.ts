import { FFmpeg } from '@ffmpeg/ffmpeg'
import { fetchFile, toBlobURL } from '@ffmpeg/util'
import corePath from '@ffmpeg/core?url'
import wasmPath from '@ffmpeg/core/wasm?url'
import { detectFormat, type FormatInfo } from './videoFormat'

let ffmpegPromise: Promise<FFmpeg> | null = null

async function loadFFmpeg(onStatus?: (message: string) => void): Promise<FFmpeg> {
  if (ffmpegPromise) return ffmpegPromise

  ffmpegPromise = (async () => {
    onStatus?.('正在加载音视频合成引擎…')
    const ffmpeg = new FFmpeg()
    await ffmpeg.load({
      coreURL: await toBlobURL(corePath, 'text/javascript'),
      wasmURL: await toBlobURL(wasmPath, 'application/wasm'),
    })
    return ffmpeg
  })().catch((error) => {
    ffmpegPromise = null
    throw error
  })

  return ffmpegPromise
}

export interface RemuxResult {
  blob: Blob
  extension: string
  mimeType: string
}

/**
 * 将去水印后的纯视频与原文件音轨合并，输出格式与原文件一致，音频直接 copy 不做转码。
 */
export async function remuxWithOriginalTracks(
  sourceFile: File,
  processedVideoBlob: Blob,
  onStatus?: (message: string) => void,
): Promise<RemuxResult> {
  const formatInfo = detectFormat(sourceFile)
  onStatus?.(`正在合并原视频音轨（输出 ${formatInfo.extension.toUpperCase()}）…`)

  const ffmpeg = await loadFFmpeg(onStatus)
  const sourceName = `source.${formatInfo.extension}`
  const processedName = `processed.${formatInfo.extension}`
  const outputName = `output.${formatInfo.extension}`

  const processedMime = formatInfo.format === 'webm' ? 'video/webm' : 'video/mp4'
  const processedFile = new File([processedVideoBlob], processedName, { type: processedMime })

  await ffmpeg.writeFile(sourceName, await fetchFile(sourceFile))
  await ffmpeg.writeFile(processedName, await fetchFile(processedFile))

  // -c copy：视频和音频均直接复制，保留原 AAC 等音轨
  const exitCode = await ffmpeg.exec([
    '-i', processedName,
    '-i', sourceName,
    '-map', '0:v:0',
    '-map', '1:a:0?',
    '-c:v', 'copy',
    '-c:a', 'copy',
    '-shortest',
    '-y',
    outputName,
  ])

  if (exitCode !== 0) {
    throw new Error('音视频合并失败，请确认原视频文件完整后重试')
  }

  const data = await ffmpeg.readFile(outputName)
  return {
    blob: new Blob([data as BlobPart], { type: formatInfo.mimeType }),
    extension: formatInfo.extension,
    mimeType: formatInfo.mimeType,
  }
}

export { detectFormat, type FormatInfo }
