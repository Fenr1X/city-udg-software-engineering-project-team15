// 前端 Mock(仅 dev 环境生效)—— 后端 US-101/102/201 就绪前,
// 用本地数据实现与后端完全相同的接口契约,便于独立联调前端页面。
//
// 启用(二选一,启用后需刷新页面):
//   1. 浏览器控制台:localStorage.setItem('USE_MOCK_API', '1')
//      恢复真实接口:localStorage.removeItem('USE_MOCK_API')
//   2. 项目根 .env.development 写入:VITE_USE_MOCK=1
//
// 数据保存在 localStorage.MOCK_DB(删除即重置);内置演示账号 demo / 123456。
// 接口契约(与 B/D 的后端实现保持一致,路径/请求体/响应体均相同):
//   POST /api/auth/register  { userId, password } → { ok, userId }
//   POST /api/auth/login     { userId, password } → { token, userId }
//   POST /api/auth/logout                         → { ok }
//   GET  /api/auth/me                             → { userId }
//   GET  /api/docs                                → DocInfo[]
//   GET  /api/docs/:docId                         → DocInfo
//   POST /api/docs           { title, docType }   → { docId, title, docType }
import { AxiosError } from 'axios'
import type { AxiosAdapter, AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import type { DocInfo, DocType } from './docs'

const DB_KEY = 'MOCK_DB'
const TOKEN_PREFIX = 'mock-token:'

interface MockDb {
  users: Record<string, string> // userId → password(仅本地联调,不涉及真实安全)
  docs: Array<{
    docId: string
    title: string
    docType: DocType
    ownerId: string
    updatedAt: string
  }>
}

export function isMockEnabled(): boolean {
  if (!import.meta.env.DEV) return false
  if ((import.meta.env.VITE_USE_MOCK as string | undefined) === '1') return true
  return localStorage.getItem('USE_MOCK_API') === '1'
}

export function createMockAdapter(): AxiosAdapter {
  return async (config: InternalAxiosRequestConfig): Promise<AxiosResponse> => {
    await sleep(120) // 模拟网络延迟,便于观察 loading 状态

    const method = (config.method ?? 'get').toLowerCase()
    const url = config.url ?? ''
    const db = loadDb()

    // ---------- 认证(US-101/102) ----------
    if (method === 'post' && url === '/api/auth/register') {
      const body = parseBody(config.data)
      const userId = String(body.userId ?? '').trim()
      const password = String(body.password ?? '')
      if (!userId) return fail(config, 400, '请输入账号')
      if (password.length < 6) return fail(config, 400, '密码至少 6 位')
      if (db.users[userId]) return fail(config, 409, '该账号已存在')
      db.users[userId] = password
      saveDb(db)
      return ok(config, { ok: true, userId })
    }

    if (method === 'post' && url === '/api/auth/login') {
      const body = parseBody(config.data)
      const userId = String(body.userId ?? '').trim()
      const password = String(body.password ?? '')
      if (!userId || db.users[userId] !== password) return fail(config, 401, '账号或密码错误')
      return ok(config, { token: `${TOKEN_PREFIX}${userId}`, userId })
    }

    if (method === 'post' && url === '/api/auth/logout') {
      requireUser(config, db)
      return ok(config, { ok: true })
    }

    if (method === 'get' && url === '/api/auth/me') {
      const userId = requireUser(config, db)
      return ok(config, { userId })
    }

    // ---------- 文档/看板(US-201) ----------
    if (method === 'get' && url === '/api/docs') {
      const me = requireUser(config, db)
      seedIfEmpty(db, me)
      const docs = db.docs.map(
        (doc): DocInfo => ({ ...doc, role: doc.ownerId === me ? 'owner' : 'editor' }),
      )
      return ok(config, docs)
    }

    if (method === 'post' && url === '/api/docs') {
      const me = requireUser(config, db)
      const body = parseBody(config.data)
      const title = String(body.title ?? '').trim()
      const docType = body.docType === 'board' ? 'board' : body.docType === 'doc' ? 'doc' : null
      if (!title) return fail(config, 400, '标题不能为空')
      if (!docType) return fail(config, 400, '类型必须是 doc 或 board')
      const docId = `${docType}-${Date.now().toString(36)}`
      db.docs.unshift({ docId, title, docType, ownerId: me, updatedAt: new Date().toISOString() })
      saveDb(db)
      return ok(config, { docId, title, docType })
    }

    const detailMatch = method === 'get' ? /^\/api\/docs\/([^/]+)$/.exec(url) : null
    if (detailMatch) {
      const me = requireUser(config, db)
      const doc = db.docs.find((item) => item.docId === decodeURIComponent(detailMatch[1]))
      if (!doc) return fail(config, 404, '文档不存在')
      const detail: DocInfo = { ...doc, role: doc.ownerId === me ? 'owner' : 'editor' }
      return ok(config, detail)
    }

    // 其余接口(成员邀请、协同鉴权等)待 C/E/F 联调时按需补入
    return fail(config, 404, `Mock 未实现该接口:${method.toUpperCase()} ${url}`)
  }
}

// ---------- 辅助函数 ----------

function loadDb(): MockDb {
  try {
    const raw = localStorage.getItem(DB_KEY)
    if (raw) return JSON.parse(raw) as MockDb
  } catch {
    // 数据损坏则重建
  }
  return { users: { demo: '123456' }, docs: [] }
}

function saveDb(db: MockDb): void {
  localStorage.setItem(DB_KEY, JSON.stringify(db))
}

function parseBody(data: unknown): Record<string, unknown> {
  if (typeof data === 'string' && data) {
    try {
      return JSON.parse(data) as Record<string, unknown>
    } catch {
      return {}
    }
  }
  if (data && typeof data === 'object') return data as Record<string, unknown>
  return {}
}

function requireUser(config: InternalAxiosRequestConfig, db: MockDb): string {
  const header = config.headers?.get?.('Authorization')
  // 请求拦截器会带上 "Bearer <token>",这里需先剥掉前缀(与真实后端行为一致)
  const raw = typeof header === 'string' ? header : ''
  const token = raw.startsWith('Bearer ') ? raw.slice('Bearer '.length) : raw
  const userId = token.startsWith(TOKEN_PREFIX) ? token.slice(TOKEN_PREFIX.length) : ''
  if (!userId || !db.users[userId]) fail(config, 401, '会话已失效,请重新登录')
  return userId
}

function ok<T>(config: InternalAxiosRequestConfig, data: T): AxiosResponse<T> {
  return { data, status: 200, statusText: 'OK', headers: {}, config }
}

function fail(config: InternalAxiosRequestConfig, status: number, message: string): never {
  // 模拟后端统一异常 JSON:code/error/message/path/timestamp
  const response: AxiosResponse = {
    data: { code: status, error: message, message, path: config.url ?? '', timestamp: new Date().toISOString() },
    status,
    statusText: '',
    headers: {},
    config,
  }
  throw new AxiosError(message, String(status), config, undefined, response)
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

// 首次打开列表时生成示例数据,演示"我的 / 分享给我的"两种徽标与类型筛选
function seedIfEmpty(db: MockDb, me: string): void {
  if (db.docs.length > 0) return
  const now = Date.now()
  db.docs.push(
    {
      docId: 'demo-doc-sprint1',
      title: '示例文档:Sprint 1 设计讨论',
      docType: 'doc',
      ownerId: me,
      updatedAt: new Date(now - 60 * 60 * 1000).toISOString(),
    },
    {
      docId: 'demo-board-tasks',
      title: '示例看板:任务跟踪',
      docType: 'board',
      ownerId: 'bob',
      updatedAt: new Date(now).toISOString(),
    },
  )
  saveDb(db)
}