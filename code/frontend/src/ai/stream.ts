/** POST SSE reader: handles UTF-8 / CRLF boundaries and rejects incomplete output. */
export async function readAgentStream(
  stream: ReadableStream<Uint8Array>, onDelta: (text: string) => void, signal: AbortSignal,
): Promise<void> {
  const reader = stream.getReader()
  const decoder = new TextDecoder()
  let buffer = '', event = '', data: string[] = [], size = 0, done = false
  const abort = () => { void reader.cancel().catch(() => {}) }
  signal.addEventListener('abort', abort, { once: true })
  function line(value: string) {
    if (value === '') {
      const payload = data.join('\n')
      if (event === 'error') throw new Error(payload || 'AI 处理失败，请重试')
      if (event === 'delta') {
        size += payload.length
        if (size > 100000) throw new Error('AI 输出过长，请缩小范围后重试')
        onDelta(payload)
      }
      if (event === 'done') done = true
      event = ''; data = []
    } else if (value.startsWith('event:')) event = value.slice(6).trim()
    else if (value.startsWith('data:')) data.push(value.slice(5).replace(/^ /, ''))
  }
  try {
    while (!done) {
      signal.throwIfAborted()
      const chunk = await reader.read()
      signal.throwIfAborted()
      buffer += decoder.decode(chunk.value, { stream: !chunk.done })
      if (buffer.length > 200000) throw new Error('AI 响应格式异常')
      let match: RegExpExecArray | null
      while (!done && (match = /\r\n|\n|\r/.exec(buffer))) {
        if (!chunk.done && match[0] === '\r' && match.index === buffer.length - 1) break
        const value = buffer.slice(0, match.index)
        buffer = buffer.slice(match.index + match[0].length)
        line(value)
      }
      if (chunk.done) {
        if (!done) throw new Error('AI 响应中断，结果未完成，请重试')
        break
      }
    }
  } finally {
    signal.removeEventListener('abort', abort)
    await reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}
