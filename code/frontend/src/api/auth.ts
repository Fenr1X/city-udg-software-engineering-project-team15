import { api } from './client'

// 认证接口(US-101/102),契约与后端约定:
//   POST /api/auth/register { userId, password } → { ok, userId }
//   POST /api/auth/login    { userId, password } → { token, userId }
//   POST /api/auth/logout                        → { ok }(会话立即失效)
//   GET  /api/auth/me                            → { userId }(会话校验)

export async function register(userId: string, password: string) {
  const { data } = await api.post('/api/auth/register', { userId, password })
  return data as { ok: boolean; userId: string }
}

export async function login(userId: string, password: string) {
  const { data } = await api.post('/api/auth/login', { userId, password })
  return data as { token: string; userId: string }
}

export async function logout() {
  const { data } = await api.post('/api/auth/logout')
  return data as { ok: boolean }
}

export async function me() {
  const { data } = await api.get('/api/auth/me')
  return data as { userId: string }
}