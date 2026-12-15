<template>
  <div>
    <PageHead title="绩效档案">
      <button type="button" class="ui-btn ui-btn--primary" @click="openExport">导出绩效成绩</button>
    </PageHead>

    <div class="pf-steps">
      <template v-for="(s, i) in PERF_STEPS" :key="s">
        <span v-if="i" class="pf-step__sep">→</span>
        <span class="pf-step" :class="{ 'is-on': i === 6 }">{{ i + 1 }}.{{ s }}</span>
      </template>
    </div>

    <div class="ui-card">
      <div class="pf-card-head">
        <h3>绩效档案</h3>
        <div class="pf-card-head__act">
          <select v-model="cycle" class="ui-select" style="width: 140px">
            <option value="">全部周期</option>
            <option v-for="c in cycles" :key="c" :value="c">{{ c }}</option>
          </select>
          <select v-model="dept" class="ui-select" style="width: 140px">
            <option value="">全部部门</option>
            <option v-for="d in depts" :key="d" :value="d">{{ d }}</option>
          </select>
          <input v-model="kw" class="ui-input" style="width: 190px" placeholder="姓名 / 工号" />
          <span class="pf-card-head__count">共 <b>{{ filtered.length }}</b> 条 · 已生成绩效结果 {{ filteredWithResult }} 条</span>
        </div>
      </div>
      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr><th>考核周期</th><th>考评表</th><th>被考核人</th><th>最终得分</th><th>归档日期</th><th>操作</th></tr>
          </thead>
          <tbody>
            <tr v-for="row in pageRows" :key="row.id">
              <td>
                <div class="pv-strong">{{ row.cycle }}</div>
                <div class="pf-row-sub">{{ row.type }}</div>
              </td>
              <td>
                <div>{{ row.form }}</div>
                <div class="pf-row-sub">评分人 {{ row.assessor }}</div>
              </td>
              <td>
                <div class="pv-strong">{{ row.name }}</div>
                <div class="pf-row-sub pv-num">{{ row.no }} · {{ row.dept }}</div>
              </td>
              <td>
                <span class="pv-strong pv-num">{{ row.score }}</span>
                <span class="pf-grade" :class="'pf-grade--' + row.grade" style="margin-left: 6px">{{ row.grade }}</span>
              </td>
              <td class="pv-num">{{ row.archiveTime }}</td>
              <td><button type="button" class="ui-btn ui-btn--link" @click="detail = row">查看明细</button></td>
            </tr>
            <tr v-if="!pageRows.length"><td colspan="6" class="pv-empty-cell">暂无匹配的绩效档案</td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <!-- 导出选择 -->
    <UiModal v-model="exportModal" title="导出绩效成绩" size="lg">
      <div class="ui-alert ui-alert--info" style="margin-bottom: 12px">
        <span class="ui-alert__icon">i</span>
        <span>按考核时间与考评表筛选后导出，导出内容为已归档的最终得分与等级，不含自评、上级评分明细。</span>
      </div>
      <div class="pv-form-grid">
        <div class="ui-field">
          <div class="ui-field__label ui-field__label--required">考核时间</div>
          <select v-model="exportCycle" class="ui-select">
            <option value="">请选择考核时间</option>
            <option v-for="c in cycles" :key="c" :value="c">{{ c }}</option>
          </select>
        </div>
        <div class="ui-field">
          <div class="ui-field__label ui-field__label--required">考评表名称</div>
          <select v-model="exportForm" class="ui-select">
            <option value="">请选择考评表</option>
            <option v-for="f in formOptions" :key="f" :value="f">{{ f }}</option>
          </select>
        </div>
      </div>
      <div class="pf-rule-note" style="margin: 10px 0 0">
        当前筛选可导出 <b>{{ exportRows.length }}</b> 条；导出字段：考核周期、考评表、工号、姓名、部门、最终得分、等级、绩效系数、评分人、归档日期。
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="exportModal = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="doExport">确认导出</button>
      </template>
    </UiModal>

    <!-- 档案明细 -->
    <UiModal v-model="detailModal" :title="detail ? `绩效档案 · ${detail.name}` : '绩效档案'" size="lg">
      <template v-if="detail">
        <div class="pf-archive-head">
          <div>
            <div class="pf-archive-name">
              {{ detail.name }}
              <span class="pf-grade" :class="'pf-grade--' + detail.grade">{{ detail.grade }}</span>
              <span class="pf-archive-sub">{{ detail.no }} · {{ detail.dept }}</span>
            </div>
            <div class="pf-row-sub">{{ detail.form }} · {{ detail.cycle }}（{{ detail.range }}）</div>
          </div>
          <div class="pf-archive-score">
            <span class="pf-archive-score__label">最终得分</span>
            <span class="pf-archive-score__val">{{ detail.score }}</span>
            <span class="pf-archive-score__coef">绩效系数 {{ Number(detail.coef).toFixed(2) }}</span>
          </div>
        </div>

        <div style="font-weight: 600; margin: 12px 0 8px">指标得分明细</div>
        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead>
              <tr><th style="width: 76px">维度</th><th style="width: 140px">指标名称</th><th>考核标准</th><th style="width: 62px">权重</th><th style="width: 64px">自评</th><th style="width: 76px">上级评分</th><th style="width: 84px">加权得分</th></tr>
            </thead>
            <tbody>
              <template v-for="d in detail.dims" :key="d.name">
                <tr v-for="(it, idx) in d.items" :key="d.name + it.name">
                  <td v-if="idx === 0" class="pf-dim" :rowspan="d.items.length">{{ d.name }}</td>
                  <td class="pv-strong">{{ it.name }}</td>
                  <td class="pf-feedback-text">{{ it.std }}</td>
                  <td class="pv-num">{{ it.wt }}%</td>
                  <td class="pv-num">{{ it.self }}</td>
                  <td class="pv-num">{{ it.leader }}</td>
                  <td class="pv-num pv-strong">{{ it.weighted }}</td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
        <div class="pf-rule-note">
          自评按流程权重 20%、上级评分按 80% 折算，加权得分 = 上级评分 × 权重；Σ权重 {{ detailWeight }}%，满分 100 分，最终得分 = Σ加权得分 = {{ detail.score }}。
          归档后数据只读，评分口径按归档时的规则版本 <b>{{ detail.ruleVer || 'v2026.3' }}</b> 快照保留。
        </div>

        <div class="pf-result-line">
          <template v-if="resultOf(detail)">
            <span>对应绩效结果：</span>
            <b class="pv-num">{{ resultOf(detail).id }}</b>
            <UiTag :text="resultOf(detail).status" />
            <span class="pf-row-sub">规则版本 {{ resultOf(detail).rule }} · 批次 {{ resultOf(detail).batch }}</span>
            <button type="button" class="ui-btn ui-btn--link" @click="goResult">查看结果</button>
          </template>
          <template v-else>
            <span class="pf-archive-warn">未找到对应的绩效结果记录：该档案为历史数据，仅保留归档快照，不影响后续规则计算。</span>
          </template>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--primary" @click="detail = null">关闭</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import PageHead from '@/components/ui/PageHead.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { PERF_STEPS, usePerfStore } from '@/stores/perf'
