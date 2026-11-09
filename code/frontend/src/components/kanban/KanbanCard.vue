<script setup lang="ts">
defineProps<{ card: { id: string; title: string }; disabled?: boolean }>()
</script>

<template>
  <article class="kanban-card">
    <div class="card-top">
      <p class="card-kind">示例任务</p>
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
</style>
