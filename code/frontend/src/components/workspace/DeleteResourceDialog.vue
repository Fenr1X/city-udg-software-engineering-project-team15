<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { deleteDoc, DOC_TYPE_LABEL, type DocInfo } from '../../api/docs'
import { getApiErrorMessage } from '../../api/client'

const props = defineProps<{ doc: DocInfo }>()
const emit = defineEmits<{ close: []; deleted: [docId: string] }>()
const dialog = ref<HTMLDialogElement>()
const busy = ref(false)
const error = ref('')
const typeLabel = computed(() => DOC_TYPE_LABEL[props.doc.docType])

function close() {
  if (!busy.value) emit('close')
}

async function confirmDelete() {
  if (busy.value || props.doc.role !== 'owner') return
  busy.value = true
  error.value = ''
  try {
    await deleteDoc(props.doc.docId)
    emit('deleted', props.doc.docId)
  } catch (cause) {
    error.value = getApiErrorMessage(cause, '删除失败，请重试')
  } finally {
    busy.value = false
  }
}

onMounted(() => dialog.value?.showModal())
onBeforeUnmount(() => dialog.value?.close())
</script>

<template>
  <Teleport to="body">
    <dialog ref="dialog" class="delete-dialog" aria-labelledby="delete-resource-heading" @cancel.prevent="close">
      <form @submit.prevent="confirmDelete" :aria-busy="busy">
        <h2 id="delete-resource-heading">删除{{ typeLabel }}</h2>
        <p>确定删除{{ typeLabel }}“<strong>{{ doc.title }}</strong>”吗？</p>
        <p class="warning">删除后，所有成员都将无法访问，内容无法通过页面恢复。</p>
        <p v-if="error" class="error-box" role="alert">{{ error }}</p>
        <footer>
          <button type="button" class="btn-ghost" autofocus :disabled="busy" @click="close">取消</button>
          <button type="submit" class="btn danger" :disabled="busy || doc.role !== 'owner'">
            {{ busy ? '删除中…' : '确认删除' }}
          </button>
        </footer>
      </form>
    </dialog>
  </Teleport>
</template>

<style scoped>
.delete-dialog { width: min(440px, calc(100vw - 32px)); max-height: calc(100dvh - 32px); box-sizing: border-box; padding: 24px; border: 1px solid var(--color-border); border-radius: var(--radius-md); background: var(--color-surface); color: var(--color-text); }
.delete-dialog::backdrop { background: rgb(15 23 42 / 45%); }
h2 { margin: 0 0 16px; font-size: 20px; }
p { line-height: 1.7; overflow-wrap: anywhere; }
.warning { color: var(--color-danger); }
footer { display: flex; justify-content: flex-end; gap: 8px; margin-top: 20px; }
.danger { background: var(--color-danger); border-color: var(--color-danger); }
</style>
