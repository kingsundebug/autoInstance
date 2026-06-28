export interface ToolItem {
  id: string
  title: string
  description: string
  icon: string
  route: string
  accent: string
}

export const TOOLS: ToolItem[] = [
  {
    id: 'watermark-remover',
    title: '本地视频去水印',
    description: '上传本地视频，自动或手动框选水印区域，浏览器内完成处理，数据不上传服务器',
    icon: '🎬',
    route: '/tools/watermark-remover',
    accent: '#6366f1',
  },
]
