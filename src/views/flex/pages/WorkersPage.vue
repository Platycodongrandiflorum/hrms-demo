<template>
  <div>
    <PageHead title="零工人员">
      <button type="button" class="ui-btn ui-btn--primary" @click="openNew">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14" /></svg>
        新增零工
      </button>
    </PageHead>

    <div class="ui-tabs wk-tabs" style="margin-bottom: 12px">
      <button type="button" class="ui-tabs__tab" :aria-selected="tab === 'pool'" @click="switchTab('pool')">公司池（{{ store.workers.length }}）</button>
      <button type="button" class="ui-tabs__tab" :aria-selected="tab === 'onsite'" @click="switchTab('onsite')">项目在场（{{ onsiteAll.length }}）</button>
      <button type="button" class="ui-tabs__tab" :aria-selected="tab === 'agree'" @click="switchTab('agree')">协议齐套（{{ agreeRows.length }}）</button>
    </div>

    <!-- 公司池 -->
    <div v-if="tab === 'pool'" class="ui-card">
      <div class="ui-card__body" style="padding-bottom: 16px">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">姓名 / 编号 / 手机</span>
              <input v-model="draft.kw" class="ui-input pv-filter__ctrl" placeholder="输入姓名、编号或手机号" @keyup.enter="apply" />
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">城市</span>
              <div class="pv-filter__ctrl">
                <select v-model="draft.city" class="ui-select" @change="apply">
                  <option value="">全部城市</option>
                  <option v-for="c in CITIES" :key="c" :value="c">{{ c }}</option>
                </select>
              </div>
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
          </div>
          <span class="ui-text--tertiary">共 {{ filtered.length }} 人</span>
        </div>
      </div>

      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>姓名</th>
              <th>城市</th>
              <th>主体 / 收款</th>
              <th>实名认证</th>
              <th>主协议</th>
              <th>履约</th>
              <th>接单资格</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="w in pageRows" :key="w.id">
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-strong">{{ w.name }}</div>
                  <div class="pv-cell__sub pv-num">{{ w.id }} · {{ w.gender }} · {{ w.phone }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ w.city }}</div>
                  <div class="pv-cell__sub pv-num">{{ w.idNo }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main"><UiTag :text="w.entityType" :type="w.entityType === '个体户' ? 'primary' : ''" /></div>
                  <div class="pv-cell__sub">{{ w.bank }}</div>
                </div>
              </td>
              <td><UiTag :text="w.realNameStatus" :type="tagOf(w.realNameStatus)" /></td>
              <td>
                <div class="pv-cell" v-if="mainAgree(w)">
                  <div class="pv-cell__main"><UiTag :text="mainAgree(w).agreeType" /></div>
                  <div class="pv-cell__sub pv-num">{{ mainAgree(w).id }} · {{ mainAgree(w).status }}</div>
                </div>
                <span v-else class="ui-text--tertiary">未签署协议</span>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-num">{{ w.orderCount }} 次</div>
                  <div class="pv-cell__sub">验收率 {{ w.acceptRate }}%</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main"><UiTag :text="canTake(w) ? '可接单' : '不可接单'" :type="canTake(w) ? 'success' : 'warning'" /></div>
                  <div class="pv-cell__sub">{{ w.status }}</div>
                </div>
              </td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link" @click="openDetail(w)">详情</button>
                  <button v-if="w.status !== '已冻结'" type="button" class="ui-btn ui-btn--link" style="color: var(--palette-error-6)" @click="askFreeze(w)">冻结</button>
                  <button v-else type="button" class="ui-btn ui-btn--link" @click="unfreeze(w)">解冻</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length"><td colspan="8"><div class="pv-empty-cell">没有符合条件的零工</div></td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <!-- 项目在场 -->
    <div v-else-if="tab === 'onsite'" class="ui-card">
      <div class="ui-card__body" style="padding-bottom: 16px">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">项目</span>
              <div class="pv-filter__ctrl">
                <select v-model="onsiteProject" class="ui-select">
                  <option v-for="p in store.projects" :key="p.id" :value="p.id">{{ p.name }}（{{ p.customer }}）</option>
                </select>
              </div>
            </div>
          </div>
          <span class="ui-text--tertiary">按履约记录统计，共 {{ onsiteRows.length }} 条</span>
        </div>
      </div>
      <div class="ui-card__body" style="padding-top: 0">
        <div class="pv-section__title" style="margin-bottom: 10px">项目在场人员</div>
      </div>
      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead><tr><th>零工</th><th>点位</th><th>任务包</th><th>接单方式</th><th>报验</th><th>验收状态</th><th>操作</th></tr></thead>
          <tbody>
            <tr v-for="o in onsiteRows" :key="o.id">
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-strong">{{ o.workerName }}</div>
                  <div class="pv-cell__sub pv-num">{{ o.worker?.id }} · {{ o.worker?.entityType }}</div>
                </div>
              </td>
              <td>{{ o.siteName }}</td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ o.task?.post }}</div>
                  <div class="pv-cell__sub pv-num">{{ o.task?.id }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ o.way }}</div>
                  <div class="pv-cell__sub pv-num">{{ o.at }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-num">{{ o.reportShift || 0 }} 班</div>
                  <div class="pv-cell__sub pv-num">件量 {{ money(o.reportPiece || 0) }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main"><UiTag :text="o.acceptStatus" :type="tagOf(o.acceptStatus)" /></div>
                  <div v-if="o.rejectNote" class="pv-cell__sub">{{ o.rejectNote }}</div>
                </div>
              </td>
              <td><button type="button" class="ui-btn ui-btn--link" @click="openDetail(o.worker)">查看</button></td>
            </tr>
            <tr v-if="!onsiteRows.length"><td colspan="7"><div class="pv-empty-cell">该项目暂无在场人员；任务大厅接单或调度指派后出现在这里</div></td></tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 协议齐套 -->
    <div v-else class="ui-card">
      <div class="ui-card__body" style="padding-top: 16px; padding-bottom: 8px; display: flex; justify-content: space-between; align-items: center; gap: 12px">
        <div class="pv-section__title" style="margin: 0">在场人员协议齐套</div>
        <span class="ui-text--tertiary">主协议 + 实名授权齐备才可接单</span>
      </div>
      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead><tr><th>零工</th><th>任务包</th><th>主协议</th><th>实名</th><th>齐套</th><th>操作</th></tr></thead>
          <tbody>
            <tr v-for="r in agreeRows" :key="r.order.id">
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-strong">{{ r.worker?.name || '—' }}</div>
                  <div class="pv-cell__sub pv-num">{{ r.worker?.id }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ r.task?.post || '—' }}</div>
                  <div class="pv-cell__sub">{{ r.siteName }}</div>
                </div>
              </td>
              <td>
                <div v-if="r.main" class="pv-cell">
                  <div class="pv-cell__main"><UiTag :text="r.main.agreeType" /></div>
                  <div class="pv-cell__sub pv-num">{{ r.main.id }} · {{ r.main.status }}</div>
                </div>
                <span v-else class="ui-text--tertiary">无</span>
              </td>
              <td><UiTag :text="r.worker?.realNameStatus || '—'" :type="tagOf(r.worker?.realNameStatus)" /></td>
              <td>
                <UiTag :text="r.ok ? '齐备' : '缺件'" :type="r.ok ? 'success' : 'warning'" />
                <div v-if="!r.ok" class="pv-cell__sub">{{ r.missing }}</div>
              </td>
              <td><button type="button" class="ui-btn ui-btn--link" @click="openDetail(r.worker)">查看</button></td>
            </tr>
            <tr v-if="!agreeRows.length"><td colspan="6"><div class="pv-empty-cell">暂无在场人员；任务大厅接单后出现在这里</div></td></tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 零工详情 -->
    <UiModal v-model="detailOpen" :title="`${target.name || ''} · ${target.id || ''}`" size="lg">
      <div class="ui-desc">
        <div class="ui-desc__item"><div class="ui-desc__label">零工编号</div><div class="ui-desc__value pv-num">{{ target.id }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">主体类型</div><div class="ui-desc__value"><UiTag :text="target.entityType" :type="target.entityType === '个体户' ? 'primary' : ''" /></div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">实名状态</div><div class="ui-desc__value"><UiTag :text="target.realNameStatus || ''" :type="tagOf(target.realNameStatus)" /></div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">手机号</div><div class="ui-desc__value pv-num">{{ target.phone }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">证件号</div><div class="ui-desc__value pv-num">{{ target.idNo || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">证件</div><div class="ui-desc__value">{{ target.cert || '无' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">收款账户</div><div class="ui-desc__value">{{ target.bank || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">所在城市</div><div class="ui-desc__value">{{ target.city }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">加入时间</div><div class="ui-desc__value pv-num">{{ target.joined }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">个保同意时间</div><div class="ui-desc__value pv-num">{{ target.piplConsentAt || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">技能</div><div class="ui-desc__value">{{ (target.skills || []).join('、') || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">接单资格</div><div class="ui-desc__value"><UiTag :text="canTake(target) ? '可接单' : '不可接单'" :type="canTake(target) ? 'success' : 'warning'" /> <span class="ui-text--tertiary">{{ target.status }}</span></div></div>
      </div>
      <div class="pv-section" style="margin-top: 16px">
        <div class="pv-section__title">协议</div>
        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead><tr><th>协议号</th><th>类型</th><th>有效期</th><th>状态</th><th>签署时间</th></tr></thead>
            <tbody>
              <tr v-for="a in workerAgrees" :key="a.id">
                <td class="pv-num">{{ a.id }}</td>
                <td><UiTag :text="a.agreeType" /></td>
                <td class="pv-num">{{ a.end ? `${a.start} ~ ${a.end}` : `${a.start} 起` }}</td>
                <td><UiTag :text="a.status" :type="tagOf(a.status)" /></td>
                <td class="pv-num">{{ a.signedAt || '—' }}</td>
              </tr>
              <tr v-if="!workerAgrees.length"><td colspan="5"><div class="pv-empty-cell">未签署协议</div></td></tr>
            </tbody>
          </table>
        </div>
      </div>
      <div class="pv-section" style="margin-top: 16px">
        <div class="pv-section__title">履约记录</div>
        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead><tr><th>报验单</th><th>任务包</th><th>报验量</th><th>状态</th><th>时间</th></tr></thead>
            <tbody>
              <tr v-for="o in workerOrders" :key="o.id">
                <td class="pv-num">{{ o.id }}</td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main">{{ store.taskById(o.task)?.post || '—' }} · {{ siteOfTask(o.task) }}</div>
                    <div class="pv-cell__sub pv-num">{{ o.task }}</div>
                  </div>
                </td>
                <td class="pv-num">{{ o.reportShift || 0 }} 班 / {{ money(o.reportPiece || 0) }} 件</td>
                <td><UiTag :text="o.acceptStatus" :type="tagOf(o.acceptStatus)" /></td>
                <td class="pv-num">{{ o.submitAt || o.at }}</td>
              </tr>
              <tr v-if="!workerOrders.length"><td colspan="5"><div class="pv-empty-cell">暂无履约记录</div></td></tr>
            </tbody>
          </table>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="detailOpen = false">关闭</button>
      </template>
    </UiModal>

    <!-- 新增零工 -->
    <UiModal v-model="formOpen" title="新增零工" size="lg">
      <div class="ui-text--tertiary" style="margin-bottom: 12px">仅采集结算必需的实名与收款信息；主体类型决定个税口径</div>
      <div class="pv-form-grid">
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">姓名</label>
          <input v-model="form.name" class="ui-input" :class="{ 'ui-input--error': errors.name }" placeholder="请输入姓名" />
          <div v-if="errors.name" class="ui-field__error">{{ errors.name }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">性别</label>
          <select v-model="form.gender" class="ui-select"><option>男</option><option>女</option></select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">手机号</label>
          <input v-model="form.phone" class="ui-input" :class="{ 'ui-input--error': errors.phone }" placeholder="11 位手机号" />
          <div v-if="errors.phone" class="ui-field__error">{{ errors.phone }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">所在城市</label>
          <select v-model="form.city" class="ui-select">
            <option v-for="c in CITIES" :key="c" :value="c">{{ c }}</option>
          </select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">主体类型</label>
          <select v-model="form.entityType" class="ui-select">
            <option>自然人</option><option>个体户</option>
          </select>
          <div class="ui-text--tertiary" style="font-size: 12px; margin-top: 4px">自然人走劳务报酬预扣；个体户走经营所得核定征收</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">身份证 / 统一社会信用代码</label>
          <input v-model="form.idNo" class="ui-input" :class="{ 'ui-input--error': errors.idNo }" placeholder="证件号码" />
          <div v-if="errors.idNo" class="ui-field__error">{{ errors.idNo }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">收款账户</label>
          <input v-model="form.bank" class="ui-input" :class="{ 'ui-input--error': errors.bank }" placeholder="开户行 + 卡号尾号" />
          <div v-if="errors.bank" class="ui-field__error">{{ errors.bank }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">证件</label>
          <input v-model="form.cert" class="ui-input" placeholder="如：健康证（有效至 2027-03）" />
        </div>
        <div class="ui-field pv-span-2">
          <label class="ui-field__label">技能标签</label>
          <input v-model="form.skills" class="ui-input" placeholder="用顿号分隔，如：客服、收银" />
          <div class="ui-text--tertiary" style="font-size: 12px; margin-top: 4px">技能用于任务大厅接单匹配；未填写时默认客服</div>
        </div>
      </div>
      <div class="ui-alert ui-alert--info" style="margin-top: 12px">
        <span>保存后会同时生成「待签署」{{ form.entityType === '个体户' ? '个体户·委托代征协议（TPL-FL-02）' : '劳务协议（TPL-FL-01）' }}与实名授权记录，签署完成后才可接单。</span>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="formOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="save">保存</button>
      </template>
    </UiModal>

    <UiConfirm
      v-model="freezeOpen"
      title="冻结零工"
      :text="`确定冻结「${freezeTarget.name || ''}」吗？冻结后该人员不能接单，也不可被指派。`"
      ok-text="冻结"
      danger
      @confirm="doFreeze"
    />
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiConfirm from '@/components/ui/UiConfirm.vue'
import { useFlexStore } from '@/stores/flex'
import { money } from '@/utils/bizFormat'
import { toastOk, toastWarn } from '@/utils/toast'
import { tagOf } from '../tag'

const CITIES = ['苏州', '上海', '广州', '深圳', '杭州', '北京', '南京', '成都', '武汉', '石家庄']

const store = useFlexStore()
const tab = ref('pool')
const draft = reactive({ kw: '', city: '' })
const applied = reactive({ kw: '', city: '' })
const page = ref(1)
const size = ref(10)

const filtered = computed(() =>
  store.workers.filter((w) => {
    if (applied.city && w.city !== applied.city) return false
    if (applied.kw && ![w.name, w.id, w.phone].some((v) => String(v).includes(applied.kw))) return false
    return true
  })
)
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

function mainAgree(w) {
  return store.agrees.find(
    (a) => a.worker === w?.id && (a.agreeType === '劳务协议' || a.agreeType === '个体户·委托代征')
  )
}
function authAgree(w) {
  return store.agrees.find(
    (a) => a.worker === w?.id && a.agreeType === '实名与电子签授权书'
  )
}
function canTake(w) {
  return store.canTakeOrder(w)
}
function switchTab(v) {
  tab.value = v
  page.value = 1
}
function apply() {
  applied.kw = draft.kw.trim()
  applied.city = draft.city
  page.value = 1
}
function reset() {
  draft.kw = ''
  draft.city = ''
  apply()
}

/* ---------- 项目在场 ---------- */
const onsiteProject = ref(store.projects[0]?.id || '')
const onsiteAll = computed(() => store.orders.map((o) => enrichOrder(o)))
const onsiteRows = computed(() => onsiteAll.value.filter((o) => o.task?.project === onsiteProject.value))
function enrichOrder(o) {
  const t = store.taskById(o.task)
  const w = store.workerById(o.worker)
  const rec = t ? store.siteRec(t.site) : null
  return {
    ...o,
    task: t,
    worker: w,
    workerName: w?.name || '—',
    siteName: rec ? `${rec.site.city} · ${rec.site.addr}` : '—'
  }
}

/* ---------- 协议齐套 ---------- */
const agreeRows = computed(() =>
  onsiteAll.value.map((o) => {
    const main = mainAgree(o.worker)
    const auth = authAgree(o.worker)
    const real = o.worker?.realNameStatus === '已认证'
    const missing = []
    if (!main) missing.push('缺主协议')
    else if (main.status !== '生效中') missing.push('主协议待签')
    if (!auth || auth.status !== '生效中') missing.push('授权书待签')
    if (!real) missing.push('实名未认证')
    if (o.worker?.status === '已冻结') missing.push('已冻结')
    return { order: o, task: o.task, worker: o.worker, siteName: o.siteName, main, ok: canTake(o.worker), missing: missing.join('、') }
  })
)

/* ---------- 详情 ---------- */
const target = ref({})
const detailOpen = ref(false)
const workerOrders = computed(() => store.orders.filter((o) => o.worker === target.value.id))
const workerAgrees = computed(() => store.agrees.filter((a) => a.worker === target.value.id))
function siteOfTask(taskId) {
  const t = store.taskById(taskId)
  const rec = t ? store.siteRec(t.site) : null
  return rec ? `${rec.site.city}` : '—'
}
function openDetail(w) {
  if (!w) return
  target.value = store.workerById(w.id) || w
  detailOpen.value = true
}

/* ---------- 冻结 ---------- */
const freezeOpen = ref(false)
const freezeTarget = ref({})
function askFreeze(w) {
  freezeTarget.value = w
  freezeOpen.value = true
}
function doFreeze() {
  store.freezeWorker(freezeTarget.value.id)
  toastWarn('零工已冻结')
}
function unfreeze(w) {
  store.unfreezeWorker(w.id)
  toastOk('零工已解冻，可重新接单')
}

/* ---------- 新增零工 ---------- */
const formOpen = ref(false)
const form = reactive({})
const errors = reactive({ name: '', phone: '', idNo: '', bank: '' })
function openNew() {
  Object.assign(form, {
    name: '',
    gender: '男',
    phone: '',
    city: '苏州',
    entityType: '自然人',
    idNo: '',
    bank: '',
    cert: '',
    skills: ''
  })
  Object.assign(errors, { name: '', phone: '', idNo: '', bank: '' })
  formOpen.value = true
}
function save() {
  errors.name = form.name.trim() ? '' : '请填写姓名'
  errors.phone = /^1\d{10}$/.test(form.phone) ? '' : '请输入 11 位手机号'
  errors.idNo = form.idNo.trim() ? '' : '请填写证件号'
  errors.bank = form.bank.trim() ? '' : '请填写收款账户'
  if (errors.name || errors.phone || errors.idNo || errors.bank) return
  const skills = form.skills ? form.skills.split(/[、,，]/).map((s) => s.trim()).filter(Boolean) : []
  store.addWorker({
    name: form.name.trim(),
    gender: form.gender,
    phone: form.phone,
    city: form.city,
    idNo: form.idNo.trim(),
    entityType: form.entityType,
    bank: form.bank.trim(),
    cert: form.cert.trim() || '无',
    skills
  })
  formOpen.value = false
  toastOk('零工已新增，并生成待签署协议与实名授权')
}
</script>

<style scoped>
.ui-tabs {
  display: flex;
  gap: 4px;
  border-bottom: 1px solid var(--color-border-2);
}
</style>
