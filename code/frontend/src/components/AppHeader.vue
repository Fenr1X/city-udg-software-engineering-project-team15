<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { logout } from '../api/auth'
import { useAuthStore } from '../stores/auth'
import { useWorkspaceStore } from '../stores/workspace'

// 全局头部(自参考项目 App.vue 迁移):品牌 + 当前用户 + 登出。
// US-102:登出需让后端撤销会话,接口失败也不阻塞本地清理。
const router = useRouter()
const auth = useAuthStore()
const workspace = useWorkspaceStore()

const loggedIn = computed(() => auth.loggedIn)
const currentUser = computed(() => auth.userId || '-')

function goHome() {
  router.push('/')
}

function goLogin() {
  router.push('/login')
}

async function onLogout() {
  try {
    await logout()
  } catch {
    // 网络或接口异常不阻塞登出:本地会话照常清除
  }
  auth.clearAuth()
  // 登出后清空统一外壳的标签页,避免下一个账号看到上一个账号打开的资源
  workspace.closeAll()
  router.push('/login')
}
</script>

<template>
  <header class="app-header">
    <div class="inner">
      <router-link to="/" class="brand">DevCollab</router-link>
      <div class="right">
        <template v-if="loggedIn">
          <span class="user">当前用户:<b>{{ currentUser }}</b></span>
          <button type="button" class="btn-ghost" @click="goHome">文档和看板</button>
          <button type="button" class="btn" @click="onLogout">退出登录</button>
        </template>
        <template v-else>
          <span class="user">未登录</span>
          <button type="button" class="btn" @click="goLogin">去登录</button>
        </template>
      </div>
    </div>
  </header>
</template>

<style scoped>
.app-header {
  position: sticky;
  top: 0;
  z-index: 20;
  border-bottom: 1px solid var(--color-border);
  background: var(--color-surface);
}
.inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  max-width: 980px;
  margin: 0 auto;
  padding: 12px 20px;
}
.brand { font-size: 16px; font-weight: 700; color: var(--color-text); text-decoration: none; }
.brand:hover { color: var(--color-primary); }
.right { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.user { color: var(--color-text-muted); font-size: 13px; }
@media (max-width: 640px) {
  .inner { padding: 10px 12px; }
}
</style>
