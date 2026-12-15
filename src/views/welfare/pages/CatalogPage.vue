<template>
  <div>
    <PageHead title="福利产品目录">
      <button type="button" class="ui-btn ui-btn--primary" @click="openCreate">{{ tab === '附加服务' ? '＋ 新增附加服务' : '新增目录项' }}</button>
    </PageHead>

    <div class="ui-card">
      <div class="ui-card__body" style="padding-bottom: 0">
        <div class="catalog-tabs">
          <span v-for="t in TABS" :key="t" class="catalog-tab" :class="{ 'is-on': tab === t }" @click="setTab(t)">
            {{ t }}<span v-if="t === '全部'" class="catalog-count">{{ store.catalog.length }}</span>
            <span v-else-if="t === '附加服务'" class="catalog-count">{{ store.addonCatalog.length }}</span>
          </span>
        </div>
      </div>

      <template v-if="tab === '附加服务'">
        <div class="pv-table-wrap" style="margin-top: 4px">
          <table class="ui-table ui-table--wide">
            <thead>
              <tr>
                <th>编码</th>
                <th>服务项</th>
                <th>业务线</th>
                <th>供应商</th>
                <th>计价单位</th>
                <th class="pv-num">对客 / 成本单价</th>
                <th>保障范围</th>
                <th>状态</th>
                <th style="text-align: right">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="a in pageRows" :key="a.id">
                <td class="pv-strong">{{ a.id }}</td>
                <td>{{ a.name }}</td>
                <td><UiTag :text="a.line" type="primary" /></td>
                <td>{{ a.vendor }}</td>
                <td>{{ a.unit }}</td>
                <td class="pv-num">
                  <span class="pv-strong">{{ money0(a.price) }}</span>
                  <span class="pv-muted"> / {{ money0(a.cost) }}</span>
                </td>
                <td>{{ a.scope }}</td>
                <td><UiTag :text="a.state" :type="a.state === '启用' ? 'success' : 'default'" /></td>
                <td>
                  <div class="pv-ops">
                    <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openDetail(a)">详情</button>
                    <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openPrice(a)">改价</button>
                    <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openToggle(a)">{{ a.state === '启用' ? '停用' : '启用' }}</button>
                  </div>
                </td>
              </tr>
              <tr v-if="!pageRows.length"><td colspan="9" class="pv-empty-cell">该分类暂无目录项</td></tr>
            </tbody>
          </table>
        </div>
        <div class="pv-note" style="margin: 10px 16px 14px">附加服务目录的价格是「对客价 / 成本价」双列：附加项选“含在主项目报价”时只用成本列；选“单独收费”时用对客价列。供应商结算价与目录成本价的差额就是附加项毛利。</div>
      </template>

      <template v-else>
        <div class="pv-table-wrap" style="margin-top: 4px">
          <table class="ui-table ui-table--wide">
            <thead>
              <tr>
                <th>编码</th>
                <th>类型</th>
                <th>名称</th>
                <th>供应商</th>
                <th>计价单位</th>
                <th class="pv-num">基准价</th>
                <th>参数 / 可兑换范围</th>
                <th>保障 / 有效期</th>
                <th>状态</th>
                <th style="text-align: right">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="c in pageRows" :key="c.id">
                <td class="pv-strong">{{ c.id }}</td>
                <td><UiTag :text="c.type" type="primary" /></td>
                <td>{{ c.name }}</td>
                <td>{{ c.vendor }}</td>
                <td>{{ c.unit }}</td>
                <td class="pv-num">{{ money0(c.price) }}</td>
                <td>{{ c.param }}</td>
                <td>{{ c.scope }}</td>
                <td><UiTag :text="c.status" :type="c.status === '启用' ? 'success' : 'default'" /></td>
                <td>
                  <div class="pv-ops">
                    <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openDetail(c)">详情</button>
                    <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openPrice(c)">改价</button>
                    <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openToggle(c)">{{ c.status === '启用' ? '停用' : '启用' }}</button>
                  </div>
                </td>
              </tr>
              <tr v-if="!pageRows.length"><td colspan="10" class="pv-empty-cell">该分类暂无目录项</td></tr>
            </tbody>
          </table>
        </div>
        <div class="pv-note" style="margin: 10px 16px 14px">目录是「可选项池」，目录项需在服务方案中被选中并定价，才会出现在福利项目的可执行范围里；改目录价只影响新方案，已立项项目按方案快照执行，不回溯。</div>
      </template>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <!-- 详情 -->
    <UiModal v-model="detailOpen" :title="current ? `目录项 · ${current.id} ${current.name}` : '目录项详情'" size="xl">
      <template v-if="current">
        <div v-if="current.addon" class="ui-desc pv-kv pv-kv--3">
          <div class="ui-desc__item"><div class="ui-desc__label">编码</div><div class="ui-desc__value">{{ current.id }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">服务项</div><div class="ui-desc__value">{{ current.name }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">业务线</div><div class="ui-desc__value">{{ current.line }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">供应商</div><div class="ui-desc__value">{{ current.vendor }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">计价单位</div><div class="ui-desc__value">{{ current.unit }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">对客单价 / 成本单价</div><div class="ui-desc__value">{{ money0(current.price) }} / {{ money0(current.cost) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">保障范围</div><div class="ui-desc__value">{{ current.scope }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value"><UiTag :text="current.state" :type="current.state === '启用' ? 'success' : 'default'" /></div></div>
        </div>
        <div v-else class="ui-desc pv-kv pv-kv--3">
          <div class="ui-desc__item"><div class="ui-desc__label">编码</div><div class="ui-desc__value">{{ current.id }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">类型</div><div class="ui-desc__value">{{ current.type }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">名称</div><div class="ui-desc__value">{{ current.name }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">供应商</div><div class="ui-desc__value">{{ current.vendor }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">计价单位</div><div class="ui-desc__value">{{ current.unit }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">基准价</div><div class="ui-desc__value">{{ money0(current.price) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">参数 / 可兑换范围</div><div class="ui-desc__value">{{ current.param }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">保障 / 有效期</div><div class="ui-desc__value">{{ current.scope }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value"><UiTag :text="current.status" :type="current.status === '启用' ? 'success' : 'default'" /></div></div>
        </div>

        <p class="pv-section__title" style="margin-top: 14px">{{ refs.label }}（{{ refs.count }}）</p>
        <div class="pv-note">{{ refs.text }}</div>
        <div class="pv-note" style="margin-top: 8px">
          <template v-if="current.addon">附加项<b>直接按本目录定价</b>，不经过服务方案；改价后新立项的附加项按新价，已立项的按立项时锁定价。</template>
          <template v-else>目录是「可选项池」，改目录价<b>只影响新方案</b>；已立项项目按方案快照执行，不回溯。</template>
        </div>
      </template>
      <template #footer><button type="button" class="ui-btn ui-btn--default" @click="detailOpen = false">关闭</button></template>
    </UiModal>

    <!-- 改价 -->
    <UiModal v-model="priceOpen" :title="priceTarget ? `调整价格 · ${priceTarget.id} ${priceTarget.name}` : '调整价格'" size="lg">
      <template v-if="priceTarget">
        <div class="pv-form-grid">
          <label class="ui-field">
            <span class="ui-field__label">{{ priceTarget.addon ? '当前对客单价' : '当前基准价' }}</span>
            <input :value="money0(priceTarget.price)" class="ui-input" disabled />
          </label>
          <label class="ui-field">
            <span class="ui-field__label ui-field__label--required">{{ priceTarget.addon ? '新对客单价' : '新基准价' }}</span>
            <input v-model="priceForm.price" type="number" class="ui-input" />
          </label>
          <label v-if="priceTarget.addon" class="ui-field">
            <span class="ui-field__label ui-field__label--required">新成本单价</span>
            <input v-model="priceForm.cost" type="number" class="ui-input" />
          </label>
          <label class="ui-field" :style="!priceTarget.addon ? 'grid-column: span 2' : ''">
            <span class="ui-field__label">生效说明</span>
            <input v-model="priceForm.note" class="ui-input" placeholder="如：2026-12-01 起执行" />
          </label>
        </div>
        <div class="pv-note" style="margin-top: 10px">
          <template v-if="priceTarget.addon">对客价与成本价分开维护：含在主项目报价的附加项只用成本价，单独收费的用对客价；两者差额即附加项毛利。</template>
          <template v-else>改价只影响<b>新方案</b>与<b>新立项项目</b>；已立项项目按快照执行。要改已立项价格，须走方案变更单或新建项目。</template>
        </div>
      </template>
      <p v-if="err" class="ui-field__error" style="margin-top: 8px">{{ err }}</p>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="priceOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitPrice">保存</button>
      </template>
    </UiModal>

    <!-- 新增 -->
    <UiModal v-model="createOpen" :title="form.type === '附加服务' ? '新增附加服务' : '新增目录项'" size="lg">
      <div class="pv-form-grid">
        <label class="ui-field">
          <span class="ui-field__label">类型</span>
          <select v-model="form.type" class="ui-select" :disabled="fromAddonTab">
            <option v-for="t in TABS.slice(1)" :key="t" :value="t">{{ t }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">{{ form.type === '附加服务' ? '业务线' : '供应商' }}</span>
          <select v-if="form.type === '附加服务'" v-model="form.line" class="ui-select">
            <option v-for="l in LINES" :key="l" :value="l">{{ l }}</option>
          </select>
          <select v-else v-model="form.vendor" class="ui-select">
            <option v-for="s in store.suppliers" :key="s.name" :value="s.name">{{ s.name }}</option>
          </select>
        </label>
        <label v-if="form.type === '附加服务'" class="ui-field">
          <span class="ui-field__label">供应商</span>
          <select v-model="form.vendor" class="ui-select">
            <option v-for="s in store.suppliers" :key="s.name" :value="s.name">{{ s.name }}</option>
          </select>
        </label>
        <label class="ui-field" :style="form.type === '附加服务' ? '' : 'grid-column: span 2'">
          <span class="ui-field__label ui-field__label--required">{{ form.type === '附加服务' ? '服务项' : '名称' }}</span>
          <input v-model="form.name" class="ui-input" :placeholder="form.type === '附加服务' ? '如：雇主责任险' : '如：春节坚果礼包'" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">计价单位</span>
          <input v-model="form.unit" class="ui-input" placeholder="人·年 / 人·次 / 人·份" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">{{ form.type === '附加服务' ? '对客单价' : '基准价' }}</span>
          <input v-model="form.price" type="number" class="ui-input" :placeholder="form.type === '附加服务' ? '如：120' : '如：300'" />
        </label>
        <label v-if="form.type === '附加服务'" class="ui-field">
          <span class="ui-field__label ui-field__label--required">成本单价</span>
          <input v-model="form.cost" type="number" class="ui-input" placeholder="如：95" />
        </label>
        <label v-if="form.type !== '附加服务'" class="ui-field" style="grid-column: span 2">
          <span class="ui-field__label">参数 / 可兑换范围</span>
          <input v-model="form.param" class="ui-input" placeholder="如：坚果/干货/糖果" />
        </label>
        <label class="ui-field" :style="form.type === '附加服务' ? 'grid-column: span 2' : 'grid-column: span 2'">
          <span class="ui-field__label">保障 / 有效期{{ form.type === '附加服务' ? '或保障范围' : '' }}</span>
          <input v-model="form.scope" class="ui-input" placeholder="如：兑换期 2027-01-01~02-15" />
        </label>
      </div>
      <div class="pv-note" style="margin-top: 10px">
        <template v-if="form.type === '附加服务'">附加项直接按本目录定价，不经过服务方案；对客价与成本价分开维护，改价后新立项的附加项按新价，已立项的按立项时锁定价。</template>
        <template v-else>目录项需在服务方案中被选中并定价，才会出现在福利项目的可执行范围里。</template>
      </div>
      <p v-if="err" class="ui-field__error" style="margin-top: 8px">{{ err }}</p>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="createOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitCreate">保存</button>
      </template>
    </UiModal>

    <!-- 启停用确认 -->
    <UiModal v-model="toggleOpen" :title="toggleTarget ? `${toggleTarget.off ? '停用' : '启用'}目录项 · ${toggleTarget.name}` : '启停用'" size="lg">
      <template v-if="toggleTarget">
        <div class="ui-desc pv-kv pv-kv--2">
          <div class="ui-desc__item"><div class="ui-desc__label">{{ toggleTarget.refs.label }}</div><div class="ui-desc__value">{{ toggleTarget.refs.count }} 处</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">引用明细</div><div class="ui-desc__value">{{ toggleTarget.refs.text }}</div></div>
        </div>
        <div class="pv-note" style="margin-top: 10px">
          <template v-if="toggleTarget.off">停用后不可再被新方案 / 新附加项选用；<b>已在执行的项目与计划不受影响</b>。</template>
          <template v-else>启用后重新出现在可选项池里。</template>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="toggleOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitToggle">{{ toggleTarget?.off ? '确认停用' : '确认启用' }}</button>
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
import { useWelfareStore } from '@/stores/welfare'
import { LINES, money0 } from '../status'
import { toastOk } from '@/utils/toast'

const store = useWelfareStore()
const TABS = ['全部', '保险产品', '体检套餐', '福利包', '附加服务']
const tab = ref('全部')
const page = ref(1)
const size = ref(20)
const err = ref('')

const addonRows = computed(() =>
  store.addonCatalog.map((a) => ({
    id: a.id, type: '附加服务', addon: true, name: a.name, line: a.line, vendor: a.vendor, unit: a.unit,
    price: a.price, cost: a.cost, scope: a.scope, status: a.state, state: a.state, raw: a
  }))
)
const normalRows = computed(() =>
  store.catalog
    .filter((c) => tab.value === '全部' || c.type === tab.value)
    .map((c) => ({ ...c, addon: false, raw: c }))
)
const filtered = computed(() => (tab.value === '附加服务' ? addonRows.value : normalRows.value))
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

function setTab(t) {
  tab.value = t
  page.value = 1
}

function refsOf(row) {
  if (!row) return { label: '', count: 0, text: '—' }
  if (row.addon) {
    const list = store.projects.filter((p) => p.kind === '附加项' && p.addonId === row.id)
    return {
      label: '引用该附加服务的附加项',
      count: list.length,
      text: list.length ? list.map((p) => `${p.id} ${p.name}`).join('、') : '—'
    }
  }
  const schemes = store.schemes.filter((s) => (s.pkgs || []).some((x) => x.name === row.name))
  return {
    label: '引用该目录项的服务方案',
    count: schemes.length,
    text: schemes.length ? schemes.map((s) => `${s.planId} ${s.ver}`).join('、') : '—'
  }
}

/* ---------- 详情 ---------- */
const detailOpen = ref(false)
const current = ref(null)
const refs = computed(() => refsOf(current.value))
function openDetail(row) {
  current.value = row
  detailOpen.value = true
}

/* ---------- 改价 ---------- */
const priceOpen = ref(false)
const priceTarget = ref(null)
const priceForm = reactive({ price: '', cost: '', note: '' })
function openPrice(row) {
  priceTarget.value = row
  Object.assign(priceForm, { price: row.price, cost: row.cost ?? '', note: '' })
  err.value = ''
  priceOpen.value = true
}
function submitPrice() {
  if (!priceTarget.value) return
  const np = Number(priceForm.price)
  if (!(np > 0)) { err.value = '价格必须大于 0'; return }
  const old = Number(priceTarget.value.price) || 0
  if (priceTarget.value.addon) {
    const nc = Number(priceForm.cost)
    if (!(nc > 0)) { err.value = '成本单价必须大于 0'; return }
    store.updateAddonCatalog(priceTarget.value.id, { price: np, cost: nc })
  } else {
    store.updateCatalog(priceTarget.value.id, { price: np })
  }
  priceOpen.value = false
  toastOk(`${priceTarget.value.id} 价格 ${money0(old)} → ${money0(np)}，${priceTarget.value.addon ? '新立项附加项生效' : '新方案生效'}`)
}

/* ---------- 新增 ---------- */
const createOpen = ref(false)
const fromAddonTab = ref(false)
const form = reactive({ type: '保险产品', line: '商业险', vendor: '', name: '', unit: '人·年', price: '', cost: '', param: '', scope: '' })
function openCreate() {
  const addon = tab.value === '附加服务'
  fromAddonTab.value = addon
  const type = addon ? '附加服务' : (TABS.slice(1, 4).includes(tab.value) ? tab.value : '保险产品')
  const firstVendor = store.suppliers[0]?.name || ''
  Object.assign(form, {
    type,
    line: addon ? '商业险' : '商业险',
    vendor: firstVendor,
    name: '',
    unit: addon ? '人·年' : (type === '体检套餐' ? '人·次' : type === '福利包' ? '人·份' : '人·年'),
    price: '',
    cost: '',
    param: '',
    scope: ''
  })
  err.value = ''
  createOpen.value = true
}
function submitCreate() {
  if (!form.type) { err.value = '请选择类型'; return }
  if (!form.name.trim()) { err.value = form.type === '附加服务' ? '请填写服务项名称' : '请填写名称'; return }
  const price = Number(form.price)
  if (!(price > 0)) { err.value = form.type === '附加服务' ? '对客单价必须大于 0' : '基准价必须大于 0'; return }
  if (form.type === '附加服务') {
    if (!form.vendor) { err.value = '请选择供应商'; return }
    const cost = Number(form.cost)
    if (!(cost > 0)) { err.value = '成本单价必须大于 0'; return }
    if (!form.scope.trim()) { err.value = '请填写保障范围'; return }
    const id = store.addAddonCatalog({
      name: form.name.trim(),
      line: form.line,
      vendor: form.vendor,
      unit: form.unit.trim() || '人·年',
      price,
      cost,
      scope: form.scope.trim()
    })
    createOpen.value = false
    toastOk(`附加服务「${form.name.trim()}」已创建（${id}）`)
    return
  }
  const id = store.addCatalog({
    type: form.type,
    name: form.name.trim(),
    vendor: form.vendor || '—',
    unit: form.unit.trim() || '人·年',
    price,
    param: form.param.trim(),
    scope: form.scope.trim()
  })
  createOpen.value = false
  toastOk(`目录项「${form.name.trim()}」已创建（${id}），可在服务方案中引用`)
}

/* ---------- 启停用 ---------- */
const toggleOpen = ref(false)
const toggleTarget = ref(null)
function openToggle(row) {
  const off = row.addon ? row.state === '启用' : row.status === '启用'
  toggleTarget.value = { id: row.id, addon: row.addon, name: row.name, off, refs: refsOf(row) }
  toggleOpen.value = true
}
function submitToggle() {
  const t = toggleTarget.value
  if (!t) return
  if (t.addon) store.toggleAddonCatalog(t.id)
  else store.toggleCatalog(t.id)
  toggleOpen.value = false
  toastOk(`目录项「${t.name}」已${t.off ? '停用' : '启用'}`)
}
</script>

<style scoped>
.catalog-tabs {
  display: flex;
  gap: 26px;
  border-bottom: 1px solid #f0f0f0;
  margin-bottom: 2px;
  flex-wrap: wrap;
}
.catalog-tab {
  font-size: 13px;
  color: #595959;
  padding: 8px 0 12px;
  cursor: pointer;
  border-bottom: 2px solid transparent;
  margin-bottom: -1px;
}
.catalog-tab.is-on {
  color: #1677ff;
  font-weight: 600;
  border-bottom-color: #1677ff;
}
.catalog-count {
  margin-left: 4px;
  color: #8c8c8c;
  font-weight: 400;
}
.pv-muted {
  color: #8c8c8c;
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
