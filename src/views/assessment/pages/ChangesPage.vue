<template>
  <div>
    <PageHead title="项目变更单">
      <button type="button" class="ui-btn ui-btn--default" @click="toastOk('变更单导出任务已生成')">导出</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="openCreate">新建变更单</button>
    </PageHead>

    <div class="ui-card" style="margin-bottom: 12px">
      <div class="ui-card__body" style="padding-bottom: 12px">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">项目</span>
              <select v-model="filters.project" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="apply">
                <option value="">全部</option>
                <option v-for="p in store.projects" :key="p.id" :value="p.id">{{ p.id }} · {{ p.name }}</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">类型</span>
              <select v-model="filters.type" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="apply">
                <option value="">全部</option>
                <option v-for="t in TYPES" :key="t" :value="t">{{ t }}</option>
              </select>
            </div>
            <input v-model="filters.kw" class="ui-input pv-filter__ctrl" style="width: 200px" placeholder="变更单号 / 原因" @keyup.enter="apply" />
          </div>
          <span class="pv-count">共 {{ filtered.length }} 条</span>
        </div>
      </div>
    </div>

    <div class="ui-card">
      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>变更单</th>
              <th>项目</th>
              <th>类型</th>
              <th>变更前</th>
              <th>变更后</th>
              <th>原因</th>
              <th>联动动作</th>
              <th>状态</th>
              <th style="text-align: right">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in pageRows" :key="c.id">
              <td class="pv-strong">{{ c.id }}</td>
              <td>{{ c.project }}</td>
              <td>{{ c.type }}</td>
              <td>{{ c.before }}</td>
              <td class="pv-strong">{{ c.after }}</td>
              <td>{{ c.reason }}</td>
              <td>{{ c.effect }}</td>
              <td><UiTag :text="c.state" :type="tagType(c.state)" /></td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openDetail(c)">详情</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length"><td colspan="9" class="pv-empty-cell">没有符合条件的变更单</td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <UiModal v-model="createOpen" title="新建变更单" size="lg">
      <div class="pv-form-grid">
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">项目</span>
          <select v-model="form.project" class="ui-select" @change="syncDefaults">
            <option v-for="p in store.projects.filter((x) => x.status !== '草稿')" :key="p.id" :value="p.id">{{ p.id }} · {{ p.name }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">变更类型</span>
          <select v-model="form.type" class="ui-select" @change="syncDefaults">
            <option v-for="t in TYPES" :key="t" :value="t">{{ t }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">变更前</span>
          <input v-model="form.before" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">变更后</span>
          <input v-model="form.after" class="ui-input" />
        </label>
        <label class="ui-field" style="grid-column: span 2">
          <span class="ui-field__label ui-field__label--required">变更原因</span>
          <input v-model="form.reason" class="ui-input" placeholder="如：客户追加校招岗位" />
        </label>
      </div>
      <p class="effect-line">联动动作：{{ effectText }}</p>
      <p v-if="err" class="ui-field__error">{{ err }}</p>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="createOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitCreate">提交变更</button>
      </template>
    </UiModal>

    <UiModal v-model="detailOpen" :title="current ? `变更单 ${current.id}` : '变更单详情'" size="lg">
      <template v-if="current">
        <div class="ui-desc pv-kv" style="margin-bottom: 16px">
          <div class="ui-desc__item"><div class="ui-desc__label">项目</div><div class="ui-desc__value">{{ current.project }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">类型 / 状态</div><div class="ui-desc__value">{{ current.type }} · {{ current.state }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">变更前</div><div class="ui-desc__value">{{ current.before }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">变更后</div><div class="ui-desc__value">{{ current.after }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">原因</div><div class="ui-desc__value">{{ current.reason }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">联动动作</div><div class="ui-desc__value">{{ current.effect }}</div></div>
        </div>
        <p class="detail-project" v-if="projectOfCurrent">
          当前项目：{{ projectOfCurrent.id }} · {{ projectOfCurrent.name }} · {{ projectOfCurrent.size }} 人 · {{ projectOfCurrent.start }} ~ {{ projectOfCurrent.end }}
        </p>
      </template>
      <template #footer><button type="button" class="ui-btn ui-btn--default" @click="detailOpen = false">关闭</button></template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { useAssessmentStore } from '@/stores/assessment'
import { tagType, todayStr } from '../status'
import { toastOk } from '@/utils/toast'

const store = useAssessmentStore()
const TYPES = ['加人', '减人', '延长', '换量表', '改口径']
const filters = reactive({ project: '', type: '', kw: '' })
const applied = reactive({ project: '', type: '', kw: '' })
const page = ref(1)
const size = ref(10)

const filtered = computed(() => {
  let list = store.changes.slice()
  if (applied.project) list = list.filter((c) => c.project === applied.project)
  if (applied.type) list = list.filter((c) => c.type === applied.type)
  if (applied.kw) {
    const k = applied.kw.toLowerCase()
    list = list.filter((c) => `${c.id} ${c.reason}`.toLowerCase().includes(k))
  }
  return list
})
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))
function apply() {
  Object.assign(applied, filters)
  page.value = 1
}

function addDays(dateStr, days) {
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return todayStr()
  d.setDate(d.getDate() + days)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const createOpen = ref(false)
const err = ref('')
const form = reactive({ project: 'AS-2026-001', type: '加人', before: '', after: '', reason: '' })
const projectObj = computed(() => store.projectById(form.project))
const delta = computed(() => {
  const a = Number(String(form.before).match(/\d+/)?.[0] || 0)
  const b = Number(String(form.after).match(/\d+/)?.[0] || 0)
  return Math.abs(b - a)
})
const effectText = computed(() => {
  if (form.type === '加人') return `预占 +${delta.value} 人次；发放链接续期`
  if (form.type === '减人') return `预占释放 ${delta.value} 人次`
  if (form.type === '延长') return '点数批次到期校验重跑'
  if (form.type === '换量表') return '按新量表重算单价'
  return '账单口径重算'
})
function syncDefaults() {
  const p = projectObj.value
  if (!p) return
  if (form.type === '加人') {
    form.before = `计划 ${p.size} 人`
    form.after = `计划 ${p.size + 10} 人`
  } else if (form.type === '减人') {
    form.before = `计划 ${p.size} 人`
    form.after = `计划 ${Math.max(0, p.size - 2)} 人`
  } else if (form.type === '延长') {
    form.before = `至 ${p.end}`
    form.after = `至 ${addDays(p.end, 20)}`
  } else if (form.type === '换量表') {
    form.before = p.scales.join('、') || '—'
    form.after = `${p.scales[0] || '新量表'}（替换）`
  } else {
    form.before = `${p.billingMode} · ${p.settleCycle}`
    form.after = `${p.billingMode === '按月' ? '一次性' : '按月'} · ${p.settleCycle}`
  }
}
function openCreate() {
  Object.assign(form, { project: store.projects.find((p) => p.status !== '草稿')?.id || '', type: '加人', before: '', after: '', reason: '' })
  syncDefaults()
  err.value = ''
  createOpen.value = true
}
function submitCreate() {
  if (!form.reason.trim()) {
    err.value = '请填写变更原因'
    return
  }
  store.addChange({ ...form, effect: effectText.value })
  const p = projectObj.value
  if (p) {
    if (form.type === '加人' || form.type === '减人') {
      const n = Number(String(form.after).match(/\d+/)?.[0] || 0)
      store.updateProject(p.id, { size: n })
    } else if (form.type === '延长') {
      const d = String(form.after).match(/\d{4}-\d{2}-\d{2}/)?.[0]
      if (d) store.updateProject(p.id, { end: d })
    }
  }
  createOpen.value = false
  toastOk('变更单已生效')
  page.value = 1
}

const detailOpen = ref(false)
const current = ref(null)
const projectOfCurrent = computed(() => (current.value ? store.projectById(current.value.project) : null))
function openDetail(c) {
  current.value = c
  detailOpen.value = true
}
</script>

<style scoped>
.pv-count {
  margin-left: auto;
  font-size: 13px;
  color: #8c8c8c;
}
.effect-line {
  margin: 12px 0 0;
  font-size: 12px;
  color: #595959;
}
.detail-project {
  margin: 0;
  padding: 8px 10px;
  background: #fafafa;
  border-radius: 4px;
  font-size: 12px;
  color: #595959;
}
</style>
