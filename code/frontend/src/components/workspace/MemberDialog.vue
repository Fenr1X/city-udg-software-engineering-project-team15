<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { DOC_ROLE_LABEL, listMembers, removeMember, setMember, type DocInfo, type DocMember } from '../../api/docs'
import { me } from '../../api/auth'
import { getApiErrorMessage } from '../../api/client'

const props = defineProps<{ doc: DocInfo }>()
const emit = defineEmits<{ close: [] }>()
const dialog = ref<HTMLDialogElement>()
const members = ref<DocMember[]>([])
const accountId = ref('')
const userId = ref('')
const role = ref<'editor' | 'viewer'>('viewer')
const busy = ref(false)
const error = ref('')
const message = ref('')
const pendingRemove = ref('')

async function refresh() { members.value = await listMembers(props.doc.docId) }
async function run(action: () => Promise<void>, success: string) {
  if (busy.value) return
  busy.value = true; error.value = ''; message.value = ''
  try { await action(); await refresh(); message.value = success }
  catch (cause) { error.value = getApiErrorMessage(cause, '成员操作失败，请重试') }
  finally { busy.value = false }
}
async function invite() {
  if (!/^[1-9]\d*$/.test(userId.value.trim()) || props.doc.role !== 'owner') return
  await run(async () => {
    await setMember(props.doc.docId, userId.value.trim(), role.value)
    userId.value = ''
  }, '成员权限已保存')
}
async function changeRole(member: DocMember, event: Event) {
  const select = event.target as HTMLSelectElement
  const next = select.value as 'editor' | 'viewer'
  select.value = member.role
  if (props.doc.role !== 'owner' || member.role === 'owner') return
  await run(() => setMember(props.doc.docId, String(member.userId), next), '角色已更新，对方需刷新资源以重新确认权限')
}
async function remove(member: DocMember) {
  if (props.doc.role !== 'owner' || member.role === 'owner') return
  await run(() => removeMember(props.doc.docId, String(member.userId)), '成员已移除')
  pendingRemove.value = ''
}
onMounted(async () => {
  dialog.value?.showModal()
  await run(async () => { accountId.value = (await me()).accountId }, '')
})
onBeforeUnmount(() => dialog.value?.close())
</script>

<template>
  <Teleport to="body">
    <dialog ref="dialog" class="member-dialog" aria-labelledby="member-heading" @cancel.prevent="emit('close')">
      <header><h2 id="member-heading">资源成员</h2><button type="button" @click="emit('close')">关闭</button></header>
      <p v-if="accountId">我的账号 ID：<strong data-account-id>{{ accountId }}</strong>。可将此 ID 告知资源所有者以加入协作。</p>
      <p v-if="error" role="alert">{{ error }}</p>
      <p v-if="message" role="status">{{ message }}</p>
      <p v-if="busy" aria-live="polite">正在处理…</p>
      <ul>
        <li v-for="member in members" :key="member.userId" :data-member-id="member.userId">
          <div><strong>{{ member.username }}</strong> <span>（ID {{ member.userId }}）</span></div>
          <template v-if="doc.role === 'owner' && member.role !== 'owner'">
            <select :value="member.role" :disabled="busy" :aria-label="`${member.username}的角色`" @change="changeRole(member, $event)">
              <option value="viewer">只读</option><option value="editor">可编辑</option>
            </select>
            <template v-if="pendingRemove === String(member.userId)">
              <span>确认移除此成员？</span>
              <button type="button" :disabled="busy" @click="remove(member)">确认移除</button>
              <button type="button" :disabled="busy" @click="pendingRemove = ''">取消移除</button>
            </template>
            <button v-else type="button" :disabled="busy" :aria-label="`移除${member.username}`" @click="pendingRemove = String(member.userId)">移除</button>
          </template>
          <span v-else>{{ DOC_ROLE_LABEL[member.role] }}</span>
        </li>
      </ul>
      <form v-if="doc.role === 'owner'" @submit.prevent="invite">
        <h3>添加成员 / 更新角色</h3>
        <label>对方账号 ID<input v-model="userId" name="memberId" inputmode="numeric" pattern="[1-9][0-9]*" required :disabled="busy" /></label>
        <label>权限<select v-model="role" name="memberRole" :disabled="busy"><option value="viewer">只读</option><option value="editor">可编辑</option></select></label>
        <button type="submit" :disabled="busy || !/^[1-9]\d*$/.test(userId.trim())">保存成员</button>
      </form>
      <p v-else>只有资源所有者可以添加、移除成员或修改角色。</p>
    </dialog>
  </Teleport>
</template>

<style scoped>
.member-dialog { width: min(620px, calc(100vw - 32px)); max-height: calc(100dvh - 32px); box-sizing: border-box; border: 1px solid #c7cbd1; border-radius: 14px; padding: 24px; color: #253247; }
.member-dialog::backdrop { background: #17223680; }
header, li, form { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; }
header { justify-content: space-between; }
h2 { margin: 0; }
p { line-height: 1.6; overflow-wrap: anywhere; }
ul { list-style: none; padding: 0; }
li { padding: 14px 0; border-bottom: 1px solid #e0e3e6; }
li > div { flex: 1 1 200px; overflow-wrap: anywhere; }
form { align-items: end; }
h3 { width: 100%; }
label { display: grid; gap: 8px; flex: 1 1 160px; }
input, select, button { max-width: 100%; box-sizing: border-box; min-height: 40px; padding: 8px 10px; font: inherit; }
input { min-width: 0; width: 100%; }
button { cursor: pointer; }
button:disabled { opacity: .5; cursor: not-allowed; }
[role=alert] { padding: 12px; background: #fff4dc; color: #83551b; }
</style>
