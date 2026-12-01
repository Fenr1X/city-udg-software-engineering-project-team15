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
  wsUrl?: string
  room?: string
}

type DocResponse = Omit<DocInfo, 'ownerId'> & { ownerId?: number | string; myRole?: DocRole }

function normalizeDoc(doc: DocResponse): DocInfo {
  return { ...doc, ownerId: doc.ownerId == null ? undefined : String(doc.ownerId), role: doc.myRole ?? doc.role }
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
  const all: DocResponse[] = []
  for (let page = 1; ; page++) {
    const { data } = await api.get('/api/docs', { params: { page, size: 100 } })
    // 本地演示适配器仍返回数组；真实 API 返回分页结果。
    if (Array.isArray(data)) return (data as DocResponse[]).map(normalizeDoc)
    const result = data as { records: DocResponse[]; total: number }
    all.push(...result.records)
    if (!result.records.length || all.length >= result.total) return all.map(normalizeDoc)
  }
}

// 单个资源详情(打开文档时使用,协同信息由 US-202 扩展)
export async function getDoc(docId: string) {
  const { data } = await api.get(`/api/docs/${encodeURIComponent(docId)}`)
  return normalizeDoc(data as DocResponse)
}

// 文档与看板共用删除接口，后端校验只有 owner 可以删除。
export async function deleteDoc(docId: string): Promise<void> {
  await api.delete(`/api/docs/${encodeURIComponent(docId)}`)
}

export interface DocMember {
  userId: string | number
  username: string
  role: DocRole
}
export async function listMembers(docId: string): Promise<DocMember[]> {
  const { data } = await api.get(`/api/docs/${encodeURIComponent(docId)}/members`)
  return data
}
export async function setMember(docId: string, userId: string, role: 'editor' | 'viewer') {
  await api.post(`/api/docs/${encodeURIComponent(docId)}/members`, { userId, role })
}
export async function removeMember(docId: string, userId: string) {
  await api.delete(`/api/docs/${encodeURIComponent(docId)}/members/${encodeURIComponent(userId)}`)
}
