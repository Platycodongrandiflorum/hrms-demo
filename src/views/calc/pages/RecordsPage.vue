<template>
  <div>
    <PageHead title="测算记录">
      <button type="button" class="ui-btn ui-btn--primary" @click="goCalc">新建测算</button>
    </PageHead>

    <div class="statline">
      <div class="statline__item"><span class="statline__k">记录总数</span><span class="statline__v">{{ store.records.length }}</span></div>
      <div class="statline__item"><span class="statline__k">涉及城市</span><span class="statline__v">{{ cityCount }}</span></div>
      <div class="statline__item"><span class="statline__k">最近保存</span><span class="statline__v">{{ latestAt || '—' }}</span></div>
    </div>

    <div class="ui-card">
      <div class="ui-card__body">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">测算名称</span>
              <input v-model="draft.keyword" class="ui-input pv-filter__ctrl" placeholder="名称关键词" @keyup.enter="apply" />
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">参保城市</span>
              <div class="pv-filter__ctrl" style="width: 140px">
                <select v-model="draft.city" class="ui-select" @change="apply">
                  <option value="">全部城市</option>
                  <option v-for="(p, k) in store.policies" :key="k" :value="k">{{ p.name }}</option>
                </select>
              </div>
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
          </div>
        </div>
      </div>

      <div class="pv-table-wrap pv-table-wrap--fit">
        <table class="ui-table">
          <thead>
            <tr>
              <th>测算名称</th>
              <th>参保城市</th>
              <th class="cell-num">应发工资</th>
              <th class="cell-num">实发工资</th>
              <th class="cell-num">个税</th>
              <th>保存时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in pageRows" :key="r.id">
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-strong">{{ r.name }}</div>
                  <div class="pv-cell__sub">{{ r.id }}</div>
                </div>
              </td>
              <td>{{ cityName(r.snapshot.city) }}</td>
              <td class="cell-num">{{ money(r.result.gross) }}</td>
              <td class="cell-num pv-strong">{{ money(r.result.net) }}</td>
              <td class="cell-num">{{ money(r.result.tax) }}</td>
              <td class="pv-num">{{ r.at }}</td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link" @click="openView(r)">查看</button>
                  <button type="button" class="ui-btn ui-btn--link" @click="reuse(r)">复用</button>
                  <button type="button" class="ui-btn ui-btn--link" @click="askRemove(r)">删除</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length">
              <td colspan="7"><div class="pv-empty-cell">没有符合条件的测算记录</div></td>
            </tr>
          </tbody>
        </table>
      </div>
      <div style="padding: 0 var(--space-lg) var(--space-md)">
        <UiPager v-model:page="page" :total="filtered.length" :size="10" />
      </div>
    </div>

    <UiModal v-model="viewOpen" :title="'测算详情 · ' + (detail.name || '')" size="lg">
      <div class="calc-kv">
        <div class="calc-kv__k">测算时间</div><div class="calc-kv__v">{{ detail.at }}</div>
        <div class="calc-kv__k">参保城市 / 月份</div><div class="calc-kv__v">{{ cityName(detail.snapshot?.city) }} · 2026 年 {{ detail.snapshot?.month }} 月</div>
        <div class="calc-kv__k">应发工资</div><div class="calc-kv__v">{{ money(detail.result?.gross) }}</div>
        <div class="calc-kv__k">个人社保公积金</div><div class="calc-kv__v">{{ money(detail.result?.personal) }}</div>
        <div class="calc-kv__k">本月个税</div><div class="calc-kv__v">{{ money(detail.result?.tax) }}</div>
        <div class="calc-kv__k calc-kv__row--sum">实发工资</div><div class="calc-kv__v calc-kv__v--strong">{{ money(detail.result?.net) }}</div>
        <div class="calc-kv__k">单位社保公积金</div><div class="calc-kv__v">{{ money(detail.result?.employer) }}</div>
        <div class="calc-kv__k">企业用工成本</div><div class="calc-kv__v">{{ money(detail.result?.cost) }}</div>
        <div class="calc-kv__k">专项附加扣除</div><div class="calc-kv__v">{{ money(detail.snapshot?.special) }} / 月</div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="viewOpen = false">关闭</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="reuse(detail)">复用此方案</button>
      </template>
    </UiModal>

    <UiModal v-model="removeOpen" title="删除测算记录" size="sm">
      <div>确定删除「{{ removeTarget?.name }}」？删除后不可恢复。</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="removeOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--danger" @click="doRemove">删除</button>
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
import { useCalcStore } from '@/stores/calc'
import { money } from '../format.js'
import { toastOk } from '@/utils/toast'

const router = useRouter()
const store = useCalcStore()

const draft = reactive({ keyword: '', city: '' })
const applied = reactive({ ...draft })
const page = ref(1)

const filtered = computed(() => store.records.filter((r) => {
  if (applied.keyword && !r.name.includes(applied.keyword.trim())) return false
  if (applied.city && r.snapshot.city !== applied.city) return false
  return true
}))
const pageRows = computed(() => filtered.value.slice((page.value - 1) * 10, page.value * 10))
const cityCount = computed(() => new Set(store.records.map((r) => r.snapshot.city)).size)
const latestAt = computed(() => (store.records.length ? store.records[0].at : ''))

function cityName(key) {
  return store.policies[key] ? store.policies[key].name : key || '—'
}
function apply() {
  Object.assign(applied, draft)
  page.value = 1
}
function reset() {
  Object.assign(draft, { keyword: '', city: '' })
  apply()
}

const viewOpen = ref(false)
const detail = ref({})
function openView(r) {
  detail.value = r
  viewOpen.value = true
}

function reuse(r) {
  if (!r || !r.snapshot) return
  store.setReuse(r.snapshot)
  viewOpen.value = false
  router.push({ name: 'module-page', params: { module: 'calc', page: '智能算薪计算器' } })
  toastOk('已载入测算方案：' + r.name)
}

function goCalc() {
  router.push({ name: 'module-page', params: { module: 'calc', page: '智能算薪计算器' } })
}

const removeOpen = ref(false)
const removeTarget = ref(null)
function askRemove(r) {
  removeTarget.value = r
  removeOpen.value = true
}
function doRemove() {
  store.removeRecord(removeTarget.value.id)
  removeOpen.value = false
  toastOk('记录已删除')
}
</script>
