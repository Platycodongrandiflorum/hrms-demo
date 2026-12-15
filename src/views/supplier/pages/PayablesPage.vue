<template>
  <div>
    <template v-if="!detailId">
      <SpPageHead :desc="headDesc">
        <template #title>
          供应商账单
          <span class="sp-head-sub">导入 → 认领 → 核对 → 付款</span>
        </template>
        <button type="button" class="ui-btn ui-btn--default" @click="exportUnmatched">导出未匹配明细</button>
        <button type="button" class="ui-btn ui-btn--default" @click="downloadTpl">下载模板</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="openImport">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" style="margin-right: 4px"><path d="M12 5v14M5 12h14" /></svg>
          导入账单
        </button>
      </SpPageHead>

      <div class="sp-statline">
        <div class="sp-statline__item">
          <span class="sp-statline__k">本期收单</span>
          <span class="sp-statline__v sp-statline__v--primary">{{ moneySC(stats.amount) }}</span>
          <span class="sp-statline__foot">{{ aliveCount }} 张有效账单</span>
        </div>
        <div class="sp-statline__item">
          <span class="sp-statline__k">待认领</span>
          <span class="sp-statline__v" :class="{ 'sp-statline__v--warn': stats.wait }">{{ stats.wait }} 张</span>
          <span class="sp-statline__foot">尚未开认</span>
        </div>
        <div class="sp-statline__item">
          <span class="sp-statline__k">部分认领</span>
          <span class="sp-statline__v">{{ stats.part }} 张</span>
          <span class="sp-statline__foot">还有组或异常未处理</span>
        </div>
        <div class="sp-statline__item">
          <span class="sp-statline__k">已认领</span>
          <span class="sp-statline__v">{{ stats.done }} 张</span>
          <span class="sp-statline__foot">认领完成 · 可进核对</span>
        </div>
        <div class="sp-statline__item">
          <span class="sp-statline__k">待处理异常</span>
          <span class="sp-statline__v" :class="{ 'sp-statline__v--danger': stats.bad }">{{ stats.bad }} 行</span>
          <span class="sp-statline__foot">认不出人 / 归不到组</span>
        </div>
      </div>

      <div class="sp-card sp-mb" style="padding: 12px 14px">
        <div class="sp-filter-grid">
          <div class="pv-filter">
            <span class="pv-filter__label">单号 / 供应商</span>
            <input v-model="draft.kw" class="ui-input pv-filter__ctrl" style="width: 230px" placeholder="SP 号、导入批次、供应商单号、对账单号" @keyup.enter="apply" />
          </div>
          <div class="pv-filter">
            <span class="pv-filter__label">付款账期</span>
            <select v-model="draft.month" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" style="width: 120px" @change="apply">
              <option value="">全部账期</option>
              <option v-for="m in monthOptions" :key="m" :value="m">{{ m }}</option>
            </select>
          </div>
          <div class="pv-filter">
            <span class="pv-filter__label">供应商</span>
            <select v-model="draft.supplierId" class="ui-select pv-filter__ctrl" style="width: 200px" @change="apply">
              <option value="">全部供应商</option>
              <option v-for="s in store.suppliers" :key="s.id" :value="s.id">{{ s.name }}</option>
            </select>
          </div>
          <div class="pv-filter">
            <span class="pv-filter__label">状态</span>
            <select v-model="draft.status" class="ui-select pv-filter__ctrl" style="width: 116px" @change="apply">
              <option value="">全部状态</option>
              <option v-for="s in PAY_STATUS" :key="s" :value="s">{{ s }}</option>
            </select>
          </div>
          <div class="pv-filter">
            <span class="pv-filter__label">成本性质</span>
            <select v-model="draft.nature" class="ui-select pv-filter__ctrl" style="width: 116px" @change="apply">
              <option value="">全部性质</option>
              <option v-for="n in NATURES" :key="n" :value="n">{{ n }}</option>
            </select>
          </div>
          <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
          <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
        </div>
      </div>

      <div v-if="pickIds.length" class="sp-toolbar">
        <span class="sp-toolbar__sum">已选 <b>{{ pickIds.length }}</b> 张 · <b>{{ moneySC(pickAmt) }}</b></span>
        <button type="button" class="ui-btn ui-btn--primary ui-btn--sm" @click="batchClaim">批量整单认领</button>
        <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="mergePicked">合并为一张</button>
        <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="returnPicked">标记退回</button>
        <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="clearPick">清空选择</button>
      </div>

      <div class="sp-card">
        <div class="sp-card__head">
          <span class="sp-card__title">待处理账单</span>
          <span class="sp-card__extra">共 {{ filtered.length }} 张</span>
        </div>
        <div class="sp-table-wrap">
          <table class="ui-table">
            <thead>
              <tr>
                <th style="width: 30px"></th>
                <th>账单号</th>
                <th>供应商</th>
                <th>账期 / 来源</th>
                <th>导入批次 / 文件</th>
                <th>业务单元</th>
                <th class="num">金额 / 行数</th>
                <th>认领进度</th>
                <th>状态</th>
                <th style="width: 118px">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in pageRows" :key="row.p.id">
                <td style="text-align: center">
                  <input
                    v-model="pick[row.p.id]"
                    type="checkbox"
                    style="width: 14px; height: 14px; cursor: pointer; vertical-align: middle"
                    :disabled="row.p.status === '已作废'"
                    :aria-label="'选择账单 ' + row.p.id"
                  />
                </td>
                <td class="cell-nowrap">
                  <button type="button" class="sp-link-btn sp-strong" @click="openDetail(row.p.id, 'claim')">{{ row.p.id }}</button>
                  <div class="sp-cell-sub sp-ellipsis" style="max-width: 150px" :title="row.p.statementNo ? '对账单 ' + row.p.statementNo : '尚未收到对账单'">
                    <template v-if="row.p.supplierBillNo">单号 {{ row.p.supplierBillNo }}</template>
                    <span v-else class="sp-money-danger">缺供应商单号</span>
                    <template v-if="!row.p.statementNo"> · <span class="sp-money-warn">未收对账单</span></template>
                  </div>
                </td>
                <td>
                  <div class="sp-cell-main sp-strong">{{ row.p.vendorName }}</div>
                  <div class="sp-cell-sub">
                    <template v-if="row.sup">{{ row.sup.type }}</template>
                    <span v-else class="sp-money-danger">未归档 · 不可付款</span>
                  </div>
                </td>
                <td class="cell-nowrap">
                  <div>{{ row.p.month }}</div>
                  <div class="sp-cell-sub">{{ row.p.source }}</div>
                </td>
                <td style="max-width: 150px">
                  <div class="sp-ellipsis" :title="'导入人 ' + row.im.by + ' · 导入时间 ' + row.im.at">
                    <span class="sp-origin">{{ row.im.no }}</span>
                    <span class="sp-origin-time">{{ shortTime(row.im.at) }}</span>
                  </div>
                  <div class="sp-cell-sub sp-ellipsis" :title="row.file">{{ row.file }}</div>
                </td>
                <td>
                  <div class="sp-cell-main">{{ row.st.groups }} 个业务单元</div>
                  <div class="sp-cell-sub sp-ellipsis" style="max-width: 120px" :title="row.p.bizRef || '无批次'">{{ row.p.bizRef || '—' }}</div>
                </td>
                <td class="num cell-nowrap">
                  <div class="sp-strong sp-num">{{ moneySC(row.st.amount) }}</div>
                  <div class="sp-cell-sub sp-num">{{ row.st.total }} 行</div>
                </td>
                <td>
                  <div class="sp-progress" :title="'已认领 ' + row.st.claimed + '/' + row.st.total + ' 行'">
                    <div class="sp-progress__bar" :class="{ 'sp-progress__bar--ok': row.st.done }" :style="{ width: progressOf(row.st) }"></div>
                  </div>
                  <div class="sp-cell-sub">
                    {{ row.st.claimed }}/{{ row.st.total }} 行<template v-if="row.st.bad"> · <b class="sp-money-danger">{{ row.st.bad }} 异常</b></template>
                  </div>
                </td>
                <td class="cell-nowrap">
                  <SpTag :text="claimTagText(row.st)" />
                  <div v-if="row.st.done" style="margin-top: 3px">
                    <SpTag :text="row.p.status" />
                  </div>
                </td>
                <td class="cell-nowrap">
                  <span class="sp-ops">
                    <template v-if="row.st.done">
                      <button v-if="row.needRec" type="button" class="sp-link-btn" @click="openDetail(row.p.id, 'reconcile')">核对</button>
                      <button v-else type="button" class="sp-link-btn" @click="openDetail(row.p.id, 'claim')">查看明细</button>
                    </template>
                    <template v-else-if="row.st.canWhole">
                      <button type="button" class="sp-link-btn" @click="wholeClaim(row.p.id)">整单认领</button>
                    </template>
                    <template v-else>
                      <button type="button" class="sp-link-btn" @click="openDetail(row.p.id, 'claim')">进入处理</button>
                    </template>
                    <button v-if="hasMore(row)" type="button" class="sp-link-btn" @click="openActions(row.p)">更多</button>
                  </span>
                </td>
              </tr>
              <tr v-if="!pageRows.length">
                <td colspan="10"><div class="pv-empty-cell">没有匹配的账单，调整账期、供应商或状态后重试</div></td>
              </tr>
            </tbody>
          </table>
        </div>
        <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
      </div>

      <!-- 导入账单 -->
      <UiModal v-model="importOpen" title="导入供应商账单" size="lg">
        <div class="sp-muted sp-mb">一个文件 = 一个供应商 + 一个账期 + 一个供应商单号；跨项请分次导入</div>
        <div class="form-section__grid">
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">业务</label>
            <select v-model="impForm.biz" class="ui-select" @change="onImpBizChange">
              <option v-for="b in IMPORT_BIZ" :key="b.name" :value="b.name">{{ b.name }}</option>
            </select>
            <div class="sp-muted" style="margin-top: 3px">模板版本 {{ impBiz.tpl }} · 落到 {{ impBiz.mod }}</div>
          </div>
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">供应商</label>
            <select v-model="impForm.supplierId" class="ui-select" :class="{ 'ui-input--error': impErr.supplierId }">
              <option value="">请选择启用中的供应商</option>
              <option v-for="s in enabledSuppliers" :key="s.id" :value="s.id">{{ s.name }}</option>
            </select>
            <div v-if="impErr.supplierId" class="sp-form-error">{{ impErr.supplierId }}</div>
          </div>
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">账期</label>
            <select v-model="impForm.month" class="ui-select" :class="{ 'ui-input--error': impErr.month }">
              <option v-for="m in importMonths" :key="m" :value="m">{{ m }}</option>
            </select>
            <div v-if="impErr.month" class="sp-form-error">{{ impErr.month }}</div>
          </div>
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">供应商单号</label>
            <input v-model="impForm.supplierBillNo" class="ui-input" :class="{ 'ui-input--error': impErr.supplierBillNo }" placeholder="如 JT-2611-01" />
            <div v-if="impErr.supplierBillNo" class="sp-form-error">{{ impErr.supplierBillNo }}</div>
            <div v-else class="sp-muted" style="margin-top: 3px">供应商账单上印的号，不是本系统的 SP- 号</div>
          </div>
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">业务单元（来源批次）</label>
            <select v-model="impForm.bizRef" class="ui-select" :class="{ 'ui-input--error': impErr.bizRef }">
              <option value="">请选择业务单元</option>
              <option v-for="k in bizOptions" :key="k" :value="k">{{ k }} · {{ store.bizUnits[k].customer }} / {{ store.bizUnits[k].projectName }}</option>
            </select>
            <div v-if="impErr.bizRef" class="sp-form-error">{{ impErr.bizRef }}</div>
            <div v-else class="sp-muted" style="margin-top: 3px">决定账单归属的客户、服务方案与项目</div>
          </div>
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">对账单金额（元）</label>
            <input v-model="impForm.amount" type="number" min="0" step="0.01" class="ui-input" :class="{ 'ui-input--error': impErr.amount }" placeholder="如 186400" />
            <div v-if="impErr.amount" class="sp-form-error">{{ impErr.amount }}</div>
          </div>
          <div class="ui-field span2">
            <label class="ui-field__label">对账单号</label>
            <input v-model="impForm.statementNo" class="ui-input" placeholder="选填，如 DZ-JT-20261130" />
          </div>
          <div class="ui-field span2">
            <label class="ui-field__label">账单文件</label>
            <label class="sp-dropzone" @dragover.prevent @drop.prevent="onDropFile">
              <input type="file" accept=".xlsx,.xls,.csv" @change="onPickFile" />
              <template v-if="impForm.fileName">
                <span><b>{{ impForm.fileName }}</b> · {{ impForm.fileSize }}</span>
                <span>点击或拖入可重新选择文件</span>
              </template>
              <template v-else>
                <span>把 xlsx / csv 拖到这里，或 <b>点击选择文件</b></span>
                <span>必需列：模板版本、供应商单号、账期、客户名称、服务方案、项目名称、人员姓名、证件号码、计价项目、金额</span>
              </template>
            </label>
          </div>
          <div class="ui-field span2">
            <div class="info-banner">
              <span class="info-banner__ico">i</span>
              <span>
                <b>一次导入生成一张账单，而且要么整份入账、要么整份不入账。</b>
                文件内四项必须与上面所选完全一致：<b>供应商</b>（只能一家）、<b>账期</b>、<b>供应商单号</b>、<b>模板版本</b>（本次应为 <b>{{ impBiz.tpl }}</b>）。
                任一项出现第二个值 → 整份拒绝；任一行识别失败（金额格式、人员匹配不上）→ 整份不入账，不生成账单，改完重新导一次。
              </span>
            </div>
          </div>
        </div>
        <template #footer>
          <button type="button" class="ui-btn ui-btn--default" @click="importOpen = false">取消</button>
          <button type="button" class="ui-btn ui-btn--primary" @click="submitImport">开始识别</button>
        </template>
      </UiModal>

      <!-- 更多操作 -->
      <UiModal v-model="actionsOpen" :title="actionBill ? '操作 · ' + actionBill.id : '操作'" size="lg">
        <template v-if="actionBill">
          <div class="sp-muted sp-mb">{{ actionBill.vendorName }} · {{ actionBill.month }} · {{ actionBill.status }} · {{ moneySC(store.payNetOf(actionBill)) }}</div>
          <div class="sp-action-list">
            <button
              v-for="it in actionItems"
              :key="it.key"
              type="button"
              class="sp-action-item"
              :class="{ 'sp-action-item--danger': it.danger }"
              @click="runAction(it)"
            >
              <span>
                {{ it.label }}
                <span class="sp-action-item__desc">{{ it.desc }}</span>
              </span>
              <span>›</span>
            </button>
          </div>
        </template>
      </UiModal>
    </template>

    <BillDetail v-else :bill-id="detailId" :initial-tab="detailTab" @back="closeDetail" />
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiPager from '@/components/ui/UiPager.vue'
import SpPageHead from '../components/SpPageHead.vue'
import SpTag from '../components/SpTag.vue'
import BillDetail from '../components/BillDetail.vue'
import { useSupplierStore } from '@/stores/supplier'
import { PAY_STATUS, NATURES, IMPORT_BIZ, BIZ_UNITS } from '@/data/supplier'
import { toastOk, toastWarn, toastErr } from '@/utils/toast'
import { moneySC } from '../shared'

