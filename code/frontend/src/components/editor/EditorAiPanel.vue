<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import type { Editor } from '@tiptap/vue-3'
import { BubbleMenu } from '@tiptap/vue-3/menus'
import { useRouter } from 'vue-router'
import { streamAgent, type AgentAction } from '../../api/agent'
import { invokeVirtualPeer } from '../../api/collab'
import { readUserId, getApiErrorMessage } from '../../api/client'
import { createDoc, listDocs, type DocInfo } from '../../api/docs'
import { parseTaskCandidates, saveTaskBatch, type TaskCandidate } from '../../ai/tasks'
import { renderAiMarkdown } from '../../ai/markdown'

const props = defineProps<{ editor: Editor; revision: number; canEdit: boolean; owner: boolean; docId: string; title: string }>()
const router = useRouter()
const labels: Record<AgentAction, string> = { polish: '润色', translate: '翻译', summarize: '总结', continue: '续写', instruction: 'AI 指令', tasks: '生成任务' }
const actions = ['polish', 'translate', 'summarize', 'continue'] as const
const action = ref<AgentAction>('polish')
const open = ref(false), busy = ref(false), complete = ref(false), transferring = ref(false), virtualPeerBusy = ref(false)
const preview = ref(''), error = ref(''), message = ref(''), targetLang = ref('英文'), instruction = ref('')
const formattedPreview = computed(() => renderAiMarkdown(preview.value))
const candidates = ref<TaskCandidate[]>([]), boards = ref<DocInfo[]>([]), boardId = ref(''), boardTitle = ref('')
const source = ref({ text: '', json: '', from: 0, to: 0 })
let controller: AbortController | undefined
let virtualController: AbortController | undefined
const hasSelection = computed(() => { props.revision; return !props.editor.state.selection.empty })
const stale = computed(() => { props.revision; return open.value && source.value.json !== JSON.stringify(props.editor.getJSON()) })
const allowed = computed(() => props.canEdit && (!['instruction', 'tasks'].includes(action.value) || props.owner))
const insertable = computed(() => allowed.value && complete.value && !!preview.value.trim() && action.value !== 'tasks')
const validCandidates = computed(() => candidates.value.some(row => row.selected) && candidates.value.every(row =>
  !row.selected || (row.title.trim().length > 0 && row.title.trim().length <= 120 && row.description.length <= 2000)))

function showSelectionMenu() {
  const { from, to, empty } = props.editor.state.selection
  return props.canEdit && !open.value && props.editor.isFocused && !empty &&
    !!props.editor.state.doc.textBetween(from, to, '\n').trim()
}

