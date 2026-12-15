<template>
  <div>
    <PageHead title="绩效结果">
      <button type="button" class="ui-btn ui-btn--default" @click="recalc">按当前规则重算</button>
      <button type="button" class="ui-btn ui-btn--default" @click="toastOk('绩效结果已导出')">导出</button>
      <button type="button" class="ui-btn ui-btn--primary" :disabled="!selected.length" @click="publishSelected">
        批量发布{{ selected.length ? `（${selected.length}）` : '' }}
      </button>
    </PageHead>

    <div class="pf-steps">
      <template v-for="(s, i) in PERF_STEPS" :key="s">
        <span v-if="i" class="pf-step__sep">→</span>
        <span class="pf-step" :class="{ 'is-on': i === 6 }">{{ i + 1 }}.{{ s }}</span>
      </template>
    </div>

    <div v-if="unpublished" class="ui-alert ui-alert--warning" style="margin-bottom: 14px">
      <span class="ui-alert__icon">!</span>
      <span>本批次还有 <b>{{ unpublished }}</b> 条结果未发布，薪资侧按账期 2026-10 取数时取不到这批人的系数（按「取不到」策略处理）。</span>
    </div>

    <div class="ui-card">
      <div class="pf-filter-strip">
        <select v-model="batch" class="ui-select" style="width: 210px">
          <option value="PB-2026-09-M">2026年9月月度绩效</option>
        </select>
        <select v-model="dept" class="ui-select" style="width: 160px">
          <option value="">全部部门</option>
          <option v-for="d in depts" :key="d" :value="d">{{ d }}</option>
        </select>
        <select v-model="status" class="ui-select" style="width: 140px">
          <option value="">全部状态</option>
          <option>待发布</option><option>已发布</option><option>已冻结</option><option>无结果</option><option>已撤回</option>
        </select>
        <input v-model="kw" class="ui-input" style="width: 200px" placeholder="工号 / 姓名" />
        <div class="pf-table-toolbar__right">共 <b class="pv-strong">{{ filtered.length }}</b> 条 · 规则 v2026.3 · 计薪账期 2026-10</div>
      </div>

      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th style="width: 44px">
                <label class="ui-check">
                  <input type="checkbox" :checked="allChecked" @change="toggleAll" />
                  <span class="ui-check__box"></span>
                </label>
              </th>
              <th>工号</th><th>姓名</th><th>部门</th><th>得分 / 等级</th><th>系数</th><th>状态</th><th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in pageRows" :key="r.id">
              <td>
                <label class="ui-check">
                  <input type="checkbox" :checked="selected.includes(r.id)" :disabled="r.status !== '待发布'" @change="toggleOne(r.id)" />
                  <span class="ui-check__box"></span>
                </label>
              </td>
              <td class="pv-num">{{ r.no }}</td>
              <td class="pv-strong">{{ r.name }}</td>
              <td>{{ r.dept }}</td>
              <td>
                <template v-if="r.score != null">
                  <span class="pv-strong pv-num">{{ r.score }}</span>
                  <span class="pf-grade" :class="'pf-grade--' + r.grade" style="margin-left: 6px">{{ r.grade }}</span>
                </template>
                <span v-else class="pf-muted">不参与</span>
              </td>
              <td class="pv-num">{{ r.coef.toFixed(2) }}</td>
              <td><UiTag :text="r.status" /></td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link" @click="detail = r">查看</button>
                  <button v-if="r.status === '待发布'" type="button" class="ui-btn ui-btn--link" @click="publishOne(r)">发布</button>
                  <button v-if="r.status === '已发布'" type="button" class="ui-btn ui-btn--link" @click="withdraw(r)">撤回</button>
                  <span v-if="r.status === '已冻结'" class="pf-muted">已取数</span>
                  <span v-if="r.status === '无结果'" class="pf-muted">—</span>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length"><td colspan="8" class="pv-empty-cell">暂无匹配的绩效结果</td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <UiModal v-model="detailModal" :title="detail ? `绩效结果 · ${detail.name}` : '绩效结果'" size="lg">
      <template v-if="detail">
        <div class="pf-detail-grid">
          <div class="ui-desc__item"><span class="ui-desc__label">工号</span><span class="ui-desc__value pv-num">{{ detail.no }}</span></div>
          <div class="ui-desc__item"><span class="ui-desc__label">姓名</span><span class="ui-desc__value">{{ detail.name }}</span></div>
          <div class="ui-desc__item"><span class="ui-desc__label">部门</span><span class="ui-desc__value">{{ detail.dept }}</span></div>
          <div class="ui-desc__item"><span class="ui-desc__label">考核周期</span><span class="ui-desc__value">{{ detail.period }}</span></div>
          <div class="ui-desc__item"><span class="ui-desc__label">得分</span><span class="ui-desc__value">{{ detail.score ?? '不参与' }}</span></div>
          <div class="ui-desc__item"><span class="ui-desc__label">等级 / 系数</span><span class="ui-desc__value">{{ detail.grade }} / {{ detail.coef.toFixed(2) }}</span></div>
          <div class="ui-desc__item"><span class="ui-desc__label">规则版本</span><span class="ui-desc__value">{{ detail.rule }}</span></div>
          <div class="ui-desc__item"><span class="ui-desc__label">状态</span><span class="ui-desc__value">{{ detail.status }}</span></div>
        </div>
        <div v-if="detail.status === '无结果'" class="pf-rule-note" style="margin: 10px 0 0">该员工本周期不参与考核，结果不进入薪资取数。</div>
      </template>
      <template #footer>
        <button v-if="detail && detail.status === '已发布'" type="button" class="ui-btn ui-btn--default" @click="withdraw(detail)">撤回结果</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="detail = null">关闭</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { PERF_STEPS, usePerfStore } from '@/stores/perf'