const store = useSupplierStore()

const headDesc = '一张账单一行。点单号进详情，认领 / 核对 / 付款 是同一张单的三个页签：认领按客户 · 服务方案 · 项目成组确认，正常人员明细导出 Excel 核对，页面只留异常行。一次导入 = 一个供应商 + 一个账期 + 一个供应商单号 = 一张账单，导入批次号（IM）就是账单的属性，不再单独维护台账。'

const detailId = ref('')
const detailTab = ref('claim')
function openDetail(id, tab) {
  detailTab.value = tab || 'claim'
  detailId.value = id
  window.scrollTo(0, 0)
}
function closeDetail() {
  detailId.value = ''
}

/* ------------------------------ 列表与筛选 ------------------------------ */
const draft = reactive({ kw: '', month: '', supplierId: '', status: '', nature: '' })
const applied = reactive({ kw: '', month: '', supplierId: '', status: '', nature: '' })
const page = ref(1)
const size = ref(10)

const aliveList = computed(() => store.payables.filter((p) => p.status !== '已作废'))
const stats = computed(() => {
  const o = { amount: 0, wait: 0, part: 0, done: 0, bad: 0 }
  aliveList.value.forEach((p) => {
    const s = store.claimStatOf(p.id)
    o.amount = Math.round((o.amount + Number(p.amount || 0)) * 100) / 100
    o.bad += s.bad
    if (s.done) o.done += 1
    else if (s.claimed > 0) o.part += 1
    else o.wait += 1
  })
  return o
})
const aliveCount = computed(() => aliveList.value.length)

