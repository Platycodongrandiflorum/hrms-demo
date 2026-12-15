<template>
  <Teleport to="body">
    <div v-if="modelValue" class="pv-overlay" @mousedown.self="close">
      <div class="pv-modal" :class="widthClass">
        <div class="ui-modal">
          <div class="ui-modal__head">
            <span>{{ title }}</span>
            <button type="button" class="pv-iconbtn" @click="close">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>
            </button>
          </div>
          <div class="ui-modal__body pv-modal__body"><slot /></div>
          <div class="ui-modal__foot"><slot name="footer" /></div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  title: { type: String, default: '' },
  size: { type: String, default: '' }
})
const emit = defineEmits(['update:modelValue'])

const widthClass = computed(() =>
  props.size === 'lg' ? 'pv-modal--lg' : props.size === 'xl' ? 'pv-modal--xl' : props.size === '2xl' ? 'pv-modal--2xl' : ''
)

function close() {
  emit('update:modelValue', false)
}
</script>
