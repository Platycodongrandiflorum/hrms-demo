<template>
  <div>
    <PageHead title="渠道管理">
      <button type="button" class="ui-btn ui-btn--primary" @click="openNew">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14" /></svg>
        新增渠道
      </button>
    </PageHead>

    <div class="ui-card">
      <div class="ui-card__body" style="padding-bottom: 16px">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">关键词</span>
              <input v-model="draft.kw" class="ui-input pv-filter__ctrl" placeholder="渠道名称 / 账号" @keyup.enter="apply" />
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">类型</span>
              <div class="pv-filter__ctrl">
                <select v-model="draft.type" class="ui-select" @change="apply">
                  <option value="">全部类型</option>
                  <option v-for="t in TYPES" :key="t" :value="t">{{ t }}</option>
                </select>
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">状态</span>
              <div class="pv-filter__ctrl">
                <select v-model="draft.status" class="ui-select" @change="apply">
                  <option value="">全部状态</option><option>启用</option><option>停用</option>
                </select>
              </div>
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
          </div>
          <span class="ui-text--tertiary">共 {{ filtered.length }} 个渠道</span>
        </div>
      </div>

      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>渠道</th>
              <th>类型 / 计费</th>
              <th>本期花费</th>
              <th>简历</th>
              <th>有效简历</th>
              <th>面试</th>
              <th>到岗 / 单人成本</th>
              <th>30 天留存</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in pageRows" :key="c.id">
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-strong">{{ c.name }}</div>
                  <div class="pv-cell__sub pv-num">{{ c.id }} · {{ c.account }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ c.type }}</div>
                  <div class="pv-cell__sub">{{ c.billing }}<template v-if="c.price"> ￥{{ money(c.price) }}</template></div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-num">￥{{ money(c.spent) }}</div>
                  <div class="pv-cell__sub pv-num">{{ c.period }}</div>
                </div>
              </td>
              <td class="pv-num">{{ c.resumes }}</td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-num">{{ c.valid }}</div>
                  <div class="pv-cell__sub">有效 {{ rate(c.valid, c.resumes) }}</div>
                </div>
              </td>
              <td class="pv-num">{{ c.interviews }}</td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-num">{{ c.onboards }}</div>
                  <div class="pv-cell__sub">{{ c.onboards ? '成本 ￥' + money(Math.round(c.spent / c.onboards)) + '/人' : '暂无到岗' }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-num">{{ c.retained }}</div>
                  <div class="pv-cell__sub">留存率 {{ rate(c.retained, c.onboards) }}</div>
                </div>
              </td>
              <td><UiTag :text="c.status" :type="tagOf(c.status)" /></td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link" @click="openView(c)">详情</button>
                  <button type="button" class="ui-btn ui-btn--link" @click="onToggle(c)">{{ c.status === '启用' ? '停用' : '启用' }}</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length"><td colspan="10"><div class="pv-empty-cell">没有符合条件的渠道</div></td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <UiModal v-model="viewOpen" :title="`渠道详情 · ${target.name || ''}`" size="lg">
      <div class="ui-desc">
        <div class="ui-desc__item"><div class="ui-desc__label">渠道编号</div><div class="ui-desc__value pv-num">{{ target.id }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">渠道名称</div><div class="ui-desc__value">{{ target.name }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">类型</div><div class="ui-desc__value">{{ target.type }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">账号</div><div class="ui-desc__value pv-num">{{ target.account }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">计费方式</div><div class="ui-desc__value">{{ target.billing }} · ￥{{ money(target.price) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">账期</div><div class="ui-desc__value pv-num">{{ target.period }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">本期花费</div><div class="ui-desc__value pv-num">￥{{ money(target.spent) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">简历 / 有效</div><div class="ui-desc__value pv-num">{{ target.resumes }} / {{ target.valid }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">面试</div><div class="ui-desc__value pv-num">{{ target.interviews }} 人</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">到岗</div><div class="ui-desc__value pv-num">{{ target.onboards }} 人</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">单人成本</div><div class="ui-desc__value pv-num">{{ target.onboards ? '￥' + money(Math.round(target.spent / target.onboards)) : '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">30 天留存</div><div class="ui-desc__value pv-num">{{ target.retained }} 人 · {{ rate(target.retained, target.onboards) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value"><UiTag :text="target.status || ''" :type="tagOf(target.status)" /></div></div>
      </div>
      <div class="pv-section" style="margin-top: 16px">
        <div class="pv-section__title">渠道转化</div>
        <div class="funnel">
          <div v-for="f in funnel" :key="f.label" class="funnel__row">
            <span class="funnel__label">{{ f.label }}</span>
            <div class="funnel__track"><div class="funnel__bar" :style="{ width: f.width + '%' }"></div></div>
            <span class="funnel__value pv-num">{{ f.value }}</span>
          </div>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="viewOpen = false">关闭</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="onToggle(target)">{{ target.status === '启用' ? '停用渠道' : '启用渠道' }}</button>
      </template>
    </UiModal>

    <UiModal v-model="formOpen" title="新增渠道" size="lg">
      <div class="pv-form-grid">
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">渠道名称</label>
          <input v-model="form.name" class="ui-input" :class="{ 'ui-input--error': errors.name }" placeholder="如：猎聘" />
          <div v-if="errors.name" class="ui-field__error">{{ errors.name }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">类型</label>
          <select v-model="form.type" class="ui-select"><option v-for="t in TYPES" :key="t" :value="t">{{ t }}</option></select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">账号 / 说明</label>
          <input v-model="form.account" class="ui-input" placeholder="如：liepin-hr01" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">计费方式</label>
          <select v-model="form.billing" class="ui-select"><option>按份</option><option>包月</option><option>按到岗</option></select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">单价（元）</label>
          <input v-model.number="form.price" type="number" min="0" class="ui-input" placeholder="如：120" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">期间</label>
          <input v-model="form.period" class="ui-input" placeholder="如：2026-11" />
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="formOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="save">保存</button>
      </template>
    </UiModal>

    <UiConfirm v-model="stopOpen" title="停用渠道" :text="`停用「${stopTarget.name || ''}」后不能再录入该渠道的简历。`" ok-text="停用" danger @confirm="doStop" />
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
import { money } from '@/utils/bizFormat'
import { toastErr, toastOk } from '@/utils/toast'
import { tagOf } from '../tag'

const TYPES = ['招聘网站', '内推', '社群', '校招', '猎头', '其他']
const store = useRecruitStore()
const draft = reactive({ kw: '', type: '', status: '' })
const applied = reactive({ kw: '', type: '', status: '' })
const page = ref(1)
const size = ref(10)

const filtered = computed(() =>
  store.channels.filter((c) => {
    if (applied.type && c.type !== applied.type) return false
    if (applied.status && c.status !== applied.status) return false
    if (applied.kw && ![c.name, c.account].join(' ').includes(applied.kw)) return false
    return true
  })
)
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))
const viewOpen = ref(false)
const target = ref({})
const funnel = computed(() => {
  const c = target.value
  const max = Math.max(1, c.resumes || 0)
  return [
    { label: '收到简历', value: c.resumes || 0, width: 100 },
    { label: '有效简历', value: c.valid || 0, width: Math.round(((c.valid || 0) / max) * 100) },
    { label: '面试', value: c.interviews || 0, width: Math.round(((c.interviews || 0) / max) * 100) },
    { label: '到岗', value: c.onboards || 0, width: Math.round(((c.onboards || 0) / max) * 100) },
    { label: '30 天留存', value: c.retained || 0, width: Math.round(((c.retained || 0) / max) * 100) }
  ]
})

function rate(a, b) {
  return b ? Math.round((a / b) * 100) + '%' : '—'
}
function apply() {
  Object.assign(applied, draft)
  page.value = 1
}
function reset() {
  Object.assign(draft, { kw: '', type: '', status: '' })
  apply()
}
function openView(c) {
  target.value = c
  viewOpen.value = true
}
const stopOpen = ref(false)
const stopTarget = ref({})
function onToggle(c) {
  if (c.status === '启用') {
    stopTarget.value = c
    stopOpen.value = true
    viewOpen.value = false
    return
  }
  store.toggleChannel(c.id)
  viewOpen.value = false
  toastOk('渠道已启用')
}
function doStop() {
  store.toggleChannel(stopTarget.value.id)
  stopOpen.value = false
  toastOk('渠道已停用')
}

const formOpen = ref(false)
const form = reactive({})
const errors = reactive({})
function openNew() {
  Object.assign(form, { name: '', type: '招聘网站', account: '', billing: '按份', price: 120, period: '2026-11' })
  errors.name = ''
  formOpen.value = true
}
function save() {
  errors.name = form.name.trim() ? '' : '请填写渠道名称'
  if (errors.name) {
    toastErr(errors.name)
    return
  }
  store.addChannel({
    name: form.name.trim(),
    type: form.type,
    account: form.account || '—',
    billing: form.billing,
    price: Number(form.price) || 0,
    period: form.period,
    spent: 0
  })
  formOpen.value = false
  toastOk('渠道已新增')
}
</script>

<style scoped>
.funnel {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-width: 720px;
}
.funnel__row {
  display: grid;
  grid-template-columns: 86px 1fr 48px;
  align-items: center;
  gap: 10px;
}
.funnel__label {
  font-size: var(--font-size-sm);
  color: var(--muted-foreground);
}
.funnel__track {
  height: 14px;
  border-radius: 7px;
  background: var(--palette-neutral-2);
  overflow: hidden;
}
.funnel__bar {
  height: 100%;
  border-radius: 7px;
  background: var(--palette-primary-5);
}
.funnel__value {
  text-align: right;
  font-size: var(--font-size-sm);
}
</style>
