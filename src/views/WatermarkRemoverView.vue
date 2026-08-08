<script setup lang="ts">
import { ref, computed, watch, onUnmounted } from 'vue'
import RegionSelector from '../components/RegionSelector.vue'
import { DEFAULT_WATERMARK_REGIONS } from '../constants/watermark'
import { loadOpenCV } from '../utils/opencv'
import { processVideo } from '../utils/videoProcessor'
import type { ProcessingProgress, WatermarkRegion } from '../types/watermark'

const videoRef = ref<HTMLVideoElement | null>(null)
const fileInputRef = ref<HTMLInputElement | null>(null)
const videoUrl = ref<string | null>(null)
const videoFile = ref<File | null>(null)
const fileName = ref('')
const regions = ref<WatermarkRegion[]>([...DEFAULT_WATERMARK_REGIONS])
const activeRegionId = ref<string | null>(regions.value[0]?.id ?? null)
const videoMeta = ref({ width: 0, height: 0 })
const progress = ref<ProcessingProgress>({ stage: 'idle', progress: 0, message: '' })
const resultUrl = ref<string | null>(null)
const resultExtension = ref('mp4')
const isBusy = computed(() => ['loading-cv', 'processing', 'encoding'].includes(progress.value.stage))
const abortController = ref<AbortController | null>(null)

watch(videoUrl, (_url, prev) => {
  if (prev) URL.revokeObjectURL(prev)
})

watch(resultUrl, (_url, prev) => {
  if (prev) URL.revokeObjectURL(prev)
})

onUnmounted(() => {
  if (videoUrl.value) URL.revokeObjectURL(videoUrl.value)
  if (resultUrl.value) URL.revokeObjectURL(resultUrl.value)
})

function openFilePicker() {
  fileInputRef.value?.click()
}

function onFileChange(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  if (!file.type.startsWith('video/')) {
    progress.value = { stage: 'error', progress: 0, message: '请选择视频文件（MP4 / WebM / MOV 等）' }
    return
  }
  fileName.value = file.name
  videoFile.value = file
  videoUrl.value = URL.createObjectURL(file)
  resultUrl.value = null
  progress.value = { stage: 'idle', progress: 0, message: '' }
}

function onVideoLoaded() {
  const video = videoRef.value
  if (!video) return
  videoMeta.value = { width: video.videoWidth, height: video.videoHeight }
}

function resetRegions() {
  regions.value = DEFAULT_WATERMARK_REGIONS.map((r) => ({ ...r }))
  activeRegionId.value = regions.value[0]?.id ?? null
}

function addRegion() {
  const id = `region-${Date.now()}`
  regions.value.push({ id, x: 35, y: 40, width: 20, height: 15 })
  activeRegionId.value = id
}

function updateRegion(updated: WatermarkRegion) {
  const idx = regions.value.findIndex((r) => r.id === updated.id)
  if (idx >= 0) regions.value[idx] = updated
}

function removeRegion(id: string) {
  regions.value = regions.value.filter((r) => r.id !== id)
  if (activeRegionId.value === id) {
    activeRegionId.value = regions.value[0]?.id ?? null
  }
}

async function startProcess() {
  const video = videoRef.value
  if (!video || !videoUrl.value || !videoFile.value) return
  if (regions.value.length === 0) {
    progress.value = { stage: 'error', progress: 0, message: '请至少保留一个水印区域' }
    return
  }

  abortController.value?.abort()
  abortController.value = new AbortController()
  resultUrl.value = null

  try {
    progress.value = { stage: 'loading-cv', progress: 5, message: '加载 OpenCV 引擎…' }
    const cv = await loadOpenCV((message) => {
      progress.value = { stage: 'loading-cv', progress: 8, message }
    })

    const result = await processVideo({
      video,
      sourceFile: videoFile.value,
      regions: regions.value,
      cv,
      signal: abortController.value.signal,
      onProgress: (p) => { progress.value = p },
    })

    resultExtension.value = result.extension
    resultUrl.value = URL.createObjectURL(result.blob)
  } catch (err) {
    const message = err instanceof Error ? err.message : '处理失败，请重试'
    if (message !== '已取消处理') {
      progress.value = { stage: 'error', progress: 0, message }
    } else {
      progress.value = { stage: 'idle', progress: 0, message: '' }
    }
  }
}

