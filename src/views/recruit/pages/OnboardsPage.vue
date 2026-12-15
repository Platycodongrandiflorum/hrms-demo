<template>
  <div>
    <PageHead title="到岗确认">
      <button type="button" class="ui-btn ui-btn--default" @click="toastInfo('到岗清单已导出')">导到岗清单</button>
    </PageHead>

    <div class="pv-sum" style="margin-bottom: 12px">
      <div class="pv-sum__item pv-sum__item--warn"><div class="pv-sum__num">{{ waiting }}</div><div class="pv-sum__label">待到岗 · 确认后触发计费</div></div>
      <div class="pv-sum__item pv-sum__item--ok"><div class="pv-sum__num">{{ confirmed }}</div><div class="pv-sum__label">已确认 · 已写员工档案</div></div>
      <div class="pv-sum__item pv-sum__item--block"><div class="pv-sum__num">{{ missing }}</div><div class="pv-sum__label">材料不齐 · 缺体检 / 离职证明</div></div>
      <div class="pv-sum__item"><div class="pv-sum__num">{{ abandoned }}</div><div class="pv-sum__label">已放弃 · 需回填候选人状态</div></div>
    </div>

    <div class="ui-card">
      <div class="ui-card__body" style="padding-bottom: 16px">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">关键词</span>
              <input v-model="draft.kw" class="ui-input pv-filter__ctrl" placeholder="候选人 / 到岗号" @keyup.enter="apply" />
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
          <span class="ui-text--tertiary">共 {{ filtered.length }} 条</span>
        </div>
      </div>

      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>到岗号 / 批次</th>
              <th>候选人 / 客户</th>
              <th>计划 / 实际</th>
              <th>确认人</th>
              <th>状态</th>
              <th>前置材料</th>
              <th>员工档案</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="o in pageRows" :key="o.id">
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-num">{{ o.id }}</div>
                  <div class="pv-cell__sub">{{ o.batch }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ store.candidateById(o.candidate)?.name || '—' }}</div>
                  <div class="pv-cell__sub">{{ custShort(store, pjOf(o)?.customerId) }} · {{ o.position }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-num">{{ o.plan }}</div>
                  <div class="pv-cell__sub pv-num">实际 {{ o.actual || '—' }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ o.confirmer || '—' }}</div>
                  <div class="pv-cell__sub">{{ o.way || '' }}</div>
                </div>
              </td>
              <td><UiTag :text="o.status" :type="tagOf(o.status)" /></td>
              <td><UiTag :text="preReady(store, o) ? '齐套' : '缺材料'" :type="preReady(store, o) ? 'success' : 'warning'" /></td>
              <td class="pv-num">{{ o.empNo || '—' }}</td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link" @click="openView(o)">详情</button>
                  <button v-if="o.status === '待到岗'" type="button" class="ui-btn ui-btn--link" @click="askConfirm(o)">到岗确认</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length"><td colspan="8"><div class="pv-empty-cell">没有符合条件的到岗记录</div></td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <UiModal v-model="viewOpen" :title="`到岗详情 · ${target.id || ''}`" size="lg">
      <div class="ui-desc">
        <div class="ui-desc__item"><div class="ui-desc__label">到岗编号</div><div class="ui-desc__value pv-num">{{ target.id }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">候选人</div><div class="ui-desc__value">{{ store.candidateById(target.candidate)?.name || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">客户</div><div class="ui-desc__value">{{ custName(store, pjOf(target)?.customerId) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">项目</div><div class="ui-desc__value pv-num">{{ target.project }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">职位</div><div class="ui-desc__value pv-num">{{ target.position }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">批次</div><div class="ui-desc__value">{{ target.batch }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">计划到岗</div><div class="ui-desc__value pv-num">{{ target.plan }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">实际到岗</div><div class="ui-desc__value pv-num">{{ target.actual || '未确认' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">确认人</div><div class="ui-desc__value">{{ target.confirmer || '—' }} {{ target.way ? '· ' + target.way : '' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value"><UiTag :text="target.status || ''" :type="tagOf(target.status)" /></div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">到岗回执</div><div class="ui-desc__value">{{ target.proof || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">员工档案</div><div class="ui-desc__value pv-num">{{ target.empNo || '未写入' }}</div></div>
        <div class="ui-desc__item pv-span-2">
          <div class="ui-desc__label">前置材料</div>
          <div class="ui-desc__value material-row">
            <span v-for="m in materials" :key="m.label" :class="m.ok ? 'material-ok' : 'material-miss'">{{ m.ok ? '✓' : '✗' }} {{ m.label }}</span>
          </div>
        </div>
        <div class="ui-desc__item"><div class="ui-desc__label">7 天回访</div><div class="ui-desc__value">{{ target.r7 || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">30 天回访</div><div class="ui-desc__value">{{ target.r30 || '—' }}</div></div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="viewOpen = false">关闭</button>
        <button v-if="target.status === '待到岗'" type="button" class="ui-btn ui-btn--primary" @click="askConfirm(target)">到岗确认</button>
      </template>
    </UiModal>

    <UiModal v-model="confirmOpen" title="到岗确认" :sub="`${store.candidateById(confirmTarget.candidate)?.name || ''} · ${pjOf(confirmTarget)?.name || ''}`" size="lg">
      <div class="info-banner" style="margin-bottom: 12px">请核对候选人前置材料并填写实际到岗信息；确认后将写入员工档案并触发计费。</div>
      <div class="pv-form-grid">
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">实际到岗日</label>
          <input v-model="confirmForm.actual" type="date" class="ui-input" :class="{ 'ui-input--error': confirmErr.actual }" />
          <div v-if="confirmErr.actual" class="ui-field__error">{{ confirmErr.actual }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">确认人</label>
          <select v-model="confirmForm.confirmer" class="ui-select"><option v-for="n in CONFIRMERS" :key="n" :value="n">{{ n }}</option></select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">员工档案编号</label>
          <input v-model="confirmForm.empNo" class="ui-input" placeholder="留空自动生成" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">背调策略</label>
          <div class="ui-desc__value">{{ pjOf(confirmTarget)?.checkPolicy || '—' }}</div>
        </div>
        <div class="ui-field pv-span-2">
          <label class="ui-field__label ui-field__label--required">前置材料核验</label>
          <div class="pre-checks">
            <label v-for="m in confirmPreList" :key="m.key" class="pre-check" :class="{ 'is-ok': confirmForm.pre[m.key] }">
              <input v-model="confirmForm.pre[m.key]" type="checkbox" /> {{ m.label }}
            </label>
          </div>
          <div v-if="confirmErr.pre" class="ui-field__error">{{ confirmErr.pre }}</div>
          <div class="ui-field__help">全部材料齐套后方可确认到岗；免背调项目无需背调结论。</div>
        </div>
      </div>
      <div class="ui-alert ui-alert--info" style="margin-top: 12px">
        <span class="ui-alert__icon">i</span>
        <span>{{ confirmHint }}</span>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="confirmOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="doConfirm">确认到岗</button>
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
import { today } from '@/utils/bizFormat'
import { toastErr, toastInfo, toastOk } from '@/utils/toast'
import { tagOf } from '../tag'
import { custName, custShort, preKeys, preReady } from '../util'

const STATUSES = ['待到岗', '已确认', '已放弃']
const store = useRecruitStore()
const draft = reactive({ kw: '', project: '', status: '' })
const applied = reactive({ kw: '', project: '', status: '' })
const page = ref(1)
const size = ref(10)

const filtered = computed(() =>
  store.onboards.filter((o) => {
    if (applied.project && o.project !== applied.project) return false
    if (applied.status && o.status !== applied.status) return false
    if (applied.kw && ![o.id, store.candidateById(o.candidate)?.name].join(' ').includes(applied.kw)) return false
    return true
  })
)
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))
const waiting = computed(() => store.onboards.filter((o) => o.status === '待到岗').length)
const confirmed = computed(() => store.onboards.filter((o) => o.status === '已确认').length)
const missing = computed(() => store.onboards.filter((o) => o.status === '待到岗' && !preReady(store, o)).length)
const abandoned = computed(() => store.onboards.filter((o) => o.status === '已放弃').length)
const materials = computed(() => {
  const o = target.value
  const pj = pjOf(o)
  const list = [
    { key: 'idcard', label: '身份证' },
    { key: 'medical', label: '体检报告' },
    { key: 'resign', label: '离职证明' }
  ]
  if (!pj || pj.checkPolicy !== '免背调') list.splice(2, 0, { key: 'check', label: '背调结论' })
  return list.map((x) => ({ ...x, ok: !!o.pre?.[x.key] }))
})

function pjOf(o) {
  return store.projectById(o?.project)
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
function openView(o) {
  target.value = o
  viewOpen.value = true
}

const CONFIRMERS = ['王静', '王婷', '陈晨', '李静']
const PRE_LABEL = { idcard: '身份证', medical: '体检报告', resign: '离职证明', check: '背调结论' }
const confirmOpen = ref(false)
const confirmTarget = ref({})
const confirmForm = reactive({ actual: '', confirmer: '王静', empNo: '', pre: {} })
const confirmErr = reactive({ actual: '', pre: '' })
const confirmPreList = computed(() =>
  preKeys(store, confirmTarget.value).map((k) => ({ key: k, label: PRE_LABEL[k] }))
)
const confirmHint = computed(() => {
  const pj = pjOf(confirmTarget.value)
  const plan = store.planById(pj?.planId)
  if (pj?.billTo === 'biz') return '本项目随主业务计费，确认后计费事件标记为不单独出账，费用并入主业务项目结算。'
  if (plan?.priceMode === '综合报价') return '综合报价项目确认后不自动生成入职事件，按项目节点与计费页的里程碑节点触发计费。'
  return `确认后将自动生成计费事件并创建保证期记录（${plan?.guaranteeDays ?? pj?.guaranteeDays ?? 0} 天）。`
})
function askConfirm(o) {
  confirmTarget.value = o
  Object.assign(confirmForm, {
    actual: today(),
    confirmer: '王静',
    empNo: '',
    pre: { idcard: !!o.pre?.idcard, medical: !!o.pre?.medical, resign: !!o.pre?.resign, check: !!o.pre?.check }
  })
  confirmErr.actual = ''
  confirmErr.pre = ''
  confirmOpen.value = true
}
function doConfirm() {
  confirmErr.actual = confirmForm.actual ? '' : '请选择实际到岗日'
  const missing = confirmPreList.value.filter((m) => !confirmForm.pre[m.key])
  confirmErr.pre = missing.length ? `请先核验并勾选：${missing.map((m) => m.label).join('、')}` : ''
  if (confirmErr.actual || confirmErr.pre) {
    toastErr('到岗信息不完整，暂不能确认')
    return
  }
  const pj = pjOf(confirmTarget.value)
  const plan = store.planById(pj?.planId)
  const res = store.confirmOnboard(confirmTarget.value.id, {
    actual: confirmForm.actual,
    confirmer: confirmForm.confirmer,
    empNo: confirmForm.empNo.trim(),
    pre: { ...confirmForm.pre }
  })
  confirmOpen.value = false
  viewOpen.value = false
  if (pj?.billTo === 'biz') {
    toastOk('到岗已确认，计费事件标记为不单独出账，随主业务项目结算')
  } else if (plan?.priceMode === '综合报价') {
    toastOk('到岗已确认，保证期记录已生成，按里程碑节点触发计费')
  } else {
    const n = res.events?.length || 0
    toastOk(`到岗已确认，已生成 ${n} 条计费事件与保证期记录`)
  }
}
</script>

<style scoped>
.material-row {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}
.material-ok {
  color: var(--palette-success-7);
}
.material-miss {
  color: var(--palette-warning-7);
}
.info-banner {
  padding: 8px 12px;
  border-radius: 6px;
  background: var(--palette-primary-1, #e6f4ff);
  color: var(--palette-primary-7, #0958d9);
  font-size: 12px;
  line-height: 1.6;
}
.pre-checks {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.pre-check {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border: 1px solid var(--divider-color, #dcdfe6);
  border-radius: 6px;
  font-size: 13px;
  cursor: pointer;
}
.pre-check.is-ok {
  border-color: var(--palette-success-5, #73d13d);
  background: var(--palette-success-1, #f6ffed);
}
</style>
