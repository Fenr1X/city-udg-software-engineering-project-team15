<script setup lang="ts">
import { computed } from 'vue'
import { DOC_ROLE_LABEL, DOC_TYPE_LABEL, type DocInfo } from '../../api/docs'

// 统一外壳顶部工具栏:资源身份 + 角色/更新时间 + 外壳级操作。
const props = defineProps<{
  doc: DocInfo | null
  loading: boolean
  tabCount: number
}>()

defineEmits<{
  back: []
  reload: []
  close: []
  closeAll: []
  members: []
  delete: []
}>()

const typeLabel = computed(() => (props.doc ? DOC_TYPE_LABEL[props.doc.docType] : ''))
const roleLabel = computed(() => (props.doc?.role ? DOC_ROLE_LABEL[props.doc.role] : ''))
const updatedAt = computed(() => formatTime(props.doc?.updatedAt))

function formatTime(value?: string) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}
</script>

<template>
  <header class="workspace-toolbar">
    <div class="identity">
      <button type="button" class="btn-ghost back" title="返回文档和看板列表" @click="$emit('back')">
        <span aria-hidden="true">←</span> 列表
      </button>
      <span class="divider" aria-hidden="true" />

      <template v-if="doc">
        <span class="badge" :class="doc.docType === 'doc' ? 'badge-type-doc' : 'badge-type-board'">
          {{ typeLabel }}
        </span>
        <h1 class="title" :title="doc.title">{{ doc.title }}</h1>
        <span
          v-if="roleLabel"
          class="badge role"
          :class="doc.role === 'viewer' ? 'badge-shared' : 'badge-mine'"
        >
          {{ roleLabel }}
        </span>
        <span v-if="updatedAt" class="meta">更新于 {{ updatedAt }}</span>
      </template>
      <span v-else class="title muted">{{ loading ? '正在加载资源…' : '资源不可用' }}</span>
    </div>

    <div class="actions">
      <button type="button" class="btn-ghost action" :disabled="!doc || loading" @click="$emit('members')">成员</button>
      <button
        v-if="doc?.role === 'owner'"
        type="button"
        class="btn-ghost action danger-action"
        :disabled="!doc || loading"
        @click="$emit('delete')"
      >
        删除{{ doc?.docType === 'doc' ? '文档' : '看板' }}
      </button>
      <span v-if="loading" class="status" aria-live="polite">加载中…</span>
      <button type="button" class="btn-ghost action" :disabled="!doc || loading" @click="$emit('reload')">
        刷新
      </button>
      <button type="button" class="btn-ghost action" :disabled="!doc" @click="$emit('close')">
        关闭标签
      </button>
      <button type="button" class="btn-ghost action" :disabled="tabCount === 0" @click="$emit('closeAll')">
        关闭全部
      </button>
    </div>
    <p v-if="doc" class="doc-id">文档编号：<code>{{ doc.docId }}</code></p>
  </header>
</template>

<style scoped>
.workspace-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  max-width: 1100px;
  margin: 0 auto;
  padding: 12px 20px;
}
.identity { display: flex; align-items: center; gap: 8px; min-width: 0; flex: 1 1 420px; }
.back { flex: none; padding: 6px 10px; font-size: 13px; }
.divider { width: 1px; height: 20px; background: var(--color-border); flex: none; }
.title {
  margin: 0;
  overflow: hidden;
  max-width: 460px;
  font-size: 17px;
  font-weight: 700;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.role { flex: none; }
.meta { flex: none; color: var(--color-text-muted); font-size: 12px; }
.actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.action { padding: 6px 10px; font-size: 13px; }
.danger-action { border-color: var(--color-danger-border); color: var(--color-danger); }
.danger-action:hover:not(:disabled) { border-color: var(--color-danger); background: var(--color-danger-bg); }
.status { color: var(--color-text-muted); font-size: 12px; }
.doc-id { width: 100%; margin: 0; font-size: 12px; color: #64748b; overflow-wrap: anywhere; user-select: all; }
@media (max-width: 720px) {
  .workspace-toolbar { padding: 10px 12px; }
  .title { max-width: 100%; font-size: 15px; }
  .meta { display: none; }
  .actions { width: 100%; justify-content: flex-end; }
}
</style>
