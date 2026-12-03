<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import type { BoardCardValue } from '../../collab/boardYjs'
import type { BoardColumnView, CardDraft } from '../../collab/boardView'

const props = defineProps<{
  mode: 'create' | 'edit' | 'delete'
  card?: BoardCardValue
  columnId: string
  columns: BoardColumnView[]
  disabled: boolean
  missing: boolean
  error: string
}>()
const emit = defineEmits<{
  close: []
  save: [draft: CardDraft]
  delete: []
}>()
const dialog = ref<HTMLDialogElement>()
const draft = reactive({
  title: props.card?.title ?? '',
  description: props.card?.description ?? '',
  assignee: props.card?.assignee ?? '',
  dueDate: props.card?.dueDate ?? '',
  columnId: props.columnId,
})
const heading = computed(() => ({ create: '新增卡片', edit: '编辑卡片', delete: '删除卡片' })[props.mode])
const blocked = computed(() => props.disabled || props.missing)
const invalidTitle = computed(() => !draft.title.trim())

function submit() {
  if (blocked.value) return
  if (props.mode === 'delete') { emit('delete'); return }
  if (invalidTitle.value) return
  emit('save', {
    ...draft,
    title: draft.title.trim(),
    assignee: draft.assignee.trim() || null,
    dueDate: draft.dueDate || null,
  })
}

onMounted(() => dialog.value?.showModal())
onBeforeUnmount(() => dialog.value?.close())
</script>

<template>
  <Teleport to="body">
    <dialog ref="dialog" class="card-dialog" aria-labelledby="card-dialog-title" @cancel.prevent="emit('close')">
      <form @submit.prevent="submit">
        <header>
          <div>
            <p class="eyebrow">{{ mode === 'delete' ? '确认操作' : '任务详情' }}</p>
            <h2 id="card-dialog-title">{{ heading }}</h2>
          </div>
          <button class="close" type="button" aria-label="关闭卡片弹窗" @click="emit('close')">×</button>
        </header>

        <div class="dialog-body">
          <p v-if="missing" class="notice" role="alert">这张卡片已被其他成员删除，请关闭弹窗。</p>
          <p v-else-if="disabled" class="notice" role="alert">当前无法修改，请等待连接恢复或检查编辑权限。未提交的内容仍保留在此弹窗中。</p>
          <p v-if="error" class="notice" role="alert">{{ error }}</p>

          <p v-if="mode === 'delete'" class="delete-description">
            确定删除“<strong>{{ card?.title }}</strong>”吗？删除会同步给所有成员，且无法撤销。
          </p>
          <fieldset v-else :disabled="blocked">
            <label class="field">
              <span>标题 <span class="required">必填</span></span>
              <input v-model="draft.title" name="title" autofocus required maxlength="120" placeholder="这张卡片要完成什么？" />
            </label>
            <label class="field">
              <span>描述</span>
              <textarea v-model="draft.description" name="description" rows="4" maxlength="2000" placeholder="补充任务背景、步骤或验收标准" />
            </label>
            <div class="field-row">
              <label class="field">
                <span>负责人</span>
                <input v-model="draft.assignee" name="assignee" maxlength="64" placeholder="填写姓名（可选）" />
              </label>
              <label class="field">
                <span>截止日期</span>
                <input v-model="draft.dueDate" name="dueDate" type="date" max="9999-12-31" />
              </label>
            </div>
            <label class="field">
              <span>所属列</span>
              <select v-model="draft.columnId" name="columnId" required>
                <option v-for="column in columns" :key="column.id" :value="column.id">{{ column.title }}</option>
              </select>
            </label>
            <p class="hint">保存后，其他成员将同步看到更新。负责人仅作任务标记。</p>
          </fieldset>
        </div>

        <footer>
          <button type="button" :autofocus="mode === 'delete'" @click="emit('close')">取消</button>
          <button class="submit" :class="{ danger: mode === 'delete' }" type="submit" :disabled="blocked || (mode !== 'delete' && invalidTitle)">
            {{ mode === 'delete' ? '确认删除' : mode === 'create' ? '创建卡片' : '保存修改' }}
          </button>
        </footer>
      </form>
    </dialog>
  </Teleport>
</template>

<style scoped>
.card-dialog { width: min(560px, calc(100vw - 32px)); max-height: calc(100dvh - 32px); box-sizing: border-box; padding: 0; border: 1px solid #dfe2e5; border-radius: 16px; background: #fff; color: #253247; box-shadow: 0 24px 80px #17223640; }
.card-dialog::backdrop { background: #17223680; }
header { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 22px 24px; border-bottom: 1px solid #e9ecef; }
.eyebrow { margin: 0 0 4px; color: #697482; font-size: 12px; }
h2 { margin: 0; font-size: 21px; }
.dialog-body { padding: 20px 24px; }
fieldset { display: grid; gap: 18px; min-width: 0; margin: 0; padding: 0; border: 0; }
.field { display: grid; gap: 7px; min-width: 0; font-size: 14px; }
.field-row { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.required { margin-left: 5px; color: #697482; font-size: 12px; font-weight: normal; }
input, textarea, select { box-sizing: border-box; width: 100%; min-width: 0; min-height: 40px; padding: 9px 11px; border: 1px solid #c7cbd1; border-radius: 7px; background: #fff; color: #253247; font: inherit; }
textarea { resize: vertical; max-height: 260px; }
.hint { margin: 0; color: #697482; font-size: 12px; line-height: 1.6; }
.notice { margin: 0 0 16px; padding: 12px; border-radius: 7px; background: #fff4dc; color: #83551b; font-size: 14px; }
.delete-description { margin: 0; line-height: 1.8; overflow-wrap: anywhere; }
footer { display: flex; justify-content: flex-end; gap: 10px; padding: 16px 24px; border-top: 1px solid #e9ecef; }
button { min-height: 40px; padding: 8px 16px; border: 1px solid #c7cbd1; border-radius: 7px; background: #fff; color: #253247; font: inherit; cursor: pointer; }
.close { padding: 0; width: 36px; min-height: 36px; border: 0; background: #f0f1f3; font-size: 24px; }
.submit { border-color: #276b73; background: #276b73; color: #fff; }
.danger { border-color: #b43232; background: #b43232; }
button:disabled { opacity: .5; cursor: not-allowed; }
button:focus-visible, input:focus-visible, textarea:focus-visible, select:focus-visible { outline: 2px solid #276b73; outline-offset: 3px; }
@media (max-width: 480px) { header, .dialog-body, footer { padding: 16px; } .field-row { grid-template-columns: 1fr; } }
</style>
