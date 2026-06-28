import type { WatermarkRegion } from '../types/watermark'

/** 默认左上角、右上角水印区域（百分比） */
export const DEFAULT_WATERMARK_REGIONS: WatermarkRegion[] = [
  { id: 'top-left', x: 0, y: 0, width: 18, height: 14 },
  { id: 'top-right', x: 82, y: 0, width: 18, height: 14 },
]
