import type { WatermarkRegion } from '../types/watermark'

/** 默认左上角、右上角水印区域（百分比） */
export const DEFAULT_WATERMARK_REGIONS: WatermarkRegion[] = [
  { id: 'top-left', x: 0, y: 0, width: 35, height: 9 },
  { id: 'top-right', x: 66, y: 92, width: 34, height: 7 },
]
