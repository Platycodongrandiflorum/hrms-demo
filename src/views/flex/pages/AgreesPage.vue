<template>
  <div>
    <PageHead title="协议与签署">
      <button type="button" class="ui-btn ui-btn--default" @click="exportLedger">导出签署台账</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="openBatch">批量发起签署</button>
    </PageHead>

    <div class="pv-sum" style="margin-bottom: 12px">
      <div class="pv-sum__item"><div class="pv-sum__num">{{ mainCount }} 份</div><div class="pv-sum__label">主协议</div></div>
      <div class="pv-sum__item pv-sum__item--ok"><div class="pv-sum__num">{{ mainActive }} 份</div><div class="pv-sum__label">生效中</div></div>
      <div class="pv-sum__item pv-sum__item--warn"><div class="pv-sum__num">{{ mainPending }} 份</div><div class="pv-sum__label">待签署</div></div>
      <div class="pv-sum__item pv-sum__item--block"><div class="pv-sum__num">{{ expiring.length }} 份</div><div class="pv-sum__label">到期 / 即将到期</div></div>
    </div>

    <div v-if="expiring.length" class="ui-alert ui-alert--warning" style="margin-bottom: 12px">
      <span>有 {{ expiring.length }} 份协议已过期或 60 天内到期，请及时续签；到期未续签的零工会被自动限制接单。</span>
    </div>

    <div class="tpl-grid">
      <div v-for="t in store.tpls" :key="t.id" class="ui-card tpl-card">
        <div class="tpl-card__head">
          <span class="tpl-card__name">{{ t.name }}</span>
          <UiTag :text="t.status" />
        </div>
        <div class="ui-text--tertiary">{{ t.id }} · {{ t.ver }} · 已用 {{ t.uses }} 份</div>
        <div class="ui-text--tertiary">更新 {{ t.updatedAt }}</div>
      </div>
    </div>

    <div class="ui-tabs" style="margin-bottom: 12px">
      <button v-for="t in TABS" :key="t.key" type="button" class="ui-tabs__tab" :aria-selected="tab === t.key" @click="switchTab(t.key)">
        {{ t.label }}<template v-if="t.key === 'expire'"> {{ expiring.length }}</template>
      </button>
    </div>

    <div class="ui-card">
      <div class="ui-card__body" style="padding-bottom: 16px">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">协议 / 零工</span>
              <input v-model="draft.kw" class="ui-input pv-filter__ctrl" placeholder="输入协议号或零工姓名" @keyup.enter="apply" />
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">状态</span>
              <div class="pv-filter__ctrl">
                <select v-model="draft.status" class="ui-select" @change="apply">
                  <option value="">全部状态</option>
                  <option>生效中</option><option>待签署</option><option>已过期</option><option>已终止</option>
                </select>
              </div>
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
          </div>
          <span class="ui-text--tertiary">共 {{ filtered.length }} 份</span>
        </div>
      </div>

      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>协议</th>
              <th>零工</th>
              <th>类型</th>
              <th>有效期</th>
              <th>签署</th>
              <th>个税口径</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="a in pageRows" :key="a.id">
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-strong pv-num">{{ a.id }}</div>
                  <div class="pv-cell__sub pv-num">{{ a.tplId }} {{ a.tplVer }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ workerOf(a)?.name || '—' }}</div>
                  <div class="pv-cell__sub pv-num">{{ a.worker }} · {{ workerOf(a)?.city || '—' }}</div>
                </div>
              </td>
              <td><UiTag :text="a.agreeType" /></td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-num">{{ a.start }} ~ {{ a.end }}</div>
                  <div v-if="expiryText(a)" class="pv-cell__sub" :class="{ 'text-danger': isExpired(a) }">{{ expiryText(a) }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ a.signWay }}</div>
                  <div class="pv-cell__sub pv-num">{{ a.signedAt || '未签署' }}</div>
                </div>
              </td>
              <td>{{ a.taxWay || '—' }}</td>
              <td><UiTag :text="a.status" :type="tagOf(a.status)" /></td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link" @click="openView(a)">查看</button>
                  <button v-if="a.status === '待签署'" type="button" class="ui-btn ui-btn--link" @click="sign(a)">登记签署</button>
                  <button v-if="a.status === '已过期' && a.agreeType !== '个人信息处理同意书'" type="button" class="ui-btn ui-btn--link" @click="openRenew(a)">续签</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length"><td colspan="8"><div class="pv-empty-cell">没有符合条件的协议</div></td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <UiModal v-model="viewOpen" :title="`协议 ${current.id || ''} · ${current.agreeType || ''}`" size="lg">
      <div v-if="tplOf(current)" class="ui-text--tertiary" style="margin-bottom: 10px">模板：{{ tplOf(current).name }}（{{ current.tplId }} {{ current.tplVer }}）</div>
      <div class="ui-desc">
        <div class="ui-desc__item"><div class="ui-desc__label">协议类型</div><div class="ui-desc__value"><UiTag :text="current.agreeType || ''" /></div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">零工</div><div class="ui-desc__value">{{ workerOf(current)?.name || '—' }}（{{ current.worker }}）</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">模板 / 版本</div><div class="ui-desc__value pv-num">{{ current.tplId }} {{ current.tplVer }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value"><UiTag :text="current.status || ''" :type="tagOf(current.status)" /></div></div>
        <div class="ui-desc__item">
          <div class="ui-desc__label">有效期</div>
          <div class="ui-desc__value pv-num">
            {{ current.end ? `${current.start} ~ ${current.end}` : `${current.start} 起长期` }}
            <span v-if="current.status === '生效中' && daysTo(current.end) >= 0 && daysTo(current.end) <= 60" class="pv-cell__sub">剩余 {{ daysTo(current.end) }} 天</span>
          </div>
        </div>
        <div class="ui-desc__item"><div class="ui-desc__label">签署</div><div class="ui-desc__value">{{ current.signWay }} · {{ current.signPlatform }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">签署时间</div><div class="ui-desc__value pv-num">{{ current.signedAt || '未签署' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">个税口径</div><div class="ui-desc__value">{{ current.taxWay || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">续签来源</div><div class="ui-desc__value pv-num">{{ current.renewFrom || '—' }}</div></div>
      </div>
      <div class="sl-section">协议要点</div>
      <div class="sl-points">
        1. 双方为民事合作关系，不建立劳动关系，不适用全日制考勤与排班管理；<br />
        2. 报酬按验收量结算，验收通过后按项目账期支付；<br />
        3. 乙方需自行承担交通与住宿，甲方提供必要的劳动保护用品；<br />
        4. {{ current.taxWay === '经营所得（核定征收）'
          ? '乙方以个体工商户承接，个人所得税按「经营所得」核定征收，由平台委托代征。'
          : '个人所得税按「劳务报酬所得」由甲方预扣预缴，年度终了由乙方自行汇算清缴。' }}
      </div>
      <template v-if="current.taxWay === '经营所得（核定征收）'">
        <div class="sl-section">附件</div>
        <div class="sl-points">营业执照 · 经营者身份证 · 委托代征备案回执</div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="viewOpen = false">关闭</button>
        <button v-if="current.status === '待签署'" type="button" class="ui-btn ui-btn--primary" @click="sign(current)">登记签署</button>
        <button v-if="current.status === '已过期' && current.agreeType !== '个人信息处理同意书'" type="button" class="ui-btn ui-btn--primary" @click="renewFromView">续签</button>
      </template>
    </UiModal>

    <UiModal v-model="renewOpen" :title="`续签协议 · ${renewTarget.id || ''}`" size="lg">
      <div class="pv-form-grid">
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">新协议开始</label>
          <input v-model="renew.start" type="date" class="ui-input" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">新协议结束</label>
          <input v-model="renew.end" type="date" class="ui-input" />
        </div>
        <div class="ui-field pv-span-2">
          <div class="ui-text--tertiary">续签将生成一份新的待签署协议，原协议状态置为已终止，零工需重新完成电子签。</div>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="renewOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="doRenew">生成续签协议</button>
      </template>
    </UiModal>

    <UiModal v-model="batchOpen" title="批量发起签署" size="lg">
      <div class="pv-form-grid">
        <div class="ui-field pv-span-2">
          <label class="ui-field__label">协议模板</label>
          <select v-model="batchTpl" class="ui-select">
            <option v-for="t in store.tpls" :key="t.id" :value="t.id">{{ t.id }} · {{ t.name }} {{ t.ver }}</option>
          </select>
        </div>
      </div>
      <div class="pv-table-wrap" style="margin-top: 12px">
        <table class="ui-table">
          <thead><tr><th style="width: 52px">选择</th><th>零工</th><th>缺失项</th><th>当前主协议</th></tr></thead>
          <tbody>
            <tr v-for="w in batchCands" :key="w.id">
              <td><label class="ui-check"><input v-model="batchPicks" type="checkbox" :value="w.id" /><span class="ui-check__box"></span></label></td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-strong">{{ w.name }}</div>
                  <div class="pv-cell__sub pv-num">{{ w.id }} · {{ w.city }}</div>
                </div>
              </td>
              <td>{{ missOf(w).join(' + ') || '—' }}</td>
              <td>
                <template v-if="mainOf(w)"><UiTag :text="mainOf(w).agreeType" /><div class="pv-cell__sub">{{ mainOf(w).status }}</div></template>
                <span v-else class="ui-text--tertiary">未签</span>
              </td>
            </tr>
            <tr v-if="!batchCands.length"><td colspan="4"><div class="pv-empty-cell">所有零工的协议都已齐套</div></td></tr>
          </tbody>
        </table>
      </div>
      <div class="ui-text--tertiary" style="margin-top: 10px; font-size: 12px">推送后由电子签平台发送签署链接，回调后协议自动置为「生效中」。</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="batchOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="doBatch">发起签署</button>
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
import { addMonths, today } from '@/utils/bizFormat'
import { toastOk, toastWarn } from '@/utils/toast'
import { tagOf } from '../tag'

const TABS = [
  { key: 'all', label: '全部协议' },
  { key: 'labor', label: '劳务协议' },
  { key: 'auth', label: '实名与授权' },
  { key: 'expire', label: '到期提醒' }
]

const store = useFlexStore()
const tab = ref('all')
const draft = reactive({ kw: '', status: '' })
const applied = reactive({ kw: '', status: '' })
const page = ref(1)
const size = ref(10)

function workerOf(a) {
  return store.workerById(a?.worker)
}
function tplOf(a) {
  return store.tpls.find((t) => t.id === a?.tplId)
}
function daysTo(end) {
  if (!end) return 99999
  return Math.ceil((new Date(end) - new Date(today())) / 86400000)
}
function isExpired(a) {
  return a.status === '已过期' || daysTo(a.end) < 0
}
function isMain(a) {
  return ['劳务协议', '个体户·委托代征'].includes(a.agreeType)
}
const expiring = computed(() =>
  store.agrees.filter((a) => isMain(a) && (a.status === '已过期' || (a.status === '生效中' && daysTo(a.end) <= 60)))
)
const mainCount = computed(() => store.agrees.filter(isMain).length)
const mainActive = computed(() => store.agrees.filter((a) => isMain(a) && a.status === '生效中').length)
const mainPending = computed(() => store.agrees.filter((a) => isMain(a) && a.status === '待签署').length)
const pendingCount = computed(() => store.agrees.filter((a) => a.status === '待签署').length)

const filtered = computed(() =>
  store.agrees.filter((a) => {
    if (tab.value === 'labor' && !['劳务协议', '个体户·委托代征'].includes(a.agreeType)) return false
    if (tab.value === 'auth' && !['实名与电子签授权书', '个人信息处理同意书'].includes(a.agreeType)) return false
    if (tab.value === 'expire' && !(isMain(a) && (a.status === '已过期' || (a.status === '生效中' && daysTo(a.end) <= 60)))) return false
    if (applied.status && a.status !== applied.status) return false
    if (applied.kw) {
      const w = workerOf(a)
      const hay = [a.id, w?.name, w?.id].join(' ')
      if (!hay.includes(applied.kw)) return false
    }
    return true
  })
)
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

function expiryText(a) {
  if (a.status === '已过期' || daysTo(a.end) < 0) return '已过期'
  const d = daysTo(a.end)
  if (d <= 60) return `${d} 天后到期`
  return ''
}
function switchTab(v) {
  tab.value = v
  page.value = 1
}
function apply() {
  applied.kw = draft.kw.trim()
  applied.status = draft.status
  page.value = 1
}
function reset() {
  draft.kw = ''
  draft.status = ''
  apply()
}

const current = ref({})
const viewOpen = ref(false)
function openView(a) {
  current.value = a
  viewOpen.value = true
}
function sign(a) {
  store.signAgree(a.id)
  viewOpen.value = false
  toastOk('协议已登记签署')
}

const renewOpen = ref(false)
const renewTarget = ref({})
const renew = reactive({ start: '', end: '' })
function openRenew(a) {
  renewTarget.value = a
  renew.start = daysTo(a.end) > 0 ? a.end : today()
  renew.end = addMonths(renew.start, 12)
  renewOpen.value = true
}
function renewFromView() {
  const a = current.value
  viewOpen.value = false
  openRenew(a)
}
function exportLedger() {
  const cols = [
    ['协议编号', (a) => a.id],
    ['协议类型', (a) => a.agreeType],
    ['零工编号', (a) => a.worker],
    ['零工姓名', (a) => workerOf(a)?.name || ''],
    ['所在城市', (a) => workerOf(a)?.city || ''],
    ['模板编号', (a) => a.tplId],
    ['模板版本', (a) => a.tplVer],
    ['开始日期', (a) => a.start],
    ['结束日期', (a) => a.end || ''],
    ['签署方式', (a) => a.signWay],
    ['签署平台', (a) => a.signPlatform],
    ['签署时间', (a) => a.signedAt || ''],
    ['个税口径', (a) => a.taxWay || ''],
    ['状态', (a) => a.status],
    ['续签来源', (a) => a.renewFrom || '']
  ]
  const cell = (v) => {
    const s = v == null ? '' : String(v)
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const lines = [cols.map((c) => cell(c[0])).join(',')]
  store.agrees.forEach((a) => lines.push(cols.map((c) => cell(c[1](a))).join(',')))
  const d = new Date()
  const p = (n) => (n < 10 ? '0' : '') + n
  const stamp = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}`
  const blob = new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const el = document.createElement('a')
  el.href = url
  el.download = `灵活用工_签署台账_${stamp}.csv`
  document.body.appendChild(el)
  el.click()
  setTimeout(() => {
    if (el.parentNode) el.parentNode.removeChild(el)
    URL.revokeObjectURL(url)
  }, 200)
  toastOk(`签署台账已导出（${store.agrees.length} 份，含协议类型、模板版本、签署时间与个税口径）`)
}
function doRenew() {
  if (!renew.start || !renew.end) {
    toastWarn('请选择续签起止日期')
    return
  }
  store.renewAgree(renewTarget.value.id, { start: renew.start, end: renew.end })
  renewOpen.value = false
  toastOk('续签协议已生成，等待零工签署')
}

const batchOpen = ref(false)
const batchTpl = ref('TPL-FL-01')
const batchPicks = ref([])
function mainOf(w) {
  return store.agrees.find((a) => a.worker === w.id && isMain(a))
}
function missOf(w) {
  const miss = []
  const m = mainOf(w)
  if (!m || m.status !== '生效中') miss.push('主协议')
  if (w.realNameStatus !== '已认证') miss.push('实名授权')
  return miss
}
const batchCands = computed(() => store.workers.filter((w) => missOf(w).length))
function openBatch() {
  batchPicks.value = batchCands.value.map((w) => w.id)
  batchTpl.value = 'TPL-FL-01'
  batchOpen.value = true
}
function doBatch() {
  if (!batchPicks.value.length) {
    toastWarn('请至少勾选一名零工')
    return
  }
  const tpl = store.tpls.find((t) => t.id === batchTpl.value)
  if (!tpl) return
  batchPicks.value.forEach((wid) => {
    store.addAgree({
      worker: wid, agreeType: tpl.agreeType, tplId: tpl.id,
      start: today(), end: '2027-10-31'
    })
  })
  batchOpen.value = false
  toastOk(`已向 ${batchPicks.value.length} 名零工发起「${tpl.name}」签署`)
}
</script>

<style scoped>
.tpl-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}
.tpl-card {
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.tpl-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 2px;
}
.tpl-card__name {
  font-weight: 600;
  font-size: 14px;
}
.sl-section {
  font-size: 13px;
  font-weight: 600;
  margin: 16px 0 8px;
  padding-left: 8px;
  border-left: 3px solid var(--primary);
}
.sl-points {
  font-size: 13px;
  line-height: 1.9;
  color: var(--foreground);
}
.text-danger {
  color: var(--palette-error-6);
}
.ui-tabs {
  display: flex;
  gap: 4px;
  border-bottom: 1px solid var(--color-border-2);
}
</style>