import { toastOk, toastWarn } from '@/utils/toast'
import { csvDownload } from '@/views/attendance/data'

const perf = usePerfStore()
const router = useRouter()
const cycle = ref('')
const dept = ref('')
const kw = ref('')
const page = ref(1)
const size = ref(10)

const cycles = computed(() => [...new Set(perf.archives.map((a) => a.cycle))])
const depts = computed(() => [...new Set(perf.archives.map((a) => a.dept))])
const formOptions = computed(() => [...new Set(perf.archives.map((a) => a.form))])
const filtered = computed(() => {
  const k = kw.value.trim()
  return perf.archives.filter((a) => (!cycle.value || a.cycle === cycle.value) && (!dept.value || a.dept === dept.value) && (!k || a.name.includes(k) || a.no.includes(k)))
})
const filteredWithResult = computed(() => filtered.value.filter((a) => resultOf(a)).length)
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))
watch([cycle, dept, kw], () => { page.value = 1 })

const detail = ref(null)
const detailModal = computed({ get: () => !!detail.value, set: (v) => { if (!v) detail.value = null } })
const detailWeight = computed(() => (detail.value?.dims || []).reduce((s, d) => s + d.items.reduce((a, it) => a + Number(it.wt || 0), 0), 0))

function resultOf(a) {
  return perf.results.find((r) => r.id === a.resultId) || perf.results.find((r) => r.no === a.no && r.period === a.cycle && r.score != null) || null
}
function goResult() {
  detail.value = null
  router.push('/m/perf/绩效结果')
}

const exportModal = ref(false)
const exportCycle = ref('')
const exportForm = ref('')
const exportRows = computed(() => perf.archives.filter((a) => a.cycle === exportCycle.value && a.form === exportForm.value))
function openExport() {
  exportCycle.value = cycles.value[0] || ''
  exportForm.value = formOptions.value[0] || ''
  exportModal.value = true
}
function doExport() {
  if (!exportCycle.value) return toastWarn('请选择考核时间')
  if (!exportForm.value) return toastWarn('请选择考评表名称')
  if (!exportRows.value.length) return toastWarn('当前筛选条件下没有可导出的绩效档案')
  const lines = ['考核周期,考评表,工号,姓名,部门,最终得分,等级,绩效系数,评分人,归档日期']
  exportRows.value.forEach((a) => lines.push([a.cycle, a.form, a.no, a.name, a.dept, a.score, a.grade, Number(a.coef).toFixed(2), a.assessor, a.archiveTime].join(',')))
  csvDownload(`绩效成绩_${exportCycle.value}_${exportForm.value}.csv`, lines)
  exportModal.value = false
  toastOk(`已导出 ${exportRows.value.length} 条绩效成绩`)
}
</script>

<style scoped>
.pf-archive-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 10px 14px;
  background: #fafafa;
  border-radius: 8px;
  margin-bottom: 8px;
}
.pf-archive-name { font-size: 16px; font-weight: 600; color: #1f1f1f; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.pf-archive-sub { font-size: 13px; font-weight: 400; color: #8c8c8c; }
.pf-archive-score { text-align: right; white-space: nowrap; }
.pf-archive-score__label { display: block; font-size: 12px; color: #8c8c8c; }
.pf-archive-score__val { font-size: 26px; font-weight: 700; color: #003eb3; line-height: 1.2; }
.pf-archive-score__coef { display: block; font-size: 12px; color: #595959; }
.pf-result-line {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 10px;
  padding: 10px 14px;
  background: #f6f8fb;
  border-radius: 6px;
  font-size: 13px;
}
.pf-archive-warn { color: #ad6800; }
</style>
