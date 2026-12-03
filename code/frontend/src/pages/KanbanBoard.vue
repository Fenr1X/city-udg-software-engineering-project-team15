<script setup lang="ts">
import KanbanColumn from '../components/kanban/KanbanColumn.vue'
import CardDialog from '../components/kanban/CardDialog.vue'
import ColumnDialog from '../components/kanban/ColumnDialog.vue'
import TaskImportPanel from '../components/kanban/TaskImportPanel.vue'
import { computed, onBeforeUnmount, ref, shallowRef } from 'vue'
import { HocuspocusProvider } from '@hocuspocus/provider'
import { readToken } from '../api/client'
import { addColumn, renameColumn, deleteColumn, createBoardDoc, deleteCard, observeBoard, type BoardCardValue } from '../collab/boardYjs'
import { ensureBoard, moveBefore, readColumns, saveCardDraft, type BoardColumnView, type CardDraft } from '../collab/boardView'

const props = defineProps<{ docId: string; title?: string; readOnly?: boolean; wsUrl?: string }>()
const doc = createBoardDoc()
const columns = ref<BoardColumnView[]>([])
const status = ref('连接中')
const ready = ref(false)
const accessChanged = ref(false)
const announcement = ref('')
const canEdit = computed(() => ready.value && !props.readOnly)
const cardCount = computed(() => columns.value.reduce((count, column) => count + column.cards.length, 0))
const dialog = shallowRef<{ mode: 'create' | 'edit' | 'delete'; columnId: string; card?: BoardCardValue }>()
const dialogError = ref('')
const columnDialog = ref<{ mode: 'create' | 'rename' | 'delete'; id?: string }>()
const selectedColumn = computed(() => columns.value.find(column => column.id === columnDialog.value?.id))
const missingColumn = computed(() => Boolean(columnDialog.value?.id && !selectedColumn.value))
const missingCard = computed(() => Boolean(dialog.value?.card && !columns.value.some(column =>
  column.cards.some(card => card.id === dialog.value!.card!.id))))
let dragging = false
function refresh() {
  if (!dragging) {
    columns.value = readColumns(doc)
  }
}
const stopObserving = observeBoard(doc, refresh)
const provider = new HocuspocusProvider({
  url: import.meta.env.VITE_COLLAB_URL || props.wsUrl || `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.hostname}:1234`,
  name: props.docId,
  document: doc,
  broadcast: false,
  token: readToken,
  onStatus({ status: connectionStatus }) {
    if (accessChanged.value) return
    if (connectionStatus !== 'connected') {
      ready.value = false
      status.value = connectionStatus === 'connecting' ? '连接中' : '连接已断开，等待重连'
    }
  },
  onSynced({ state }) {
    if (!state || accessChanged.value) return
    if (!props.readOnly) ensureBoard(doc)
    refresh()
    ready.value = true
    status.value = props.readOnly ? '已同步 · 只读' : '已同步'
  },
  onAuthenticationFailed() {
    ready.value = false
    status.value = '连接认证失败，请检查令牌'
  },
  onStateless({ payload }) {
    try {
      if (JSON.parse(payload).type !== 'access-changed') return
      accessChanged.value = true
      ready.value = false
      status.value = '访问权限或会话已变化，请刷新资源；必要时重新登录'
      provider.disconnect()
    } catch {}
  },
})

function move(cardId: string, columnId: string, beforeId: string | null) {
  if (!ready.value || props.readOnly) return
  moveBefore(doc, cardId, columnId, beforeId)
  announcement.value = '卡片位置已更新'
}
function openCreate(columnId: string) {
  if (!canEdit.value) return
  dialogError.value = ''
  dialog.value = { mode: 'create', columnId }
}
function openCard(mode: 'edit' | 'delete', card: BoardCardValue) {
  if (!canEdit.value) return
  dialogError.value = ''
  dialog.value = { mode, columnId: card.columnId, card: { ...card } }
}
function save(draft: CardDraft) {
  if (!canEdit.value || !dialog.value || missingCard.value) return
  const id = saveCardDraft(doc, draft, dialog.value.card)
  if (!id) { dialogError.value = '卡片或所属列已变化，请关闭弹窗后重试。'; return }
  announcement.value = dialog.value.mode === 'create' ? '卡片已创建' : '卡片已更新'
  dialog.value = undefined
}
function remove() {
  if (!canEdit.value || !dialog.value?.card || missingCard.value) return
  deleteCard(doc, dialog.value.card.id)
  announcement.value = '卡片已删除'
  dialog.value = undefined
}
function setDragging(active: boolean) {
  dragging = active
  if (!active) refresh()
}
function openColumn(mode: 'create' | 'rename' | 'delete', id?: string) {
  if (canEdit.value) columnDialog.value = { mode, id }
}
function saveColumn(title: string) {
  if (!canEdit.value || !columnDialog.value || missingColumn.value) return
  if (columnDialog.value.mode === 'create') addColumn(doc, title)
  else renameColumn(doc, columnDialog.value.id!, title)
  columnDialog.value = undefined
  announcement.value = '列已更新'
}
function removeColumn() {
  if (!canEdit.value || !columnDialog.value?.id || missingColumn.value) return
  deleteColumn(doc, columnDialog.value.id)
  columnDialog.value = undefined
  announcement.value = '列及所属卡片已删除'
}
onBeforeUnmount(() => {
  stopObserving()
  provider.destroy()
  provider.configuration.websocketProvider.destroy()
  doc.destroy()
})
</script>

