<script setup lang="ts">
import { useRoute } from 'vue-router'
import AppHeader from './components/AppHeader.vue'

// 根组件只做两件事:全局头部 + 路由出口(页面在 src/pages/ 下组织)。
// 头部本体在 components/AppHeader.vue;登录页(meta.bare)不显示全局头部。
const route = useRoute()
</script>

<template>
  <div class="app">
    <AppHeader v-if="!route.meta.bare" />
    <router-view />
  </div>
</template>
