import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as Y from 'yjs'
import { addCard, createBoardDoc, deleteCard, deleteColumn, getBoardSnapshot, initBoard, moveCard, updateCard } from './boardYjs'
import { runBoardYjsTests } from './boardYjs.test'
import { ensureBoard, moveBefore, readColumns, saveCardDraft } from './boardView'

test('E data layer retains its existing behavior', () => {
  assert.equal(runBoardYjsTests().failed, 0)
})

test('drop positions support moving down, up, and into an empty column', () => {
  const doc = createBoardDoc()
  initBoard(doc)
  const [todo, progress] = getBoardSnapshot(doc).columns
  const a = addCard(doc, todo.id, 'A')
  const b = addCard(doc, todo.id, 'B')
  const c = addCard(doc, todo.id, 'C')
  moveBefore(doc, a, todo.id, null)
  assert.deepEqual(readColumns(doc)[0].cards.map(card => card.title), ['B', 'C', 'A'])
  moveBefore(doc, a, todo.id, b)
  assert.deepEqual(readColumns(doc)[0].cards.map(card => card.title), ['A', 'B', 'C'])
  moveBefore(doc, c, progress.id, null)
  assert.deepEqual(readColumns(doc).map(column => column.cards.map(card => card.title)), [['A', 'B'], ['C'], []])
  doc.destroy()
})

test('simultaneous first visits merge into one empty board and never reseed deleted cards', () => {
  const a = createBoardDoc()
  const b = createBoardDoc()
  ensureBoard(a)
  ensureBoard(b)
  Y.applyUpdate(a, Y.encodeStateAsUpdate(b))
  Y.applyUpdate(b, Y.encodeStateAsUpdate(a))
  assert.deepEqual(readColumns(a).map(column => column.cards.length), [0, 0, 0])
  assert.deepEqual(readColumns(a), readColumns(b))
  const id = addCard(a, readColumns(a)[0].id, 'Real task')
  moveBefore(a, id, readColumns(a)[2].id, null)
  ensureBoard(a)
  assert.deepEqual(readColumns(a).map(column => column.cards.length), [0, 0, 1])
  deleteCard(a, id)
  ensureBoard(a)
  Y.applyUpdate(b, Y.encodeStateAsUpdate(a))
  assert.deepEqual(readColumns(a).map(column => column.cards.length), [0, 0, 0])
  assert.deepEqual(readColumns(a), readColumns(b))
  a.destroy()
  b.destroy()
})

test('saving an open draft preserves remote changes to untouched fields and the column', () => {
  const a = createBoardDoc()
  ensureBoard(a)
  const draft = { title: 'Task', description: 'Original', assignee: 'Alice', dueDate: '2026-12-01', columnId: 'todo' }
  const id = saveCardDraft(a, draft)
  const original = readColumns(a)[0].cards[0]
  const b = createBoardDoc()
  Y.applyUpdate(b, Y.encodeStateAsUpdate(a))
  updateCard(b, id, { description: 'Remote description', assignee: 'Bob' })
  moveBefore(b, id, 'done', null)
  Y.applyUpdate(a, Y.encodeStateAsUpdate(b))
  saveCardDraft(a, { ...draft, title: 'Renamed' }, original)
  Y.applyUpdate(b, Y.encodeStateAsUpdate(a))
  assert.deepEqual(readColumns(a), readColumns(b))
  assert.deepEqual(readColumns(a)[2].cards[0], {
    ...original, title: 'Renamed', description: 'Remote description', assignee: 'Bob', columnId: 'done',
  })
  const latest = readColumns(a)[2].cards[0]
  saveCardDraft(a, { ...latest, assignee: null, dueDate: null, columnId: 'in-progress' }, latest)
  assert.equal(readColumns(a)[1].cards[0].assignee, null)
  assert.equal(readColumns(a)[1].cards[0].dueDate, null)
  deleteCard(a, id)
  assert.equal(saveCardDraft(a, { ...draft, title: 'Stale save' }, original), '')
  assert.deepEqual(readColumns(a).map(column => column.cards.length), [0, 0, 0])
  a.destroy()
  b.destroy()
})

test('deleting after concurrent moves removes stale references and converges without resurrection', () => {
  const a = createBoardDoc()
  ensureBoard(a)
  const id = addCard(a, 'todo', 'Shared task')
  const b = createBoardDoc()
  Y.applyUpdate(b, Y.encodeStateAsUpdate(a))
  moveCard(a, id, 'in-progress', 0)
  moveCard(b, id, 'done', 0)
  Y.applyUpdate(a, Y.encodeStateAsUpdate(b))
  Y.applyUpdate(b, Y.encodeStateAsUpdate(a))
  deleteCard(a, id)
  updateCard(b, id, { title: 'Concurrent stale edit' })
  Y.applyUpdate(a, Y.encodeStateAsUpdate(b))
  Y.applyUpdate(b, Y.encodeStateAsUpdate(a))
  for (const doc of [a, b]) {
    assert.deepEqual(getBoardSnapshot(doc).cards, {})
    assert.deepEqual(getBoardSnapshot(doc).columns.map(column => column.cardIds), [[], [], []])
    doc.destroy()
  }
})

