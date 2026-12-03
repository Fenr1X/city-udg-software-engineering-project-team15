// Run inside the isolated editor harness: real API/database, local model stub.
import assert from 'node:assert/strict'

export async function checkTeamApis({ backend, api, ok, owner, editor, viewer, outsider, doc, board, setPlan, pass }) {
  const pages = await Promise.all([1, 2].map(page => ok(`/docs?page=${page}&size=1`, owner.token)))
  assert.equal(pages[0].records.length, 1)
  assert.equal(pages[0].total, 2)
  assert.notEqual(pages[0].records[0].docId, pages[1].records[0].docId)
  const filtered = await ok('/docs?type=board', owner.token)
  assert.deepEqual(filtered.records.map(item => item.docId), [board])
  const renamed = await ok(`/docs/${doc}`, editor.token, { title: '集成后的文档' }, 'PATCH')
  assert.equal(renamed.title, '集成后的文档')
  assert.equal(renamed.role, 'editor'); assert.equal(renamed.myRole, 'editor')
  pass('B/D paginated and filtered list plus legacy editor PATCH/role contract')

  const temp = (await ok('/docs', owner.token, { title: '临时待办集成文档', docType: 'doc' })).docId
  await ok(`/docs/${temp}/members`, owner.token, { username: editor.name, role: 'editor' })
  await ok(`/docs/${temp}/members`, owner.token, { userId: viewer.id, role: 'viewer' })
  assert.equal((await api(`/docs/${temp}/members`, owner.token, { userId: editor.id, username: editor.name, role: 'viewer' })).status, 400)
  assert.equal((await api(`/docs/${temp}/members`, owner.token, { userId: owner.id, role: 'viewer' })).status, 403)
  for (const transport of ['header', 'query']) {
    const controller = new AbortController()
    const response = await fetch(`${backend}/api/events/permissions${transport === 'query' ? `?token=${editor.token}` : ''}`, {
      headers: transport === 'header' ? { Authorization: `Bearer ${editor.token}` } : {},
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]),
    })
    assert.equal(response.status, 200)
    const reader = response.body.getReader(), decoder = new TextDecoder()
    let stream = ''
    try {
      while (!stream.includes('event:connected')) stream += decoder.decode((await reader.read()).value, { stream: true })
      const role = transport === 'header' ? 'viewer' : 'editor'
      await ok(`/docs/${temp}/members`, owner.token, { userId: editor.id, role })
      while (!stream.includes('event:permission-changed')) stream += decoder.decode((await reader.read()).value, { stream: true })
      const event = JSON.parse(stream.split('event:permission-changed')[1].split('data:')[1].split('\n')[0])
      assert.equal(event.docId, temp); assert.equal(event.userId, editor.id); assert.equal(event.role, role)
    } finally { controller.abort(); await reader.cancel().catch(() => {}) }
  }
  pass('member username add/userId update, owner self-protection and header/query SSE permission events')

  setPlan({ text: JSON.stringify([{ title: '模型候选任务', assignee: 'C', dueDate: '2026-11-28' }]) })
  const extracted = await ok(`/docs/${temp}/todos/extract`, editor.token, { content: '请提取集成任务' })
  assert.equal(extracted.mode, 'llm'); assert.equal(extracted.created.length, 1)
  const task = extracted.created[0]
  assert.equal(task.dueDate, '2026-11-28')
  const duplicate = await ok(`/docs/${temp}/todos/extract`, editor.token, { content: '请提取集成任务' })
  assert.equal(duplicate.created.length, 0); assert.equal(duplicate.skipped, 1)
  setPlan({ status: 503 })
  const fallback = await ok(`/docs/${temp}/todos/extract`, editor.token, { content: '- [ ] 规则任务 @C 2026-11-29\n- [x] 已完成任务' })
  assert.equal(fallback.mode, 'rule'); assert.equal(fallback.created.length, 1)
  assert.equal((await ok(`/docs/${temp}/todos`, viewer.token)).length, 2)
  assert.equal((await ok(`/docs/${temp}/todos/${task.id}`, editor.token, { status: 'doing' }, 'PUT')).status, 'doing')
  assert.equal((await api(`/docs/${doc}/todos/${task.id}`, owner.token, { status: 'done' }, 'PUT')).status, 404)
  for (const user of [viewer, outsider]) {
    assert.equal((await api(`/docs/${temp}/todos/extract`, user.token, { content: 'TODO: 拒绝' })).status, 403)
    assert.equal((await api(`/docs/${temp}/todos/${task.id}`, user.token, { status: 'done' }, 'PUT')).status, 403)
    assert.equal((await api(`/docs/${temp}/todos/${task.id}`, user.token, null, 'DELETE')).status, 403)
  }
  await ok(`/docs/${temp}/todos/${task.id}`, editor.token, null, 'DELETE')
  assert.equal((await ok(`/docs/${temp}/todos`, owner.token)).length, 1)
  await ok(`/docs/${temp}`, owner.token, null, 'DELETE')
  pass('D H2 migration, model/rule extraction, duplicate skip, status/delete and cross-document/role enforcement')

  const payload = { docId: doc, text: '非空正文', instruction: '继续写' }
  const generate = (token, key, body = payload) => fetch(`${backend}/api/collab/virtual-peer/generate`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(key ? { 'X-Collab-Internal-Key': key } : {}) }, body: JSON.stringify(body),
  })
  assert.equal((await generate(owner.token, null)).status, 403)
  for (const user of [editor, viewer, outsider]) assert.equal((await generate(user.token, 'dev-internal-key-change-me')).status, 403)
  assert.equal((await generate(owner.token, 'dev-internal-key-change-me', { ...payload, docId: board })).status, 400)
  setPlan({ text: '普通模拟结果' })
  pass('E internal AI endpoint rejects missing key, non-owner roles and board source')
}

export async function checkPeerHttp({ pass }) {
  const request = (body, token = 'validation-only') => fetch('http://127.0.0.1:11237/virtual-peer', {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body,
  })
  assert.equal((await request('{}', null)).status, 401)
  assert.equal((await request('{broken')).status, 400)
  assert.equal((await request('{}')).status, 400)
  assert.equal((await request(JSON.stringify({ instruction: 'x'.repeat(70000) }))).status, 413)
  pass('virtual peer HTTP rejects missing token, invalid JSON, missing fields and oversized body')
}
