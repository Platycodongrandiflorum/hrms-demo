<template>
  <div>
    <PageHead title="招聘进度">
      <button type="button" class="ui-btn ui-btn--default" @click="toastInfo('进度报表已导出')">导出进度报表</button>
    </PageHead>

    <div class="pv-sum progress-sum" style="margin-bottom: 12px">
      <div class="pv-sum__item"><div class="pv-sum__num">{{ active.length }}</div><div class="pv-sum__label">在交付项目 · 已满足 {{ delivered }} 个 · 逾期 {{ over }} 个</div></div>
      <div class="pv-sum__item"><div class="pv-sum__num">{{ head }} / {{ onb }}</div><div class="pv-sum__label">需求 / 到岗 · 缺口 {{ gap }} 人 · 交付率 {{ pct(onb, head) }}%</div></div>
      <div class="pv-sum__item"><div class="pv-sum__num">{{ onTime }}%</div><div class="pv-sum__label">按期交付率 · 临期 {{ warn }} 个</div></div>
      <div class="pv-sum__item"><div class="pv-sum__num">{{ slaOk }} / {{ active.length }}</div><div class="pv-sum__label">SLA 达标 · 首批推荐时效</div></div>
      <div class="pv-sum__item"><div class="pv-sum__num">{{ aliveGuarantee }} / {{ store.guarantees.length }}</div><div class="pv-sum__label">保证期内存活 · 替换 {{ replacing }} 人</div></div>
    </div>

    <div class="dash">
      <div class="detail-card">
        <div class="detail-card__head">交付漏斗（进行中项目）</div>
        <div class="detail-card__body">
          <div class="funnel">
            <div v-for="f in allFunnel" :key="f.label" class="funnel__row">
              <span class="funnel__label">{{ f.label }}</span>
              <div class="funnel__track"><div class="funnel__bar" :style="{ width: f.width + '%' }"></div></div>
              <span class="funnel__value pv-num">{{ f.value }}</span>
            </div>
          </div>
          <div class="dash__note">
            简历 → 初筛 {{ pct(fAll.screened, fAll.arrived) }}%，推荐 → 面试 {{ pct(fAll.interviewed, fAll.referred) }}%，面试 → 到岗 {{ pct(fAll.onboarded, fAll.interviewed) }}%。累计淘汰：初筛 {{ fAll.screenFail }} 份、面试 {{ fAll.ivFail }} 人。
          </div>
        </div>
      </div>
      <div class="detail-card">
        <div class="detail-card__head">按周到岗</div>
        <div class="detail-card__body">
          <div class="week-bars">
            <div v-for="w in weeks" :key="w.l" class="week-bar">
              <div class="week-bar__track">
                <div class="week-bar__col" :style="{ height: Math.round((w.v / weekMax) * 100) + '%' }"><span>{{ w.v }}</span></div>
              </div>
              <div class="week-bar__label">{{ w.l }}</div>
            </div>
          </div>
          <div class="dash__note">近 5 周累计到岗 {{ weekTotal }} 人次（含派驻分批到岗）</div>
        </div>
      </div>
    </div>

    <div class="ui-card" style="margin-top: 12px">
      <div class="ui-card__body" style="padding-bottom: 16px">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">关键词</span>
              <input v-model="draft.kw" class="ui-input pv-filter__ctrl" placeholder="客户 / 项目 / 负责人" @keyup.enter="apply" />
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">风险</span>
              <div class="pv-filter__ctrl">
                <select v-model="draft.risk" class="ui-select" @change="apply">
                  <option value="">全部风险</option>
                  <option value="over">逾期</option>
                  <option value="warn">临期</option>
                  <option value="ok">正常</option>
                  <option value="done">已满足</option>
                </select>
              </div>
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
          </div>
          <span class="ui-text--tertiary">逾期 {{ over }} 个 · 临期 {{ warn }} 个</span>
        </div>
      </div>

      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>客户 / 项目 · 来源</th>
              <th>人数 / 到岗</th>
              <th>简历（筛过 / 淘汰）</th>
              <th>面试（待 / 过 / 汰）</th>
              <th>交付率</th>
              <th>预计交付日 / 风险</th>
              <th>负责人</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in pageRows" :key="p.id">
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">
                    {{ custShort(store, p.customerId) }}
                    <UiTag :text="p.source" :type="p.source === '招聘委托' ? 'primary' : 'default'" />
                  </div>
                  <div class="pv-cell__sub pv-num">{{ p.id }} · {{ p.name }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-num">{{ p.headcount }}</div>
                  <div class="pv-cell__sub pv-num">到岗 {{ store.onbOf(p.id) }} · 缺口 {{ store.gapOf(p) }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-num">{{ funOf(p.id).arrived }}</div>
                  <div class="pv-cell__sub pv-num">筛过 {{ funOf(p.id).screened }} · 淘汰 {{ funOf(p.id).screenFail }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-num">{{ funOf(p.id).interviewed }}</div>
                  <div class="pv-cell__sub pv-num">待 {{ funOf(p.id).ivPending }} · 过 {{ funOf(p.id).ivPass }} · 汰 {{ funOf(p.id).ivFail }}</div>
                </div>
              </td>
              <td style="min-width: 110px">
                <div class="rate-cell">
                  <div class="ui-progress" :class="{ 'ui-progress--success': store.rateOf(p) >= 100 }"><div class="ui-progress__bar" :style="{ width: Math.min(100, store.rateOf(p)) + '%' }"></div></div>
                  <span class="pv-num">{{ store.rateOf(p) }}%</span>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-num">{{ p.expected || '—' }}</div>
                  <div class="pv-cell__sub"><UiTag :text="store.riskOf(p).label" :type="riskType(store.riskOf(p).key)" /></div>
                </div>
              </td>
              <td>{{ p.owner }}</td>
              <td><button type="button" class="ui-btn ui-btn--link" @click="openFunnel(p)">看漏斗</button></td>
            </tr>
            <tr v-if="!pageRows.length"><td colspan="8"><div class="pv-empty-cell">没有符合条件的项目</div></td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <UiModal v-model="funnelOpen" :title="`项目漏斗 · ${target.name || ''}`" size="lg">
      <div class="ui-desc">
        <div class="ui-desc__item"><div class="ui-desc__label">项目编号</div><div class="ui-desc__value pv-num">{{ target.id }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">客户</div><div class="ui-desc__value">{{ custName(store, target.customerId) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">需求 / 到岗</div><div class="ui-desc__value pv-num">{{ target.headcount }} / {{ store.onbOf(target.id) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">预计交付日</div><div class="ui-desc__value pv-num">{{ target.expected || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">交付率</div><div class="ui-desc__value pv-num">{{ store.rateOf(target) }}%</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">风险</div><div class="ui-desc__value"><UiTag :text="store.riskOf(target).label" :type="riskType(store.riskOf(target).key)" /></div></div>
      </div>
      <div class="pv-section" style="margin-top: 16px">
        <div class="pv-section__title">漏斗明细</div>
        <div class="funnel">
          <div v-for="f in targetFunnel" :key="f.label" class="funnel__row">
            <span class="funnel__label">{{ f.label }}</span>
            <div class="funnel__track"><div class="funnel__bar" :style="{ width: f.width + '%' }"></div></div>
            <span class="funnel__value pv-num">{{ f.value }}</span>
          </div>
        </div>
      </div>
      <div class="pv-section" style="margin-top: 16px">
        <div class="pv-section__title">职位推进</div>
        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead><tr><th>职位</th><th>需求</th><th>简历</th><th>已推荐</th><th>已面试</th><th>Offer</th><th>到岗</th></tr></thead>
            <tbody>
              <tr v-for="x in store.positionsOf(target.id)" :key="x.id">
                <td>{{ x.name }}<div class="pv-cell__sub pv-num">{{ x.id }}</div></td>
                <td class="pv-num">{{ x.headcount }}</td>
                <td class="pv-num">{{ x.arrived }}</td>
                <td class="pv-num">{{ x.referred }}</td>
                <td class="pv-num">{{ x.interviewed }}</td>
                <td class="pv-num">{{ x.offers }}</td>
                <td class="pv-num">{{ x.onboarded }}</td>
              </tr>
              <tr v-if="!store.positionsOf(target.id).length"><td colspan="7"><div class="pv-empty-cell">暂无职位</div></td></tr>
            </tbody>
          </table>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="funnelOpen = false">关闭</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="goProject">查看项目主档</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { useRecruitStore } from '@/stores/recruit'
import { toastInfo } from '@/utils/toast'
import { tagOf } from '../tag'
import { custName, custShort, pct, riskType } from '../util'

const store = useRecruitStore()
const router = useRouter()
const draft = reactive({ kw: '', risk: '' })
const applied = reactive({ kw: '', risk: '' })
const page = ref(1)
const size = ref(10)
const funnelOpen = ref(false)
const target = ref({})

const active = computed(() => store.projects.filter((p) => p.status !== '已终止' && p.status !== '草稿'))
const head = computed(() => active.value.reduce((s, p) => s + Number(p.headcount || 0), 0))
const onb = computed(() => active.value.reduce((s, p) => s + store.onbOf(p.id), 0))
const gap = computed(() => Math.max(0, head.value - onb.value))
const over = computed(() => active.value.filter((p) => store.riskOf(p).key === 'over').length)
const warn = computed(() => active.value.filter((p) => store.riskOf(p).key === 'warn').length)
const delivered = computed(() => active.value.filter((p) => store.gapOf(p) <= 0).length)
const onTime = computed(() => (active.value.length ? Math.round((delivered.value / active.value.length) * 100) : 0))
const slaOk = computed(() => {
  const now = Date.now()
  return active.value.filter((p) => {
    const created = p.created ? Date.parse(String(p.created).replace(/-/g, '/')) : now
    return (now - created) / 86400000 <= Number(p.sla || 0) + 30 || store.gapOf(p) <= 0
  }).length
})
const aliveGuarantee = computed(() => store.guarantees.filter((g) => g.status !== '已过保').length)
const replacing = computed(() => store.guarantees.filter((g) => g.status === '替换中').length)
const fAll = computed(() => {
  const out = { arrived: 0, screened: 0, screenFail: 0, referred: 0, ivPending: 0, ivPass: 0, ivFail: 0, interviewed: 0, offers: 0, onboarded: 0 }
  active.value.forEach((p) => {
    const f = store.funnelOf(p.id)
    Object.keys(out).forEach((k) => (out[k] += Number(f[k] || 0)))
  })
  return out
})
const allFunnel = computed(() => funnelList(fAll.value))
const weeks = computed(() => store.weeklyOnboards())
const weekMax = 40
const weekTotal = computed(() => weeks.value.reduce((s, w) => s + w.v, 0))

const filtered = computed(() =>
  active.value.filter((p) => {
    const rk = store.riskOf(p).key
    if (applied.risk && rk !== applied.risk) return false
    if (applied.kw && ![p.id, p.name, p.owner, custName(store, p.customerId)].join(' ').includes(applied.kw)) return false
    return true
  })
)
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))
const targetFunnel = computed(() => funnelList(store.funnelOf(target.value.id)))

function funOf(id) {
  return store.funnelOf(id)
}
function funnelList(f) {
  const max = Math.max(1, f.arrived || 0)
  const rows = [
    { label: '收到简历', value: f.arrived || 0 },
    { label: '初筛通过', value: f.screened || 0 },
    { label: '已推荐', value: f.referred || 0 },
    { label: '已面试', value: f.interviewed || 0 },
    { label: 'Offer', value: f.offers || 0 },
    { label: '已到岗', value: f.onboarded || 0 }
  ]
  return rows.map((r) => ({ ...r, width: Math.round((r.value / max) * 100) }))
}
function apply() {
  Object.assign(applied, draft)
  page.value = 1
}
function reset() {
  Object.assign(draft, { kw: '', risk: '' })
  apply()
}
function openFunnel(p) {
  target.value = p
  funnelOpen.value = true
}
function goProject() {
  funnelOpen.value = false
  router.push({ name: 'module-page', params: { module: 'recruit', page: '招聘项目' } })
}
</script>

<style scoped>
.pv-sum.progress-sum {
  grid-template-columns: repeat(5, minmax(0, 1fr));
}
.dash {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 12px;
}
.detail-card {
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  overflow: hidden;
}
.detail-card__head {
  padding: 12px 16px;
  font-weight: 600;
  border-bottom: 1px solid var(--border);
}
.detail-card__body {
  padding: 16px;
}
.funnel {
  display: flex;
  flex-direction: column;
  gap: 8px;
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
.dash__note {
  margin-top: 12px;
  font-size: var(--font-size-xs);
  color: var(--muted-foreground);
  line-height: 1.6;
}
.week-bars {
  display: flex;
  align-items: flex-end;
  gap: 18px;
  height: 160px;
  padding-top: 16px;
}
.week-bar {
  flex: 1;
  display: flex;
  flex-direction: column;
  height: 100%;
}
.week-bar__track {
  flex: 1;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}
.week-bar__col {
  width: 100%;
  max-width: 48px;
  border-radius: 6px 6px 0 0;
  background: var(--palette-primary-4);
  position: relative;
}
.week-bar__col span {
  position: absolute;
  top: -18px;
  left: 50%;
  transform: translateX(-50%);
  font-size: var(--font-size-xs);
  color: var(--muted-foreground);
  font-variant-numeric: tabular-nums;
}
.week-bar__label {
  text-align: center;
  font-size: var(--font-size-xs);
  color: var(--muted-foreground);
  margin-top: 6px;
}
.rate-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}
.rate-cell .ui-progress {
  flex: 1;
}
@media (max-width: 1200px) {
  .pv-sum.progress-sum {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .dash {
    grid-template-columns: minmax(0, 1fr);
  }
}
@media (max-width: 900px) {
  .pv-sum.progress-sum {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
