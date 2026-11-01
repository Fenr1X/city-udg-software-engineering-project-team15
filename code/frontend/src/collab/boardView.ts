import * as Y from 'yjs'
import { getBoardMap, getBoardSnapshot, getColumns, moveCard } from './boardYjs'

export interface BoardColumnView {
  id: string
  title: string
  cards: { id: string; title: string }[]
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
    }).map((id: string) => ({ id, title: snapshot.cards[id].title })),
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

export function ensureDemoBoard(doc: Y.Doc): void {
  if (getBoardMap(doc).has('columns')) return
  // 种子内容与 ID 固定，让同时进入的新客户端合并同一份初始更新。
  // 固定 ID 只用于临时种子文档，不用于真实连接中的文档。
  const seed = new Y.Doc()
  seed.clientID = 1
  const board = seed.getMap('board')
  const columns = new Y.Array<Y.Map<unknown>>()
  const cards = new Y.Map<Y.Map<unknown>>()
  board.set('meta', new Y.Map([['title', '协同看板演示']]))
  board.set('columns', columns)
  board.set('cards', cards)
  const titles = ['To Do', 'In Progress', 'Done']
  const tasks = [['确认看板验收标准', '整理测试场景'], ['检查卡片样式'], []]
  titles.forEach((title, index) => {
    const columnId = ['todo', 'in-progress', 'done'][index]
    const column = new Y.Map<unknown>()
    const cardIds = new Y.Array<string>()
    column.set('id', columnId)
    column.set('title', title)
    column.set('cardIds', cardIds)
    columns.push([column])
    tasks[index].forEach((task, taskIndex) => {
      const id = `demo-${index}-${taskIndex}`
      cards.set(id, new Y.Map<unknown>([
        ['id', id], ['columnId', columnId], ['title', task],
        ['description', ''], ['assignee', null], ['dueDate', null],
      ]))
      cardIds.push([id])
    })
  })
  Y.applyUpdate(doc, Y.encodeStateAsUpdate(seed))
  seed.destroy()
}
