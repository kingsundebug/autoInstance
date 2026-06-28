export interface WatermarkRegion {
  id: string
  /** 相对视频宽度的百分比 0–100 */
  x: number
  /** 相对视频高度的百分比 0–100 */
  y: number
  width: number
  height: number
}

export type ProcessingStage = 'idle' | 'loading-cv' | 'processing' | 'encoding' | 'done' | 'error'

export interface ProcessingProgress {
  stage: ProcessingStage
  progress: number
  message: string
}