function stop() {
  virtualController?.abort(); virtualController = undefined
  virtualPeerBusy.value = false
  controller?.abort(); controller = undefined
  busy.value = false; complete.value = false
}
function close() { stop(); open.value = false; preview.value = ''; candidates.value = []; error.value = '' }
function launch(next: AgentAction) {
  if (!props.canEdit || (['instruction', 'tasks'].includes(next) && !props.owner)) return
  const { from, to, empty } = props.editor.state.selection
  if (actions.includes(next as typeof actions[number]) && empty) return
  close(); action.value = next; message.value = ''
  const fullDocument = next === 'tasks' || (next === 'instruction' && empty)
  source.value = {
    text: fullDocument ? props.editor.getText({ blockSeparator: '\n' }) : props.editor.state.doc.textBetween(from, to, '\n'),
    json: JSON.stringify(props.editor.getJSON()),
    from: fullDocument ? 0 : from, to: fullDocument ? props.editor.state.doc.content.size : to,
  }
  open.value = true
  if (next !== 'instruction' && !source.value.text.trim()) { error.value = '请先输入正文，再使用 AI'; return }
  if (source.value.text.length > 20000) { error.value = '处理范围最多 20000 字符，请选择更短的文本'; return }
  if (next !== 'instruction' && next !== 'translate') void generate()
}
async function generate() {
  if (!allowed.value || busy.value || virtualPeerBusy.value) return
  if (source.value.text.length > 20000) { error.value = '处理范围最多 20000 字符'; return }
  if (action.value !== 'instruction' && !source.value.text.trim()) { error.value = '请先输入正文，再使用 AI'; return }
  if (action.value === 'instruction' && !instruction.value.trim()) { error.value = '请输入 AI 指令'; return }
  stop()
  const request = new AbortController(); controller = request
  busy.value = true; error.value = ''; preview.value = ''; candidates.value = []
  const timeout = window.setTimeout(() => request.abort(new Error('AI 请求超时，请重试')), 125000)
  try {
    await streamAgent({ docId: props.docId, action: action.value, text: source.value.text,
      targetLang: targetLang.value, instruction: instruction.value }, delta => {
      if (controller === request && !request.signal.aborted) preview.value += delta
    }, request.signal)
    if (controller !== request || request.signal.aborted) return
    if (!preview.value.trim()) throw new Error('AI 返回了空结果，请重试')
    if (action.value === 'tasks') {
      candidates.value = parseTaskCandidates(preview.value)
      await loadBoards()
    }
    if (controller === request) complete.value = true
  } catch (e) {
    if (controller !== request) return
    error.value = request.signal.aborted ? (request.signal.reason?.message || '已停止生成') : e instanceof Error ? e.message : 'AI 请求失败，请重试'
  } finally {
    clearTimeout(timeout)
    if (controller === request) { busy.value = false; controller = undefined }
  }
}
async function loadBoards() {
  try {
    boards.value = (await listDocs()).filter(doc => doc.docType === 'board' && ['owner', 'editor'].includes(doc.role || ''))
    if (!boards.value.some(doc => doc.docId === boardId.value)) boardId.value = boards.value[0]?.docId || ''
  } catch (e) { error.value = getApiErrorMessage(e, '加载看板失败，可重试或新建看板') }
}
function insert(mode: 'replace' | 'append') {
  if (!insertable.value) return
  if (mode === 'replace' && stale.value) { error.value = '文档已变化，请重新生成或追加到文末'; return }
  const content = formattedPreview.value
  const range = mode === 'replace' ? { from: source.value.from, to: source.value.to } : props.editor.state.doc.content.size
  if (props.editor.chain().focus().insertContentAt(range, content).run()) { close(); message.value = 'AI 结果已写入，可以撤销' }
  else error.value = '当前内容不支持插入，请选择追加到文末'
}
async function prepareImport() {
  if (!allowed.value || !complete.value || !validCandidates.value || transferring.value) return
  transferring.value = true; error.value = ''
  try {
    let target = boardId.value
    if (!target) {
      if (!boardTitle.value.trim()) throw new Error('请选择看板或填写新看板名称')
      const created = await createDoc({ title: boardTitle.value.trim(), docType: 'board' })
      target = created.docId; boardId.value = target
      boards.value.push({ ...created, role: 'owner' })
    }
    if (!allowed.value) throw new Error('权限已变化，请刷新后重试')
    const id = crypto.randomUUID()
    saveTaskBatch({ id, user: readUserId(), boardId: target,
      sourceDocId: props.docId, sourceTitle: props.title, createdAt: Date.now(), tasks: candidates.value.filter(task => task.selected) })
    await router.push({ path: `/workspace/${encodeURIComponent(target)}`, query: { aiImport: id } })
  } catch (e) { error.value = e instanceof Error ? e.message : '准备导入失败，请重试' }
  finally { transferring.value = false }
}

async function runVirtualPeerDirect() {
  if (!allowed.value || !props.owner || !instruction.value.trim() || virtualPeerBusy.value || busy.value) return
  const request = new AbortController(); virtualController = request
  virtualPeerBusy.value = true
  error.value = ''
  try {
    await invokeVirtualPeer(props.docId, instruction.value.trim(), request.signal)
    if (virtualController !== request) return
    message.value = 'AI 虚拟协作者已直接写入文档'
    close()
  } catch (e) {
    if (virtualController !== request) return
    error.value = e instanceof Error ? e.message : 'AI 虚拟协作者写入失败，请重试'
  } finally {
    if (virtualController === request) { virtualPeerBusy.value = false; virtualController = undefined }
  }
}
watch(allowed, value => { if (!value && open.value) { stop(); error.value = '当前连接或权限不允许执行 AI，请刷新后重试' } })
watch([open, () => props.canEdit], () => {
  if (open.value || !props.canEdit) props.editor.commands.setMeta('ai-selection-menu', 'hide')
})
onBeforeUnmount(stop)
</script>

