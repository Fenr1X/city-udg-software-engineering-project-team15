import { defineStore } from 'pinia'
import { AUTH_TOKEN_KEY, AUTH_USER_ID_KEY, clearStoredAuth, readToken, readUserId } from '../api/client'

// 认证状态按浏览器标签页保存在 sessionStorage，刷新保留，不覆盖其他标签页的账号。
// 与 api/client.ts 共用存储键,401 时由拦截器统一清除。
export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: readToken(),
    userId: readUserId(),
  }),
  getters: {
    loggedIn: (state) => !!state.token,
  },
  actions: {
    setAuth(token: string, userId: string) {
      this.token = token
      this.userId = userId
      sessionStorage.setItem(AUTH_TOKEN_KEY, token)
      sessionStorage.setItem(AUTH_USER_ID_KEY, userId)
    },
    clearAuth() {
      this.token = ''
      this.userId = ''
      clearStoredAuth()
    },
  },
})
