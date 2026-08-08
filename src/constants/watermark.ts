import type { WatermarkRegion } from '../types/watermark'

/** 默认左上角、右上角水印区域（百分比） */
export const DEFAULT_WATERMARK_REGIONS: WatermarkRegion[] = [
  { id: 'top-left', x: 0, y: 0, width: 23, height: 8 },
  { id: 'top-right', x: 78, y: 93, width: 22, height: 7 },
]
