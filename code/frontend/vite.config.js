import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5173,
    // 开发环境把 /api 转发到业务后端(TECH-102,:8080),规避跨域;
    // 需要直连其他地址时,用环境变量 VITE_API_BASE 覆盖(见 src/api/client.ts)。
    proxy: {
      '/collab': {
        target: process.env.VIRTUAL_PEER_URL || 'http://127.0.0.1:1235',
        rewrite: path => path.replace(/^\/collab/, ''),
        changeOrigin: true,
      },
      '/api': {
        target: process.env.BACKEND_URL || 'http://127.0.0.1:8080',
        changeOrigin: true,
      },
    },
  },
})
