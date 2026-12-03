<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { createDoc, listDocs, type DocInfo, type DocType } from '../api/docs'
import { getApiErrorMessage } from '../api/client'
import { useAuthStore } from '../stores/auth'
import { useWorkspaceStore } from '../stores/workspace'
import { onReconnect, pushFeedback } from '../services/feedback'
import DeleteResourceDialog from '../components/workspace/DeleteResourceDialog.vue'

// US-201:文档和看板创建与列表页。
// 含类型筛选、创建弹窗、排序徽标;列表为"我的 + 分享给我的"。
type Filter = 'all' | DocType

const router = useRouter()
const auth = useAuthStore()
const workspace = useWorkspaceStore()

const docs = ref<DocInfo[]>([])
const loading = ref(false)
const loadError = ref('')
const filter = ref<Filter>('all')
let stopReconnect: (() => void) | null = null

const showCreate = ref(false)
const createTitle = ref('')
const createType = ref<DocType>('doc')
const creating = ref(false)
const createError = ref('')
const titleInput = ref<HTMLInputElement | null>(null)
const pendingDelete = ref<DocInfo | null>(null)

// 排序徽标:按最近更新倒序
const sorted = computed(() =>
  [...docs.value].sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? '')),
)
const filtered = computed(() =>
  filter.value === 'all' ? sorted.value : sorted.value.filter((doc) => doc.docType === filter.value),
)
const counts = computed(() => ({
  all: docs.value.length,
  doc: docs.value.filter((doc) => doc.docType === 'doc').length,
  board: docs.value.filter((doc) => doc.docType === 'board').length,
}))
const filterOptions = computed(() => [
  { value: 'all' as Filter, label: '全部', count: counts.value.all },
  { value: 'doc' as Filter, label: '文档', count: counts.value.doc },
  { value: 'board' as Filter, label: '看板', count: counts.value.board },
])

async function load() {
  loading.value = true
  loadError.value = ''
  try {
    docs.value = await listDocs()
  } catch (error) {
    loadError.value = getApiErrorMessage(error)
  } finally {
    loading.value = false
  }
}

function openCreate() {
  showCreate.value = true
  createTitle.value = ''
  createType.value = 'doc'
  createError.value = ''
  nextTick(() => titleInput.value?.focus())
}

function closeCreate() {
  if (creating.value) return
  showCreate.value = false
}

async function submitCreate() {
  const title = createTitle.value.trim()
  if (!title || creating.value) return
  creating.value = true
  createError.value = ''
  try {
    await createDoc({ title, docType: createType.value })
    showCreate.value = false
    await load()
  } catch (error) {
    createError.value = getApiErrorMessage(error, '创建失败')
  } finally {
    creating.value = false
  }
}

// 打开统一外壳(/workspace/:docId);文档与看板都支持,
// 先把列表项元数据写入标签页,外壳首屏无需等待详情接口。
function openResource(doc: DocInfo) {
  workspace.openTab(doc)
  router.push(`/workspace/${encodeURIComponent(doc.docId)}`)
}

function isMine(doc: DocInfo) {
  return doc.role === 'owner' || (!doc.role && !!doc.ownerId && doc.ownerId === auth.userId)
}

function openDelete(doc: DocInfo) {
  if (doc.role !== 'owner') return
  pendingDelete.value = doc
}

function closeDelete() {
  pendingDelete.value = null
}

function handleDeleted(docId: string) {
  docs.value = docs.value.filter((item) => item.docId !== docId)
  workspace.closeTab(docId)
  pendingDelete.value = null
  pushFeedback({ kind: 'success', message: '资源已删除', duration: 3500 })
}

function formatTime(value?: string) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

onMounted(() => {
  load()
  // 网络恢复时自动重试上次失败的列表加载,无需用户手动点“重试”
  stopReconnect = onReconnect(() => {
    if (loadError.value && !loading.value) load()
  })
})

onBeforeUnmount(() => stopReconnect?.())
</script>

