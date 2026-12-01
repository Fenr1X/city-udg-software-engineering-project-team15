<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { Editor, EditorContent } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import Collaboration from '@tiptap/extension-collaboration'
import CollaborationCaret from '@tiptap/extension-collaboration-caret'
import { TableKit } from '@tiptap/extension-table'
import Image from '@tiptap/extension-image'
import { HocuspocusProvider } from '@hocuspocus/provider'
import * as Y from 'yjs'
import { readToken, readUserId } from '../api/client'
import EditorAiPanel from '../components/editor/EditorAiPanel.vue'
import { renderAiMarkdown } from '../ai/markdown'

const props = defineProps<{ docId: string; title?: string; role?: string; readOnly?: boolean; wsUrl?: string }>()

type HeadingLevel = 1 | 2 | 3

const editor = shallowRef<Editor>()
const document = new Y.Doc()
let provider: HocuspocusProvider | undefined
const ready = ref(false)
const accessChanged = ref(false)
const status = ref('连接中')
const version = ref(0)
const textLength = ref(0)
const plainMarkdown = computed(() => {
  version.value
  const content = editor.value?.getJSON().content || []
  return content.length > 0 && content.every(node => node.type === 'paragraph' &&
    (node.content || []).every(child => ['text', 'hardBreak'].includes(child.type) && !child.marks?.length))
})
function convertMarkdown() {
  if (!canEdit.value || !plainMarkdown.value || !editor.value) return
  const content = renderAiMarkdown(editor.value.getText({ blockSeparator: '\n' }))
  editor.value.chain().focus().insertContentAt({ from: 0, to: editor.value.state.doc.content.size }, content).run()
}
const canEdit = computed(() => ready.value && !props.readOnly && !accessChanged.value)
const imageOpen = ref(false), imageUrl = ref(''), imageAlt = ref(''), imageError = ref('')
const onlineUsers = ref<{ id: number; name: string; color: string }[]>([])
const username = readUserId() || '成员'
const palette = ['#2563eb', '#9333ea', '#059669', '#dc2626', '#b45309', '#0891b2']
const color = palette[Array.from(username).reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) >>> 0, 0) % palette.length]!
function refreshPresence() {
  onlineUsers.value = Array.from(provider?.awareness?.getStates().entries() || []).filter(([, state]) => state.user).map(([id, state]) => ({
    id, name: String(state.user.name || '成员').slice(0, 80),
    color: /^#[0-9a-f]{6}$/i.test(state.user.color) ? state.user.color : '#475569',
  }))
}
function insertImage() {
  if (!canEdit.value) return
  try {
    const url = new URL(imageUrl.value.trim())
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) throw new Error()
    editor.value?.chain().focus().setImage({ src: url.href, alt: imageAlt.value.trim() || '文档图片' }).run()
    imageOpen.value = false; imageUrl.value = ''; imageAlt.value = ''; imageError.value = ''
  } catch { imageError.value = '请输入有效的 HTTP 或 HTTPS 图片地址' }
}
watch(canEdit, value => editor.value?.setEditable(value))

const characterCount = computed(() => {
  // The version ref makes this derived value update on every editor transaction.
  version.value
  return textLength.value
})

function refreshStats() {
  textLength.value = editor.value?.getText().length ?? 0
  version.value += 1
}

function isActive(name: string, attributes?: Record<string, unknown>) {
  version.value
  return editor.value?.isActive(name, attributes) ?? false
}

function run(command: () => boolean) {
  if (!ready.value || props.readOnly) return
  command()
}

function toggleHeading(level: HeadingLevel) {
  run(() => editor.value?.chain().focus().toggleHeading({ level }).run() ?? false)
}

onMounted(() => {
  provider = new HocuspocusProvider({
    url: import.meta.env.VITE_COLLAB_URL || props.wsUrl || `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.hostname}:1234`,
    name: props.docId,
    document,
    broadcast: false,
    token: readToken,
    onStatus({ status: connectionStatus }) {
      if (accessChanged.value) return
      if (connectionStatus === 'connected') return
      ready.value = false
      editor.value?.setEditable(false)
      status.value = connectionStatus === 'connecting' ? '连接中' : '连接已断开，等待重连'
    },
    onSynced({ state }) {
      if (!state || accessChanged.value) return
      ready.value = true
      editor.value?.setEditable(!props.readOnly)
      status.value = props.readOnly ? '已同步 · 只读' : '已同步'
    },
    onAuthenticationFailed() {
      ready.value = false
      editor.value?.setEditable(false)
      status.value = '连接认证失败，请重新登录或检查访问权限'
    },
    onStateless({ payload }) {
      try {
        if (JSON.parse(payload).type !== 'access-changed') return
        accessChanged.value = true
        ready.value = false
        editor.value?.setEditable(false)
        status.value = '访问权限或会话已变化，请刷新资源；必要时重新登录'
        provider?.disconnect()
      } catch {}
    },
  })
  editor.value = new Editor({
    editable: canEdit.value,
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] }, undoRedo: false }),
      Collaboration.configure({ document }),
      CollaborationCaret.configure({ provider, user: { name: username, color } }),
      TableKit.configure({ table: { resizable: true } }),
      Image.configure({ allowBase64: false }),
    ],
    onUpdate: refreshStats,
    onSelectionUpdate: () => { version.value += 1 },
    onTransaction: () => { version.value += 1 },
  })
  provider.awareness?.on('change', refreshPresence)
  refreshPresence(); refreshStats()
})

