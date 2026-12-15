<template>
  <div>
    <template v-if="view === 'list'">
      <div class="pv-page-head">
        <div>
          <h1 class="pv-page-head__title">我的申请</h1>
          <div class="pv-page-head__desc">我发起的所有审批申请，可在此直接发起新申请</div>
        </div>
        <div class="pv-page-head__act">
          <button type="button" class="ui-btn ui-btn--primary" @click="openStart">+ 发起申请</button>
        </div>
      </div>

      <div class="ui-card">
        <div class="ui-card__body">
          <div class="pv-toolbar ap-my-toolbar">
            <div class="pv-filters">
              <div class="pv-filter">
                <div class="pv-filter__ctrl">
                  <input v-model="filters.kw" class="ui-input ap-w-200" placeholder="搜索标题 / 编号" />
                </div>
              </div>
              <div class="pv-filter">
                <div class="pv-filter__ctrl pv-filter__ctrl--sm">
                  <select v-model="filters.cat" class="ui-select" aria-label="审批类型">
                    <option value="">全部类型</option>
                    <option v-for="c in cats" :key="c" :value="c">{{ c }}</option>
                  </select>
                </div>
              </div>
              <div class="pv-filter">
                <div class="pv-filter__ctrl pv-filter__ctrl--sm">
                  <select v-model="filters.status" class="ui-select" aria-label="状态">
                    <option value="">全部状态</option>
                    <option v-for="s in statusOptions" :key="s" :value="s">{{ s }}</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead>
              <tr>
                <th>申请编号</th>
                <th>类型</th>
                <th>子类</th>
                <th>申请标题</th>
                <th style="width: 64px">明细</th>
                <th>提交日期</th>
                <th>当前节点</th>
                <th>状态</th>
                <th style="width: 156px">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="a in pageRows" :key="a.id">
                <td class="ap-nowrap ap-num">{{ a.id }}</td>
                <td class="ap-nowrap">{{ a.cat }}<span v-if="isBatch(a)" class="ap-chip">批量</span></td>
                <td class="ap-nowrap">{{ a.sub }}</td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main">{{ a.title }}</div>
                    <div v-if="a.status === '部分通过'" class="pv-cell__sub">
                      通过 <b class="ap-ok">{{ a.passed || 0 }}</b> · 驳回 <b>{{ a.rejected || 0 }}</b>，未通过的明细可调整后重新提交
                    </div>
                    <div v-else-if="isBatch(a)" class="pv-cell__sub">
                      批次 {{ a.batchCode || a.id }}　按明细逐条回写下游
                    </div>
                  </div>
                </td>
                <td class="ap-nowrap ap-num">{{ a.detailCount || 1 }}</td>
                <td class="ap-nowrap ap-num">{{ a.date }}</td>
                <td class="ap-nowrap">{{ a.node }}</td>
                <td><UiTag :text="a.status" :type="statusType(a.status)" /></td>
                <td>
                  <div class="pv-ops">
                    <template v-if="a.status === '草稿'">
                      <button type="button" class="ui-btn ui-btn--text ui-btn--sm" @click="editDraft(a)">编辑</button>
                      <button type="button" class="ui-btn ui-btn--text ui-btn--sm ap-danger" @click="remove(a)">删除</button>
                    </template>
                    <template v-else>
                      <button type="button" class="ui-btn ui-btn--text ui-btn--sm" @click="viewApp(a)">查看</button>
                      <template v-if="a.status === '审批中'">
                        <button type="button" class="ui-btn ui-btn--text ui-btn--sm ap-danger" @click="withdraw(a)">撤回</button>
                      </template>
                      <template v-else-if="a.status === '已撤回'">
                        <button type="button" class="ui-btn ui-btn--text ui-btn--sm" @click="resubmit(a)">再次提交</button>
                        <button type="button" class="ui-btn ui-btn--text ui-btn--sm ap-danger" @click="remove(a)">删除</button>
                      </template>
                    </template>
                  </div>
                </td>
              </tr>
              <tr v-if="!pageRows.length">
                <td colspan="9"><div class="pv-empty-cell">暂无数据</div></td>
              </tr>
            </tbody>
          </table>
        </div>
        <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
      </div>
    </template>

    <!-- 发起申请 -->
    <template v-else>
      <div class="pv-page-head">
        <div>
          <h1 class="pv-page-head__title">发起申请</h1>
          <div class="pv-page-head__desc">选择审批类型，快速发起审批申请</div>
        </div>
        <div class="pv-page-head__act">
          <button type="button" class="ui-btn ui-btn--default" @click="backToList">返回我的申请</button>
        </div>
      </div>

      <div class="ui-card">
        <div class="ui-card__body">
          <div class="ui-tabs ap-cat-tabs" role="tablist">
            <button
              v-for="c in cats"
              :key="c"
              type="button"
              class="ui-tabs__tab"
              role="tab"
              :aria-selected="cat === c"
              @click="cat = c"
            >{{ c }}</button>
          </div>

          <div v-for="c in cats" v-show="cat === c" :key="c">
            <template v-if="c === '人事审批'">
              <template v-if="selfCards.length">
                <div class="ap-fn-sec">
                  <span class="ap-fn-sec__title">员工自助申请</span>
                  <span class="ap-fn-sec__hint">由员工本人发起，走同一套审批流（模板 TPL-010）</span>
                </div>
                <div class="ap-fn-grid">
                  <button
                    v-for="s in selfCards"
                    :key="s.name"
                    type="button"
                    class="ap-fn-card"
                    :class="{ 'ap-fn-card--off': !s.open }"
                    @click="onSelfCard(s)"
                  >
                    <span class="ap-fn-card__icon">{{ s.icon }}</span>
                    <span class="ap-fn-card__name">{{ s.name }}</span>
                    <span class="ap-fn-card__desc">{{ s.desc }}</span>
                    <span v-if="!s.open" class="ap-fn-card__link ap-fn-card__link--off">本期未开放</span>
                  </button>
                </div>
              </template>
              <div class="ap-fn-sec">
                <span class="ap-fn-sec__title">由 HR / 业务发起</span>
                <span class="ap-fn-sec__hint">需核编核薪，不在本页建单</span>
              </div>
              <div class="ap-fn-grid">
                <button v-for="s in HR_ONLY_ENTRIES" :key="s.name" type="button" class="ap-fn-card ap-fn-card--dim" @click="goEmployeeModule(s.name)">
                  <span class="ap-fn-card__icon">{{ s.icon }}</span>
                  <span class="ap-fn-card__name">{{ s.name }}</span>
                  <span class="ap-fn-card__desc">{{ s.desc }}</span>
                  <span class="ap-fn-card__link">前往员工管理 →</span>
                </button>
              </div>
              <div class="ap-start-note">
                入职、调动、调薪、主体变更需先确认编制、服务方案与客户口径，请到「员工管理 › 人事异动」办理：单人直接发起异动，多人勾选花名册做批量异动。提交后仍回到本模块审批，审批通过再回写花名册。
              </div>
            </template>
            <div v-else class="ap-fn-grid">
              <button v-for="s in cardsOf(c)" :key="s.name" type="button" class="ap-fn-card" @click="pickForm(s)">
                <span class="ap-fn-card__icon">{{ s.icon }}</span>
                <span class="ap-fn-card__name">{{ s.name }}</span>
                <span class="ap-fn-card__desc">{{ s.desc }}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- 审批申请表单 -->
    <UiModal v-model="formOpen" :title="formTitle" size="xl">
      <div class="ap-form-section">
        <div class="ap-form-section__title">{{ formTitle }}</div>
        <div class="pv-form-grid ap-form-grid">
          <div v-for="(f, i) in fields" :key="i" class="ui-field" :class="{ 'ap-span-2': f[1] === 'textarea' }">
            <label class="ui-field__label" :class="{ 'ui-field__label--required': f[2] }">{{ f[0] }}</label>
            <select v-if="f[1] === 'select'" v-model="formData.values[f[0]]" class="ui-select">
              <option value="">请选择</option>
              <option v-for="o in f[3]" :key="o" :value="o">{{ o }}</option>
            </select>
            <textarea v-else-if="f[1] === 'textarea'" v-model="formData.values[f[0]]" class="ui-textarea" rows="3" :placeholder="`请输入${f[0]}`"></textarea>
            <input v-else v-model="formData.values[f[0]]" class="ui-input" :type="inputType(f[1])" :placeholder="`请输入${f[0]}`" />
          </div>
        </div>
      </div>

      <div class="ap-form-section">
        <div class="ap-form-section__title">附件</div>
        <div class="ap-attach" @click="uploadAttach">
          <div class="ap-attach__text">点击或拖拽上传附件</div>
          <div class="ap-attach__hint">支持 JPG、PDF、Word、Excel，单个文件不超过 10MB</div>
          <div v-if="formData.attach" class="ap-attach__file">{{ formData.attach }}</div>
        </div>
      </div>

      <div class="ap-form-section">
        <div class="ap-form-section__title">审批流程</div>
        <div class="ui-steps ap-steps">
          <div class="ui-steps__item ui-steps__item--done"><span class="ui-steps__idx">1</span>发起人</div>
          <span class="ui-steps__line" style="flex: 0 0 32px"></span>
          <div class="ui-steps__item ui-steps__item--active"><span class="ui-steps__idx">2</span>当前审批</div>
          <span class="ui-steps__line" style="flex: 0 0 32px"></span>
          <div class="ui-steps__item"><span class="ui-steps__idx">3</span>抄送</div>
        </div>
        <div class="ap-rule">
          <div class="ap-rule__title">审批人</div>
          <div class="ap-picker">
            <span class="ap-person">{{ approver }} <span class="ap-person__x" @click="approver = ''">×</span></span>
            <button type="button" class="ap-person-add" @click="addPerson('approver')">+ 添加审批人</button>
          </div>
          <div class="ap-hint">可添加多个审批人，支持依次审批或会签</div>
        </div>
        <div class="ap-rule">
          <div class="ap-rule__title">抄送人</div>
          <div class="ap-picker">
            <span class="ap-person">{{ cc }} <span class="ap-person__x" @click="cc = ''">×</span></span>
            <button type="button" class="ap-person-add" @click="addPerson('cc')">+ 添加抄送人</button>
          </div>
          <div class="ap-hint">抄送人仅查看审批进度，不参与审批</div>
        </div>
      </div>

      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="formOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--default" @click="saveDraft">存草稿</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitForm">提交申请</button>
      </template>
    </UiModal>

    <ApprovalDetail v-model="detailOpen" :app="current" />

    <!-- HR / 业务发起入口说明 -->
    <UiModal v-model="hrOpen" :title="`${hrName} · 需在员工管理办理`" size="lg">
      <div class="ui-alert ui-alert--info">
        <span class="ui-alert__icon">i</span>
        <span>「{{ hrName }}」涉及编制、服务方案与客户确认，审批管理不单独建单。请到「员工管理 › 人事异动」发起，提交后会自动回到这里进入审批。</span>
      </div>
      <div class="ap-hint" style="margin-top: 12px">单人：点「发起异动」；多人：在花名册勾选后点「批量异动」，按服务方案自动拆单。</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="hrOpen = false">知道了</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="jumpEmpModule">前往员工管理</button>
      </template>
    </UiModal>

    <!-- 员工自助 · 离职申请 -->
    <UiModal v-model="selfOpen" :title="`离职申请 · ${SELF_EMP.name}`" size="lg">
      <div class="ap-self-head">
        <span class="ap-fn-card__icon ap-self-head__icon">👤</span>
        <div>
          <div class="ap-self-head__name">{{ SELF_EMP.name }} · {{ SELF_EMP.dept }} · {{ SELF_EMP.empNo }}</div>
          <div class="ap-hint">工号取自登录态，自助单只能为本人发起；直属上级 {{ SELF_EMP.manager }}，入职日期 {{ SELF_EMP.hireDate }}</div>
        </div>
      </div>
      <div class="pv-form-grid ap-form-grid">
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">离职类型</label>
          <select v-model="selfForm.leaveType" class="ui-select">
            <option v-for="o in ['主动离职', '协商解除', '合同到期不续', '试用期不合格']" :key="o" :value="o">{{ o }}</option>
          </select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">最后工作日</label>
          <input v-model="selfForm.lastDay" class="ui-input" type="date" />
          <div class="ap-hint">社保缴至 {{ String(selfForm.lastDay || '').slice(0, 7) }}{{ String(selfForm.lastDay || '').slice(0, 7) ? '，次月停缴需同步减员' : '' }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">工作交接人</label>
          <select v-model="selfForm.handover" class="ui-select">
            <option v-for="o in SELF_EMP.handovers" :key="o" :value="o">{{ o }}</option>
          </select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">交接截止</label>
          <input v-model="selfForm.handoverEnd" class="ui-input" type="date" />
        </div>
        <div class="ui-field ap-span-2">
          <label class="ui-field__label ui-field__label--required">离职原因</label>
          <textarea v-model="selfForm.reason" class="ui-textarea" rows="3" placeholder="请说明离职原因，审批人据此判断是否挽留"></textarea>
        </div>
        <div class="ui-field ap-span-2">
          <label class="ui-field__label">附件</label>
          <div class="ap-self-upload">
            <button type="button" class="ui-btn ui-btn--default" @click="uploadSelfAttach">＋ 上传离职申请书</button>
            <span class="ap-hint">辞职信、协商解除协议等，可后补</span>
            <span v-if="selfForm.attach" class="ap-self-upload__file">{{ selfForm.attach }}</span>
          </div>
        </div>
      </div>
      <div class="ap-form-section__title" style="margin-top: 16px">审批流程（按 TPL-010 实时解析）</div>
      <div class="ap-self-flow">
        <div class="ap-self-flow__item"><span class="ap-self-flow__idx">1</span><span>直属上级（{{ SELF_EMP.manager }}） · 或签</span></div>
        <div class="ap-self-flow__item"><span class="ap-self-flow__idx">2</span><span>人事经理（周敏） · 或签</span></div>
        <div class="ap-self-flow__item"><span class="ap-self-flow__idx">抄</span><span>王芳</span></div>
      </div>
      <div class="ui-alert ui-alert--warning" style="margin-top: 16px">
        <span class="ui-alert__icon">!</span>
        <span>提交后花名册状态变为「离职办理中」；审批通过且到最后工作日再转「已离职」，并触发账号回收与社保减员。</span>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="selfOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitSelfResign">提交审批</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiTag from '@/components/ui/UiTag.vue'
import ApprovalDetail from '../components/ApprovalDetail.vue'
import { APPROVAL_CATS, SUB_TYPES, fieldsOf, useApprovalStore } from '@/stores/approval'
import {
  SELF_SCENE_ORDER, SELF_SCENE_META, HR_ONLY_ENTRIES
} from '../data/approvalMeta'
import { toastOk, toastWarn, toastInfo } from '@/utils/toast'
import { ElMessageBox } from 'element-plus'

const store = useApprovalStore()
const router = useRouter()
const cats = APPROVAL_CATS
const statusOptions = ['审批中', '已通过', '部分通过', '已拒绝', '已驳回', '已撤回', '草稿']

const view = ref('list')
const filters = reactive({ cat: '', status: '', kw: '' })
const page = ref(1)
const size = ref(10)

const filtered = computed(() => {
  const kw = filters.kw.trim().toLowerCase()
  return store.myApps.filter((a) => {
    if (filters.cat && a.cat !== filters.cat) return false
    if (filters.status && a.status !== filters.status) return false
    if (kw && !String(a.title).toLowerCase().includes(kw) && !String(a.id).toLowerCase().includes(kw)) return false
    return true
  })
})
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

watch([() => filtered.value.length, size], () => {
  const max = Math.max(1, Math.ceil(filtered.value.length / size.value))
  if (page.value > max) page.value = max
})
watch([() => filters.cat, () => filters.status, () => filters.kw], () => {
  page.value = 1
})

function isBatch(a) {
  return !!(a && a.detailCount && a.detailCount > 1)
}

const STATUS_MAP = { 审批中: 'warning', 已通过: 'success', 部分通过: 'warning', 已拒绝: 'error', 已驳回: 'error', 已撤回: 'default', 草稿: 'default' }
function statusType(s) {
  return STATUS_MAP[s] || 'default'
}

const detailOpen = ref(false)
const current = ref({})
function viewApp(a) {
  current.value = store.myAppById(a.id) || a
  detailOpen.value = true
}

async function withdraw(a) {
  try {
    await ElMessageBox.confirm(`确认撤回申请「${a.title}」吗？撤回后该申请将变为「已撤回」状态。`, '撤回确认', {
      confirmButtonText: '确认撤回', cancelButtonText: '取消', type: 'warning'
    })
    store.withdraw(a.id)
    toastOk('申请已撤回')
  } catch {}
}

async function remove(a) {
  try {
    await ElMessageBox.confirm(`确认删除申请「${a.title}」吗？删除后不可恢复。`, '删除确认', {
      confirmButtonText: '确认删除', cancelButtonText: '取消', type: 'warning'
    })
    store.removeApp(a.id)
    toastOk('申请已删除')
  } catch {}
}

function resubmit(a) {
  store.resubmit(a.id)
  toastOk('已重新提交，等待审批')
}

/* ---------------- 发起申请 ---------------- */
const START_CARDS = {
  假勤审批: [
    { name: '请假', icon: '📝', desc: '事假/病假/年假' },
    { name: '补卡', icon: '🕐', desc: '漏打卡补卡申请' },
    { name: '加班', icon: '⏰', desc: '加班申请登记' },
    { name: '调休', icon: '📆', desc: '加班调休申请' },
    { name: '出差', icon: '✈️', desc: '出差申请审批' }
  ],
  业务审批: [
    { name: '报价', icon: '💰', desc: '项目报价申请' },
    { name: '合同', icon: '📄', desc: '合同签订审批' },
    { name: '投标', icon: '📋', desc: '投标申请' },
    { name: '其他', icon: '📌', desc: '其他业务审批', formSub: '其他业务' }
  ],
  行政审批: [
    { name: '用印', icon: '🔖', desc: '文件用印申请' },
    { name: '用车', icon: '🚗', desc: '公车使用申请' },
    { name: '采购', icon: '🛒', desc: '物品采购申请' },
    { name: '领用', icon: '📦', desc: '办公用品领用' },
    { name: '公文', icon: '📰', desc: '公文发布申请' },
    { name: '会议', icon: '👥', desc: '会议室预订' },
    { name: '报表', icon: '📊', desc: '报表生成申请', formSub: '报表申请' }
  ],
  财务审批: [
    { name: '日常报销', icon: '💵', desc: '日常费用报销' },
    { name: '差旅报销', icon: '🧳', desc: '出差费用报销' },
    { name: '工资审批', icon: '💼', desc: '月度工资审批' },
    { name: '借款', icon: '🏧', desc: '员工/部门借款', formSub: '借款申请' },
    { name: '备用金', icon: '🏦', desc: '备用金申请核销' },
    { name: '付款', icon: '💳', desc: '对外付款审批' }
  ]
}
const SELF_TPL_ID = 'TPL-010'
const selfCards = computed(() => {
  const tpl = store.templateById(SELF_TPL_ID)
  const initiator = (tpl && tpl.initiator) || 'biz'
  if (initiator === 'biz') return []
  const scenes = (tpl && tpl.selfScenes) || []
  return SELF_SCENE_ORDER.filter((n) => scenes.includes(n)).map((n) => ({
    name: n,
    ...(SELF_SCENE_META[n] || { icon: '📄', desc: `${n}自助申请`, open: false })
  }))
})
const FORM_TITLES = { 报表申请: '报表申请', 借款申请: '借款审批', 其他业务: '其他业务审批' }
const FORM_CANON = { 报表申请: '报表', 借款申请: '借款', 其他业务: '其他' }

const SELF_EMP = {
  empNo: 'E1021', name: '杨帆', dept: '后端组', position: '后端工程师',
  manager: '陈静', hireDate: '2025-11-11',
  handovers: ['陈静（直属上级）', '李静（HRBP）', '张会计（财务）']
}
const selfOpen = ref(false)
const selfForm = reactive({ leaveType: '主动离职', lastDay: '', handover: SELF_EMP.handovers[0], handoverEnd: '', reason: '', attach: '' })
function onSelfCard(s) {
  if (!s.open) {
    toastInfo(`${s.name}自助申请本期未开放，请由 HR 在员工管理发起`)
    return
  }
  Object.assign(selfForm, { leaveType: '主动离职', lastDay: '', handover: SELF_EMP.handovers[0], handoverEnd: '', reason: '', attach: '' })
  selfOpen.value = true
}
function uploadSelfAttach() {
  selfForm.attach = selfForm.attach || '离职申请书.pdf'
  toastInfo('已选择附件：离职申请书.pdf')
}
function submitSelfResign() {
  if (!selfForm.lastDay) { toastWarn('请选择最后工作日'); return }
  if (selfForm.lastDay < SELF_EMP.hireDate) { toastWarn(`最后工作日不能早于入职日期（${SELF_EMP.hireDate}）`); return }
  if (!selfForm.reason.trim()) { toastWarn('请填写离职原因'); return }
  const date = selfForm.lastDay
  const app = store.addApplication({
    cat: '人事审批',
    sub: '离职',
    title: `${SELF_EMP.name} · 离职申请`,
    form: [
      ['异动单号', ''], ['异动类型', '离职'], ['员工', `${SELF_EMP.name}（${SELF_EMP.empNo}）`],
      ['部门 / 职位', `${SELF_EMP.dept} · ${SELF_EMP.position}`], ['最后工作日', date],
      ['交接人', selfForm.handover], ['发起方', '员工自助'],
      ['离职类型', selfForm.leaveType], ['交接截止', selfForm.handoverEnd || '—'], ['离职原因', selfForm.reason.trim()]
    ]
  })
  selfOpen.value = false
  view.value = 'list'
  page.value = 1
  toastOk(`已提交 ${app.id}：等待直属上级审批`)
}

const hrOpen = ref(false)
const hrName = ref('')
function goEmployeeModule(name) {
  hrName.value = name
  hrOpen.value = true
}
function jumpEmpModule() {
  hrOpen.value = false
  router.push({ name: 'module-page', params: { module: 'employee', page: '员工异动' } })
}
function cardsOf(c) {
  return START_CARDS[c] || SUB_TYPES[c].map((n) => ({ name: n, icon: '📄', desc: `发起${n}申请` }))
}

const cat = ref('假勤审批')
function openStart() {
  cat.value = '假勤审批'
  view.value = 'start'
}
function backToList() {
  view.value = 'list'
}

const formOpen = ref(false)
const editingId = ref('')
const approver = ref('直属上级')
const cc = ref('HR 专员')
const formData = reactive({ sub: '', cat: '', values: {}, attach: '' })
const fields = computed(() => (formData.sub ? fieldsOf(formData.sub) : []))
const formTitle = computed(() => (formData.sub ? (FORM_TITLES[formData.sub] || `${formData.sub}审批`) : ''))

function pick(sub) {
  editingId.value = ''
  formData.sub = sub
  formData.cat = cat.value
  formData.values = {}
  formData.attach = ''
  approver.value = '直属上级'
  cc.value = 'HR 专员'
  fieldsOf(sub).forEach((f) => { formData.values[f[0]] = '' })
  formOpen.value = true
}
function pickForm(card) {
  pick(card.formSub || card.name)
}

function inputType(t) {
  if (t === 'date') return 'date'
  if (t === 'time') return 'time'
  if (t === 'datetime') return 'datetime-local'
  if (t === 'number') return 'number'
  return 'text'
}
function addPerson(which) {
  if (which === 'approver') approver.value = approver.value ? `${approver.value}、部门负责人` : '部门负责人'
  else cc.value = cc.value ? `${cc.value}、HRBP` : 'HRBP'
  toastInfo(which === 'approver' ? '已添加审批人' : '已添加抄送人')
}
function uploadAttach() {
  formData.attach = formData.attach || '附件_1.pdf'
  toastInfo('已选择附件：附件_1.pdf')
}
function validate() {
  for (const f of fields.value) {
    if (f[2] && !String(formData.values[f[0]] || '').trim()) {
      toastWarn(`请填写${f[0]}`)
      return false
    }
  }
  return true
}
function buildForm() {
  return fields.value.map((f) => [f[0], formData.values[f[0]] || '—'])
}
function displayTitle() {
  if (formData.values['申请标题']) return formData.values['申请标题']
  return formData.sub.endsWith('申请') ? formData.sub : `${formData.sub}申请`
}
function submitForm() {
  if (!validate()) return
  if (editingId.value) store.removeApp(editingId.value)
  store.addApplication({
    cat: formData.cat,
    sub: FORM_CANON[formData.sub] || formData.sub,
    title: displayTitle(),
    form: buildForm()
  })
  formOpen.value = false
  view.value = 'list'
  page.value = 1
  toastOk('申请已提交，等待审批')
}
function saveDraft() {
  if (editingId.value) store.removeApp(editingId.value)
  store.saveDraft({
    cat: formData.cat,
    sub: FORM_CANON[formData.sub] || formData.sub,
    title: displayTitle(),
    form: buildForm()
  })
  formOpen.value = false
  view.value = 'list'
  page.value = 1
  toastOk('草稿已保存')
}
function editDraft(a) {
  editingId.value = a.id
  formData.cat = a.cat
  formData.sub = a.sub
  formData.values = {}
  fieldsOf(a.sub).forEach((f) => {
    const hit = (a.form || []).find((x) => x[0] === f[0])
    formData.values[f[0]] = hit && hit[1] !== '—' ? hit[1] : ''
  })
  formData.attach = ''
  formOpen.value = true
}
</script>

<style scoped>
.ap-my-toolbar { margin-bottom: var(--space-sm); }
.ap-w-200 { width: 200px; max-width: 100%; }
.ap-nowrap { white-space: nowrap; }
.ap-num { font-variant-numeric: tabular-nums; }
.ap-ok { color: var(--palette-success-6); }
.ap-fn-sec__hint { font-size: 12px; color: var(--muted-foreground); }
.ap-start-note {
  margin-top: var(--space-md);
  padding: 10px 14px;
  border-radius: var(--radius-lg);
  background: var(--palette-primary-1);
  font-size: 12px;
  line-height: 1.7;
  color: rgba(0, 0, 0, .55);
}
.ap-plus { font-size: 14px; margin-right: 2px; }
.ap-chip {
  display: inline-block;
  margin-left: 6px;
  padding: 0 5px;
  font-size: 11px;
  line-height: 17px;
  color: var(--palette-warning-7);
  background: var(--palette-warning-1);
  border: 1px solid var(--palette-warning-3);
  border-radius: 4px;
}
.ap-danger { color: var(--palette-error-6); }
.ap-danger:hover { color: var(--palette-error-7); }
.ap-cat-tabs { margin-bottom: 16px; }
.ap-fn-sec { display: flex; align-items: center; gap: 10px; margin: 4px 0 10px; }
.ap-fn-sec + .ap-fn-grid { margin-bottom: 18px; }
.ap-fn-sec__title { font-size: 13px; font-weight: 600; }
.ap-fn-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  padding-bottom: 4px;
}
.ap-fn-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  padding: 14px 16px;
  text-align: left;
  background: var(--background);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  cursor: pointer;
  transition: all .15s;
}
.ap-fn-card:hover { border-color: var(--primary); box-shadow: 0 2px 8px rgba(0, 62, 179, .08); }
.ap-fn-card__icon { font-size: 20px; line-height: 1.1; }
.ap-fn-card__name { font-size: 14px; font-weight: 600; color: var(--foreground); }
.ap-fn-card__desc { font-size: 12px; color: var(--muted-foreground); }
.ap-fn-card__link { font-size: 12px; color: var(--primary); }
.ap-fn-card--dim { background: var(--palette-neutral-1); }
.ap-fn-card--off { opacity: 0.55; cursor: not-allowed; }
.ap-fn-card__link--off { color: rgba(0, 0, 0, .35); }
.ap-hint { margin-top: 6px; font-size: 12px; color: rgba(0, 0, 0, .45); }
.ap-self-head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  margin-bottom: 16px;
  border-radius: var(--radius-lg);
  background: rgba(0, 0, 0, .02);
  font-size: 13px;
}
.ap-self-head__icon { width: 32px; height: 32px; display: grid; place-items: center; font-size: 15px; border-radius: 8px; background: var(--palette-primary-1); }
.ap-self-head__name { font-weight: 600; }
.ap-self-flow { display: flex; flex-direction: column; gap: 2px; }
.ap-self-flow__item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 8px;
  font-size: 12px;
  border-left: 2px solid var(--palette-primary-3, #91caff);
  background: rgba(0, 0, 0, .015);
}
.ap-self-flow__idx {
  width: 18px;
  height: 18px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: var(--palette-primary-1);
  font-size: 10px;
  flex: none;
}
.ap-self-upload { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.ap-self-upload__file { font-size: 12px; color: var(--primary); }
.ap-form-section + .ap-form-section { margin-top: 18px; }
.ap-form-section__title { margin-bottom: 10px; font-size: 13px; font-weight: 600; }
.ap-form-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.ap-span-2 { grid-column: span 2; }
.ap-attach {
  padding: 18px 16px;
  text-align: center;
  border: 1px dashed var(--border);
  border-radius: var(--radius-lg);
  cursor: pointer;
  transition: border-color .15s;
}
.ap-attach:hover { border-color: var(--primary); }
.ap-attach__text { font-size: 13px; color: var(--foreground); }
.ap-attach__hint { margin-top: 4px; font-size: 12px; color: var(--muted-foreground); }
.ap-attach__file { margin-top: 8px; font-size: 12px; color: var(--primary); }
.ap-steps { padding: 4px 0 14px; }
.ap-rule + .ap-rule { margin-top: 12px; }
.ap-rule__title { margin-bottom: 6px; font-size: 12px; color: var(--muted-foreground); }
.ap-picker { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.ap-person {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 8px;
  font-size: 12px;
  color: var(--foreground);
  background: var(--palette-primary-1);
  border: 1px solid var(--palette-primary-3);
  border-radius: 4px;
}
.ap-person__x { color: rgba(0, 0, 0, .45); cursor: pointer; }
.ap-person__x:hover { color: var(--palette-error-6); }
.ap-person-add {
  padding: 2px 6px;
  font-size: 12px;
  color: var(--primary);
  background: none;
  border: 0;
  cursor: pointer;
}
@media (max-width: 720px) {
  .ap-fn-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .ap-form-grid { grid-template-columns: minmax(0, 1fr); }
  .ap-span-2 { grid-column: span 1; }
}
</style>