const monthOptions = computed(() => {
  const ms = []
  store.payables.forEach((p) => { if (ms.indexOf(p.month) < 0) ms.push(p.month) })
  return ms.sort().reverse()
})
const importMonths = ['2026-11', '2026-10', '2026-09']

const filtered = computed(() => {
  const f = applied
  const kw = f.kw.toLowerCase()
  return store.payables.filter((p) => {
    if (f.month && p.month !== f.month) return false
    if (f.supplierId && p.supplierId !== f.supplierId) return false
    if (f.status && p.status !== f.status) return false
    if (f.nature && p.nature !== f.nature) return false
    if (kw) {
      const im = store.importMetaOf(p)
      const hay = [p.id, p.vendorName, p.bizRef || '', p.statementNo || '', p.supplierBillNo || '', im.no || '', store.fileNameOf(p)].join(' ').toLowerCase()
      if (hay.indexOf(kw) < 0) return false
    }
    return true
  })
})

const rows = computed(() => filtered.value.map((p) => {
  const st = store.claimStatOf(p.id)
  const sup = p.supplierId ? store.supplierById(p.supplierId) : null
  const needRec = p.status === '待核对' || p.status === '差异中'
  return { p, st, sup, needRec, im: store.importMetaOf(p), file: store.fileNameOf(p) }
}))
const pageRows = computed(() => rows.value.slice((page.value - 1) * size.value, page.value * size.value))

