<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { Editor, EditorContent } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'

// /docs/:docId 路由注入(US-201 列表页跳转;US-202 协同编辑接入后用于加载指定资源)
defineProps<{ docId?: string }>()

type HeadingLevel = 1 | 2 | 3

const editor = ref<Editor | null>(null)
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
  command()
}

function toggleHeading(level: HeadingLevel) {
  run(() => editor.value?.chain().focus().toggleHeading({ level }).run() ?? false)
}

onMounted(() => {
  editor.value = new Editor({
    content: '<h1>富文本编辑器</h1><p>开始输入内容。试试输入 <code># </code>、<code>- </code> 或 <code>1. </code>，体验 Markdown 快捷语法。</p>',
    extensions: [
      // StarterKit supplies the editor core, Markdown-style input rules and
      // common Mod/Ctrl keyboard shortcuts (bold, italic, undo, redo, etc.).
      StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
    ],
    onCreate: refreshStats,
    onUpdate: refreshStats,
    onSelectionUpdate: () => { version.value += 1 },
  })
})

onBeforeUnmount(() => {
  editor.value?.destroy()
})
</script>

<template>
  <main class="editor-page">
    <section class="editor-shell" aria-labelledby="editor-title">
      <div class="editor-header">
        <div>
          <p class="eyebrow">Sprint 1 · 基础编辑</p>
          <h1 id="editor-title">Tiptap 富文本编辑器</h1>
          <p class="subtitle">支持常用富文本格式、Markdown 输入语法和键盘快捷键。</p>
        </div>
        <span class="status" :class="{ ready: editor }">{{ editor ? '编辑器已就绪' : '加载中…' }}</span>
      </div>

      <div v-if="editor" class="toolbar" aria-label="编辑器工具栏">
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
      </div>

      <EditorContent :editor="editor" class="editor-content" />

      <footer class="editor-footer">
        <span>{{ characterCount }} 个字符</span>
        <span>Markdown：<code># </code>标题 · <code>- </code>列表 · <code>&gt; </code>引用 · <code>**文字**</code>加粗</span>
      </footer>
    </section>
  </main>
</template>

<style scoped>
.editor-page { min-height: 100vh; padding: 40px 20px; background: #f8fafc; font-family: ui-sans-serif, system-ui, sans-serif; color: #0f172a; }
.editor-shell { max-width: 960px; margin: 0 auto; overflow: hidden; border: 1px solid #e2e8f0; border-radius: 16px; background: #fff; box-shadow: 0 16px 36px rgb(15 23 42 / 8%); }
.editor-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 20px; padding: 24px 28px 18px; }
.eyebrow { margin: 0 0 6px; color: #2563eb; font-size: 12px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; }
h1 { margin: 0; font-size: 25px; }
.subtitle { margin: 8px 0 0; color: #64748b; font-size: 14px; }
.status { flex: none; padding: 6px 10px; border-radius: 999px; background: #fef3c7; color: #92400e; font-size: 12px; }
.status.ready { background: #dcfce7; color: #166534; }
.toolbar { display: flex; flex-wrap: wrap; gap: 6px; padding: 10px 28px; border-top: 1px solid #f1f5f9; border-bottom: 1px solid #e2e8f0; background: #f8fafc; }
.toolbar button { min-height: 32px; padding: 5px 9px; border: 1px solid #cbd5e1; border-radius: 7px; background: #fff; color: #334155; cursor: pointer; font-size: 13px; }
.toolbar button:hover, .toolbar button[aria-pressed="true"] { border-color: #2563eb; background: #eff6ff; color: #1d4ed8; }
.separator { width: 1px; margin: 4px 3px; background: #cbd5e1; }
.editor-content { min-height: 420px; padding: 24px 28px; }
.editor-content :deep(.ProseMirror) { min-height: 370px; outline: none; line-height: 1.75; }
.editor-content :deep(.ProseMirror h1), .editor-content :deep(.ProseMirror h2), .editor-content :deep(.ProseMirror h3) { line-height: 1.25; }
.editor-content :deep(.ProseMirror blockquote) { margin: 16px 0; padding-left: 16px; border-left: 3px solid #93c5fd; color: #475569; }
.editor-content :deep(.ProseMirror code) { padding: 2px 5px; border-radius: 4px; background: #f1f5f9; font-size: .9em; }
.editor-footer { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px; padding: 12px 28px; border-top: 1px solid #e2e8f0; color: #64748b; font-size: 12px; }
.editor-footer code { color: #334155; }
@media (max-width: 640px) { .editor-page { padding: 12px 8px; } .editor-header { padding: 18px; } .toolbar, .editor-content, .editor-footer { padding-left: 18px; padding-right: 18px; } .editor-header { flex-direction: column; } }
</style>
