<template>
  <UiModal :model-value="modelValue" title="选择企业员工" size="lg" @update:model-value="close">
    <div class="sv-emp-picker">
      <div class="sv-emp-picker__bar">
        <div class="sv-select-row" style="gap: 8px">
          <SurveyIcon name="search" />
          <input v-model="kw" class="ui-input" style="width: 220px" placeholder="搜索姓名 / 工号" />
        </div>
        <span class="sv-muted">已选 {{ draftIds.length }} 人</span>
      </div>

      <div class="sv-picker sv-picker--modal">
        <div class="sv-picker__dept">
          <button
            v-for="d in deptOptions"
            :key="d.name"
            type="button"
            class="sv-picker__dept-item"
            :class="{ 'is-on': dept === d.name }"
            @click="dept = d.name"
          >
            <span>{{ d.name }}</span>
            <em class="sv-num">{{ d.count }}</em>
          </button>
        </div>
        <div class="sv-picker__list">
          <label v-for="e in employees" :key="e.id" class="sv-picker__row" :class="{ 'is-picked': draftIds.includes(e.id) }">
            <span class="ui-check">
              <input type="checkbox" :checked="draftIds.includes(e.id)" @change="toggle(e.id)" />
              <span class="ui-check__box">
                <svg v-if="draftIds.includes(e.id)" viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 6.2l2.5 2.5L10 3" /></svg>
              </span>
            </span>
            <span class="sv-picker__name">{{ e.name }}</span>
            <span class="sv-picker__no sv-num">{{ e.no }}</span>
            <span class="sv-picker__meta">{{ e.dept }} · {{ e.position }}</span>
          </label>
          <div v-if="!employees.length" class="sv-emp-picker__empty">未找到匹配的员工</div>
        </div>
      </div>

      <div class="sv-emp-picker__foot">
        <span class="sv-muted">被选中的员工可在「我的问卷」中看到并填写该问卷</span>
        <button v-if="draftIds.length" type="button" class="ui-btn ui-btn--text ui-btn--sm" @click="draftIds = []">清空已选</button>
      </div>
    </div>
    <template #footer>
      <button type="button" class="ui-btn ui-btn--default" @click="close">取消</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="confirm">确认选择（{{ draftIds.length }}）</button>
    </template>
  </UiModal>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import UiModal from '@/components/ui/UiModal.vue'
import { usePeopleStore } from '@/stores/people'
import SurveyIcon from './SurveyIcon.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  selectedIds: { type: Array, default: () => [] }
})
const emit = defineEmits(['update:modelValue', 'confirm'])

const people = usePeopleStore()
const draftIds = ref([])
const dept = ref('全部部门')
const kw = ref('')

const deptOptions = computed(() => {
  const map = new Map()
  people.employees.forEach((e) => {
    map.set(e.dept, (map.get(e.dept) || 0) + 1)
  })
  return [
    { name: '全部部门', count: people.employees.length },
    ...Array.from(map.entries()).map(([name, count]) => ({ name, count }))
  ]
})

const employees = computed(() => {
  const k = kw.value.trim()
  return people.employees.filter((e) => {
    if (dept.value !== '全部部门' && e.dept !== dept.value) return false
    if (k && !e.name.includes(k) && !e.no.includes(k)) return false
    return true
  })
})

watch(
  () => props.modelValue,
  (v) => {
    if (v) {
      draftIds.value = [...props.selectedIds]
      dept.value = '全部部门'
      kw.value = ''
    }
  }
)

function toggle(id) {
  const i = draftIds.value.indexOf(id)
  if (i >= 0) draftIds.value.splice(i, 1)
  else draftIds.value.push(id)
}
function close() {
  emit('update:modelValue', false)
}
function confirm() {
  emit('confirm', [...draftIds.value])
  emit('update:modelValue', false)
}
</script>
