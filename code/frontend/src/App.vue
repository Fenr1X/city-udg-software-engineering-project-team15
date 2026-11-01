<script setup lang="ts">
// 根组件:仅承载路由出口;页面在 src/pages/ 下组织
</script>

<template>
  <router-view :key="String($route.params.docId ?? '')" />
</template>