function cancelProcess() {
  abortController.value?.abort()
}

function downloadResult() {
  if (!resultUrl.value) return
  const a = document.createElement('a')
  a.href = resultUrl.value
  a.download = `clean_${fileName.value.replace(/\.[^.]+$/, '')}.${resultExtension.value}`
  a.click()
}
</script>

<template>
  <div class="watermark-tool">
    <header class="tool-header">
      <RouterLink to="/" class="back-link">← 返回看板</RouterLink>
      <div>
        <h1>本地视频去水印</h1>
        <p class="subtitle">基于 OpenCV Telea 修复算法，保留原视频格式和原音轨；画面经重新编码导出</p>
      </div>
    </header>

    <div class="tool-grid">
      <section class="panel upload-panel">
        <h2>1. 上传视频</h2>
        <input
          ref="fileInputRef"
          type="file"
          accept="video/*"
          hidden
          @change="onFileChange"
        />
        <div
          v-if="!videoUrl"
          class="dropzone"
          @click="openFilePicker"
        >
          <span class="dropzone-icon">📁</span>
          <p>点击或拖拽上传本地视频</p>
          <span class="hint">支持 MP4 · WebM · MOV</span>
        </div>
        <div v-else class="dropzone filled">
          <div class="video-wrap" @click.stop @pointerdown.stop>
            <video
              ref="videoRef"
              :src="videoUrl"
              controls
              crossorigin="anonymous"
              @loadedmetadata="onVideoLoaded"
            />
            <RegionSelector
              v-if="videoMeta.width"
              :regions="regions"
              :active-id="activeRegionId"
              :video-width="videoMeta.width"
              :video-height="videoMeta.height"
              @select="activeRegionId = $event"
              @update="updateRegion"
              @remove="removeRegion"
            />
          </div>
          <div class="video-meta">
            <p class="file-name">{{ fileName }}</p>
            <button type="button" class="btn btn-ghost btn-sm" @click="openFilePicker">
              更换视频
            </button>
          </div>
        </div>
      </section>

      <section class="panel control-panel">
        <h2>2. 水印区域</h2>
        <p class="panel-desc">默认已框选左上角和右上角，可拖动调整或手动添加区域</p>

        <div class="region-list">
          <div
            v-for="region in regions"
            :key="region.id"
            class="region-item"
            :class="{ active: activeRegionId === region.id }"
            @click="activeRegionId = region.id"
          >
            <span>{{ region.id }}</span>
            <code>{{ region.x.toFixed(0) }}%, {{ region.y.toFixed(0) }}% · {{ region.width.toFixed(0) }}×{{ region.height.toFixed(0) }}%</code>
          </div>
        </div>

        <div class="actions">
          <button type="button" class="btn btn-ghost" @click="resetRegions">恢复默认区域</button>
          <button type="button" class="btn btn-ghost" @click="addRegion">+ 添加区域</button>
        </div>

        <h2 class="section-gap">3. 处理导出</h2>

        <div v-if="isBusy" class="progress-box">
          <div class="progress-bar">
            <div class="progress-fill" :style="{ width: `${progress.progress}%` }" />
          </div>
          <p>{{ progress.message }}（{{ progress.progress }}%）</p>
          <button type="button" class="btn btn-ghost" @click="cancelProcess">取消</button>
        </div>

        <div v-else-if="progress.stage === 'error'" class="error-box">
          {{ progress.message }}
        </div>

        <div class="actions">
          <button
            type="button"
            class="btn btn-primary"
            :disabled="!videoUrl"
            @click="startProcess"
          >
            开始去水印
          </button>
        </div>

        <div v-if="resultUrl" class="result-box">
          <h3>处理结果</h3>
          <video :src="resultUrl" controls class="result-video" />
          <button type="button" class="btn btn-primary" @click="downloadResult">
            下载视频
          </button>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.watermark-tool {
  width: 100%;
}

.tool-header {
  margin-bottom: 2rem;
}

