<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { login, register } from '../api/auth'
import { getApiErrorMessage } from '../api/client'
import { useAuthStore } from '../stores/auth'
import { sanitizeRedirect } from '../utils/navigation'

// US-101 注册 + US-102 登录:单页双操作,注册成功自动登录。
// 注册长度校验与后端 RegisterRequest 保持一致。
const router = useRouter()
const route = useRoute()
const auth = useAuthStore()
// 401/路由守卫带过来的回跳地址(仅允许站内路径)
const redirectTarget = computed(() => sanitizeRedirect(route.query.redirect))

const userId = ref(auth.userId)
const password = ref('')
const submitting = ref(false)
const errorMessage = ref('')

const canLogin = computed(
  () => !submitting.value && userId.value.trim().length > 0 && password.value.length > 0,
)

function validateRegistration(): string {
  const username = userId.value.trim()
  if (!username) return '请输入账号，再点击“注册新账号”'
  if (username.length < 3 || username.length > 32) return '注册账号需要 3–32 位'
  if (!password.value.trim()) return '请输入密码，注册密码需要 6–64 位'
  if (password.value.length < 6 || password.value.length > 64) return '注册密码需要 6–64 位'
  return ''
}

async function onLogin() {
  if (!canLogin.value) return
  submitting.value = true
  errorMessage.value = ''
  try {
    const result = await login(userId.value.trim(), password.value)
    auth.setAuth(result.token, result.userId)
    router.push(redirectTarget.value)
  } catch (error) {
    errorMessage.value = getApiErrorMessage(error, '登录失败,请检查账号密码')
  } finally {
    submitting.value = false
  }
}

async function onRegister() {
  if (submitting.value) return
  errorMessage.value = validateRegistration()
  if (errorMessage.value) return
  submitting.value = true
  errorMessage.value = ''
  try {
    await register(userId.value.trim(), password.value)
    // 注册成功后自动登录,进入回跳页或列表页
    const result = await login(userId.value.trim(), password.value)
    auth.setAuth(result.token, result.userId)
    router.push(redirectTarget.value)
  } catch (error) {
    errorMessage.value = getApiErrorMessage(error, '注册失败')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <main class="auth-page">
    <section class="card auth-card">
      <h1 class="title">DevCollab</h1>
      <p class="muted intro">登录后创建文档与看板,与队友实时协作。</p>

      <form class="form" @submit.prevent="onLogin">
        <label class="field">
          <span>账号</span>
          <input
            v-model="userId"
            class="input"
            name="userId"
            autocomplete="username"
            placeholder="例如 alice"
          />
        </label>
        <label class="field">
          <span>密码</span>
          <input
            v-model="password"
            class="input"
            type="password"
            name="password"
            autocomplete="current-password"
            placeholder="注册时至少 6 位"
          />
        </label>

        <p v-if="errorMessage" class="error-box" role="alert">{{ errorMessage }}</p>

        <div class="actions">
          <button type="submit" class="btn" :disabled="!canLogin">
            {{ submitting ? '处理中…' : '登录' }}
          </button>
          <button type="button" class="btn-ghost" :disabled="submitting" @click="onRegister">
            注册新账号
          </button>
        </div>
        <p class="muted hint">新用户请先填写账号和密码，再点击“注册新账号”。账号 3–32 位，密码 6–64 位。</p>
      </form>
    </section>
  </main>
</template>

<style scoped>
.auth-page {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  padding: 24px 16px;
}
.auth-card {
  width: 100%;
  max-width: 420px;
  padding: 28px;
  box-shadow: var(--shadow-card);
}
.title { margin: 0 0 4px; font-size: 24px; }
.intro { margin: 0 0 18px; font-size: 14px; }
.form { display: flex; flex-direction: column; gap: 14px; }
.field { display: flex; flex-direction: column; gap: 6px; font-size: 13px; }
.field > span { color: var(--color-text-muted); }
.actions { display: flex; gap: 8px; }
.actions .btn, .actions .btn-ghost { flex: 1; }
.hint { margin: 0; font-size: 12px; }
</style>
