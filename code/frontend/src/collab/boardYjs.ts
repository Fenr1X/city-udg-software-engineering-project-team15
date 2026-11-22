import * as Y from 'yjs'

const ROOT_KEY = 'board'
const META_KEY = 'meta'
const COLUMNS_KEY = 'columns'
const CARDS_KEY = 'cards'

export interface BoardCardValue {
  id: string
  columnId: string
  title: string
  description: string
  assignee: string | null
  dueDate: string | null
  sourceDocId?: string
  sourceTitle?: string
  importBatchId?: string
}

function newId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export function createBoardDoc(): Y.Doc {
  return new Y.Doc()
}

export function getBoardMap(doc: Y.Doc): Y.Map<any> {
  return doc.getMap(ROOT_KEY)
}

export function getColumns(doc: Y.Doc): Y.Array<any> {
  const board = getBoardMap(doc)
  if (!board.has(COLUMNS_KEY)) {
    board.set(COLUMNS_KEY, new Y.Array<any>())
  }
  return board.get(COLUMNS_KEY) as Y.Array<any>
}

export function getCards(doc: Y.Doc): Y.Map<any> {
  const board = getBoardMap(doc)
  if (!board.has(CARDS_KEY)) {
    board.set(CARDS_KEY, new Y.Map<any>())
  }
  return board.get(CARDS_KEY) as Y.Map<any>
}

export function initBoard(doc: Y.Doc, title = 'Untitled Board'): void {
  doc.transact(() => {
    const board = getBoardMap(doc)

    if (!board.has(META_KEY)) {
      board.set(META_KEY, new Y.Map<any>())
    }
    const meta = board.get(META_KEY) as Y.Map<any>
    meta.set('title', title)

    if (!board.has(COLUMNS_KEY)) {
      board.set(COLUMNS_KEY, new Y.Array<any>())
    }
    if (!board.has(CARDS_KEY)) {
      board.set(CARDS_KEY, new Y.Map<any>())
    }

    const columns = getColumns(doc)
    if (columns.length === 0) {
      for (const columnTitle of ['To Do', 'In Progress', 'Done']) {
        const column = new Y.Map<any>()
        column.set('id', newId('col'))
        column.set('title', columnTitle)
        column.set('cardIds', new Y.Array<any>())
        columns.push([column])
      }
    }
  })
}

export function addColumn(doc: Y.Doc, title: string): string {
  let id = ''
  doc.transact(() => {
    const column = new Y.Map<any>()
    id = newId('col')
    column.set('id', id)
    column.set('title', title)
    column.set('cardIds', new Y.Array<any>())
    getColumns(doc).push([column])
  })
  return id
}

export function renameColumn(doc: Y.Doc, columnId: string, title: string): void {
  doc.transact(() => {
    const column = getColumns(doc).toArray().find((item) => item.get('id') === columnId)
    if (column) {
      column.set('title', title)
    }
  })
}

export function deleteColumn(doc: Y.Doc, columnId: string): string[] {
  const deletedCardIds: string[] = []
  doc.transact(() => {
    const columns = getColumns(doc)
    const cards = getCards(doc)
    const index = columns.toArray().findIndex((item) => item.get('id') === columnId)

    if (index === -1) {
      return
    }

    // 以当前归属为准，避免并发移动留下的旧引用误删其他列卡片。
    for (const [cardId, card] of Array.from(cards.entries())) {
      if (card.get('columnId') === columnId) {
        deleteCard(doc, cardId)
        deletedCardIds.push(cardId)
      }
    }
    columns.delete(index, 1)
  })
  return deletedCardIds
}

export function addCard(doc: Y.Doc, columnId: string, title: string): string {
  let cardId = ''
  doc.transact(() => {
    const columns = getColumns(doc)
    const cards = getCards(doc)
    const column = columns.toArray().find((item) => item.get('id') === columnId)

    if (!column) {
      return
    }

    cardId = newId('card')
    const card = new Y.Map<any>()
    card.set('id', cardId)
    card.set('columnId', columnId)
    card.set('title', title)
    card.set('description', '')
    card.set('assignee', null)
    card.set('dueDate', null)
    cards.set(cardId, card)

    const cardIds = column.get('cardIds') as Y.Array<any>
    cardIds.push([cardId])
  })
  return cardId
}

