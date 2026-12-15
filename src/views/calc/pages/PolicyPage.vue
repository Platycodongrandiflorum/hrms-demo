<template>
  <div>
    <PageHead title="算薪参数" />

    <div class="ui-card" style="margin-bottom: var(--space-md)">
      <div class="ui-card__body">
        <div class="calc-card__head"><span class="calc-card__title">个税基础参数</span></div>
        <div class="calc-grid2">
          <div class="calc-field">
            <span class="calc-field__label">工资薪金减除费用（元/月）</span>
            <div class="calc-inline">
              <input v-model="thresholdDraft" class="ui-input" type="number" min="0" step="0.01" />
              <button type="button" class="ui-btn ui-btn--default" @click="saveThreshold">保存</button>
            </div>
          </div>
          <div class="calc-field">
            <span class="calc-field__label">综合所得税率表</span>
            <span class="calc-field__hint">七级超额累进，详见「计算规则总览」</span>
          </div>
        </div>
      </div>
    </div>

    <div class="ui-card">
      <div class="ui-card__body">
        <div class="calc-card__head"><span class="calc-card__title">城市缴费参数</span></div>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead>
              <tr>
                <th>城市</th>
                <th class="cell-num">社保基数下限</th>
                <th class="cell-num">社保基数上限</th>
                <th class="cell-num">公积金基数下限</th>
                <th class="cell-num">公积金基数上限</th>
                <th class="cell-num">个人合计费率</th>
                <th class="cell-num">单位合计费率</th>
                <th>参数更新</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(p, k) in store.policies" :key="k">
                <td class="pv-strong">{{ p.name }}</td>
                <td class="cell-num">{{ fmt2(p.siMin) }}</td>
                <td class="cell-num">{{ fmt2(p.siMax) }}</td>
                <td class="cell-num">{{ fmt2(p.hfMin) }}</td>
                <td class="cell-num">{{ fmt2(p.hfMax) }}</td>
                <td class="cell-num">{{ pct(summary(p.rates).p) }}</td>
                <td class="cell-num">{{ pct(summary(p.rates).e) }}</td>
                <td class="pv-num">{{ p.updated }}</td>
                <td>
                  <div class="pv-ops">
                    <button type="button" class="ui-btn ui-btn--link" @click="openEdit(k)">编辑</button>
                    <button type="button" class="ui-btn ui-btn--link" @click="resetCity(k)">恢复默认</button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <UiModal v-model="editOpen" :title="'编辑城市参数 · ' + (editCity ? store.policies[editCity].name : '')" size="lg">
      <div class="calc-grid2">
        <div class="calc-field">
          <span class="calc-field__label">社保基数下限</span>
          <input v-model="form.siMin" class="ui-input" type="number" min="0" />
        </div>
        <div class="calc-field">
          <span class="calc-field__label">社保基数上限</span>
          <input v-model="form.siMax" class="ui-input" type="number" min="0" />
        </div>
        <div class="calc-field">
          <span class="calc-field__label">公积金基数下限</span>
          <input v-model="form.hfMin" class="ui-input" type="number" min="0" />
        </div>
        <div class="calc-field">
          <span class="calc-field__label">公积金基数上限</span>
          <input v-model="form.hfMax" class="ui-input" type="number" min="0" />
        </div>
      </div>

      <div class="calc-subtitle">个人缴纳比例</div>
      <div class="calc-grid3">
        <div v-for="f in personRates" :key="f.path" class="calc-field">
          <span class="calc-field__label">{{ f.label }}</span>
          <div class="calc-unit">
            <input :value="rateOf(f)" class="ui-input" type="number" min="0" max="100" step="0.01" @input="setRateOf(f, $event.target.value)" />
            <span>%</span>
          </div>
        </div>
      </div>
      <div class="calc-subtitle">单位缴纳比例</div>
      <div class="calc-grid3">
        <div v-for="f in employerRates" :key="f.path" class="calc-field">
          <span class="calc-field__label">{{ f.label }}</span>
          <div class="calc-unit">
            <input :value="rateOf(f)" class="ui-input" type="number" min="0" max="100" step="0.01" @input="setRateOf(f, $event.target.value)" />
            <span>%</span>
          </div>
        </div>
      </div>

      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="editOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="save">保存参数</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import PageHead from '@/components/ui/PageHead.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { useCalcStore } from '@/stores/calc'
import { RATE_FIELDS, rateSummary, round2, num } from '@/data/calc'
import { fmt2, pct } from '../format.js'
import { toastOk, toastWarn } from '@/utils/toast'

const store = useCalcStore()
const personRates = RATE_FIELDS.filter((f) => f.who === '个人')
const employerRates = RATE_FIELDS.filter((f) => f.who === '单位')
const summary = rateSummary

const thresholdDraft = ref(String(store.threshold))
function saveThreshold() {
  const v = num(thresholdDraft.value)
  if (!(v > 0)) { toastWarn('起征点需大于 0'); return }
  store.setThreshold(round2(v))
  thresholdDraft.value = String(round2(v))
  toastOk('个税起征点已保存')
}

const editOpen = ref(false)
const editCity = ref('')
const form = reactive({
  siMin: '', siMax: '', hfMin: '', hfMax: '',
  rates: { p: {}, e: {} }
})

function rateOf(f) {
  const [who, key] = f.path.split('.')
  return form.rates[who][key]
}
function setRateOf(f, val) {
  const [who, key] = f.path.split('.')
  form.rates[who][key] = val
}
function openEdit(key) {
  const p = store.policies[key]
  editCity.value = key
  form.siMin = p.siMin
  form.siMax = p.siMax
  form.hfMin = p.hfMin
  form.hfMax = p.hfMax
  form.rates = JSON.parse(JSON.stringify(p.rates))
  editOpen.value = true
}

function save() {
  const siMin = num(form.siMin)
  const siMax = num(form.siMax)
  const hfMin = num(form.hfMin)
  const hfMax = num(form.hfMax)
  if (!(siMin > 0) || !(siMax > 0) || !(hfMin > 0) || !(hfMax > 0)) { toastWarn('基数上下限需大于 0'); return }
  if (siMin >= siMax) { toastWarn('社保基数下限需小于上限'); return }
  if (hfMin >= hfMax) { toastWarn('公积金基数下限需小于上限'); return }
  const bad = RATE_FIELDS.some((f) => {
    const v = num(rateOf(f))
    return v < 0 || v > 100
  })
  if (bad) { toastWarn('缴费比例应在 0%–100% 之间'); return }
  const rates = JSON.parse(JSON.stringify(form.rates))
  RATE_FIELDS.forEach((f) => {
    const [who, key] = f.path.split('.')
    rates[who][key] = num(rates[who][key])
  })
  store.updatePolicy(editCity.value, { siMin, siMax, hfMin, hfMax, rates })
  editOpen.value = false
  toastOk('城市参数已保存')
}

function resetCity(key) {
  store.resetPolicy(key)
  toastOk('已恢复' + store.policies[key].name + '默认参数')
}
</script>
