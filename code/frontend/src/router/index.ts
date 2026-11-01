import { createRouter, createWebHistory } from 'vue-router'

// TODO(TECH-101/US-102): 补齐 /login、/docs、/docs/:docId、/board/:docId 与路由守卫(未登录跳 /login)
const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: () => import('../pages/Home.vue') },
    { path: '/board/:docId', component: () => import('../pages/KanbanBoard.vue'), props: true },
  ],
})

export default router
