<template>
  <div>
    <PageHead title="假期管理">
      <button type="button" class="ui-btn ui-btn--default" @click="exportBalance">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v12M7 11l5 5 5-5M4 20h16"/></svg>
        导出余额
      </button>
      <button type="button" class="ui-btn ui-btn--primary" @click="openCreate">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>
        新增假期类型
      </button>
    </PageHead>

    <div class="ui-card">
      <div class="ui-card__body" style="padding-bottom: 0">
        <div class="page-tabs">
          <button type="button" class="page-tab" :class="{ 'is-on': tab === 'type' }" @click="tab = 'type'">假期类型与规则</button>
          <button type="button" class="page-tab" :class="{ 'is-on': tab === 'balance' }" @click="tab = 'balance'">余额与流水</button>
        </div>
      </div>

      <template v-if="tab === 'type'">
        <div class="leave-layout">
          <aside class="leave-master">
            <button
              v-for="t in att.leaveTypes"
              :key="t.code"
              type="button"
              class="leave-master__item"
              :class="{ 'is-on': current && current.code === t.code }"
              @click="current = t"
            >
              <div class="leave-master__name">
                {{ t.name }} <span v-if="t.status === '停用'" class="ui-tag ui-tag--outline">停用</span>
              </div>
              <div class="leave-master__meta">{{ t.unit }} · 最小 {{ t.minUnit }}{{ t.unit }} · {{ t.paid }}</div>
            </button>
          </aside>

          <section v-if="current" class="leave-detail">
            <div class="leave-detail__head">
              <div>
                <span class="leave-detail__name">{{ current.name }}</span>
                <span class="pv-num" style="color: var(--muted-foreground); margin-left: 8px">{{ current.code }}</span>
                <div class="pv-cell__sub">{{ current.desc }}</div>
              </div>
              <div class="pv-ops">
                <button type="button" class="ui-btn ui-btn--link" @click="openEdit(current)">编辑类型属性</button>
                <button type="button" class="ui-btn ui-btn--link" @click="openRule(current)">编辑发放规则</button>
                <button type="button" class="ui-btn ui-btn--link ui-btn--danger" @click="toggleType(current)">{{ current.status === '启用' ? '停用此类型' : '启用此类型' }}</button>
              </div>
            </div>

            <div class="leave-section">
              <div class="leave-section__title">类型属性</div>
              <div class="ui-desc pv-kv pv-kv--4">
                <div class="ui-desc__item"><div class="ui-desc__label">计量单位</div><div class="ui-desc__value">{{ current.unit }}</div></div>
                <div class="ui-desc__item"><div class="ui-desc__label">最小粒度</div><div class="ui-desc__value">{{ current.minUnit }} {{ current.unit }}</div></div>
                <div class="ui-desc__item"><div class="ui-desc__label">是否带薪</div><div class="ui-desc__value">{{ current.paid }}</div></div>
                <div class="ui-desc__item"><div class="ui-desc__label">需要附件</div><div class="ui-desc__value">{{ current.attach }}</div></div>
                <div class="ui-desc__item"><div class="ui-desc__label">允许负余额</div><div class="ui-desc__value">{{ current.negative }}</div></div>
                <div class="ui-desc__item"><div class="ui-desc__label">适用人群</div><div class="ui-desc__value">{{ current.scope }}</div></div>
                <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value"><UiTag :text="current.status" /></div></div>
              </div>
            </div>

            <div class="leave-section">
              <div class="leave-section__title">发放规则</div>
              <div class="ui-desc pv-kv pv-kv--3">
                <div class="ui-desc__item"><div class="ui-desc__label">发放口径</div><div class="ui-desc__value">{{ current.grantBasis }}</div></div>
                <div class="ui-desc__item"><div class="ui-desc__label">发放时点</div><div class="ui-desc__value">{{ current.grantTime }}</div></div>
                <div class="ui-desc__item"><div class="ui-desc__label">折算规则</div><div class="ui-desc__value">{{ current.convertRule }}</div></div>
                <div class="ui-desc__item"><div class="ui-desc__label">清零 / 重置</div><div class="ui-desc__value">{{ current.clearRule }}</div></div>
                <div class="ui-desc__item"><div class="ui-desc__label">失效规则</div><div class="ui-desc__value">{{ current.expireRule }}</div></div>
              </div>
            </div>

            <div v-if="current.tiers && current.tiers.length" class="leave-section">
              <div class="leave-section__title">年假工龄档（法定口径）</div>
              <div class="pv-table-wrap pv-table-wrap--fit">
                <table class="ui-table">
                  <thead><tr><th>工龄档</th><th>法定年假</th><th>说明</th></tr></thead>
                  <tbody>
                    <tr v-for="(t, i) in current.tiers" :key="i"><td>{{ t[0] }}</td><td class="pv-num">{{ t[1] }}</td><td>{{ t[2] }}</td></tr>
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </div>
      </template>

      <template v-else>
        <div class="ui-card__body" style="padding-bottom: var(--space-md)">
          <div class="pv-toolbar">
            <div class="pv-filters">
              <div class="pv-filter">
                <span class="pv-filter__label">员工</span>
                <input v-model="balanceDraft.person" class="ui-input pv-filter__ctrl" placeholder="姓名 / 工号" @keyup.enter="applyBalance" />
              </div>
              <div class="pv-filter">
                <span class="pv-filter__label">部门</span>
                <div class="pv-filter__ctrl">
                  <select v-model="balanceDraft.dept" class="ui-select">
                    <option value="">全部部门</option>
                    <option v-for="d in departments" :key="d" :value="d">{{ d }}</option>
                  </select>
                </div>
              </div>
              <button type="button" class="ui-btn ui-btn--primary" @click="applyBalance">查询</button>
              <button type="button" class="ui-btn ui-btn--soft" @click="resetBalance">重置</button>
            </div>
          </div>
        </div>
        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead><tr><th>员工</th><th>部门</th><th>年假额度</th><th>年假已用</th><th>年假剩余</th><th>调休额度</th><th>调休已用</th><th>病假已用</th><th>操作</th></tr></thead>
            <tbody>
              <tr v-for="b in balancePage" :key="b.empNo">
                <td>
                  <div class="pv-cell"><div class="pv-cell__main pv-strong">{{ b.name }}</div><div class="pv-cell__sub pv-num">{{ b.empNo }}</div></div>
                </td>
                <td>{{ b.dept }}</td>
                <td class="pv-num">{{ b.annualTotal }} 天</td>
                <td class="pv-num">{{ b.annualUsed }} 天</td>
                <td class="pv-num pv-strong">{{ b.annualTotal - b.annualUsed }} 天</td>
                <td class="pv-num">{{ b.compTotal }} 小时</td>
                <td class="pv-num">{{ b.compUsed }} 小时</td>
                <td class="pv-num">{{ b.sickUsed }} 天</td>
                <td><button type="button" class="ui-btn ui-btn--link" @click="openAdjust(b)">调整余额</button></td>
              </tr>
              <tr v-if="!balancePage.length"><td colspan="9"><div class="pv-empty-cell">没有符合条件的员工</div></td></tr>
            </tbody>
          </table>
        </div>
        <UiPager v-model:page="balancePageNo" v-model:size="balanceSize" :total="balanceFiltered.length" />

        <div class="ui-card__body" style="padding-top: 0">
          <div class="leave-section__title" style="padding: 12px 0 8px">余额流水</div>
          <div class="pv-table-wrap">
            <table class="ui-table">
              <thead><tr><th>流水号</th><th>员工</th><th>类型</th><th>变动</th><th>原因</th><th>日期</th></tr></thead>
              <tbody>
                <tr v-for="t in att.leaveTxns.slice(0, 8)" :key="t.id">
                  <td class="pv-num">{{ t.id }}</td><td>{{ t.name }} <span class="pv-num" style="color: var(--muted-foreground)">{{ t.empNo }}</span></td>
                  <td>{{ t.type }}</td><td class="pv-num">{{ t.amount > 0 ? '+' : '' }}{{ t.amount }}</td>
                  <td>{{ t.reason }}</td><td class="pv-num">{{ t.date }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </template>
    </div>

    <UiModal v-model="formOpen" :title="editing ? `编辑假期类型 · ${current.name}` : '新增假期类型'">
      <div class="pv-form-grid">
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">类型名称</label>
          <input v-model="form.name" class="ui-input" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">类型编码</label>
          <input v-model="form.code" class="ui-input" :disabled="!!editing" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">计量单位</label>
          <select v-model="form.unit" class="ui-select"><option>天</option><option>小时</option></select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">最小粒度</label>
          <input v-model.number="form.minUnit" type="number" step="0.5" class="ui-input" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">是否带薪</label>
          <select v-model="form.paid" class="ui-select"><option>带薪</option><option>不带薪</option></select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">需要附件</label>
          <select v-model="form.attach" class="ui-select"><option>不需要</option><option>需要</option></select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">适用人群</label>
          <select v-model="form.scope" class="ui-select">
            <option>全员</option><option>正式员工</option><option>女性员工</option><option>实习生 / 外包</option>
          </select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">允许负余额</label>
          <select v-model="form.negative" class="ui-select"><option>不允许</option><option>允许</option></select>
        </div>
        <div class="ui-field" style="grid-column: span 2">
          <label class="ui-field__label">类型说明</label>
          <input v-model="form.desc" class="ui-input" />
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="formOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitType">保存</button>
      </template>
    </UiModal>


    <UiModal v-model="ruleOpen" :title="(ruleEditing ? '编辑发放规则' : '配置发放规则') + ' · ' + (ruleTarget ? ruleTarget.name : '')" size="lg">
      <div v-if="ruleTarget && ruleTarget.status !== '启用'" class="ui-alert ui-alert--warning" style="margin-bottom: 12px">
        <span class="ui-alert__icon">!</span>
        <span>该类型当前为「停用」，规则保存后不会生效，需先启用类型。</span>
      </div>
      <div class="ui-alert ui-alert--info" style="margin-bottom: 12px">
        <span class="ui-alert__icon">i</span>
        <span>发放规则决定「能请几天」，是余额生成的算法；类型停用时规则一并失效。修改只影响下一个发放周期，已发放余额不回算。</span>
      </div>
      <div class="pv-form-grid">
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">发放口径</label>
          <input v-model="ruleForm.grant" class="ui-input" placeholder="如 按工龄档发放 / 年度固定额度" />
          <div class="ui-field__help">必填：额度从哪来</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">额度（{{ ruleUnit }}）</label>
          <input v-model="ruleForm.grantAmount" type="number" min="0" step="0.5" class="ui-input" placeholder="不设额度留空" />
          <div class="ui-field__help">数值型；不设额度（如事假）留空</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">发放时点</label>
          <select v-model="ruleForm.whenType" class="ui-select">
            <option v-for="w in WHEN_TYPES" :key="w" :value="w">{{ w }}</option>
          </select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">触发事件</label>
          <input v-model="ruleForm.fromEvent" class="ui-input" :disabled="ruleForm.whenType !== '按次发放（审批通过时入账）'" :placeholder="ruleForm.whenType === '按次发放（审批通过时入账）' ? '如 加班单审批通过 / 生育登记 / 结婚登记' : '仅按次发放时填写'" />
        </div>
        <div v-if="ruleForm.whenType === '年初统一发放'" class="ui-field">
          <label class="ui-field__label">发放日期（月 / 日）</label>
          <div style="display: flex; gap: 6px; align-items: center">
            <input v-model="ruleForm.whenMonth" type="number" min="1" max="12" class="ui-input" style="width: 76px" />
            <span>月</span>
            <input v-model="ruleForm.whenDay" type="number" min="1" max="31" class="ui-input" style="width: 76px" />
            <span>日</span>
          </div>
        </div>
        <div v-else-if="ruleForm.whenType === '按月发放'" class="ui-field">
          <label class="ui-field__label">发放日（每月几号）</label>
          <div style="display: flex; gap: 6px; align-items: center">
            <input v-model="ruleForm.whenDay" type="number" min="1" max="31" class="ui-input" style="width: 76px" />
            <span>日</span>
          </div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">入职折算</label>
          <select v-model="ruleForm.prorateEnabled" class="ui-select">
            <option :value="true">折算</option><option :value="false">不折算</option>
          </select>
        </div>
        <template v-if="ruleForm.prorateEnabled">
          <div class="ui-field">
            <label class="ui-field__label">折算方式</label>
            <select v-model="ruleForm.prorateMode" class="ui-select">
              <option v-for="m in PRORATE_MODES" :key="m" :value="m">{{ m }}</option>
            </select>
          </div>
          <div class="ui-field">
            <label class="ui-field__label">最小折算单位（{{ ruleUnit }}）</label>
            <input v-model="ruleForm.prorateMin" type="number" min="0" step="0.5" class="ui-input" />
          </div>
        </template>
        <div class="ui-field">
          <label class="ui-field__label">清零 / 重置</label>
          <select v-model="ruleForm.resetType" class="ui-select">
            <option v-for="t in RESET_TYPES" :key="t" :value="t">{{ t }}</option>
          </select>
        </div>
        <div v-if="ruleForm.resetType === '每年初清零'" class="ui-field">
          <label class="ui-field__label">重置日期（月 / 日）</label>
          <div style="display: flex; gap: 6px; align-items: center">
            <input v-model="ruleForm.resetMonth" type="number" min="1" max="12" class="ui-input" style="width: 76px" />
            <span>月</span>
            <input v-model="ruleForm.resetDay" type="number" min="1" max="31" class="ui-input" style="width: 76px" />
            <span>日</span>
          </div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">是否可结转</label>
          <select v-model="ruleForm.carryAllowed" class="ui-select">
            <option :value="false">不可结转</option><option :value="true">可结转</option>
          </select>
        </div>
        <template v-if="ruleForm.carryAllowed">
          <div class="ui-field">
            <label class="ui-field__label">结转上限（{{ ruleUnit }}）</label>
            <input v-model="ruleForm.carryCap" type="number" min="0" step="0.5" class="ui-input" placeholder="不超过发放额度" />
          </div>
          <div class="ui-field">
            <label class="ui-field__label">失效日期（月 / 日）</label>
            <div style="display: flex; gap: 6px; align-items: center">
              <input v-model="ruleForm.expireMonth" type="number" min="1" max="12" class="ui-input" style="width: 76px" />
              <span>月</span>
              <input v-model="ruleForm.expireDay" type="number" min="1" max="31" class="ui-input" style="width: 76px" />
              <span>日</span>
            </div>
          </div>
        </template>
        <div v-else class="ui-field">
          <label class="ui-field__label">入账后有效期（月）</label>
          <input v-model="ruleForm.validMonths" type="number" min="0" class="ui-input" placeholder="留空 = 永久有效" />
          <div class="ui-field__help">用于按次入账的假期（调休 / 婚假 / 产假）</div>
        </div>
        <div class="ui-field pv-span-2">
          <label class="ui-field__label">规则说明</label>
          <textarea v-model="ruleForm.note" class="ui-textarea" rows="2" placeholder="补充口径，如 超出额度按病假工资口径计算"></textarea>
        </div>
      </div>
      <div class="rule-preview">
        <div><span>发放：</span>{{ rulePreview.grant }}</div>
        <div><span>时点：</span>{{ rulePreview.when }}</div>
        <div><span>折算：</span>{{ rulePreview.prorate }}</div>
        <div><span>重置：</span>{{ rulePreview.reset }}</div>
        <div><span>失效：</span>{{ rulePreview.expire }}</div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="ruleOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitRule">保存规则</button>
      </template>
    </UiModal>

    <UiModal v-model="adjustOpen" :title="`调整余额 · ${adjustTarget && adjustTarget.name}`">
      <div class="pv-form-grid">
        <div class="ui-field">
          <label class="ui-field__label">假期类型</label>
          <select v-model="adjustForm.type" class="ui-select"><option>年假</option><option>调休</option></select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">调整数量</label>
          <input v-model.number="adjustForm.amount" type="number" class="ui-input" placeholder="正数增加，负数扣减" />
        </div>
        <div class="ui-field" style="grid-column: span 2">
          <label class="ui-field__label ui-field__label--required">调整原因</label>
          <input v-model="adjustForm.reason" class="ui-input" placeholder="如 历史结转 / 手工补发" />
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="adjustOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitAdjust">确认调整</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { usePeopleStore } from '@/stores/people'
import { useAttendanceStore } from '@/stores/attendance'
import PageHead from '@/components/ui/PageHead.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { toastOk, toastWarn } from '@/utils/toast'
import { csvDownload } from '../data'

const people = usePeopleStore()
const att = useAttendanceStore()
onMounted(() => att.ensureSeeded(people.employees))

const tab = ref('type')
const current = ref(att.leaveTypes[0])

const departments = computed(() => [...new Set(people.employees.map((e) => e.dept))])

const formOpen = ref(false)
const editing = ref(false)
const form = reactive({ name: '', code: '', unit: '天', minUnit: 0.5, paid: '带薪', attach: '不需要', scope: '全员', negative: '不允许', desc: '' })

function openCreate() {
  editing.value = false
  Object.assign(form, { name: '', code: '', unit: '天', minUnit: 0.5, paid: '带薪', attach: '不需要', scope: '全员', negative: '不允许', desc: '' })
  formOpen.value = true
}
function openEdit(t) {
  editing.value = true
  Object.assign(form, { name: t.name, code: t.code, unit: t.unit, minUnit: t.minUnit, paid: t.paid, attach: t.attach, scope: t.scope, negative: t.negative, desc: t.desc })
  formOpen.value = true
}
function submitType() {
  if (!form.name) {
    toastWarn('请输入类型名称')
    return
  }
  if (editing.value) {
    att.updateLeaveType(current.value.code, { ...form })
    toastOk('假期类型属性已保存')
  } else {
    att.addLeaveType({
      ...form,
      code: form.code || `LV${att.leaveTypes.length + 1}`,
      status: '启用',
      grantBasis: '按审批结果核定', grantTime: '随申请核定', convertRule: '按实际请休折算',
      clearRule: '每年 1 月 1 日清零', expireRule: '当年有效', tiers: []
    })
    toastOk(`已新增假期类型：${form.name}`)
  }
  formOpen.value = false
}
function toggleType(t) {
  const r = att.toggleLeaveType(t.code)
  toastOk(`假期类型「${r.name}」已${r.status}`)
}

const balanceDraft = reactive({ person: '', dept: '' })
const balanceFilter = reactive({ person: '', dept: '' })
const balancePageNo = ref(1)
const balanceSize = ref(10)

const balanceRows = computed(() => att.balances(people.employees))
const balanceFiltered = computed(() =>
  balanceRows.value.filter((b) => {
    if (balanceFilter.person && !b.name.includes(balanceFilter.person) && !b.empNo.includes(balanceFilter.person)) return false
    if (balanceFilter.dept && b.dept !== balanceFilter.dept) return false
    return true
  })
)
const balancePage = computed(() => balanceFiltered.value.slice((balancePageNo.value - 1) * balanceSize.value, balancePageNo.value * balanceSize.value))

function applyBalance() {
  Object.assign(balanceFilter, balanceDraft)
  balancePageNo.value = 1
}
function resetBalance() {
  Object.assign(balanceDraft, { person: '', dept: '' })
  applyBalance()
}

const adjustOpen = ref(false)
const adjustTarget = ref(null)
const adjustForm = reactive({ type: '年假', amount: 1, reason: '' })
function openAdjust(b) {
  adjustTarget.value = b
  Object.assign(adjustForm, { type: '年假', amount: 1, reason: '' })
  adjustOpen.value = true
}
function submitAdjust() {
  if (!adjustForm.amount) {
    toastWarn('请输入调整数量')
    return
  }
  if (!adjustForm.reason) {
    toastWarn('请填写调整原因')
    return
  }
  att.adjustLeave(adjustTarget.value.empNo, adjustForm.type, adjustForm.amount, adjustForm.reason, people.employees)
  toastOk(`已调整 ${adjustTarget.value.name} 的${adjustForm.type}余额`)
  adjustOpen.value = false
}


/* ---------- 发放规则（结构化） ---------- */
const WHEN_TYPES = ['年初统一发放', '入职当日发放', '按月发放', '按次发放（审批通过时入账）', '不发放']
const PRORATE_MODES = ['按在职月数折算', '按在职天数折算', '不折算']
const RESET_TYPES = ['每年初清零', '按账期滚动', '不清零']
const ruleOpen = ref(false)
const ruleTarget = ref(null)
const ruleEditing = ref(false)
const ruleUnit = computed(() => (ruleTarget.value ? ruleTarget.value.unit || '天' : '天'))
const ruleForm = reactive({
  grant: '', grantAmount: '', whenType: '年初统一发放', whenMonth: 1, whenDay: 1, fromEvent: '',
  prorateEnabled: true, prorateMode: '按在职月数折算', prorateMin: 0.5,
  resetType: '每年初清零', resetMonth: 1, resetDay: 1,
  carryAllowed: false, carryCap: '', expireMonth: 3, expireDay: 31, validMonths: '',
  note: ''
})

function defaultRule(t) {
  if (t.rule) return t.rule
  const whenType = /按次|审批通过/.test(t.grantTime || '') ? '按次发放（审批通过时入账）'
    : /入职/.test(t.grantTime || '') ? '入职当日发放'
      : /每月/.test(t.grantTime || '') ? '按月发放'
        : /随申请/.test(t.grantTime || '') ? '不发放' : '年初统一发放'
  return {
    grant: t.grantBasis || '', grantAmount: null, grantUnit: t.unit || '天',
    when: { type: whenType, month: 1, day: 1, fromEvent: '' },
    prorate: { enabled: /折算/.test(t.convertRule || '') && !/不折算/.test(t.convertRule || ''), mode: '按在职月数折算', minUnit: Number(t.minUnit) || 0.5 },
    reset: { type: /清零/.test(t.clearRule || '') ? '每年初清零' : /不/.test(t.clearRule || '') ? '不清零' : '按账期滚动', month: 1, day: 1 },
    carry: { allowed: /可结转/.test(t.expireRule || ''), cap: null, expireMonth: 3, expireDay: 31 },
    validMonths: null,
    note: ''
  }
}

function ruleTexts(r, unit) {
  const when = r.when || {}
  const pro = r.prorate || {}
  const rst = r.reset || {}
  const car = r.carry || {}
  const md = (m, d) => (m || '—') + '月' + (d || '—') + '日'
  const whenText = when.type === '年初统一发放' ? '每年 ' + md(when.month, when.day) + ' 一次性发放'
    : when.type === '入职当日发放' ? '入职当日发放（转正后按转正日补发）'
      : when.type === '按月发放' ? '每月 ' + (when.day || 1) + ' 日发放当月额度'
        : when.type === '按次发放（审批通过时入账）' ? (when.fromEvent ? when.fromEvent + '入账' : '审批通过时入账')
          : '不发放（无额度）'
  const grantText = r.grant + (r.grantAmount != null && r.grantAmount !== '' ? '：' + r.grantAmount + ' ' + (r.grantUnit || unit) : '')
  const proText = pro.enabled === false ? '不折算' : (pro.mode || '按在职月数折算') + '，最小 ' + (pro.minUnit != null ? pro.minUnit : 0.5) + ' ' + (r.grantUnit || unit)
  const resetText = rst.type === '每年初清零' ? '每年 ' + md(rst.month, rst.day) + ' 清零' : rst.type === '按账期滚动' ? '按账期滚动，不累计' : '不清零，按笔滚动'
  let expireText
  if (r.validMonths) expireText = '自入账起 ' + r.validMonths + ' 个月内有效，过期作废'
  else if (car.allowed) expireText = '可结转，上限 ' + (car.cap != null ? car.cap : '—') + ' ' + (r.grantUnit || unit) + '，次年 ' + md(car.expireMonth, car.expireDay) + ' 失效'
  else expireText = '不结转，到期清零'
  return { grant: grantText, when: whenText, prorate: proText, reset: resetText, expire: expireText }
}

const rulePreview = computed(() => ruleTexts({
  grant: ruleForm.grant || '（未填写口径）',
  grantAmount: ruleForm.grantAmount === '' ? null : ruleForm.grantAmount,
  grantUnit: ruleUnit.value,
  when: { type: ruleForm.whenType, month: ruleForm.whenMonth, day: ruleForm.whenDay, fromEvent: ruleForm.fromEvent },
  prorate: { enabled: ruleForm.prorateEnabled, mode: ruleForm.prorateMode, minUnit: ruleForm.prorateMin },
  reset: { type: ruleForm.resetType, month: ruleForm.resetMonth, day: ruleForm.resetDay },
  carry: { allowed: ruleForm.carryAllowed, cap: ruleForm.carryCap === '' ? null : ruleForm.carryCap, expireMonth: ruleForm.expireMonth, expireDay: ruleForm.expireDay },
  validMonths: ruleForm.validMonths === '' ? null : ruleForm.validMonths
}, ruleUnit.value))

function openRule(t) {
  const r = defaultRule(t)
  ruleTarget.value = t
  ruleEditing.value = !!(t && t.rule)
  Object.assign(ruleForm, {
    grant: r.grant || '',
    grantAmount: r.grantAmount == null ? '' : r.grantAmount,
    whenType: (r.when && r.when.type) || '年初统一发放',
    whenMonth: (r.when && r.when.month) || 1,
    whenDay: (r.when && r.when.day) || 1,
    fromEvent: (r.when && r.when.fromEvent) || '',
    prorateEnabled: !(r.prorate && r.prorate.enabled === false),
    prorateMode: (r.prorate && r.prorate.mode) || '按在职月数折算',
    prorateMin: (r.prorate && r.prorate.minUnit != null) ? r.prorate.minUnit : 0.5,
    resetType: (r.reset && r.reset.type) || '不清零',
    resetMonth: (r.reset && r.reset.month) || 1,
    resetDay: (r.reset && r.reset.day) || 1,
    carryAllowed: !!(r.carry && r.carry.allowed),
    carryCap: r.carry && r.carry.cap != null ? r.carry.cap : '',
    expireMonth: (r.carry && r.carry.expireMonth) || 3,
    expireDay: (r.carry && r.carry.expireDay) || 31,
    validMonths: r.validMonths == null ? '' : r.validMonths,
    note: r.note || ''
  })
  ruleOpen.value = true
}

function submitRule() {
  const t = ruleTarget.value
  if (!t) return
  if (!ruleForm.grant.trim()) return toastWarn('请填写「发放口径」，否则无法判断额度怎么来')
  if (ruleForm.grantAmount !== '' && (isNaN(Number(ruleForm.grantAmount)) || Number(ruleForm.grantAmount) < 0)) return toastWarn('「额度」必须是不小于 0 的数字，不设额度请留空')
  if (ruleForm.whenType === '年初统一发放') {
    if (!(ruleForm.whenMonth >= 1 && ruleForm.whenMonth <= 12)) return toastWarn('发放月份需在 1–12 之间')
    if (!(ruleForm.whenDay >= 1 && ruleForm.whenDay <= 31)) return toastWarn('发放日期需在 1–31 之间')
  }
  if (ruleForm.whenType === '按月发放' && !(ruleForm.whenDay >= 1 && ruleForm.whenDay <= 31)) return toastWarn('发放日需在 1–31 之间')
  if (ruleForm.prorateEnabled && !(Number(ruleForm.prorateMin) > 0)) return toastWarn('最小折算单位需大于 0')
  if (ruleForm.resetType === '每年初清零') {
    if (!(ruleForm.resetMonth >= 1 && ruleForm.resetMonth <= 12)) return toastWarn('重置月份需在 1–12 之间')
    if (!(ruleForm.resetDay >= 1 && ruleForm.resetDay <= 31)) return toastWarn('重置日期需在 1–31 之间')
  }
  if (ruleForm.carryAllowed) {
    if (!(ruleForm.expireMonth >= 1 && ruleForm.expireMonth <= 12)) return toastWarn('失效月份需在 1–12 之间')
    if (!(ruleForm.expireDay >= 1 && ruleForm.expireDay <= 31)) return toastWarn('失效日期需在 1–31 之间')
    if (ruleForm.carryCap !== '' && ruleForm.grantAmount !== '' && Number(ruleForm.carryCap) > Number(ruleForm.grantAmount)) {
      return toastWarn('结转上限（' + ruleForm.carryCap + '）不能大于发放额度（' + ruleForm.grantAmount + '）')
    }
  }
  const unit = t.unit || '天'
  const rule = {
    grant: ruleForm.grant.trim(),
    grantAmount: ruleForm.grantAmount === '' ? null : Number(ruleForm.grantAmount),
    grantUnit: unit,
    when: {
      type: ruleForm.whenType,
      month: ruleForm.whenType === '年初统一发放' ? Number(ruleForm.whenMonth || 1) : null,
      day: (ruleForm.whenType === '年初统一发放' || ruleForm.whenType === '按月发放') ? Number(ruleForm.whenDay || 1) : null,
      fromEvent: ruleForm.whenType === '按次发放（审批通过时入账）' ? ruleForm.fromEvent.trim() : ''
    },
    prorate: {
      enabled: !!ruleForm.prorateEnabled,
      mode: ruleForm.prorateEnabled ? ruleForm.prorateMode : '不折算',
      minUnit: Number(ruleForm.prorateMin) || 0.5
    },
    reset: {
      type: ruleForm.resetType,
      month: ruleForm.resetType === '每年初清零' ? Number(ruleForm.resetMonth || 1) : null,
      day: ruleForm.resetType === '每年初清零' ? Number(ruleForm.resetDay || 1) : null
    },
    carry: {
      allowed: !!ruleForm.carryAllowed,
      cap: ruleForm.carryAllowed && ruleForm.carryCap !== '' ? Number(ruleForm.carryCap) : null,
      expireMonth: ruleForm.carryAllowed ? Number(ruleForm.expireMonth || 3) : null,
      expireDay: ruleForm.carryAllowed ? Number(ruleForm.expireDay || 31) : null
    },
    validMonths: !ruleForm.carryAllowed && ruleForm.validMonths !== '' ? Number(ruleForm.validMonths) : null,
    note: ruleForm.note.trim()
  }
  const texts = ruleTexts(rule, unit)
  att.updateLeaveType(t.code, {
    rule,
    grantBasis: rule.grant + (rule.grantAmount != null ? '：' + rule.grantAmount + ' ' + unit : ''),
    grantTime: texts.when,
    convertRule: texts.prorate,
    clearRule: texts.reset,
    expireRule: texts.expire
  })
  ruleOpen.value = false
  toastOk('已保存「' + t.name + '」的发放规则，下一发放周期生效')
}

function exportBalance() {
  const lines = ['工号,姓名,部门,年假额度,年假已用,调休额度,调休已用,病假已用']
  balanceRows.value.forEach((b) => lines.push([b.empNo, b.name, b.dept, b.annualTotal, b.annualUsed, b.compTotal, b.compUsed, b.sickUsed].join(',')))
  csvDownload('假期余额.csv', lines)
  toastOk('假期余额已导出')
}
</script>

<style scoped>
.leave-layout { display: flex; min-height: 520px; }
.leave-master { width: 220px; flex: none; border-right: 1px solid #f0f0f0; padding: 8px; }
.leave-master__item { display: block; width: 100%; text-align: left; padding: 10px 12px; border-radius: 6px; border: 1px solid transparent; background: transparent; cursor: pointer; }
.leave-master__item:hover { background: #f7f9fc; }
.leave-master__item.is-on { background: #eef4ff; border-color: #d6e4ff; }
.leave-master__name { font-size: 13px; color: #1f1f1f; font-weight: 500; }
.leave-master__meta { font-size: 12px; color: #8c8c8c; margin-top: 2px; }
.leave-detail { flex: 1; min-width: 0; padding: 18px 24px 24px; }
.leave-detail__head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; padding-bottom: 12px; border-bottom: 1px solid #f0f0f0; }
.leave-detail__name { font-size: 17px; font-weight: 600; }
.leave-section { padding-top: 16px; }
.leave-section__title { font-weight: 600; font-size: 13px; margin-bottom: 10px; display: flex; align-items: baseline; gap: 10px; }
.leave-section__title small { font-weight: 400; color: #bfbfbf; font-size: 12px; }
.rule-preview { margin-top: 14px; padding: 10px 12px; border: 1px dashed #d9d9d9; border-radius: 6px; background: #fafafa; font-size: 12px; color: #595959; line-height: 1.9; }
.rule-preview span { color: #8c8c8c; }
.ui-btn--link.ui-btn--danger { background: transparent; border-color: transparent; color: #ff4d4f; padding: 0; }
.ui-btn--link.ui-btn--danger:hover { background: transparent; color: #ff7875; }
</style>
