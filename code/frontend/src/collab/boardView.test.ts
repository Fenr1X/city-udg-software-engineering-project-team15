import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as Y from 'yjs'
import { addCard, createBoardDoc, getBoardSnapshot, initBoard, moveCard } from './boardYjs'
import { runBoardYjsTests } from './boardYjs.test'
import { ensureDemoBoard, moveBefore, readColumns } from './boardView'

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

test('simultaneous first visits merge into exactly one demo board', () => {
  const a = createBoardDoc()
  const b = createBoardDoc()
  ensureDemoBoard(a)
  ensureDemoBoard(b)
  Y.applyUpdate(a, Y.encodeStateAsUpdate(b))
  Y.applyUpdate(b, Y.encodeStateAsUpdate(a))
  assert.deepEqual(readColumns(a).map(column => column.cards.length), [2, 1, 0])
  assert.deepEqual(readColumns(a), readColumns(b))
  const first = readColumns(a)[0].cards[0]
  moveBefore(a, first.id, readColumns(a)[2].id, null)
  ensureDemoBoard(a)
  assert.deepEqual(readColumns(a).map(column => column.cards.length), [1, 1, 1])
  a.destroy()
  b.destroy()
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
