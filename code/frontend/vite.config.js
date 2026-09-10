import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  // TODO(TECH-101): 如需用 /api 代理规避跨域,在此加 server.proxy;
  // 当前方案由后端 CORS 放行 http://localhost:5173(见 backend README)
})