function apply() {
  applied.kw = draft.kw.trim()
  applied.month = draft.month
  applied.supplierId = draft.supplierId
  applied.status = draft.status
  applied.nature = draft.nature
  page.value = 1
  clearPick()
}
function reset() {
  draft.kw = ''
  draft.month = ''
  draft.supplierId = ''
  draft.status = ''
  draft.nature = ''
  apply()
}
function progressOf(st) {
  const pct = Math.max(0, Math.min(100, (st.claimed / (st.total || 1)) * 100))
  return pct.toFixed(1) + '%'
}
function claimTagText(st) {
  if (st.done) return '已认领'
  if (st.claimed > 0) return '部分认领'
  return '待认领'
}
function shortTime(t) {
  const s = String(t || '')
  return s.replace(/^\d{4}-/, '')
}
function hasMore(row) {
  if (row.p.status === '已作废') return false
  if (row.st.done) return true
  return true
}

/* ------------------------------ 选择与批量 ------------------------------ */
const pick = reactive({})
const pickIds = computed(() => Object.keys(pick).filter((k) => pick[k]))
const pickAmt = computed(() => {
  let t = 0
  pickIds.value.forEach((id) => {
    const p = store.payableById(id)
    if (p) t += Number(p.amount || 0)
  })
  return Math.round(t * 100) / 100
})
function clearPick() {
  Object.keys(pick).forEach((k) => { delete pick[k] })
}
function batchClaim() {
  const ids = pickIds.value.slice()
  if (!ids.length) {
    toastWarn('请先勾选账单')
    return
  }
  const res = store.claimWholeBatch(ids)
  clearPick()
  if (res.bad) toastWarn(`已整单认领 ${res.bills} 张 · ${res.lines} 行，另 ${res.bad} 行异常待处理`)
  else toastOk(`已整单认领 ${res.bills} 张 · ${res.lines} 行`)
}
function mergePicked() {
  if (!pickIds.value.length) {
    toastWarn('请先勾选账单')
    return
  }
  toastWarn('合并需同供应商、同账期、同币种，否则不允许')
}
function returnPicked() {
  if (!pickIds.value.length) {
    toastWarn('请先勾选账单')
    return
  }
  toastWarn('已标记退回：原单置「已退回」，重开单通过 replaceOf 关联')
}

