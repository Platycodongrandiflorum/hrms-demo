<template>
  <Teleport to="body">
    <div v-if="modelValue" class="pv-overlay sv-progress-overlay">
      <div class="pv-modal sv-progress-modal">
        <div class="ui-modal">
          <div class="ui-modal__head">
            <span>{{ title }}</span>
          </div>
          <div class="ui-modal__body pv-modal__body">
            <div class="sv-progress-row">
              <span>{{ sub }}</span>
              <b class="sv-num">{{ pct }}%</b>
            </div>
            <div class="ui-progress sv-progress-bar">
              <div class="ui-progress__bar" :style="{ width: pct + '%' }"></div>
            </div>
            <div v-if="help" class="sv-progress-help">{{ help }}</div>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { onBeforeUnmount, ref, watch } from 'vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  title: { type: String, default: '正在导出' },
  sub: { type: String, default: '答卷导出任务异步执行中' },
  help: { type: String, default: '' }
})
const emit = defineEmits(['update:modelValue', 'done'])

const pct = ref(0)
let timer = null
let doneTimer = null

function stop() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
  if (doneTimer) {
    clearTimeout(doneTimer)
    doneTimer = null
  }
}

function start() {
  stop()
  pct.value = 0
  timer = setInterval(() => {
    const inc = 12 + Math.floor(Math.random() * 14)
    if (pct.value + inc >= 100) {
      pct.value = 100
      clearInterval(timer)
      timer = null
      doneTimer = setTimeout(() => {
        doneTimer = null
        emit('update:modelValue', false)
        emit('done')
      }, 500)
    } else {
      pct.value += inc
    }
  }, 160)
}

watch(
  () => props.modelValue,
  (v) => {
    if (v) start()
    else stop()
  }
)

onBeforeUnmount(stop)
</script>
