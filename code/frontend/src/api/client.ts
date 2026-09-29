import axios from 'axios'
import type { AxiosError } from 'axios'
import { createMockAdapter, isMockEnabled } from './mock'

// 认证信息存储键(与 stores/auth.ts 共用)
export const AUTH_TOKEN_KEY = 'AUTH_TOKEN'
export const AUTH_USER_ID_KEY = 'AUTH_USER_ID'

export function readToken(): string {
  return localStorage.getItem(AUTH_TOKEN_KEY) ?? ''
}

export function clearStoredAuth(): void {
  localStorage.removeItem(AUTH_TOKEN_KEY)
  localStorage.removeItem(AUTH_USER_ID_KEY)
}

// 统一 axios 实例:开发环境走 vite 代理(/api → http://localhost:8080,见 vite.config.js),
// 需要直连其他地址时用环境变量 VITE_API_BASE 覆盖。
export const api = axios.create({
  baseURL: (import.meta.env.VITE_API_BASE as string | undefined) ?? '',
  timeout: 10000,
})

// 后端未就绪时的本地 Mock(仅 dev 生效,详见 api/mock.ts):
// localStorage.setItem('USE_MOCK_API', '1') 后刷新即启用,不会发出真实网络请求
if (isMockEnabled()) {
  api.defaults.adapter = createMockAdapter()
  console.info('[mock] 已启用前端 Mock(USE_MOCK_API=1),/api 请求走本地数据')
}

// 请求拦截器:自动注入 Bearer token
api.interceptors.request.use((config) => {
  const token = readToken()
  if (token) config.headers.set('Authorization', `Bearer ${token}`)
  return config
})

// 响应拦截器:401 自动清除会话并跳转登录页(US-102)
api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const axiosError = error as AxiosError<{ message?: string; error?: string }>
    const url = axiosError.config?.url ?? ''
    // 登录/注册接口的 401 表示"账号或密码错误",交给页面内联提示,不触发跳转
    const isAuthEntry = url.includes('/api/auth/login') || url.includes('/api/auth/register')
    if (axiosError.response?.status === 401 && !isAuthEntry) {
      clearStoredAuth()
      if (!window.location.pathname.startsWith('/login')) window.location.assign('/login')
    }
    return Promise.reject(error)
  },
)

// 从异常中提取可读错误信息(后端统一异常 JSON:code/error/message/path/timestamp)
export function getApiErrorMessage(error: unknown, fallback = '请求失败,请稍后重试'): string {
  const axiosError = error as AxiosError<{ message?: string; error?: string }>
  const data = axiosError.response?.data
  if (data?.message) return data.message
  if (data?.error) return data.error
  if (!axiosError.response) return '无法连接服务器,请确认后端已启动'
  // dev 环境 vite 代理连不上后端时返回 500 且无 JSON 错误体,给出可操作的提示
  if (axiosError.response.status >= 500) return '后端服务不可用,请确认已启动(默认 http://localhost:8080)'
  return axiosError.message || fallback
}