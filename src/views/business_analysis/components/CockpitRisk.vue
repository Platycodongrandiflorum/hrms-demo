<template>
  <div>
    <div class="statline">
      <div class="statline__item">
        <span class="statline__k">高风险</span>
        <span class="statline__v statline__v--danger">{{ highCount }}</span>
      </div>
      <div class="statline__item">
        <span class="statline__k">中风险</span>
        <span class="statline__v statline__v--warn">{{ midCount }}</span>
      </div>
      <div class="statline__item">
        <span class="statline__k">涉及金额</span>
        <span class="statline__v">{{ moneySC(totalAmount) }}</span>
      </div>
    </div>

    <div class="table-card" style="margin-top: 0">
      <div class="ui-card__body">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">类别</span>
              <div class="pv-filter__ctrl" style="width: 120px">
                <select v-model="filterCat" class="ui-select">
                  <option value="">全部类别</option>
                  <option value="钱">钱</option>
                  <option value="账">账</option>
                  <option value="项目">项目</option>
                </select>
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">等级</span>
              <div class="pv-filter__ctrl" style="width: 120px">
                <select v-model="filterLevel" class="ui-select">
                  <option value="">全部等级</option>
                  <option value="高">高</option>
                  <option value="中">中</option>
                </select>
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">对象</span>
              <input v-model="keyword" class="ui-input pv-filter__ctrl" placeholder="客户 / 供应商 / 项目" />
            </div>
            <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
          </div>
        </div>
      </div>
      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>类别</th>
              <th>等级</th>
              <th>类型</th>
              <th>对象</th>
              <th>说明</th>
              <th class="cell-num">金额</th>
              <th>提示</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in pageRows" :key="item.id">
              <td><span class="ui-tag ui-tag--outline">{{ item.cat }}</span></td>
              <td><UiTag :text="item.level" :type="item.level === '高' ? 'error' : 'warning'" /></td>
              <td>{{ item.type }}</td>
              <td class="pv-strong">{{ item.target }}</td>
              <td>{{ item.detail }}</td>
              <td class="cell-num">{{ moneySC(item.amount) }}</td>
              <td>{{ item.extra }}</td>
              <td>
                <button
                  v-if="item.projectId"
                  type="button"
                  class="ui-btn ui-btn--link"
                  @click="$emit('open-project', item.projectId)"
                >查看项目</button>
                <span v-else class="muted">—</span>
              </td>
            </tr>
            <tr v-if="!pageRows.length">
              <td colspan="8"><div class="pv-empty-cell">没有符合条件的风险项</div></td>
            </tr>
          </tbody>
        </table>
      </div>
      <div style="padding: 0 var(--space-lg) var(--space-md)">
        <UiPager v-model:page="page" :total="filtered.length" :size="10" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import { moneySC, round2 } from '../format.js'

const props = defineProps({ data: { type: Object, required: true } })
defineEmits(['open-project'])

const today = new Date('2026-12-14')
function daysBetween(a) {
  const d1 = new Date(a.replace(/-/g, '/'))
  return Math.max(0, Math.round((today - d1) / 86400000))
}

const filterCat = ref('')
const filterLevel = ref('')
const keyword = ref('')
const page = ref(1)

const items = computed(() => {
  const out = []
  const overdue = [
    { billNo: 'AR-202609-004', customer: '明德医疗器械有限公司', amount: 86400, due: '2026-10-15' },
    { billNo: 'ST-2026-0006', customer: '星辰文化传媒有限公司', amount: 36000, due: '2026-10-25' },
    { billNo: 'TS-AS-2026-0002', customer: '星辰文化传媒有限公司', amount: 38600, due: '2026-11-10' }
  ]
  overdue.forEach((o, i) => {
    const days = daysBetween(o.due)
    out.push({
      id: 'ov' + i, cat: '钱', level: days > 30 ? '高' : '中', type: '应收逾期',
      target: o.customer, detail: `${o.billNo} · 到期 ${o.due}`, amount: o.amount,
      days, extra: `逾期 ${days} 天`
    })
  })
  out.push({
    id: 'pay1', cat: '钱', level: '中', type: '应付到期未付', target: '平安养老',
    detail: 'SP-202610-002 · 到期 2026-12-08，差异 −450 未清', amount: 17100, extra: '差异中禁止付款'
  })
  out.push({
    id: 'pay2', cat: '账', level: '高', type: '差异挂账超期', target: '美年大健康',
    detail: 'SP-202610-003 · 10-31 对账，爽约 1 人差异未回复', amount: 3150, extra: '已挂 20 天'
  })
  out.push({
    id: 'pre1', cat: '账', level: '中', type: '预付待核销', target: '上海弹性福利网络科技有限公司',
    detail: 'SP-202610-004 · 福利积分商城，剩余 4 份未核销', amount: 1200, extra: '2027-09-24 到期'
  })
  props.data.pls.filter((p) => p.flag).forEach((p, i) => {
    out.push({
      id: 'pl' + i, cat: '项目', level: p.flag.tone === 'danger' ? '高' : '中',
      type: p.flag.text, target: p.name,
      detail: `${p.projectId} · ${p.customer}`,
      amount: round2(Math.abs(p.fullCost)), extra: p.status, projectId: p.projectId
    })
  })
  return out
})

const filtered = computed(() => items.value.filter((x) => {
  if (filterCat.value && x.cat !== filterCat.value) return false
  if (filterLevel.value && x.level !== filterLevel.value) return false
  if (keyword.value && !(`${x.target}${x.detail}`).includes(keyword.value.trim())) return false
  return true
}))

const highCount = computed(() => filtered.value.filter((x) => x.level === '高').length)
const midCount = computed(() => filtered.value.filter((x) => x.level === '中').length)
const totalAmount = computed(() => round2(filtered.value.reduce((s, x) => s + x.amount, 0)))

const pageRows = computed(() => filtered.value.slice((page.value - 1) * 10, page.value * 10))
watch([filterCat, filterLevel, keyword], () => { page.value = 1 })
watch(filtered, () => {
  const maxPage = Math.max(1, Math.ceil(filtered.value.length / 10))
  if (page.value > maxPage) page.value = maxPage
})

function reset() {
  filterCat.value = ''
  filterLevel.value = ''
  keyword.value = ''
}
</script>
