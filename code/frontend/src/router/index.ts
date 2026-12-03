import { createRouter, createWebHistory } from 'vue-router'
import { readToken } from '../api/client'
import { sanitizeRedirect } from '../utils/navigation'

// 路由表(TECH-101 / US-201):
//   /                  文档和看板列表(需登录)
//   /login             登录/注册(meta.bare:不显示全局头部)
//   /workspace/:docId  统一外壳(多标签 + 顶部工具栏),按 docType 渲染文档编辑器或看板面板
//   /docs/:docId       旧路径,重定向到 /workspace/:docId,保留已有链接可用
const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/board/:docId',
      redirect: (to) => `/workspace/${encodeURIComponent(String(to.params.docId))}`,
    },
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
      // Sprint 2:协同编辑器/看板的统一外壳(A)
      path: '/workspace/:docId',
      name: 'workspace',
      component: () => import('../pages/WorkspaceView.vue'),
      props: true,
      meta: { requiresAuth: true },
    },
    {
      // Sprint 1 的旧入口,统一走外壳
      path: '/docs/:docId',
      redirect: (to) => ({
        name: 'workspace',
        params: { docId: String(to.params.docId ?? '') },
      }),
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

// 全局守卫:未登录访问受保护页面跳登录并保留回跳地址;已登录访问登录页回首页/回跳页
router.beforeEach((to) => {
  const loggedIn = !!readToken()
  if (to.meta.requiresAuth && !loggedIn) {
    return {
      name: 'login',
      query: to.fullPath === '/' ? {} : { redirect: to.fullPath },
    }
  }
  if (to.name === 'login' && loggedIn) {
    const redirect = sanitizeRedirect(to.query.redirect)
    return redirect === '/' ? { name: 'home' } : redirect
  }
  return true
})

export default router