function wholeClaim(id) {
  const n = store.claimWhole(id)
  if (n > 0) toastOk(`整单认领 ${n} 行 · ${id}（异常行未认领，仍需单独处理）`)
  else toastWarn(`${id} 没有可认领的行`)
}

/* ------------------------------ 更多操作 ------------------------------ */
const actionsOpen = ref(false)
const actionBill = ref(null)
const actionFromTab = ref('claim')
function openActions(p) {
  actionBill.value = p
  actionsOpen.value = true
}
const actionItems = computed(() => {
  const p = actionBill.value
  if (!p) return []
  const st = store.claimStatOf(p.id)
  const items = []
  const go = (label, desc, tab, key) => items.push({ key: key || label + tab, label, desc, run: () => { actionsOpen.value = false; openDetail(p.id, tab) } })
  if (p.status === '已作废') {
    go('查看明细', '只读查看已作废账单的认领与核对信息', 'claim')
    return items
  }
  if (st.done) {
    if (p.status === '待核对' || p.status === '差异中') {
      go('核对与差异', '逐行裁决差异、登记对账差异或确认核对', 'reconcile', 'rec')
      go('付款明细', '查看应付、付款记录与可执行动作', 'pay', 'paytab')
    } else if (p.status === '已核对') {
      go('提付款申请', '核对已通过，进入付款页签发起付款', 'pay', 'paytab')
      go('核对明细', '查看核对结论与差异处理记录', 'reconcile', 'rec')
    } else if (p.status === '待付款' || p.status === '付款失败') {
      go(p.status === '付款失败' ? '重试付款' : (store.payStateOf(p.id).paid > 0 ? '补付' : '付款'), '进入付款页签办理付款', 'pay', 'paytab')
      go('核对明细', '查看核对结论与差异处理记录', 'reconcile', 'rec')
    } else if (p.status === '已付款') {
      go('登记发票', '填写发票号码、开票日期与票种', 'pay', 'paytab')
      go('付款明细', '查看付款记录与发票信息', 'pay', 'paytab2')
    } else if (p.status === '已取票') {
      go('申请红冲', '填写红冲原因并发起红冲', 'pay', 'paytab')
      go('核对明细', '查看核对结论与差异处理记录', 'reconcile', 'rec')
    } else if (p.status === '待红冲') {
      go('收到红字票', '确认红字发票已收到并冲回应付', 'pay', 'paytab')
      go('核对明细', '查看核对结论与差异处理记录', 'reconcile', 'rec')
    } else {
      go('付款明细', '查看付款记录与账单状态', 'pay', 'paytab')
    }
    go('认领明细', '按业务单元查看认领组与异常行', 'claim', 'claimtab')
    items.push({
      key: 'revoke',
      label: '撤销认领',
      desc: '回退到待认领，已核对的进度会一并撤回',
      danger: true,
      run: () => {
        actionsOpen.value = false
        const n = store.claimRevoke(p.id)
        if (n) toastWarn(`已撤销 ${n} 行认领，账单回到待认领`)
        else toastWarn('该账单没有可撤销的认领')
      }
    })
  } else {
    go('进入处理', '进入认领页签，按业务单元认领并处理异常行', 'claim', 'claimtab')
    if (st.groups > 1 || st.bad) {
      items.push({
        key: 'claimall',
        label: '认领全部可认领行',
        desc: '跳过异常行，将已自动归组的行一次认领',
        run: () => {
          actionsOpen.value = false
          const n = store.claimWhole(p.id)
          if (n > 0) toastOk(`已认领 ${n} 行 · ${p.id}（异常行仍需单独处理）`)
          else toastWarn(`${p.id} 没有可认领的行`)
        }
      })
    }
    if (st.claimed > 0) {
      items.push({
        key: 'revoke',
        label: '撤销认领',
        desc: '撤销本单已认领的行',
        danger: true,
        run: () => {
          actionsOpen.value = false
          const n = store.claimRevoke(p.id)
          if (n) toastWarn(`已撤销 ${n} 行认领，账单回到待认领`)
          else toastWarn('该账单没有可撤销的认领')
        }
      })
    }
  }
  return items
})
function runAction(it) {
  if (it && typeof it.run === 'function') it.run()
}

