<template>
  <div>
    <PageHead title="福利项目看板">
      <button type="button" class="ui-btn ui-btn--default" @click="toastOk('看板导出任务已生成')">导出</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="openCreate">＋ 新建福利项目</button>
    </PageHead>

    <div class="ui-card dash-stats">
      <div class="dash-stats__row">
        <div class="dash-stats__cell">
          <div class="dash-stats__label">交付中项目 / 覆盖人数</div>
          <div class="dash-stats__value"><b>{{ activeCount }}</b> 个 / <b>{{ activeHead }}</b> 人</div>
          <div class="dash-stats__sub">草稿 {{ draftCount }} 个</div>
        </div>
        <div class="dash-stats__cell">
          <div class="dash-stats__label">预算 / 已发生</div>
          <div class="dash-stats__value">{{ money0(budgetTotal) }} / <span style="color: #d46b08">{{ money0(occurredTotal) }}</span></div>
          <div class="dash-stats__sub">执行率 {{ pct(budgetTotal ? occurredTotal / budgetTotal : 0) }}</div>
        </div>
        <div class="dash-stats__cell">
          <div class="dash-stats__label">商业险在保 / 保单</div>
          <div class="dash-stats__value"><b>{{ insuredTotal }}</b> 人 / <b>{{ activePolicies }}</b> 张</div>
          <div class="dash-stats__sub">待承保 {{ pendingPolicies }} 张</div>
        </div>
        <div class="dash-stats__cell">
          <div class="dash-stats__label">弹性核销率 / 采购批次</div>
          <div class="dash-stats__value"><b>{{ pct(redeemRate) }}</b> / <b>{{ orderedBatches }}</b> 批</div>
          <div class="dash-stats__sub">未下单 {{ pendingBatches }} 批</div>
        </div>
        <div class="dash-stats__cell">
          <div class="dash-stats__label">体检到检 / 名额</div>
          <div class="dash-stats__value"><b>{{ checked }}</b> / <b>{{ quotaTotal }}</b> 人</div>
          <div class="dash-stats__sub">已报送 {{ issuedTotal }} 人</div>
        </div>
        <div class="dash-stats__cell">
          <div class="dash-stats__label">待出账 / 待推送</div>
          <div class="dash-stats__value" style="color: #d46b08">{{ money0(todoAr.ready) }} / {{ pendingBills.length }} 张</div>
          <div class="dash-stats__sub">未触达 {{ money0(todoAr.untouched) }} · 待红冲 {{ money0(todoAr.red) }}</div>
        </div>
      </div>
    </div>

    <div class="ui-card" style="margin-bottom: 14px">
      <div class="ui-card__body">
        <p class="dash-title">一、项目总览</p>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead>
              <tr>
                <th>项目号</th>
                <th>客户</th>
                <th>项目名称</th>
                <th>方案</th>
                <th class="pv-num">覆盖</th>
                <th class="pv-num">预算</th>
                <th class="pv-num">已发生</th>
                <th class="pv-num">执行率</th>
                <th>状态</th>
                <th style="text-align: right">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="p in store.projects" :key="p.id">
                <td class="pv-strong">{{ p.id }}</td>
                <td>{{ clientName(p.customerId) }}</td>
                <td>{{ p.name }}</td>
                <td>{{ schemeText(p) }}</td>
                <td class="pv-num">{{ p.headcount }} 人</td>
                <td class="pv-num">{{ p.budget == null ? '按实结算' : money0(p.budget) }}</td>
                <td class="pv-num">{{ occurred(p) ? money0(occurred(p)) : '—' }}</td>
                <td class="pv-num">{{ rateText(p) }}</td>
                <td><UiTag :text="p.status" :type="tagType(p.status)" /></td>
                <td>
                  <div class="pv-ops">
                    <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openDetail(p)">项目主档</button>
                    <button v-if="p.status === '草稿'" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="activate(p)">立项</button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="bars">
          <div v-for="p in bars" :key="p.id" class="bar">
            <div class="bar__head">
              <span>{{ p.id }}<span class="bar__dim"> 预算执行 {{ pct(p.rate) }}</span></span>
              <span class="bar__amt">{{ money0(p.occurred) }} / {{ money0(p.budget) }}</span>
            </div>
            <div class="bar__track"><div class="bar__fill" :style="{ width: Math.min(100, p.rate * 100) + '%' }"></div></div>
          </div>
        </div>
      </div>
    </div>

    <div class="ui-card" style="margin-bottom: 14px">
      <div class="ui-card__body">
        <p class="dash-title">二、三条业务线的交付形态</p>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead><tr><th>业务线</th><th>交付对象</th><th>我方职责</th><th>供应商侧</th><th>计费依据</th></tr></thead>
            <tbody>
              <tr v-for="l in LINES_TABLE" :key="l.line">
                <td class="pv-strong">{{ l.line }}</td>
                <td>{{ l.target }}</td>
                <td>{{ l.duty }}</td>
                <td>{{ l.supplier }}</td>
                <td>{{ l.basis }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="ui-card">
      <div class="ui-card__body">
        <p class="dash-title">三、待办</p>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead><tr><th>事项</th><th>对象</th><th>说明</th><th>处理</th></tr></thead>
            <tbody>
              <tr v-for="t in todoRows" :key="t.key">
                <td><UiTag :text="t.label" :type="t.tone" /></td>
                <td class="pv-strong">{{ t.target }}</td>
                <td>{{ t.desc }}</td>
                <td>
                  <button v-if="t.action !== '—'" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="handleTodo(t.key)">{{ t.action }}</button>
                  <span v-else class="pv-cell__sub">—</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <UiModal v-model="createOpen" title="新建福利项目" size="lg">
      <div class="pv-form-grid">
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">客户</span>
          <select v-model="form.customerId" class="ui-select" @change="onCustomer">
            <option v-for="c in store.clients" :key="c.id" :value="c.id">{{ c.short }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">业务类型</span>
          <select v-model="form.bizType" class="ui-select">
            <option>员工福利</option><option>灵活用工</option>
          </select>
        </label>
        <label class="ui-field" style="grid-column: span 2">
          <span class="ui-field__label">服务方案（只读继承费率与福利包）</span>
          <select v-model="form.schemeCode" class="ui-select" @change="onScheme">
            <option value="">不关联服务方案</option>
            <option v-for="s in schemeOptions" :key="s.code" :value="s.code">{{ s.planId }} · {{ s.code }} · {{ s.name }}（{{ s.ver }}）</option>
          </select>
        </label>
        <label class="ui-field" style="grid-column: span 2">
          <span class="ui-field__label ui-field__label--required">项目名称</span>
          <input v-model="form.name" class="ui-input" placeholder="如：华宇电子 2027 年度福利" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">覆盖人数</span>
          <input v-model="form.headcount" type="number" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">合同预算</span>
          <input v-model="form.budget" type="number" class="ui-input" placeholder="留空为按实结算" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">开始日期</span>
          <input v-model="form.start" type="date" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">结束日期</span>
          <input v-model="form.end" type="date" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">收费模式</span>
          <select v-model="form.chargeMode" class="ui-select">
            <option>单独收费</option><option>含在主项目报价</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">负责人</span>
          <input v-model="form.owner" class="ui-input" />
        </label>
      </div>
      <p v-if="form.planId" class="pv-section__hint" style="margin-top: 8px">已继承方案 {{ form.planId }} · 合同 {{ form.contract || '无' }} · 服务费率 {{ schemeRatio }}% · 立项后快照固化。</p>
      <p v-if="err" class="ui-field__error" style="margin-top: 8px">{{ err }}</p>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="createOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitCreate">创建</button>
      </template>
    </UiModal>

    <ProjectDetailModal v-model="detailOpen" :project-id="current?.id || ''" @navigate="onNavigate" />
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiModal from '@/components/ui/UiModal.vue'
import ProjectDetailModal from '../components/ProjectDetailModal.vue'
import { useWelfareStore } from '@/stores/welfare'
import { tagType, money0, pct, todayStr } from '../status'
import { projAr } from '../welfare'
import { toastOk } from '@/utils/toast'

const store = useWelfareStore()
const router = useRouter()
const LINES_TABLE = [
  { line: '商业险', target: '保单 + 被保险人名单', duty: '投保、批单（增/减/替换）、续保、理赔转交', supplier: '保险公司承保与理赔', basis: '在保人数 × 人均保费（批单增减）' },
  { line: '弹性福利', target: '采购批次 + 券码发放台账', duty: '按客户预算代采购、发放名单、核销回传、对账', supplier: '供应商小程序选品兑换与发货', basis: '人均额度 × 名单人数（或实际核销）' },
  { line: '健康服务', target: '体检名额 + 到人名单', duty: '名额采购、名单报送、到检与报告回传跟踪', supplier: '体检机构预约、到检、出报告', basis: '仅到检人次 × 套餐价，爽约不计费' }
]

const clientName = (id) => store.clientById(id)?.short || '—'
const schemeText = (p) => (p.kind === '附加项' ? `附加项 · ${p.name.split('·').pop().trim()}` : p.planId ? `${p.planId} ${p.ver || ''}` : '—')

function occurred(p) {
  const premium = store.policies.filter((x) => x.project === p.id && x.status !== '已到期').reduce((s, x) => s + x.premium, 0)
  const purchases = store.purchases.filter((x) => x.project === p.id).reduce((s, x) => s + x.amount, 0)
  const health = store.healthPlan.filter((x) => x.project === p.id).reduce((s, x) => s + x.quota * x.price, 0)
  return premium + purchases + health
}
function rateText(p) {
  if (p.budget == null) return '—'
  return pct(p.budget ? occurred(p) / p.budget : 0)
}
const bars = computed(() =>
  store.projects
    .filter((p) => p.budget != null && p.budget > 0)
    .map((p) => ({ id: p.id, budget: p.budget, occurred: occurred(p), rate: p.budget ? occurred(p) / p.budget : 0 }))
)

const activeProjects = computed(() => store.projects.filter((p) => p.status === '交付中'))
const activeCount = computed(() => activeProjects.value.length)
const activeHead = computed(() => activeProjects.value.reduce((s, p) => s + p.headcount, 0))
const draftCount = computed(() => store.projects.filter((p) => p.status === '草稿').length)
const budgetTotal = computed(() => store.projects.reduce((s, p) => s + (p.budget || 0), 0))
const occurredTotal = computed(() => store.projects.filter((p) => p.budget != null).reduce((s, p) => s + occurred(p), 0))
const activePolicies = computed(() => store.policies.filter((p) => p.status === '生效').length)
const pendingPolicies = computed(() => store.policies.filter((p) => p.status === '待承保').length)
const insuredTotal = computed(() => store.policies.filter((p) => p.status === '生效').reduce((s, p) => s + p.insured, 0))
const ordered = computed(() => store.purchases.filter((p) => p.state !== '待下单'))
const orderedBatches = computed(() => ordered.value.length)
const pendingBatches = computed(() => store.purchases.filter((p) => p.state === '待下单').length)
const redeemRate = computed(() => {
  const people = ordered.value.reduce((s, p) => s + p.people, 0)
  const redeemed = ordered.value.reduce((s, p) => s + p.redeemed, 0)
  return people ? redeemed / people : 0
})
const quotaTotal = computed(() => store.healthPlan.reduce((s, h) => s + h.quota, 0))
const issuedTotal = computed(() => store.healthPlan.reduce((s, h) => s + h.issued, 0))
const checked = computed(() => store.health.filter((h) => h.check && h.check !== '—').length)

const todoAr = computed(() => {
  const t = { pushed: 0, ready: 0, untouched: 0, red: 0, total: 0 }
  store.projects.forEach((p) => {
    const a = projAr(store, p.id)
    t.pushed += a.pushed
    t.ready += a.ready
    t.untouched += a.untouched
    t.red += a.red
    t.total += a.total
  })
  return t
})
const pendingBills = computed(() => store.bills.filter((b) => b.kind !== '内部核算单' && b.state === '已生成'))
const warnProjects = computed(() => store.projects.filter((p) => p.budget && occurred(p) / p.budget > 0.95))
const unreachedPurchases = computed(() => store.purchases.filter((p) => p.state === '已下单'))
const expiringPolicies = computed(() => store.policies.filter((p) => p.status === '生效' && p.end <= '2026-12-31'))
const pendingHealth = computed(() => store.health.filter((h) => ['待预约', '已爽约'].includes(h.state)))

const todoRows = computed(() => {
  const pendingProj = store.projects.find((p) => projAr(store, p.id).ready > 0)
  const readyBillableProj = store.projects.find((p) => store.events.some((e) => e.project === p.id && e.status === '待出账'))
  return [
    {
      key: 'budget', label: '预算接近上限', tone: warnProjects.value.length ? 'warning' : 'success',
      target: warnProjects.value.map((p) => p.id).join('、') || '—',
      desc: warnProjects.value.length ? '执行率 > 95%，新采购需先追加预算或调整覆盖人数' : '暂无执行率超 95% 的项目',
      action: warnProjects.value.length ? '查看项目' : '—'
    },
    {
      key: 'pending', label: '待出账事件', tone: (todoAr.value.ready || pendingBills.value.length) ? 'warning' : 'success',
      target: pendingBills.value.map((b) => b.id).join('、') || (readyBillableProj ? readyBillableProj.id : '—'),
      desc: `已交付未进客户账单：${money0(todoAr.value.ready)}，含已生成待推送的单据 ${pendingBills.value.length} 张`,
      action: (pendingBills.value.length || readyBillableProj) ? '去处理' : '—'
    },
    {
      key: 'purchase', label: '采购批次未回传', tone: unreachedPurchases.value.length ? 'warning' : 'success',
      target: unreachedPurchases.value.map((p) => p.id).join('、') || '—',
      desc: unreachedPurchases.value.length ? '无核销回传不得确认履约，也不得对账' : '所有已下单批次均已回传核销',
      action: unreachedPurchases.value.length ? '查看批次' : '—'
    },
    {
      key: 'policy', label: '保单即将到期', tone: expiringPolicies.value.length ? 'warning' : 'success',
      target: expiringPolicies.value.map((p) => p.policyNo).join('、') || '—',
      desc: expiringPolicies.value.length ? '保障期至 2026-12-31，续保需提前 30 天确认' : '暂无本年度内到期保单',
      action: expiringPolicies.value.length ? '发起续保' : '—'
    },
    {
      key: 'health', label: '体检未预约 / 爽约', tone: pendingHealth.value.length ? 'warning' : 'success',
      target: pendingHealth.value.map((h) => h.person).join('、') || '—',
      desc: pendingHealth.value.length ? '待预约与爽约均不计费，但占用名额' : '体检名单均已预约或到检',
      action: pendingHealth.value.length ? '去处理' : '—'
    }
  ]
})

function handleTodo(key) {
  if (key === 'budget' && warnProjects.value.length) {
    openDetail(warnProjects.value[0])
  } else if (key === 'pending') {
    if (pendingBills.value.length) {
      router.push({ name: 'module-page', params: { module: 'welfare', page: '福利账单' }, query: { open: pendingBills.value[0].id } })
    } else {
      const proj = store.projects.find((p) => store.events.some((e) => e.project === p.id && e.status === '待出账'))
      router.push({ name: 'module-page', params: { module: 'welfare', page: '福利账单' }, query: { generate: '1', project: proj?.id || '' } })
    }
  } else if (key === 'purchase' && unreachedPurchases.value.length) {
    router.push({ name: 'module-page', params: { module: 'welfare', page: '采购批次' }, query: { open: unreachedPurchases.value[0].id, action: 'return' } })
  } else if (key === 'policy' && expiringPolicies.value.length) {
    router.push({ name: 'module-page', params: { module: 'welfare', page: '商业险保单' }, query: { renew: expiringPolicies.value[0].id } })
  } else if (key === 'health') {
    router.push({ name: 'module-page', params: { module: 'welfare', page: '健康服务名单' }, query: { filter: 'pending' } })
  }
}

const createOpen = ref(false)
const err = ref('')
const form = reactive({ customerId: 'C-01', name: '', bizType: '员工福利', headcount: 100, budget: '', start: todayStr(), end: todayStr(), chargeMode: '单独收费', schemeCode: '', planId: '', scheme: '', ver: '', contract: '', snapshot: '', owner: '李静' })
const schemeOptions = computed(() => store.schemes.filter((s) => s.customerId === form.customerId && s.status === '启用'))
const schemeRatio = computed(() => store.schemes.find((s) => s.code === form.schemeCode)?.ratio || 0)

function openCreate() {
  Object.assign(form, { customerId: 'C-01', name: '', bizType: '员工福利', headcount: 100, budget: '', start: todayStr(), end: todayStr(), chargeMode: '单独收费', schemeCode: '', planId: '', scheme: '', ver: '', contract: '', snapshot: '', owner: '李静' })
  const s = schemeOptions.value[0]
  if (s) {
    form.schemeCode = s.code
    onScheme()
  }
  err.value = ''
  createOpen.value = true
}
function onCustomer() {
  form.schemeCode = ''
  form.planId = ''
  form.scheme = ''
  form.ver = ''
  form.contract = ''
  const s = schemeOptions.value[0]
  if (s) {
    form.schemeCode = s.code
    onScheme()
  }
}
function onScheme() {
  const s = store.schemes.find((x) => x.code === form.schemeCode)
  if (!s) {
    Object.assign(form, { planId: '', scheme: '', ver: '', contract: '', snapshot: '' })
    return
  }
  Object.assign(form, { planId: s.planId, scheme: s.code, ver: s.ver, contract: s.contractNo, snapshot: '' })
  if (!form.name.trim()) {
    const c = store.clientById(form.customerId)
    form.name = `${c?.short || ''} ${new Date().getFullYear() + 1} 年度福利`
  }
}
function submitCreate() {
  if (!form.name.trim()) {
    err.value = '请填写项目名称'
    return
  }
  if (!form.customerId) {
    err.value = '请选择客户'
    return
  }
  const s = store.schemes.find((x) => x.code === form.schemeCode)
  const lines = s ? [...new Set((s.pkgs || []).map((x) => x.line))] : ['商业险', '弹性福利', '健康服务']
  store.addProject({ ...form, lines, budget: form.budget === '' ? null : Number(form.budget), headcount: Number(form.headcount) || 0 })
  createOpen.value = false
  toastOk('福利项目已创建（草稿）')
}

const detailOpen = ref(false)
const current = ref(null)
function openDetail(p) {
  current.value = p
  detailOpen.value = true
}
function activate(p) {
  store.activateProject(p.id)
  toastOk('项目已立项')
}
function onNavigate({ page }) {
  detailOpen.value = false
  router.push({ name: 'module-page', params: { module: 'welfare', page } })
}
</script>

<style scoped>
.dash-stats {
  margin-bottom: 12px;
}
.dash-stats__row {
  display: flex;
  flex-wrap: wrap;
  padding: 12px 18px;
}
.dash-stats__cell {
  flex: 1 1 0;
  min-width: 170px;
  padding: 4px 16px;
  border-left: 1px solid #f0f0f0;
}
.dash-stats__cell:first-child {
  border-left: 0;
  padding-left: 0;
}
.dash-stats__label {
  font-size: 12px;
  color: #8c8c8c;
}
.dash-stats__value {
  margin-top: 6px;
  font-size: 17px;
  color: #262626;
}
.dash-stats__sub {
  margin-top: 4px;
  font-size: 12px;
  color: #8c8c8c;
}
.dash-title {
  margin: 4px 0 12px;
  font-size: 15px;
  font-weight: 600;
  color: #262626;
}
.bars {
  margin-top: 16px;
  padding: 4px 2px 0;
}
.bar {
  margin-bottom: 14px;
}
.bar__head {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: #595959;
  margin-bottom: 6px;
}
.bar__dim {
  color: #8c8c8c;
}
.bar__amt {
  color: #8c8c8c;
}
.bar__track {
  height: 6px;
  background: #f0f0f0;
  border-radius: 3px;
  overflow: hidden;
}
.bar__fill {
  height: 100%;
  background: #faad14;
  border-radius: 3px;
}
</style>
