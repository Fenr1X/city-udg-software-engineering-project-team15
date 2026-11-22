import assert from 'node:assert/strict'
import { test } from 'node:test'
import { loadTaskBatch, parseTaskCandidates, saveTaskBatch, type TaskBatch } from './tasks'

test('task parser accepts JSON and fenced JSON, assigns stable candidate ids', () => {
  const source = '[{"title":"  实现登录  ","description":"检查错误反馈"}]'
  assert.deepEqual(parseTaskCandidates(source), parseTaskCandidates('```json\n' + source + '\n```'))
  assert.equal(parseTaskCandidates(source)[0].title, '实现登录')
})

test('task drafts reject another account/board, stale or corrupt metadata and duplicate candidate IDs', () => {
  const storage = new Map<string, string>()
  const original = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage')
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  } })
  try {
    const batch: TaskBatch = { id: 'draft', user: 'c', boardId: 'board', sourceDocId: 'source', sourceTitle: '需求',
      createdAt: Date.now(), tasks: [{ id: '0', title: '任务', description: '', selected: true }] }
    saveTaskBatch(batch)
    assert.deepEqual(loadTaskBatch('draft', 'board', 'c'), batch)
    assert.equal(loadTaskBatch('draft', 'other', 'c'), null)
    assert.equal(loadTaskBatch('draft', 'board', 'other'), null)
    for (const patch of [ { createdAt: Date.now() - 86400001 }, { createdAt: Date.now() + 60000 },
      { sourceTitle: null }, { tasks: [batch.tasks[0], batch.tasks[0]] },
      { tasks: [{ ...batch.tasks[0], selected: 'true' }] } ]) {
      storage.set('AI_TASK_BATCH:draft', JSON.stringify({ ...batch, ...patch }))
      assert.equal(loadTaskBatch('draft', 'board', 'c'), null)
    }
  } finally {
    if (original) Object.defineProperty(globalThis, 'sessionStorage', original)
    else Reflect.deleteProperty(globalThis, 'sessionStorage')
  }
})
test('task parser rejects malformed, empty, oversized and incomplete candidates', () => {
  for (const source of ['oops', '[]', '{}', '[null]', '[{"title":""}]', '[{"title":"a","description":3}]',
    JSON.stringify([{ title: 'a'.repeat(121), description: '' }]),
    JSON.stringify(Array.from({ length: 21 }, () => ({ title: 'a', description: '' })))]) {
    assert.throws(() => parseTaskCandidates(source))
  }
})
