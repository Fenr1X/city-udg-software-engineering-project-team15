<script setup lang="ts">
import { nextTick, ref } from 'vue'
import type { ComponentPublicInstance } from 'vue'
import type { WorkspaceTab } from '../../stores/workspace'

// 统一外壳的多标签栏:文档/看板混合排列,支持点击/键盘切换与关闭。
const props = defineProps<{
  tabs: WorkspaceTab[]
  activeDocId: string
}>()

const emit = defineEmits<{
  select: [docId: string]
  close: [docId: string]
  openList: []
}>()

const tabRefs = ref<HTMLButtonElement[]>([])

function setTabRef(el: Element | ComponentPublicInstance | null, index: number) {
  if (el instanceof HTMLButtonElement) tabRefs.value[index] = el
}

function selectTab(docId: string) {
  if (docId !== props.activeDocId) emit('select', docId)
}

function onKeydown(event: KeyboardEvent, index: number) {
  const last = props.tabs.length - 1
  let target = -1
  if (event.key === 'ArrowRight') target = index === last ? 0 : index + 1
  else if (event.key === 'ArrowLeft') target = index === 0 ? last : index - 1
  else if (event.key === 'Home') target = 0
  else if (event.key === 'End') target = last
  if (target < 0) return
  event.preventDefault()
  const tab = props.tabs[target]
  emit('select', tab.docId)
  nextTick(() => tabRefs.value[target]?.focus())
}

function closeTab(docId: string) {
  emit('close', docId)
}
</script>

<template>
  <nav class="tabbar" aria-label="已打开的资源">
    <div class="tabs" role="tablist" aria-label="资源标签页">
      <div
        v-for="(tab, index) in tabs"
        :key="tab.docId"
        class="tab"
        :class="{ active: tab.docId === activeDocId }"
      >
        <button
          :ref="(el) => setTabRef(el, index)"
          type="button"
          role="tab"
          class="tab-main"
          :aria-selected="tab.docId === activeDocId"
          :tabindex="tab.docId === activeDocId ? 0 : -1"
          :title="`${tab.docType === 'doc' ? '文档' : '看板'}:${tab.title}`"
          @click="selectTab(tab.docId)"
          @keydown="onKeydown($event, index)"
          @auxclick.middle.prevent="closeTab(tab.docId)"
        >
          <span class="dot" :class="tab.docType" aria-hidden="true" />
          <span class="tab-title">{{ tab.title }}</span>
          <span class="tab-kind">{{ tab.docType === 'doc' ? '文档' : '看板' }}</span>
        </button>
        <button
          type="button"
          class="tab-close"
          :aria-label="`关闭 ${tab.title}`"
          title="关闭标签"
          @click.stop="closeTab(tab.docId)"
        >
          ×
        </button>
      </div>

      <p v-if="tabs.length === 0" class="empty muted">暂无打开的标签</p>
    </div>

    <button type="button" class="tab-new" title="回到列表打开更多资源" @click="$emit('openList')">
      ＋
    </button>
  </nav>
</template>

<style scoped>
.tabbar {
  display: flex;
  align-items: stretch;
  gap: 6px;
  max-width: 1100px;
  margin: 0 auto;
  padding: 0 20px;
  border-bottom: 1px solid var(--color-border);
}
.tabs { display: flex; align-items: flex-end; gap: 4px; min-width: 0; overflow-x: auto; scrollbar-width: thin; }
.tab {
  display: flex;
  align-items: center;
  flex: none;
  max-width: 240px;
  border: 1px solid transparent;
  border-bottom: none;
  border-radius: var(--radius-md) var(--radius-md) 0 0;
}
.tab:hover { background: var(--color-neutral-bg); }
.tab.active {
  border-color: var(--color-border);
  background: var(--color-surface);
}
.tab-main {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  padding: 9px 4px 9px 12px;
  border: none;
  background: transparent;
  color: var(--color-text-muted);
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}
.tab.active .tab-main { color: var(--color-text); font-weight: 600; }
.dot { width: 7px; height: 7px; border-radius: 50%; flex: none; }
.dot.doc { background: var(--color-primary); }
.dot.board { background: var(--color-accent); }
.tab-title { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.tab-kind { flex: none; color: var(--color-text-muted); font-size: 11px; font-weight: 400; }
.tab-close {
  flex: none;
  width: 24px;
  height: 24px;
  margin-right: 4px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: var(--color-text-muted);
  font-size: 16px;
  line-height: 1;
  cursor: pointer;
}
.tab-close:hover { background: var(--color-danger-bg); color: var(--color-danger); }
.tab-new {
  flex: none;
  align-self: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text-muted);
  font-size: 16px;
  line-height: 1;
  cursor: pointer;
}
.tab-new:hover { border-color: var(--color-primary); color: var(--color-primary); }
.empty { margin: 0; padding: 10px 2px; font-size: 12px; }
@media (max-width: 720px) {
  .tabbar { padding: 0 12px; }
  .tab { max-width: 190px; }
  .tab-kind { display: none; }
}
</style>