onBeforeUnmount(() => {
  provider?.awareness?.off('change', refreshPresence)
  editor.value?.destroy()
  provider?.destroy()
  provider?.configuration.websocketProvider.destroy()
  document.destroy()
})
</script>

<template>
  <section class="editor-panel" aria-label="文档编辑器">
    <fieldset v-if="editor" class="toolbar" role="toolbar" aria-label="编辑器工具栏" :disabled="!ready || readOnly">
      <button type="button" title="加粗（Ctrl/Cmd+B）" :aria-pressed="isActive('bold')" @click="run(() => editor!.chain().focus().toggleBold().run())"><strong>B</strong></button>
      <button type="button" title="斜体（Ctrl/Cmd+I）" :aria-pressed="isActive('italic')" @click="run(() => editor!.chain().focus().toggleItalic().run())"><em>I</em></button>
      <button type="button" title="删除线" :aria-pressed="isActive('strike')" @click="run(() => editor!.chain().focus().toggleStrike().run())"><s>S</s></button>
      <span class="separator" aria-hidden="true" />
      <button type="button" :aria-pressed="isActive('heading', { level: 1 })" @click="toggleHeading(1)">H1</button>
      <button type="button" :aria-pressed="isActive('heading', { level: 2 })" @click="toggleHeading(2)">H2</button>
      <button type="button" :aria-pressed="isActive('heading', { level: 3 })" @click="toggleHeading(3)">H3</button>
      <button type="button" :aria-pressed="isActive('bulletList')" @click="run(() => editor!.chain().focus().toggleBulletList().run())">• 列表</button>
      <button type="button" :aria-pressed="isActive('orderedList')" @click="run(() => editor!.chain().focus().toggleOrderedList().run())">1. 列表</button>
      <button type="button" :aria-pressed="isActive('blockquote')" @click="run(() => editor!.chain().focus().toggleBlockquote().run())">引用</button>
      <button type="button" :aria-pressed="isActive('codeBlock')" @click="run(() => editor!.chain().focus().toggleCodeBlock().run())">代码块</button>
      <button type="button" @click="run(() => editor!.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run())">插入表格</button>
      <template v-if="isActive('table')">
        <button type="button" @click="run(() => editor!.chain().focus().addRowAfter().run())">增加行</button>
        <button type="button" @click="run(() => editor!.chain().focus().addColumnAfter().run())">增加列</button>
        <button type="button" @click="run(() => editor!.chain().focus().deleteRow().run())">删除行</button>
        <button type="button" @click="run(() => editor!.chain().focus().deleteColumn().run())">删除列</button>
        <button type="button" @click="run(() => editor!.chain().focus().deleteTable().run())">删除表格</button>
      </template>
      <button type="button" @click="imageOpen = !imageOpen">插入图片</button>
      <button type="button" :disabled="!canEdit || !plainMarkdown" title="将全文纯文本 Markdown 转成排版，可撤销；已有富文本排版时不可用" @click="convertMarkdown">转换 Markdown</button>
      <span class="separator" aria-hidden="true" />
      <button type="button" title="Ctrl/Cmd+Z" @click="run(() => editor!.chain().focus().undo().run())">撤销</button>
      <button type="button" title="Ctrl/Cmd+Shift+Z" @click="run(() => editor!.chain().focus().redo().run())">重做</button>
    </fieldset>

    <div v-else class="editor-loading muted">编辑器加载中…</div>

    <form v-if="imageOpen" class="image-form" @submit.prevent="insertImage">
      <label>图片地址<input v-model="imageUrl" type="url" required placeholder="https://…" /></label>
      <label>图片说明<input v-model="imageAlt" maxlength="200" /></label>
      <p>使用可访问的图片链接，暂不提供文件上传。</p>
      <p v-if="imageError" role="alert">{{ imageError }}</p>
      <button type="submit" :disabled="!canEdit">确认插入图片</button>
      <button type="button" @click="imageOpen = false">取消图片</button>
    </form>
    <EditorAiPanel v-if="editor" :editor="editor" :revision="version" :can-edit="canEdit" :owner="role === 'owner'" :doc-id="docId" :title="title || '未命名文档'" />
    <div class="presence" aria-label="在线成员">
      <span>在线 {{ ready ? onlineUsers.length : 0 }}</span>
      <span v-for="user in ready ? onlineUsers : []" :key="user.id" class="presence-user" :style="{ borderColor: user.color }">{{ user.name }}</span>
    </div>

    <EditorContent :editor="editor" class="editor-content" />

    <footer class="editor-footer">
      <span role="status">{{ characterCount }} 个字符 · {{ status }}</span>
      <span>输入快捷语法：<code># </code>标题 · <code>- </code>列表 · <code>&gt; </code>引用 · <code>**文字**</code>加粗；AI 结果自动排版</span>
    </footer>
  </section>
