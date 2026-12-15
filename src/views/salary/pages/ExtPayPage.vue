<template>
  <div>
    <PageHead title="外部计提导入">
      <button type="button" class="ui-btn ui-btn--primary" :disabled="!pendingList.length" @click="openBatch">全部导入（{{ pendingList.length }}）</button>
    </PageHead>

    <div class="ui-alert ui-alert--info" style="margin-bottom: 12px">
      <span class="ui-alert__icon">i</span>
      <span>招聘侧 PS- 计提单是给顾问与驻场人员的提成、补贴计提，不是付款。内部员工必须并入所属期工资表、随工资计税与发放；外部个人走劳务付款单，不进工资表。导入时按所属期生成 PR-YYYYMM-001 形式的凭证号，回写招聘侧用于配对。</span>
    </div>

    <div class="ui-card" style="margin-bottom: 12px">
      <div class="ui-card__body">
        <div class="ext-summary">
          <span>待导入 <b class="is-warn">{{ pendingList.length }}</b> 笔 合计 <b>￥{{ money(pendingAmount) }}</b></span>
          <span class="ext-divider">|</span>
          <span>已导入 <b>{{ importedList.length }}</b> 笔 合计 <b>￥{{ money(importedAmount) }}</b></span>
          <span class="ext-divider">|</span>
          <span>涉及人员 <b>{{ personCount }}</b> 人 · 来源 {{ sourcesText }}</span>
        </div>
      </div>
    </div>

    <div class="ui-card">
      <div class="ui-card__body" style="padding-bottom: 0">
        <div class="ext-head">
          <span style="font-weight: 600">计提单</span>
          <span class="ui-text--tertiary">来源：招聘结算 PS- 单 · 共 {{ sal.extPays.length }} 笔</span>
        </div>
      </div>
      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th style="width: 120px">来源单号</th>
              <th style="width: 160px">人员 / 薪资组</th>
              <th style="width: 170px">薪资项 / 依据</th>
              <th style="width: 90px">所属期</th>
              <th style="width: 110px" class="sal-num">应发</th>
              <th style="width: 90px" class="sal-num">预扣税</th>
              <th style="width: 150px">状态 / 凭证</th>
              <th style="width: 170px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in sal.extPays" :key="p.id">
              <td>
                <div class="pv-cell"><div class="pv-cell__main pv-num">{{ p.id }}</div><div class="pv-cell__sub">{{ p.src }}</div></div>
              </td>
              <td>
                <div class="pv-cell"><div class="pv-cell__main">{{ p.person }}</div><div class="pv-cell__sub">{{ p.empNo }} · {{ p.group }}</div></div>
              </td>
              <td>
                <div class="pv-cell"><div class="pv-cell__main">{{ p.item }}</div><div class="pv-cell__sub">{{ p.basis }}</div></div>
              </td>
              <td class="pv-num">{{ p.period }}</td>
              <td class="sal-num pv-strong">{{ money(p.amount) }}</td>
              <td class="sal-num">{{ money(p.tax) }}</td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main"><UiTag :text="p.status" :type="p.status === '已导入' ? 'success' : 'warning'" /></div>
                  <div class="pv-cell__sub pv-num">{{ p.status === '已导入' ? p.prNo : '未进算薪表' }}</div>
                </div>
              </td>
              <td>
                <div class="pv-ops">
                  <button v-if="p.status !== '已导入'" type="button" class="ui-btn ui-btn--link" @click="openSingle(p)">导入本期</button>
                  <span v-else class="ui-text--tertiary" style="font-size: 12px">已并入 {{ p.period }} 工资表</span>
                </div>
              </td>
            </tr>
            <tr v-if="!sal.extPays.length"><td colspan="8"><div class="pv-empty-cell">暂无外部计提单</div></td></tr>
          </tbody>
        </table>
      </div>
      <div class="pv-pager"><span class="pv-pager__total">共 {{ sal.extPays.length }} 条</span></div>
    </div>

    <!-- 单笔导入确认 -->
    <UiModal v-model="singleModal" title="导入外部计提单">
      <template v-if="singleTarget">
        <div class="sal-info-box">
          <span class="sal-info-box__icon">i</span>
          <span>导入后将生成凭证号并回写招聘侧；该笔计提并入 <b>{{ singleTarget.period }}</b> 工资表，由内部员工随工资计税发放。</span>
        </div>
        <div class="sal-detail-grid">
          <div class="sal-kv"><span class="sal-kv__label">来源单号</span><span class="sal-kv__value">{{ singleTarget.id }} · {{ singleTarget.src }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">人员</span><span class="sal-kv__value">{{ singleTarget.person }}（{{ singleTarget.empNo }}）</span></div>
          <div class="sal-kv"><span class="sal-kv__label">薪资组</span><span class="sal-kv__value">{{ singleTarget.group }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">所属期</span><span class="sal-kv__value">{{ singleTarget.period }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">薪资项</span><span class="sal-kv__value">{{ singleTarget.item }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">计提依据</span><span class="sal-kv__value">{{ singleTarget.basis }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">应发金额</span><span class="sal-kv__value pv-num">￥{{ money(singleTarget.amount) }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">预扣税</span><span class="sal-kv__value pv-num">￥{{ money(singleTarget.tax) }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">生成凭证号</span><span class="sal-kv__value pv-strong">{{ singlePrNo }}</span></div>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="singleModal = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="confirmSingle">确认导入</button>
      </template>
    </UiModal>

    <!-- 批量导入确认 -->
    <UiModal v-model="batchModal" title="全部导入外部计提单" size="lg">
      <div class="sal-info-box">
        <span class="sal-info-box__icon">i</span>
        <span>按所属期分别生成一个凭证号，同一所属期的多笔计提共用同一凭证号回写招聘侧，便于招聘侧按凭证号配对。</span>
      </div>
      <div v-for="g in batchGroups" :key="g.period" style="margin-bottom: 12px">
        <div class="sal-sub-title" style="margin-bottom: 4px">
          {{ g.period }} 工资表
          <small>{{ g.rows.length }} 笔 · 应发合计 ￥{{ money(g.amount) }}</small>
          <span class="sal-sub-title__extra">凭证号 <b class="sal-primary pv-num">{{ g.prNo }}</b></span>
        </div>
        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead><tr><th>来源单号</th><th>人员</th><th>薪资项</th><th class="sal-num">应发</th><th class="sal-num">预扣税</th></tr></thead>
            <tbody>
              <tr v-for="p in g.rows" :key="p.id">
                <td class="pv-num">{{ p.id }}</td>
                <td>{{ p.person }}<span class="ui-text--tertiary"> · {{ p.group }}</span></td>
                <td>{{ p.item }}</td>
                <td class="sal-num">{{ money(p.amount) }}</td>
                <td class="sal-num">{{ money(p.tax) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="batchModal = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="confirmBatch">确认导入（{{ pendingList.length }}）</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { usePeopleStore } from '@/stores/people'
import { useSalaryStore } from '@/stores/salary'
import { extNextNo } from '../seed'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { toastOk } from '@/utils/toast'

const people = usePeopleStore()
const sal = useSalaryStore()
onMounted(() => sal.ensureSeeded(people.employees))

const pendingList = computed(() => sal.extPays.filter((p) => p.status !== '已导入'))
const importedList = computed(() => sal.extPays.filter((p) => p.status === '已导入'))
const pendingAmount = computed(() => pendingList.value.reduce((n, p) => n + p.amount, 0))
const importedAmount = computed(() => importedList.value.reduce((n, p) => n + p.amount, 0))
const personCount = computed(() => new Set(sal.extPays.map((p) => p.empNo)).size)
const sourcesText = computed(() => [...new Set(sal.extPays.map((p) => p.src))].join(' / '))

function money(n) {
  return Number(n || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

const singleModal = ref(false)
const singleTarget = ref(null)
const singlePrNo = computed(() => (singleTarget.value ? extNextNo(sal.extPays, singleTarget.value.period) : ''))

function openSingle(p) {
  singleTarget.value = p
  singleModal.value = true
}
function confirmSingle() {
  const r = sal.importExtPay(singleTarget.value.id)
  singleModal.value = false
  if (r) toastOk(`计提单 ${r.id} 已导入 ${r.period} 工资表，凭证号 ${r.prNo}`)
}

const batchModal = ref(false)
const batchGroups = computed(() => {
  const map = {}
  pendingList.value.forEach((p) => { (map[p.period] = map[p.period] || []).push(p) })
  // 按所属期倒序生成预览凭证号：同所属期共用一个号
  const periods = Object.keys(map).sort().reverse()
  const sim = sal.extPays.map((x) => ({ ...x }))
  const out = []
  periods.forEach((period) => {
    const rows = map[period]
    const prNo = extNextNo(sim, period)
    rows.forEach((r) => {
      const t = sim.find((x) => x.id === r.id)
      if (t) t.prNo = prNo
    })
    out.push({ period, rows, amount: rows.reduce((s, r) => s + r.amount, 0), prNo })
  })
  return out.sort((a, b) => (a.period < b.period ? 1 : -1))
})

function openBatch() {
  if (!pendingList.value.length) return
  batchModal.value = true
}
function confirmBatch() {
  const ids = pendingList.value.map((p) => p.id)
  const res = sal.importExtPays(ids)
  batchModal.value = false
  if (res.count) {
    const nos = Object.values(res.map).join('、')
    toastOk(`已导入 ${res.count} 笔计提单，生成凭证号 ${nos}`)
  }
}
</script>

<style scoped>
.ext-summary { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; font-size: 13px; color: #595959; }
.ext-summary b { color: #1f1f1f; font-weight: 600; margin: 0 2px; }
.ext-summary b.is-warn { color: #d46b08; }
.ext-divider { color: #e8e8e8; }
.ext-head { display: flex; align-items: baseline; gap: 10px; padding-bottom: 8px; }
.ext-head .ui-text--tertiary { font-size: 12px; }
</style>
