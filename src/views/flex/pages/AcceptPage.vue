<template>
  <div>
    <PageHead title="履约验收">
      <button type="button" class="ui-btn ui-btn--primary" @click="openReport('')">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14" /></svg>
        代报验
      </button>
    </PageHead>

    <div class="pv-sum" style="margin-bottom: 12px">
      <div class="pv-sum__item"><div class="pv-sum__num">{{ countOf('待报验') }} 单</div><div class="pv-sum__label">待报验</div></div>
      <div class="pv-sum__item pv-sum__item--warn"><div class="pv-sum__num">{{ countOf('待验收') }} 单</div><div class="pv-sum__label">待验收</div></div>
      <div class="pv-sum__item pv-sum__item--ok"><div class="pv-sum__num">{{ countOf('已通过') }} 单</div><div class="pv-sum__label">已通过</div></div>
      <div class="pv-sum__item pv-sum__item--block"><div class="pv-sum__num">{{ countOf('退回整改') }} 单</div><div class="pv-sum__label">退回整改</div></div>
    </div>

    <div class="ui-tabs" style="margin-bottom: 12px">
      <button v-for="t in TABS" :key="t.key" type="button" class="ui-tabs__tab" :aria-selected="tab === t.key" @click="switchTab(t.key)">
        {{ t.label }} {{ countOf(t.key) }}
      </button>
    </div>

    <div class="ui-card">
      <div class="table-head">
        <span class="table-head__title">报验记录</span>
        <span class="ui-text--tertiary">共 {{ filtered.length }} 条</span>
      </div>
      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>报验单</th>
              <th>点位</th>
              <th>零工</th>
              <th>报验量</th>
              <th>凭证 / 附件</th>
              <th>客户确认单</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="o in pageRows" :key="o.id">
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-strong pv-num">{{ o.id }}</div>
                  <div class="pv-cell__sub pv-num">{{ o.task }} · {{ taskOf(o)?.post }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ projectOf(o)?.customer || '—' }}</div>
                  <div class="pv-cell__sub">{{ siteOf(o)?.city || '—' }} · {{ siteOf(o)?.addr || '' }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ workerOf(o)?.name || '—' }}</div>
                  <div class="pv-cell__sub">{{ workerOf(o)?.entityType || '—' }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div v-if="o.acceptStatus === '待报验'" class="pv-cell__main">未报验</div>
                  <div v-else class="pv-cell__main pv-num">
                    <template v-for="(seg, i) in reportQty(o)" :key="i">
                      <span v-if="i"> · </span>{{ seg }}
                    </template>
                  </div>
                  <div v-if="o.verifyShift || o.verifyPiece" class="pv-cell__sub pv-num">
                    验收 {{ o.verifyShift || 0 }} 班<template v-if="o.verifyPiece"> / {{ money(o.verifyPiece) }} {{ taskOf(o)?.qtyUnit || '件' }}</template>
                  </div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-ellipsis">{{ o.proof || '—' }}</div>
                  <div class="pv-cell__sub">{{ (o.files || []).length ? `${o.files.length} 个附件` : '无附件' }}</div>
                </div>
              </td>
              <td>
                <span v-if="o.confirmNo" class="pv-num">{{ o.confirmNo }}</span>
                <span v-else class="ui-text--tertiary">待客户确认</span>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main"><UiTag :text="o.acceptStatus" :type="tagOf(o.acceptStatus)" /></div>
                  <div class="pv-cell__sub">{{ o.rejectNote || o.submitAt || o.at }}</div>
                </div>
              </td>
              <td>
                <div class="pv-ops">
                  <template v-if="o.acceptStatus === '待报验'">
                    <button type="button" class="ui-btn ui-btn--link" @click="openReport(o.id)">代报验</button>
                  </template>
                  <template v-else-if="o.acceptStatus === '待验收'">
                    <button type="button" class="ui-btn ui-btn--link" @click="openAccept(o)">验收</button>
                    <button type="button" class="ui-btn ui-btn--link" style="color: var(--palette-error-6)" @click="openReject(o)">退回</button>
                  </template>
                  <template v-else-if="o.acceptStatus === '退回整改'">
                    <button type="button" class="ui-btn ui-btn--link" @click="openReport(o.id)">重新报验</button>
                  </template>
                  <template v-else>
                    <button type="button" class="ui-btn ui-btn--link" @click="openDetail(o)">明细</button>
                  </template>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length"><td colspan="8"><div class="pv-empty-cell">当前没有{{ tabLabel }}记录</div></td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <!-- 代报验 / 重新报验 -->
    <UiModal v-model="reportOpen" title="代报验" size="lg">
      <div class="pv-form-grid">
        <div class="ui-field pv-span-2">
          <label class="ui-field__label ui-field__label--required">报验记录</label>
          <select v-model="report.orderId" class="ui-select" @change="onReportOrderChange">
            <option value="new">新建代报验（选择任务包与零工）</option>
            <option v-for="o in reportCandidates" :key="o.id" :value="o.id">
              {{ o.id }} · {{ taskOf(o)?.post || '' }} · {{ workerOf(o)?.name || '' }} · {{ o.acceptStatus }}
            </option>
          </select>
        </div>
        <template v-if="report.orderId === 'new'">
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">任务包</label>
            <select v-model="report.taskId" class="ui-select" @change="onReportTaskChange">
              <option v-for="t in reportTasks" :key="t.id" :value="t.id">{{ t.id }} · {{ t.post }} · {{ projectOf({ task: t.id })?.name }}</option>
            </select>
          </div>
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">零工</label>
            <select v-model="report.workerId" class="ui-select">
              <option v-for="w in activeWorkers" :key="w.id" :value="w.id">{{ w.name }} · {{ w.city }} · {{ w.status }}</option>
            </select>
          </div>
        </template>
        <template v-else>
          <div class="ui-desc__item"><div class="ui-desc__label">点位</div><div class="ui-desc__value">{{ reportContext.siteName }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">零工</div><div class="ui-desc__value">{{ reportContext.workerName }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">验收单位</div><div class="ui-desc__value">{{ acceptUnitText(reportTask) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">计价单位</div><div class="ui-desc__value">{{ priceMode(reportTask) }} · {{ priceText(reportTask) }}</div></div>
        </template>
      </div>

      <div class="pv-form-grid" style="margin-top: 12px">
        <div v-if="reportRequired.shift" class="ui-field">
          <label class="ui-field__label ui-field__label--required">报验班次（班）</label>
          <input v-model.number="report.shift" type="number" min="0" class="ui-input" :class="{ 'ui-input--error': reportErrors.shift }" />
          <div v-if="reportErrors.shift" class="ui-field__error">{{ reportErrors.shift }}</div>
        </div>
        <div v-if="reportRequired.piece" class="ui-field">
          <label class="ui-field__label ui-field__label--required">报验件量（{{ reportTask?.qtyUnit || '件' }}）</label>
          <input v-model.number="report.piece" type="number" min="0" class="ui-input" :class="{ 'ui-input--error': reportErrors.piece }" />
          <div v-if="reportErrors.piece" class="ui-field__error">{{ reportErrors.piece }}</div>
        </div>
        <div class="ui-field pv-span-2">
          <label class="ui-field__label ui-field__label--required">凭证说明</label>
          <input v-model="report.proof" class="ui-input" :class="{ 'ui-input--error': reportErrors.proof }" placeholder="如：签到表 + 现场照片" />
          <div v-if="reportErrors.proof" class="ui-field__error">{{ reportErrors.proof }}</div>
        </div>
      </div>

      <div class="ac-upload-title">凭证附件 <span class="ac-upload-hint">选填</span></div>
      <div class="ac-upload">
        <div class="ac-upload-hint">支持 jpg / png / pdf，单个 ≤ 10MB，最多 9 个</div>
        <label class="ui-btn ui-btn--default ac-upload-btn">
          ＋ 选择文件
          <input type="file" class="ac-file-input" multiple accept=".jpg,.jpeg,.png,.pdf" @change="onReportFiles" />
        </label>
      </div>
      <div v-if="report.files.length" class="ac-files">
        <div v-for="(f, i) in report.files" :key="`${f.name}-${i}`" class="ac-file">
          <span class="ac-file__name" :title="f.name">{{ f.name }}</span>
          <span class="ac-file__size">{{ f.size }} KB</span>
          <button type="button" class="ac-file__del" title="移除" @click="removeReportFile(i)">×</button>
        </div>
      </div>
      <div v-else class="ac-upload-hint" style="margin-top: 6px">未选择附件</div>

      <div v-if="reportTask" class="ac-preview">
        按当前报验量预估：应结 <b>￥{{ money(reportPreview) }}</b>（{{ priceText(reportTask) }}）
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="reportOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="doReport">提交报验</button>
      </template>
    </UiModal>

    <!-- 验收确认 -->
    <UiModal v-model="acceptOpen" :title="`验收确认 · ${current.id || ''}`" size="lg">
      <div class="ui-desc" style="margin-bottom: 12px">
        <div class="ui-desc__item"><div class="ui-desc__label">任务包</div><div class="ui-desc__value pv-num">{{ current.task }} · {{ taskOf(current)?.post }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">零工</div><div class="ui-desc__value">{{ workerOf(current)?.name }}（{{ workerOf(current)?.entityType }}）</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">报验班次</div><div class="ui-desc__value pv-num">{{ current.reportShift || 0 }} 班</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">报验件量</div><div class="ui-desc__value pv-num">{{ money(current.reportPiece || 0) }} {{ taskOf(current)?.qtyUnit || '件' }}</div></div>
      </div>
      <div class="pv-section__title" style="margin-bottom: 6px">报验凭证</div>
      <div class="ac-proof">{{ current.proof || '—' }}</div>
      <div v-if="current.files?.length" class="ac-files">
        <div v-for="(f, i) in current.files" :key="i" class="ac-file">
          <span class="ac-file__name">{{ f.name }}</span>
          <span class="ac-file__size">{{ f.size }} KB</span>
        </div>
      </div>
      <div v-else class="ac-upload-hint" style="margin-top: 6px">未上传附件（选填）</div>

      <div class="pv-form-grid" style="margin-top: 12px">
        <div class="ui-field">
          <label class="ui-field__label">验收班次（班）</label>
          <input v-model.number="verify.shift" type="number" min="0" class="ui-input" :class="{ 'ui-input--error': acceptErrors.qty }" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">验收件量（{{ taskOf(current)?.qtyUnit || '件' }}）</label>
          <input v-model.number="verify.piece" type="number" min="0" class="ui-input" :class="{ 'ui-input--error': acceptErrors.qty }" />
        </div>
        <div class="ui-field pv-span-2">
          <label class="ui-field__label">客户确认单号</label>
          <input v-model="verify.confirmNo" class="ui-input" placeholder="如 QR-2026-11-0008" />
          <div class="ui-text--tertiary" style="font-size: 12px; margin-top: 4px">客户签字确认的对账单号，作为结算与对账依据</div>
        </div>
      </div>
      <div v-if="acceptErrors.qty" class="ui-field__error" style="margin-top: 6px">{{ acceptErrors.qty }}</div>
      <div class="ui-text--tertiary" style="margin-top: 8px">验收量可与报验量不同，结算将按验收量生成人员明细；验收通过后进入可结算池。</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="acceptOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="doAccept">确认通过</button>
      </template>
    </UiModal>

    <!-- 退回整改 -->
    <UiModal v-model="rejectOpen" :title="`退回整改 · ${current.id || ''}`" size="md">
      <div class="ui-field">
        <label class="ui-field__label ui-field__label--required">退回原因</label>
        <textarea v-model="rejectNote" class="ui-textarea" :class="{ 'ui-input--error': rejectError }" rows="3" placeholder="如：签到表缺页，需补齐后重报" />
        <div v-if="rejectError" class="ui-field__error">{{ rejectError }}</div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="rejectOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--danger" @click="doReject">确认退回</button>
      </template>
    </UiModal>

    <!-- 报验明细 -->
    <UiModal v-model="detailOpen" :title="`报验明细 · ${current.id || ''}`" size="lg">
      <div class="ui-desc">
        <div class="ui-desc__item"><div class="ui-desc__label">任务包</div><div class="ui-desc__value pv-num">{{ current.task }} · {{ taskOf(current)?.post }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">点位</div><div class="ui-desc__value">{{ siteOf(current)?.city || '—' }} · {{ siteOf(current)?.addr || '' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">零工</div><div class="ui-desc__value">{{ workerOf(current)?.name }}（{{ workerOf(current)?.entityType }}）</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">验收状态</div><div class="ui-desc__value"><UiTag :text="current.acceptStatus || ''" :type="tagOf(current.acceptStatus)" /></div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">验收班次</div><div class="ui-desc__value pv-num">{{ current.verifyShift || 0 }} 班</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">验收件量</div><div class="ui-desc__value pv-num">{{ money(current.verifyPiece || 0) }} {{ taskOf(current)?.qtyUnit || '件' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">客户确认单</div><div class="ui-desc__value pv-num">{{ current.confirmNo || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">退回原因</div><div class="ui-desc__value">{{ current.rejectNote || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">凭证说明</div><div class="ui-desc__value">{{ current.proof || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">验收时间</div><div class="ui-desc__value pv-num">{{ current.acceptAt || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">报验方式</div><div class="ui-desc__value">{{ current.way }} · {{ current.submitAt || current.at }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">附件</div><div class="ui-desc__value">{{ (current.files || []).length ? `${current.files.length} 个` : '未上传（选填）' }}</div></div>
      </div>
      <div class="pv-section" style="margin-top: 16px">
        <div class="pv-section__title">凭证附件</div>
        <div v-if="current.files?.length" class="ac-files">
          <div v-for="(f, i) in current.files" :key="i" class="ac-file">
            <span class="ac-file__name">{{ f.name }}</span>
            <span class="ac-file__size">{{ f.size }} KB</span>
          </div>
        </div>
        <div v-else class="ac-upload-hint">未上传附件（选填）</div>
      </div>
      <div class="pv-section" style="margin-top: 16px">
        <div class="pv-section__title">结算明细</div>
        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead><tr><th>项目</th><th>数量</th><th>单价</th><th>金额</th></tr></thead>
            <tbody>
              <tr v-for="(l, i) in detailLines" :key="i">
                <td>{{ l.name }}</td>
                <td class="pv-num">{{ l.qty }} {{ l.unit }}</td>
                <td class="pv-num">￥{{ money(l.price) }}</td>
                <td class="pv-num">￥{{ money(l.amount) }}</td>
              </tr>
              <tr v-if="!detailLines.length"><td colspan="4"><div class="pv-empty-cell">尚未验收，无结算金额</div></td></tr>
            </tbody>
          </table>
        </div>
        <div class="ac-total">应结合计 <b class="pv-num">￥{{ money(detailTotal) }}</b></div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="detailOpen = false">关闭</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { useFlexStore } from '@/stores/flex'
import { money } from '@/utils/bizFormat'
import { toastErr, toastOk, toastWarn } from '@/utils/toast'
import { tagOf } from '../tag'

const TABS = [
  { key: '待报验', label: '待报验' },
  { key: '待验收', label: '待验收' },
  { key: '已通过', label: '已通过' },
  { key: '退回整改', label: '退回整改' }
]

const store = useFlexStore()
const tab = ref('待验收')
const page = ref(1)
const size = ref(10)

const filtered = computed(() => store.orders.filter((o) => o.acceptStatus === tab.value))
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))
const tabLabel = computed(() => TABS.find((t) => t.key === tab.value)?.label || '')

function countOf(key) {
  return store.orders.filter((o) => o.acceptStatus === key).length
}
function taskOf(o) {
  return store.taskById(o.task)
}
function projectOf(o) {
  return store.projectById(taskOf(o)?.project)
}
function siteOf(o) {
  return store.siteById(taskOf(o)?.site)
}
function workerOf(o) {
  return store.workerById(o.worker)
}
function switchTab(v) {
  tab.value = v
  page.value = 1
}
function acceptRequired(t) {
  if (!t) return { shift: false, piece: false }
  return {
    shift: t.acceptUnit === '班次' || t.priceUnit === '班次',
    piece: t.acceptUnit === '件量' || t.priceUnit === '件量' || t.priceUnit === '混合'
  }
}
function acceptUnitText(t) {
  if (!t) return '—'
  const r = acceptRequired(t)
  if (r.shift && r.piece) return `班次 + ${t.qtyUnit || '件'}`
  return r.shift ? '班次' : (t.qtyUnit || '件')
}
function priceMode(t) {
  if (!t) return '—'
  return t.priceUnit === '件量' ? '件量计价' : t.priceUnit === '混合' ? '班次 + 件量' : '班次计价'
}
function priceText(t) {
  if (!t) return '—'
  if (t.priceUnit === '件量') return `￥${t.piecePrice} / ${t.qtyUnit || '件'}`
  if (t.priceUnit === '混合') return `￥${money(t.shiftPrice)} / 班 + ￥${t.piecePrice} / ${t.qtyUnit || '件'}`
  return `￥${money(t.shiftPrice)} / 班`
}
function reportQty(o) {
  const t = taskOf(o)
  const r = acceptRequired(t)
  const arr = []
  if (r.shift) arr.push(`班次 ${money(o.reportShift || 0)}`)
  if (r.piece) arr.push(`件量 ${money(o.reportPiece || 0)}`)
  return arr.length ? arr : [`班次 ${money(o.reportShift || 0)}`, `件量 ${money(o.reportPiece || 0)}`]
}

/* ---------- 代报验 ---------- */
const reportOpen = ref(false)
const report = reactive({ orderId: 'new', taskId: '', workerId: '', shift: 0, piece: 0, proof: '', files: [] })
const reportErrors = reactive({ shift: '', piece: '', proof: '' })
const reportCandidates = computed(() => store.orders.filter((o) => ['待报验', '退回整改'].includes(o.acceptStatus)))
const reportTasks = computed(() => store.tasks.filter((t) => t.status !== '已撤回'))
const activeWorkers = computed(() => store.workers.filter((w) => w.status !== '已冻结'))
const reportTask = computed(() => {
  if (report.orderId === 'new') return store.taskById(report.taskId)
  return store.taskById(store.orderById(report.orderId)?.task)
})
const reportRequired = computed(() => acceptRequired(reportTask.value))
const reportContext = computed(() => {
  const o = store.orderById(report.orderId)
  if (!o) return { siteName: '—', workerName: '—' }
  const t = store.taskById(o.task)
  const rec = t ? store.siteRec(t.site) : null
  return {
    siteName: rec ? `${rec.site.city} · ${rec.site.addr}` : '—',
    workerName: store.workerById(o.worker)?.name || '—'
  }
})
const reportPreview = computed(() => {
  const t = reportTask.value
  if (!t) return 0
  const lines = store.settleLines(t, Number(report.shift) || 0, Number(report.piece) || 0)
  return Math.round(lines.reduce((s, l) => s + l.amount, 0) * 100) / 100
})

function clearReportErrors() {
  Object.assign(reportErrors, { shift: '', piece: '', proof: '' })
}
function fillFromTask(taskId) {
  const t = store.taskById(taskId)
  const r = acceptRequired(t)
  if (!r.shift) report.shift = 0
  if (!r.piece) report.piece = 0
}
function openReport(orderId) {
  clearReportErrors()
  const cands = reportCandidates.value
  let oid = orderId || ''
  if (!oid) {
    if (cands.length) {
      // 优先取待报验 / 退回整改的第一条
      oid = cands[0].id
    } else {
      oid = 'new'
    }
  }
  const o = oid !== 'new' ? store.orderById(oid) : null
  const firstTask = reportTasks.value[0]
  Object.assign(report, {
    orderId: oid,
    taskId: o?.task || firstTask?.id || '',
    workerId: o?.worker || activeWorkers.value[0]?.id || '',
    shift: o?.reportShift || 0,
    piece: o?.reportPiece || 0,
    proof: o?.proof || '',
    files: (o?.files || []).map((f) => ({ ...f }))
  })
  fillFromTask(report.taskId)
  reportOpen.value = true
}
function onReportOrderChange() {
  clearReportErrors()
  if (report.orderId === 'new') {
    const firstTask = reportTasks.value[0]
    report.taskId = firstTask?.id || ''
    report.workerId = activeWorkers.value[0]?.id || ''
    report.shift = 0
    report.piece = 0
    report.proof = ''
    report.files = []
    fillFromTask(report.taskId)
    return
  }
  const o = store.orderById(report.orderId)
  if (!o) return
  report.taskId = o.task
  report.workerId = o.worker
  report.shift = o.reportShift || 0
  report.piece = o.reportPiece || 0
  report.proof = o.proof || ''
  report.files = (o.files || []).map((f) => ({ ...f }))
  fillFromTask(report.taskId)
}
function onReportTaskChange() {
  clearReportErrors()
  report.shift = 0
  report.piece = 0
}
function onReportFiles(e) {
  const picked = Array.from(e.target.files || [])
  const allowed = ['jpg', 'jpeg', 'png', 'pdf']
  let overflow = false
  picked.forEach((f) => {
    if (report.files.length >= 9) { overflow = true; return }
    const ext = (f.name.split('.').pop() || '').toLowerCase()
    if (!allowed.includes(ext)) {
      toastWarn(`附件「${f.name}」格式不支持，仅支持 jpg / png / pdf`)
      return
    }
    if (f.size > 10 * 1024 * 1024) {
      toastWarn(`附件「${f.name}」超过 10MB，已忽略`)
      return
    }
    report.files.push({ name: f.name, size: Math.max(1, Math.round((f.size || 0) / 1024)), type: ext })
  })
  if (overflow) toastWarn('最多上传 9 个附件')
  e.target.value = ''
}
function removeReportFile(i) {
  report.files.splice(i, 1)
}
function doReport() {
  clearReportErrors()
  const t = reportTask.value
  if (!t) return toastErr('请选择任务包')
  const r = reportRequired.value
  if (report.orderId === 'new' && !report.workerId) return toastErr('请选择零工')
  if (r.shift && !(Number(report.shift) > 0)) reportErrors.shift = '请填写报验班次'
  if (r.piece && !(Number(report.piece) > 0)) reportErrors.piece = '请填写报验件量'
  if (!r.shift && !r.piece && !(Number(report.shift) > 0) && !(Number(report.piece) > 0)) {
    reportErrors.shift = '报验量不能为 0'
  }
  if (!report.proof.trim()) reportErrors.proof = '请填写凭证说明（附件为选填）'
  if (reportErrors.shift || reportErrors.piece || reportErrors.proof) return
  const res = store.reportOrder({
    orderId: report.orderId === 'new' ? '' : report.orderId,
    taskId: t.id,
    workerId: report.orderId === 'new' ? report.workerId : store.orderById(report.orderId)?.worker,
    shift: Number(report.shift) || 0,
    piece: Number(report.piece) || 0,
    proof: report.proof.trim(),
    files: report.files.map((f) => ({ ...f }))
  })
  if (!res.ok) return toastErr(res.reason || '报验失败')
  reportOpen.value = false
  toastOk(`已提交报验${report.files.length ? `（含 ${report.files.length} 个附件）` : ''}，等待验收`)
}

/* ---------- 验收 / 退回 / 明细 ---------- */
const current = ref({})
const acceptOpen = ref(false)
const rejectOpen = ref(false)
const detailOpen = ref(false)
const verify = reactive({ shift: 0, piece: 0, confirmNo: '' })
const acceptErrors = reactive({ qty: '' })
const rejectNote = ref('')
const rejectError = ref('')

function openAccept(o) {
  current.value = o
  verify.shift = o.reportShift || 0
  verify.piece = o.reportPiece || 0
  verify.confirmNo = ''
  acceptErrors.qty = ''
  acceptOpen.value = true
}
function doAccept() {
  acceptErrors.qty = ''
  if (!(Number(verify.shift) > 0) && !(Number(verify.piece) > 0)) {
    acceptErrors.qty = '验收班次和件量不能都为 0'
    return toastErr('验收班次和件量不能都为 0')
  }
  const r = store.acceptOrder(current.value.id, Number(verify.shift) || 0, Number(verify.piece) || 0, verify.confirmNo)
  if (!r.ok) return toastErr('验收失败')
  acceptOpen.value = false
  toastOk('验收通过，已进入可结算池')
}
function openReject(o) {
  current.value = o
  rejectNote.value = ''
  rejectError.value = ''
  rejectOpen.value = true
}
function doReject() {
  rejectError.value = rejectNote.value.trim() ? '' : '请填写退回原因'
  if (rejectError.value) return toastErr(rejectError.value)
  store.rejectOrder(current.value.id, rejectNote.value.trim())
  rejectOpen.value = false
  toastOk('已退回整改')
}
function openDetail(o) {
  current.value = o
  detailOpen.value = true
}
const detailLines = computed(() => {
  if (!current.value.id) return []
  return store.settleLines(taskOf(current.value), current.value.verifyShift || 0, current.value.verifyPiece || 0)
})
const detailTotal = computed(() => Math.round(detailLines.value.reduce((s, l) => s + l.amount, 0) * 100) / 100)
</script>

<style scoped>
.ui-tabs {
  display: flex;
  gap: 4px;
  border-bottom: 1px solid var(--color-border-2);
}
.table-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px 12px;
}
.table-head__title { font-weight: 600; }
.ac-upload-title { font-size: 13px; font-weight: 600; margin: 14px 0 8px; }
.ac-upload-hint { font-size: 12px; color: var(--muted-foreground); font-weight: 400; }
.ac-upload {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px;
  border: 1px dashed var(--border);
  border-radius: var(--radius);
}
.ac-upload-btn { position: relative; overflow: hidden; cursor: pointer; }
.ac-file-input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
.ac-files { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
.ac-file {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  max-width: 280px;
  padding: 4px 8px;
  border: 1px solid var(--card-border);
  border-radius: var(--radius);
  font-size: 12px;
  background: var(--card-bg);
}
.ac-file__name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ac-file__size { color: var(--muted-foreground); white-space: nowrap; }
.ac-file__del {
  border: 0;
  background: transparent;
  cursor: pointer;
  color: var(--muted-foreground);
  font-size: 14px;
  line-height: 1;
  padding: 0 2px;
}
.ac-file__del:hover { color: var(--palette-error-6); }
.ac-preview { margin-top: 12px; font-size: 12px; color: var(--muted-foreground); }
.ac-proof { font-size: 13px; line-height: 1.6; }
.ac-total { text-align: right; margin-top: 12px; font-size: 14px; }
</style>
