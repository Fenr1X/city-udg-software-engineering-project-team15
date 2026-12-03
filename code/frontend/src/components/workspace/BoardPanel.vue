<script setup lang="ts">
import type { DocInfo } from '../../api/docs'
import KanbanBoard from '../../pages/KanbanBoard.vue'

defineProps<{ doc: DocInfo }>()
</script>

<template>
  <KanbanBoard :doc-id="doc.docId" :title="doc.title" :read-only="doc.role === 'viewer'" :ws-url="doc.wsUrl" />
</template>
