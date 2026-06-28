<script setup lang="ts">
import ToolCard from '../components/ToolCard.vue'
import { TOOLS } from '../constants/tools'
</script>

<template>
  <div class="home">
    <header class="hero">
      <div class="hero-badge">AutoInstance</div>
      <h1>工具看板</h1>
      <p class="hero-desc">本地运行的实用小工具集合，隐私优先，开箱即用</p>
    </header>

    <section class="tools-section">
      <h2>全部工具</h2>
      <div class="tools-grid">
        <ToolCard v-for="tool in TOOLS" :key="tool.id" :tool="tool" />
      </div>
    </section>

    <footer class="home-footer">
      <span>所有处理均在浏览器本地完成 · 数据不上传</span>
    </footer>
  </div>
</template>

<style scoped>
.home {
  width: 100%;
}

.hero {
  text-align: center;
  padding: 2.5rem 0 2rem;
}

.hero-badge {
  display: inline-block;
  padding: 0.35rem 0.85rem;
  border-radius: 999px;
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--accent);
  background: color-mix(in srgb, var(--accent) 12%, transparent);
  border: 1px solid color-mix(in srgb, var(--accent) 25%, transparent);
  margin-bottom: 1rem;
}

.hero h1 {
  margin: 0 0 0.75rem;
  font-size: 2.25rem;
  background: linear-gradient(135deg, var(--text-primary), var(--accent));
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.hero-desc {
  margin: 0;
  color: var(--text-secondary);
  font-size: 1rem;
}

.tools-section {
  text-align: left;
}

.tools-section h2 {
  font-size: 0.85rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--text-secondary);
  margin: 0 0 1rem;
}

.tools-grid {
  display: grid;
  gap: 1rem;
}

.home-footer {
  margin-top: 3rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--border);
  text-align: center;
  font-size: 0.8rem;
  color: var(--text-secondary);
}
</style>
