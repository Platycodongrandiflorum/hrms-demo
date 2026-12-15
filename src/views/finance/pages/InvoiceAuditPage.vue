<template>
  <div>
    <PageHead title="开票申请">
      <button type="button" class="ui-btn ui-btn--default" @click="exportList">导出台账</button>
    </PageHead>

    <div class="stat-strip">
      <div class="ui-stat">
        <div class="ui-stat__title">待审核</div>
        <div class="ui-stat__value stat-warning">{{ stats.auditing }}<span class="stat-unit">笔</span></div>
      </div>
      <div class="ui-stat">
        <div class="ui-stat__title">待回填票号</div>
        <div class="ui-stat__value">{{ stats.filling }}<span class="stat-unit">笔</span></div>
      </div>
      <div class="ui-stat">
        <div class="ui-stat__title">已开票金额</div>
        <div class="ui-stat__value">{{ money(stats.issued) }}<span class="stat-unit">元</span></div>
      </div>
      <div class="ui-stat">
        <div class="ui-stat__title">已退票 / 驳回</div>
        <div class="ui-stat__value stat-danger">{{ stats.invalid }}<span class="stat-unit">笔</span></div>
      </div>
    </div>

    <div class="ui-card">
      <div class="ui-card__body" style="padding-bottom: 0">
        <div class="ui-tabs">
          <button
            v-for="t in TABS"
            :key="t.key"
            type="button"
            class="ui-tabs__tab"
            :aria-selected="tab === t.key ? 'true' : 'false'"
            @click="tab = t.key; page = 1"
          >
            {{ t.label }}<span class="tab-num">{{ countOf(t.key) }}</span>
          </button>
        </div>
      </div>

      <div class="ui-card__body" style="padding-bottom: var(--space-md)">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">申请单号 / 发票号 / 客户</span>
              <input v-model="draft.kw" class="ui-input pv-filter__ctrl" placeholder="输入关键词" @keyup.enter="apply" />
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">客户名称</span>
              <select v-model="draft.customerId" class="ui-select pv-filter__ctrl" @change="apply">
                <option value="">全部</option>
                <option v-for="c in finance.customers" :key="c.id" :value="c.id">{{ c.name }}</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">账单月份</span>
              <select v-model="draft.month" class="ui-select pv-filter__ctrl" @change="apply">
                <option value="">全部</option>
                <option v-for="m in MONTHS" :key="m" :value="m">{{ m }}</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">提交日期</span>
              <div class="pv-filter__ctrl date-range">
                <input v-model="draft.from" type="date" class="ui-input" @change="apply" />
                <span>至</span>
                <input v-model="draft.to" type="date" class="ui-input" @change="apply" />
              </div>
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
          </div>
        </div>
      </div>

      <div class="table-meta">
        <div class="table-meta__title">{{ tabLabel }}（{{ filtered.length }}）</div>
        <div class="table-meta__extra">当前页合计 {{ moneyC(pageAmount) }} · 审核通过后请及时回填票号</div>
      </div>

      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>开票申请号</th><th>公司名称</th><th>组合批号</th><th>账单年月</th><th>发票类型</th>
              <th class="pv-num">价税合计</th><th>开票状态</th><th>回款状态</th><th style="width: 190px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="v in pageRows" :key="v.no">
              <td>
                <button type="button" class="ui-btn ui-btn--link pv-num pv-strong" @click="openDetail(v)">{{ v.no }}</button>
                <div class="pv-cell__sub">{{ v.submitAt }} · {{ v.submitter }} 提交</div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-strong">{{ finance.customerById(v.customerId)?.name || '—' }}</div>
                  <div class="pv-cell__sub">{{ finance.customerById(v.customerId)?.contractNo }}</div>
                </div>
              </td>
              <td class="pv-num">{{ v.batchNo }}</td>
              <td class="pv-num">{{ v.month }}</td>
              <td>
                <div class="pv-cell__main">{{ v.type }}</div>
                <div class="pv-cell__sub">税率 {{ v.taxRate }}%</div>
              </td>
              <td class="pv-num">
                <div class="pv-strong">{{ money(v.amount) }}</div>
                <div class="pv-cell__sub">不含税 {{ money(finance.netOf(v)) }}</div>
              </td>
              <td>
                <UiTag :text="v.status" :type="statusType(v.status)" />
                <div v-if="v.invoiceNo" class="pv-cell__sub pv-num">票号 {{ v.invoiceNo }}</div>
                <div v-if="v.status === '已驳回' && v.rejectReason" class="pv-cell__sub text-danger">{{ v.rejectReason }}</div>
                <div v-if="v.status === '已退票' && v.refundReason" class="pv-cell__sub text-danger">{{ v.refundReason }}</div>
              </td>
              <td>
                <template v-if="v.status === '已开票'">
                  <UiTag :text="finance.paidStatus(v)" :type="paidType(v)" />
                  <div v-if="(v.paid || 0) > 0" class="pv-cell__sub pv-num">已回款 {{ money(v.paid) }}</div>
                </template>
                <span v-else class="muted">—</span>
              </td>
              <td>
                <div class="pv-ops">
                  <button v-if="v.status === '待审核'" type="button" class="ui-btn ui-btn--link" @click="openAudit(v)">审核</button>
                  <button v-if="v.status === '待回填票号'" type="button" class="ui-btn ui-btn--link" @click="openFill(v)">回填票号</button>
                  <button type="button" class="ui-btn ui-btn--link" @click="openDetail(v)">查看</button>
                  <button v-if="v.status === '已开票'" type="button" class="ui-btn ui-btn--link link-danger" @click="openRefund(v)">退票</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length">
              <td colspan="9">
                <div class="pv-empty-cell">
                  <div class="pv-cell__main">当前分类下没有开票申请</div>
                  <div class="pv-cell__sub">切换上方的状态分类查看其他申请</div>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <!-- 审核 -->
    <UiModal v-model="auditVisible" title="审核开票申请" size="lg">
      <template v-if="active">
        <div class="modal-sub">{{ active.no }} · {{ finance.customerById(active.customerId)?.name }}</div>
        <div class="audit-head">
          <div>
            <div class="audit-title">{{ finance.customerById(active.customerId)?.name }}</div>
            <div class="muted">{{ active.type }} · {{ active.month }} 账单 · 提交于 {{ active.submitAt }}</div>
          </div>
          <div class="audit-amount">
            <span>价税合计</span>
            <b>{{ moneyC(active.amount) }}</b>
          </div>
        </div>
        <div class="ui-desc">
          <div class="ui-desc__item"><div class="ui-desc__label">购买方</div><div class="ui-desc__value">{{ finance.customerById(active.customerId)?.name }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">纳税人识别号</div><div class="ui-desc__value pv-num">{{ active.taxNo }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">开票主体</div><div class="ui-desc__value">{{ finance.customerById(active.customerId)?.entity }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">合同编号</div><div class="ui-desc__value pv-num">{{ finance.customerById(active.customerId)?.contractNo }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">组合单号</div><div class="ui-desc__value pv-num">{{ active.batchNo }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">税率</div><div class="ui-desc__value pv-num">{{ active.taxRate }}%</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">提交人</div><div class="ui-desc__value">{{ active.submitter }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">不含税金额</div><div class="ui-desc__value pv-num">{{ money(finance.netOf(active)) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">税额</div><div class="ui-desc__value pv-num">{{ money(finance.taxOf(active)) }}</div></div>
        </div>
        <div class="sec-title">开票项目</div>
        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead><tr><th>开票项目</th><th class="pv-num">账单条数</th><th class="pv-num">税率</th><th class="pv-num">金额</th></tr></thead>
            <tbody>
              <tr v-for="g in active.groups" :key="g.taxItem">
                <td>{{ g.taxItem }}</td>
                <td class="pv-num">{{ g.count || 1 }}</td>
                <td class="pv-num">{{ g.rate ?? active.taxRate }}%</td>
                <td class="pv-num">{{ money(g.amount) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-if="active.remark" class="ui-alert ui-alert--info" style="margin-top: 12px">备注：{{ active.remark }}</div>
        <div class="ui-field" style="margin-top: 12px">
          <span class="ui-field__label">审核意见</span>
          <textarea
            v-model="auditNote"
            class="ui-textarea"
            rows="2"
            placeholder="通过可不填；驳回时请填写原因，客服按原因修改后重新提交"
          ></textarea>
        </div>
        <div class="check-list">
          <label class="ui-check"><input v-model="checks.customer" type="checkbox" /><span class="ui-check__box">✓</span><span>购买方名称、纳税人识别号与合同主体一致</span></label>
          <label class="ui-check"><input v-model="checks.amount" type="checkbox" /><span class="ui-check__box">✓</span><span>开票金额与实收账单组合单一致</span></label>
          <label class="ui-check"><input v-model="checks.item" type="checkbox" /><span class="ui-check__box">✓</span><span>开票项目与业务实质、税率匹配</span></label>
        </div>
        <div class="ui-alert ui-alert--info" style="margin-top: 12px">
          审核通过后进入「待回填票号」，开好票回填发票号码与开票日期即完成开票；驳回的申请会退回客服，需重新发起。
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="auditVisible = false">取消</button>
        <button type="button" class="ui-btn ui-btn--danger" @click="openReject">驳回</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="approve">审核通过</button>
      </template>
    </UiModal>

    <!-- 驳回 -->
    <UiModal v-model="rejectVisible" title="驳回开票申请">
      <div class="modal-sub">{{ active?.no }} · {{ finance.customerById(active?.customerId)?.name }}</div>
      <div class="ui-field">
        <span class="ui-field__label ui-field__label--required">驳回原因</span>
        <textarea v-model="rejectReason" class="ui-textarea" rows="3" placeholder="请填写驳回原因，将同步给申请人"></textarea>
      </div>
      <div class="ui-alert ui-alert--warning" style="margin-top: 12px">
        驳回后申请退回客服，客服按原因修改后需重新发起开票申请。
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="rejectVisible = false">取消</button>
        <button type="button" class="ui-btn ui-btn--danger" @click="confirmReject">确认驳回</button>
      </template>
    </UiModal>

    <!-- 回填票号 -->
    <UiModal v-model="fillVisible" title="回填发票号码">
      <div class="modal-sub">
        {{ active?.no }} · {{ finance.customerById(active?.customerId)?.name }} · {{ moneyC(active?.amount) }}
      </div>
      <div class="ui-field">
        <span class="ui-field__label ui-field__label--required">发票号码</span>
        <input v-model="fillForm.invoiceNo" class="ui-input" maxlength="20" placeholder="8-20 位数字，如 04512031" />
        <div class="ui-field__help">回填后该笔开票申请标记为已开票，客服可下载发票并等待回款</div>
      </div>
      <div class="ui-field" style="margin-top: 12px">
        <span class="ui-field__label ui-field__label--required">开票日期</span>
        <input v-model="fillForm.invoiceDate" type="date" class="ui-input" />
      </div>
      <div class="ui-field" style="margin-top: 12px">
        <span class="ui-field__label">备注</span>
        <input v-model="fillForm.remark" class="ui-input" placeholder="如发票类型变更说明" />
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="fillVisible = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitFill">确认开票</button>
      </template>
    </UiModal>

    <!-- 退票 -->
    <UiModal v-model="refundVisible" title="退票">
      <div class="modal-sub">{{ active?.no }} · 票号 {{ active?.invoiceNo || '—' }}</div>
      <div class="ui-text">退票后该发票作废，客服需要重新发起开票申请。</div>
      <div class="ui-field" style="margin-top: 12px">
        <span class="ui-field__label ui-field__label--required">退票原因</span>
        <textarea v-model="refundReason" class="ui-textarea" rows="3" placeholder="如客户税号变更、发票信息有误"></textarea>
      </div>
      <div class="ui-alert ui-alert--warning" style="margin-top: 12px">
        已回款的发票退票前请先与客户确认红冲与退款方案。
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="refundVisible = false">取消</button>
        <button type="button" class="ui-btn ui-btn--danger" @click="confirmRefund">确认退票</button>
      </template>
    </UiModal>

    <!-- 详情 -->
    <UiModal v-model="detailVisible" title="开票申请详情" size="lg">
      <template v-if="active">
        <div class="modal-sub">
          {{ active.no }} · {{ finance.customerById(active.customerId)?.name }}
          <UiTag :text="active.status" :type="statusType(active.status)" />
        </div>
        <div class="ui-desc">
          <div class="ui-desc__item"><div class="ui-desc__label">开票申请号</div><div class="ui-desc__value pv-num">{{ active.no }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">提交人 / 时间</div><div class="ui-desc__value">{{ active.submitter }} · {{ active.submitAt }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">开票状态</div><div class="ui-desc__value"><UiTag :text="active.status" :type="statusType(active.status)" /></div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">公司名称</div><div class="ui-desc__value">{{ finance.customerById(active.customerId)?.name }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">合同编号</div><div class="ui-desc__value pv-num">{{ finance.customerById(active.customerId)?.contractNo }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">组合批号</div><div class="ui-desc__value pv-num">{{ active.batchNo }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">账单年月</div><div class="ui-desc__value pv-num">{{ active.month }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">发票类型</div><div class="ui-desc__value">{{ active.type }} · 税率 {{ active.taxRate }}%</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">价税合计</div><div class="ui-desc__value pv-num pv-strong">{{ moneyC(active.amount) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">不含税金额</div><div class="ui-desc__value pv-num">{{ money(finance.netOf(active)) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">税额</div><div class="ui-desc__value pv-num">{{ money(finance.taxOf(active)) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">已回款</div><div class="ui-desc__value pv-num">{{ moneyC(active.paid || 0) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">发票号码</div><div class="ui-desc__value pv-num">{{ active.invoiceNo || '待回填' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">开票日期</div><div class="ui-desc__value pv-num">{{ active.invoiceDate || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">回款状态</div><div class="ui-desc__value"><UiTag v-if="finance.paidStatus(active) !== '—'" :text="finance.paidStatus(active)" :type="paidType(active)" /><span v-else>—</span></div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">审核人 / 时间</div><div class="ui-desc__value">{{ active.auditor || '—' }}<template v-if="active.auditAt"> · {{ active.auditAt }}</template></div></div>
        </div>
        <div v-if="active.auditNote" class="ui-alert ui-alert--info" style="margin-top: 12px">审核意见：{{ active.auditNote }}</div>
        <div v-if="active.rejectReason" class="ui-alert ui-alert--error" style="margin-top: 12px">驳回原因：{{ active.rejectReason }}</div>
        <div v-if="active.refundReason" class="ui-alert ui-alert--warning" style="margin-top: 12px">退票原因：{{ active.refundReason }}</div>
        <div class="sec-title">开票项目</div>
        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead><tr><th>开票项目</th><th class="pv-num">账单条数</th><th class="pv-num">税率</th><th class="pv-num">金额</th></tr></thead>
            <tbody>
              <tr v-for="g in active.groups" :key="g.taxItem">
                <td>{{ g.taxItem }}</td><td class="pv-num">{{ g.count || 1 }}</td><td class="pv-num">{{ g.rate ?? active.taxRate }}%</td><td class="pv-num">{{ money(g.amount) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="sec-title">认领记录</div>
        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead><tr><th>认领时间</th><th>费用类型</th><th>到款单号</th><th class="pv-num">认领金额</th><th>认领人</th></tr></thead>
            <tbody>
              <tr v-for="(c, i) in activeClaims" :key="i">
                <td class="pv-num">{{ c.at }}</td>
                <td>{{ finance.claimFeeType(c) }}</td>
                <td class="pv-num">{{ c.payNo }}</td>
                <td class="pv-num">{{ money(c.amount) }}</td>
                <td>{{ c.by || '—' }}</td>
              </tr>
              <tr v-if="!activeClaims.length">
                <td colspan="5"><div class="pv-empty-cell">暂无认领记录</div></td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="detailVisible = false">关闭</button>
        <button v-if="active?.status === '待审核'" type="button" class="ui-btn ui-btn--primary" @click="goAuditFromDetail">去审核</button>
        <button v-if="active?.status === '待回填票号'" type="button" class="ui-btn ui-btn--primary" @click="goFillFromDetail">回填票号</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import PageHead from '@/components/ui/PageHead.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiTag from '@/components/ui/UiTag.vue'
import { toastOk, toastErr, toastInfo } from '@/utils/toast'
import { useFinanceStore } from '@/stores/finance'

const finance = useFinanceStore()

const MONTHS = ['2026-09', '2026-10', '2026-11', '2026-12']
const TABS = [
  { key: '待审核', label: '待审核' },
  { key: '待回填票号', label: '待回填票号' },
  { key: '已开票', label: '已开票' },
  { key: 'invalid', label: '已退票 / 驳回' },
  { key: 'all', label: '全部' }
]

const tab = ref('待审核')
const draft = reactive({ kw: '', customerId: '', month: '', from: '', to: '' })
const applied = reactive({ kw: '', customerId: '', month: '', from: '', to: '' })
const page = ref(1)
const size = ref(10)

function money(n) {
  return Number(n || 0).toLocaleString('zh-CN', { maximumFractionDigits: 2 })
}
function moneyC(n) {
  return `¥${money(n)}`
}
function countOf(key) {
  if (key === 'all') return finance.invoices.length
  if (key === 'invalid') return finance.invoices.filter((v) => v.status === '已退票' || v.status === '已驳回').length
  return finance.invoices.filter((v) => v.status === key).length
}
function statusType(status) {
  if (status === '已开票') return 'success'
  if (status === '待回填票号') return 'primary'
  if (status === '待审核') return 'warning'
  if (status === '已驳回' || status === '已退票') return 'error'
  return 'outline'
}
function paidType(inv) {
  const s = finance.paidStatus(inv)
  if (s === '已回款') return 'success'
  if (s === '部分回款') return 'primary'
  if (s === '未回款') return 'warning'
  return 'outline'
}

const tabLabel = computed(() => {
  const t = TABS.find((x) => x.key === tab.value)
  return t ? t.label : '全部'
})

const filtered = computed(() =>
  finance.invoices
    .filter((v) => {
      if (tab.value === 'invalid') {
        if (v.status !== '已退票' && v.status !== '已驳回') return false
      } else if (tab.value !== 'all' && v.status !== tab.value) return false
      const c = finance.customerById(v.customerId)
      if (applied.customerId && v.customerId !== applied.customerId) return false
      if (applied.month && v.month !== applied.month) return false
      const submitDate = (v.submitAt || '').slice(0, 10)
      if (applied.from && submitDate < applied.from) return false
      if (applied.to && submitDate > applied.to) return false
      if (applied.kw) {
        const kw = applied.kw.trim()
        if (
          !v.no.includes(kw) &&
          !v.batchNo.includes(kw) &&
          !(v.invoiceNo || '').includes(kw) &&
          !(c?.name || '').includes(kw)
        )
          return false
      }
      return true
    })
    .sort((a, b) => (a.submitAt < b.submitAt ? 1 : -1))
)
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))
const pageAmount = computed(() => pageRows.value.reduce((s, v) => s + (Number(v.amount) || 0), 0))
const stats = computed(() => {
  const list = finance.invoices
  return {
    auditing: list.filter((v) => v.status === '待审核').length,
    filling: list.filter((v) => v.status === '待回填票号').length,
    issued: list.filter((v) => v.status === '已开票').reduce((s, v) => s + v.amount, 0),
    invalid: list.filter((v) => v.status === '已退票' || v.status === '已驳回').length
  }
})

function apply() {
  Object.assign(applied, draft)
  page.value = 1
}
function reset() {
  Object.assign(draft, { kw: '', customerId: '', month: '', from: '', to: '' })
  apply()
}
watch([filtered, size], () => {
  const p = Math.max(1, Math.ceil(filtered.value.length / size.value))
  if (page.value > p) page.value = p
})

// 审核
const active = ref(null)
const auditVisible = ref(false)
const auditNote = ref('')
const checks = reactive({ customer: false, amount: false, item: false })

function openAudit(v) {
  active.value = v
  auditNote.value = ''
  checks.customer = false
  checks.amount = false
  checks.item = false
  auditVisible.value = true
}
function approve() {
  if (!checks.customer || !checks.amount || !checks.item) return toastErr('请先完成三项核对')
  finance.approveInvoice(active.value.no, auditNote.value.trim() || undefined)
  toastOk(`已审核通过 ${active.value.no}，请回填发票号码`)
  auditVisible.value = false
}

const rejectVisible = ref(false)
const rejectReason = ref('')
function openReject() {
  rejectReason.value = auditNote.value.trim() || ''
  rejectVisible.value = true
}
function confirmReject() {
  if (!rejectReason.value.trim()) return toastErr('驳回请填写审核意见，便于客服修改后重新提交')
  finance.rejectInvoice(active.value.no, rejectReason.value.trim())
  toastOk(`已驳回 ${active.value.no}，申请已退回客服`)
  rejectVisible.value = false
  auditVisible.value = false
}

// 回填
const fillVisible = ref(false)
const fillForm = reactive({ invoiceNo: '', invoiceDate: '', remark: '' })
function openFill(v) {
  active.value = v
  fillForm.invoiceNo = v.invoiceNo || ''
  fillForm.invoiceDate = v.invoiceDate || new Date().toISOString().slice(0, 10)
  fillForm.remark = ''
  fillVisible.value = true
}
function submitFill() {
  const no = fillForm.invoiceNo.trim()
  if (!/^\d{8,20}$/.test(no)) return toastErr('发票号码需为 8-20 位数字')
  if (!fillForm.invoiceDate) return toastErr('请填写开票日期')
  const dup = finance.invoices.some((v) => v.invoiceNo === no && v.no !== active.value.no)
  if (dup) return toastErr('该发票号码已存在，请核对')
  finance.fillInvoice(active.value.no, no, fillForm.invoiceDate, fillForm.remark.trim())
  toastOk(`已完成开票：${active.value.no} · 票号 ${no}`)
  fillVisible.value = false
}

// 退票
const refundVisible = ref(false)
const refundReason = ref('')
function openRefund(v) {
  active.value = v
  refundReason.value = ''
  refundVisible.value = true
}
function confirmRefund() {
  if (!refundReason.value.trim()) return toastErr('请填写退票原因')
  finance.refundInvoice(active.value.no, refundReason.value.trim())
  toastOk(`已退票 ${active.value.no}，等待客服重新发起开票`)
  refundVisible.value = false
}

// 详情
const detailVisible = ref(false)
const activeClaims = computed(() => (active.value ? finance.claimsOfInvoice(active.value.no) : []))
function openDetail(v) {
  active.value = v
  detailVisible.value = true
}
function goAuditFromDetail() {
  const v = active.value
  detailVisible.value = false
  if (v) openAudit(v)
}
function goFillFromDetail() {
  const v = active.value
  detailVisible.value = false
  if (v) openFill(v)
}
function exportList() {
  toastInfo(`已导出开票申请_${new Date().toISOString().slice(0, 10)}.xlsx`)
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
.stat-warning {
  color: var(--palette-warning-6);
}
.stat-danger {
  color: var(--palette-error-6);
}
.tab-num {
  margin-left: 6px;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  display: inline-grid;
  place-items: center;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.05);
  font-size: 11px;
  color: rgba(0, 0, 0, 0.55);
}
.ui-tabs__tab[aria-selected='true'] .tab-num {
  background: var(--palette-primary-1);
  color: var(--primary);
}
.table-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 0 16px 10px;
}
.table-meta__title {
  font-size: 14px;
  font-weight: 600;
  color: rgba(0, 0, 0, 0.85);
}
.table-meta__extra {
  font-size: 12px;
  color: rgba(0, 0, 0, 0.45);
}
.date-range {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 300px;
}
.date-range .ui-input {
  flex: 1;
  width: auto;
  min-width: 0;
}
.date-range span {
  font-size: 12px;
  color: rgba(0, 0, 0, 0.4);
}
.link-danger {
  color: var(--palette-error-6);
}
.muted {
  font-size: 12px;
  color: rgba(0, 0, 0, 0.45);
}
.text-danger {
  color: var(--palette-error-6);
}
.modal-sub {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  font-size: 12px;
  color: rgba(0, 0, 0, 0.55);
}
.ui-text {
  font-size: 13px;
  line-height: 1.7;
  color: rgba(0, 0, 0, 0.75);
}
.sec-title {
  margin: 16px 0 8px;
  font-size: 13px;
  font-weight: 600;
}
.audit-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 16px;
  margin-bottom: 12px;
  border-radius: 8px;
  background: var(--palette-primary-1);
}
.audit-title {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 4px;
}
.audit-amount {
  text-align: right;
}
.audit-amount span {
  display: block;
  font-size: 12px;
  color: rgba(0, 0, 0, 0.45);
}
.audit-amount b {
  font-family: var(--font-number);
  font-size: 22px;
  color: var(--primary);
}
.check-list {
  display: grid;
  gap: 8px;
  margin-top: 12px;
  padding: 12px 14px;
  border: 1px solid var(--divider-color, #eee);
  border-radius: 8px;
}
.ui-alert--info {
  background: var(--palette-primary-1);
  color: var(--palette-primary-7);
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 12px;
  line-height: 1.7;
}
.ui-alert--warning {
  background: var(--palette-warning-1);
  color: var(--palette-warning-7);
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 12px;
  line-height: 1.7;
}
.ui-alert--error {
  background: var(--palette-error-1);
  color: var(--palette-error-7);
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 12px;
  line-height: 1.7;
}
</style>