<template>
  <main class="board-page">
    <div class="board-content">
      <header class="board-heading">
        <div>
          <p class="board-context">Team15 / 协同看板</p>
          <h1>{{ title || '任务看板' }}</h1>
          <p class="board-description">添加任务、编辑详情，拖动卡片安排进度。修改会同步给所有成员。</p>
        </div>
        <span class="board-badge">{{ cardCount }} 张卡片{{ readOnly ? ' · 只读' : '' }}</span>
      </header>

      <div class="board-status" role="status">
        <span>{{ status }}</span>
        <span>房间：{{ docId }}</span>
      </div>
      <button class="add-column" type="button" aria-label="新增列" :disabled="!canEdit" @click="openColumn('create')">＋ 新增列</button>
      <TaskImportPanel :doc-id="docId" :doc="doc" :columns="columns" :can-edit="canEdit" />
      <p class="sr-only" aria-live="polite">{{ announcement }}</p>

      <div class="board-grid">
        <KanbanColumn
          v-for="column in columns"
          :key="column.id"
          :column="column"
          :columns="columns"
          :disabled="!canEdit"
          @move="move"
          @dragging="setDragging"
          @create="openCreate"
          @edit="openCard('edit', $event)"
          @delete="openCard('delete', $event)"
          @rename-column="openColumn('rename', $event)"
          @delete-column="openColumn('delete', $event)"
        />
      </div>
      <p v-if="ready && !columns.length" class="board-status">暂无任务列{{ readOnly ? '，请联系可编辑成员添加。' : '，点击“新增列”开始安排任务。' }}</p>
    </div>
    <CardDialog
      v-if="dialog"
      :mode="dialog.mode"
      :card="dialog.card"
      :column-id="dialog.columnId"
      :columns="columns"
      :disabled="!canEdit"
      :missing="missingCard"
      :error="dialogError"
      @close="dialog = undefined"
      @save="save"
      @delete="remove"
    />
    <ColumnDialog v-if="columnDialog" :mode="columnDialog.mode" :column="selectedColumn"
      :disabled="!canEdit" :missing="missingColumn" @close="columnDialog = undefined" @save="saveColumn" @delete="removeColumn" />
  </main>
</template>

<style scoped>
:global(body:has(.board-page)) {
  margin: 0;
}

.board-page {
  min-height: 100vh;
  box-sizing: border-box;
  padding: 24px clamp(20px, 5vw, 76px) 70px;
  background: #f6f4f0;
  color: #253247;
  font-family: system-ui, sans-serif;
}

.board-content {
  max-width: 1288px;
  margin: 0 auto;
}

.board-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  min-height: 132px;
  box-sizing: border-box;
  padding: 24px 30px;
  border-radius: 14px;
  background: #253247;
  color: #fff;
}

.board-context {
  margin: 0 0 8px;
  color: #c6cfdd;
  font-size: 0.8rem;
  letter-spacing: 0.02em;
}

h1 {
  margin: 0 0 6px;
  font-size: 2rem;
  line-height: 1.2;
}

.board-description {
  margin: 0;
  color: #d6dce5;
  font-size: 0.875rem;
}

.board-badge {
  flex: none;
  padding: 10px 14px;
  border-radius: 7px;
  background: #35445b;
  color: #fff;
  font-size: 0.8rem;
}

.board-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr));
  gap: 18px;
  margin-top: 36px;
  padding-top: 36px;
  border-top: 1px solid #e3e0db;
}
.add-column { margin-top: 18px; min-height: 40px; padding: 8px 16px; border: 1px solid #c7cbd1; border-radius: 7px; background: white; color: #253247; cursor: pointer; }
.add-column:disabled { opacity: .5; cursor: not-allowed; }

.board-status {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 20px;
  color: #566273;
  font-size: 0.875rem;
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

@media (max-width: 760px) {
  .board-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .board-grid {
    grid-template-columns: 1fr;
  }
}
</style>