<template>
  <main class="container page">
    <header class="page-head">
      <div>
        <h1 class="title">文档和看板</h1>
        <p class="muted sub">我的 + 分享给我的,按最近更新排序</p>
      </div>
      <div class="head-actions">
        <div class="filters" role="group" aria-label="按类型筛选">
          <button
            v-for="option in filterOptions"
            :key="option.value"
            type="button"
            class="filter"
            :class="{ active: filter === option.value }"
            :aria-pressed="filter === option.value"
            @click="filter = option.value"
          >
            {{ option.label }} <span class="count">{{ option.count }}</span>
          </button>
        </div>
        <button type="button" class="btn" @click="openCreate">新建</button>
      </div>
    </header>

    <section aria-live="polite">
      <p v-if="loading" class="state muted">加载中…</p>

      <div v-else-if="loadError" class="state">
        <p class="error-box">{{ loadError }}</p>
        <button type="button" class="btn-ghost" @click="load">重试</button>
      </div>

      <p v-else-if="filtered.length === 0" class="state muted">
        {{ docs.length === 0 ? '还没有内容,点击右上角「新建」创建第一个文档或看板。' : '当前筛选下没有内容。' }}
      </p>

      <div v-else class="grid">
        <article
          v-for="doc in filtered"
          :key="doc.docId"
          class="card resource-card"
        >
          <button
            type="button"
            class="resource-open"
            :title="`打开${doc.docType === 'doc' ? '文档' : '看板'}`"
            :aria-label="`打开${doc.docType === 'doc' ? '文档' : '看板'} ${doc.title}`"
            @click="openResource(doc)"
          >
            <div class="card-top">
              <span
                class="badge"
                :class="doc.docType === 'doc' ? 'badge-type-doc' : 'badge-type-board'"
              >
                {{ doc.docType === 'doc' ? '文档' : '看板' }}
              </span>
              <span class="badge" :class="isMine(doc) ? 'badge-mine' : 'badge-shared'">
                {{ isMine(doc) ? '我的' : '分享给我' }}
              </span>
            </div>
            <h3 class="resource-title">{{ doc.title }}</h3>
            <div class="meta">
              <span v-if="doc.ownerId">所有者:{{ doc.ownerId }}</span>
              <span v-if="doc.updatedAt">更新于 {{ formatTime(doc.updatedAt) }}</span>
              <span class="mono">docId:{{ doc.docId }}</span>
            </div>
          </button>
          <button
            v-if="doc.role === 'owner'"
            type="button"
            class="delete-resource"
            :aria-label="`删除${doc.docType === 'doc' ? '文档' : '看板'} ${doc.title}`"
            @click="openDelete(doc)"
          >
            删除{{ doc.docType === 'doc' ? '文档' : '看板' }}
          </button>
        </article>
      </div>
    </section>

    <DeleteResourceDialog
      v-if="pendingDelete"
      :doc="pendingDelete"
      @close="closeDelete"
      @deleted="handleDeleted"
    />

    <div v-if="showCreate" class="modal-mask" @click.self="closeCreate" @keydown.esc="closeCreate">
      <form
        class="card modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-title"
        @submit.prevent="submitCreate"
      >
        <h2 id="create-title" class="modal-title">新建</h2>
        <p class="muted modal-sub">选择类型并填写标题,创建后出现在列表中。</p>

        <label class="field">
          <span>标题</span>
          <input
            ref="titleInput"
            v-model="createTitle"
            class="input"
            maxlength="80"
            placeholder="例如:Sprint 1 设计讨论"
          />
        </label>

        <div class="field">
          <span>类型</span>
          <div class="type-picker">
            <button
              type="button"
              class="type-option"
              :class="{ active: createType === 'doc' }"
              :aria-pressed="createType === 'doc'"
              @click="createType = 'doc'"
            >
              文档
            </button>
            <button
              type="button"
              class="type-option"
              :class="{ active: createType === 'board' }"
              :aria-pressed="createType === 'board'"
              @click="createType = 'board'"
            >
              看板
            </button>
          </div>
        </div>

        <p v-if="createError" class="error-box">{{ createError }}</p>

        <footer class="modal-actions">
          <button type="button" class="btn-ghost" :disabled="creating" @click="closeCreate">取消</button>
          <button type="submit" class="btn" :disabled="creating || !createTitle.trim()">
            {{ creating ? '创建中…' : '创建' }}
          </button>
        </footer>
      </form>
    </div>
  </main>
</template>

<style scoped>
.page { padding-top: 28px; }
.page-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 18px;
}
.title { margin: 0 0 4px; font-size: 24px; }
.sub { margin: 0; font-size: 13px; }
.head-actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.filters {
  display: flex;
  gap: 6px;
  padding: 3px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
}
.filter {
  padding: 6px 10px;
  border: none;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-text-muted);
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}
.filter:hover { color: var(--color-primary); }
.filter.active { background: var(--color-primary-weak); color: var(--color-primary); font-weight: 600; }
.count { font-size: 12px; opacity: .75; }
.state { padding: 24px 0; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 12px; }
.resource-card { position: relative; padding: 0; }
.resource-open {
  display: block;
  width: 100%;
  padding: 14px 16px 12px;
  border: none;
  border-radius: inherit;
  background: transparent;
  color: inherit;
  text-align: left;
  font: inherit;
  cursor: pointer;
}
.resource-open:hover { color: var(--color-text); }
.resource-open:focus-visible { outline: 2px solid var(--color-primary); outline-offset: -2px; }
.resource-card:has(.resource-open:hover) { border-color: var(--color-primary); }
.card-top { display: flex; gap: 6px; margin-bottom: 10px; }
.resource-title { margin: 0 0 10px; font-size: 16px; word-break: break-word; }
.meta { display: flex; flex-direction: column; gap: 3px; color: var(--color-text-muted); font-size: 12px; }
.delete-resource {
  display: block;
  margin: 0 16px 14px auto;
  padding: 5px 9px;
  border: 1px solid var(--color-danger-border);
  border-radius: var(--radius-sm);
  background: var(--color-danger-bg);
  color: var(--color-danger);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}
.delete-resource:hover { background: var(--color-danger); color: #fff; }
.modal-mask {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgb(15 23 42 / 45%);
}
.modal { width: 100%; max-width: 440px; padding: 20px; box-shadow: var(--shadow-card); }
.modal-title { margin: 0; font-size: 20px; }
.modal-sub { margin: 6px 0 16px; font-size: 13px; }
.field { display: flex; flex-direction: column; gap: 6px; margin-bottom: 14px; font-size: 13px; }
.field > span { color: var(--color-text-muted); }
.type-picker { display: flex; gap: 8px; }
.type-option {
  flex: 1;
  padding: 10px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
  cursor: pointer;
}
.type-option.active {
  border-color: var(--color-primary);
  background: var(--color-primary-weak);
  color: var(--color-primary);
  font-weight: 600;
}
.modal-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 18px; }
@media (max-width: 640px) {
  .head-actions { width: 100%; justify-content: space-between; }
}
</style>
