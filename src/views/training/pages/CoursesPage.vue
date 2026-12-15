<template>
  <div>
    <PageHead title="课程库">
      <button type="button" class="ui-btn ui-btn--primary" @click="openCreate">＋ 新建课程</button>
    </PageHead>

    <div class="ui-card">
      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>编码</th>
              <th>课程名</th>
              <th>对应证书</th>
              <th class="pv-num">课时</th>
              <th>形式</th>
              <th>考核方式</th>
              <th class="pv-num">默认单价</th>
              <th>资质备案</th>
              <th class="pv-num">在用班期</th>
              <th style="text-align: right">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in store.courses" :key="c.id">
              <td class="pv-strong">{{ c.id }}</td>
              <td>{{ c.name }}</td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ certName(c.certCode) }}</div>
                  <div class="pv-cell__sub">{{ certSub(c.certCode) }}</div>
                </div>
              </td>
              <td class="pv-num">{{ c.hours }}</td>
              <td>{{ c.mode }}</td>
              <td>{{ c.assess }}</td>
              <td class="pv-num">{{ c.price ? money(c.price) : '免费' }}</td>
              <td>
                <UiTag :text="c.filing ? '需备案' : '不需要'" :type="c.filing ? 'warning' : 'default'" />
              </td>
              <td class="pv-num">{{ store.classCountOfCourse(c.id) }}</td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openEdit(c)">编辑</button>
                </div>
              </td>
            </tr>
            <tr v-if="!store.courses.length"><td colspan="10" class="pv-empty-cell">暂无课程</td></tr>
          </tbody>
        </table>
      </div>
    </div>

    <UiModal v-model="formOpen" :title="editing ? '编辑课程' : '新建课程'" size="lg">
      <div class="pv-form-grid">
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">课程名称</span>
          <input v-model="form.name" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">课时</span>
          <input v-model="form.hours" type="number" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">授课形式</span>
          <select v-model="form.mode" class="ui-select">
            <option>面授</option><option>实操</option><option>线上</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">考核方式</span>
          <select v-model="form.assess" class="ui-select">
            <option>仅理论</option><option>理论+实操</option><option>实操</option><option>免考</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">对应证书</span>
          <select v-model="form.certCode" class="ui-select">
            <option value="">不关联证书</option>
            <option v-for="t in store.certTypes" :key="t.code" :value="t.code">{{ t.name }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">默认单价（元/人）</span>
          <input v-model="form.price" type="number" class="ui-input" />
        </label>
        <label class="ui-check" style="margin-top: 22px">
          <input v-model="form.filing" type="checkbox" />
          <span class="ui-check__box"></span>
          <span>需资质备案</span>
        </label>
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
const form = reactive({ name: '', hours: 4, mode: '面授', assess: '仅理论', certCode: '', price: 0, filing: false })

function certName(code) {
  return store.certifyType(code)?.name || '—'
}
function certSub(code) {
  const t = store.certifyType(code)
  return t ? `${t.category} · 有效期 ${t.validMonths} 月` : '不关联证书'
}

function openCreate() {
  editing.value = null
  Object.assign(form, { name: '', hours: 4, mode: '面授', assess: '仅理论', certCode: '', price: 0, filing: false })
  err.value = ''
  formOpen.value = true
}
function openEdit(c) {
  editing.value = c
  Object.assign(form, { name: c.name, hours: c.hours, mode: c.mode, assess: c.assess, certCode: c.certCode, price: c.price, filing: c.filing })
  err.value = ''
  formOpen.value = true
}
function submit() {
  if (!form.name.trim()) {
    err.value = '请填写课程名称'
    return
  }
  const payload = { ...form, hours: Number(form.hours) || 0, price: Number(form.price) || 0 }
  if (editing.value) store.updateCourse(editing.value.id, payload)
  else store.addCourse(payload)
  formOpen.value = false
  toastOk(editing.value ? '课程已更新' : '课程已创建')
}
</script>
