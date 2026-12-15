<template>
  <UiModal
    :model-value="modelValue"
    title="群设置"
    size="lg"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <template v-if="group">
      <div class="im-form">
        <label class="im-form__label">群名称</label>
        <input v-model="form.name" class="ui-input" maxlength="20" />
      </div>
      <div class="im-form">
        <label class="im-form__label">群公告</label>
        <textarea
          v-model="form.notice"
          class="ui-input im-textarea"
          rows="3"
          maxlength="120"
          placeholder="填写群公告，成员进入群聊时可见"
        ></textarea>
        <div class="im-muted im-form__counter">{{ form.notice.length }} / 120</div>
      </div>
      <div class="im-form">
        <label class="im-form__label">消息设置</label>
        <div class="im-switch-row">
          <div>
            <b>消息免打扰</b>
            <span>开启后新消息不提醒，未读数不计入消息总数</span>
          </div>
          <button
            type="button"
            class="im-switch"
            :class="{ 'is-on': form.muted }"
            @click="form.muted = !form.muted"
          ><span></span></button>
        </div>
        <div class="im-switch-row">
          <div>
            <b>置顶会话</b>
            <span>置顶后会话显示在消息列表顶部</span>
          </div>
          <button
            type="button"
            class="im-switch"
            :class="{ 'is-on': form.pinned }"
            @click="form.pinned = !form.pinned"
          ><span></span></button>
        </div>
      </div>

      <div v-if="iAmOwner" class="im-danger">
        <div>
          <b>解散群聊</b>
          <span>解散后群内消息与成员关系将被移除，不可恢复</span>
        </div>
        <button type="button" class="ui-btn ui-btn--danger" @click="disband">解散群聊</button>
      </div>
    </template>

    <template #footer>
      <button type="button" class="ui-btn ui-btn--default" @click="emit('update:modelValue', false)">取消</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="save">保存设置</button>
    </template>
  </UiModal>
</template>

<script setup>
import { computed, reactive, watch } from 'vue'
import { ElMessageBox } from 'element-plus'
import UiModal from '@/components/ui/UiModal.vue'
import { useImStore } from '@/stores/im'
import { toastOk, toastWarn } from '@/utils/toast'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  conversationId: { type: String, default: '' }
})
const emit = defineEmits(['update:modelValue', 'disbanded'])

const st = useImStore()
const group = computed(() => st.conversationById(props.conversationId))
const iAmOwner = computed(() => group.value?.ownerId === 'me')
const form = reactive({ name: '', notice: '', muted: false, pinned: false })

watch(
  () => props.modelValue,
  (open) => {
    if (!open) return
    const g = st.conversationById(props.conversationId)
    if (!g) return
    form.name = g.name
    form.notice = g.notice || ''
    form.muted = g.muted
    form.pinned = g.pinned
  }
)

function save() {
  if (!form.name.trim()) return toastWarn('群名称不能为空')
  if (!st.conversationById(props.conversationId)) return
  st.updateGroup(props.conversationId, {
    name: form.name.trim(),
    notice: form.notice.trim(),
    muted: form.muted,
    pinned: form.pinned
  })
  toastOk('群设置已保存')
  emit('update:modelValue', false)
}

async function disband() {
  try {
    await ElMessageBox.confirm('解散后群内消息与成员关系将被移除，是否继续？', '解散群聊', {
      type: 'warning',
      confirmButtonText: '解散',
      cancelButtonText: '取消'
    })
  } catch {
    return
  }
  st.removeConversation(props.conversationId)
  toastOk('群聊已解散')
  emit('update:modelValue', false)
  emit('disbanded', props.conversationId)
}
</script>
