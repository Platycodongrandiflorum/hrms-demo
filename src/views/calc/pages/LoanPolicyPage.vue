<template>
  <div>
    <PageHead title="贷款参数" />

    <div class="ui-card" style="margin-bottom: var(--space-md)">
      <div class="ui-card__body">
        <div class="calc-card__head"><span class="calc-card__title">公积金贷款政策 · 全国利率</span></div>
        <div class="calc-grid2">
          <div class="calc-field">
            <span class="calc-field__label">首套 · 5 年（含）以下</span>
            <div class="calc-unit">
              <input v-model="ratesDraft.first.short" class="ui-input" type="number" min="0" max="10" step="0.001" />
              <span>%</span>
            </div>
          </div>
          <div class="calc-field">
            <span class="calc-field__label">首套 · 5 年以上</span>
            <div class="calc-unit">
              <input v-model="ratesDraft.first.long" class="ui-input" type="number" min="0" max="10" step="0.001" />
              <span>%</span>
            </div>
          </div>
          <div class="calc-field">
            <span class="calc-field__label">二套 · 5 年（含）以下</span>
            <div class="calc-unit">
              <input v-model="ratesDraft.second.short" class="ui-input" type="number" min="0" max="10" step="0.001" />
              <span>%</span>
            </div>
          </div>
          <div class="calc-field">
            <span class="calc-field__label">二套 · 5 年以上</span>
            <div class="calc-unit">
              <input v-model="ratesDraft.second.long" class="ui-input" type="number" min="0" max="10" step="0.001" />
              <span>%</span>
            </div>
          </div>
        </div>
        <div style="margin-top: var(--space-sm)">
          <button type="button" class="ui-btn ui-btn--primary" @click="saveRates">保存全国利率</button>
        </div>
      </div>
    </div>

    <div class="ui-card">
      <div class="ui-card__body">
        <div class="calc-card__head"><span class="calc-card__title">城市额度参数</span></div>
        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead>
              <tr>
                <th>城市</th>
                <th class="cell-num">个人上限</th>
                <th class="cell-num">家庭上限</th>
                <th class="cell-num">最低首付</th>
                <th class="cell-num">最长年限</th>
                <th class="cell-num">余额倍数</th>
                <th class="cell-num">房价比例</th>
                <th class="cell-num">缴存系数</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(p, k) in store.loanPolicies" :key="k">
                <td class="pv-strong">{{ p.name }}</td>
                <td class="cell-num">{{ fmt2(p.personalMax) }}</td>
                <td class="cell-num">{{ fmt2(p.familyMax) }}</td>
                <td class="cell-num">{{ p.minDown }}%</td>
                <td class="cell-num">{{ p.maxYears }} 年</td>
                <td class="cell-num">{{ p.balanceMultiplier }} 倍</td>
                <td class="cell-num">{{ p.priceRatio }}%</td>
                <td class="cell-num">{{ p.depositFactor }}</td>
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

    <UiModal v-model="editOpen" :title="'编辑公积金贷款政策 · ' + (editCity ? store.loanPolicies[editCity].name : '')" size="lg">
      <div class="calc-grid2">
        <div class="calc-field">
          <span class="calc-field__label">个人额度上限（元）</span>
          <input v-model="form.personalMax" class="ui-input" type="number" min="0" />
        </div>
        <div class="calc-field">
          <span class="calc-field__label">家庭额度上限（元）</span>
          <input v-model="form.familyMax" class="ui-input" type="number" min="0" />
        </div>
        <div class="calc-field">
          <span class="calc-field__label">最低首付比例（%）</span>
          <input v-model="form.minDown" class="ui-input" type="number" min="0" max="100" />
        </div>
        <div class="calc-field">
          <span class="calc-field__label">最长贷款年限（年）</span>
          <input v-model="form.maxYears" class="ui-input" type="number" min="1" max="30" />
        </div>
        <div class="calc-field">
          <span class="calc-field__label">账户余额倍数</span>
          <input v-model="form.balanceMultiplier" class="ui-input" type="number" min="0" step="1" />
        </div>
        <div class="calc-field">
          <span class="calc-field__label">房价比例（%）</span>
          <input v-model="form.priceRatio" class="ui-input" type="number" min="0" max="100" />
        </div>
        <div class="calc-field">
          <span class="calc-field__label">缴存能力系数</span>
          <input v-model="form.depositFactor" class="ui-input" type="number" min="0" max="1" step="0.01" />
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="editOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="save">保存</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import PageHead from '@/components/ui/PageHead.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { useCalcStore } from '@/stores/calc'
import { num, round2 } from '@/data/calc'
import { fmt2 } from '../format.js'
import { toastOk, toastWarn } from '@/utils/toast'

const store = useCalcStore()

const ratesDraft = reactive(JSON.parse(JSON.stringify(store.loanRates)))
function saveRates() {
  const flat = {
    first: { short: num(ratesDraft.first.short), long: num(ratesDraft.first.long) },
    second: { short: num(ratesDraft.second.short), long: num(ratesDraft.second.long) }
  }
  const bad = Object.values(flat).some((r) => r.short < 0 || r.short > 10 || r.long < 0 || r.long > 10)
  if (bad) { toastWarn('利率应在 0%–10% 之间'); return }
  store.updateLoanRates(flat)
  Object.assign(ratesDraft, flat)
  toastOk('全国利率已保存')
}

const editOpen = ref(false)
const editCity = ref('')
const form = reactive({
  personalMax: '', familyMax: '', minDown: '', maxYears: '',
  balanceMultiplier: '', priceRatio: '', depositFactor: ''
})

function openEdit(key) {
  const p = store.loanPolicies[key]
  editCity.value = key
  Object.assign(form, {
    personalMax: p.personalMax, familyMax: p.familyMax, minDown: p.minDown,
    maxYears: p.maxYears, balanceMultiplier: p.balanceMultiplier,
    priceRatio: p.priceRatio, depositFactor: p.depositFactor
  })
  editOpen.value = true
}

function save() {
  const next = {
    personalMax: num(form.personalMax),
    familyMax: num(form.familyMax),
    minDown: num(form.minDown),
    maxYears: num(form.maxYears),
    balanceMultiplier: num(form.balanceMultiplier),
    priceRatio: num(form.priceRatio),
    depositFactor: num(form.depositFactor)
  }
  if (!(next.personalMax > 0) || !(next.familyMax >= next.personalMax)) { toastWarn('额度上限需大于 0，且家庭上限不低于个人上限'); return }
  if (!(next.minDown >= 0 && next.minDown <= 100)) { toastWarn('最低首付比例需在 0%–100% 之间'); return }
  if (!(next.maxYears >= 1 && next.maxYears <= 30)) { toastWarn('最长年限需在 1–30 年之间'); return }
  if (!(next.balanceMultiplier > 0)) { toastWarn('余额倍数需大于 0'); return }
  if (!(next.priceRatio >= 0 && next.priceRatio <= 100)) { toastWarn('房价比例需在 0%–100% 之间'); return }
  if (!(next.depositFactor >= 0 && next.depositFactor <= 1)) { toastWarn('缴存系数需在 0–1 之间'); return }
  store.updateLoanPolicy(editCity.value, next)
  editOpen.value = false
  toastOk('公积金贷款政策已保存')
}

function resetCity(key) {
  store.resetLoanPolicy(key)
  toastOk('已恢复' + store.loanPolicies[key].name + '默认参数')
}
</script>
