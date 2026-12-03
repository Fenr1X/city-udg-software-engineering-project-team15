import { handleUnauthorized, readToken } from './client'
import { readAgentStream } from '../ai/stream'

export type AgentAction = 'polish' | 'translate' | 'summarize' | 'continue' | 'instruction' | 'tasks'
export interface AgentRequest { docId: string; action: AgentAction; text: string; targetLang?: string; instruction?: string }

export async function streamAgent(request: AgentRequest, onDelta: (text: string) => void, signal: AbortSignal) {
  const response = await fetch(`${(import.meta.env.VITE_API_BASE ?? '').replace(/\/$/, '')}/api/agent/stream`, {
    method: 'POST', signal,
    headers: { Authorization: `Bearer ${readToken()}`, 'Content-Type': 'application/json', Accept: 'text/event-stream, application/json' },
    body: JSON.stringify(request),
  })
  if (!response.ok || !response.headers.get('content-type')?.includes('text/event-stream')) {
    const body = await response.json().catch(() => null)
    if (response.status === 401 || body?.code === 401) handleUnauthorized()
    throw new Error(typeof body?.message === 'string' ? body.message : `AI 请求失败（${response.status}），请重试`)
  }
  if (!response.body) throw new Error('浏览器未提供流式响应，请重试')
  await readAgentStream(response.body, onDelta, signal)
}
