import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import './style.css'

// TODO(TECH-101): router 与 stores 目录由 A 在本任务中补齐(登录页/文档列表/路由守卫)
const app = createApp(App)
app.use(createPinia())
app.use(router)
app.mount('#app')
