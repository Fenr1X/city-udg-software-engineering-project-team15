<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { Editor, EditorContent } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import Collaboration from '@tiptap/extension-collaboration'
import { HocuspocusProvider } from '@hocuspocus/provider'
import * as Y from 'yjs'
import { readToken } from '../api/client'

const props = defineProps<{ docId: string; readOnly?: boolean; wsUrl?: string }>()

type HeadingLevel = 1 | 2 | 3

const editor = shallowRef<Editor>()
const document = new Y.Doc()
let provider: HocuspocusProvider | undefined
const ready = ref(false)
const accessChanged = ref(false)
const status = ref('连接中')
const version = ref(0)
const textLength = ref(0)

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
  editor.value = new Editor({
    editable: false,
    extensions: [
      // StarterKit supplies the editor core, Markdown-style input rules and
      // common Mod/Ctrl keyboard shortcuts (bold, italic, undo, redo, etc.).
      StarterKit.configure({ heading: { levels: [1, 2, 3] }, undoRedo: false }),
      Collaboration.configure({ document }),
    ],
    onCreate: refreshStats,
    onUpdate: refreshStats,
    onSelectionUpdate: () => { version.value += 1 },
  })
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
})

onBeforeUnmount(() => {
  editor.value?.destroy()
  provider?.destroy()
  provider?.configuration.websocketProvider.destroy()
  document.destroy()
})
</script>

<template>
  <section class="editor-panel" aria-label="文档编辑器">
    <fieldset v-if="editor" class="toolbar" role="toolbar" aria-label="编辑器工具栏" :disabled="!ready || readOnly">
      <button type="button" :aria-pressed="isActive('bold')" @click="run(() => editor!.chain().focus().toggleBold().run())"><strong>B</strong></button>
      <button type="button" :aria-pressed="isActive('italic')" @click="run(() => editor!.chain().focus().toggleItalic().run())"><em>I</em></button>
      <button type="button" :aria-pressed="isActive('strike')" @click="run(() => editor!.chain().focus().toggleStrike().run())"><s>S</s></button>
      <span class="separator" aria-hidden="true" />
      <button type="button" :aria-pressed="isActive('heading', { level: 1 })" @click="toggleHeading(1)">H1</button>
      <button type="button" :aria-pressed="isActive('heading', { level: 2 })" @click="toggleHeading(2)">H2</button>
      <button type="button" :aria-pressed="isActive('heading', { level: 3 })" @click="toggleHeading(3)">H3</button>
      <button type="button" :aria-pressed="isActive('bulletList')" @click="run(() => editor!.chain().focus().toggleBulletList().run())">• 列表</button>
      <button type="button" :aria-pressed="isActive('orderedList')" @click="run(() => editor!.chain().focus().toggleOrderedList().run())">1. 列表</button>
      <button type="button" :aria-pressed="isActive('blockquote')" @click="run(() => editor!.chain().focus().toggleBlockquote().run())">引用</button>
      <span class="separator" aria-hidden="true" />
      <button type="button" title="Ctrl/Cmd+Z" @click="run(() => editor!.chain().focus().undo().run())">撤销</button>
      <button type="button" title="Ctrl/Cmd+Shift+Z" @click="run(() => editor!.chain().focus().redo().run())">重做</button>
    </fieldset>

    <div v-else class="editor-loading muted">编辑器加载中…</div>

    <EditorContent :editor="editor" class="editor-content" />

    <footer class="editor-footer">
      <span role="status">{{ characterCount }} 个字符 · {{ status }}</span>
      <span>Markdown：<code># </code>标题 · <code>- </code>列表 · <code>&gt; </code>引用 · <code>**文字**</code>加粗</span>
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
@media (max-width: 640px) {
  .toolbar, .editor-content, .editor-footer { padding-left: 14px; padding-right: 14px; }
  .editor-content { min-height: 340px; }
  .editor-content :deep(.ProseMirror) { min-height: 300px; }
}
</style>
