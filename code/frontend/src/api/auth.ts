import { api } from './client'

// 页面沿用 userId 表示登录账号，HTTP 请求按后端契约使用 username。

export async function register(userId: string, password: string) {
  const { data } = await api.post('/api/auth/register', { username: userId, password })
  return data as { token: string }
}

export async function login(userId: string, password: string) {
  const { data } = await api.post('/api/auth/login', { username: userId, password })
  return { token: data.token as string, userId }
}

export async function logout() {
  const { data } = await api.post('/api/auth/logout')
  return data as { ok: boolean }
}

export async function me() {
  const { data } = await api.get('/api/users/me')
  return { userId: data.username as string, accountId: String(data.id) }
}
