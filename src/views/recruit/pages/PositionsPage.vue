<template>
  <div>
    <PageHead title="职位管理">
      <button type="button" class="ui-btn ui-btn--primary" @click="openNew">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14" /></svg>
        新建职位
      </button>
    </PageHead>

    <div class="ui-card">
      <div class="ui-card__body" style="padding-bottom: 16px">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">关键词</span>
              <input v-model="draft.kw" class="ui-input pv-filter__ctrl" placeholder="职位 / 客户" @keyup.enter="apply" />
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
            <div class="pv-filter">
              <span class="pv-filter__label">状态</span>
              <div class="pv-filter__ctrl">
                <select v-model="draft.status" class="ui-select" @change="apply">
                  <option value="">全部状态</option>
                  <option v-for="s in STATUSES" :key="s" :value="s">{{ s }}</option>
                </select>
              </div>
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
          </div>
          <span class="ui-text--tertiary">共 {{ filtered.length }} 个职位 · 寻访中 {{ openCount }} 个</span>
        </div>
      </div>

      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>职位</th>
              <th>客户 / 项目</th>
              <th>需求</th>
              <th>简历 / 筛过 / 推荐</th>
              <th>面试 / 待 · 过 · 汰</th>
              <th>薪资 / 渠道</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in pageRows" :key="p.id">
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-strong">{{ p.name }}</div>
                  <div class="pv-cell__sub pv-num">{{ p.id }} · {{ p.city }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ custShort(store, pjOf(p)?.customerId) }}</div>
                  <div class="pv-cell__sub pv-num">{{ p.project }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-num">{{ p.headcount }}</div>
                  <div class="pv-cell__sub">到岗 {{ p.onboarded }} · 缺 {{ Math.max(0, p.headcount - p.onboarded) }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-num">{{ p.arrived }} / {{ p.screened }} / {{ p.referred }}</div>
                  <div class="pv-cell__sub">初筛淘汰 {{ p.screenFail }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-num">{{ p.interviewed }}</div>
                  <div class="pv-cell__sub">待 {{ p.ivPending }} · 过 {{ p.ivPass }} · 汰 {{ p.ivFail }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ p.salary }}</div>
                  <div class="pv-cell__sub">{{ (p.channel || []).join('、') || '未选渠道' }}</div>
                </div>
              </td>
              <td><UiTag :text="p.status" :type="tagOf(p.status)" /></td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link" @click="openView(p)">详情</button>
                  <button v-if="p.status === '已关闭'" type="button" class="ui-btn ui-btn--link" @click="reopen(p)">重新开放</button>
                  <button v-else type="button" class="ui-btn ui-btn--link" @click="askClose(p)">关闭</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length"><td colspan="8"><div class="pv-empty-cell">没有符合条件的职位</div></td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <UiModal v-model="viewOpen" :title="`${target.name || ''} · ${target.id || ''}`" :sub="`${custName(store, pjOf(target)?.customerId)} · ${target.project || ''} · ${target.city || ''}`" size="lg">
      <div class="ui-desc">
        <div class="ui-desc__item"><div class="ui-desc__label">需求 / 已到岗</div><div class="ui-desc__value pv-num">{{ target.headcount }} / {{ target.onboarded }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">城市</div><div class="ui-desc__value">{{ target.city }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">薪资范围</div><div class="ui-desc__value">{{ target.salary }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">渠道</div><div class="ui-desc__value">{{ (target.channel || []).join('、') || '未选' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">期望关闭</div><div class="ui-desc__value pv-num">{{ target.close || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">负责人 / 状态</div><div class="ui-desc__value">{{ target.owner }} · {{ target.status }}</div></div>
        <div class="ui-desc__item pv-span-2"><div class="ui-desc__label">漏斗</div><div class="ui-desc__value pv-num">简历 {{ target.arrived }} → 初筛 {{ target.screened }} → 推荐 {{ target.referred }} → 面试 {{ target.interviewed }} → Offer {{ target.offers }} → 到岗 {{ target.onboarded }}</div></div>
      </div>
      <div class="pv-section" style="margin-top: 16px">
        <div class="pv-section__title">该职位面试（{{ positionInterviews.length }}）</div>
        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead><tr><th>候选人</th><th>轮次</th><th>时间</th><th>状态</th><th>结论</th></tr></thead>
            <tbody>
              <tr v-for="i in positionInterviews" :key="i.id">
                <td>{{ store.candidateById(i.candidate)?.name || '—' }}</td>
                <td>{{ i.round }}</td>
                <td class="pv-num">{{ i.time }}</td>
                <td><UiTag :text="i.status" :type="tagOf(i.status)" /></td>
                <td><UiTag :text="i.result || '未反馈'" :type="tagOf(i.result || '未反馈')" /></td>
              </tr>
              <tr v-if="!positionInterviews.length"><td colspan="5"><div class="pv-empty-cell">暂无面试，从简历管理推荐候选人后约面</div></td></tr>
            </tbody>
          </table>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="viewOpen = false">关闭</button>
        <button v-if="target.status !== '已关闭'" type="button" class="ui-btn ui-btn--default" @click="askClose(target)">关闭职位</button>
        <button v-else type="button" class="ui-btn ui-btn--primary" @click="reopen(target)">重新开放</button>
      </template>
    </UiModal>

    <UiModal v-model="formOpen" title="新建职位" sub="职位挂在招聘项目下，决定漏斗与计费归属" size="lg">
      <div class="pv-form-grid">
        <div class="ui-field pv-span-2">
          <label class="ui-field__label ui-field__label--required">所属项目</label>
          <select v-model="form.project" class="ui-select" :class="{ 'ui-input--error': errors.project }">
            <option value="">请选择项目</option>
            <option v-for="p in store.projects.filter((x) => x.status !== '已终止')" :key="p.id" :value="p.id">{{ p.id }} {{ p.name }}（{{ p.status }}）</option>
          </select>
          <div v-if="errors.project" class="ui-field__error">{{ errors.project }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">职位名称</label>
          <input v-model="form.name" class="ui-input" :class="{ 'ui-input--error': errors.name }" placeholder="如：高级后端工程师" />
          <div v-if="errors.name" class="ui-field__error">{{ errors.name }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">需求人数</label>
          <input v-model.number="form.headcount" type="number" min="1" class="ui-input" :class="{ 'ui-input--error': errors.headcount }" />
          <div v-if="errors.headcount" class="ui-field__error">{{ errors.headcount }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">薪资范围</label>
          <input v-model="form.salary" class="ui-input" placeholder="如：30-40K" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">工作城市</label>
          <input v-model="form.city" class="ui-input" placeholder="如：苏州" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">期望关闭日期</label>
          <input v-model="form.close" type="date" class="ui-input" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">负责人</label>
          <select v-model="form.owner" class="ui-select"><option v-for="o in OWNERS" :key="o" :value="o">{{ o }}</option></select>
        </div>
        <div class="ui-field pv-span-2">
          <label class="ui-field__label">发布渠道</label>
          <div class="channel-checks">
            <label v-for="ch in CHANNELS" :key="ch" class="channel-check" :class="{ 'is-ok': form.channel.includes(ch) }">
              <input v-model="form.channel" type="checkbox" :value="ch" /> {{ ch }}
            </label>
          </div>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="formOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="save">创建职位</button>
      </template>
    </UiModal>

    <UiConfirm v-model="closeOpen" title="关闭职位" :text="`确定关闭「${closeTarget.name || ''}」吗？关闭后不再接收新简历。`" ok-text="关闭职位" @confirm="doClose" />
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiConfirm from '@/components/ui/UiConfirm.vue'
import { useRecruitStore } from '@/stores/recruit'
import { toastErr, toastOk } from '@/utils/toast'
import { tagOf } from '../tag'
import { custName, custShort } from '../util'

const STATUSES = ['待启动', '寻访中', '已关闭']
const OWNERS = ['王婷', '陈晨', '李静', '赵敏']
const CHANNELS = ['猎聘', '58同城', 'BOSS 直聘', '内推', '微信社群', '校招']
const store = useRecruitStore()
const draft = reactive({ kw: '', project: '', status: '' })
const applied = reactive({ kw: '', project: '', status: '' })
const page = ref(1)
const size = ref(10)

const filtered = computed(() =>
  store.positions.filter((p) => {
    const pj = pjOf(p)
    if (applied.project && p.project !== applied.project) return false
    if (applied.status && p.status !== applied.status) return false
    if (applied.kw && ![p.name, p.id, custName(store, pj?.customerId)].join(' ').includes(applied.kw)) return false
    return true
  })
)
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))
const openCount = computed(() => store.positions.filter((p) => p.status === '寻访中').length)

function pjOf(p) {
  return p?.project ? store.projectById(p.project) : null
}
function apply() {
  Object.assign(applied, draft)
  page.value = 1
}
function reset() {
  Object.assign(draft, { kw: '', project: '', status: '' })
  apply()
}

const viewOpen = ref(false)
const target = ref({})
const positionInterviews = computed(() => (target.value?.id ? store.interviews.filter((i) => i.position === target.value.id) : []))
function openView(p) {
  target.value = p
  viewOpen.value = true
}

const closeOpen = ref(false)
const closeTarget = ref({})
function askClose(p) {
  closeTarget.value = p
  closeOpen.value = true
}
function doClose() {
  store.closePosition(closeTarget.value.id)
  closeOpen.value = false
  viewOpen.value = false
  toastOk('职位已关闭')
}
function reopen(p) {
  store.reopenPosition(p.id)
  viewOpen.value = false
  toastOk('职位已重新开放')
}

const formOpen = ref(false)
const form = reactive({})
const errors = reactive({})
function openNew() {
  Object.assign(form, { project: '', name: '', headcount: 1, salary: '', city: '', owner: '王婷', close: '', channel: ['猎聘'] })
  errors.project = ''
  errors.name = ''
  errors.headcount = ''
  formOpen.value = true
}
function save() {
  errors.project = form.project ? '' : '请选择项目'
  errors.name = form.name.trim() ? '' : '请填写职位名称'
  errors.headcount = form.headcount > 0 ? '' : '请填写人数'
  if (errors.project || errors.name || errors.headcount) {
    toastErr('请完善必填信息')
    return
  }
  const pj = store.projectById(form.project)
  store.addPosition({
    project: form.project,
    name: form.name.trim(),
    headcount: Number(form.headcount),
    salary: form.salary || '面议',
    city: form.city || '—',
    owner: form.owner,
    close: form.close || pj?.expected || '',
    channel: [...form.channel]
  })
  formOpen.value = false
  toastOk('职位已创建')
}
</script>

<style scoped>
.channel-checks {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.channel-check {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  border: 1px solid var(--divider-color, #dcdfe6);
  border-radius: 6px;
  font-size: 13px;
  cursor: pointer;
}
.channel-check.is-ok {
  border-color: var(--palette-primary-5, #409eff);
  background: var(--palette-primary-1, #e6f4ff);
}
</style>
