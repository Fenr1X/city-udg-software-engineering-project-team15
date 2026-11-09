// 只允许站内绝对路径,避免 401 回跳参数被利用做开放重定向。
export function sanitizeRedirect(value: unknown, fallback = '/'): string {
  if (typeof value !== 'string' || !value) return fallback
  if (!value.startsWith('/') || value.startsWith('//')) return fallback
  if (value.startsWith('/login')) return fallback
  return value
}
