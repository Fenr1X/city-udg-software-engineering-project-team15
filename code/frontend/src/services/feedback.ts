import { reactive } from 'vue'
import type { App } from 'vue'

// Sprint 3:全局反馈中心(A)。
// 与 Pinia 解耦,axios 拦截器、Vue 错误处理、网络事件都可以直接调用,
// 由 App.vue 中的 GlobalFeedback 统一渲染 toast / 断网横幅。

export type FeedbackKind = 'error' | 'warning' | 'success' | 'info'

export interface FeedbackItem {
  id: number
  kind: FeedbackKind
  message: string
  detail?: string
  duration: number
}

interface FeedbackInput {
  kind: FeedbackKind
  message: string
  detail?: string
  duration?: number
}

export const feedbackState = reactive<{ items: FeedbackItem[] }>({ items: [] })

// online 来自浏览器网络事件;reachable 表示业务后端是否可达(请求失败后置 false)
export const connectionState = reactive({
  online: typeof navigator === 'undefined' ? true : navigator.onLine,
  reachable: true,
})

let nextId = 1
const dismissTimers = new Map<number, number>()
const reconnectListeners = new Set<() => void>()
let offlineNoticeId: number | null = null
let networkFailureNoticeId: number | null = null

export function pushFeedback(input: FeedbackInput): number {
  // 相同提示合并,避免并发请求失败时刷屏
  const duplicate = feedbackState.items.find(
    (item) => item.kind === input.kind && item.message === input.message,
  )
  if (duplicate) return duplicate.id

  const id = nextId++
  const item: FeedbackItem = { ...input, id, duration: input.duration ?? 6000 }
  feedbackState.items.push(item)

  if (item.duration > 0) {
    const timer = window.setTimeout(() => dismissFeedback(id), item.duration)
    dismissTimers.set(id, timer)
  }
  return id
}

export function dismissFeedback(id: number) {
  const index = feedbackState.items.findIndex((item) => item.id === id)
  if (index >= 0) feedbackState.items.splice(index, 1)
  const timer = dismissTimers.get(id)
  if (timer !== undefined) {
    window.clearTimeout(timer)
    dismissTimers.delete(id)
  }
}

export function clearFeedback() {
  feedbackState.items.splice(0)
  dismissTimers.forEach((timer) => window.clearTimeout(timer))
  dismissTimers.clear()
}

export function notifySessionExpired() {
  pushFeedback({ kind: 'warning', message: '登录已过期，请重新登录', duration: 5000 })
}

export function notifyForbidden(message?: string) {
  const detail = message && message !== '无权限执行该操作' ? message : undefined
  pushFeedback({ kind: 'error', message: '无权限执行该操作', detail, duration: 7000 })
}

export function notifyRateLimited(message?: string) {
  pushFeedback({
    kind: 'warning',
    message: message || '请求过于频繁，请稍后再试',
    duration: 6000,
  })
}

export function notifyServerError(message?: string) {
  pushFeedback({
    kind: 'error',
    message: message || '服务暂时不可用，请稍后重试',
    duration: 7000,
  })
}

export function notifyNetworkFailure() {
  markServerUnreachable()
  networkFailureNoticeId = pushFeedback({
    kind: 'error',
    message: '网络连接失败，请检查网络后重试',
    duration: 6000,
  })
}

export function notifyUnexpectedError(error: unknown) {
  const detail = error instanceof Error ? error.message : typeof error === 'string' ? error : undefined
  pushFeedback({ kind: 'error', message: '页面发生异常，请刷新重试', detail, duration: 8000 })
}

// ---------- 连接状态 ----------

export function markServerReachable() {
  const recovered = !connectionState.reachable
  connectionState.reachable = true
  if (recovered && connectionState.online) {
    pushFeedback({ kind: 'success', message: '网络已恢复', duration: 3000 })
  }
}

export function markServerUnreachable() {
  connectionState.reachable = false
}

/** 注册网络恢复回调,返回取消函数(页面可用来自动重新加载失败数据) */
export function onReconnect(listener: () => void): () => void {
  reconnectListeners.add(listener)
  return () => {
    reconnectListeners.delete(listener)
  }
}

function emitReconnect() {
  reconnectListeners.forEach((listener) => {
    try {
      listener()
    } catch (error) {
      console.error('[network] 重连回调执行失败', error)
    }
  })
}

function updateOnlineState(online: boolean) {
  if (connectionState.online === online) return
  connectionState.online = online
  if (online) {
    connectionState.reachable = true
    // 网络已恢复,清掉断网/失败提示,避免与恢复提示同时停留
    if (offlineNoticeId !== null) {
      dismissFeedback(offlineNoticeId)
      offlineNoticeId = null
    }
    if (networkFailureNoticeId !== null) {
      dismissFeedback(networkFailureNoticeId)
      networkFailureNoticeId = null
    }
    pushFeedback({ kind: 'success', message: '网络已恢复，正在重新连接…', duration: 3500 })
    emitReconnect()
  } else {
    connectionState.reachable = false
    offlineNoticeId = pushFeedback({
      kind: 'warning',
      message: '网络连接已断开，恢复后将自动重连',
      duration: 5000,
    })
  }
}

export function installNetworkWatcher() {
  connectionState.online = navigator.onLine
  window.addEventListener('offline', () => updateOnlineState(false))
  window.addEventListener('online', () => updateOnlineState(true))
}

// ---------- 未捕获异常兜底 ----------

let errorHandlersInstalled = false

function isHandledApiError(error: unknown): boolean {
  return !!error && typeof error === 'object' && (error as { isAxiosError?: boolean }).isAxiosError === true
}

export function installGlobalErrorHandlers(app: App) {
  if (errorHandlersInstalled) return
  errorHandlersInstalled = true

  app.config.errorHandler = (error, _instance, info) => {
    console.error(`[vue] ${info}`, error)
    notifyUnexpectedError(error)
  }

  window.addEventListener('unhandledrejection', (event) => {
    // 接口错误已由页面 catch 或全局拦截器处理,不重复提示
    if (isHandledApiError(event.reason)) return
    console.error('[promise] 未处理的 Promise 异常', event.reason)
    notifyUnexpectedError(event.reason)
  })

  window.addEventListener('error', (event) => {
    if (!event.error) return
    console.error('[window] 未捕获异常', event.error)
    notifyUnexpectedError(event.error)
  })
}
