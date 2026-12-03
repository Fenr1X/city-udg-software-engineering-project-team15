import axios, { AxiosError } from 'axios'
import type { InternalAxiosRequestConfig } from 'axios'
import { createMockAdapter, isMockEnabled } from './mock'
import {
  markServerReachable,
  markServerUnreachable,
  notifyForbidden,
  notifyNetworkFailure,
  notifyRateLimited,
  notifyServerError,
  notifySessionExpired,
} from '../services/feedback'
import { requestLoginRedirect } from '../services/appBridge'

// 认证信息存储键(与 stores/auth.ts 共用)
export const AUTH_TOKEN_KEY = 'AUTH_TOKEN'
export const AUTH_USER_ID_KEY = 'AUTH_USER_ID'

// 统一外壳的标签页状态键(与 stores/workspace.ts 共用),登出/会话失效时一并清理
export const WORKSPACE_TABS_KEY = 'WORKSPACE_TABS'
export const WORKSPACE_ACTIVE_KEY = 'WORKSPACE_ACTIVE'

export function readToken(): string {
  return sessionStorage.getItem(AUTH_TOKEN_KEY) ?? ''
}

export function readUserId(): string {
  return sessionStorage.getItem(AUTH_USER_ID_KEY) ?? ''
}

export function clearStoredAuth(): void {
  sessionStorage.removeItem(AUTH_TOKEN_KEY)
  sessionStorage.removeItem(AUTH_USER_ID_KEY)
  sessionStorage.removeItem(WORKSPACE_TABS_KEY)
  sessionStorage.removeItem(WORKSPACE_ACTIVE_KEY)
}

// ---------- Sprint 3:全局异常拦截参数 ----------

interface ApiEnvelope {
  code: number
  message?: unknown
  data?: unknown
}

interface RetryableConfig extends InternalAxiosRequestConfig {
  __networkRetry?: number
}

const AUTH_ENTRY_PATHS = ['/api/auth/login', '/api/auth/register']
const IDEMPOTENT_METHODS = new Set(['get', 'head', 'options'])
const MAX_NETWORK_RETRIES = 2
const RETRY_DELAYS_MS = [1200, 3000]
let lastUnauthorizedAt = 0

function isAuthEntry(url?: string): boolean {
  return AUTH_ENTRY_PATHS.some((path) => (url ?? '').includes(path))
}

function isApiEnvelope(data: unknown): data is ApiEnvelope {
  if (!data || typeof data !== 'object') return false
  return typeof (data as { code?: unknown }).code === 'number'
}

function responseMessage(error: AxiosError<{ message?: string; error?: string }>): string | undefined {
  return error.response?.data?.message ?? error.response?.data?.error
}

function currentRedirectPath(): string {
  const path = `${window.location.pathname}${window.location.search}${window.location.hash}`
  return path.startsWith('/login') ? '' : path
}

// 401 统一处理:清会话 + 全局提示 + 带回跳地址跳登录;并发 401 只提示/跳转一次
export function handleUnauthorized(): void {
  clearStoredAuth()
  const now = Date.now()
  if (now - lastUnauthorizedAt < 1000) return
  lastUnauthorizedAt = now
  notifySessionExpired()
  requestLoginRedirect(currentRedirectPath())
}

// 断网/后端不可达时,幂等请求按退避等待后自动重试;恢复联网会立即唤醒
function waitForRetry(attempt: number): Promise<void> {
  const delay = navigator.onLine
    ? RETRY_DELAYS_MS[Math.min(attempt, RETRY_DELAYS_MS.length - 1)]
    : 10000
  return new Promise((resolve) => {
    let settled = false
    let timer = 0
    const finish = () => {
      if (settled) return
      settled = true
      window.clearTimeout(timer)
      window.removeEventListener('online', finish)
      resolve()
    }
    timer = window.setTimeout(finish, delay)
    window.addEventListener('online', finish)
  })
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

// 响应拦截器(Sprint 3):
//   - HTTP 401 / 业务码 401:清会话、全局提示并带原地址回跳登录
//   - HTTP 403 / 业务码 403、1101、1102:全局“无权限”提示
//   - 429、5xx:全局错误提示
//   - 断网/超时:幂等请求自动退避重试,最终失败后提示
//   - HTTP 200 + 非 0 业务码(后端 ApiResponse)同样按异常处理
api.interceptors.response.use(
  (response) => {
    markServerReachable()

    const body = response.data
    if (isApiEnvelope(body) && body.code !== 0) {
      const message = typeof body.message === 'string' && body.message ? body.message : '请求失败'
      const businessError = new AxiosError(
        message,
        String(body.code),
        response.config,
        undefined,
        response,
      )
      if (body.code === 401) handleUnauthorized()
      else if (body.code === 403 || body.code === 1101 || body.code === 1102) {
        notifyForbidden(message)
      } else if (body.code === 429) {
        notifyRateLimited(message)
      }
      return Promise.reject(businessError)
    }

    if (isApiEnvelope(body)) response.data = body.data
    return response
  },
  async (error: unknown) => {
    const axiosError = error as AxiosError<{ message?: string; error?: string }>
    if ((axiosError as { code?: string }).code === 'ERR_CANCELED') return Promise.reject(error)

    const config = axiosError.config as RetryableConfig | undefined
    const status = axiosError.response?.status
    const message = responseMessage(axiosError)

    // 登录/注册接口的 401 表示"账号或密码错误",交给页面内联提示,不触发跳转
    if (status === 401 && !isAuthEntry(config?.url)) {
      handleUnauthorized()
      return Promise.reject(error)
    }
    if (status === 403) {
      notifyForbidden(message)
      return Promise.reject(error)
    }
    if (status === 429) {
      notifyRateLimited(message)
      return Promise.reject(error)
    }
    if (typeof status === 'number' && status >= 500) {
      notifyServerError(message || `服务暂时不可用(${status})`)
      return Promise.reject(error)
    }

    // 无响应 = 断网/超时/后端不可达;只自动重试幂等请求,避免重复创建
    if (!axiosError.response) {
      markServerUnreachable()
      const method = (config?.method ?? 'get').toLowerCase()
      const retries = config?.__networkRetry ?? 0
      if (config && IDEMPOTENT_METHODS.has(method) && retries < MAX_NETWORK_RETRIES) {
        config.__networkRetry = retries + 1
        await waitForRetry(retries)
        return api.request(config)
      }
      notifyNetworkFailure()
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
  if (!axiosError.response) return '网络连接失败,请检查网络或确认后端已启动'
  // dev 环境 vite 代理连不上后端时返回 500 且无 JSON 错误体,给出可操作的提示
  if (axiosError.response.status >= 500) return '后端服务不可用,请确认已启动(默认 http://localhost:8080)'
  if (axiosError.response.status === 403) return '无权限执行该操作'
  if (axiosError.response.status === 429) return '请求过于频繁,请稍后再试'
  return axiosError.message || fallback
}
