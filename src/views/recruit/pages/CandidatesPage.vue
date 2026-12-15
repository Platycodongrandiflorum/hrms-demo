<template>
  <div>
    <PageHead title="简历管理">
      <button type="button" class="ui-btn ui-btn--default" @click="toastInfo('已解析 12 份简历，其中 1 份手机号重复待人工确认')">导入简历</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="openNew">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14" /></svg>
        新增候选人
      </button>
    </PageHead>

    <div class="ui-card">
      <div class="ui-card__body" style="padding-bottom: 16px">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">关键词</span>
              <input v-model="draft.kw" class="ui-input pv-filter__ctrl" placeholder="姓名 / 手机 / 公司" @keyup.enter="apply" />
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">状态</span>
              <div class="pv-filter__ctrl">
                <select v-model="draft.status" class="ui-select" @change="apply">
                  <option value="">全部状态</option>
                  <option v-for="s in STATUSES" :key="s" :value="s">{{ s }}</option>
                </select>
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">来源</span>
              <div class="pv-filter__ctrl">
                <select v-model="draft.source" class="ui-select" @change="apply">
                  <option value="">全部来源</option>
                  <option v-for="s in SOURCES" :key="s" :value="s">{{ s }}</option>
                </select>
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">所属项目</span>
              <div class="pv-filter__ctrl">
                <select v-model="draft.project" class="ui-select" @change="apply">
                  <option value="">全部项目</option>
                  <option v-for="p in store.projects" :key="p.id" :value="p.id">{{ p.id }} {{ p.name }}</option>
                </select>
              </div>
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
          </div>
          <span class="ui-text--tertiary">共 {{ filtered.length }} 份 · 在途 {{ activeCount }} 份</span>
        </div>
      </div>

      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>候选人</th>
              <th>当前职位 / 公司</th>
              <th>期望 / 城市</th>
              <th>推荐客户 / 职位</th>
              <th>来源</th>
              <th>状态</th>
              <th>保护期 / 最近跟进</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in pageRows" :key="c.id">
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-strong">
                    <button type="button" class="link-name" @click="openView(c)">{{ c.name }}</button>
                  </div>
                  <div class="pv-cell__sub pv-num">{{ c.id }} · {{ c.gender }} · {{ c.age }} 岁 · {{ c.edu }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ c.title }}</div>
                  <div class="pv-cell__sub">{{ c.company }} · {{ c.years }} 年</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ c.expect }}</div>
                  <div class="pv-cell__sub">{{ c.city }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ custShort(store, pjOf(c)?.customerId) }}</div>
                  <div class="pv-cell__sub pv-num">{{ c.position || '—' }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ c.source }}</div>
                  <div v-if="c.dup" class="pv-cell__sub text-danger">手机号重复</div>
                </div>
              </td>
              <td><UiTag :text="c.status" :type="tagOf(c.status)" /></td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-num">{{ c.protect || '—' }}</div>
                  <div class="pv-cell__sub pv-num">{{ c.follow }}</div>
                </div>
              </td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link" @click="openView(c)">档案</button>
                  <button v-if="['新简历', '筛选中'].includes(c.status)" type="button" class="ui-btn ui-btn--link" @click="screen(c)">初筛通过</button>
                  <button v-if="['筛选中', '已推荐'].includes(c.status)" type="button" class="ui-btn ui-btn--link" @click="openRecommend(c)">推荐</button>
                  <button v-if="!['淘汰', '人才库'].includes(c.status)" type="button" class="ui-btn ui-btn--link" style="color: var(--palette-error-6)" @click="askReject(c)">淘汰</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length"><td colspan="8"><div class="pv-empty-cell">没有匹配的候选人，换个关键词，或新增候选人</div></td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <UiModal v-model="viewOpen" :title="`候选人档案 · ${target.name || ''}`" :sub="`${target.id || ''} · ${target.status || ''}`" size="lg">
      <div class="ui-desc">
        <div class="ui-desc__item"><div class="ui-desc__label">手机号</div><div class="ui-desc__value pv-num">{{ target.phone || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">当前状态</div><div class="ui-desc__value"><UiTag :text="target.status || ''" :type="tagOf(target.status)" /></div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">基本信息</div><div class="ui-desc__value">{{ target.gender }} · {{ target.age }} 岁 · {{ target.city }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">学历</div><div class="ui-desc__value">{{ target.edu }} · {{ target.school }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">当前公司 / 职位</div><div class="ui-desc__value">{{ target.company }} · {{ target.title }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">期望薪资 / 城市</div><div class="ui-desc__value">{{ target.expect }} / {{ target.city }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">工作年限</div><div class="ui-desc__value pv-num">{{ target.years }} 年</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">来源</div><div class="ui-desc__value">{{ target.source }}</div></div>
        <div class="ui-desc__item pv-span-2">
          <div class="ui-desc__label">所属项目</div>
          <div class="ui-desc__value">{{ pjOf(target) ? `${pjOf(target).id} ${pjOf(target).name}` : '—' }}</div>
        </div>
        <div class="ui-desc__item"><div class="ui-desc__label">保护期至</div><div class="ui-desc__value pv-num">{{ target.protect || '—' }}<span v-if="target.protect && protectMonthsOf(target)" class="ui-text--tertiary">（{{ protectMonthsOf(target) }} 个月）</span></div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">最近跟进</div><div class="ui-desc__value pv-num">{{ target.follow }}</div></div>
        <div class="ui-desc__item pv-span-2">
          <div class="ui-desc__label">标签</div>
          <div class="ui-desc__value"><UiTag v-for="t in target.tags || []" :key="t" :text="t" type="outline" /> <span v-if="!(target.tags || []).length">—</span></div>
        </div>
        <div v-if="target.rejectReason" class="ui-desc__item pv-span-2">
          <div class="ui-desc__label">淘汰环节 / 原因</div>
          <div class="ui-desc__value">{{ target.rejectStage }} · {{ target.rejectReason }}<span v-if="target.rejectNote">（{{ target.rejectNote }}）</span></div>
        </div>
      </div>
      <div class="pv-section" style="margin-top: 16px">
        <div class="pv-section__title">推荐记录</div>
        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead><tr><th>记录</th><th>项目</th><th>职位</th><th>推荐日</th><th>保护至</th><th>状态</th></tr></thead>
            <tbody>
              <tr v-for="r in recommendHistory" :key="r.id">
                <td class="pv-num">{{ r.id }}</td>
                <td class="pv-num">{{ r.project }}</td>
                <td class="pv-num">{{ r.position || '—' }}</td>
                <td class="pv-num">{{ r.at }}</td>
                <td class="pv-num">{{ r.protectTo || '—' }}</td>
                <td><UiTag :text="r.status" /></td>
              </tr>
              <tr v-if="!recommendHistory.length"><td colspan="6"><div class="pv-empty-cell">还没有推荐，推荐后自动记保护期</div></td></tr>
            </tbody>
          </table>
        </div>
      </div>
      <div class="pv-section" style="margin-top: 16px">
        <div class="pv-section__title">面试记录</div>
        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead><tr><th>编号</th><th>轮次 / 形式</th><th>时间</th><th>参与人</th><th>状态</th><th>结论</th><th>反馈</th></tr></thead>
            <tbody>
              <tr v-for="i in interviewsOf" :key="i.id">
                <td class="pv-num">{{ i.id }}</td>
                <td>{{ i.round }} · {{ i.mode }}</td>
                <td class="pv-num">{{ i.time }}</td>
                <td>{{ i.who || '—' }}</td>
                <td><UiTag :text="i.status" :type="tagOf(i.status)" /></td>
                <td><UiTag :text="i.result || '未反馈'" :type="tagOf(i.result || '未反馈')" /></td>
                <td>{{ i.fb || '—' }}</td>
              </tr>
              <tr v-if="!interviewsOf.length"><td colspan="7"><div class="pv-empty-cell">还没有面试，安排面试后在这里留痕</div></td></tr>
            </tbody>
          </table>
        </div>
      </div>
      <div class="pv-section" style="margin-top: 16px">
        <div class="pv-section__title">背调与测评</div>
        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead><tr><th>编号</th><th>类型</th><th>执行方式</th><th>核查范围</th><th>状态</th><th>结论</th></tr></thead>
            <tbody>
              <tr v-for="b in checksOf" :key="b.id">
                <td class="pv-num">{{ b.id }}</td>
                <td>{{ b.type }}</td>
                <td>{{ b.mode === '自主' ? `自主（${b.by || '—'}）` : b.vendor || '—' }}</td>
                <td>{{ (b.scope || []).join('、') || '—' }}</td>
                <td><UiTag :text="b.status" :type="tagOf(b.status)" /></td>
                <td><UiTag :text="b.result || '—'" :type="tagOf(b.result || '—')" /></td>
              </tr>
              <tr v-if="!checksOf.length"><td colspan="6"><div class="pv-empty-cell">还没有背调，候选人授权后才能发起</div></td></tr>
            </tbody>
          </table>
        </div>
      </div>
      <div class="pv-section" style="margin-top: 16px">
        <div class="pv-section__title">Offer 与到岗</div>
        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead><tr><th>Offer</th><th>年薪</th><th>预计到岗</th><th>状态</th><th>客户确认</th></tr></thead>
            <tbody>
              <tr v-for="o in offersOf" :key="o.id">
                <td class="pv-num">{{ o.id }}</td>
                <td class="pv-num">￥{{ money(o.annual) }}</td>
                <td class="pv-num">{{ o.onboard }}</td>
                <td><UiTag :text="o.status" :type="tagOf(o.status)" /></td>
                <td>
                  <UiTag v-if="o.confirmed" :text="o.confirmed" type="success" />
                  <UiTag v-else text="待客户确认" type="warning" />
                </td>
              </tr>
              <tr v-if="!offersOf.length"><td colspan="5"><div class="pv-empty-cell">还没有 Offer，面试通过后登记 Offer，年薪即猎头计费基数</div></td></tr>
            </tbody>
          </table>
        </div>
        <div v-if="onboardsOf.length" class="info-banner" style="margin-top: 10px">
          <span v-for="o in onboardsOf" :key="o.id" style="margin-right: 14px">到岗 <b class="pv-num">{{ o.id }}</b> {{ o.actual || o.plan }} · {{ o.status }}<template v-if="o.empNo"> · 员工档案 {{ o.empNo }}</template></span>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="viewOpen = false">关闭</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="openRecommend(target)">推荐给客户</button>
      </template>
    </UiModal>

    <UiModal v-model="recommendOpen" :title="`推荐候选人 · ${recommendTarget.name || ''}`" sub="推荐即占保护期，同客户保护期内重推不重复计费" size="lg">
      <div class="pv-form-grid">
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">推荐项目</label>
          <select v-model="recommend.project" class="ui-select" :class="{ 'ui-input--error': recommendErr.project }" @change="recommend.position = ''">
            <option value="">请选择项目</option>
            <option v-for="p in recommendProjects" :key="p.id" :value="p.id">{{ p.id }} {{ p.name }}（{{ custShort(store, p.customerId) }}）</option>
          </select>
          <div v-if="recommendErr.project" class="ui-field__error">{{ recommendErr.project }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">推荐职位</label>
          <select v-model="recommend.position" class="ui-select">
            <option value="">暂不指定职位</option>
            <option v-for="p in positionOptions" :key="p.id" :value="p.id">{{ p.name }}（{{ p.headcount }} 人）</option>
          </select>
        </div>
        <div class="ui-field pv-span-2">
          <label class="ui-field__label">推荐说明</label>
          <textarea v-model="recommend.note" class="ui-textarea" rows="2" placeholder="与岗位的匹配点、客户特别关注项"></textarea>
        </div>
      </div>
      <div class="info-banner" style="margin-top: 12px">保护期按项目所引方案计算：猎头 12 个月、RPO 6 个月；超过重推上限需线下特批。</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="recommendOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="doRecommend">确认推荐</button>
      </template>
    </UiModal>

    <UiModal v-model="formOpen" title="新增候选人" size="lg">
      <div class="pv-form-grid">
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">姓名</label>
          <input v-model="form.name" class="ui-input" :class="{ 'ui-input--error': errors.name }" />
          <div v-if="errors.name" class="ui-field__error">{{ errors.name }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">手机号</label>
          <input v-model="form.phone" class="ui-input" :class="{ 'ui-input--error': errors.phone }" maxlength="11" placeholder="11 位手机号" />
          <div v-if="errors.phone" class="ui-field__error">{{ errors.phone }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">性别</label>
          <select v-model="form.gender" class="ui-select"><option>男</option><option>女</option></select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">年龄</label>
          <input v-model.number="form.age" type="number" min="18" class="ui-input" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">学历</label>
          <select v-model="form.edu" class="ui-select"><option>大专</option><option>本科</option><option>硕士</option><option>博士</option><option>高中</option></select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">毕业院校</label>
          <input v-model="form.school" class="ui-input" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">工作年限</label>
          <input v-model.number="form.years" type="number" min="0" class="ui-input" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">当前公司</label>
          <input v-model="form.company" class="ui-input" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">当前职位</label>
          <input v-model="form.title" class="ui-input" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">城市</label>
          <input v-model="form.city" class="ui-input" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">期望薪资</label>
          <input v-model="form.expect" class="ui-input" placeholder="如：30-40K" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">来源渠道</label>
          <select v-model="form.source" class="ui-select"><option v-for="s in SOURCES" :key="s" :value="s">{{ s }}</option></select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">所属项目</label>
          <select v-model="form.project" class="ui-select">
            <option value="">暂不归项目</option>
            <option v-for="p in store.projects" :key="p.id" :value="p.id">{{ p.id }} {{ p.name }}</option>
          </select>
        </div>
        <div class="ui-field pv-span-2">
          <label class="ui-field__label">标签</label>
          <input v-model="form.tags" class="ui-input" placeholder="多个标签用顿号分隔" />
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="formOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="save">保存</button>
      </template>
    </UiModal>

    <UiModal v-model="rejectOpen" :title="`淘汰 · ${rejectTarget.name || ''}`" sub="淘汰原因会回写到漏斗，用于复盘渠道与筛选质量" size="lg">
      <div class="pv-form-grid">
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">淘汰环节</label>
          <select v-model="rejectForm.stage" class="ui-select">
            <option v-for="s in REJECT_STAGES" :key="s" :value="s">{{ s }}</option>
          </select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">原因分类</label>
          <select v-model="rejectForm.reason" class="ui-select">
            <option v-for="s in REJECT_REASONS" :key="s" :value="s">{{ s }}</option>
          </select>
        </div>
        <div class="ui-field pv-span-2">
          <label class="ui-field__label">补充说明</label>
          <textarea v-model="rejectForm.note" class="ui-textarea" rows="2" placeholder="具体原因，便于后续同岗复用"></textarea>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="rejectOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--danger" @click="doReject">确认淘汰</button>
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
import { useRecruitStore } from '@/stores/recruit'
import { money, today } from '@/utils/bizFormat'
import { toastErr, toastInfo, toastOk, toastWarn } from '@/utils/toast'
import { tagOf } from '../tag'
import { custShort } from '../util'

const STATUSES = ['新简历', '筛选中', '已推荐', '面试中', '背调中', '待入职', '已到岗', '人才库', '淘汰']
const SOURCES = ['猎聘', '58同城', 'BOSS 直聘', '内推', '微信社群', '校招', '招聘网站']
const REJECT_STAGES = ['初筛', '推荐后', '面试后', 'Offer 后', '到岗后']
const REJECT_REASONS = ['客户淘汰', '候选人放弃', '薪资不匹配', '经验不足', '其他']
const store = useRecruitStore()
const draft = reactive({ kw: '', status: '', source: '', project: '' })
const applied = reactive({ kw: '', status: '', source: '', project: '' })
const page = ref(1)
const size = ref(10)

const filtered = computed(() =>
  store.candidates.filter((c) => {
    if (applied.status && c.status !== applied.status) return false
    if (applied.source && c.source !== applied.source) return false
    if (applied.project && c.project !== applied.project) return false
    if (applied.kw && ![c.name, c.id, c.phone, c.title, c.company].join(' ').includes(applied.kw)) return false
    return true
  })
)
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))
const activeCount = computed(() => store.candidates.filter((c) => ['新简历', '筛选中', '面试中', '背调中', '待入职'].includes(c.status)).length)

function pjOf(c) {
  return c?.project ? store.projectById(c.project) : null
}
function apply() {
  Object.assign(applied, draft)
  page.value = 1
}
function reset() {
  Object.assign(draft, { kw: '', status: '', source: '', project: '' })
  apply()
}

const viewOpen = ref(false)
const target = ref({})
const recommendHistory = computed(() => store.recommends.filter((r) => r.candidate === target.value.id))
const interviewsOf = computed(() => store.interviews.filter((i) => i.candidate === target.value.id))
const checksOf = computed(() => store.checks.filter((b) => b.candidate === target.value.id))
const offersOf = computed(() => store.offers.filter((o) => o.candidate === target.value.id))
const onboardsOf = computed(() => store.onboards.filter((o) => o.candidate === target.value.id))
function protectMonthsOf(c) {
  const pj = pjOf(c)
  const plan = store.planById(pj?.planId)
  return plan?.protectMonths || (pj ? (c.protect ? (pj.source === '派驻需求' ? 6 : 12) : '') : '')
}
function openView(c) {
  target.value = c
  viewOpen.value = true
}
function screen(c) {
  const r = store.screenCandidate(c.id)
  if (!r.ok) {
    toastErr(r.reason || '初筛操作失败')
    return
  }
  toastOk(r.protect ? `已初筛通过并推荐，保护期至 ${r.protect}` : '已初筛通过，转入筛选中')
}

const recommendOpen = ref(false)
const recommendTarget = ref({})
const recommend = reactive({ project: '', position: '', note: '' })
const recommendErr = reactive({ project: '' })
const recommendProjects = computed(() => store.projects.filter((p) => ['招聘中', '部分交付'].includes(p.status)))
const positionOptions = computed(() =>
  recommend.project ? store.positions.filter((p) => p.project === recommend.project) : []
)
function openRecommend(c) {
  recommendTarget.value = c
  const openPjs = recommendProjects.value
  const fallback = c.project || (openPjs[0] ? openPjs[0].id : '')
  recommend.project = openPjs.some((p) => p.id === fallback) ? fallback : ''
  recommend.position = c.position || ''
  recommend.note = ''
  recommendErr.project = ''
  recommendOpen.value = true
  viewOpen.value = false
}
function doRecommend() {
  recommendErr.project = recommend.project ? '' : '请选择推荐项目'
  if (recommendErr.project) return
  const r = store.recommendCandidate({
    candidateId: recommendTarget.value.id,
    projectId: recommend.project,
    positionId: recommend.position,
    note: recommend.note
  })
  if (!r.ok) {
    toastErr(r.reason || '推荐失败')
    return
  }
  recommendOpen.value = false
  toastOk(`已推荐至 ${recommend.project}，保护期至 ${r.protect || recommendTarget.value.protect || '—'}`)
}

const rejectOpen = ref(false)
const rejectTarget = ref({})
const rejectForm = reactive({ stage: '初筛', reason: '客户淘汰', note: '' })
function askReject(c) {
  rejectTarget.value = c
  Object.assign(rejectForm, { stage: '初筛', reason: '客户淘汰', note: '' })
  rejectOpen.value = true
}
function doReject() {
  store.rejectCandidate(rejectTarget.value.id, {
    stage: rejectForm.stage,
    reason: rejectForm.reason,
    note: rejectForm.note
  })
  rejectOpen.value = false
  toastWarn('已标记淘汰')
}

const formOpen = ref(false)
const form = reactive({})
const errors = reactive({})
function openNew() {
  Object.assign(form, {
    name: '',
    phone: '',
    gender: '男',
    age: 30,
    edu: '本科',
    school: '',
    years: 5,
    company: '',
    title: '',
    city: '苏州',
    expect: '',
    source: '猎聘',
    project: '',
    tags: ''
  })
  errors.name = ''
  errors.phone = ''
  formOpen.value = true
}
function save() {
  errors.name = form.name.trim() ? '' : '请填写姓名'
  errors.phone = /^1\d{10}$/.test(form.phone) ? '' : '请填写 11 位手机号'
  if (errors.name || errors.phone) return
  const dup = store.candidates.some((c) => c.phone === form.phone)
  store.addCandidate({
    name: form.name.trim(),
    phone: form.phone,
    gender: form.gender,
    age: Number(form.age) || 0,
    edu: form.edu,
    school: form.school || '—',
    years: Number(form.years) || 0,
    company: form.company || '—',
    title: form.title || '—',
    city: form.city,
    expect: form.expect || '面议',
    source: form.source,
    project: form.project,
    position: '',
    tags: form.tags ? form.tags.split(/[、,，]/).map((s) => s.trim()).filter(Boolean) : [],
    dup,
    follow: today()
  })
  formOpen.value = false
  if (dup) toastWarn('已保存，但手机号已存在（查重命中），请核对是否重复投递')
  else toastOk('候选人已保存')
}
</script>

<style scoped>
.link-name {
  padding: 0;
  border: 0;
  background: none;
  color: var(--palette-primary-6);
  font: inherit;
  cursor: pointer;
}
.text-danger {
  color: var(--palette-error-6);
}
.info-banner {
  padding: 8px 12px;
  border-radius: 6px;
  background: var(--palette-primary-1, #e6f4ff);
  color: var(--palette-primary-7, #0958d9);
  font-size: 12px;
  line-height: 1.6;
}
</style>