/* ------------------------------ 导入 ------------------------------ */
const importOpen = ref(false)
const impForm = reactive({
  biz: '社保',
  supplierId: '',
  month: '2026-11',
  supplierBillNo: '',
  bizRef: '',
  amount: '',
  statementNo: '',
  fileName: '',
  fileSize: ''
})
const impErr = reactive({ supplierId: '', month: '', supplierBillNo: '', bizRef: '', amount: '' })
const enabledSuppliers = computed(() => store.suppliers.filter((s) => s.status === '启用'))
const impBiz = computed(() => IMPORT_BIZ.find((b) => b.name === impForm.biz) || IMPORT_BIZ[0])
const bizOptions = Object.keys(BIZ_UNITS)

function clearImpErr() {
  Object.keys(impErr).forEach((k) => { impErr[k] = '' })
}
function openImport() {
  clearImpErr()
  impForm.biz = '社保'
  impForm.supplierId = ''
  impForm.month = '2026-11'
  impForm.supplierBillNo = ''
  impForm.bizRef = ''
  impForm.amount = ''
  impForm.statementNo = ''
  impForm.fileName = ''
  impForm.fileSize = ''
  importOpen.value = true
}
function onImpBizChange() {
  impErr.bizRef = ''
}
function setFile(f) {
  if (!f) return
  impForm.fileName = f.name
  const kb = Math.max(1, Math.round(Number(f.size || 0) / 1024))
  impForm.fileSize = kb + ' KB'
}
function onPickFile(e) {
  const f = e.target.files && e.target.files[0]
  setFile(f)
  e.target.value = ''
}
function onDropFile(e) {
  const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]
  setFile(f)
}
function submitImport() {
  clearImpErr()
  let ok = true
  if (!impForm.supplierId) {
    impErr.supplierId = '请选择供应商'
    ok = false
  }
  if (!impForm.month) {
    impErr.month = '请选择账期'
    ok = false
  }
  const no = String(impForm.supplierBillNo || '').trim()
  if (!no) {
    impErr.supplierBillNo = '必填：它决定本次导入生成哪一张账单'
    ok = false
  }
  if (!impForm.bizRef) {
    impErr.bizRef = '请选择业务单元（来源批次）'
    ok = false
  }
  const amt = Number(impForm.amount)
  if (impForm.amount === '' || !Number.isFinite(amt) || amt <= 0) {
    impErr.amount = '请填写大于 0 的对账单金额'
    ok = false
  }
  if (!ok) {
    toastErr('请检查导入表单中标红的字段')
    return
  }
  const res = store.importBill({
    supplierId: impForm.supplierId,
    month: impForm.month,
    supplierBillNo: no,
    bizRef: impForm.bizRef,
    amount: amt,
    statementNo: String(impForm.statementNo || '').trim(),
    source: impBiz.value.mod,
    nature: '独立成本',
    fileName: impForm.fileName || undefined,
    fileSize: impForm.fileSize || undefined
  })
  if (!res.ok) {
    if (res.field && res.field in impErr) impErr[res.field] = res.msg
    toastErr('整份未入账：' + res.msg)
    return
  }
  importOpen.value = false
  clearPick()
  draft.status = ''
  applied.status = ''
  draft.month = ''
  applied.month = ''
  page.value = 1
  toastOk(`${impForm.biz} · ${res.bill.month} · ${res.bill.supplierBillNo}：${impBiz.value.tpl} 全部行识别通过，已生成 1 张账单 ${res.bill.id}`)
}

/* ------------------------------ 导出 / 模板 ------------------------------ */
function exportUnmatched() {
  let bad = 0
  aliveList.value.forEach((p) => {
    store.claimLinesOf(p.id).forEach((l) => {
      if (l.matchType !== 'matched' && store.claimStatusOf(l) === 'error') bad += 1
    })
  })
  if (!bad) {
    toastOk('当前没有未匹配明细')
    return
  }
  toastOk(`已导出未匹配明细 ${bad} 行`)
}
function downloadTpl() {
  toastOk('模板已下载：含模板版本、供应商单号、账期、客户名称、服务方案、项目名称、人员姓名、证件号码、计价项目、金额等必需列')
}

onMounted(() => {
  const pending = store.consumePendingBill()
  if (pending.billId && store.payableById(pending.billId)) {
    detailTab.value = pending.tab || 'claim'
    detailId.value = pending.billId
  }
})
</script>
