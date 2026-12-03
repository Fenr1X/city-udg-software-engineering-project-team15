import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as Y from 'yjs'
import { ensureBoard, readColumns } from './boardView'
import { addCard, deleteCard, updateCard } from './boardYjs'
import { importTasks } from './taskImport'
import type { TaskBatch } from '../ai/tasks'

const batch: TaskBatch = { id: 'batch-1', user: 'c', boardId: 'board', sourceDocId: 'source', sourceTitle: '需求', createdAt: 1,
  tasks: [{ id: '0', title: 'Task A', description: 'Source details', selected: true }, { id: '1', title: 'Skip', description: '', selected: false }] }
test('confirmed import preserves existing cards, source metadata and edited imported cards on retry', () => {
  const doc = new Y.Doc(); ensureBoard(doc)
  const old = addCard(doc, 'todo', 'Existing')
  assert.equal(importTasks(doc, 'todo', batch), 1)
  const task = readColumns(doc)[0].cards[1]
  assert.equal(task.sourceDocId, 'source')
  updateCard(doc, task.id, { title: 'Human edit' })
  assert.equal(importTasks(doc, 'todo', batch), 0)
  assert.deepEqual(readColumns(doc)[0].cards.map(card => card.title), ['Existing', 'Human edit'])
  assert.equal(readColumns(doc)[0].cards[0].id, old)
  deleteCard(doc, task.id)
  const reloaded = new Y.Doc(); Y.applyUpdate(reloaded, Y.encodeStateAsUpdate(doc))
  assert.equal(importTasks(reloaded, 'todo', batch), 0)
  doc.destroy(); reloaded.destroy()
})
test('concurrent repeated imports converge to one visible card with its source', () => {
  const a = new Y.Doc(), b = new Y.Doc(); ensureBoard(a); Y.applyUpdate(b, Y.encodeStateAsUpdate(a))
  importTasks(a, 'todo', batch); importTasks(b, 'todo', batch)
  Y.applyUpdate(a, Y.encodeStateAsUpdate(b)); Y.applyUpdate(b, Y.encodeStateAsUpdate(a))
  assert.deepEqual(readColumns(a), readColumns(b))
  assert.equal(readColumns(a)[0].cards.length, 1)
  assert.equal(importTasks(a, 'todo', batch), 0)
  a.destroy(); b.destroy()
})
test('invalid target or later invalid candidate causes no partial writes', () => {
  const doc = new Y.Doc(); ensureBoard(doc)
  assert.throws(() => importTasks(doc, 'missing', batch), /删除/)
  assert.throws(() => importTasks(doc, 'todo', { ...batch, tasks: [...batch.tasks, { id: '2', title: '', description: '', selected: true }] }), /标题/)
  assert.equal(readColumns(doc)[0].cards.length, 0)
  doc.destroy()
})
