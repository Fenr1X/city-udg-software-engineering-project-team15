import { defineStore } from 'pinia'
import type { DocInfo, DocRole, DocType } from '../api/docs'
import { WORKSPACE_ACTIVE_KEY, WORKSPACE_TABS_KEY } from '../api/client'

// Sprint 2:协同编辑器/看板统一外壳的标签页状态(A)。
// 打开的资源以 docId 为唯一键，按浏览器标签页恢复，避免多账号的工作区互相覆盖。

export interface WorkspaceTab {
  docId: string
  title: string
  docType: DocType
  role?: DocRole
}

export type WorkspaceTabInput = Pick<DocInfo, 'docId' | 'title' | 'docType'> & { role?: DocRole }

const DOC_TYPES: DocType[] = ['doc', 'board']
const DOC_ROLES: DocRole[] = ['owner', 'editor', 'viewer']

function parseTabs(raw: string | null): WorkspaceTab[] {
  if (!raw) return []
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    const seen = new Set<string>()
    return parsed.filter((item): item is WorkspaceTab => {
      if (!item || typeof item !== 'object') return false
      const tab = item as Record<string, unknown>
      if (typeof tab.docId !== 'string' || !tab.docId || typeof tab.title !== 'string') return false
      if (!DOC_TYPES.includes(tab.docType as DocType)) return false
      if (tab.role !== undefined && !DOC_ROLES.includes(tab.role as DocRole)) return false
      if (seen.has(tab.docId)) return false
      seen.add(tab.docId)
      return true
    })
  } catch {
    // 数据损坏时按空标签页处理,不影响应用启动
    return []
  }
}

function createInitialState() {
  const tabs = parseTabs(sessionStorage.getItem(WORKSPACE_TABS_KEY))
  const saved = sessionStorage.getItem(WORKSPACE_ACTIVE_KEY) ?? ''
  const activeDocId = tabs.some((tab) => tab.docId === saved) ? saved : tabs[0]?.docId ?? ''
  return { tabs, activeDocId }
}

export const useWorkspaceStore = defineStore('workspace', {
  state: createInitialState,
  getters: {
    activeTab: (state): WorkspaceTab | null =>
      state.tabs.find((tab) => tab.docId === state.activeDocId) ?? null,
    tabCount: (state) => state.tabs.length,
  },
  actions: {
    persist() {
      sessionStorage.setItem(WORKSPACE_TABS_KEY, JSON.stringify(this.tabs))
      if (this.activeDocId) sessionStorage.setItem(WORKSPACE_ACTIVE_KEY, this.activeDocId)
      else sessionStorage.removeItem(WORKSPACE_ACTIVE_KEY)
    },

    /** 打开(或重新聚焦)一个资源标签,已存在时同步最新元数据 */
    openTab(doc: WorkspaceTabInput) {
      const existing = this.tabs.find((tab) => tab.docId === doc.docId)
      if (existing) {
        existing.title = doc.title
        existing.docType = doc.docType
        if (doc.role) existing.role = doc.role
      } else {
        this.tabs.push({
          docId: doc.docId,
          title: doc.title,
          docType: doc.docType,
          role: doc.role,
        })
      }
      this.activeDocId = doc.docId
      this.persist()
    },

    updateTab(docId: string, patch: Partial<Omit<WorkspaceTab, 'docId'>>) {
      const tab = this.tabs.find((item) => item.docId === docId)
      if (!tab) return
      Object.assign(tab, patch)
      this.persist()
    },

    activateTab(docId: string) {
      if (!this.tabs.some((tab) => tab.docId === docId)) return
      this.activeDocId = docId
      this.persist()
    },

    /**
     * 关闭标签,返回关闭后应激活的 docId(无标签时为 null)。
     * 关闭非当前标签时返回值即当前标签,调用方无需跳转。
     */
    closeTab(docId: string): string | null {
      const index = this.tabs.findIndex((tab) => tab.docId === docId)
      if (index === -1) return this.activeDocId || null
      this.tabs.splice(index, 1)
      if (this.activeDocId === docId) {
        this.activeDocId = this.tabs[index]?.docId ?? this.tabs[index - 1]?.docId ?? ''
      }
      this.persist()
      return this.activeDocId || null
    },

    closeAll() {
      this.tabs = []
      this.activeDocId = ''
      this.persist()
    },
  },
})
