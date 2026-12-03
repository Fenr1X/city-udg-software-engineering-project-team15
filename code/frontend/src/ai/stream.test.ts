import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readAgentStream } from './stream'

function bytesStream(source: string, width = 1) {
  const bytes = new TextEncoder().encode(source)
  return new ReadableStream<Uint8Array>({ start(controller) {
    for (let i = 0; i < bytes.length; i += width) controller.enqueue(bytes.slice(i, i + width))
    controller.close()
  } })
}
test('SSE preserves Chinese UTF-8 and multiline text across every byte boundary', async () => {
  for (const eol of ['\n', '\r\n', '\r']) {
    let output = ''
    await readAgentStream(bytesStream(`:heartbeat${eol}event: delta${eol}data: 中文${eol}data: second${eol}${eol}event: done${eol}data: ${eol}${eol}`),
      text => { output += text }, new AbortController().signal)
    assert.equal(output, '中文\nsecond')
  }
})
test('SSE refuses partial output without terminal done', async () => {
  await assert.rejects(readAgentStream(bytesStream('event: delta\ndata: partial\n\n'), () => {}, new AbortController().signal), /中断/)
})
test('SSE surfaces explicit error and rejects overlong output', async () => {
  await assert.rejects(readAgentStream(bytesStream('event: error\ndata: quota exhausted\n\n'), () => {}, new AbortController().signal), /quota/)
  await assert.rejects(readAgentStream(bytesStream(`event: delta\ndata: ${'a'.repeat(100001)}\n\n`, 10000), () => {}, new AbortController().signal), /过长/)
})
test('cancel interrupts a stalled read and never completes a partial result', async () => {
  const controller = new AbortController()
  let cancelled = false
  const stream = new ReadableStream<Uint8Array>({ cancel() { cancelled = true } })
  const run = readAgentStream(stream, () => assert.fail('no text expected'), controller.signal)
  controller.abort()
  await assert.rejects(run, { name: 'AbortError' })
  assert.equal(cancelled, true)
})
