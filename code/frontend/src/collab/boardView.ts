import * as Y from 'yjs'
import { addCard, getBoardMap, getBoardSnapshot, getColumns, moveCard, updateCard, type BoardCardValue } from './boardYjs'

export type CardDraft = Omit<BoardCardValue, 'id'>

export interface BoardColumnView {
  id: string
  title: string
  cards: BoardCardValue[]
}

export function readColumns(doc: Y.Doc): BoardColumnView[] {
  const board = getBoardMap(doc)
  if (!board.has('columns') || !board.has('cards')) return []
  const snapshot = getBoardSnapshot(doc)
  const seen = new Set<string>()
  return snapshot.columns.map(column => ({
    id: column.id,
    title: column.title,
    // 并发移动可能保留旧列引用，显示时以卡片的 columnId 为准。
    cards: column.cardIds.filter((id: string) => {
      if (!snapshot.cards[id] || snapshot.cards[id].columnId !== column.id || seen.has(id)) return false
      seen.add(id)
      return true
    }).map((id: string) => ({
      ...snapshot.cards[id],
      description: snapshot.cards[id].description ?? '',
      assignee: snapshot.cards[id].assignee ?? null,
      dueDate: snapshot.cards[id].dueDate ?? null,
    })),
  }))
}

export function moveBefore(doc: Y.Doc, cardId: string, columnId: string, beforeId: string | null): void {
  const snapshot = getBoardSnapshot(doc)
  const target = snapshot.columns.find(column => column.id === columnId)
  const card = snapshot.cards[cardId]
  if (!target || !card || beforeId === cardId) return
  doc.transact(() => {
    // 先清理旧引用，再计算目标位置；保留当前列的一个引用以复用 E 的 moveCard。
    const columns = getColumns(doc).toArray()
    for (const column of columns) {
      const ids = column.get('cardIds') as Y.Array<string>
      const firstIndex = ids.toArray().indexOf(cardId)
      for (let index = ids.length - 1; index >= 0; index--) {
        if (ids.get(index) === cardId &&
          (column.get('id') !== card.columnId || index !== firstIndex)) {
          ids.delete(index, 1)
        }
      }
    }
    const ids = columns.find(column => column.get('id') === columnId)!.get('cardIds') as Y.Array<string>
    const index = beforeId === null ? ids.length : ids.toArray().indexOf(beforeId)
    moveCard(doc, cardId, columnId, index < 0 ? ids.length : index)
  })
}

// 只写入用户实际改动的字段，保留弹窗打开后其他成员修改的字段与位置。
export function saveCardDraft(doc: Y.Doc, draft: CardDraft, original?: BoardCardValue): string {
  const snapshot = getBoardSnapshot(doc)
  if (!draft.title.trim() || (original && !snapshot.cards[original.id])) return ''
  const changedColumn = !original || draft.columnId !== original.columnId
  if (changedColumn && !snapshot.columns.some(column => column.id === draft.columnId)) return ''
  let id = original?.id ?? ''
  doc.transact(() => {
    if (!original) id = addCard(doc, draft.columnId, draft.title.trim())
    if (!id) return
    const fields = ['title', 'description', 'assignee', 'dueDate'] as const
    const patch = Object.fromEntries(fields
      .filter(field => !original || draft[field] !== original[field])
      .map(field => [field, field === 'title' ? draft.title.trim() : draft[field]]))
    updateCard(doc, id, patch)
    if (original && changedColumn) moveBefore(doc, id, draft.columnId, null)
  })
  return id
}

export function ensureBoard(doc: Y.Doc): void {
  if (getBoardMap(doc).has('columns')) return
  // 种子内容与 ID 固定，让同时进入的新客户端合并同一份初始更新。
  // 固定 ID 只用于临时种子文档，不用于真实连接中的文档。
  const seed = new Y.Doc()
  seed.clientID = 1
  const board = seed.getMap('board')
  const columns = new Y.Array<Y.Map<unknown>>()
  const cards = new Y.Map<Y.Map<unknown>>()
  board.set('meta', new Y.Map([['title', '任务看板']]))
  board.set('columns', columns)
  board.set('cards', cards)
  const titles = ['To Do', 'In Progress', 'Done']
  titles.forEach((title, index) => {
    const columnId = ['todo', 'in-progress', 'done'][index]
    const column = new Y.Map<unknown>()
    const cardIds = new Y.Array<string>()
    column.set('id', columnId)
    column.set('title', title)
    column.set('cardIds', cardIds)
    columns.push([column])
  })
  Y.applyUpdate(doc, Y.encodeStateAsUpdate(seed))
  seed.destroy()
}
