export type OutputFormat = 'mp4' | 'webm' | 'mov'

export interface FormatInfo {
  format: OutputFormat
  extension: string
  mimeType: string
}

const FORMAT_MAP: Record<OutputFormat, { mimeType: string }> = {
  mp4: { mimeType: 'video/mp4' },
  webm: { mimeType: 'video/webm' },
  mov: { mimeType: 'video/quicktime' },
}

export function detectFormat(file: File): FormatInfo {
  const fromName = file.name.split('.').pop()?.toLowerCase()
  let format: OutputFormat = 'mp4'

  if (fromName === 'webm' || file.type.includes('webm')) {
    format = 'webm'
  } else if (fromName === 'mov' || file.type.includes('quicktime')) {
    format = 'mov'
  } else if (fromName === 'mp4' || fromName === 'm4v' || file.type.includes('mp4')) {
    format = 'mp4'
  }

  return {
    format,
    extension: format,
    mimeType: FORMAT_MAP[format].mimeType,
  }
}
