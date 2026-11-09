<script setup lang="ts">
import { computed } from 'vue'
import { DOC_ROLE_LABEL, type DocInfo } from '../../api/docs'

// 看板内容面板(统一外壳内)。列/卡片数据与拖拽同步由 US-304/305(F/E)接入,
// 当前提供三列骨架与空态,保证看板资源可以在外壳中打开、切换标签。
const props = defineProps<{ doc: DocInfo }>()

const roleLabel = computed(() => (props.doc.role ? DOC_ROLE_LABEL[props.doc.role] : ''))

const columns = [
  { key: 'todo', title: '待办', hint: '新建的卡片会出现在这里' },
  { key: 'doing', title: '进行中', hint: '拖拽排序与跨列移动待接入' },
  { key: 'done', title: '已完成', hint: '完成的卡片在此归档' },
]
</script>

<template>
  <section class="board-panel" aria-label="看板视图">
    <header class="board-head">
      <div>
        <h2 class="board-title">{{ doc.title }}</h2>
        <p class="muted board-sub">看板 · <span class="mono">{{ doc.docId }}</span></p>
      </div>
      <span v-if="roleLabel" class="badge" :class="doc.role === 'viewer' ? 'badge-shared' : 'badge-mine'">
        {{ roleLabel }}
      </span>
    </header>

    <p class="notice">
      统一外壳已支持看板资源的多标签打开与切换;三列拖拽、卡片 CRDT 同步由看板模块(US-304/305)接入后在此渲染。
    </p>

    <div class="board-columns">
      <section v-for="column in columns" :key="column.key" class="board-column">
        <header class="column-head">
          <h3>{{ column.title }}</h3>
          <span class="count">0</span>
        </header>
        <div class="column-empty muted">{{ column.hint }}</div>
        <button type="button" class="column-add" disabled>＋ 添加卡片(待接入)</button>
      </section>
    </div>
  </section>
</template>

<style scoped>
.board-panel {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 18px 20px 24px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
}
.board-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.board-title { margin: 0; font-size: 18px; word-break: break-word; }
.board-sub { margin: 4px 0 0; font-size: 12px; }
.notice {
  margin: 0;
  padding: 10px 12px;
  border: 1px dashed var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-bg);
  color: var(--color-text-muted);
  font-size: 12px;
}
.board-columns {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  align-items: start;
}
.board-column {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-height: 220px;
  padding: 12px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-bg);
}
.column-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.column-head h3 { margin: 0; font-size: 14px; }
.count {
  min-width: 22px;
  padding: 1px 7px;
  border-radius: 999px;
  background: var(--color-neutral-bg);
  color: var(--color-text-muted);
  font-size: 12px;
  text-align: center;
}
.column-empty {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 18px 8px;
  border: 1px dashed var(--color-border);
  border-radius: var(--radius-sm);
  font-size: 12px;
  text-align: center;
}
.column-add {
  padding: 7px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text-muted);
  font: inherit;
  font-size: 12px;
}
@media (max-width: 760px) {
  .board-columns { grid-template-columns: 1fr; }
  .board-column { min-height: 140px; }
}
</style>