test('concurrent moves of one card converge to one visible card', () => {
  const a = createBoardDoc()
  initBoard(a)
  const [todo, progress, done] = getBoardSnapshot(a).columns
  const cardId = addCard(a, todo.id, 'Shared task')
  const b = createBoardDoc()
  Y.applyUpdate(b, Y.encodeStateAsUpdate(a))
  moveCard(a, cardId, progress.id, 0)
  moveCard(b, cardId, done.id, 0)
  Y.applyUpdate(a, Y.encodeStateAsUpdate(b))
  Y.applyUpdate(b, Y.encodeStateAsUpdate(a))
  assert.deepEqual(readColumns(a), readColumns(b))
  assert.equal(readColumns(a).flatMap(column => column.cards).length, 1)
  const target = readColumns(a).find(column => column.cards.length)!
  assert.equal(target.id, getBoardSnapshot(a).cards[cardId].columnId)
  moveBefore(a, cardId, todo.id, null)
  Y.applyUpdate(b, Y.encodeStateAsUpdate(a))
  assert.deepEqual(readColumns(a).map(column => column.cards.length), [1, 0, 0])
  assert.deepEqual(readColumns(a), readColumns(b))
  a.destroy()
  b.destroy()
})

test('column deletion preserves cards whose concurrent move won elsewhere, and zero columns stay empty', () => {
  const a = createBoardDoc()
  ensureBoard(a)
  const id = addCard(a, 'todo', 'Shared task')
  const b = createBoardDoc()
  Y.applyUpdate(b, Y.encodeStateAsUpdate(a))
  moveCard(a, id, 'in-progress', 0)
  moveCard(b, id, 'done', 0)
  Y.applyUpdate(a, Y.encodeStateAsUpdate(b))
  Y.applyUpdate(b, Y.encodeStateAsUpdate(a))
  const winner = getBoardSnapshot(a).cards[id].columnId
  const loser = winner === 'done' ? 'in-progress' : 'done'
  assert.ok(getBoardSnapshot(a).columns.find(column => column.id === loser)!.cardIds.includes(id))
  assert.deepEqual(deleteColumn(a, loser), [])
  assert.equal(readColumns(a).flatMap(column => column.cards)[0].id, id)
  assert.deepEqual(deleteColumn(a, winner), [id])
  deleteColumn(a, 'todo')
  ensureBoard(a)
  Y.applyUpdate(b, Y.encodeStateAsUpdate(a))
  ensureBoard(b)
  assert.deepEqual(readColumns(a), [])
  assert.deepEqual(readColumns(b), [])
  assert.deepEqual(getBoardSnapshot(b).cards, {})
  a.destroy()
  b.destroy()
})

test('returning to a losing concurrent destination respects the new drop position', () => {
  const a = createBoardDoc()
  initBoard(a)
  const [todo, progress, done] = getBoardSnapshot(a).columns
  const cardId = addCard(a, todo.id, 'A')
  addCard(a, progress.id, 'P')
  addCard(a, done.id, 'D')
  const b = createBoardDoc()
  Y.applyUpdate(b, Y.encodeStateAsUpdate(a))
  moveCard(a, cardId, progress.id, 0)
  moveCard(b, cardId, done.id, 0)
  Y.applyUpdate(a, Y.encodeStateAsUpdate(b))
  Y.applyUpdate(b, Y.encodeStateAsUpdate(a))
  const winner = getBoardSnapshot(a).cards[cardId].columnId
  const loser = winner === progress.id ? done : progress
  const existingTitle = loser.id === progress.id ? 'P' : 'D'
  moveBefore(a, cardId, loser.id, null)
  assert.deepEqual(readColumns(a).find(column => column.id === loser.id)!.cards.map(card => card.title), [existingTitle, 'A'])
  const existingId = readColumns(a).find(column => column.id === loser.id)!.cards[0].id
  moveBefore(a, cardId, loser.id, existingId)
  assert.deepEqual(readColumns(a).find(column => column.id === loser.id)!.cards.map(card => card.title), ['A', existingTitle])
  Y.applyUpdate(b, Y.encodeStateAsUpdate(a))
  assert.deepEqual(readColumns(a), readColumns(b))
  a.destroy()
  b.destroy()
})
