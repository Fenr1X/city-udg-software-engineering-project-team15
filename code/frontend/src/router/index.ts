import { createRouter, createWebHistory } from 'vue-router'
import { readToken } from '../api/client'

// 路由表(TECH-101 / US-201):
//   /              文档和看板列表(需登录)
//   /login         登录/注册(meta.bare:不显示全局头部)
//   /docs/:docId   打开资源,当前渲染编辑器,协同由 C/E 在 US-202 接入
const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('../pages/DocsList.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('../pages/Login.vue'),
      meta: { bare: true },
    },
    {
      path: '/docs/:docId',
      name: 'doc-editor',
      component: () => import('../pages/TiptapEditor.vue'),
      props: true,
      meta: { requiresAuth: true },
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

// 全局守卫:未登录访问受保护页面跳登录;已登录访问登录页回首页
router.beforeEach((to) => {
  const loggedIn = !!readToken()
  if (to.meta.requiresAuth && !loggedIn) return { name: 'login' }
  if (to.name === 'login' && loggedIn) return { name: 'home' }
  return true
})

export default router
