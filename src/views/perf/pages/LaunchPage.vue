<template>
  <div>
    <PageHead title="已发起考核">
      <button type="button" class="ui-btn ui-btn--primary" @click="openLaunch">+ 发起考核</button>
    </PageHead>

    <div class="pf-steps">
      <template v-for="(s, i) in PERF_STEPS" :key="s">
        <span v-if="i" class="pf-step__sep">→</span>
        <span class="pf-step" :class="{ 'is-on': i === 1 }">{{ i + 1 }}.{{ s }}</span>
      </template>
    </div>

    <div class="ui-card">
      <div class="pf-card-head">
        <h3>考核列表</h3>
        <div class="pf-card-head__act">
          <select v-model="statusFilter" class="ui-select" style="width: 130px">
            <option value="">全部阶段</option>
            <option v-for="s in stageOptions" :key="s" :value="s">{{ s }}</option>
          </select>
          <input v-model="kw" class="ui-input" style="width: 200px" placeholder="搜索考评表 / 周期" />
          <span class="pf-card-head__count">共 <b>{{ filtered.length }}</b> 场</span>
        </div>
      </div>
      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr><th>考核名称</th><th>周期</th><th>考核时间</th><th>被考核人数</th><th>指标确认超时时限</th><th>当前阶段</th><th>发起时间</th><th>操作</th></tr>
          </thead>
          <tbody>
            <tr v-for="a in pageRows" :key="a.id">
              <td class="pv-strong">{{ a.form }}</td>
              <td>{{ a.cycle }}</td>
              <td class="pv-num">{{ a.range }}</td>
              <td class="pv-num">{{ a.total }} 人</td>
              <td>{{ a.timeout }} 天</td>
              <td><UiTag :text="a.status" /></td>
              <td class="pv-num">{{ a.launch }}</td>
              <td><button type="button" class="ui-btn ui-btn--link" @click="openDetail(a)">查看明细</button></td>
            </tr>
            <tr v-if="!pageRows.length"><td colspan="8" class="pv-empty-cell">暂无匹配的考核</td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <!-- 发起考核 -->
    <UiModal v-model="launchModal" title="发起考核" size="lg">
      <div class="ui-alert ui-alert--info" style="margin-bottom: 12px">
        <span class="ui-alert__icon">i</span>
        <span>只能选择「生效」状态的考评表；同一考评表在流程结束前不可重复发起。发起后进入「指标确认」阶段，员工超时未确认将自动通过。</span>
      </div>
      <div class="pv-form-grid">
        <div class="ui-field" style="grid-column: 1 / -1">
          <div class="ui-field__label ui-field__label--required">考评表</div>
          <select v-model="form.form" class="ui-select" @change="onFormChange">
            <option v-for="f in activeForms" :key="f.id" :value="f.name">
              {{ f.name }}（{{ f.cycle }} · 满分 {{ f.full }} 分 · {{ f.mode }} · {{ f.peopleCount || peopleOfForm(f) }} 人）
            </option>
          </select>
          <div v-if="selectedForm" class="pf-rule-note" style="margin: 8px 0 0">
            考核区间：{{ selectedForm.range || (selectedForm.start + ' ~ ' + selectedForm.end) }}；被考核对象：{{ peopleText(selectedForm) }}；
            算分规则：{{ selectedForm.mode }}，权重合计 {{ weightSum(selectedForm) }}%。
            <button type="button" class="ui-btn ui-btn--link" style="margin-left: 6px" @click="preview = selectedForm">查看考评表预览</button>
          </div>
        </div>
        <div class="ui-field">
          <div class="ui-field__label ui-field__label--required">考核周期</div>
          <input v-model="form.cycle" class="ui-input" placeholder="如 2026年12月" />
        </div>
        <div class="ui-field">
          <div class="ui-field__label">被考核人数</div>
          <input v-model.number="form.total" type="number" class="ui-input" />
        </div>
        <div class="ui-field">
          <div class="ui-field__label">考核开始日</div>
          <input v-model="form.start" type="date" class="ui-input" />
        </div>
        <div class="ui-field">
          <div class="ui-field__label">考核结束日</div>
          <input v-model="form.end" type="date" class="ui-input" />
        </div>
        <div class="ui-field">
          <div class="ui-field__label ui-field__label--required">指标确认超时时限（天）</div>
          <input v-model.number="form.timeout" type="number" min="1" max="30" class="ui-input" />
          <div class="pf-row-sub">范围 1-30 天，超时后系统自动确认指标</div>
        </div>
      </div>
      <div v-if="launchError" class="ui-field__error" style="margin-top: 8px">{{ launchError }}</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="launchModal = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="launch">确认发起</button>
      </template>
    </UiModal>

    <!-- 考核明细 -->
    <UiModal v-model="detailModal" :title="detail ? `${detail.form} · ${detail.cycle}` : '考核明细'" size="lg">
      <template v-if="detail && detailForm">
        <div class="pf-detail-grid">
          <div class="ui-desc__item"><span class="ui-desc__label">考评表</span><span class="ui-desc__value">{{ detail.form }}</span></div>
          <div class="ui-desc__item"><span class="ui-desc__label">考核时间</span><span class="ui-desc__value">{{ detail.range }}</span></div>
          <div class="ui-desc__item"><span class="ui-desc__label">当前阶段</span><span class="ui-desc__value"><UiTag :text="detail.status" /></span></div>
          <div class="ui-desc__item"><span class="ui-desc__label">发起时间</span><span class="ui-desc__value">{{ detail.launch }}</span></div>
          <div class="ui-desc__item"><span class="ui-desc__label">被考核人数</span><span class="ui-desc__value">{{ detail.total }} 人</span></div>
          <div class="ui-desc__item"><span class="ui-desc__label">指标确认超时时限</span><span class="ui-desc__value">{{ detail.timeout }} 天</span></div>
        </div>
        <div class="pf-rule-note" style="margin: 4px 0 10px">
          被考核 {{ detail.total }} 人 · 指标确认超时时限 {{ detail.timeout }} 天自动通过 · 当前阶段：{{ detail.status }}
        </div>
        <div style="font-weight: 600; margin: 12px 0 8px">流程进度</div>
        <div class="pf-steps" style="margin-bottom: 0">
          <template v-for="(s, i) in PERF_STEPS.slice(1)" :key="s">
            <span v-if="i" class="pf-step__sep">→</span>
            <span class="pf-step" :class="{ 'is-on': s === detail.status }">{{ i + 1 }}.{{ s }}</span>
          </template>
        </div>
        <div style="font-weight: 600; margin: 16px 0 8px">被考核人任务完成情况</div>
        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead><tr><th>指标确认</th><th>自评</th><th>领导评分</th><th>分数确认</th></tr></thead>
            <tbody>
              <tr>
                <td>{{ detail.done }} / {{ detail.total }}</td>
                <td>{{ ['指标确认'].includes(detail.status) ? '—' : detail.done + ' / ' + detail.total }}</td>
                <td>{{ ['指标确认', '自评'].includes(detail.status) ? '—' : detail.done + ' / ' + detail.total }}</td>
                <td>{{ ['指标确认', '自评', '领导评分'].includes(detail.status) ? '—' : detail.done + ' / ' + detail.total }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div style="font-weight: 600; margin: 16px 0 8px">考评表预览</div>
        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead><tr><th style="width: 90px">维度</th><th style="width: 150px">指标名称</th><th>考核标准</th><th style="width: 70px">权重</th></tr></thead>
            <tbody>
              <template v-for="d in detailForm.dims" :key="d.name">
                <tr v-for="(it, idx) in d.items" :key="it.name">
                  <td v-if="idx === 0" class="pf-dim" :rowspan="d.items.length">{{ d.name }}</td>
                  <td class="pv-strong">{{ it.name }}</td>
                  <td class="pf-feedback-text">{{ it.std }}</td>
                  <td class="pv-num">{{ it.wt }}%</td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
        <div class="pf-rule-note">
          Σ权重 {{ weightSum(detailForm) }}% · 满分 {{ detailForm.full }} 分 · 算分规则：{{ detailForm.mode }}；被考核对象：{{ peopleText(detailForm) }}
        </div>
      </template>
      <template #footer>
        <button v-if="detail && detail.status !== '已归档'" type="button" class="ui-btn ui-btn--primary" @click="advance">去推进</button>
        <button type="button" class="ui-btn ui-btn--default" @click="detail = null">关闭</button>
      </template>
    </UiModal>

    <!-- 考评表预览（发起前） -->
    <UiModal v-model="previewModal" :title="preview ? `${preview.name} · 预览` : '考评表预览'" size="lg">
      <template v-if="preview">
        <div class="pf-detail-grid">
          <div class="ui-desc__item"><span class="ui-desc__label">考核周期</span><span class="ui-desc__value">{{ preview.cycle }}</span></div>
          <div class="ui-desc__item"><span class="ui-desc__label">考核区间</span><span class="ui-desc__value">{{ preview.range }}</span></div>
          <div class="ui-desc__item"><span class="ui-desc__label">满分 / 算分规则</span><span class="ui-desc__value">{{ preview.full }} 分 · {{ preview.mode }}</span></div>
          <div class="ui-desc__item"><span class="ui-desc__label">被考核对象</span><span class="ui-desc__value">{{ peopleText(preview) }}</span></div>
        </div>
        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead><tr><th style="width: 90px">维度</th><th style="width: 150px">指标名称</th><th>考核标准</th><th style="width: 70px">权重</th></tr></thead>
            <tbody>
              <template v-for="d in preview.dims" :key="d.name">
                <tr v-for="(it, idx) in d.items" :key="it.name">
                  <td v-if="idx === 0" class="pf-dim" :rowspan="d.items.length">{{ d.name }}</td>
                  <td class="pv-strong">{{ it.name }}</td>
                  <td class="pf-feedback-text">{{ it.std }}</td>
                  <td class="pv-num">{{ it.wt }}%</td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
        <div class="pf-rule-note">Σ权重 {{ weightSum(preview) }}% · 满分 {{ preview.full }} 分</div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--primary" @click="preview = null">关闭</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { PERF_STEPS, usePerfStore } from '@/stores/perf'
import { toastOk, toastWarn } from '@/utils/toast'

const perf = usePerfStore()
const kw = ref('')
const statusFilter = ref('')
const page = ref(1)
const size = ref(10)
const stageOptions = ['指标确认', '自评', '领导评分', '分数确认', '已归档']

const filtered = computed(() => {
  const k = kw.value.trim()
  return perf.assessments.filter((a) => (!statusFilter.value || a.status === statusFilter.value) && (!k || a.form.includes(k) || a.cycle.includes(k)))
})
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))
watch([kw, statusFilter], () => { page.value = 1 })

