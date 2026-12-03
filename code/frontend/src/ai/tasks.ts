export interface TaskCandidate { id: string; title: string; description: string; selected: boolean }
export interface TaskBatch { id: string; user: string; boardId: string; sourceDocId: string; sourceTitle: string; createdAt: number; tasks: TaskCandidate[] }

export function parseTaskCandidates(text: string): TaskCandidate[] {
  const source = text.trim().replace(/^```(?:json)?\s*\n([\s\S]*?)\n```$/i, '$1')
  let rows: unknown
  try { rows = JSON.parse(source) } catch { throw new Error('AI 返回的任务不是有效 JSON，请重新生成') }
  if (!Array.isArray(rows) || rows.length < 1 || rows.length > 20) throw new Error('任务候选必须为 1–20 项')
  return rows.map((row, index) => {
    if (!row || typeof row.title !== 'string' || !row.title.trim() || row.title.trim().length > 120 ||
      typeof row.description !== 'string' || row.description.length > 2000) {
      throw new Error(`第 ${index + 1} 项格式不正确（标题 1–120 字，描述最多 2000 字）`)
    }
    return { id: String(index), title: row.title.trim(), description: row.description, selected: true }
  })
}

const prefix = 'AI_TASK_BATCH:'
export function saveTaskBatch(batch: TaskBatch): void {
  sessionStorage.setItem(prefix + batch.id, JSON.stringify(batch))
}
export function loadTaskBatch(id: string, boardId: string, user: string): TaskBatch | null {
  const raw = sessionStorage.getItem(prefix + id)
  if (!raw) return null
  try {
    const batch = JSON.parse(raw) as TaskBatch
    if (!batch || batch.id !== id || batch.boardId !== boardId || batch.user !== user ||
      typeof batch.sourceDocId !== 'string' || !batch.sourceDocId || batch.sourceDocId.length > 64 ||
      typeof batch.sourceTitle !== 'string' || batch.sourceTitle.length > 255 ||
      !Number.isFinite(batch.createdAt) || batch.createdAt > Date.now() || Date.now() - batch.createdAt > 86400000) return null
    parseTaskCandidates(JSON.stringify(batch.tasks))
    if (!batch.tasks.every(item => typeof item.id === 'string' && /^[a-zA-Z0-9_-]{1,79}$/.test(item.id) &&
      typeof item.selected === 'boolean') || new Set(batch.tasks.map(item => item.id)).size !== batch.tasks.length) return null
    return batch
  } catch { return null }
}
export function discardTaskBatch(id: string): void { sessionStorage.removeItem(prefix + id) }
