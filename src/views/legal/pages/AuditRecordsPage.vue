<template>
  <div>
    <PageHead title="审核记录">
      <span class="ui-tag ui-tag--outline">近 30 天 {{ rows.length }} 条</span>
    </PageHead>

    <div class="stat-strip">
      <div class="ui-stat">
        <div class="ui-stat__title">已审核</div>
        <div class="ui-stat__value">{{ stats.done }}<span class="stat-unit">份</span></div>
        <div class="stat-hint">含通过与驳回</div>
      </div>
      <div class="ui-stat">
        <div class="ui-stat__title">审核通过</div>
        <div class="ui-stat__value stat-success">{{ stats.passed }}<span class="stat-unit">份</span></div>
        <div class="stat-hint">可发起签署</div>
      </div>
      <div class="ui-stat">
        <div class="ui-stat__title">审核驳回</div>
        <div class="ui-stat__value stat-danger">{{ stats.rejected }}<span class="stat-unit">份</span></div>
        <div class="stat-hint">待业务修改重提</div>
      </div>
      <div class="ui-stat">
        <div class="ui-stat__title">驳回率</div>
        <div class="ui-stat__value">{{ stats.rate }}<span class="stat-unit">%</span></div>
        <div class="stat-hint">条款质量参考</div>
      </div>
    </div>

    <div class="ui-card">
      <div class="ui-card__body" style="padding-bottom: var(--space-md)">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">客户名称</span>
              <input v-model="draft.kw" class="ui-input pv-filter__ctrl" placeholder="输入客户名称" @keyup.enter="apply" />
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">合同编号</span>
              <input v-model="draft.no" class="ui-input pv-filter__ctrl" placeholder="如 HT-2026-0019" @keyup.enter="apply" />
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">审核结论</span>
              <select v-model="draft.result" class="ui-select pv-filter__ctrl" @change="apply">
                <option value="">全部结论</option>
                <option value="已通过">已通过</option>
                <option value="已驳回">已驳回</option>
              </select>
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
          </div>
        </div>
      </div>

      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>合同编号 / 客户</th><th>审核结论</th><th class="pv-num">合同金额</th>
              <th>审核人 / 时间</th><th>审核意见</th><th style="width: 120px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in pageRows" :key="c.id">
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-num pv-strong">{{ c.no }}</div>
                  <div class="pv-cell__sub">{{ c.customer }}</div>
                </div>
              </td>
              <td>
                <UiTag :text="c.stage" />
                <div class="pv-cell__sub">{{ c.auditType }}</div>
              </td>
              <td class="pv-num">
                ￥{{ money(c.amount) }}
                <div class="pv-cell__sub">{{ c.business }}</div>
              </td>
              <td>
                {{ c.auditBy || '—' }}
                <div class="pv-cell__sub pv-num">{{ c.auditAt }}</div>
              </td>
              <td><div class="opinion-cell" :title="c.opinion">{{ c.opinion || '—' }}</div></td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link" @click="openRecord(c)">详情</button>
                  <button type="button" class="ui-btn ui-btn--link" @click="openDoc(c)">正文</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length"><td colspan="6"><div class="pv-empty-cell">没有符合条件的审核记录</div></td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <UiModal v-model="recordVisible" :title="`审核记录 · ${active?.no || ''}`" size="lg">
      <template v-if="active">
        <div class="ui-desc">
          <div class="ui-desc__item"><div class="ui-desc__label">审核结论</div><div class="ui-desc__value"><UiTag :text="active.stage" /></div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">审核类型</div><div class="ui-desc__value">{{ active.auditType }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">客户名称</div><div class="ui-desc__value">{{ active.customer }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">业务类型</div><div class="ui-desc__value">{{ active.business }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">合同金额</div><div class="ui-desc__value pv-num">￥{{ money(active.amount) }} 元 / 年</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">合同期限</div><div class="ui-desc__value pv-num">{{ active.start }} 至 {{ active.end }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">审核人</div><div class="ui-desc__value">{{ active.auditBy }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">审核时间</div><div class="ui-desc__value pv-num">{{ active.auditAt }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">提交人</div><div class="ui-desc__value">{{ active.submitter }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">提交时间</div><div class="ui-desc__value pv-num">{{ active.submittedAt }}</div></div>
        </div>
        <div class="sec-title">审核意见</div>
        <div class="opinion-box">{{ active.opinion || '—' }}</div>
        <div :class="['ui-alert', active.stage === '已驳回' ? 'ui-alert--warning' : 'ui-alert--success']" style="margin-top: 12px">
          {{ active.stage === '已驳回'
            ? '合同已退回商务侧修改，修改后会重新进入待审核，本次结论保留在审核记录中。'
            : '审核通过，合同已回到商务侧「待客户签署」，由商务按签署方式发起电子签或纸质签。' }}
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="recordVisible = false">关闭</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="viewDocFromRecord">查看合同正文</button>
      </template>
    </UiModal>

    <UiModal v-model="docVisible" :title="`${docContract?.no || ''} 合同正文`" size="xl">
      <template v-if="docContract">
        <div class="doc-sub">{{ docContract.customer }} · {{ docContract.auditType }} · {{ docContract.signSource }}</div>
        <ContractDoc :contract="docContract" />
      </template>
      <template #footer><button type="button" class="ui-btn ui-btn--primary" @click="docVisible = false">关闭</button></template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import PageHead from '@/components/ui/PageHead.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiTag from '@/components/ui/UiTag.vue'
import ContractDoc from '../components/ContractDoc.vue'
import { useLegalStore } from '@/stores/legal'

const store = useLegalStore()

function money(n) {
  return Number(n || 0).toLocaleString('zh-CN')
}

const rows = computed(() =>
  store.reviewed.slice().sort((a, b) => (a.auditAt < b.auditAt ? 1 : -1))
)

const draft = reactive({ kw: '', no: '', result: '' })
const applied = reactive({ kw: '', no: '', result: '' })
const page = ref(1)
const size = ref(10)

const filtered = computed(() =>
  rows.value.filter((c) => {
    if (applied.kw && !c.customer.includes(applied.kw.trim())) return false
    if (applied.no && !c.no.toLowerCase().includes(applied.no.trim().toLowerCase())) return false
    if (applied.result && c.stage !== applied.result) return false
    return true
  })
)
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

const stats = computed(() => {
  const passed = rows.value.filter((c) => c.stage === '已通过').length
  const rejected = rows.value.filter((c) => c.stage === '已驳回').length
  const done = rows.value.length
  return {
    done,
    passed,
    rejected,
    rate: done ? Math.round((rejected / done) * 100) : 0
  }
})

function apply() {
  Object.assign(applied, draft)
  page.value = 1
}
function reset() {
  Object.assign(draft, { kw: '', no: '', result: '' })
  apply()
}
watch([filtered, size], () => {
  const p = Math.max(1, Math.ceil(filtered.value.length / size.value))
  if (page.value > p) page.value = p
})

const recordVisible = ref(false)
const active = ref(null)
function openRecord(c) {
  active.value = c
  recordVisible.value = true
}

const docVisible = ref(false)
const docContract = ref(null)
function openDoc(c) {
  docContract.value = c
  docVisible.value = true
}
function viewDocFromRecord() {
  recordVisible.value = false
  docContract.value = active.value
  docVisible.value = true
}
</script>

<style scoped>
.stat-strip {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--space-md);
  margin-bottom: var(--space-md);
}
.stat-strip .ui-stat {
  padding: 16px;
  background: #fff;
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-card);
}
.stat-unit {
  margin-left: 4px;
  font-size: 12px;
  font-weight: 400;
  color: rgba(0, 0, 0, 0.45);
}
.stat-success {
  color: var(--palette-success-6);
}
.stat-danger {
  color: var(--palette-error-6);
}
.stat-hint {
  margin-top: 4px;
  font-size: 12px;
  color: rgba(0, 0, 0, 0.45);
}
.opinion-cell {
  max-width: 340px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: rgba(0, 0, 0, 0.6);
}
.sec-title {
  margin: 16px 0 8px;
  font-size: 13px;
  font-weight: 600;
}
.opinion-box {
  padding: 12px 14px;
  border-radius: 6px;
  background: var(--palette-neutral-1, #fafafa);
  font-size: 13px;
  line-height: 1.8;
}
.doc-sub {
  margin-bottom: 12px;
  font-size: 12px;
  color: rgba(0, 0, 0, 0.5);
}
.ui-alert--warning {
  background: var(--palette-warning-1);
  color: var(--palette-warning-7);
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 12px;
  line-height: 1.7;
}
.ui-alert--success {
  background: var(--palette-success-1);
  color: var(--palette-success-7);
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 12px;
  line-height: 1.7;
}
</style>