const activeForms = computed(() => perf.forms.filter((f) => f.status === '生效'))
const selectedForm = computed(() => perf.forms.find((f) => f.name === form.form))
const detailForm = computed(() => (detail.value ? perf.forms.find((f) => f.name === detail.value.form) : null))

function weightSum(f) {
  return (f.dims || []).reduce((s, d) => s + d.items.reduce((a, it) => a + Number(it.wt || 0), 0), 0)
}
function peopleOfForm(f) {
  const p = f.people || {}
  return (p.depts?.length || 0) * 3 + (p.names?.length || 0) || 10
}
function peopleText(f) {
  if (f.peopleNote) return f.peopleNote
  const p = f.people || {}
  if (p.type === 'names') return p.names?.length ? `${p.names.length} 人：${p.names.join('、')}` : '指定人员'
  if (p.depts?.length) return p.depts.join('、')
  return '全体员工'
}
function monthLabel(d) {
  const dt = new Date(d + 'T00:00:00')
  return `${dt.getFullYear()}年${dt.getMonth() + 1}月`
}

const launchModal = ref(false)
const launchError = ref('')
const form = reactive({ form: '', cycle: '', start: '2026-12-01', end: '2026-12-31', total: 26, timeout: 3 })
function applyForm(f) {
  if (!f) return
  form.form = f.name
  form.start = f.start || (f.range || '').slice(0, 10) || '2026-12-01'
  form.end = f.end || (f.range || '').slice(-10) || '2026-12-31'
  form.total = f.peopleCount || peopleOfForm(f)
  form.cycle = f.cycle === '月度' ? monthLabel(form.end) : `${f.cycle}考核`
}
function openLaunch() {
  launchError.value = ''
  form.start = '2026-12-01'
  form.end = '2026-12-31'
  form.timeout = 3
  applyForm(activeForms.value[0])
  launchModal.value = true
}
function onFormChange() {
  applyForm(selectedForm.value)
}
function launch() {
  launchError.value = ''
  const f = selectedForm.value
  if (!f) return toastWarn('请选择考评表')
  if (f.status !== '生效') return toastWarn('仅生效状态的考评表可以发起考核')
  if (!form.cycle.trim()) return (launchError.value = '请填写考核周期')
  if (!form.start || !form.end) return (launchError.value = '请选择考核开始日和结束日')
  if (form.start > form.end) return (launchError.value = '考核开始日不能晚于结束日')
  if (!form.timeout || form.timeout < 1 || form.timeout > 30) return (launchError.value = '指标确认超时时限需在 1-30 天之间')
  const dup = perf.assessments.find((a) => a.form === f.name && a.status !== '已归档')
  if (dup) return (launchError.value = `考评表「${f.name}」已有进行中的考核（${dup.cycle} · ${dup.status}），不能重复发起`)
  perf.launchAssessment({
    form: f.name, formId: f.id, cycle: form.cycle.trim(), start: form.start, end: form.end,
    range: `${form.start} ~ ${form.end}`, total: Number(form.total) || f.peopleCount || 0, timeout: Number(form.timeout)
  })
  launchModal.value = false
  toastOk('考核已发起，进入指标确认阶段')
}

const detail = ref(null)
const detailModal = computed({
  get: () => !!detail.value,
  set: (v) => { if (!v) detail.value = null }
})
function openDetail(a) {
  detail.value = a
}
function advance() {
  if (!detail.value) return
  perf.advanceAssessment(detail.value.id)
  toastOk(`已推进至「${detail.value.status}」`)
}

const preview = ref(null)
const previewModal = computed({
  get: () => !!preview.value,
  set: (v) => { if (!v) preview.value = null }
})
</script>
