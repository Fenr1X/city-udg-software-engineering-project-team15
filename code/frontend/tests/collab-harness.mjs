import { spawn, execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { HocuspocusProvider } from '@hocuspocus/provider'
import * as Y from 'yjs'

export const backend = process.env.BACKEND_URL || 'http://127.0.0.1:18080'
export const output = new URL('../test-results/', import.meta.url)
export const delay = ms => new Promise(resolve => setTimeout(resolve, ms))
export async function until(check, label, timeout = 8000) {
  const deadline = performance.now() + timeout
  while (performance.now() < deadline) {
    if (await check()) return
    await delay(20)
  }
  throw new Error(`Timed out: ${label}`)
}
export async function api(route, token, body, method = body ? 'POST' : 'GET') {
  const response = await fetch(`${backend}/api${route}`, {
    method, signal: AbortSignal.timeout(8000),
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  })
  return { status: response.status, ...await response.json() }
}
export async function ok(...args) {
  const result = await api(...args)
  if (result.code !== 0) throw new Error(`API ${args[0]}: HTTP ${result.status}, code ${result.code}`)
  return result.data
}
export async function account(label) {
  const response = await ok('/auth/register', null, { username: `test_${Date.now()}_${label}`, password: 'TestLocal123!' })
  return { token: response.token, ...await ok('/users/me', response.token) }
}
export function version() {
  return execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8', windowsHide: true }).trim()
}
export async function report(name, data) {
  await mkdir(output, { recursive: true })
  await writeFile(new URL(name, output), JSON.stringify(data, null, 2))
}
export async function harness(port, authorizeBackend = backend) {
  await mkdir(output, { recursive: true })
  const serverRoot = fileURLToPath(new URL('../../collab-server/', import.meta.url))
  const server = spawn(process.execPath, ['index.cjs'], {
    cwd: serverRoot, windowsHide: true, stdio: 'ignore',
    env: { ...process.env, PORT: String(port), VIRTUAL_PEER_PORT: String(port + 10000), BACKEND_URL: authorizeBackend,
      SQLITE_DB: fileURLToPath(new URL(`collab-${port}-${Date.now()}.sqlite`, output)) },
  })
  const clients = []
  async function close() {
    for (const { provider, doc } of clients) {
      provider.destroy(); provider.configuration.websocketProvider.destroy(); doc.destroy()
    }
    if (server.exitCode === null) { const exited = once(server, 'exit'); server.kill(); await exited }
  }
  try {
    await until(async () => {
      if (server.exitCode !== null) throw new Error('Collab server exited')
      try { return (await fetch(`http://127.0.0.1:${port}`)).ok } catch { return false }
    }, 'collab start')
  } catch (error) { await close(); throw error }
  return {
    close,
    async connect(token, room, expectDenied = false) {
      const doc = new Y.Doc()
      const client = { doc, denied: false, revoked: false, provider: undefined }
      const provider = new HocuspocusProvider({
        url: `ws://127.0.0.1:${port}`, name: room, document: doc, token: () => token, broadcast: false,
        onAuthenticationFailed() { client.denied = true },
        onStateless({ payload }) {
          if (JSON.parse(payload).type === 'access-changed') {
            client.revoked = true
            provider.disconnect()
          }
        },
      })
      client.provider = provider
      clients.push(client)
      await until(() => expectDenied ? client.denied : provider.synced, 'client auth/sync')
      return client
    },
  }
}
