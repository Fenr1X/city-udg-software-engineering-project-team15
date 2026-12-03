import * as Y from 'yjs'
import type { TaskBatch } from '../ai/tasks'
import { getColumns, getCards } from './boardYjs'

/** One confirmed batch is append-only. Receipts prevent re-import after deletion/reload. */
export function importTasks(doc: Y.Doc, columnId: string, batch: TaskBatch): number {
  const column = getColumns(doc).toArray().find(item => item.get('id') === columnId)
  if (!column) throw new Error('目标列已删除，请重新选择')
  const selected = batch.tasks.filter(task => task.selected)
  for (const item of selected) {
    if (!item.title.trim() || item.title.trim().length > 120 || item.description.length > 2000) throw new Error('请检查任务标题和描述长度')
  }
  let count = 0
  doc.transact(() => {
    const receipts = doc.getMap<boolean>('task-imports')
    const cards = getCards(doc)
    for (const item of selected) {
      const id = `ai-${batch.id}-${item.id}`
      if (receipts.has(id) || cards.has(id)) continue
      const card = new Y.Map()
      for (const [key, value] of Object.entries({ id, columnId, title: item.title.trim(), description: item.description,
        assignee: null, dueDate: null, sourceDocId: batch.sourceDocId, sourceTitle: batch.sourceTitle, importBatchId: batch.id })) card.set(key, value)
      cards.set(id, card)
      ;(column.get('cardIds') as Y.Array<string>).push([id])
      receipts.set(id, true)
      count++
    }
  }, 'confirmed-ai-tasks')
  return count
}
