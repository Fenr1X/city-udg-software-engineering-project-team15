const Y = require('yjs')
const { HocuspocusProvider } = require('@hocuspocus/provider')

const DEFAULT_FIELD = 'default'

function toPlainText(value) {
  if (value instanceof Y.XmlText) return value.toString()
  if (value && typeof value.toArray === 'function') {
    return value.toArray().map(toPlainText).join('')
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

function waitForSynced(provider, timeoutMs) {
  return new Promise((resolve, reject) => {
    let settled = false
    const timer = setTimeout(() => {
      if (settled) return
      settled = true
      provider.destroy()
      reject(new Error('AI virtual peer timed out waiting for document sync'))
    }, timeoutMs)

    const finish = (value) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve(value)
    }

    provider.on('synced', ({ state }) => finish(state))
    provider.on('authenticationFailed', ({ reason }) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      provider.destroy()
      reject(new Error(reason || 'AI virtual peer authentication failed'))
    })
    provider.on('disconnect', () => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      provider.destroy()
      reject(new Error('AI virtual peer disconnected before sync'))
    })
  })
}

async function requestGeneratedText({ backendUrl, internalKey, token, docId, text, instruction }) {
  const response = await fetch(`${backendUrl}/api/collab/virtual-peer/generate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'X-Collab-Internal-Key': internalKey,
    },
    body: JSON.stringify({ docId, text, instruction }),
  })
  const body = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(body.message || `backend virtual peer failed: ${response.status}`)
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
}) {
  if (!token) throw new Error('missing token')
  if (!docId) throw new Error('missing docId')
  if (!instruction || !instruction.trim()) throw new Error('missing instruction')

  const document = new Y.Doc()
  const provider = new HocuspocusProvider({
    url: wsUrl,
    name: docId,
    document,
    token,
    broadcast: false,
  })

  try {
    await waitForSynced(provider, timeoutMs)
    const text = fragmentToText(document)
    const generated = await requestGeneratedText({
      backendUrl,
      internalKey,
      token,
      docId,
      text,
      instruction: instruction.trim(),
    })
    appendPlainText(document, generated)
    await new Promise((resolve) => setTimeout(resolve, 150))
    return { generated, length: generated.length }
  } finally {
    provider.destroy()
    document.destroy()
  }
}

module.exports = {
  appendPlainText,
  fragmentToText,
  runVirtualPeer,
}
