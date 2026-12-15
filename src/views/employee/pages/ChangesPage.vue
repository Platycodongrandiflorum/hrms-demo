<template>
  <div>
    <PageHead title="员工异动">
      <button type="button" class="ui-btn ui-btn--default" @click="goBatchPick">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v13M4 14l3 3 3-3"/><path d="M17 20V7M14 10l3-3 3 3"/></svg>
        批量异动
      </button>
      <button type="button" class="ui-btn ui-btn--primary" @click="openAdd()">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>
        发起异动
      </button>
    </PageHead>

    <div class="ui-card">
      <div class="ui-tabs" style="padding: 0 var(--card-padding)">
        <button
          v-for="t in MOVE_TABS"
          :key="t.key"
          type="button"
          class="ui-tabs__tab"
          role="tab"
          :aria-selected="activeTab === t.key ? 'true' : 'false'"
          @click="selectTab(t.key)"
        >
          {{ t.label }}（{{ tabCount(t.key) }}）
        </button>
      </div>
      <div class="ui-card__body" style="padding-bottom: var(--space-md)">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">选择员工 / 部门</span>
              <input v-model="draft.keyword" class="ui-input pv-filter__ctrl" placeholder="输入姓名 / 部门 / 单号模糊搜索" @keyup.enter="applyFilters" />
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">生效日期</span>
              <div class="pv-range">
                <input v-model="draft.from" type="date" class="ui-input" />
                <span class="ui-text--tertiary">至</span>
                <input v-model="draft.to" type="date" class="ui-input" />
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">状态</span>
              <div class="pv-filter__ctrl">
                <select v-model="draft.status" class="ui-select">
                  <option value="">全部状态</option>
                  <option v-for="s in STATUS_OPTIONS" :key="s" :value="s">{{ s }}</option>
                </select>
              </div>
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="applyFilters">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="resetFilters">重置</button>
          </div>
        </div>
      </div>

      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>异动单号</th>
              <th>姓名</th>
              <th>部门</th>
              <th>职位</th>
              <th>异动内容</th>
              <th>生效日期</th>
              <th>申请人</th>
              <th v-if="extraHead">{{ extraHead }}</th>
              <th>批次</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in pageRows" :key="r.key">
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-num">{{ r.code }}</div>
                  <div class="pv-cell__sub">申请 {{ r.createTime || '—' }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-strong">{{ r.name }}</div>
                  <div class="pv-cell__sub pv-num">{{ r.empNo || '待建档' }}</div>
                </div>
              </td>
              <td>{{ r.dept || '—' }}</td>
              <td>{{ r.position || '—' }}</td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ r.before }}</div>
                  <div class="pv-cell__sub">→ {{ r.after }}</div>
                </div>
              </td>
              <td class="pv-num">{{ r.effectDate }}</td>
              <td>{{ r.applicant }}</td>
              <td v-if="extraHead">
                <template v-if="activeTab === 'onboarding'"><UiTag :text="r.basic || '未提交'" /></template>
                <template v-else-if="activeTab === '入职'"><span class="ui-tag ui-tag--outline">{{ r.joinSource || '入职流程' }}</span></template>
                <template v-else>{{ r.leaveType || '—' }}</template>
              </td>
              <td>
                <button v-if="r.batchCode" type="button" class="pv-batch-tag" :title="`查看批次 ${r.batchCode}`" @click="openBatchDetail(r)">
                  {{ r.batchCode.slice(-4) }} · {{ r.batchSeq }}
                </button>
                <span v-else class="ui-text--tertiary">单条</span>
              </td>
              <td><UiTag :text="r.status" :type="statusType(r.status)" /></td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link" @click="openDetail(r)">详情</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length">
              <td :colspan="extraHead ? 11 : 10">
                <div class="pv-empty-cell">「{{ activeTabLabel }}」下暂无记录，可调整员工、日期区间或状态后重新查询</div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <!-- 详情 -->
    <UiModal v-model="detailOpen" :title="detail ? `异动详情 · ${detail.code}` : '异动详情'" size="lg">
      <div v-if="detail">
        <div class="ui-desc pv-kv pv-kv--4" style="margin-bottom: 16px">
          <div class="ui-desc__item"><div class="ui-desc__label">异动单号</div><div class="ui-desc__value pv-num">{{ detail.code }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">异动类型</div><div class="ui-desc__value"><span class="ui-tag ui-tag--outline">{{ detail.type }}</span></div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">员工</div><div class="ui-desc__value">{{ detail.name }}<span v-if="detail.empNo" class="ui-text--tertiary pv-num"> · {{ detail.empNo }}</span></div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">部门 / 职位</div><div class="ui-desc__value">{{ detail.dept || '—' }} · {{ detail.position || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">异动前</div><div class="ui-desc__value">{{ detail.before }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">异动后</div><div class="ui-desc__value">{{ detail.after }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">生效日期</div><div class="ui-desc__value pv-num">{{ detail.effectDate }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">申请人</div><div class="ui-desc__value">{{ detail.applicant }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value"><UiTag :text="detail.status" :type="statusType(detail.status)" /></div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">申请时间</div><div class="ui-desc__value pv-num">{{ detail.createTime || '—' }}</div></div>
          <div v-if="detail.kind === 'onboarding'" class="ui-desc__item"><div class="ui-desc__label">基本信息</div><div class="ui-desc__value"><UiTag :text="detail.basic || '未提交'" /></div></div>
          <div v-if="detail.kind === 'change' && detail.joinSource" class="ui-desc__item"><div class="ui-desc__label">来源</div><div class="ui-desc__value">{{ detail.joinSource }}</div></div>
          <div v-if="detail.kind === 'change' && detail.type === '离职'" class="ui-desc__item"><div class="ui-desc__label">离职类型 / 交接</div><div class="ui-desc__value">{{ detail.leaveType || '—' }} · {{ detail.handover || '—' }}</div></div>
          <div v-if="detail.batchCode" class="ui-desc__item"><div class="ui-desc__label">所属批次</div><div class="ui-desc__value pv-num">{{ detail.batchCode }} · 第 {{ detail.batchSeq }} 条</div></div>
          <div v-if="detail.attachName" class="ui-desc__item"><div class="ui-desc__label">附件</div><div class="ui-desc__value">{{ detail.attachName }}</div></div>
          <div class="ui-desc__item" style="grid-column: span 2"><div class="ui-desc__label">异动原因</div><div class="ui-desc__value">{{ detail.reason || '—' }}</div></div>
        </div>

        <template v-if="detail.kind === 'onboarding'">
          <div class="pv-section__title">入职流程</div>
          <div class="pv-flow" style="margin-bottom: 12px">
            <template v-for="(s, i) in ONB_STEPS" :key="s">
              <span class="pv-flow__node" :class="onbStepClass(s)">{{ s }}</span>
              <span v-if="i < ONB_STEPS.length - 1" class="pv-flow__arrow">→</span>
            </template>
          </div>
          <div v-if="detail.status === '已取消'" class="ui-alert ui-alert--warning"><span class="ui-alert__icon">!</span><span>该入职单已取消，不再推进。</span></div>
          <div v-if="detail.status === '初审失败'" class="ui-alert ui-alert--error"><span class="ui-alert__icon">!</span><span>初审未通过，请修正基本信息后重新提交。</span></div>
        </template>
        <template v-else>
          <div class="pv-section__title">审批进度</div>
          <div class="ui-timeline">
            <div class="ui-timeline__item">
              <span class="ui-timeline__time">{{ detail.createTime || '—' }}</span>
              {{ detail.applicant }} 发起「{{ detail.type }}」申请<template v-if="detail.batchCode">（批次 {{ detail.batchCode }}）</template>
            </div>
            <div v-if="isPendingStatus(detail.status)" class="ui-timeline__item">
              <span class="ui-timeline__time">—</span>
              审批中，通过后于 {{ detail.effectDate }} 生效；当前节点 直属上级 · 部门负责人
            </div>
            <div v-if="detail.status === '已完成'" class="ui-timeline__item">
              <span class="ui-timeline__time">{{ detail.effectDate }}</span>
              审批通过，异动已生效并同步至花名册
            </div>
            <div v-if="detail.status === '已驳回'" class="ui-timeline__item">
              <span class="ui-timeline__time">—</span>
              审批驳回，异动未生效<template v-if="detail.batchCode">；同批次其他人不受影响</template>
            </div>
          </div>
          <div class="pv-muted-note">审批通过后按异动类型回写花名册对应字段：转正、调岗、调薪、主体变更、项目变更、离职。</div>
        </template>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="detailOpen = false">关闭</button>
        <template v-if="detail && detail.kind === 'onboarding'">
          <button v-if="ONB_CANCELABLE.includes(detail.status)" type="button" class="ui-btn ui-btn--default" @click="onbCancelOpen = true">取消入职</button>
          <button v-if="ONB_ADVANCE.includes(detail.status)" type="button" class="ui-btn ui-btn--primary" @click="advanceDetail">推进流程</button>
        </template>
        <template v-else-if="detail && isPendingStatus(detail.status)">
          <button type="button" class="ui-btn ui-btn--default" @click="rejectDetail">驳回</button>
          <button type="button" class="ui-btn ui-btn--primary" @click="approveDetail">通过</button>
        </template>
      </template>
    </UiModal>

    <!-- 批次详情 -->
    <UiModal v-model="batchOpen" :title="`批量异动单 · ${batchCode}`" size="lg">
      <div class="ui-alert ui-alert--info" style="margin-bottom: 12px">
        <span class="ui-alert__icon">i</span>
        <span>同批次共 {{ batchRows.length }} 条异动记录，审批按人独立流转，同批次其他人不受影响。</span>
      </div>
      <div class="pv-table-wrap">
        <table class="ui-table">
          <thead><tr><th>单号</th><th>姓名</th><th>异动内容</th><th>生效日期</th><th>状态</th><th>操作</th></tr></thead>
          <tbody>
            <tr v-for="r in batchRows" :key="r.key">
              <td class="pv-num">{{ r.code }}</td>
              <td class="pv-strong">{{ r.name }}</td>
              <td>{{ r.before }} → {{ r.after }}</td>
              <td class="pv-num">{{ r.effectDate }}</td>
              <td><UiTag :text="r.status" :type="statusType(r.status)" /></td>
              <td><button type="button" class="ui-btn ui-btn--link" @click="openDetailFromBatch(r)">详情</button></td>
            </tr>
            <tr v-if="!batchRows.length"><td colspan="6"><div class="pv-empty-cell">该批次暂无记录</div></td></tr>
          </tbody>
        </table>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="batchOpen = false">关闭</button>
      </template>
    </UiModal>

    <!-- 发起异动 -->
    <UiModal v-model="addOpen" title="发起异动" size="lg">
      <div class="ui-alert ui-alert--info" style="margin-bottom: 14px">
        <span class="ui-alert__icon">i</span>
        <span>提交后进入审批；审批通过后于生效日期生效并同步花名册。入职记录由待入职流程生成，此处不重复做。</span>
      </div>
      <div class="pv-form-grid">
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">异动类型</label>
          <select v-model="form.type" class="ui-select" @change="onTypeChange">
            <option v-for="t in SINGLE_TYPES" :key="t" :value="t">{{ t }}</option>
          </select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">员工</label>
          <select v-model.number="form.empId" class="ui-select" @change="syncEmployee">
            <option :value="0">请选择员工</option>
            <option v-for="e in candidates" :key="e.id" :value="e.id">{{ e.name }}（{{ e.dept }} · {{ e.position }}）</option>
          </select>
          <div class="ui-field__help">仅可选择在职、试用期、休假员工</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">生效日期</label>
          <input v-model="form.effective" type="date" class="ui-input" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">申请人</label>
          <input class="ui-input" value="王芳" disabled />
        </div>

        <div class="pv-span-2">
          <div class="pv-form-grid">
            <template v-if="form.type === '转正'">
              <div class="ui-field">
                <label class="ui-field__label">异动前</label>
                <input class="ui-input" :value="formEmp ? (formEmp.status || '试用期') : '试用期'" disabled />
              </div>
              <div class="ui-field">
                <label class="ui-field__label">异动后</label>
                <input class="ui-input" value="正式在职" disabled />
              </div>
            </template>
            <template v-else-if="form.type === '调岗'">
              <div class="ui-field">
                <label class="ui-field__label">原部门 / 职位</label>
                <input class="ui-input" :value="formEmp ? `${formEmp.dept} · ${formEmp.position}` : '—'" disabled />
              </div>
              <div class="ui-field">
                <label class="ui-field__label ui-field__label--required">新部门</label>
                <select v-model="form.newDept" class="ui-select">
                  <option value="">请选择部门</option>
                  <option v-for="d in deptNames" :key="d" :value="d">{{ d }}</option>
                </select>
              </div>
              <div class="ui-field">
                <label class="ui-field__label ui-field__label--required">新职位</label>
                <select v-model="form.newPosition" class="ui-select">
                  <option value="">请选择职位</option>
                  <option v-for="p in positionOptions" :key="p" :value="p">{{ p }}</option>
                </select>
              </div>
            </template>
            <template v-else-if="form.type === '调薪'">
              <div class="ui-field">
                <label class="ui-field__label">调整前月薪</label>
                <input class="ui-input" :value="formEmp ? `${fmtNum(formEmp.salary)} 元` : '—'" disabled />
              </div>
              <div class="ui-field">
                <label class="ui-field__label ui-field__label--required">调整后月薪</label>
                <input v-model="form.salaryAfter" type="number" min="0" class="ui-input" placeholder="请输入调整后金额（元）" />
              </div>
            </template>
            <template v-else-if="form.type === '主体变更'">
              <div class="ui-field">
                <label class="ui-field__label">变更前</label>
                <input class="ui-input" :value="formEmp ? `${formEmp.employEntity || '本公司'} · ${formEmp.projectId ? planName(formEmp.projectId) : '—'}` : '—'" disabled />
              </div>
              <div class="ui-field">
                <label class="ui-field__label ui-field__label--required">变更后用工主体</label>
                <select v-model="form.newEntity" class="ui-select" @change="onNewEntityChange">
                  <option v-for="en in EMPLOY_ENTITIES" :key="en" :value="en">{{ en }}</option>
                </select>
              </div>
              <div class="ui-field">
                <label class="ui-field__label" :class="{ 'ui-field__label--required': form.newEntity === '客户' }">变更后项目</label>
                <select v-model="form.newPlanId" class="ui-select" :disabled="form.newEntity !== '客户'">
                  <option value="">{{ form.newEntity === '客户' ? '请选择服务方案' : '不指定（本公司用工）' }}</option>
                  <option v-for="p in activePlans" :key="p.id" :value="p.id">{{ p.name }}</option>
                </select>
              </div>
            </template>
            <template v-else-if="form.type === '项目变更'">
              <div class="ui-field">
                <label class="ui-field__label">原项目</label>
                <input class="ui-input" :value="formEmp && formEmp.projectId ? planName(formEmp.projectId) : '—'" disabled />
              </div>
              <div class="ui-field">
                <label class="ui-field__label ui-field__label--required">新项目</label>
                <select v-model="form.newPlanId" class="ui-select">
                  <option value="">请选择服务方案</option>
                  <option v-for="p in activePlans" :key="p.id" :value="p.id">{{ p.name }}</option>
                </select>
              </div>
            </template>
            <template v-else>
              <div class="ui-field">
                <label class="ui-field__label ui-field__label--required">离职类型</label>
                <select v-model="form.leaveType" class="ui-select">
                  <option v-for="lt in LEAVE_TYPES" :key="lt" :value="lt">{{ lt }}</option>
                </select>
              </div>
              <div class="ui-field">
                <label class="ui-field__label">交接状态</label>
                <select v-model="form.handover" class="ui-select">
                  <option>待安排交接</option><option>交接中</option><option>已完成交接</option>
                </select>
              </div>
            </template>
          </div>
        </div>

        <div class="ui-field pv-span-2">
          <label class="ui-field__label ui-field__label--required">异动原因</label>
          <textarea v-model="form.reason" class="ui-textarea" rows="3" placeholder="请说明异动原因"></textarea>
        </div>
        <div class="ui-field pv-span-2">
          <label class="ui-field__label">附件</label>
          <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap">
            <button type="button" class="ui-btn ui-btn--default" @click="pickAttach">上传附件</button>
            <span v-if="form.attachName">{{ form.attachName }}</span>
            <span v-else class="ui-text--tertiary" style="font-size: 12px">客户退场通知、变更协议等</span>
          </div>
        </div>
      </div>

      <div class="pv-section__title" style="margin-top: 16px">审批信息（发起人不可改）</div>
      <div class="pv-form-grid">
        <div class="ui-field">
          <label class="ui-field__label">审批模板</label>
          <input class="ui-input" :value="`EMP_CHANGE · ${form.type}审批`" disabled />
          <div class="ui-field__help">按异动类型自动匹配，只读</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">抄送</label>
          <input class="ui-input" value="固定：王芳、陈静" disabled />
          <div class="ui-field__help">模板固定抄送，发起人不能增减</div>
        </div>
      </div>
      <div class="pv-section__title" style="margin-top: 14px">审批流</div>
      <div class="pv-flow">
        <span class="pv-flow__node pv-flow__node--done">王芳 发起</span>
        <span class="pv-flow__arrow">→</span>
        <template v-for="(n, i) in flowNodes" :key="n">
          <span class="pv-flow__node" :class="{ 'pv-flow__node--current': i === 0 }">{{ n }}</span>
          <span class="pv-flow__arrow">→</span>
        </template>
        <span class="pv-flow__node">结束</span>
      </div>
      <div class="pv-muted-note">审批节点按异动类型自动匹配；提交后进入审批管理，本页只读回状态。</div>

      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="addOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitAdd">提交审批</button>
      </template>
    </UiModal>

    <UiConfirm
      v-model="onbCancelOpen"
      :title="`取消入职 · ${detailRaw ? detailRaw.name : ''}`"
      text="取消后该入职单不再推进，员工不会进入花名册。"
      danger
      ok-text="确认取消"
      @confirm="confirmCancelOnb"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiConfirm from '@/components/ui/UiConfirm.vue'
import { usePeopleStore } from '@/stores/people'
import { DEPARTMENTS, POSITIONS, EMPLOY_ENTITIES } from '@/data/seed'
import { toastOk, toastErr, toastWarn, toastInfo } from '@/utils/toast'
import { pagePath } from '@/data/menu'

const people = usePeopleStore()
const route = useRoute()
const router = useRouter()

const MOVE_TABS = [
  { key: 'all', label: '全部' },
  { key: 'onboarding', label: '待入职' },
  { key: '入职', label: '入职记录' },
  { key: '转正', label: '转正' },
  { key: '调岗', label: '调岗' },
  { key: '调薪', label: '调薪' },
  { key: '主体变更', label: '主体变更' },
  { key: '项目变更', label: '项目变更' },
  { key: '离职', label: '离职' }
]
const SINGLE_TYPES = ['转正', '调岗', '调薪', '主体变更', '项目变更', '离职']
const LEAVE_TYPES = ['主动离职', '协商解除', '合同到期不续', '试用期不合格']
const STATUS_OPTIONS = ['审批中', '已完成', '已驳回', '基本信息待提交', '待初审', '待复审', '待签约', '初审失败', '已取消']
const ONB_STEPS = ['基本信息待提交', '待初审', '待复审', '待签约']
const ONB_ADVANCE = ['基本信息待提交', '待初审', '待复审']
const ONB_CANCELABLE = ['基本信息待提交', '待初审', '待复审', '待签约']

function pad2(n) {
  return String(n).padStart(2, '0')
}
function todayText() {
  const d = new Date()
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}
function fmtNum(n) {
  return Number(n || 0).toLocaleString('zh-CN', { maximumFractionDigits: 0 })
}
function planName(id) {
  const p = people.planById(id)
  return p ? p.name : ''
}
function statusType(s) {
  if (['已完成', '已入职', '已生效'].includes(s)) return 'success'
  if (['已驳回', '初审失败', '复审失败', '已取消'].includes(s)) return 'error'
  if (['审批中', '待审批', '待初审', '待复审', '待签约', '基本信息待提交'].includes(s)) return 'warning'
  return 'default'
}
function isPendingStatus(s) {
  return ['审批中', '待审批'].includes(s)
}
function rowFromChange(c) {
  return {
    key: `c-${c.id}`,
    kind: 'change',
    rawId: c.id,
    code: c.code || c.id,
    type: c.type,
    name: c.name,
    empNo: c.empNo || '',
    dept: c.dept || '',
    position: c.position || '',
    before: c.before ?? c.from ?? '—',
    after: c.after ?? c.to ?? '—',
    effectDate: c.effectDate || c.effective || '—',
    applicant: c.applicant || c.owner || '—',
    joinSource: c.joinSource || '',
    leaveType: c.leaveType || '',
    handover: c.handover || '',
    batchCode: c.batchCode || '',
    batchSeq: c.batchSeq || 0,
    status: c.status || '审批中',
    reason: c.reason || '',
    createTime: c.createTime || c.date || '',
    basic: '',
    attachName: c.attachName || ''
  }
}
function rowFromOnboarding(o) {
  return {
    key: `o-${o.id}`,
    kind: 'onboarding',
    rawId: o.id,
    code: o.id,
    type: '待入职',
    name: o.name,
    empNo: o.empNo || '',
    dept: o.dept || '',
    position: o.position || '',
    before: '—',
    after: `${o.dept || '—'} · ${o.position || '—'}`,
    effectDate: o.hireDate || '—',
    applicant: o.owner || '—',
    joinSource: '入职流程',
    leaveType: '',
    handover: '',
    batchCode: '',
    batchSeq: 0,
    status: o.flow || '待入职',
    reason: o.remark || '',
    createTime: o.updatedAt || '',
    basic: o.basic || '',
    attachName: ''
  }
}

/* ---------- 列表与页面 ---------- */
const activeTab = ref('all')
const draft = reactive({ keyword: '', from: '', to: '', status: '' })
const applied = reactive({ keyword: '', from: '', to: '', status: '' })
const page = ref(1)
const size = ref(10)

const allRows = computed(() => {
  const rows = [
    ...people.changes.map(rowFromChange),
    ...people.onboarding.map(rowFromOnboarding)
  ]
  return rows.sort((a, b) => String(b.createTime || '').localeCompare(String(a.createTime || '')))
})

function tabCount(key) {
  if (key === 'all') return people.changes.length + people.onboarding.length
  if (key === 'onboarding') return people.onboarding.length
  return people.changes.filter((c) => c.type === key).length
}
const activeTabLabel = computed(() => (MOVE_TABS.find((t) => t.key === activeTab.value) || {}).label || '')
const extraHead = computed(() => {
  if (activeTab.value === 'onboarding') return '基本信息'
  if (activeTab.value === '入职') return '来源'
  if (activeTab.value === '离职') return '离职类型'
  return ''
})

const filtered = computed(() =>
  allRows.value.filter((r) => {
    if (activeTab.value === 'onboarding') {
      if (r.kind !== 'onboarding') return false
    } else if (activeTab.value !== 'all') {
      if (r.kind !== 'change' || r.type !== activeTab.value) return false
    }
    if (applied.keyword) {
      const q = applied.keyword.trim()
      const hit = [r.name, r.dept, r.empNo, r.code, r.position].some((v) => String(v || '').includes(q))
      if (!hit) return false
    }
    if (applied.from && r.effectDate < applied.from) return false
    if (applied.to && r.effectDate > applied.to) return false
    if (applied.status && r.status !== applied.status) return false
    return true
  })
)
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

function selectTab(key) {
  activeTab.value = key
  page.value = 1
}
function applyFilters() {
  Object.assign(applied, draft)
  page.value = 1
}
function resetFilters() {
  Object.assign(draft, { keyword: '', from: '', to: '', status: '' })
  applyFilters()
}
function goBatchPick() {
  toastInfo('请在花名册勾选员工后点击「批量异动」')
  router.push(pagePath('employee', '花名册'))
}

/* ---------- 详情 ---------- */
const detailOpen = ref(false)
const detailKind = ref('change')
const detailRaw = ref(null)
const detail = computed(() => {
  if (!detailRaw.value) return null
  return detailKind.value === 'onboarding' ? rowFromOnboarding(detailRaw.value) : rowFromChange(detailRaw.value)
})

function openDetail(row) {
  if (row.kind === 'onboarding') {
    detailKind.value = 'onboarding'
    detailRaw.value = people.onboarding.find((o) => o.id === row.rawId) || null
  } else {
    detailKind.value = 'change'
    detailRaw.value = people.changes.find((c) => c.id === row.rawId) || null
  }
  detailOpen.value = true
}
function approveDetail() {
  if (!detailRaw.value || detailKind.value !== 'change') return
  const rec = people.approveChange(detailRaw.value.id)
  if (rec) toastOk(`已通过 ${rec.code}，${rec.name} 的档案已同步`)
}
function rejectDetail() {
  if (!detailRaw.value || detailKind.value !== 'change') return
  const rec = people.rejectChange(detailRaw.value.id)
  if (rec) toastOk(`已驳回 ${rec.code}（${rec.name} · ${rec.type}）`)
}
function advanceDetail() {
  if (!detailRaw.value || detailKind.value !== 'onboarding') return
  const ob = people.advanceOnboarding(detailRaw.value.id)
  if (ob) toastOk(`已推进至「${ob.flow}」`)
}
function confirmCancelOnb() {
  if (!detailRaw.value || detailKind.value !== 'onboarding') return
  const ob = people.cancelOnboarding(detailRaw.value.id)
  if (ob) toastOk(`已取消 ${ob.name} 的入职单`)
}
function onbStepClass(step) {
  const d = detail.value
  if (!d) return ''
  const cur = ONB_STEPS.indexOf(d.status)
  const i = ONB_STEPS.indexOf(step)
  if (cur < 0) return ''
  if (i < cur) return 'pv-flow__node--done'
  if (i === cur) return 'pv-flow__node--current'
  return ''
}

/* ---------- 批次 ---------- */
const batchOpen = ref(false)
const batchCode = ref('')
const batchRows = computed(() =>
  batchCode.value ? allRows.value.filter((r) => r.kind === 'change' && r.batchCode === batchCode.value) : []
)
function openBatchDetail(row) {
  if (!row.batchCode) return
  batchCode.value = row.batchCode
  batchOpen.value = true
}
function openDetailFromBatch(row) {
  batchOpen.value = false
  openDetail(row)
}

/* ---------- 发起异动 ---------- */
const deptNames = computed(() => [...new Set([...DEPARTMENTS.map((d) => d.name), ...people.employees.map((e) => e.dept)].filter(Boolean))])
const activePlans = computed(() => people.plans.filter((p) => p.status === '启用'))
const candidates = computed(() => people.employees.filter((e) => e.status !== '离职'))
const initialAdd = () => ({
  empId: 0, type: '转正', effective: '', reason: '', attachName: '',
  newDept: '', newPosition: '', salaryAfter: '', newEntity: '本公司', newPlanId: '',
  leaveType: '主动离职', handover: '待安排交接'
})
const addOpen = ref(false)
const form = reactive(initialAdd())
const formEmp = computed(() => (form.empId ? people.employeeById(form.empId) : null))
const positionOptions = computed(() => [...new Set([...POSITIONS, formEmp.value?.position].filter(Boolean))])
const flowNodes = computed(() => {
  const base = ['直属上级 · 部门负责人', '人力资源部 · 王芳']
  if (['调岗', '调薪', '主体变更', '项目变更', '离职'].includes(form.type)) base.push('总经理 · 刘洋')
  return base
})

function resetTypeFields() {
  form.newDept = formEmp.value?.dept || ''
  form.newPosition = formEmp.value?.position || ''
  form.salaryAfter = ''
  form.newEntity = '本公司'
  form.newPlanId = ''
  form.leaveType = '主动离职'
  form.handover = '待安排交接'
  form.attachName = ''
}
function syncEmployee() {
  resetTypeFields()
}
function onTypeChange() {
  resetTypeFields()
}
function onNewEntityChange() {
  if (form.newEntity !== '客户') form.newPlanId = ''
}
function pickAttach() {
  const owner = formEmp.value?.name || '员工'
  form.attachName = `异动附件_${owner}_${todayText()}.pdf`
  toastOk(`已选择附件：${form.attachName}`)
}
function openAdd(prefillEmpId) {
  Object.assign(form, initialAdd())
  form.effective = todayText()
  addOpen.value = true
  const targetId = prefillEmpId || Number(route.query.empId)
  if (targetId) {
    const e = people.employeeById(targetId)
    if (e && e.status !== '离职') {
      form.empId = e.id
      syncEmployee()
    } else if (e) {
      toastWarn(`「${e.name}」当前状态为「${e.status}」，不可发起异动`)
    }
  }
}
function submitAdd() {
  const emp = formEmp.value
  if (!emp) return toastErr('请先选择员工')
  if (!form.effective) return toastErr('请填写生效日期')
  if (!form.reason.trim()) return toastErr('请填写异动原因')
  if (emp.hireDate && form.effective < emp.hireDate) {
    return toastErr(`生效日期不能早于入职日期（${emp.hireDate}）`)
  }
  const dup = people.changes.find(
    (c) => (c.empNo === emp.no || c.name === emp.name) && c.type === form.type && isPendingStatus(c.status)
  )
  if (dup) return toastErr(`该员工已有在途的「${dup.type}」单 ${dup.code || dup.id}，请先等审批结束`)

  let before = ''
  let after = ''
  const extra = {}
  if (form.type === '转正') {
    before = emp.status || '试用期'
    after = '正式在职'
  } else if (form.type === '调岗') {
    if (!form.newDept || !form.newPosition) return toastErr('请选择新部门和新职位')
    before = `${emp.dept} · ${emp.position}`
    after = `${form.newDept} · ${form.newPosition}`
    extra.newDept = form.newDept
    extra.newPosition = form.newPosition
  } else if (form.type === '调薪') {
    const afterNum = Number(form.salaryAfter)
    if (!(afterNum > 0)) return toastErr('请填写调整后月薪')
    before = `${fmtNum(emp.salary)} 元`
    after = `${fmtNum(afterNum)} 元`
    extra.salaryAfter = afterNum
  } else if (form.type === '主体变更') {
    if (form.newEntity === '客户' && !form.newPlanId) return toastErr('客户用工必须选择所在项目')
    before = `${emp.employEntity || '本公司'} · ${emp.projectId ? planName(emp.projectId) : '—'}`
    after = `${form.newEntity} · ${form.newEntity === '客户' ? planName(form.newPlanId) : '—'}`
    extra.newEntity = form.newEntity
    extra.newPlanId = form.newEntity === '客户' ? form.newPlanId : ''
  } else if (form.type === '项目变更') {
    if (!form.newPlanId) return toastErr('请选择新项目')
    before = emp.projectId ? planName(emp.projectId) : '—'
    after = planName(form.newPlanId)
    extra.newPlanId = form.newPlanId
  } else if (form.type === '离职') {
    before = emp.status
    after = '离职'
    extra.leaveType = form.leaveType
    extra.handover = form.handover
  }

  const rec = people.addChange({
    type: form.type,
    name: emp.name,
    empNo: emp.no,
    dept: emp.dept,
    position: emp.position,
    empType: emp.empType || emp.type || '',
    before,
    after,
    effectDate: form.effective,
    applicant: '王芳',
    status: '审批中',
    node: flowNodes.value[0] || '人力资源部',
    reason: form.reason.trim(),
    joinSource: '',
    leaveType: form.type === '离职' ? form.leaveType : '',
    handover: form.type === '离职' ? form.handover : '',
    attachName: form.attachName || '',
    ...extra
  })
  addOpen.value = false
  Object.assign(draft, { keyword: '', from: '', to: '', status: '' })
  Object.assign(applied, draft)
  activeTab.value = form.type
  page.value = 1
  toastOk(`已提交 ${rec.code}：${form.type} · ${emp.name}`)
}

onMounted(() => {
  const prefill = Number(route.query.empId)
  if (prefill) openAdd(prefill)
})
</script>
