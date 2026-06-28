import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('../views/HomeView.vue'),
      meta: { title: '工具看板' },
    },
    {
      path: '/tools/watermark-remover',
      name: 'watermark-remover',
      component: () => import('../views/WatermarkRemoverView.vue'),
      meta: { title: '本地视频去水印' },
    },
  ],
})

router.afterEach((to) => {
  document.title = `${to.meta.title ?? 'AutoInstance'} · AutoInstance`
})

export default router
