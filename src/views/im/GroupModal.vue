<template>
  <UiModal :model-value="modelValue" title="创建群聊" size="lg" @update:model-value="emit('update:modelValue', $event)">
    <div class="im-form">
      <label class="im-form__label">群名称</label>
      <input v-model="name" class="ui-input" maxlength="20" placeholder="请输入群名称" />
    </div>

    <div class="im-form">
      <div class="im-form__row">
        <label class="im-form__label">选择成员 <span class="im-muted">（至少 2 人）</span></label>
        <span class="im-selected-count">已选 {{ selected.length }} 人</span>
      </div>
      <div class="im-picker__filters">
        <input v-model="kw" class="ui-input im-picker__search" placeholder="搜索姓名 / 工号 / 岗位" />
        <select v-model="dept" class="ui-select im-picker__dept">
          <option value="">全部部门</option>
          <option v-for="d in deptOptions" :key="d" :value="d">{{ d }}</option>
        </select>
      </div>

      <div class="im-picker">
        <div v-if="!filtered.length" class="im-picker__empty">没有匹配的员工</div>
        <label
          v-for="p in filtered"
          :key="p.id"
          class="im-picker__item"
          :class="{ 'is-on': selected.includes(p.id), 'is-disabled': p.status === '离职' }"
        >
          <input
            type="checkbox"
            :checked="selected.includes(p.id)"
            :disabled="p.status === '离职'"
            @change="toggle(p)"
          />
          <span class="im-ava im-ava--s32" :class="gradOf(p.name)">{{ initialOf(p.name) }}</span>
          <span class="im-picker__info">
            <span class="im-picker__name">{{ p.name }}</span>
            <span class="im-picker__sub">{{ p.no }} · {{ p.dept }} · {{ p.position }}</span>
          </span>
          <span class="im-picker__check"></span>
        </label>
      </div>

      <div v-if="selected.length" class="im-selected">
        <span v-for="id in selected" :key="id" class="im-selected__tag">
          {{ nameOf(id) }}
          <button type="button" title="移除" @click="toggle(people.employeeById(id))">×</button>
        </span>
      </div>
    </div>

    <template #footer>
      <button type="button" class="ui-btn ui-btn--default" @click="emit('update:modelValue', false)">取消</button>
      <button type="button" class="ui-btn ui-btn--primary" :disabled="!canCreate" @click="create">创建群聊</button>
    </template>
  </UiModal>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import UiModal from '@/components/ui/UiModal.vue'
import { usePeopleStore } from '@/stores/people'
import { useImStore } from '@/stores/im'
import { toastOk, toastWarn } from '@/utils/toast'
import { gradOf, initialOf } from './avatar'

const props = defineProps({ modelValue: { type: Boolean, default: false } })
const emit = defineEmits(['update:modelValue', 'created'])

const people = usePeopleStore()
const st = useImStore()

const name = ref('')
const kw = ref('')
const dept = ref('')
const selected = ref([])

const deptOptions = computed(() => people.departments.filter((d) => d.name !== '总公司').map((d) => d.name))
const filtered = computed(() => {
  const q = kw.value.trim()
  return people.employees.filter((p) => {
    if (dept.value && p.dept !== dept.value) return false
    if (!q) return true
    return p.name.includes(q) || p.no.includes(q) || p.position.includes(q)
  })
})
const canCreate = computed(() => name.value.trim().length > 0 && selected.value.length >= 2)

watch(
  () => props.modelValue,
  (open) => {
    if (!open) return
    name.value = ''
    kw.value = ''
    dept.value = ''
    selected.value = []
  }
)

function nameOf(id) {
  return people.employeeById(id)?.name || ''
}
function toggle(p) {
  if (!p || p.status === '离职') return
  const i = selected.value.indexOf(p.id)
  if (i >= 0) selected.value.splice(i, 1)
  else selected.value.push(p.id)
}
function create() {
  if (!name.value.trim()) return toastWarn('请输入群名称')
  if (selected.value.length < 2) return toastWarn('请至少选择 2 位成员')
  const id = st.createGroup(name.value, selected.value)
  toastOk('群聊创建成功')
  emit('created', id)
  emit('update:modelValue', false)
}
</script>
