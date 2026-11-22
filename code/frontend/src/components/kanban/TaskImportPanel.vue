<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type * as Y from 'yjs'
import type { BoardColumnView } from '../../collab/boardView'
import { importTasks } from '../../collab/taskImport'
import { loadTaskBatch, discardTaskBatch, type TaskBatch } from '../../ai/tasks'
import { AUTH_USER_ID_KEY } from '../../api/client'

const props = defineProps<{ docId: string; doc: Y.Doc; columns: BoardColumnView[]; canEdit: boolean }>()
const route = useRoute(), router = useRouter()
const batch = ref<TaskBatch | null>(null), error = ref(''), message = ref(''), columnId = ref('')
watch(() => route.query.aiImport, value => {
  message.value = ''; error.value = ''
  try { batch.value = typeof value === 'string' ? loadTaskBatch(value, props.docId, localStorage.getItem(AUTH_USER_ID_KEY) || '') : null }
  catch { batch.value = null }
  if (value && !batch.value) error.value = '导入草稿已过期或不属于当前账号/看板，请从来源文档重新生成'
}, { immediate: true })
watch(() => props.columns, columns => {
  if (!columns.some(column => column.id === columnId.value)) columnId.value = columns[0]?.id || ''
}, { immediate: true })
function dismiss() {
  if (batch.value) discardTaskBatch(batch.value.id)
  batch.value = null; error.value = ''
  const query = { ...route.query }; delete query.aiImport
  void router.replace({ query })
}
function confirm() {
  if (!props.canEdit || !batch.value || !columnId.value) return
  try {
    const count = importTasks(props.doc, columnId.value, batch.value)
    dismiss()
    message.value = count ? `已添加 ${count} 张任务卡片，正在同步。` : '此批次已导入，未重复创建卡片。'
  } catch (e) { error.value = e instanceof Error ? e.message : '导入失败' }
}
</script>
<template>
  <section v-if="batch || error || message" class="import-panel" aria-label="任务导入确认">
    <template v-if="batch">
      <h2>确认导入 {{ batch.tasks.length }} 项任务</h2>
      <p>来源：{{ batch.sourceTitle }}。将新增卡片，保留现有任务。</p>
      <ul><li v-for="task in batch.tasks" :key="task.id">{{ task.title }}</li></ul>
      <label>放入列 <select v-model="columnId"><option v-for="column in columns" :key="column.id" :value="column.id">{{ column.title }}</option></select></label>
      <p v-if="!canEdit">等待连接同步或获取编辑权限后才能导入。</p>
      <button type="button" :disabled="!canEdit || !columnId" @click="confirm">确认添加到看板</button>
      <button type="button" @click="dismiss">放弃导入</button>
    </template>
    <p v-if="error" role="alert">{{ error }} <button type="button" @click="dismiss">关闭导入提示</button></p>
    <p v-if="message" aria-live="polite">{{ message }}</p>
  </section>
</template>
<style scoped>
.import-panel { margin-top: 16px; padding: 16px; background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; overflow-wrap: anywhere; }
h2 { font-size: 16px; margin: 0; } p, li, label { font-size: 13px; } li { margin: 6px 0; }
button, select { margin: 6px; padding: 8px; border: 1px solid #cbd5e1; border-radius: 5px; background: white; color: #334155; }
button:disabled { opacity: .5; }
</style>
