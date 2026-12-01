const Y = require('yjs')
const { HocuspocusProvider } = require('@hocuspocus/provider')
const WebSocket = require('ws')
const { appendMarkdown } = require('./ai-markdown.cjs')

const DEFAULT_FIELD = 'default'

function toPlainText(value) {
  if (value instanceof Y.XmlText) return value.toDelta().map(part => typeof part.insert === 'string' ? part.insert : '').join('')
  if (value?.nodeName === 'hardBreak') return '\n'
  if (value && typeof value.toArray === 'function') {
    const separator = value.nodeName === 'tableRow' ? '\t' :
      ['bulletList', 'orderedList', 'listItem', 'blockquote', 'table', 'tableCell', 'tableHeader'].includes(value.nodeName) ? '\n' : ''
    return value.toArray().map(toPlainText).join(separator)
  }
  return ''
}

/**
 * Read the ProseMirror Y.XmlFragment produced by Tiptap Collaboration.
 */
function fragmentToText(doc, field = DEFAULT_FIELD) {
  const fragment = doc.getXmlFragment(field)
  return fragment.toArray()
    .map((node) => {
      const inner = toPlainText(node)
      return inner.trim() ? inner : ''
    })
    .filter(Boolean)
    .join('\n')
}

/**
 * Append generated plain text as paragraph nodes. Plain text nodes prevent the
 * model output from being interpreted as HTML or executable markup.
 */
function appendPlainText(doc, text, field = DEFAULT_FIELD) {
  const fragment = doc.getXmlFragment(field)
  const lines = String(text || '').replace(/\r\n?/g, '\n').split('\n')
  doc.transact(() => {
    for (const line of lines) {
      if (!line.trim()) continue
      const paragraph = new Y.XmlElement('paragraph')
      const textNode = new Y.XmlText()
      textNode.insert(0, line)
      paragraph.insert(0, [textNode])
      fragment.push([paragraph])
    }
  }, 'ai-virtual-peer-append')
}

function waitForState(provider, check, event, timeoutMs, signal) {
  return new Promise((resolve, reject) => {
    const events = Array.isArray(event) ? event : [event]
    let finished = false
    const finish = (error) => {
      if (finished) return
      finished = true
      clearTimeout(timer)
      for (const name of events) provider.off(name, onState)
      provider.off('authenticationFailed', onAuth)
      provider.off('disconnect', onDisconnect)
      signal?.removeEventListener('abort', onAbort)
      if (error) reject(error)
      else resolve()
    }
    const onState = () => { if (check()) finish() }
    const onAuth = ({ reason }) => finish(new Error(reason || 'AI virtual peer authentication failed'))
    const onDisconnect = () => finish(new Error('AI virtual peer disconnected before acknowledgement'))
    const onAbort = () => finish(signal.reason || new Error('AI request cancelled'))
    const timer = setTimeout(() => finish(new Error('AI virtual peer sync acknowledgement timed out')), timeoutMs)
    for (const name of events) provider.on(name, onState)
    provider.on('authenticationFailed', onAuth)
    provider.on('disconnect', onDisconnect)
    signal?.addEventListener('abort', onAbort, { once: true })
    if (signal?.aborted) onAbort()
    else onState()
  })
}

async function requestGeneratedText({ backendUrl, internalKey, token, docId, text, instruction, signal }) {
  const response = await fetch(`${backendUrl}/api/collab/virtual-peer/generate`, {
    method: 'POST',
    signal,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'X-Collab-Internal-Key': internalKey,
    },
    body: JSON.stringify({ docId, text, instruction }),
  })
  const body = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw Object.assign(new Error(body.message || `backend virtual peer failed: ${response.status}`), { status: response.status })
  }
  if (body && typeof body === 'object' && typeof body.data === 'string') return body.data
  if (typeof body === 'string') return body
  throw new Error('backend returned an invalid AI result')
}

/**
 * Connect to Hocuspocus as an independent client, read the current document,
 * ask the backend to generate a continuation, then append it to the shared Y.Doc.
 */
async function runVirtualPeer({
  wsUrl = 'ws://127.0.0.1:1234',
  backendUrl = 'http://127.0.0.1:8080',
  internalKey = 'dev-internal-key-change-me',
  token,
  docId,
  instruction,
  timeoutMs = 30000,
  signal: callerSignal,
}) {
  if (!token) throw new Error('missing token')
  if (!docId) throw new Error('missing docId')
  if (!instruction || !instruction.trim()) throw new Error('missing instruction')
  const signal = callerSignal ? AbortSignal.any([callerSignal, AbortSignal.timeout(timeoutMs)]) : AbortSignal.timeout(timeoutMs)

  const document = new Y.Doc()
  const provider = new HocuspocusProvider({
    url: wsUrl,
    name: docId,
    document,
    token,
    broadcast: false,
    WebSocketPolyfill: WebSocket,
  })

  try {
    await waitForState(provider, () => provider.synced && !provider.hasUnsyncedChanges, ['synced', 'unsyncedChanges'], timeoutMs, signal)
    const text = fragmentToText(document)
    if (text.length > 20000) throw Object.assign(new Error('文档正文最多 20000 字符'), { status: 400 })
    const generated = await requestGeneratedText({
      backendUrl,
      internalKey,
      token,
      docId,
      text,
      instruction: instruction.trim(),
      signal,
    })
    signal.throwIfAborted()
    if (!generated.trim()) throw new Error('AI 返回了空结果')
    appendMarkdown(document, generated)
    // SyncStatus acknowledges application by Hocuspocus, not a durable SQLite flush.
    await waitForState(provider, () => !provider.hasUnsyncedChanges, 'unsyncedChanges', timeoutMs, signal)
    return { generated, length: generated.length }
  } finally {
    provider.destroy()
    provider.configuration.websocketProvider.destroy()
    document.destroy()
  }
}

module.exports = {
  appendPlainText,
  fragmentToText,
  runVirtualPeer,
  waitForState,
}