</template>

<style scoped>
.editor-panel {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
}
.toolbar { display: flex; flex-wrap: wrap; gap: 6px; margin: 0; min-width: 0; padding: 10px 18px; border: 0; border-bottom: 1px solid var(--color-border); background: var(--color-bg); }
.toolbar:disabled button { opacity: .5; cursor: not-allowed; }
.toolbar button { min-height: 32px; padding: 5px 9px; border: 1px solid #cbd5e1; border-radius: var(--radius-sm); background: var(--color-surface); color: #334155; cursor: pointer; font-size: 13px; }
.toolbar button:hover, .toolbar button[aria-pressed="true"] { border-color: var(--color-primary); background: var(--color-primary-weak); color: var(--color-primary-hover); }
.separator { width: 1px; margin: 4px 3px; background: #cbd5e1; }
.editor-loading { padding: 40px 18px; text-align: center; font-size: 13px; }
.editor-content { min-height: 440px; padding: 24px 28px; }
.editor-content :deep(.ProseMirror) { min-height: 390px; outline: none; line-height: 1.75; }
.editor-content :deep(.ProseMirror h1), .editor-content :deep(.ProseMirror h2), .editor-content :deep(.ProseMirror h3) { line-height: 1.25; }
.editor-content :deep(.ProseMirror blockquote) { margin: 16px 0; padding-left: 16px; border-left: 3px solid #93c5fd; color: #475569; }
.editor-content :deep(.ProseMirror code) { padding: 2px 5px; border-radius: 4px; background: var(--color-neutral-bg); font-size: .9em; }
.editor-footer { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px; padding: 10px 18px; border-top: 1px solid var(--color-border); color: var(--color-text-muted); font-size: 12px; }
.editor-footer code { color: #334155; }
.presence { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; padding: 12px 18px 0; font-size: 12px; color: #475569; }
.presence-user { padding: 3px 8px; border-left: 3px solid; background: #f1f5f9; border-radius: 4px; }
.image-form { padding: 12px 18px; background: #f8fafc; font-size: 13px; }
.image-form label { display: block; margin: 8px 0; }
.image-form input { box-sizing: border-box; width: 100%; padding: 8px; border: 1px solid #cbd5e1; border-radius: 4px; }
.image-form button { margin-right: 8px; }
.editor-content :deep(.collaboration-carets__caret) { border-left: 1px solid; border-right: 1px solid; margin-left: -1px; margin-right: -1px; pointer-events: none; position: relative; word-break: normal; }
.editor-content :deep(.collaboration-carets__label) { position: absolute; top: -1.4em; left: -1px; border-radius: 3px 3px 3px 0; color: #fff; font-size: 11px; font-weight: 600; line-height: normal; padding: 2px 5px; white-space: nowrap; user-select: none; }
.editor-content :deep(.tableWrapper) { overflow-x: auto; }
.editor-content :deep(table) { border-collapse: collapse; table-layout: fixed; width: 100%; margin: 12px 0; }
.editor-content :deep(td), .editor-content :deep(th) { border: 1px solid #94a3b8; min-width: 60px; padding: 8px; position: relative; vertical-align: top; }
.editor-content :deep(th) { background: #f1f5f9; }
.editor-content :deep(.selectedCell::after) { content: ''; position: absolute; inset: 0; background: #bfdbfe66; pointer-events: none; }
.editor-content :deep(.column-resize-handle) { position: absolute; right: -2px; top: 0; bottom: 0; width: 4px; background: #60a5fa; pointer-events: none; }
.editor-content :deep(.resize-cursor) { cursor: col-resize; }
.editor-content :deep(img) { max-width: 100%; height: auto; }
.editor-content :deep(pre) { padding: 12px; overflow-x: auto; background: #f1f5f9; border-radius: 6px; }
@media (max-width: 640px) {
  .toolbar, .editor-content, .editor-footer { padding-left: 14px; padding-right: 14px; }
  .editor-content { min-height: 340px; }
  .editor-content :deep(.ProseMirror) { min-height: 300px; }
}
</style>
