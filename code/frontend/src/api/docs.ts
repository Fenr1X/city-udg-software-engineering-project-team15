import { api } from './client'

// 文档/看板接口(US-201)。两者共用 doc_document 表,靠 docType 区分(doc/board)。

export type DocType = 'doc' | 'board'

// 当前用户在资源中的角色(来自 doc_member 表)
export type DocRole = 'owner' | 'editor' | 'viewer'

// 统一外壳与列表共用的展示文案
export const DOC_TYPE_LABEL: Record<DocType, string> = { doc: '文档', board: '看板' }
export const DOC_ROLE_LABEL: Record<DocRole, string> = {
  owner: '所有者',
  editor: '可编辑',
  viewer: '只读',
}

export interface DocInfo {
  docId: string
  title: string
  docType: DocType
  ownerId?: string
  role?: DocRole
  updatedAt?: string
}

export interface CreateDocPayload {
  title: string
  docType: DocType
}

// 创建文档/看板
export async function createDoc(payload: CreateDocPayload) {
  const { data } = await api.post('/api/docs', payload)
  return data as { docId: string; title: string; docType: DocType }
}

// 列表:包含"我的 + 分享给我的"(后端按 doc_member 汇总)
export async function listDocs() {
  const { data } = await api.get('/api/docs')
  return data as DocInfo[]
}

// 单个资源详情(打开文档时使用,协同信息由 US-202 扩展)
export async function getDoc(docId: string) {
  const { data } = await api.get(`/api/docs/${encodeURIComponent(docId)}`)
  return data as DocInfo
}