.back-link {
  display: inline-block;
  margin-bottom: 0.75rem;
  color: var(--text-secondary);
  text-decoration: none;
  font-size: 0.875rem;
}

.back-link:hover {
  color: var(--accent);
}

.tool-header h1 {
  margin: 0 0 0.5rem;
  font-size: 1.75rem;
}

.subtitle {
  margin: 0;
  color: var(--text-secondary);
  font-size: 0.9rem;
}

.tool-grid {
  display: grid;
  grid-template-columns: 1.2fr 1fr;
  gap: 1.5rem;
  align-items: start;
}

@media (max-width: 900px) {
  .tool-grid {
    grid-template-columns: 1fr;
  }
}

.panel {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 16px;
  padding: 1.5rem;
}

.panel h2 {
  margin: 0 0 1rem;
  font-size: 1rem;
  font-weight: 600;
}

.section-gap {
  margin-top: 1.75rem !important;
}

.panel-desc {
  margin: -0.5rem 0 1rem;
  font-size: 0.85rem;
  color: var(--text-secondary);
}

.dropzone {
  border: 2px dashed var(--border);
  border-radius: 12px;
  padding: 2rem 1rem;
  text-align: center;
  cursor: pointer;
  transition: border-color 0.2s, background 0.2s;
  min-height: 200px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
}

.dropzone:hover {
  border-color: var(--accent);
  background: color-mix(in srgb, var(--accent) 5%, transparent);
}

.dropzone.filled {
  padding: 0.75rem;
  cursor: default;
}

.dropzone-icon {
  font-size: 2.5rem;
}

.hint {
  font-size: 0.8rem;
  color: var(--text-secondary);
}

.video-wrap {
  position: relative;
  width: 100%;
  border-radius: 8px;
  overflow: hidden;
  background: #000;
}

.video-wrap video {
  display: block;
  width: 100%;
  height: auto;
}

.file-name {
  margin: 0;
  font-size: 0.8rem;
  color: var(--text-secondary);
}

.video-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-top: 0.75rem;
}

.btn-sm {
  padding: 0.4rem 0.75rem;
  font-size: 0.8rem;
}

.region-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-bottom: 1rem;
}

.region-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.6rem 0.75rem;
  border-radius: 8px;
  border: 1px solid var(--border);
  cursor: pointer;
  font-size: 0.85rem;
  transition: border-color 0.15s;
}

.region-item.active {
  border-color: var(--accent);
  background: color-mix(in srgb, var(--accent) 8%, transparent);
}

.region-item code {
  font-size: 0.75rem;
  color: var(--text-secondary);
  background: transparent;
  padding: 0;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.btn {
  border: none;
  border-radius: 10px;
  padding: 0.65rem 1.1rem;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  transition: opacity 0.15s, transform 0.15s;
}

.btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.btn-primary {
  background: linear-gradient(135deg, #6366f1, #8b5cf6);
  color: white;
}

.btn-primary:not(:disabled):hover {
  transform: translateY(-1px);
}

.btn-ghost {
  background: var(--surface-2);
  color: var(--text-primary);
  border: 1px solid var(--border);
}

.progress-box {
  margin-bottom: 1rem;
}

.progress-bar {
  height: 6px;
  background: var(--surface-2);
  border-radius: 999px;
  overflow: hidden;
  margin-bottom: 0.5rem;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #6366f1, #a78bfa);
  border-radius: 999px;
  transition: width 0.2s;
}

.progress-box p {
  font-size: 0.85rem;
  color: var(--text-secondary);
  margin: 0 0 0.75rem;
}

.error-box {
  padding: 0.75rem 1rem;
  border-radius: 8px;
  background: rgba(239, 68, 68, 0.1);
  color: #f87171;
  font-size: 0.875rem;
  margin-bottom: 1rem;
}

.result-box {
  margin-top: 1.5rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--border);
}

.result-box h3 {
  margin: 0 0 0.75rem;
  font-size: 0.95rem;
}

.result-video {
  width: 100%;
  border-radius: 8px;
  margin-bottom: 0.75rem;
  background: #000;
}
</style>
