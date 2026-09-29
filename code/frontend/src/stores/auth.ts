import { defineStore } from 'pinia'
import { AUTH_TOKEN_KEY, AUTH_USER_ID_KEY } from '../api/client'

// 认证状态(US-101/102):token 持久化在 localStorage,刷新后保持登录;
// 与 api/client.ts 共用存储键,401 时由拦截器统一清除。
export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: localStorage.getItem(AUTH_TOKEN_KEY) ?? '',
    userId: localStorage.getItem(AUTH_USER_ID_KEY) ?? '',
  }),
  getters: {
    loggedIn: (state) => !!state.token,
  },
  actions: {
    setAuth(token: string, userId: string) {
      this.token = token
      this.userId = userId
      localStorage.setItem(AUTH_TOKEN_KEY, token)
      localStorage.setItem(AUTH_USER_ID_KEY, userId)
    },
    clearAuth() {
      this.token = ''
      this.userId = ''
      localStorage.removeItem(AUTH_TOKEN_KEY)
      localStorage.removeItem(AUTH_USER_ID_KEY)
    },
  },
})