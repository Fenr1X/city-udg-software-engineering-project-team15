import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import './style.css'
import {
  installGlobalErrorHandlers,
  installNetworkWatcher,
  notifyUnexpectedError,
} from './services/feedback'
import { registerUnauthorizedHandler } from './services/appBridge'
import { useAuthStore } from './stores/auth'
import { useWorkspaceStore } from './stores/workspace'

const app = createApp(App)
const pinia = createPinia()
app.use(pinia)
app.use(router)

// Sprint 3:网络断连/恢复监听 + 未捕获异常兜底
installNetworkWatcher()
installGlobalErrorHandlers(app)

router.onError((error) => {
  console.error('[router] 路由加载失败', error)
  notifyUnexpectedError(error)
})

// 401 拦截器通过 appBridge 回调到这里:清会话/标签页,带原地址跳登录
registerUnauthorizedHandler((redirect) => {
  useAuthStore(pinia).clearAuth()
  useWorkspaceStore(pinia).closeAll()
  if (router.currentRoute.value.name !== 'login') {
    void router.replace({
      name: 'login',
      query: redirect && redirect !== '/' ? { redirect } : {},
    })
  }
})

app.mount('#app')
