<template>
  <div>
    <PageHead title="健康服务名单">
      <button type="button" class="ui-btn ui-btn--default" @click="toastOk('体检名单导出任务已生成')">导出</button>
      <button type="button" class="ui-btn ui-btn--default" @click="openBookAll()">HR 代预约</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="openReport()">报送体检名单</button>
    </PageHead>

    <StatStrip :items="statItems" />

    <div class="ui-card" style="margin-bottom: 12px">
      <div class="ui-card__body" style="padding-bottom: 12px">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">客户</span>
              <select v-model="filters.customerId" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="apply">
                <option value="">全部</option>
                <option v-for="c in store.clients" :key="c.id" :value="c.id">{{ c.short }}</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">套餐</span>
              <select v-model="filters.pkg" class="ui-select pv-filter__ctrl" @change="apply">
                <option value="">全部</option>
                <option v-for="v in packages" :key="v" :value="v">{{ v }}</option>
              </select>
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
          </div>
        </div>
      </div>
    </div>

    <div class="ui-card">
      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>名额编号</th>
              <th>项目 / 客户</th>
              <th>套餐</th>
              <th>供应商</th>
              <th class="pv-num">购买名额</th>
              <th class="pv-num">已报送</th>
              <th class="pv-num">剩余</th>
              <th class="pv-num">已到检</th>
              <th class="pv-num">名额费</th>
              <th class="pv-num">使用率</th>
              <th style="text-align: right">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="h in pageRows" :key="h.id">
              <td class="pv-strong">{{ h.id }}</td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ h.project }}</div>
                  <div class="pv-cell__sub">{{ clientName(h.project) }}</div>
                </div>
              </td>
              <td>{{ h.pkg }}</td>
              <td>{{ h.vendor }}</td>
              <td class="pv-num">{{ h.quota }}</td>
              <td class="pv-num">{{ h.issued }}</td>
              <td class="pv-num">{{ h.quota - h.issued }}</td>
              <td class="pv-num">{{ checkedOf(h) }}</td>
              <td class="pv-num">{{ money0(h.quota * h.price) }}</td>
              <td class="pv-num">{{ pct(h.quota ? h.issued / h.quota : 0) }}</td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openMembers(h)">人员明细</button>
                  <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openReport(h)">报送名单</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length"><td colspan="11" class="pv-empty-cell">没有符合条件的体检名额</td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <!-- 报送名单 -->
    <UiModal v-model="reportOpen" title="报送体检名单" size="lg">
      <div class="pv-form-grid">
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">体检名额</span>
          <select v-model="reportHpId" class="ui-select" @change="syncReportHp">
            <option v-for="h in store.healthPlan" :key="h.id" :value="h.id">{{ h.id }} · {{ h.project }} · {{ h.pkg }}（剩 {{ h.quota - h.issued }}）</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">体检套餐</span>
          <select v-model="reportForm.pkg" class="ui-select" @change="onReportPkg">
            <option v-for="p in healthPackages" :key="p.id" :value="p.name">{{ p.name }} · {{ money0(p.price) }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">体检机构</span>
          <input v-model="reportForm.vendor" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">城市</span>
          <input v-model="reportForm.city" class="ui-input" />
        </label>
        <label class="ui-field" style="grid-column: span 2">
          <span class="ui-field__label">名单来源</span>
          <select v-model="reportForm.source" class="ui-select">
            <option>员工管理</option>
            <option>客户 Excel 名单</option>
            <option>手工录入</option>
          </select>
        </label>
        <label class="ui-field" style="grid-column: span 2">
          <span class="ui-field__label ui-field__label--required">体检名单（每行一人：姓名,证件号,部门,手机号）</span>
          <textarea v-model="reportForm.text" class="ui-textarea" rows="6" placeholder="李娜,310101199001011234,市场部,138****0001&#10;王芳,310101199202023456,人力资源部,138****0002"></textarea>
        </label>
      </div>
      <div v-if="reportHp" class="calc-box">
        <span>当前名额：<b>{{ reportHp.quota }}</b> · 已报送：<b>{{ reportHp.issued }}</b> · 剩余：<b>{{ reportHp.quota - reportHp.issued }}</b></span>
        <span>本次解析：<b>{{ parsedRoster.length }}</b> 人（去重后 {{ dedupRoster.length }} 人）</span>
        <span>按套餐价计：<b>{{ money0(dedupRoster.length * reportPrice) }}</b></span>
      </div>
      <div class="pv-note" style="margin-top: 10px">报送名单即占用名额；同一项目同一姓名不重复报送；本次人数超出剩余名额时整批阻断，不会部分报送。报送成功后生成「名单报送」交付凭证，名单状态为待预约。仅到检计费，爽约不计费但保留名单。</div>
      <p v-if="err" class="ui-field__error" style="margin-top: 8px">{{ err }}</p>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="reportOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitReport">确认报送</button>
      </template>
    </UiModal>

    <!-- HR 代预约 -->
    <UiModal v-model="bookAllOpen" title="HR 代预约" size="lg">
      <p class="modal-lead">为{{ bookAllHp ? ` ${bookAllHp.id} · ${bookAllHp.pkg}` : '全部名额' }}下待预约人员统一登记预约；已预约 / 已到检 / 已爽约人员不受影响。</p>
      <div class="pv-form-grid">
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">预约日期</span>
          <input v-model="bookAllDate" type="date" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">待预约人数</span>
          <input :value="bookAllTargets.length" class="ui-input" disabled />
        </label>
      </div>
      <div class="pv-note" style="margin-top: 10px">代预约仅登记预约日期并把状态置为「已预约」，到检后才计费；爽约不计费但占用名额，需人工标记。</div>
      <p v-if="err" class="ui-field__error" style="margin-top: 8px">{{ err }}</p>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="bookAllOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitBookAll">确认预约</button>
      </template>
    </UiModal>

    <!-- 预约 -->
    <UiModal v-model="bookOpen" title="登记预约" size="lg">
      <template v-if="actionMember">
        <p class="modal-lead">{{ actionMember.person }} · {{ actionMember.dept }} · {{ actionMember.pkg }} · {{ actionMember.vendor }}（{{ actionMember.city }}）</p>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">预约日期</span>
          <input v-model="bookDate" type="date" class="ui-input" />
        </label>
        <div class="pv-note" style="margin-top: 10px">预约后状态变为「已预约」；到检登记后才计费。</div>
        <p v-if="err" class="ui-field__error" style="margin-top: 8px">{{ err }}</p>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="bookOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitBook">确认预约</button>
      </template>
    </UiModal>

    <!-- 到检登记 -->
    <UiModal v-model="checkinOpen" title="到检登记" size="lg">
      <template v-if="actionMember">
        <p class="modal-lead">{{ actionMember.person }} · {{ actionMember.pkg }} · 预约日 {{ actionMember.booking }}</p>
        <div class="pv-form-grid">
          <label class="ui-field">
            <span class="ui-field__label ui-field__label--required">到检日期</span>
            <input v-model="checkinForm.date" type="date" class="ui-input" />
          </label>
          <label class="ui-field">
            <span class="ui-field__label ui-field__label--required">体检号</span>
            <input v-model="checkinForm.checkNo" class="ui-input" placeholder="如：TJ-20261215-018" />
          </label>
        </div>
        <div class="pv-note" style="margin-top: 10px">到检即计费：按套餐价 {{ money0(actionMember.price) }} 计入到检计费；爽约不计费但保留名单。</div>
        <p v-if="err" class="ui-field__error" style="margin-top: 8px">{{ err }}</p>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="checkinOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitCheckin">确认到检</button>
      </template>
    </UiModal>

    <!-- 报告回传 -->
    <UiModal v-model="reportMemberOpen" title="报告回传" size="lg">
      <template v-if="actionMember">
        <p class="modal-lead">{{ actionMember.person }} · {{ actionMember.pkg }} · 到检日 {{ actionMember.check }}</p>
        <div class="pv-form-grid">
          <label class="ui-field">
            <span class="ui-field__label ui-field__label--required">报告编号</span>
            <input v-model="memberReportForm.reportId" class="ui-input" placeholder="如：RP-2026-1215-006" />
          </label>
          <label class="ui-field">
            <span class="ui-field__label ui-field__label--required">出具日期</span>
            <input v-model="memberReportForm.date" type="date" class="ui-input" />
          </label>
          <label class="ui-field" style="grid-column: span 2">
            <span class="ui-field__label">异常提示</span>
            <select v-model="memberReportForm.abnormal" class="ui-select">
              <option :value="false">无异常</option>
              <option :value="true">有异常提示（需进一步复查）</option>
            </select>
          </label>
        </div>
        <div class="pv-note" style="margin-top: 10px">客户 HR 不见报告内容，仅见“已出 / 未出 + 有无异常提示”；报告编号由体检机构回传。</div>
        <p v-if="err" class="ui-field__error" style="margin-top: 8px">{{ err }}</p>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="reportMemberOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitMemberReport">确认回传</button>
      </template>
    </UiModal>

    <!-- 人员详情 -->
    <UiModal v-model="memberDetailOpen" title="体检人员详情" size="lg">
      <template v-if="actionMember">
        <div class="ui-desc pv-kv pv-kv--2">
          <div class="ui-desc__item"><div class="ui-desc__label">姓名 / 部门</div><div class="ui-desc__value">{{ actionMember.person }} · {{ actionMember.dept }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">项目</div><div class="ui-desc__value">{{ actionMember.project }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">套餐 / 价格</div><div class="ui-desc__value">{{ actionMember.pkg }} · {{ money0(actionMember.price) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">机构 / 城市</div><div class="ui-desc__value">{{ actionMember.vendor }} · {{ actionMember.city }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">预约 / 到检</div><div class="ui-desc__value">{{ actionMember.booking }} / {{ actionMember.check }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">体检号</div><div class="ui-desc__value">{{ actionMember.checkNo || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">报告编号 / 出具</div><div class="ui-desc__value">{{ actionMember.reportId }} / {{ actionMember.report }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">异常提示 / 状态</div><div class="ui-desc__value">{{ actionMember.abnormal ? '有异常' : '无异常' }} · {{ actionMember.state }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">计费口径</div><div class="ui-desc__value">{{ ['已到检', '报告已出'].includes(actionMember.state) ? `到检计费 ${money0(actionMember.price)}` : actionMember.state === '已爽约' ? '爽约不计费（保留名单）' : '未到检不计费' }}</div></div>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="memberDetailOpen = false">关闭</button>
      </template>
    </UiModal>

    <UiConfirm
      v-model="noshowOpen"
      title="标记爽约"
      :text="noshowTarget ? `确认将 ${noshowTarget.person} 标记为已爽约？` : ''"
      extra="爽约不计费、不产生计费事件，但保留在名单里并占用名额，供客户核对人数。"
      ok-text="确认爽约"
      @confirm="confirmNoshow"
    />

    <HealthDetailModal v-model="detailOpen" :hp="current" @action="onDetailAction" />
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import PageHead from '@/components/ui/PageHead.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiConfirm from '@/components/ui/UiConfirm.vue'
import StatStrip from '../components/StatStrip.vue'
import HealthDetailModal from '../components/HealthDetailModal.vue'
import { useWelfareStore } from '@/stores/welfare'
import { money0, pct, todayStr } from '../status'
import { toastOk, toastWarn } from '@/utils/toast'

const store = useWelfareStore()
const route = useRoute()
const filters = reactive({ customerId: '', pkg: '' })
const applied = reactive({ customerId: '', pkg: '' })
const page = ref(1)
const size = ref(10)
const err = ref('')

const clientName = (projectId) => {
  const p = store.projectById(projectId)
  return p ? store.clientById(p.customerId)?.short || '—' : '—'
}
function checkedOf(hp) {
  return store.health.filter((x) => x.project === hp.project && x.pkg === hp.pkg && ['已到检', '报告已出'].includes(x.state)).length
}
const packages = computed(() => [...new Set(store.healthPlan.map((h) => h.pkg))])
const filtered = computed(() => {
  let list = store.healthPlan.slice()
  if (applied.customerId) list = list.filter((h) => store.projectById(h.project)?.customerId === applied.customerId)
  if (applied.pkg) list = list.filter((h) => h.pkg === applied.pkg)
  return list
})
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

function apply() {
  Object.assign(applied, filters)
  page.value = 1
}
function reset() {
  Object.assign(filters, { customerId: '', pkg: '' })
  apply()
}

const statItems = computed(() => {
  const quota = store.healthPlan.reduce((s, h) => s + h.quota, 0)
  const issued = store.healthPlan.reduce((s, h) => s + h.issued, 0)
  const total = store.health.length
  const checked = store.health.filter((h) => h.check && h.check !== '—').length
  const reported = store.health.filter((h) => h.state === '报告已出').length
  const noShow = store.health.filter((h) => h.state === '已爽约').length
  const toBook = store.health.filter((h) => h.state === '待预约').length
  const abnormal = store.health.filter((h) => h.abnormal).length
  return [
    { label: '购买名额', value: `${quota}<span style="font-size:12px;font-weight:400"> 人</span>`, foot: `已报送 ${issued} 人 · 剩 ${quota - issued} 人` },
    { label: '已到检计费', value: `${checked}<span style="font-size:12px;font-weight:400"> 人</span>`, foot: `到检率 ${pct(total ? checked / total : 0)}`, tone: 'success' },
    { label: '报告已出', value: `${reported}<span style="font-size:12px;font-weight:400"> 份</span>`, foot: `异常提示 ${abnormal} 人` },
    { label: '爽约 / 待预约', value: `${noShow} / ${toBook}`, foot: '爽约不计费但保留名单', tone: 'warn' }
  ]
})

/* ---------- 报送名单 ---------- */
const healthPackages = computed(() => store.catalog.filter((c) => c.type === '体检套餐' && c.status === '启用'))
const reportOpen = ref(false)
const reportHpId = ref('')
const reportForm = reactive({ pkg: '', vendor: '', city: '上海', source: '员工管理', text: '' })
const reportHp = computed(() => store.healthPlan.find((h) => h.id === reportHpId.value))
const reportPrice = computed(() => healthPackages.value.find((p) => p.name === reportForm.pkg)?.price || reportHp.value?.price || 0)

function openReport(hp) {
  const target = hp || store.healthPlan[0]
  if (!target) return
  reportHpId.value = target.id
  reportForm.pkg = target.pkg
  reportForm.vendor = target.vendor
  reportForm.city = '上海'
  reportForm.source = '员工管理'
  reportForm.text = ''
  err.value = ''
  reportOpen.value = true
}
function syncReportHp() {
  const hp = reportHp.value
  if (!hp) return
  reportForm.pkg = hp.pkg
  reportForm.vendor = hp.vendor
}
function onReportPkg() {
  const pkg = healthPackages.value.find((p) => p.name === reportForm.pkg)
  if (pkg) reportForm.vendor = pkg.vendor
}
const parsedRoster = computed(() => {
  return reportForm.text
    .split(/\n/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((line) => {
      const parts = line.split(/[,，\t]/).map((s) => s.trim())
      return { person: parts[0] || '', idNo: parts[1] || '', dept: parts[2] || '—', raw: line }
    })
})
const dedupRoster = computed(() => {
  const seen = new Set()
  const out = []
  parsedRoster.value.forEach((r) => {
    if (!r.person || !r.idNo) return
    if (seen.has(r.person)) return
    seen.add(r.person)
    out.push(r)
  })
  return out
})
function submitReport() {
  if (!reportHp.value) { err.value = '请选择体检名额'; return }
  if (!reportForm.pkg) { err.value = '请选择体检套餐'; return }
  if (!reportForm.vendor.trim()) { err.value = '请填写体检机构'; return }
  if (!reportForm.text.trim()) { err.value = '请填写体检名单，每行一人'; return }
  const bad = parsedRoster.value.find((r) => !r.person || !r.idNo)
  if (bad) { err.value = `名单行缺少姓名或证件号：${bad.raw}`; return }
  const result = store.reportHealthRoster(reportHp.value.project, {
    hpId: reportHp.value.id,
    pkg: reportForm.pkg,
    vendor: reportForm.vendor.trim(),
    city: reportForm.city.trim() || '待定',
    price: reportPrice.value,
    rows: parsedRoster.value
  })
  if (!result.ok) {
    err.value = result.message
    return
  }
  reportOpen.value = false
  toastOk(`已报送 ${result.added} 人，生成名单报送凭证${result.skipped ? `，跳过重复或已在册 ${result.skipped} 人` : ''}`)
}

/* ---------- 人员详情与动作 ---------- */
const detailOpen = ref(false)
const current = ref(null)
function openMembers(hp) {
  current.value = hp
  detailOpen.value = true
}
function onDetailAction(payload) {
  if (payload.type === 'export') {
    toastOk('当前页签导出任务已生成')
    return
  }
  if (payload.type === 'roster') {
    openReport(payload.hp)
    return
  }
  if (payload.type === 'bookAll') {
    openBookAll(payload.hp)
    return
  }
  actionMember.value = payload.member
  err.value = ''
  if (payload.type === 'book') {
    bookDate.value = todayStr()
    bookOpen.value = true
  } else if (payload.type === 'checkin') {
    checkinForm.date = todayStr()
    checkinForm.checkNo = ''
    checkinOpen.value = true
  } else if (payload.type === 'report') {
    memberReportForm.reportId = ''
    memberReportForm.date = todayStr()
    memberReportForm.abnormal = false
    reportMemberOpen.value = true
  } else if (payload.type === 'detail') {
    memberDetailOpen.value = true
  } else if (payload.type === 'noshow') {
    noshowTarget.value = payload.member
    noshowOpen.value = true
  }
}

const actionMember = ref(null)
const bookOpen = ref(false)
const bookDate = ref(todayStr())
function submitBook() {
  if (!bookDate.value) { err.value = '请选择预约日期'; return }
  store.healthBook(actionMember.value, bookDate.value)
  bookOpen.value = false
  toastOk(`${actionMember.value.person} 已预约 ${bookDate.value}`)
}

const checkinOpen = ref(false)
const checkinForm = reactive({ date: todayStr(), checkNo: '' })
function submitCheckin() {
  if (!checkinForm.date) { err.value = '请选择到检日期'; return }
  if (!checkinForm.checkNo.trim()) { err.value = '请填写体检号'; return }
  store.healthCheckIn(actionMember.value, { date: checkinForm.date, checkNo: checkinForm.checkNo.trim() })
  checkinOpen.value = false
  toastOk(`${actionMember.value.person} 到检已登记，计费 ${money0(actionMember.value.price)}`)
}

const reportMemberOpen = ref(false)
const memberReportForm = reactive({ reportId: '', date: todayStr(), abnormal: false })
function submitMemberReport() {
  if (!memberReportForm.reportId.trim()) { err.value = '请填写报告编号'; return }
  if (!memberReportForm.date) { err.value = '请选择出具日期'; return }
  store.healthReport(actionMember.value, { reportId: memberReportForm.reportId.trim(), date: memberReportForm.date, abnormal: memberReportForm.abnormal })
  reportMemberOpen.value = false
  toastOk(`${actionMember.value.person} 报告已回传${memberReportForm.abnormal ? '（有异常提示）' : ''}`)
}

const memberDetailOpen = ref(false)
const noshowOpen = ref(false)
const noshowTarget = ref(null)
function confirmNoshow() {
  if (noshowTarget.value) {
    noshowTarget.value.state = '已爽约'
    toastOk(`${noshowTarget.value.person} 已标记爽约，不计费`)
  }
}

/* ---------- HR 代预约 ---------- */
const bookAllOpen = ref(false)
const bookAllHp = ref(null)
const bookAllDate = ref(todayStr())
const bookAllTargets = computed(() => {
  const hp = bookAllHp.value
  return store.health.filter((h) => {
    if (h.state !== '待预约') return false
    if (!hp) return true
    return h.project === hp.project && h.pkg === hp.pkg
  })
})
function openBookAll(hp) {
  bookAllHp.value = hp || null
  bookAllDate.value = todayStr()
  err.value = ''
  bookAllOpen.value = true
}
function submitBookAll() {
  if (!bookAllDate.value) { err.value = '请选择预约日期'; return }
  if (!bookAllTargets.value.length) { err.value = '没有待预约人员'; return }
  const list = bookAllTargets.value.slice()
  list.forEach((m) => store.healthBook(m, bookAllDate.value))
  bookAllOpen.value = false
  toastOk(`已为 ${list.length} 人登记预约 ${bookAllDate.value}`)
}

onMounted(() => {
  if (route.query.new === '1') {
    const proj = route.query.project ? String(route.query.project) : ''
    const hp = store.healthPlan.find((h) => h.project === proj)
    openReport(hp || store.healthPlan[0])
  } else if (route.query.hp) {
    const hp = store.healthPlan.find((h) => h.id === String(route.query.hp))
    if (hp) openMembers(hp)
  } else if (route.query.filter === 'pending') {
    const hp = store.healthPlan.find((h) => store.health.some((x) => x.project === h.project && x.pkg === h.pkg && ['待预约', '已爽约'].includes(x.state)))
    if (hp) openMembers(hp)
  }
})
</script>

<style scoped>
.modal-lead {
  margin: 0 0 12px;
  color: #595959;
  font-size: 13px;
}
.calc-box {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 22px;
  padding: 9px 12px;
  margin-top: 10px;
  background: #fafafa;
  border: 1px solid #f0f0f0;
  border-radius: 6px;
  font-size: 13px;
  color: #595959;
}

.pv-note {
  display: block;
  padding: 9px 12px;
  border: 1px dashed #d9d9d9;
  border-radius: 8px;
  background: #fafafa;
  color: #595959;
  font-size: 12px;
  line-height: 1.75;
}
.pv-note b {
  color: #262626;
}
</style>
