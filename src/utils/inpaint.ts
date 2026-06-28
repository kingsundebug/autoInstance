import type { OpenCV } from './opencv'
import type { WatermarkRegion } from '../types/watermark'

function regionsToPixels(
  regions: WatermarkRegion[],
  width: number,
  height: number,
): Array<{ x: number; y: number; w: number; h: number }> {
  return regions.map((r) => ({
    x: Math.round((r.x / 100) * width),
    y: Math.round((r.y / 100) * height),
    w: Math.max(1, Math.round((r.width / 100) * width)),
    h: Math.max(1, Math.round((r.height / 100) * height)),
  }))
}

export function inpaintImageData(
  cv: OpenCV,
  imageData: ImageData,
  regions: WatermarkRegion[],
): ImageData {
  const { width, height } = imageData
  const src = cv.matFromImageData(imageData)
  const mask = cv.Mat.zeros(height, width, cv.CV_8UC1)

  for (const rect of regionsToPixels(regions, width, height)) {
    const point1 = new cv.Point(rect.x, rect.y)
    const point2 = new cv.Point(rect.x + rect.w, rect.y + rect.h)
    cv.rectangle(mask, point1, point2, [255, 255, 255, 255], -1)
  }

  const dst = new cv.Mat()
  cv.cvtColor(src, src, cv.COLOR_RGBA2RGB)
  cv.inpaint(src, mask, dst, 5, cv.INPAINT_TELEA)
  cv.cvtColor(dst, dst, cv.COLOR_RGB2RGBA)

  const output = new ImageData(new Uint8ClampedArray(dst.data), width, height)

  src.delete()
  mask.delete()
  dst.delete()

  return output
}