<template>
  <BubbleMenu :editor="editor" plugin-key="ai-selection-menu" :update-delay="0"
    :should-show="showSelectionMenu" :options="{ placement: 'top', offset: 8 }"
    class="ai-selection-menu" role="toolbar" aria-label="选中文本 AI 操作">
    <button v-for="item in actions" :key="item" type="button" :disabled="!canEdit" :aria-label="`${labels[item]}选中文本`"
      @mousedown.prevent @click="launch(item)">{{ labels[item] }}</button>
  </BubbleMenu>
  <div class="ai-toolbar" aria-label="AI 工具">
    <span>选中文本：</span>
    <button v-for="item in actions" :key="item" type="button" :disabled="!canEdit || !hasSelection" @mousedown.prevent @click="launch(item)">{{ labels[item] }}</button>
    <button type="button" :disabled="!canEdit || !owner" title="仅所有者可用" @mousedown.prevent @click="launch('instruction')">AI 指令</button>
    <button type="button" :disabled="!canEdit || !owner" title="从全文提取任务，仅所有者可用" @mousedown.prevent @click="launch('tasks')">生成任务</button>
    <span v-if="message" aria-live="polite">{{ message }}</span>
  </div>
  <section v-if="open" class="ai-panel" aria-label="AI 预览">
    <header><h3>{{ labels[action] }} · 确认后写入</h3><button type="button" @click="close">关闭</button></header>
    <p class="hint">处理 {{ source.text.length }} 字。生成结果需要人工检查。</p>
    <label v-if="action === 'translate'">目标语言 <input v-model="targetLang" maxlength="40" :disabled="busy" /></label>
    <label v-if="action === 'instruction'">指令 <textarea v-model="instruction" maxlength="2000" rows="3" placeholder="例如：把这段需求整理成验收标准" :disabled="busy" /></label>
    <p v-if="error" role="alert" class="error-box">{{ error }}</p>
    <p v-if="stale" class="hint">文档在预览期间已变化。为保护其他修改，已禁用替换；可以重新打开 AI，或追加到文末。</p>
    <p v-if="busy" aria-live="polite">正在生成…</p>
    <div v-if="preview && !candidates.length" class="preview" aria-label="生成结果" v-html="formattedPreview" />
    <div v-if="candidates.length" class="candidates">
      <div v-for="(item, index) in candidates" :key="item.id" class="candidate">
        <label><input v-model="item.selected" type="checkbox" />任务 {{ index + 1 }}</label>
        <label>任务标题<input v-model="item.title" maxlength="120" /></label>
        <label>任务描述<textarea v-model="item.description" maxlength="2000" rows="2" /></label>
      </div>
      <label>目标看板<select v-model="boardId"><option value="">新建看板…</option><option v-for="board in boards" :key="board.docId" :value="board.docId">{{ board.title }}</option></select></label>
      <label v-if="!boardId">新看板名称<input v-model="boardTitle" maxlength="100" placeholder="例如：文档实施计划" /></label>
      <button type="button" :disabled="busy || transferring" @click="loadBoards">刷新看板列表</button>
      <button type="button" :disabled="!allowed || !complete || !validCandidates || transferring" @click="prepareImport">{{ transferring ? '准备中…' : '前往看板确认导入' }}</button>
    </div>
    <footer>
      <button v-if="busy" type="button" @click="stop(); error = '已停止生成，未写入文档'">停止生成</button>
      <button v-else type="button" :disabled="!allowed || virtualPeerBusy" @click="generate">{{ preview || error ? '重新生成' : '开始生成' }}</button>
      <button v-if="action === 'instruction'" type="button" :disabled="!allowed || !instruction.trim() || virtualPeerBusy || busy" @click="runVirtualPeerDirect">
        {{ virtualPeerBusy ? 'AI 正在写入…' : 'AI 直接写入' }}
      </button>
      <template v-if="action !== 'tasks'">
        <button type="button" :disabled="!insertable || stale" @click="insert('replace')">替换原文</button>
        <button type="button" :disabled="!insertable" @click="insert('append')">追加到文末</button>
      </template>
      <button type="button" @click="close">取消</button>
    </footer>
  </section>
</template>

<style scoped>
.ai-toolbar, header, footer { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.ai-toolbar { padding: 10px 18px; background: #f8fafc; border-bottom: 1px solid #e2e8f0; font-size: 13px; }
.ai-selection-menu { display: flex; gap: 4px; padding: 5px; max-width: calc(100vw - 24px); flex-wrap: wrap; background: white; border: 1px solid #cbd5e1; border-radius: 8px; box-shadow: 0 4px 16px #0f172a26; z-index: 20; }
button { padding: 7px 10px; border: 1px solid #cbd5e1; border-radius: 6px; background: white; color: #334155; cursor: pointer; }
button:disabled { opacity: .5; cursor: not-allowed; }
.ai-panel { padding: 16px 18px; border-bottom: 1px solid #cbd5e1; background: #f0f6ff; }
header { justify-content: space-between; } h3 { margin: 0; font-size: 15px; }
.hint { font-size: 13px; color: #475569; }
label { display: block; margin: 10px 0; font-size: 13px; }
input:not([type=checkbox]), textarea, select { display: block; width: 100%; max-width: 100%; box-sizing: border-box; padding: 8px; border: 1px solid #cbd5e1; border-radius: 6px; font: inherit; background: white; }
.preview { max-height: 300px; overflow: auto; overflow-wrap: anywhere; background: white; padding: 12px; border-radius: 6px; font: inherit; }
.preview :deep(:first-child) { margin-top: 0; }
.preview :deep(blockquote) { margin-left: 0; padding-left: 12px; border-left: 3px solid #93c5fd; color: #475569; }
.preview :deep(table) { border-collapse: collapse; width: 100%; }
.preview :deep(th), .preview :deep(td) { border: 1px solid #94a3b8; padding: 6px 8px; }
.preview :deep(th) { background: #f1f5f9; }
.preview :deep(pre) { padding: 10px; background: #f1f5f9; overflow-x: auto; }
.candidate { margin: 12px 0; padding: 8px 12px; background: white; border: 1px solid #e2e8f0; border-radius: 6px; }
footer { margin-top: 12px; }
</style>
