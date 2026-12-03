<script setup lang="ts">
import KanbanCard from './KanbanCard.vue'
import { onMounted, onBeforeUnmount, ref, watch } from 'vue'
import Sortable from 'sortablejs'
import type { BoardColumnView } from '../../collab/boardView'
import type { BoardCardValue } from '../../collab/boardYjs'

const props = defineProps<{
  column: BoardColumnView
  columns: BoardColumnView[]
  disabled: boolean
}>()
const emit = defineEmits<{
  move: [cardId: string, columnId: string, beforeId: string | null]
  dragging: [active: boolean]
  create: [columnId: string]
  edit: [card: BoardCardValue]
  delete: [card: BoardCardValue]
  renameColumn: [columnId: string]
  deleteColumn: [columnId: string]
}>()
const cardList = ref<HTMLElement>()
let sortable: Sortable | undefined
let originalNextSibling: ChildNode | null = null

onMounted(() => {
  sortable = new Sortable(cardList.value!, {
    group: 'kanban-cards',
    draggable: '[data-card-id]',
    handle: '.drag-handle',
    disabled: props.disabled,
    animation: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 150,
    forceFallback: true,
    fallbackOnBody: true,
    ghostClass: 'drag-placeholder',
    onStart(event) {
      originalNextSibling = event.item.nextSibling
      emit('dragging', true)
    },
    onEnd(event) {
      const cardId = event.item.dataset.cardId!
      const targetColumnId = event.to.dataset.columnId!
      const beforeCardId = (event.item.nextElementSibling as HTMLElement | null)?.dataset.cardId ?? null
      // 先恢复拖拽库移动的节点，再让 Vue 按共享数据更新页面。
      const restoreBefore = originalNextSibling?.parentNode === event.from ? originalNextSibling : null
      event.from.insertBefore(event.item, restoreBefore)
      emit('move', cardId, targetColumnId, beforeCardId)
      emit('dragging', false)
    },
  })
})
watch(() => props.disabled, disabled => sortable?.option('disabled', disabled))
onBeforeUnmount(() => sortable?.destroy())
</script>

<template>
  <section class="kanban-column" :class="column.id" :aria-labelledby="`column-${column.id}`">
    <header>
      <h2 :id="`column-${column.id}`">{{ column.title }}</h2>
      <span class="count">{{ column.cards.length }}</span>
    </header>
    <div class="column-actions">
      <button type="button" :disabled="disabled" :aria-label="`重命名列${column.title}`" @click="emit('renameColumn', column.id)">重命名</button>
      <button type="button" :disabled="disabled" :aria-label="`删除列${column.title}`" @click="emit('deleteColumn', column.id)">删除列</button>
    </div>

    <ul ref="cardList" class="cards" :data-column-id="column.id" :aria-label="`${column.title}任务`">
      <li v-for="(card, index) in column.cards" :key="card.id" :data-card-id="card.id">
        <KanbanCard :card="card" :disabled="disabled">
          <div class="card-actions">
            <button class="edit-card" type="button" :disabled="disabled" :aria-label="`编辑${card.title}`" @click="emit('edit', card)">编辑</button>
            <button class="delete-card" type="button" :disabled="disabled" :aria-label="`删除${card.title}`" @click="emit('delete', card)">删除</button>
          </div>
          <details class="move-menu">
            <summary :aria-label="`移动${card.title}`">移动</summary>
            <div class="move-actions">
              <button
                type="button"
                :disabled="disabled || index === 0"
                @click="emit('move', card.id, column.id, column.cards[index - 1].id)"
              >上移</button>
              <button
                type="button"
                :disabled="disabled || index === column.cards.length - 1"
                @click="emit('move', card.id, column.id, column.cards[index + 2]?.id ?? null)"
              >下移</button>
              <select
                :aria-label="`将${card.title}移动到列`"
                :value="column.id"
                :disabled="disabled"
                @change="emit('move', card.id, ($event.target as HTMLSelectElement).value, null)"
              >
                <option v-for="target in columns" :key="target.id" :value="target.id">{{ target.title }}</option>
              </select>
            </div>
          </details>
        </KanbanCard>
      </li>
    </ul>
    <p v-if="!column.cards.length" class="empty">暂无任务{{ disabled ? '' : ' · 添加或拖入卡片' }}</p>
    <button class="add-card" type="button" :disabled="disabled" :aria-label="`在${column.title}新增卡片`" @click="emit('create', column.id)">＋ 新增卡片</button>
  </section>
</template>

<style scoped>
.kanban-column {
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 548px;
  box-sizing: border-box;
  padding: 12px;
  border-radius: 14px;
  background: #e9ecef;
}

header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 54px;
  box-sizing: border-box;
  margin-bottom: 12px;
  padding: 12px 16px;
  border-radius: 10px;
  background: #e8e0d4;
}

h2 {
  margin: 0;
  color: #253247;
  font-size: 1rem;
}

h2::before {
  display: inline-block;
  width: 9px;
  height: 9px;
  margin-right: 10px;
  border-radius: 50%;
  background: #8996a3;
  content: '';
}

.in-progress h2::before {
  background: #b89162;
}

.in-progress :deep(.card-kind::before) {
  background: #b89162;
}

.count {
  min-width: 24px;
  padding: 2px 6px;
  border-radius: 999px;
  background: #f0f1f3;
  color: #566273;
  font-size: 0.8rem;
  text-align: center;
}

.cards {
  display: grid;
  flex: 1;
  align-content: start;
  gap: 12px;
  min-height: 160px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.column-actions { display: flex; gap: 8px; margin-bottom: 12px; }

.drag-placeholder {
  opacity: 0.3;
}
.move-menu {
  margin-top: 4px;
  color: #566273;
  font-size: 0.8rem;
}
summary {
  cursor: pointer;
  padding: 8px 0;
}
.move-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding-top: 8px;
}
button, select {
  min-height: 36px;
  padding: 6px 10px;
  border: 1px solid #c7cbd1;
  border-radius: 6px;
  background: white;
  color: #253247;
  font: inherit;
}
button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
button { cursor: pointer; }
.card-actions { display: flex; gap: 8px; margin-top: 16px; }
.card-actions button { flex: 1; }
.delete-card { color: #a53434; }
.add-card { flex: none; width: 100%; margin-top: 14px; border-style: dashed; background: #ffffff80; text-align: left; }
button:focus-visible, select:focus-visible, summary:focus-visible {
  outline: 2px solid #276b73;
  outline-offset: 3px;
}

.empty {
  position: absolute;
  top: 126px;
  right: 12px;
  left: 12px;
  pointer-events: none;
  display: grid;
  place-items: center;
  min-height: 148px;
  box-sizing: border-box;
  margin: 0;
  padding: 24px 12px;
  border: 1px dashed #c7cbd1;
  border-radius: 10px;
  background: #fff;
  color: #7a8491;
  text-align: center;
}
</style>
