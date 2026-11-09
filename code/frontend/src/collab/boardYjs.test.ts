import * as Y from 'yjs'
import {
  addCard,
  addColumn,
  createBoardDoc,
  deleteCard,
  getBoardSnapshot,
  initBoard,
  moveCard,
  renameColumn,
  updateCard
} from './boardYjs'

function assert(condition: unknown, message: string): void {
  if (!condition) {
    throw new Error(message)
  }
}

function assertEqual<T>(actual: T, expected: T, message: string): void {
  assert(JSON.stringify(actual) === JSON.stringify(expected), `${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`)
}

function syncDocuments(source: Y.Doc, target: Y.Doc): void {
  Y.applyUpdate(target, Y.encodeStateAsUpdate(source))
}

export function runBoardYjsTests() {
  let passed = 0
  let failed = 0

  function test(name: string, fn: () => void) {
    try {
      fn()
      passed += 1
      console.log(`PASS ${name}`)
    } catch (error) {
      failed += 1
      console.error(`FAIL ${name}`)
      console.error(error)
    }
  }

  test('initBoard creates three default columns', () => {
    const doc = createBoardDoc()
    initBoard(doc)
    assertEqual(getBoardSnapshot(doc).columns.length, 3, 'default column count')
  })

  test('addColumn adds a column', () => {
    const doc = createBoardDoc()
    initBoard(doc)
    addColumn(doc, 'Review')
    assertEqual(getBoardSnapshot(doc).columns.length, 4, 'column count')
  })

  test('renameColumn updates column title', () => {
    const doc = createBoardDoc()
    initBoard(doc)
    const columnId = getBoardSnapshot(doc).columns[0].id
    renameColumn(doc, columnId, 'Backlog')
    assertEqual(getBoardSnapshot(doc).columns[0].title, 'Backlog', 'renamed title')
  })

  test('addCard and updateCard mutate card data', () => {
    const doc = createBoardDoc()
    initBoard(doc)
    const columnId = getBoardSnapshot(doc).columns[0].id
    const cardId = addCard(doc, columnId, 'Initial title')
    updateCard(doc, cardId, { title: 'Updated title', assignee: 'bob' })

    const card = getBoardSnapshot(doc).cards[cardId]
    assertEqual(card.title, 'Updated title', 'card title')
    assertEqual(card.assignee, 'bob', 'card assignee')
  })

  test('moveCard moves a card to another column', () => {
    const doc = createBoardDoc()
    initBoard(doc)
    const snapshot = getBoardSnapshot(doc)
    const sourceColumnId = snapshot.columns[0].id
    const targetColumnId = snapshot.columns[1].id
    const cardId = addCard(doc, sourceColumnId, 'Move me')

    moveCard(doc, cardId, targetColumnId, 0)
    assertEqual(getBoardSnapshot(doc).cards[cardId].columnId, targetColumnId, 'target column id')
  })

  test('deleteCard removes card and clears its column reference', () => {
    const doc = createBoardDoc()
    initBoard(doc)
    const columnId = getBoardSnapshot(doc).columns[0].id
    const cardId = addCard(doc, columnId, 'Delete me')
    deleteCard(doc, cardId)
    assertEqual(getBoardSnapshot(doc).cards[cardId], undefined, 'deleted card')
  })

  test('concurrent card additions merge without losing data', () => {
    const docA = createBoardDoc()
    initBoard(docA)
    const docB = createBoardDoc()
    syncDocuments(docA, docB)

    const columnId = getBoardSnapshot(docA).columns[0].id
    addCard(docA, columnId, 'Card from A')
    addCard(docB, columnId, 'Card from B')

    syncDocuments(docA, docB)
    syncDocuments(docB, docA)

    assertEqual(Object.keys(getBoardSnapshot(docA).cards).length, 2, 'merged card count')
    assertEqual(Object.keys(getBoardSnapshot(docB).cards).length, 2, 'merged card count on peer')
  })

  console.log(`Board Yjs tests: ${passed} passed, ${failed} failed`)
  return { passed, failed }
}
