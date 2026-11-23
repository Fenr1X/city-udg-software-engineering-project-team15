import { readToken } from './client'

function virtualPeerBase(): string {
  const configured = import.meta.env.VITE_VIRTUAL_PEER_URL as string | undefined
  if (configured) return configured.replace(/\/$/, '')
  const protocol = location.protocol === 'https:' ? 'https' : 'http'
  return `${protocol}://${location.hostname}:1235`
}

export async function invokeVirtualPeer(docId: string, instruction: string, signal?: AbortSignal) {
  const response = await fetch(`${virtualPeerBase()}/virtual-peer`, {
    method: 'POST',
    signal,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${readToken()}`,
    },
    body: JSON.stringify({ docId, instruction }),
  })
  const body = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(typeof body?.message === 'string' ? body.message : `AI 虚拟协作者请求失败（${response.status}）`)
  }
  return body as { generated?: string; length?: number }
}
