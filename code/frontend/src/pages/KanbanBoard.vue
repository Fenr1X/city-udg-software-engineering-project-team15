<script setup lang="ts">
import KanbanColumn from '../components/kanban/KanbanColumn.vue'

const columns = [
  {
    id: 'todo',
    title: 'To Do',
    cards: [
      { id: 'demo-1', title: '确认看板验收标准' },
      { id: 'demo-2', title: '整理测试场景' },
    ],
  },
  {
    id: 'in-progress',
    title: 'In Progress',
    cards: [{ id: 'demo-3', title: '检查卡片样式' }],
  },
  { id: 'done', title: 'Done', cards: [] },
]
</script>

<template>
  <main class="board-page">
    <div class="board-content">
      <header class="board-heading">
        <div>
          <p class="board-context">Team15 / Sprint 1</p>
          <h1>任务看板</h1>
          <p class="board-description">用三列快速查看任务所处阶段。</p>
        </div>
        <span class="demo-badge">示例数据 · 非真实进度</span>
      </header>

      <div class="board-grid">
        <KanbanColumn v-for="column in columns" :key="column.id" :column="column" />
      </div>
    </div>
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

.demo-badge {
  flex: none;
  padding: 10px 14px;
  border-radius: 7px;
  background: #35445b;
  color: #fff;
  font-size: 0.8rem;
}

.board-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;
  margin-top: 36px;
  padding-top: 36px;
  border-top: 1px solid #e3e0db;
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