export function updateCard(
  doc: Y.Doc,
  cardId: string,
  patch: Partial<Omit<BoardCardValue, 'id'>>
): void {
  doc.transact(() => {
    const card = getCards(doc).get(cardId)
    if (!card) {
      return
    }

    for (const [key, value] of Object.entries(patch)) {
      card.set(key, value)
    }
  })
}

export function deleteCard(doc: Y.Doc, cardId: string): void {
  doc.transact(() => {
    const cards = getCards(doc)
    const card = cards.get(cardId)
    if (!card) {
      return
    }

    // 并发移动可能留下其他列中的引用，删除时一并清理。
    for (const column of getColumns(doc).toArray()) {
      const cardIds = column.get('cardIds') as Y.Array<any>
      for (let index = cardIds.length - 1; index >= 0; index--) {
        if (cardIds.get(index) === cardId) cardIds.delete(index, 1)
      }
    }

    cards.delete(cardId)
  })
}

export function moveCard(
  doc: Y.Doc,
  cardId: string,
  targetColumnId: string,
  targetIndex: number
): void {
  doc.transact(() => {
    const card = getCards(doc).get(cardId)
    if (!card) {
      return
    }

    const sourceColumnId = card.get('columnId') as string
    const columns = getColumns(doc)
    const sourceColumn = columns.toArray().find((item) => item.get('id') === sourceColumnId)
    const targetColumn = columns.toArray().find((item) => item.get('id') === targetColumnId)

    if (!sourceColumn || !targetColumn) {
      return
    }

    const sourceCardIds = sourceColumn.get('cardIds') as Y.Array<any>
    const targetCardIds = targetColumn.get('cardIds') as Y.Array<any>

    if (sourceColumnId === targetColumnId) {
      const currentIndex = sourceCardIds.toArray().indexOf(cardId)
      if (currentIndex === -1 || currentIndex === targetIndex) {
        return
      }

      sourceCardIds.delete(currentIndex, 1)
      const adjustedIndex = targetIndex > currentIndex ? targetIndex - 1 : targetIndex
      sourceCardIds.insert(Math.max(0, Math.min(adjustedIndex, sourceCardIds.length)), [cardId])
      return
    }

    const sourceIndex = sourceCardIds.toArray().indexOf(cardId)
    if (sourceIndex !== -1) {
      sourceCardIds.delete(sourceIndex, 1)
    }

    targetCardIds.insert(Math.max(0, Math.min(targetIndex, targetCardIds.length)), [cardId])
    card.set('columnId', targetColumnId)
  })
}

export function getBoardSnapshot(doc: Y.Doc) {
  const board = getBoardMap(doc)
  const columns = getColumns(doc).toArray().map((column) => ({
    id: column.get('id'),
    title: column.get('title'),
    cardIds: (column.get('cardIds') as Y.Array<any>).toArray()
  }))

  const cards = Object.fromEntries(
    Array.from(getCards(doc).entries()).map(([id, card]) => [
      id,
      {
        id: card.get('id'),
        columnId: card.get('columnId'),
        title: card.get('title'),
        description: card.get('description'),
        assignee: card.get('assignee'),
        dueDate: card.get('dueDate'),
        sourceDocId: card.get('sourceDocId'),
        sourceTitle: card.get('sourceTitle'),
        importBatchId: card.get('importBatchId')
      }
    ])
  )

  return {
    meta: board.get(META_KEY)?.toJSON() ?? {},
    columns,
    cards
  }
}

export function observeBoard(doc: Y.Doc, listener: () => void): () => void {
  const board = getBoardMap(doc)
  board.observeDeep(listener)
  return () => board.unobserveDeep(listener)
}
