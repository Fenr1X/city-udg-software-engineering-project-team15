<script setup lang="ts">
import { computed } from 'vue'
import {
  connectionState,
  dismissFeedback,
  feedbackState,
  type FeedbackKind,
} from '../../services/feedback'

// 全局提示层:右上角 toast + 底部断网/服务不可达横幅。
const KIND_LABEL: Record<FeedbackKind, string> = {
  error: '错误',
  warning: '警告',
  success: '成功',
  info: '提示',
}

const showConnectionBanner = computed(() => !connectionState.online || !connectionState.reachable)
const bannerTitle = computed(() =>
  connectionState.online ? '无法连接服务器' : '网络连接已断开',
)
const bannerText = computed(() =>
  connectionState.online
    ? '正在等待服务恢复，查询类请求会自动重试。'
    : '请检查网络连接，恢复后会自动重新加载。',
)
</script>

<template>
  <div class="feedback-layer">
    <div v-if="showConnectionBanner" class="connection-banner" role="alert">
      <span class="status-dot" :class="{ offline: !connectionState.online }" aria-hidden="true" />
      <div class="connection-text">
        <strong>{{ bannerTitle }}</strong>
        <span>{{ bannerText }}</span>
      </div>
    </div>

    <div class="toasts" aria-live="polite" aria-label="全局提示">
      <article
        v-for="item in feedbackState.items"
        :key="item.id"
        class="toast"
        :class="item.kind"
        role="status"
      >
        <span class="toast-kind">{{ KIND_LABEL[item.kind] }}</span>
        <div class="toast-body">
          <p class="toast-message">{{ item.message }}</p>
          <p v-if="item.detail" class="toast-detail">{{ item.detail }}</p>
        </div>
        <button
          type="button"
          class="toast-close"
          aria-label="关闭提示"
          title="关闭"
          @click="dismissFeedback(item.id)"
        >
          ×
        </button>
      </article>
    </div>
  </div>
</template>

<style scoped>
.feedback-layer { position: relative; z-index: 100; }
.toasts {
  position: fixed;
  top: 12px;
  right: 16px;
  z-index: 100;
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: min(380px, calc(100vw - 32px));
  pointer-events: none;
}
.toast {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 10px 10px 10px 12px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
  pointer-events: auto;
}
.toast.error { border-color: var(--color-danger-border); background: var(--color-danger-bg); color: var(--color-danger); }
.toast.warning { border-color: #fde68a; background: #fffbeb; color: #92400e; }
.toast.success { border-color: #bbf7d0; background: var(--color-mine-bg); color: var(--color-mine-text); }
.toast.info { border-color: #bfdbfe; background: var(--color-primary-weak); color: var(--color-primary-hover); }
.toast-kind {
  flex: none;
  padding: 1px 6px;
  border-radius: 999px;
  background: rgb(255 255 255 / 65%);
  font-size: 11px;
  font-weight: 700;
  line-height: 18px;
}
.toast-body { flex: 1; min-width: 0; }
.toast-message { margin: 0; font-size: 13px; font-weight: 600; word-break: break-word; }
.toast-detail { margin: 3px 0 0; font-size: 12px; opacity: .85; word-break: break-word; }
.toast-close {
  flex: none;
  width: 22px;
  height: 22px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: inherit;
  font-size: 16px;
  line-height: 1;
  cursor: pointer;
  opacity: .7;
}
.toast-close:hover { background: rgb(15 23 42 / 8%); opacity: 1; }
.connection-banner {
  position: fixed;
  left: 50%;
  bottom: 18px;
  z-index: 100;
  display: flex;
  align-items: center;
  gap: 10px;
  width: min(520px, calc(100vw - 32px));
  padding: 10px 14px;
  border: 1px solid #fde68a;
  border-radius: var(--radius-md);
  background: #fffbeb;
  color: #92400e;
  box-shadow: var(--shadow-card);
  transform: translateX(-50%);
}
.status-dot {
  flex: none;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: #d97706;
  box-shadow: 0 0 0 3px rgb(217 119 6 / 18%);
}
.status-dot.offline { background: var(--color-danger); box-shadow: 0 0 0 3px rgb(185 28 28 / 15%); }
.connection-text { display: flex; flex-direction: column; gap: 1px; font-size: 12px; }
.connection-text strong { font-size: 13px; }
@media (max-width: 640px) {
  .toasts { top: 8px; right: 8px; width: calc(100vw - 16px); }
  .connection-banner { bottom: 10px; width: calc(100vw - 16px); }
}
</style>
