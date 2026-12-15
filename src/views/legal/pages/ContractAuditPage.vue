<template>
  <div>
    <PageHead title="合同审核">
      <span class="ui-tag ui-tag--outline">承诺时效 T+1 工作日</span>
    </PageHead>

    <div class="info-banner">
      <span class="info-banner__icon">i</span>
      <span><b>审核口径</b>　一、主体与用印：签约主体须与营业执照、开票主体一致；二、商务条件：金额、期限、结算方式须与报价单/审批单一致；三、条款风险：赔偿责任上限、争议解决管辖、数据与个人信息保护不得偏离法务口径；四、实质审核须逐条核对并在意见中写清改动点。</span>
    </div>

    <div class="stat-strip">
      <div class="ui-stat">
        <div class="ui-stat__title">待审核</div>
        <div class="ui-stat__value">{{ stats.pending }}<span class="stat-unit">份</span></div>
        <div class="stat-hint">含超时 {{ stats.overdue }} 份</div>
      </div>
      <div class="ui-stat">
        <div class="ui-stat__title">形式审核</div>
        <div class="ui-stat__value">{{ stats.formal }}<span class="stat-unit">份</span></div>
        <div class="stat-hint">标准条款未改动</div>
      </div>
      <div class="ui-stat">
        <div class="ui-stat__title">实质审核</div>
        <div class="ui-stat__value">{{ stats.real }}<span class="stat-unit">份</span></div>
        <div class="stat-hint">需逐条核对</div>
      </div>
      <div class="ui-stat">
        <div class="ui-stat__title">今日已审</div>
        <div class="ui-stat__value">{{ stats.todayDone }}<span class="stat-unit">份</span></div>
        <div class="stat-hint">含通过与驳回</div>
      </div>
    </div>

    <div class="ui-card">
      <div class="table-card__head">
        <span class="table-card__title">待审核合同</span>
        <span class="table-card__extra">超时合同排在最前</span>
      </div>
      <div class="ui-card__body" style="padding-bottom: var(--space-md)">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">客户名称</span>
              <input v-model="draft.kw" class="ui-input pv-filter__ctrl" placeholder="输入客户名称" @keyup.enter="apply" />
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">合同编号</span>
              <input v-model="draft.no" class="ui-input pv-filter__ctrl" placeholder="如 HT-2026-0021" @keyup.enter="apply" />
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">审核类型</span>
              <select v-model="draft.type" class="ui-select pv-filter__ctrl" @change="apply">
                <option value="">全部类型</option>
                <option value="形式审核">形式审核</option>
                <option value="实质审核">实质审核</option>
              </select>
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
          </div>
        </div>
      </div>

      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>合同编号 / 客户</th><th>提交人 / 时间</th><th class="pv-num">合同金额</th>
              <th>审核类型</th><th>已等待</th><th style="width: 120px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in pageRows" :key="c.id">
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-num pv-strong">{{ c.no }}</div>
                  <div class="pv-cell__sub">{{ c.customer }}</div>
                </div>
              </td>
              <td>
                {{ c.submitter }}
                <div class="pv-cell__sub">{{ c.submittedAt.slice(5) }} 提交</div>
              </td>
              <td class="pv-num">
                ￥{{ money(c.amount) }}
                <div class="pv-cell__sub">{{ c.settle }}</div>
              </td>
              <td>
                <UiTag :text="c.auditType" :type="c.auditType === '形式审核' ? 'primary' : 'warning'" />
                <div class="pv-cell__sub">{{ c.signSource === '上传线下合同' ? '客户合同' : c.clauseEdited ? '条款已调整' : '标准条款' }}</div>
              </td>
              <td>
                <UiTag v-if="isOverdue(c)" text="超时" type="error" />
                <div class="pv-cell__sub" :class="{ 'text-danger': isOverdue(c) }">{{ waitText(c) }}</div>
              </td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link" @click="openAudit(c)">审核</button>
                  <button type="button" class="ui-btn ui-btn--link" @click="openDoc(c)">正文</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length"><td colspan="6"><div class="pv-empty-cell">没有待审核的合同</div></td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <!-- 审核弹窗 -->
    <UiModal v-model="auditVisible" :title="`合同审核 · ${active?.no || ''}`" size="xl">
      <template v-if="active">
        <div class="audit-sub">
          {{ active.customer }} · {{ active.business }} ·
          <UiTag :text="active.auditType" :type="active.auditType === '形式审核' ? 'primary' : 'warning'" />
        </div>
        <div class="audit-grid">
          <div class="audit-main">
            <div class="ui-alert ui-alert--info">
              <b>{{ active.auditType }}</b>
              {{ active.auditType === '形式审核'
                ? '标准条款未改动，核对用印主体、金额、期限与客户信息是否一致。'
                : '存在条款改动或客户自有版本，需逐条核对服务范围、费用、违约责任、争议解决与数据保护条款。' }}
            </div>
            <div class="ui-desc">
              <div class="ui-desc__item"><div class="ui-desc__label">业务类型</div><div class="ui-desc__value">{{ active.business }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">合同金额</div><div class="ui-desc__value pv-num">￥{{ money(active.amount) }} 元 / 年</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">合同期限</div><div class="ui-desc__value pv-num">{{ active.start }} 至 {{ active.end }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">结算方式</div><div class="ui-desc__value">{{ active.settle }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">签署方式</div><div class="ui-desc__value">{{ active.signWay }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">合同来源</div><div class="ui-desc__value">{{ active.signSource }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">条款调整</div><div class="ui-desc__value">{{ active.signSource === '上传线下合同' ? '客户自有版本' : active.clauseEdited ? '已调整' : '未调整' }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">提交人 / 时间</div><div class="ui-desc__value">{{ active.submitter }} · {{ active.submittedAt }}</div></div>
            </div>
            <div v-if="active.remark" class="remark-box">
              <span class="remark-label">业务备注</span>
              {{ active.remark }}
            </div>
            <details v-if="complianceRule" class="compliance-audit">
              <summary>
                <b>{{ complianceRule.title }}</b>
                <span class="compliance-audit__hint">建议核对</span>
                <span class="compliance-audit__toggle">
                  <span class="when-closed">展开</span>
                  <span class="when-open">收起</span>
                </span>
              </summary>
              <div class="compliance-audit__body">
                <div class="compliance-audit__basis">{{ complianceRule.basis }}</div>
                <template v-for="(sec, si) in complianceRule.sections" :key="si">
                  <div v-if="sec.h" class="compliance-audit__h">{{ sec.h }}</div>
                  <ul v-if="sec.list" class="compliance-audit__ul">
                    <li v-for="(t, ti) in sec.list" :key="ti">{{ t }}</li>
                  </ul>
                  <div v-if="sec.kv" class="compliance-audit__kv">
                    <template v-for="(kv, ki) in sec.kv" :key="ki">
                      <div class="compliance-audit__k">{{ kv[0] }}</div>
                      <div class="compliance-audit__v">{{ kv[1] }}</div>
                    </template>
                  </div>
                </template>
                <div class="compliance-audit__note">
                  业务侧提交时已阅知本条要求（系统记录，不代表合规确认）。若发现岗位不属「三性」、派遣比例超 10%、或外包按人头计价，应驳回并要求业务补充客户书面说明。
                </div>
              </div>
            </details>
            <div class="sec-title">合同正文</div>
            <div class="doc-scroll">
              <ContractDoc :contract="active" />
            </div>
          </div>

          <aside class="audit-side">
            <div class="side-card">
              <div class="side-card__head">
                <span>{{ active.auditType }}核对清单</span>
                <span class="muted">{{ checkItems.length }} 项</span>
              </div>
              <div class="side-card__body">
                <div class="check-list">
                  <label v-for="(item, i) in checkItems" :key="i" class="ui-check">
                    <input v-model="checked" type="checkbox" :value="i" />
                    <span class="ui-check__box">✓</span>
                    <span>{{ item }}</span>
                  </label>
                </div>
                <div class="hint">全部核对后才能通过；驳回不受限制，但须写明意见。</div>
              </div>
            </div>

            <div class="side-card">
              <div class="side-card__head">审核结论</div>
              <div class="side-card__body">
                <label class="ui-field">
                  <span class="ui-field__label ui-field__label--required">审核结论</span>
                  <select v-model="result" class="ui-select">
                    <option value="pass">审核通过</option>
                    <option value="reject">审核驳回</option>
                  </select>
                </label>
                <label class="ui-field" style="margin-top: 10px">
                  <span class="ui-field__label" :class="{ 'ui-field__label--required': result === 'reject' }">审核意见</span>
                  <textarea
                    v-model="opinion"
                    class="ui-textarea"
                    rows="3"
                    :placeholder="result === 'reject' ? '驳回必填：条款位置 + 修改要求' : '选填，如账期超出信用政策、需补充承诺函'"
                  ></textarea>
                </label>
                <label class="ui-field" style="margin-top: 10px">
                  <span class="ui-field__label">补充说明</span>
                  <textarea
                    v-model="extraNote"
                    class="ui-textarea"
                    rows="2"
                    placeholder="选填：如账期超出信用政策、需客户补充承诺函等"
                  ></textarea>
                </label>
                <div class="hint">
                  通过后合同回到商务侧「待客户签署」；驳回退回商务修改，意见同步到合同详情。
                </div>
              </div>
            </div>
          </aside>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="auditVisible = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitAudit">提交审核结论</button>
      </template>
    </UiModal>

    <!-- 合同正文 -->
    <UiModal v-model="docVisible" :title="`${docContract?.no || ''} 合同正文`" size="xl">
      <template v-if="docContract">
        <div class="audit-sub">{{ docContract.customer }} · {{ docContract.auditType }} · {{ docContract.signSource }}</div>
        <ContractDoc :contract="docContract" />
      </template>
      <template #footer><button type="button" class="ui-btn ui-btn--primary" @click="docVisible = false">关闭</button></template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import PageHead from '@/components/ui/PageHead.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiTag from '@/components/ui/UiTag.vue'
import ContractDoc from '../components/ContractDoc.vue'
import { toastOk, toastErr } from '@/utils/toast'
import { useLegalStore } from '@/stores/legal'

const store = useLegalStore()

const FORMAL_ITEMS = [
  '客户主体名称与营业执照一致',
  '合同金额、结算方式与系统登记一致',
  '签约主体、期限与报价单匹配'
]
const REAL_ITEMS = [
  '客户主体资格与经营范围已核实',
  '服务范围、人数、单价与报价单一致',
  '违约责任与赔偿上限符合法务口径',
  '账期、付款条件与信用政策一致',
  '争议解决与管辖条款无异议',
  '数据与个人信息保护条款齐备'
]

const COMPLIANCE_RULES = {
  劳务派遣: {
    title: '劳务派遣业务合规要求',
    basis: '《劳务派遣暂行规定》（人社部令第 22 号）｜人社局劳动关系科专项管理',
    sections: [
      {
        h: '派遣岗位必须满足「三性」之一',
        list: [
          '临时性：存续时间不超过 6 个月的岗位',
          '辅助性：为主营业务岗位提供服务的非主营业务岗位',
          '替代性：因脱产学习、休假等原因无法工作的期间，由其他劳动者替代工作的岗位'
        ]
      },
      {
        kv: [
          ['用工比例红线', '被派遣劳动者不得超过用工单位用工总量的 10%'],
          ['经营许可', '须持有《劳务派遣经营许可证》，注册资本不低于 200 万元'],
          ['劳动合同', '与劳动者订立 2 年以上固定期限书面合同，按月支付报酬'],
          ['同工同酬', '同类岗位同工同酬；无同类岗位的，参照当地相同或相近岗位']
        ]
      }
    ]
  },
  外包服务: {
    title: '外包服务业务合规要求',
    basis: '《劳务派遣暂行规定》第二十七条｜禁止以承揽、外包名义按派遣形式用工',
    sections: [
      {
        h: '出现以下任一情形，可能被认定「假外包、真派遣」',
        list: [
          '按派遣人数或人头计价，按月结算“管理费”',
          '客户直接对劳动者排班、考勤、奖惩与绩效管理',
          '劳动者使用客户场地、设备，以客户名义对外服务',
          '客户直接承担用工责任，外包方只开票不承担管理'
        ]
      },
      {
        kv: [
          ['计价方式', '按业务量或服务成果计价，避免按人数单价结算'],
          ['管理边界', '外包方自行组织生产与人员管理，客户只验收服务结果'],
          ['责任承担', '合同写明服务标准、验收方式与外包方用工主体责任']
        ]
      }
    ]
  },
  人事代理: {
    title: '人事代理业务合规提示',
    basis: '《人力资源市场暂行条例》｜《流动人员人事档案管理服务规定》｜《社会保险法》',
    sections: [
      {
        list: [
          '许可备案：从事职业中介活动需取得人力资源服务许可，其他人力资源服务需备案',
          '档案保管：流动人员人事档案只能由公共就业和人才服务机构或经授权单位保管',
          '社保代缴：不得虚构劳动关系为他人代缴社保（《社会保险法》第八十八条）',
          '个税代扣：代发工资须履行个人所得税代扣代缴义务'
        ]
      }
    ]
  },
  招聘服务: {
    title: '招聘服务业务合规提示',
    basis: '《人力资源市场暂行条例》｜《个人信息保护法》｜《就业促进法》',
    sections: [
      {
        list: [
          '禁止收费：不得向求职者收取押金、扣押身份证等证件',
          '个人信息：收集简历须取得处理同意，并限定用途与保存期限',
          '就业歧视：不得设置性别、婚育、地域、民族等歧视性条件',
          '信息真实：发布的招聘信息须包含用人单位基本情况、岗位与待遇'
        ]
      }
    ]
  }
}

function money(n) {
  return Number(n || 0).toLocaleString('zh-CN')
}
function hoursSince(t) {
  if (!t) return 0
  const d = new Date(String(t).replace(/-/g, '/'))
  return Math.max(0, Math.round((Date.now() - d) / 3600000))
}
function isOverdue(c) {
  return c.stage === '待审核' && hoursSince(c.submittedAt) >= 24
}
function waitText(c) {
  const h = hoursSince(c.submittedAt)
  if (h < 1) return '刚刚提交'
  if (h < 24) return `${h} 小时`
  return `${Math.floor(h / 24)} 天 ${h % 24} 小时`
}

const draft = reactive({ kw: '', no: '', type: '' })
const applied = reactive({ kw: '', no: '', type: '' })
const page = ref(1)
const size = ref(10)

const filtered = computed(() =>
  store.pending
    .filter((c) => {
      if (applied.kw && !c.customer.includes(applied.kw.trim())) return false
      if (applied.no && !c.no.toLowerCase().includes(applied.no.trim().toLowerCase())) return false
      if (applied.type && c.auditType !== applied.type) return false
      return true
    })
    .sort((a, b) => {
      if (isOverdue(a) !== isOverdue(b)) return isOverdue(a) ? -1 : 1
      return a.submittedAt < b.submittedAt ? -1 : 1
    })
)
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

const stats = computed(() => {
  const pending = store.pending
  const formal = pending.filter((c) => c.auditType === '形式审核').length
  const d = new Date()
  const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  return {
    pending: pending.length,
    formal,
    real: pending.length - formal,
    overdue: pending.filter(isOverdue).length,
    todayDone: store.reviewed.filter((c) => String(c.auditAt || '').slice(0, 10) === today).length
  }
})

function apply() {
  Object.assign(applied, draft)
  page.value = 1
}
function reset() {
  Object.assign(draft, { kw: '', no: '', type: '' })
  apply()
}
watch([filtered, size], () => {
  const p = Math.max(1, Math.ceil(filtered.value.length / size.value))
  if (page.value > p) page.value = p
})

const auditVisible = ref(false)
const active = ref(null)
const checked = ref([])
const result = ref('pass')
const opinion = ref('')
const extraNote = ref('')

const checkItems = computed(() => (active.value?.auditType === '形式审核' ? FORMAL_ITEMS : REAL_ITEMS))
const complianceRule = computed(() => COMPLIANCE_RULES[active.value?.business] || null)

function openAudit(c) {
  active.value = c
  checked.value = []
  result.value = 'pass'
  opinion.value = ''
  extraNote.value = ''
  auditVisible.value = true
}
function submitAudit() {
  if (result.value === 'pass' && checked.value.length < checkItems.value.length) {
    return toastErr(`还有 ${checkItems.value.length - checked.value.length} 项未核对，全部勾选后才能通过`)
  }
  if (result.value === 'reject' && opinion.value.trim().length < 6) {
    return toastErr('驳回必须写明具体条款与修改要求（至少 6 个字）')
  }
  const combined = [opinion.value.trim(), extraNote.value.trim()].filter(Boolean).join('；')
  const c = store.audit(active.value.id, { result: result.value, opinion: combined })
  if (!c) return toastErr('审核提交失败')
  toastOk(
    result.value === 'pass'
      ? '审核通过，合同已回到商务侧「待客户签署」'
      : '已驳回并退回商务侧修改，意见已留痕'
  )
  auditVisible.value = false
}

const docVisible = ref(false)
const docContract = ref(null)
function openDoc(c) {
  docContract.value = c
  docVisible.value = true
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
.stat-danger {
  color: var(--palette-error-6);
}
.stat-hint {
  margin-top: 4px;
  font-size: 12px;
  color: rgba(0, 0, 0, 0.45);
}
.info-banner {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: var(--space-md);
  padding: 10px 14px;
  font-size: 13px;
  line-height: 1.7;
  color: rgba(0, 0, 0, 0.72);
  background: var(--palette-primary-1);
  border: 1px solid var(--palette-primary-3);
  border-radius: var(--radius-lg);
}
.info-banner__icon {
  flex: none;
  width: 18px;
  height: 18px;
  display: grid;
  place-items: center;
  margin-top: 2px;
  font-size: 11px;
  font-weight: 700;
  color: var(--primary);
  border: 1px solid var(--primary);
  border-radius: 50%;
}
.table-card__head {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px 0;
}
.table-card__title {
  font-size: 14px;
  font-weight: 600;
}
.table-card__extra {
  font-size: 12px;
  color: rgba(0, 0, 0, 0.45);
}
.text-danger {
  color: var(--palette-error-6);
}
.muted {
  font-size: 12px;
  color: rgba(0, 0, 0, 0.45);
}
.audit-sub {
  margin-bottom: 12px;
  font-size: 12px;
  color: rgba(0, 0, 0, 0.5);
}
.audit-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 340px;
  gap: 16px;
}
.remark-box {
  margin-top: 12px;
  padding: 10px 12px;
  border-radius: 6px;
  background: var(--palette-neutral-1, #fafafa);
  font-size: 12px;
  line-height: 1.7;
}
.remark-label {
  display: block;
  margin-bottom: 2px;
  color: rgba(0, 0, 0, 0.45);
}
.sec-title {
  margin: 16px 0 8px;
  font-size: 13px;
  font-weight: 600;
}
.doc-scroll {
  max-height: 420px;
  overflow: auto;
  padding-right: 4px;
}
.side-card {
  border: 1px solid var(--divider-color, #eee);
  border-radius: 8px;
}
.side-card + .side-card {
  margin-top: 12px;
}
.side-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  border-bottom: 1px solid var(--divider-color, #eee);
  font-size: 13px;
  font-weight: 600;
}
.side-card__body {
  padding: 12px 14px;
}
.check-list {
  display: grid;
  gap: 10px;
}
.hint {
  margin-top: 10px;
  font-size: 11px;
  line-height: 1.6;
  color: rgba(0, 0, 0, 0.4);
}
.ui-alert--info {
  margin-bottom: 12px;
  background: var(--palette-primary-1);
  color: var(--palette-primary-7);
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 12px;
  line-height: 1.7;
}
.compliance-audit {
  margin-top: 12px;
  border: 1px solid var(--divider-color, #eee);
  border-radius: 8px;
  background: #fff;
  font-size: 12px;
}
.compliance-audit summary {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  cursor: pointer;
  list-style: none;
  font-size: 13px;
  color: var(--foreground);
}
.compliance-audit summary::-webkit-details-marker {
  display: none;
}
.compliance-audit__hint {
  color: var(--muted-foreground);
  font-size: 12px;
}
.compliance-audit__toggle {
  margin-left: auto;
  color: var(--primary);
  font-size: 12px;
}
.compliance-audit .when-open {
  display: none;
}
.compliance-audit[open] .when-open {
  display: inline;
}
.compliance-audit[open] .when-closed {
  display: none;
}
.compliance-audit__body {
  padding: 0 12px 12px;
  line-height: 1.75;
  color: rgba(0, 0, 0, 0.72);
}
.compliance-audit__basis {
  padding: 6px 10px;
  border-radius: 6px;
  background: var(--palette-primary-1);
  color: var(--palette-primary-7);
  font-size: 12px;
  margin-bottom: 8px;
}
.compliance-audit__h {
  margin: 8px 0 4px;
  font-weight: 600;
  color: var(--foreground);
}
.compliance-audit__ul {
  margin: 0;
  padding-left: 18px;
}
.compliance-audit__kv {
  display: grid;
  grid-template-columns: 88px minmax(0, 1fr);
  gap: 4px 10px;
  margin-top: 6px;
  padding: 8px 10px;
  background: var(--palette-neutral-1, #fafafa);
  border-radius: 6px;
}
.compliance-audit__k {
  color: rgba(0, 0, 0, 0.5);
}
.compliance-audit__v {
  color: rgba(0, 0, 0, 0.78);
}
.compliance-audit__note {
  margin-top: 8px;
  padding: 8px 10px;
  border-radius: 6px;
  background: var(--palette-warning-1);
  color: var(--palette-warning-7);
  line-height: 1.7;
}
@media (max-width: 1180px) {
  .audit-grid {
    grid-template-columns: 1fr;
  }
}
</style>