import { toastOk } from '@/utils/toast'

const perf = usePerfStore()
const batch = ref('PB-2026-09-M')
const dept = ref('')
const status = ref('')
const kw = ref('')
const page = ref(1)
const size = ref(10)
const selected = ref([])

const depts = computed(() => [...new Set(perf.results.map((r) => r.dept))])
const filtered = computed(() => {
  const k = kw.value.trim()
  return perf.results.filter((r) => (!dept.value || r.dept === dept.value) && (!status.value || r.status === status.value) && (!k || r.no.includes(k) || r.name.includes(k)))
})
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))
const unpublished = computed(() => perf.results.filter((r) => r.status === '已撤回' || r.status === '待发布').length)
watch([dept, status, kw], () => { page.value = 1; selected.value = [] })

const allChecked = computed(() => pageRows.value.filter((r) => r.status === '待发布').length > 0 && pageRows.value.filter((r) => r.status === '待发布').every((r) => selected.value.includes(r.id)))
function toggleAll(e) {
  if (e.target.checked) {
    const ids = pageRows.value.filter((r) => r.status === '待发布').map((r) => r.id)
    selected.value = [...new Set([...selected.value, ...ids])]
  } else {
    const ids = pageRows.value.map((r) => r.id)
    selected.value = selected.value.filter((id) => !ids.includes(id))
  }
}
function toggleOne(id) {
  selected.value = selected.value.includes(id) ? selected.value.filter((x) => x !== id) : [...selected.value, id]
}

function recalc() {
  perf.recalcResults()
  toastOk('已按当前规则 v2026.3 重算全部结果')
}
function publishSelected() {
  perf.publishResults(selected.value)
  toastOk(`已发布 ${selected.value.length} 条绩效结果`)
  selected.value = []
}
function publishOne(r) {
  perf.publishResults([r.id])
  selected.value = selected.value.filter((id) => id !== r.id)
  toastOk(`已发布 ${r.name} 的绩效结果`)
}
function withdraw(r) {
  perf.withdrawResult(r.id)
  toastOk(`已撤回 ${r.name} 的绩效结果`)
}

const detail = ref(null)
const detailModal = computed({
  get: () => !!detail.value,
  set: (v) => { if (!v) detail.value = null }
})
</script>
