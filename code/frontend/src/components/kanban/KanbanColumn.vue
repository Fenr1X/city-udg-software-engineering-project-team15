<script setup lang="ts">
import KanbanCard from './KanbanCard.vue'

defineProps<{
  column: { id: string; title: string; cards: { id: string; title: string }[] }
}>()
</script>

<template>
  <section class="kanban-column" :class="column.id" :aria-labelledby="`column-${column.id}`">
    <header>
      <h2 :id="`column-${column.id}`">{{ column.title }}</h2>
      <span class="count">{{ column.cards.length }}</span>
    </header>

    <ul v-if="column.cards.length" class="cards">
      <li v-for="card in column.cards" :key="card.id">
        <KanbanCard :card="card" />
      </li>
    </ul>
    <p v-else class="empty">暂无任务</p>
  </section>
</template>

<style scoped>
.kanban-column {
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
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.empty {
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
