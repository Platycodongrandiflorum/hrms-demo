<template>
  <div>
    <PageHead title="授权点数池">
      <button type="button" class="ui-btn ui-btn--default" @click="toastOk('点数台账导出任务已生成')">导出台账</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="openInbound">点数入库</button>
    </PageHead>

    <div class="ui-card pool-sum">
      <div class="pool-sum__item">
        购入总量<b>{{ num(purchased) }}</b> 人次<span>{{ store.batches.length }} 个批次</span>
      </div>
      <div class="pool-sum__item">已预占<b>{{ num(reserved) }}</b></div>
      <div class="pool-sum__item">已消耗<b>{{ num(used) }}</b><span>占购入 {{ pct(purchased ? used / purchased : 0) }}</span></div>
      <div class="pool-sum__item">
        剩余可用<b>{{ num(left) }}</b><span>含 {{ nearBatches.length }} 批临期 {{ num(nearLeft) }} 人次</span>
      </div>
    </div>

    <div class="tabs-line" style="margin-bottom: 12px">
      <span class="tabs-line__tab" :class="{ 'is-on': tab === 'batch' }" @click="tab = 'batch'">批次台账（{{ store.batches.length }}）</span>
      <span class="tabs-line__tab" :class="{ 'is-on': tab === 'reserve' }" @click="tab = 'reserve'">预占明细（{{ reserveRows.length }}）</span>
    </div>

    <div class="ui-card" style="margin-bottom: 12px">
      <div class="ui-card__body" style="padding-bottom: 12px">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <input v-model="filters.kw" class="ui-input pv-filter__ctrl" style="width: 200px" placeholder="搜索批次 / 采购单号" @keyup.enter="apply" />
            <div class="pv-filter">
              <span class="pv-filter__label">供应商</span>
              <select v-model="filters.vendor" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="apply">
                <option value="">全部</option>
                <option v-for="v in vendors" :key="v" :value="v">{{ v }}</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">量表</span>
              <select v-model="filters.scale" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="apply">
                <option value="">全部</option>
                <option v-for="s in scaleCodes" :key="s" :value="s">{{ s }}</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">状态</span>
              <select v-model="filters.status" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="apply">
                <option value="">全部</option>
                <option>正常</option><option>临期</option><option>停用</option>
              </select>
            </div>
          </div>
          <span class="pv-count">共 {{ tab === 'batch' ? filteredBatches.length : filteredReserves.length }} 条</span>
        </div>
      </div>
    </div>

    <div class="ui-card">
      <template v-if="tab === 'batch'">
        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead>
              <tr>
                <th>批次</th>
                <th>量表</th>
                <th>供应商</th>
                <th class="pv-num">剩余 / 购入</th>
                <th class="pv-num">已占 / 已耗</th>
                <th class="pv-num">采购价</th>
                <th>到期日</th>
                <th>状态</th>
                <th style="text-align: right">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="b in pageBatches" :key="b.id">
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-strong">{{ b.id }}</div>
                    <div class="pv-cell__sub">{{ b.po }}</div>
                  </div>
                </td>
                <td>{{ b.scale }}</td>
                <td>{{ b.vendor }}</td>
                <td class="pv-num">{{ num(b.left) }} / {{ num(b.total) }}</td>
                <td class="pv-num">{{ num(b.reserved) }} / {{ num(b.used) }}</td>
                <td class="pv-num">{{ money0(b.price) }}</td>
                <td>{{ b.due }}</td>
                <td><UiTag :text="b.status" :type="tagType(b.status)" /></td>
                <td>
                  <div class="pv-ops">
                    <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openDetail(b)">明细</button>
                  </div>
                </td>
              </tr>
              <tr v-if="!pageBatches.length"><td colspan="9" class="pv-empty-cell">没有符合条件的批次</td></tr>
            </tbody>
          </table>
        </div>
        <UiPager v-model:page="page" v-model:size="size" :total="filteredBatches.length" />
      </template>

      <template v-else>
        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead>
              <tr>
                <th>批次</th>
                <th>量表</th>
                <th>项目 · 客户</th>
                <th class="pv-num">预占人次</th>
                <th>到期日</th>
                <th>状态</th>
                <th style="text-align: right">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in pageReserves" :key="r.batch + r.project.id">
                <td class="pv-strong">{{ r.batch }}</td>
                <td>{{ r.scale }}</td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main">{{ r.project.id }} · {{ r.project.name }}</div>
                    <div class="pv-cell__sub">{{ r.customer }}</div>
                  </div>
                </td>
                <td class="pv-num">{{ r.qty }}</td>
                <td>{{ r.due }}</td>
                <td><UiTag :text="r.status" :type="tagType(r.status)" /></td>
                <td>
                  <div class="pv-ops">
                    <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openDetail(r.batchObj)">看批次</button>
                  </div>
                </td>
              </tr>
              <tr v-if="!pageReserves.length"><td colspan="7" class="pv-empty-cell">没有符合条件的预占记录</td></tr>
            </tbody>
          </table>
        </div>
        <UiPager v-model:page="rpage" v-model:size="rsize" :total="filteredReserves.length" />
      </template>
    </div>

    <UiModal v-model="detailOpen" :title="current ? `授权批次 ${current.id}` : '授权批次'" size="lg">
      <template v-if="current">
        <div class="ui-desc pv-kv pv-kv--4" style="margin-bottom: 16px">
          <div class="ui-desc__item"><div class="ui-desc__label">量表 / 供应商</div><div class="ui-desc__value">{{ current.scale }} / {{ current.vendor }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">采购单号</div><div class="ui-desc__value">{{ current.po }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">购入 / 剩余</div><div class="ui-desc__value">{{ num(current.total) }} / {{ num(current.left) }} 人次</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">已预占 / 已消耗</div><div class="ui-desc__value">{{ num(current.reserved) }} / {{ num(current.used) }} 人次</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">采购价</div><div class="ui-desc__value">{{ money0(current.price) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">到期日</div><div class="ui-desc__value">{{ current.due }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value"><UiTag :text="current.status" :type="tagType(current.status)" /></div></div>
        </div>
        <p class="sub-title">项目预占</p>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead><tr><th>项目号</th><th>项目</th><th class="pv-num">预占人次</th><th>状态</th></tr></thead>
            <tbody>
              <tr v-for="r in detailReserves" :key="r.project.id + r.batch">
                <td>{{ r.project.id }}</td><td>{{ r.project.name }}</td>
                <td class="pv-num">{{ r.qty }}</td>
                <td><UiTag :text="r.project.status" :type="tagType(r.project.status)" /></td>
              </tr>
              <tr v-if="!detailReserves.length"><td colspan="4" class="pv-empty-cell">暂无项目预占</td></tr>
            </tbody>
          </table>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="toastOk('延期申请已提交')">申请延期</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="detailOpen = false">关闭</button>
      </template>
    </UiModal>

    <UiModal v-model="inboundOpen" title="点数入库" size="lg">
      <div class="pv-form-grid">
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">量表</span>
          <select v-model="form.scale" class="ui-select" @change="syncScale">
            <option v-for="s in activeScales" :key="s.code" :value="s.code">{{ s.code }} · {{ s.name }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">供应商</span>
          <input :value="scaleVendor" class="ui-input" disabled />
        </label>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">入库点数</span>
          <input v-model="form.total" type="number" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">采购单价</span>
          <input v-model="form.price" type="number" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">到期日</span>
          <input v-model="form.due" type="date" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">采购单号</span>
          <input v-model="form.po" class="ui-input" placeholder="留空自动生成" />
        </label>
      </div>
      <p v-if="err" class="ui-field__error" style="margin-top: 8px">{{ err }}</p>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="inboundOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitInbound">入库</button>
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
import { useAssessmentStore } from '@/stores/assessment'
import { tagType, money0, pct, num } from '../status'
import { toastOk } from '@/utils/toast'

const store = useAssessmentStore()
const tab = ref('batch')
const filters = reactive({ kw: '', vendor: '', scale: '', status: '' })
const applied = reactive({ kw: '', vendor: '', scale: '', status: '' })
const page = ref(1)
const size = ref(10)
const rpage = ref(1)
const rsize = ref(10)

const purchased = computed(() => store.batches.reduce((s, b) => s + b.total, 0))
const reserved = computed(() => store.batches.reduce((s, b) => s + b.reserved, 0))
const used = computed(() => store.batches.reduce((s, b) => s + b.used, 0))
const left = computed(() => store.batches.reduce((s, b) => s + b.left, 0))
const nearBatches = computed(() => store.batches.filter((b) => b.status === '临期'))
const nearLeft = computed(() => nearBatches.value.reduce((s, b) => s + b.left, 0))

const vendors = computed(() => [...new Set(store.batches.map((b) => b.vendor))])
const scaleCodes = computed(() => [...new Set(store.batches.map((b) => b.scale))])

function matchBatch(b) {
  if (applied.kw) {
    const k = applied.kw.toLowerCase()
    if (!`${b.id} ${b.po}`.toLowerCase().includes(k)) return false
  }
  if (applied.vendor && b.vendor !== applied.vendor) return false
  if (applied.scale && b.scale !== applied.scale) return false
  if (applied.status && b.status !== applied.status) return false
  return true
}
const filteredBatches = computed(() => store.batches.filter(matchBatch))
const pageBatches = computed(() => filteredBatches.value.slice((page.value - 1) * size.value, page.value * size.value))

const reserveRows = computed(() => {
  const rows = []
  store.projects
    .filter((p) => p.status === '待结算')
    .forEach((p) => {
      ;(p.reserve || []).forEach((r) => {
        const b = store.batches.find((x) => x.id === r.batch)
        rows.push({
          batch: r.batch,
          batchObj: b,
          scale: r.scale,
          qty: r.qty,
          project: p,
          customer: store.customerById(p.customerId)?.short || '—',
          due: b?.due || '—',
          status: b?.status || '—',
          vendor: b?.vendor || '',
          po: b?.po || ''
        })
      })
    })
  return rows
})
const filteredReserves = computed(() =>
  reserveRows.value.filter((r) => {
    if (applied.kw) {
      const k = applied.kw.toLowerCase()
      if (!`${r.batch} ${r.po}`.toLowerCase().includes(k)) return false
    }
    if (applied.vendor && r.vendor !== applied.vendor) return false
    if (applied.scale && r.scale !== applied.scale) return false
    if (applied.status && r.status !== applied.status) return false
    return true
  })
)
const pageReserves = computed(() => filteredReserves.value.slice((rpage.value - 1) * rsize.value, rpage.value * rsize.value))

function apply() {
  Object.assign(applied, filters)
  page.value = 1
  rpage.value = 1
}

const detailOpen = ref(false)
const current = ref(null)
const detailReserves = computed(() => {
  if (!current.value) return []
  const rows = []
  store.projects.forEach((p) => {
    ;(p.reserve || []).forEach((r) => {
      if (r.batch === current.value.id) rows.push({ project: p, qty: r.qty, batch: r.batch })
    })
  })
  return rows
})
function openDetail(b) {
  if (!b) return
  current.value = b
  detailOpen.value = true
}

const inboundOpen = ref(false)
const err = ref('')
const form = reactive({ scale: 'OPQ32r', total: 500, price: 90, due: '', po: '' })
const activeScales = computed(() => store.scales.filter((s) => s.enabled))
const scaleVendor = computed(() => store.scaleByCode(form.scale)?.vendor || '—')
function openInbound() {
  const first = activeScales.value[0]
  Object.assign(form, { scale: first?.code || '', total: 500, price: first?.vendPrice || 0, due: '', po: '' })
  err.value = ''
  inboundOpen.value = true
}
function syncScale() {
  const s = store.scaleByCode(form.scale)
  if (s) form.price = s.vendPrice
}
function submitInbound() {
  if (!Number(form.total)) {
    err.value = '请填写入库点数'
    return
  }
  if (!form.due) {
    err.value = '请选择到期日'
    return
  }
  const id = store.addBatch({ ...form })
  inboundOpen.value = false
  toastOk(`批次 ${id} 已入库`)
  page.value = 1
}
</script>

<style scoped>
.pool-sum {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  padding: 12px 18px;
  margin-bottom: 12px;
}
.pool-sum__item {
  padding: 2px 22px;
  border-right: 1px solid #f0f0f0;
  font-size: 13px;
  color: #595959;
}
.pool-sum__item:first-child {
  padding-left: 0;
}
.pool-sum__item:last-child {
  border-right: 0;
}
.pool-sum__item b {
  margin: 0 5px;
  font-size: 16px;
  color: #262626;
  font-weight: 600;
}
.pool-sum__item span {
  margin-left: 6px;
  font-size: 12px;
  color: #8c8c8c;
}
.pv-count {
  margin-left: auto;
  font-size: 13px;
  color: #8c8c8c;
}
.tabs-line {
  display: flex;
  gap: 26px;
  border-bottom: 1px solid #f0f0f0;
}
.tabs-line__tab {
  font-size: 13px;
  color: #595959;
  padding: 2px 0 9px;
  cursor: pointer;
  border-bottom: 2px solid transparent;
  margin-bottom: -1px;
}
.tabs-line__tab.is-on {
  color: #1677ff;
  font-weight: 600;
  border-bottom-color: #1677ff;
}
.sub-title {
  margin: 0 0 10px;
  font-size: 13px;
  font-weight: 600;
  color: #262626;
}
</style>
