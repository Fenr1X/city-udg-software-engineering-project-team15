// 把 axios 拦截器(无法直接依赖 router)与路由层解耦:
// client.ts 在会话失效时通知这里,main.ts 注册实际跳转逻辑。

type UnauthorizedHandler = (redirect: string) => void

let handler: UnauthorizedHandler | null = null

export function registerUnauthorizedHandler(next: UnauthorizedHandler) {
  handler = next
}

export function requestLoginRedirect(redirect: string) {
  handler?.(redirect)
}
