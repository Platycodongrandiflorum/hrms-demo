<template>
  <div>
    <PageHead title="讲师库">
      <button type="button" class="ui-btn ui-btn--primary" @click="openCreate">＋ 新建讲师</button>
    </PageHead>

    <div class="ui-card">
      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>编码</th>
              <th>姓名</th>
              <th>类型</th>
              <th>可授课程</th>
              <th class="pv-num">课时费</th>
              <th class="pv-num">在用班期</th>
              <th>档期</th>
              <th style="text-align: right">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="i in store.instructors" :key="i.id">
              <td class="pv-strong">{{ i.id }}</td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ i.name }}</div>
                  <div class="pv-cell__sub pv-num">{{ i.phone }}</div>
                </div>
              </td>
              <td><UiTag :text="i.type" :type="i.type === '内部' ? 'primary' : 'default'" /></td>
              <td>{{ courseNames(i) }}</td>
              <td class="pv-num">{{ i.type === '内部' ? `内部（${i.rate || 0}）` : `${money(i.rate)}/课时` }}</td>
              <td class="pv-num">{{ store.classCountOfInstructor(i.id) }}</td>
              <td>
                <span v-if="nextClass(i)" style="color: #d46b08">{{ nextClass(i).id }}（{{ nextClass(i).start }} · {{ nextClass(i).site }}）</span>
                <span v-else style="color: #8c8c8c">无冲突</span>
              </td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openEdit(i)">编辑</button>
                </div>
              </td>
            </tr>
            <tr v-if="!store.instructors.length"><td colspan="8" class="pv-empty-cell">暂无讲师</td></tr>
          </tbody>
        </table>
      </div>
    </div>

    <UiModal v-model="formOpen" :title="editing ? '编辑讲师' : '新建讲师'" size="lg">
      <div class="pv-form-grid">
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">姓名</span>
          <input v-model="form.name" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">类型</span>
          <select v-model="form.type" class="ui-select">
            <option>外聘</option><option>内部</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">课时费（元/课时）</span>
          <input v-model="form.rate" type="number" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">联系方式</span>
          <input v-model="form.phone" class="ui-input" placeholder="138****0000" />
        </label>
      </div>
      <div class="ui-field" style="margin-top: 14px">
        <span class="ui-field__label">可授课程</span>
        <div class="course-grid">
          <label v-for="c in store.courses" :key="c.id" class="ui-check">
            <input v-model="form.courses" type="checkbox" :value="c.id" />
            <span class="ui-check__box"></span>
            <span>{{ c.name }}</span>
          </label>
        </div>
      </div>
      <p v-if="err" class="ui-field__error" style="margin-top: 8px">{{ err }}</p>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="formOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submit">保存</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { useTrainingStore } from '@/stores/training'
import { money } from '../status'
import { toastOk } from '@/utils/toast'

const store = useTrainingStore()
const formOpen = ref(false)
const editing = ref(null)
const err = ref('')
const form = reactive({ name: '', type: '外聘', rate: 600, phone: '', courses: [] })

function courseNames(i) {
  return (i.courses || []).map((id) => store.courseById(id)?.name).filter(Boolean).join('、') || '—'
}
function nextClass(i) {
  return store.classes
    .filter((c) => c.instructorId === i.id && c.status === '报名中')
    .sort((a, b) => a.start.localeCompare(b.start))[0]
}

function openCreate() {
  editing.value = null
  Object.assign(form, { name: '', type: '外聘', rate: 600, phone: '', courses: [] })
  err.value = ''
  formOpen.value = true
}
function openEdit(i) {
  editing.value = i
  Object.assign(form, { name: i.name, type: i.type, rate: i.rate, phone: i.phone, courses: [...i.courses] })
  err.value = ''
  formOpen.value = true
}
function submit() {
  if (!form.name.trim()) {
    err.value = '请填写讲师姓名'
    return
  }
  const payload = { ...form, rate: Number(form.rate) || 0, courses: [...form.courses] }
  if (editing.value) store.updateInstructor(editing.value.id, payload)
  else store.addInstructor(payload)
  formOpen.value = false
  toastOk(editing.value ? '讲师信息已更新' : '讲师已创建')
}
</script>

<style scoped>
.course-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  margin-top: 8px;
}
</style>
