<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { getDoc, type DocInfo } from '../api/docs'
import { getApiErrorMessage } from '../api/client'
import { useWorkspaceStore } from '../stores/workspace'
import { onReconnect } from '../services/feedback'
import WorkspaceToolbar from '../components/workspace/WorkspaceToolbar.vue'
import WorkspaceTabs from '../components/workspace/WorkspaceTabs.vue'
import MemberDialog from '../components/workspace/MemberDialog.vue'
import DeleteResourceDialog from '../components/workspace/DeleteResourceDialog.vue'
import BoardPanel from '../components/workspace/BoardPanel.vue'
import TiptapEditor from './TiptapEditor.vue'
import { pushFeedback } from '../services/feedback'

// Sprint 2:协同编辑器/看板的统一外壳(A)。
// 路由 /workspace/:docId 作为唯一入口,外壳负责标签页、顶部工具栏与资源加载;
// 内容区按 docType 渲染文档编辑器或看板面板,后续协同接入只需替换面板实现。
const props = defineProps<{ docId: string }>()

const router = useRouter()
const workspace = useWorkspaceStore()

const detail = ref<DocInfo | null>(null)
const loading = ref(false)
const loadError = ref('')
const showMembers = ref(false)
const showDelete = ref(false)
let requestSeq = 0
let stopReconnect: (() => void) | null = null

const doc = computed<DocInfo | null>(() => detail.value)
const activeTabId = computed(() => props.docId)

async function load(docId: string) {
  showMembers.value = false
  showDelete.value = false
  const seq = ++requestSeq
  // 重新确认成员权限后再连接协同服务，缓存标签不作为授权来源。
  detail.value = null
  loadError.value = ''
  loading.value = true

  try {
    const info = await getDoc(docId)
    if (seq !== requestSeq) return
    detail.value = info
    workspace.openTab(info)
  } catch (error) {
    if (seq !== requestSeq) return
    loadError.value = getApiErrorMessage(error, '打开资源失败')
  } finally {
    if (seq === requestSeq) loading.value = false
  }
}

watch(
  () => props.docId,
  (docId) => {
    if (docId) load(docId)
  },
  { immediate: true },
)

watch(
  doc,
  (value) => {
    document.title = value ? `${value.title} · DevCollab` : 'DevCollab'
  },
  { immediate: true },
)

onMounted(() => {
  // 网络恢复时自动重新加载失败/未完成的资源
  stopReconnect = onReconnect(() => {
    if (loadError.value && props.docId) load(props.docId)
  })
})

onBeforeUnmount(() => {
  stopReconnect?.()
  document.title = 'DevCollab'
})

function backToList() {
  router.push('/')
}

function reload() {
  if (props.docId) load(props.docId)
}

function selectTab(docId: string) {
  if (docId !== props.docId) router.push(`/workspace/${encodeURIComponent(docId)}`)
}

function closeTab(docId: string) {
  const wasActive = docId === props.docId
  const next = workspace.closeTab(docId)
  if (!wasActive) return
  if (next) router.replace(`/workspace/${encodeURIComponent(next)}`)
  else router.replace('/')
}

function closeCurrent() {
  closeTab(props.docId)
}

function closeAll() {
  workspace.closeAll()
  router.replace('/')
}

function openDelete() {
  if (doc.value?.role === 'owner') showDelete.value = true
}

function handleDeleted(docId: string) {
  showDelete.value = false
  pushFeedback({ kind: 'success', message: '资源已删除', duration: 3500 })
  closeTab(docId)
}
</script>

<template>
  <div class="workspace">
    <WorkspaceToolbar
      :doc="doc"
      :loading="loading"
      :tab-count="workspace.tabCount"
      @back="backToList"
      @reload="reload"
      @close="closeCurrent"
      @close-all="closeAll"
      @members="showMembers = true"
      @delete="openDelete"
    />

    <WorkspaceTabs
      :tabs="workspace.tabs"
      :active-doc-id="activeTabId"
      @select="selectTab"
      @close="closeTab"
      @open-list="backToList"
    />

    <main class="workspace-body">
      <p v-if="loadError && doc" class="error-box banner" role="alert">
        {{ loadError }}
        <button type="button" class="retry" @click="reload">重试</button>
      </p>

      <section v-if="!doc && loading" class="state card" aria-live="polite">
        <p class="muted">正在加载资源…</p>
      </section>

      <section v-else-if="!doc" class="state card">
        <h2 class="state-title">无法打开该资源</h2>
        <p class="muted">资源可能已被删除,或你没有访问权限。</p>
        <p v-if="loadError" class="error-box">{{ loadError }}</p>
        <div class="state-actions">
          <button type="button" class="btn-ghost" @click="backToList">返回列表</button>
          <button type="button" class="btn" @click="reload">重试</button>
        </div>
      </section>

      <TiptapEditor v-else-if="doc.docType === 'doc'" :key="`doc-${doc.docId}`" :doc-id="doc.docId" :title="doc.title" :role="doc.role" :read-only="doc.role === 'viewer'" :ws-url="doc.wsUrl" />
      <BoardPanel v-else :key="`board-${doc.docId}`" :doc="doc" />
    </main>
    <MemberDialog v-if="showMembers && doc" :key="doc.docId" :doc="doc" @close="showMembers = false" />
    <DeleteResourceDialog
      v-if="showDelete && doc"
      :key="`delete-${doc.docId}`"
      :doc="doc"
      @close="showDelete = false"
      @deleted="handleDeleted"
    />
  </div>
</template>

<style scoped>
.workspace { display: block; min-height: calc(100vh - 57px); }
.workspace-body {
  width: 100%;
  max-width: 1100px;
  margin: 0 auto;
  padding: 16px 20px 40px;
}
.banner { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 0 0 12px; }
.retry {
  flex: none;
  padding: 4px 10px;
  border: 1px solid var(--color-danger-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-danger);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}
.state { max-width: 560px; margin: 40px auto; padding: 24px; text-align: center; }
.state-title { margin: 0 0 8px; font-size: 18px; }
.state .error-box { margin-top: 12px; text-align: left; }
.state-actions { display: flex; justify-content: center; gap: 8px; margin-top: 16px; }
@media (max-width: 720px) {
  .workspace-body { padding: 12px 12px 28px; }
  .state { margin: 20px auto; padding: 18px; }
}
</style>
