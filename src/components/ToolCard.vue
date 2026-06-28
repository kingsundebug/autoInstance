<script setup lang="ts">
import type { ToolItem } from '../constants/tools'

defineProps<{
  tool: ToolItem
}>()
</script>

<template>
  <RouterLink :to="tool.route" class="tool-card" :style="{ '--accent': tool.accent }">
    <div class="tool-card__icon">{{ tool.icon }}</div>
    <div class="tool-card__body">
      <h3>{{ tool.title }}</h3>
      <p>{{ tool.description }}</p>
    </div>
    <span class="tool-card__arrow" aria-hidden="true">→</span>
  </RouterLink>
</template>

<style scoped>
.tool-card {
  display: flex;
  align-items: center;
  gap: 1.25rem;
  padding: 1.5rem;
  border-radius: 16px;
  background: var(--surface);
  border: 1px solid var(--border);
  text-decoration: none;
  color: inherit;
  transition: transform 0.2s, box-shadow 0.2s, border-color 0.2s;
}

.tool-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-lg);
  border-color: color-mix(in srgb, var(--accent) 40%, var(--border));
}

.tool-card__icon {
  flex-shrink: 0;
  width: 3.5rem;
  height: 3.5rem;
  display: grid;
  place-items: center;
  font-size: 1.75rem;
  border-radius: 14px;
  background: color-mix(in srgb, var(--accent) 12%, transparent);
}

.tool-card__body {
  flex: 1;
  min-width: 0;
  text-align: left;
}

.tool-card__body h3 {
  margin: 0 0 0.35rem;
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--text-primary);
}

.tool-card__body p {
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.5;
  color: var(--text-secondary);
}

.tool-card__arrow {
  flex-shrink: 0;
  font-size: 1.25rem;
  color: var(--accent);
  opacity: 0;
  transform: translateX(-4px);
  transition: opacity 0.2s, transform 0.2s;
}

.tool-card:hover .tool-card__arrow {
  opacity: 1;
  transform: translateX(0);
}
</style>
