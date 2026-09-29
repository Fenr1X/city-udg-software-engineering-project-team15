<script setup lang="ts">
defineProps<{ card: { id: string; title: string } }>()
</script>

<template>
  <article class="kanban-card">
    <p class="card-kind">示例任务</p>
    <h3>{{ card.title }}</h3>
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
  margin: 0 0 12px;
  color: #697482;
  font-size: 0.75rem;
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
