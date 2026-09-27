import * as Y from 'yjs'
import { HocuspocusProvider } from '@hocuspocus/provider'
import {
  addCard,
  addColumn,
  createBoardDoc,
  getBoardSnapshot,
  initBoard,
  moveCard
} from './boardYjs'

export interface BoardSpikeOptions {
  url: string
  room: string
  token?: string
}

export function createBoardSpike(options: BoardSpikeOptions) {
  const doc: Y.Doc = createBoardDoc()
  initBoard(doc, 'Board Spike')

  const provider = new HocuspocusProvider({
    url: options.url,
    name: options.room,
    document: doc,
    token: options.token ?? ''
  })

  function runDemo() {
    const before = getBoardSnapshot(doc)
    const firstColumn = before.columns[0]
    const secondColumn = before.columns[1]

    const columnId = firstColumn ? firstColumn.id : addColumn(doc, 'New Column')
    const cardId = addCard(doc, columnId, 'Demo Card')

    if (secondColumn && cardId) {
      moveCard(doc, cardId, secondColumn.id, 0)
    }

    return {
      before,
      after: getBoardSnapshot(doc),
      cardId,
      columnId
    }
  }

  return {
    doc,
    provider,
    snapshot: () => getBoardSnapshot(doc),
    runDemo
  }
}
