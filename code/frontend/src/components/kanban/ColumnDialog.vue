<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { BoardColumnView } from '../../collab/boardView'

const props = defineProps<{
  mode: 'create' | 'rename' | 'delete'
  column?: BoardColumnView
  disabled: boolean
  missing: boolean
}>()
const emit = defineEmits<{ close: []; save: [title: string]; delete: [] }>()
const dialog = ref<HTMLDialogElement>()
const title = ref(props.column?.title ?? '')
const confirmed = ref(false)
const count = computed(() => props.column?.cards.length ?? 0)
const blocked = computed(() => props.disabled || props.missing)
const heading = computed(() => ({ create: '新增列', rename: '重命名列', delete: '删除列' })[props.mode])
watch(count, () => { confirmed.value = false })
function submit() {
  if (blocked.value) return
  if (props.mode === 'delete') {
    if (!count.value || confirmed.value) emit('delete')
  } else if (title.value.trim()) emit('save', title.value.trim())
}
onMounted(() => dialog.value?.showModal())
onBeforeUnmount(() => dialog.value?.close())
</script>

<template>
  <Teleport to="body">
    <dialog ref="dialog" class="column-dialog" aria-labelledby="column-dialog-heading" @cancel.prevent="emit('close')">
      <form @submit.prevent="submit">
        <h2 id="column-dialog-heading">{{ heading }}</h2>
        <p v-if="missing" role="alert">此列已被其他成员删除，请关闭弹窗。</p>
        <p v-else-if="disabled" role="alert">当前无法修改，请检查连接或权限。</p>
        <template v-if="mode === 'delete'">
          <p>删除“{{ column?.title }}”会同步给所有成员，无法撤销。</p>
          <label v-if="count" class="confirmation">
            <input v-model="confirmed" type="checkbox" :disabled="blocked" />
            同时删除此列中的 {{ count }} 张卡片（可先取消，将卡片移到其他列）
          </label>
        </template>
        <label v-else>列名称
          <input v-model="title" name="columnTitle" maxlength="80" required autofocus :disabled="blocked" />
        </label>
        <footer>
          <button type="button" @click="emit('close')">取消</button>
          <button type="submit" :disabled="blocked || (mode === 'delete' ? count > 0 && !confirmed : !title.trim())">
            {{ mode === 'delete' ? '确认删除列' : mode === 'create' ? '创建列' : '保存列名' }}
          </button>
        </footer>
      </form>
    </dialog>
  </Teleport>
</template>

<style scoped>
.column-dialog { width: min(480px, calc(100vw - 32px)); box-sizing: border-box; max-height: calc(100dvh - 32px); padding: 24px; border: 1px solid #c7cbd1; border-radius: 14px; color: #253247; }
.column-dialog::backdrop { background: #17223680; }
h2 { margin: 0 0 20px; }
label { display: grid; gap: 8px; }
input:not([type=checkbox]) { width: 100%; min-width: 0; box-sizing: border-box; padding: 10px; }
.confirmation { display: flex; align-items: start; line-height: 1.6; }
footer { display: flex; justify-content: end; gap: 12px; margin-top: 24px; }
button { min-height: 40px; padding: 8px 12px; cursor: pointer; }
button:disabled { opacity: .5; cursor: not-allowed; }
</style>
