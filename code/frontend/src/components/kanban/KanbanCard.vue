<script setup lang="ts">
import type { BoardCardValue } from '../../collab/boardYjs'

defineProps<{ card: BoardCardValue; disabled?: boolean }>()
</script>

<template>
  <article class="kanban-card">
    <div class="card-top">
      <p class="card-kind">{{ card.id.startsWith('demo-') ? '示例任务' : '任务' }}</p>
      <button
        class="drag-handle"
        type="button"
        tabindex="-1"
        :disabled="disabled"
        :aria-label="`拖动${card.title}`"
        title="拖动调整位置"
      >⠿</button>
    </div>
    <h3>{{ card.title }}</h3>
    <p v-if="card.description" class="card-description">{{ card.description }}</p>
    <RouterLink v-if="card.sourceDocId" class="card-source" :to="`/workspace/${encodeURIComponent(card.sourceDocId)}`">来源：{{ card.sourceTitle || card.sourceDocId }}</RouterLink>
    <dl v-if="card.assignee || card.dueDate" class="card-meta">
      <div v-if="card.assignee"><dt>负责人</dt><dd>{{ card.assignee }}</dd></div>
      <div v-if="card.dueDate"><dt>截止</dt><dd><time :datetime="card.dueDate">{{ card.dueDate }}</time></dd></div>
    </dl>
    <slot />
  </article>
</template>

<style scoped>
.kanban-card {
  min-height: 115px;
  box-sizing: border-box;
  padding: 18px;
  border: 1px solid #dfe2e5;
  border-radius: 10px;
  background: #fff;
}

.card-kind {
  margin: 0;
  color: #697482;
  font-size: 0.75rem;
}

.card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}
.drag-handle {
  min-width: 36px;
  min-height: 36px;
  border: 0;
  border-radius: 6px;
  background: #f0f1f3;
  color: #253247;
  font-size: 1.3rem;
  cursor: grab;
  touch-action: none;
}
.drag-handle:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.card-kind::before {
  display: inline-block;
  width: 7px;
  height: 7px;
  margin-right: 8px;
  border-radius: 50%;
  background: #8996a3;
  content: '';
}

h3 {
  margin: 0;
  color: #253247;
  font-size: 1rem;
  font-weight: 600;
  overflow-wrap: anywhere;
}
.card-description { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; white-space: pre-wrap; overflow-wrap: anywhere; margin: 10px 0 0; color: #566273; font-size: 13px; line-height: 1.6; }
.card-meta { display: flex; flex-wrap: wrap; gap: 8px 14px; margin: 12px 0 0; font-size: 12px; }
.card-meta div { display: flex; flex-wrap: wrap; gap: 5px; min-width: 0; }
.card-meta dt { color: #697482; }
.card-meta dd { margin: 0; overflow-wrap: anywhere; }
.card-source { display: block; margin-top: 8px; font-size: 12px; overflow-wrap: anywhere; }
</style>
