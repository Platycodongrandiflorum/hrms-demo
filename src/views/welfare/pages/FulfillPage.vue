<template>
  <div>
    <PageHead title="交付凭证">
      <button type="button" class="ui-btn ui-btn--default" @click="toastOk('凭证清单导出任务已生成')">导出</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="openCreate">＋ 新建凭证</button>
    </PageHead>

    <StatStrip :items="statItems" />

    <div class="pv-note" style="margin-bottom: 12px">
      <b>凭证主体：</b>商业险是保单号 / 批单号；弹性福利是供应商核销回传（含券码与核销时间）；健康服务是到检记录与报告回传记录。实物类若直送客户公司，凭证为客户签收单。无凭证不得对账、不得进账单。
    </div>

    <div class="ui-card" style="margin-bottom: 12px">
      <div class="ui-card__body" style="padding-bottom: 12px">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">业务线</span>
              <select v-model="filters.line" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="apply">
                <option value="">全部</option>
                <option v-for="l in LINES" :key="l" :value="l">{{ l }}</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">状态</span>
              <select v-model="filters.state" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="apply">
                <option value="">全部</option>
                <option>待提交</option><option>已提交</option><option>异常</option><option>已完成</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">客户</span>
              <select v-model="filters.customerId" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="apply">
                <option value="">全部</option>
                <option v-for="c in store.clients" :key="c.id" :value="c.id">{{ c.short }}</option>
              </select>
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
          </div>
        </div>
      </div>
    </div>

    <div class="ui-card">
      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>凭证单</th>
              <th>业务线</th>
              <th>子类型</th>
              <th>项目 / 客户</th>
              <th>供应商</th>
              <th>关联对象</th>
              <th class="pv-num">数量</th>
              <th class="pv-num">金额</th>
              <th>凭证</th>
              <th>状态</th>
              <th style="text-align: right">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="f in pageRows" :key="f.id">
              <td class="pv-strong">{{ f.id }}</td>
              <td><UiTag :text="f.line" type="primary" /></td>
              <td>{{ f.sub }}</td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ f.project }}</div>
                  <div class="pv-cell__sub">{{ clientName(f.project) }}</div>
                </div>
              </td>
              <td>{{ f.supplier }}</td>
              <td>{{ f.ref }}</td>
              <td class="pv-num">{{ f.qty }}</td>
              <td class="pv-num" :style="f.amount < 0 ? 'color:#cf1322' : ''">{{ money0(f.amount) }}</td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main" style="font-weight: 400">{{ f.proof }}</div>
                  <div v-if="f.doneAt" class="pv-cell__sub">完成 {{ f.doneAt }}{{ f.proofType ? ` · ${f.proofType}` : '' }}</div>
                </div>
              </td>
              <td><UiTag :text="f.state" :type="tagType(f.state)" /></td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openDetail(f)">详情</button>
                  <button v-if="f.state === '待提交'" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openSubmit(f)">提交</button>
                  <button v-if="f.state === '已提交' || f.state === '异常'" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openProof(f)">回填凭证</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length"><td colspan="11" class="pv-empty-cell">没有符合条件的交付凭证</td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <!-- 新建凭证 -->
    <UiModal v-model="createOpen" title="新建交付凭证" size="lg">
      <div class="pv-form-grid">
        <label class="ui-field">
          <span class="ui-field__label">业务线</span>
          <select v-model="form.line" class="ui-select">
            <option v-for="l in LINES" :key="l" :value="l">{{ l }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">子类型</span>
          <select v-model="form.sub" class="ui-select">
            <option>投保承保</option><option>批单承保</option><option>批单退费</option><option>采购批次</option><option>到检批次</option><option>名单报送</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">福利项目</span>
          <select v-model="form.project" class="ui-select">
            <option v-for="p in store.projects.filter((x) => x.status !== '草稿')" :key="p.id" :value="p.id">{{ p.id }} · {{ p.name }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">供应商</span>
          <select v-model="form.supplier" class="ui-select">
            <option v-for="s in store.suppliers.filter((x) => x.state === '合作中')" :key="s.name" :value="s.name">{{ s.name }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">关联对象</span>
          <input v-model="form.ref" class="ui-input" placeholder="保单号 / 批次号 / 名额编号" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">数量</span>
          <input v-model="form.qty" class="ui-input" placeholder="如：12 人 / 116 份" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">金额</span>
          <input v-model="form.amount" type="number" class="ui-input" placeholder="如：18240" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">交付形态</span>
          <input v-model="form.deliver" class="ui-input" placeholder="到人（承保 / 券码 / 到检）" />
        </label>
        <label class="ui-field" style="grid-column: span 2">
          <span class="ui-field__label">凭证说明</span>
          <input v-model="form.proof" class="ui-input" placeholder="如：核销回传 2026-11-30" />
        </label>
      </div>
      <div class="pv-note" style="margin-top: 10px"><b>无凭证不得对账、不得进账单。</b>新建后状态为「待提交」，提交供应商回传后才可确认履约；金额与账单计价行的差额会在对账时生成差异。</div>
      <p v-if="err" class="ui-field__error" style="margin-top: 8px">{{ err }}</p>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="createOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitCreate">保存为待提交</button>
      </template>
    </UiModal>

    <!-- 提交供应商 -->
    <UiModal v-model="submitOpen" :title="submitTarget ? `提交供应商 · ${submitTarget.id}` : '提交供应商'" size="lg">
      <template v-if="submitTarget">
        <div class="ui-desc pv-kv pv-kv--2" style="margin-bottom: 10px">
          <div class="ui-desc__item"><div class="ui-desc__label">供应商</div><div class="ui-desc__value">{{ submitTarget.supplier }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">金额</div><div class="ui-desc__value">{{ money0(submitTarget.amount) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">业务线 / 子类型</div><div class="ui-desc__value">{{ submitTarget.line }} · {{ submitTarget.sub }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">关联对象 / 数量</div><div class="ui-desc__value">{{ submitTarget.ref }} · {{ submitTarget.qty }}</div></div>
        </div>
        <div class="pv-note">提交后状态变为「已提交」，等待供应商回传凭证；凭证回填完成后才可确认履约、提交对账。</div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="submitOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="doSubmit">确认提交</button>
      </template>
    </UiModal>

    <!-- 回填凭证 -->
    <UiModal v-model="proofOpen" :title="proofTarget ? `回填凭证 · ${proofTarget.id}` : '回填凭证'" size="lg">
      <template v-if="proofTarget">
        <p class="modal-lead">{{ proofTarget.line }} · {{ proofTarget.sub }} · {{ proofTarget.supplier }} · 关联 {{ proofTarget.ref }}</p>
        <div class="pv-form-grid">
          <label class="ui-field">
            <span class="ui-field__label ui-field__label--required">凭证编号</span>
            <input v-model="proofForm.proofNo" class="ui-input" :placeholder="proofTarget.line === '商业险' ? '批单号 / 保单号' : '回传批次号'" />
          </label>
          <label class="ui-field">
            <span class="ui-field__label ui-field__label--required">完成日期</span>
            <input v-model="proofForm.date" type="date" class="ui-input" />
          </label>
          <label class="ui-field">
            <span class="ui-field__label ui-field__label--required">实际完成数量</span>
            <input v-model="proofForm.qty" class="ui-input" />
          </label>
          <label class="ui-field">
            <span class="ui-field__label ui-field__label--required">凭证类型</span>
            <select v-model="proofForm.proofType" class="ui-select">
              <option v-for="t in proofTypes" :key="t" :value="t">{{ t }}</option>
            </select>
          </label>
        </div>
        <div class="pv-note" style="margin-top: 10px">实际完成少于应完成时，差额不计费，需人工确认后生成负向履约。回填完成后状态变为「已完成」，可提交对账。</div>
      </template>
      <p v-if="err" class="ui-field__error" style="margin-top: 8px">{{ err }}</p>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="proofOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="doProof">保存</button>
      </template>
    </UiModal>

    <!-- 详情 -->
    <UiModal v-model="detailOpen" :title="current ? `凭证详情 ${current.id}` : '凭证详情'" size="lg">
      <template v-if="current">
        <div class="ui-desc pv-kv pv-kv--2">
          <div class="ui-desc__item"><div class="ui-desc__label">业务线 / 子类型</div><div class="ui-desc__value">{{ current.line }} · {{ current.sub }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">项目 / 客户</div><div class="ui-desc__value">{{ current.project }} · {{ clientName(current.project) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">供应商</div><div class="ui-desc__value">{{ current.supplier }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">关联对象</div><div class="ui-desc__value">{{ current.ref }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">数量 / 金额</div><div class="ui-desc__value">{{ current.qty }} · {{ money0(current.amount) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">交付形态</div><div class="ui-desc__value">{{ current.deliver || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">凭证</div><div class="ui-desc__value">{{ current.proof }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value"><UiTag :text="current.state" :type="tagType(current.state)" /></div></div>
          <div v-if="current.doneAt" class="ui-desc__item"><div class="ui-desc__label">完成日期</div><div class="ui-desc__value">{{ current.doneAt }}</div></div>
          <div v-if="current.proofType" class="ui-desc__item"><div class="ui-desc__label">凭证类型</div><div class="ui-desc__value">{{ current.proofType }}</div></div>
        </div>
        <div class="pv-note" style="margin-top: 10px">凭证不齐不得对账：商业险看批单号、弹性看核销回传、健康看到检记录。</div>
      </template>
      <template #footer><button type="button" class="ui-btn ui-btn--default" @click="detailOpen = false">关闭</button></template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import StatStrip from '../components/StatStrip.vue'
import { useWelfareStore } from '@/stores/welfare'
import { LINES, tagType, money0, todayStr } from '../status'
import { toastOk } from '@/utils/toast'

const store = useWelfareStore()
const filters = reactive({ line: '', state: '', customerId: '' })
const applied = reactive({ line: '', state: '', customerId: '' })
const page = ref(1)
const size = ref(10)
const err = ref('')

const clientName = (projectId) => {
  const p = store.projectById(projectId)
  return p ? store.clientById(p.customerId)?.short || '—' : '—'
}
const filtered = computed(() => {
  let list = store.fulfill.slice()
  if (applied.line) list = list.filter((f) => f.line === applied.line)
  if (applied.state) list = list.filter((f) => f.state === applied.state)
  if (applied.customerId) list = list.filter((f) => store.projectById(f.project)?.customerId === applied.customerId)
  return list
})
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

function apply() {
  Object.assign(applied, filters)
  page.value = 1
}
function reset() {
  Object.assign(filters, { line: '', state: '', customerId: '' })
  apply()
}

const statItems = computed(() => {
  const count = (s) => store.fulfill.filter((f) => f.state === s).length
  return [
    { label: '待提交', value: `${count('待提交')}<span style="font-size:12px;font-weight:400"> 单</span>`, tone: 'warn' },
    { label: '已提交待回传', value: `${count('已提交')}<span style="font-size:12px;font-weight:400"> 单</span>`, tone: 'primary' },
    { label: '异常', value: `${count('异常')}<span style="font-size:12px;font-weight:400"> 单</span>`, tone: store.fulfill.some((f) => f.state === '异常') ? 'danger' : '' },
    { label: '已完成', value: `${count('已完成')}<span style="font-size:12px;font-weight:400"> 单</span>`, foot: '可提交对账', tone: 'success' }
  ]
})

/* ---------- 新建 ---------- */
const createOpen = ref(false)
const form = reactive({ line: '商业险', sub: '批单承保', project: '', supplier: '', ref: '', qty: '', amount: 0, deliver: '到人（承保）', proof: '' })
function openCreate() {
  Object.assign(form, {
    line: '商业险',
    sub: '批单承保',
    project: store.projects.find((p) => p.status !== '草稿')?.id || '',
    supplier: store.suppliers.find((s) => s.state === '合作中')?.name || '',
    ref: '',
    qty: '',
    amount: 0,
    deliver: '到人（承保）',
    proof: ''
  })
  err.value = ''
  createOpen.value = true
}
function submitCreate() {
  if (!form.project) { err.value = '请选择项目'; return }
  if (!form.ref.trim()) { err.value = '关联对象必填（保单号 / 批次号 / 名额编号）'; return }
  if (!String(form.qty || '').trim()) { err.value = '数量必填'; return }
  const id = store.addFulfill({
    ...form,
    ref: form.ref.trim(),
    qty: String(form.qty).trim(),
    amount: Number(form.amount) || 0,
    proof: form.proof.trim() || '待回填凭证'
  })
  createOpen.value = false
  toastOk(`凭证 ${id} 已创建（待提交），${money0(form.amount)}`)
}

/* ---------- 提交 ---------- */
const submitOpen = ref(false)
const submitTarget = ref(null)
function openSubmit(f) {
  submitTarget.value = f
  submitOpen.value = true
}
function doSubmit() {
  if (!submitTarget.value) return
  store.applyFulfill(submitTarget.value.id)
  submitOpen.value = false
  toastOk(`${submitTarget.value.id} 已提交 ${submitTarget.value.supplier}`)
}

/* ---------- 回填凭证 ---------- */
const proofOpen = ref(false)
const proofTarget = ref(null)
const proofForm = reactive({ proofNo: '', date: todayStr(), qty: '', proofType: '' })
const proofTypes = computed(() => {
  const line = proofTarget.value?.line
  if (line === '商业险') return ['承保生效通知', '批单', '保全回执']
  if (line === '弹性福利') return ['核销回传', '物流回单']
  if (line === '健康服务') return ['到检记录', '报告回传记录']
  return ['其他凭证']
})
function openProof(f) {
  proofTarget.value = f
  Object.assign(proofForm, {
    proofNo: '',
    date: todayStr(),
    qty: f.qty && f.qty !== '—' ? String(f.qty) : '',
    proofType: proofTypes.value[0] || ''
  })
  err.value = ''
  proofOpen.value = true
}
function doProof() {
  if (!proofTarget.value) return
  if (!proofForm.proofNo.trim()) { err.value = '凭证编号必填'; return }
  if (!proofForm.date) { err.value = '请选择完成日期'; return }
  if (!String(proofForm.qty || '').trim()) { err.value = '请填写实际完成数量'; return }
  if (!proofForm.proofType) { err.value = '请选择凭证类型'; return }
  const ok = store.proofFulfill(proofTarget.value.id, {
    proofNo: proofForm.proofNo.trim(),
    date: proofForm.date,
    qty: String(proofForm.qty).trim(),
    proofType: proofForm.proofType
  })
  if (!ok) { err.value = '请填写凭证编号'; return }
  proofOpen.value = false
  toastOk(`${proofTarget.value.id} 凭证已回填，可提交对账`)
}

const detailOpen = ref(false)
const current = ref(null)
function openDetail(f) {
  current.value = f
  detailOpen.value = true
}
</script>

<style scoped>
.modal-lead {
  margin: 0 0 12px;
  color: #595959;
  font-size: 13px;
}

.pv-note {
  display: block;
  padding: 9px 12px;
  border: 1px dashed #d9d9d9;
  border-radius: 8px;
  background: #fafafa;
  color: #595959;
  font-size: 12px;
  line-height: 1.75;
}
.pv-note b {
  color: #262626;
}
</style>
