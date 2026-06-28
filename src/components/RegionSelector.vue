<script setup lang="ts">
import { computed } from 'vue'
import type { WatermarkRegion } from '../types/watermark'

const props = defineProps<{
  regions: WatermarkRegion[]
  activeId: string | null
  videoWidth: number
  videoHeight: number
}>()

const emit = defineEmits<{
  select: [id: string]
  update: [region: WatermarkRegion]
  remove: [id: string]
}>()

const overlayStyle = computed(() => ({
  aspectRatio: props.videoWidth && props.videoHeight
    ? `${props.videoWidth} / ${props.videoHeight}`
    : '16 / 9',
}))

function regionStyle(region: WatermarkRegion) {
  return {
    left: `${region.x}%`,
    top: `${region.y}%`,
    width: `${region.width}%`,
    height: `${region.height}%`,
  }
}

let dragState: {
  id: string
  mode: 'move' | 'resize'
  startX: number
  startY: number
  origin: WatermarkRegion
} | null = null

let pointerMoved = false

function onPointerDown(e: PointerEvent, region: WatermarkRegion, mode: 'move' | 'resize') {
  e.stopPropagation()
  e.preventDefault()
  pointerMoved = false
  emit('select', region.id)
  dragState = {
    id: region.id,
    mode,
    startX: e.clientX,
    startY: e.clientY,
    origin: { ...region },
  }
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
}

function onPointerMove(e: PointerEvent, container: HTMLElement) {
  if (!dragState) return
  pointerMoved = true
  e.stopPropagation()
  const rect = container.getBoundingClientRect()
  const dx = ((e.clientX - dragState.startX) / rect.width) * 100
  const dy = ((e.clientY - dragState.startY) / rect.height) * 100
  const origin = dragState.origin

  if (dragState.mode === 'move') {
    emit('update', {
      ...origin,
      x: clamp(origin.x + dx, 0, 100 - origin.width),
      y: clamp(origin.y + dy, 0, 100 - origin.height),
    })
  } else {
    emit('update', {
      ...origin,
      width: clamp(origin.width + dx, 3, 100 - origin.x),
      height: clamp(origin.height + dy, 3, 100 - origin.y),
    })
  }
}

function onPointerUp(e: PointerEvent) {
  if (pointerMoved) {
    e.stopPropagation()
    e.preventDefault()
  }
  dragState = null
  pointerMoved = false
}

function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v))
}
</script>

<template>
  <div
    class="region-overlay"
    :style="overlayStyle"
    @click.stop
    @pointermove="onPointerMove($event, $event.currentTarget as HTMLElement)"
    @pointerup="onPointerUp"
    @pointercancel="onPointerUp"
  >
    <div
      v-for="region in regions"
      :key="region.id"
      class="region-box"
      :class="{ active: activeId === region.id }"
      :style="regionStyle(region)"
      @pointerdown="onPointerDown($event, region, 'move')"
    >
      <span class="region-label">{{ region.id }}</span>
      <button
        type="button"
        class="region-remove"
        title="删除区域"
        @pointerdown.stop
        @click.stop="emit('remove', region.id)"
      >
        ×
      </button>
      <div
        class="region-resize"
        @pointerdown="onPointerDown($event, region, 'resize')"
      />
    </div>
  </div>
</template>

<style scoped>
.region-overlay {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.region-box {
  position: absolute;
  pointer-events: auto;
  border: 2px dashed rgba(99, 102, 241, 0.85);
  background: rgba(99, 102, 241, 0.15);
  border-radius: 4px;
  cursor: move;
  box-sizing: border-box;
}

.region-box.active {
  border-style: solid;
  background: rgba(99, 102, 241, 0.25);
  box-shadow: 0 0 0 2px rgba(99, 102, 241, 0.3);
}

.region-label {
  position: absolute;
  top: -1.4rem;
  left: 0;
  font-size: 0.65rem;
  font-weight: 600;
  color: #a5b4fc;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.region-remove {
  position: absolute;
  top: -0.5rem;
  right: -0.5rem;
  width: 1.25rem;
  height: 1.25rem;
  border: none;
  border-radius: 50%;
  background: #ef4444;
  color: white;
  font-size: 0.85rem;
  line-height: 1;
  cursor: pointer;
  display: grid;
  place-items: center;
  opacity: 0;
  transition: opacity 0.15s;
}

.region-box:hover .region-remove,
.region-box.active .region-remove {
  opacity: 1;
}

.region-resize {
  position: absolute;
  right: -5px;
  bottom: -5px;
  width: 12px;
  height: 12px;
  background: #6366f1;
  border: 2px solid white;
  border-radius: 3px;
  cursor: se-resize;
}
</style>
