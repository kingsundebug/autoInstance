/** OpenCV 运行时最小接口，避免绑定完整类型包 */
export interface OpenCV {
  Mat: {
    new (): OpenCVMat
    zeros(rows: number, cols: number, type: number): OpenCVMat
  }
  Point: new (x: number, y: number) => unknown
  matFromImageData(imageData: ImageData): OpenCVMat
  rectangle(
    mat: OpenCVMat,
    pt1: unknown,
    pt2: unknown,
    color: number[],
    thickness: number,
  ): void
  cvtColor(src: OpenCVMat, dst: OpenCVMat, code: number): void
  inpaint(src: OpenCVMat, mask: OpenCVMat, dst: OpenCVMat, radius: number, flag: number): void
  CV_8UC1: number
  COLOR_RGBA2RGB: number
  COLOR_RGB2RGBA: number
  INPAINT_TELEA: number
}

interface OpenCVMat {
  data: ArrayLike<number>
  delete(): void
}

const LOAD_TIMEOUT_MS = 120_000

let cvPromise: Promise<OpenCV> | null = null

function isThenable(value: unknown): value is Promise<OpenCV> {
  return !!value && typeof (value as Promise<OpenCV>).then === 'function'
}

async function resolveOpenCVRuntime(
  exported: unknown,
  onStatus?: (message: string) => void,
): Promise<OpenCV> {
  onStatus?.('正在初始化 OpenCV 运行时…')

  // @techstark/opencv-js v5 的 default 导出是一个 Promise，必须 await
  if (isThenable(exported)) {
    return Promise.race([
      exported,
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('OpenCV 加载超时，请刷新页面后重试')), LOAD_TIMEOUT_MS),
      ),
    ])
  }

  const cv = exported as OpenCV & { onRuntimeInitialized?: () => void; Mat?: unknown }
  if (cv.Mat && typeof cv.inpaint === 'function') return cv

  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error('OpenCV 初始化超时，请刷新页面后重试')),
      LOAD_TIMEOUT_MS,
    )
    const previous = cv.onRuntimeInitialized
    cv.onRuntimeInitialized = () => {
      clearTimeout(timer)
      previous?.()
      resolve()
    }
    if (cv.Mat) {
      clearTimeout(timer)
      resolve()
    }
  })

  return cv
}

export function loadOpenCV(onStatus?: (message: string) => void): Promise<OpenCV> {
  if (cvPromise) return cvPromise

  cvPromise = (async () => {
    try {
      onStatus?.('正在下载 OpenCV 模块（首次约 8MB）…')
      const mod = await import('@techstark/opencv-js')
      const cv = await resolveOpenCVRuntime(mod.default ?? mod, onStatus)

      if (!cv.Mat || typeof cv.inpaint !== 'function') {
        throw new Error('OpenCV 加载不完整，请刷新页面后重试')
      }

      onStatus?.('OpenCV 引擎就绪')
      return cv
    } catch (error) {
      cvPromise = null
      throw error
    }
  })()

  return cvPromise
}
