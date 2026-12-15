<template>
  <UiModal :model-value="modelValue" :title="title" size="sm" @update:model-value="close">
    <div style="line-height: 1.8">{{ text }}</div>
    <div v-if="extra" class="ui-text--tertiary" style="margin-top: 8px; font-size: 12px">{{ extra }}</div>
    <template #footer>
      <button type="button" class="ui-btn ui-btn--default" @click="close">取消</button>
      <button type="button" class="ui-btn" :class="danger ? 'ui-btn--danger' : 'ui-btn--primary'" @click="ok">{{ okText }}</button>
    </template>
  </UiModal>
</template>

<script setup>
import UiModal from './UiModal.vue'

defineProps({
  modelValue: { type: Boolean, default: false },
  title: { type: String, default: '请确认' },
  text: { type: String, default: '' },
  extra: { type: String, default: '' },
  okText: { type: String, default: '确定' },
  danger: { type: Boolean, default: false }
})
const emit = defineEmits(['update:modelValue', 'confirm'])

function close() {
  emit('update:modelValue', false)
}
function ok() {
  emit('confirm')
  emit('update:modelValue', false)
}
</script>
