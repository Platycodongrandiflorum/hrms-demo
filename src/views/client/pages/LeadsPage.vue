<template>
  <div>
    <PageHead title="销售线索（客户公海）" />

    <div class="ui-card">
      <div class="ui-card__body" style="padding-bottom: 16px">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">客户名称</span>
              <input v-model="draft.kw" class="ui-input pv-filter__ctrl" placeholder="输入企业名称" @keyup.enter="apply" />
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">行业</span>
              <div class="pv-filter__ctrl">
                <select v-model="draft.industry" class="ui-select" @change="apply">
                  <option value="">全部行业</option>
                  <option v-for="i in INDUSTRIES" :key="i" :value="i">{{ i }}</option>
                </select>
              </div>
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
              <th>企业名称</th>
              <th>行业</th>
              <th>地区</th>
              <th>规模</th>
              <th>需求关键词</th>
              <th>来源渠道</th>
              <th>入库时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="lead in pageRows" :key="lead.id">
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-strong">{{ lead.company }}</div>
                  <div class="pv-cell__sub">需求：{{ lead.keywords.join('、') }}</div>
                </div>
              </td>
              <td>{{ lead.industry }}</td>
              <td>{{ lead.city }}</td>
              <td class="pv-num">{{ lead.scale }}</td>
              <td>
                <span v-for="k in lead.keywords" :key="k" class="ui-tag ui-tag--outline" style="margin: 0 4px 4px 0">{{ k }}</span>
              </td>
              <td>{{ lead.source }}</td>
              <td class="pv-num">{{ lead.entry }}</td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link" @click="take(lead)">捞取</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length">
              <td colspan="8"><div class="pv-empty-cell">没有符合条件的线索</div></td>
            </tr>
          </tbody>
        </table>
      </div>

      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <UiModal v-model="takeOpen" title="捞取线索" :sub="takeTarget.company || ''">
      <div v-if="takeTarget.id">
        <div class="ui-desc">
          <div class="ui-desc__item"><div class="ui-desc__label">行业 / 地区</div><div class="ui-desc__value">{{ takeTarget.industry }}　{{ takeTarget.city }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">规模</div><div class="ui-desc__value">{{ takeTarget.scale }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">来源</div><div class="ui-desc__value">{{ takeTarget.source }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">入库时间</div><div class="ui-desc__value pv-num">{{ takeTarget.entry }}</div></div>
        </div>
        <div class="info-banner" style="margin-top: 16px">捞取后进入商机资源库，状态为待跟进，请及时补充联系人与需求信息。</div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="takeOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="confirmTake">确认捞取</button>
      </template>
    </UiModal>

    <UiModal v-model="dupOpen" title="线索已存在商机" size="lg">
      <div class="ui-alert ui-alert--warning">
        <span class="ui-alert__icon">!</span>
        <span>该企业已在商机资源库中存在，不能重复捞取。请前往「商机资源库」继续跟进。</span>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="dupOpen = false">知道了</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="goOpps">前往商机资源库</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import PageHead from '@/components/ui/PageHead.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { useClientStore } from '@/stores/client'
import { INDUSTRIES } from '@/data/client'
import { pagePath } from '@/data/menu'
import { toastOk, toastErr } from '@/utils/toast'

const store = useClientStore()
const router = useRouter()

const draft = reactive({ kw: '', industry: '' })
const applied = reactive({ kw: '', industry: '' })
const page = ref(1)
const size = ref(10)
const dupOpen = ref(false)
const takeOpen = ref(false)
const takeTarget = ref({})

const filtered = computed(() =>
  store.leads
    .filter((l) => {
      if (applied.kw && !l.company.includes(applied.kw)) return false
      if (applied.industry && l.industry !== applied.industry) return false
      return true
    })
    .slice()
    .sort((a, b) => (a.entry < b.entry ? 1 : a.entry > b.entry ? -1 : 0))
)
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

function apply() {
  applied.kw = draft.kw.trim()
  applied.industry = draft.industry
  page.value = 1
}

function reset() {
  draft.kw = ''
  draft.industry = ''
  apply()
}

function take(lead) {
  const dupOpp = store.opps.some((o) => o.company === lead.company && o.status !== '无效')
  const dupCust = store.customers.some((c) => c.name === lead.company)
  if (dupOpp || dupCust) {
    toastErr('该企业已在商机库或客户列表中，请直接跟进，避免重复建档')
    return
  }
  const holding = store.opps.filter((o) => o.owner === '李静' && o.status !== '无效' && o.status !== '已转客户').length
  if (holding >= 20) {
    toastErr('你已持有 20 条商机，请先跟进或沉淀后再捞取')
    return
  }
  takeTarget.value = lead
  takeOpen.value = true
}
function confirmTake() {
  const lead = takeTarget.value
  if (!lead?.id) return
  const r = store.takeLead(lead.id)
  takeOpen.value = false
  if (!r.ok && r.dup) {
    dupOpen.value = true
    return
  }
  if (r.ok) {
    toastOk(`已捞取「${lead.company}」，可在商机资源库跟进`)
    if (page.value > Math.max(1, Math.ceil(filtered.value.length / size.value))) page.value = 1
  }
}

function goOpps() {
  dupOpen.value = false
  router.push(pagePath('client', '商机资源库'))
}
</script>

<style scoped>
.info-banner {
  padding: 8px 12px;
  border-radius: 6px;
  background: var(--palette-primary-1, #e6f4ff);
  color: var(--palette-primary-7, #0958d9);
  font-size: 12px;
  line-height: 1.6;
}
</style>
