<template>
  <div>
    <PageHead title="智能算薪计算器">
      <button type="button" class="ui-btn ui-btn--default" @click="goRules">计算规则</button>
      <button type="button" class="ui-btn ui-btn--default" @click="printResult">打印</button>
      <button type="button" class="ui-btn ui-btn--default" @click="copyResult">复制结果</button>
      <button type="button" class="ui-btn ui-btn--default" @click="exportResult">导出测算单</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="openSave">保存测算结果</button>
      <button type="button" class="ui-btn ui-btn--soft" @click="resetAll">重置</button>
    </PageHead>

    <div class="calc-layout">
      <div class="calc-col">
        <div class="ui-card">
          <div class="ui-card__body">
            <div class="calc-card__head"><span class="calc-card__title">参保城市</span></div>
            <div class="calc-field">
              <span class="calc-field__label">参保城市<em>*</em></span>
              <select v-model="form.city" class="ui-select" @change="onCityChange">
                <option v-for="(p, k) in store.policies" :key="k" :value="k">{{ p.name }}</option>
              </select>
            </div>
          </div>
        </div>

        <div class="ui-card">
          <div class="ui-card__body">
            <div class="calc-card__head">
              <span class="calc-card__title">缴费比例</span>
              <button type="button" class="ui-btn ui-btn--link" @click="resetRates">恢复城市默认</button>
            </div>
            <div class="calc-subtitle">个人缴纳比例</div>
            <div class="calc-grid2">
              <div v-for="f in personRates" :key="f.path" class="calc-field">
                <span class="calc-field__label">{{ f.label }}</span>
                <div class="calc-unit">
                  <input :value="rateValue(f)" class="ui-input" type="number" min="0" max="100" step="0.01" @input="setRate(f, $event.target.value)" />
                  <span>%</span>
                </div>
              </div>
            </div>
            <div class="calc-subtitle">单位缴纳比例</div>
            <div class="calc-grid2">
              <div v-for="f in employerRates" :key="f.path" class="calc-field">
                <span class="calc-field__label">{{ f.label }}</span>
                <div class="calc-unit">
                  <input :value="rateValue(f)" class="ui-input" type="number" min="0" max="100" step="0.01" @input="setRate(f, $event.target.value)" />
                  <span>%</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="ui-card">
          <div class="ui-card__body">
            <div class="calc-card__head"><span class="calc-card__title">计薪条件</span></div>
            <div class="calc-field">
              <span class="calc-field__label">计算月份</span>
              <select v-model.number="form.month" class="ui-select">
                <option v-for="m in 12" :key="m" :value="m">2026 年 {{ m }} 月</option>
              </select>
            </div>
            <div class="calc-field">
              <span class="calc-field__label">应发工资（元/月）<em>*</em></span>
              <input v-model="form.gross" class="ui-input" type="number" min="0" step="0.01" placeholder="请输入应发工资" />
            </div>
          </div>
        </div>

        <div class="ui-card">
          <div class="ui-card__body">
            <div class="calc-card__head"><span class="calc-card__title">缴费基数</span></div>
            <div class="calc-field">
              <span class="calc-field__label">社保缴费基数（元）</span>
              <div class="calc-inline">
                <input v-model="form.siBase" class="ui-input" type="number" min="0" step="0.01" :disabled="form.autoSi" :placeholder="form.autoSi ? '自动按应发工资计算' : '请输入基数'" />
                <label class="calc-check"><input v-model="form.autoSi" type="checkbox" />按应发自动</label>
              </div>
              <span class="calc-field__hint">上限 {{ fmt2(policy.siMax) }} / 下限 {{ fmt2(policy.siMin) }}</span>
            </div>
            <div class="calc-field">
              <span class="calc-field__label">公积金缴存基数（元）</span>
              <div class="calc-inline">
                <input v-model="form.hfBase" class="ui-input" type="number" min="0" step="0.01" :disabled="form.autoHf" :placeholder="form.autoHf ? '自动按应发工资计算' : '请输入基数'" />
                <label class="calc-check"><input v-model="form.autoHf" type="checkbox" />按应发自动</label>
              </div>
              <span class="calc-field__hint">上限 {{ fmt2(policy.hfMax) }} / 下限 {{ fmt2(policy.hfMin) }}</span>
            </div>
          </div>
        </div>

        <div class="ui-card">
          <div class="ui-card__body">
            <div class="calc-card__head"><span class="calc-card__title">扣除项（月度）</span></div>
            <div class="calc-field">
              <span class="calc-field__label">专项附加扣除合计（元/月）</span>
              <div class="calc-inline">
                <input v-model="form.special" class="ui-input" type="number" min="0" step="0.01" />
                <button type="button" class="ui-btn ui-btn--sm ui-btn--default" @click="openSpecial">填写明细</button>
              </div>
            </div>
            <div class="calc-field">
              <span class="calc-field__label">其他扣除（元/月）</span>
              <input v-model="form.other" class="ui-input" type="number" min="0" step="0.01" />
            </div>
            <div class="calc-field__hint">个税起征点：{{ money(store.threshold) }}</div>
          </div>
        </div>
      </div>

      <div class="calc-col">
        <div v-if="missing.length" class="calc-guide">
          <div class="calc-guide__art">¥</div>
          <div class="calc-guide__title">填写应发工资后开始测算</div>
          <div class="calc-guide__label">待填写（必填）</div>
          <div class="calc-chips">
            <span v-for="m in missing" :key="m" class="calc-chip calc-chip--miss">{{ m }}</span>
          </div>
          <div class="calc-guide__label">填写后可得到</div>
          <div class="calc-chips">
            <span class="calc-chip">实发工资</span>
            <span class="calc-chip">个人所得税</span>
            <span class="calc-chip">个人社保公积金</span>
            <span class="calc-chip">企业用工成本</span>
          </div>
          <div class="calc-guide__actions">
            <button type="button" class="ui-btn ui-btn--primary" @click="fillDemo">填入示例数据</button>
          </div>
        </div>

        <template v-else-if="result">
          <div v-if="result.siClamp || result.hfClamp" class="calc-alert">
            <template v-if="result.siClamp === 'low'">应发工资低于社保基数下限，社保基数已按 {{ fmt2(policy.siMin) }} 元取值。</template>
            <template v-else-if="result.siClamp === 'high'">应发工资高于社保基数上限，社保基数已按 {{ fmt2(policy.siMax) }} 元取值。</template>
            <template v-if="result.hfClamp === 'low'"> 应发工资低于公积金基数下限，公积金基数已按 {{ fmt2(policy.hfMin) }} 元取值。</template>
            <template v-else-if="result.hfClamp === 'high'"> 应发工资高于公积金基数上限，公积金基数已按 {{ fmt2(policy.hfMax) }} 元取值。</template>
          </div>

          <div v-if="errors.length" class="calc-alert calc-alert--danger">
            <b>请先修正以下问题：</b>
            <ul><li v-for="e in errors" :key="e">{{ e }}</li></ul>
          </div>

          <template v-else>
            <div class="calc-stats">
              <div class="calc-stat calc-stat--hero">
                <div class="calc-stat__label">实发工资</div>
                <div class="calc-stat__value">{{ money(result.net) }}</div>
                <div class="calc-stat__foot">应发 {{ money(result.gross) }} − 个人扣缴 {{ money(result.personal) }} − 个税 {{ money(result.tax) }}</div>
              </div>
              <div class="calc-stat">
                <div class="calc-stat__label">本月个人所得税</div>
                <div class="calc-stat__value">{{ money(result.tax) }}</div>
                <div class="calc-stat__foot">累计应预扣 {{ money(result.cumTax) }}，前 {{ result.month - 1 }} 月 {{ money(result.prevTax) }}</div>
              </div>
              <div class="calc-stat">
                <div class="calc-stat__label">个人社保 + 公积金</div>
                <div class="calc-stat__value">{{ money(result.personal) }}</div>
                <div class="calc-stat__foot">社保 {{ money(result.pSi) }} · 公积金 {{ money(result.pHf) }}</div>
              </div>
              <div class="calc-stat">
                <div class="calc-stat__label">企业用工成本</div>
                <div class="calc-stat__value">{{ money(result.cost) }}</div>
                <div class="calc-stat__foot">单位社保公积金 {{ money(result.employer) }}</div>
              </div>
            </div>

            <div class="ui-card" style="margin-bottom: var(--space-md)">
              <div class="ui-card__body">
                <div class="calc-card__head"><span class="calc-card__title">应发工资构成</span></div>
                <div class="calc-bar">
                  <div class="calc-bar__seg calc-bar__seg--net" :style="{ width: segWidth(result.net) }"></div>
                  <div class="calc-bar__seg calc-bar__seg--tax" :style="{ width: segWidth(result.tax) }"></div>
                  <div class="calc-bar__seg calc-bar__seg--si" :style="{ width: segWidth(result.pSi) }"></div>
                  <div class="calc-bar__seg calc-bar__seg--hf" :style="{ width: segWidth(result.pHf) }"></div>
                </div>
                <div class="calc-legend">
                  <span><i class="net"></i>实发 {{ money(result.net) }}（{{ share(result.net) }}%）</span>
                  <span><i class="tax"></i>个税 {{ money(result.tax) }}（{{ share(result.tax) }}%）</span>
                  <span><i class="si"></i>社保 {{ money(result.pSi) }}（{{ share(result.pSi) }}%）</span>
                  <span><i class="hf"></i>公积金 {{ money(result.pHf) }}（{{ share(result.pHf) }}%）</span>
                </div>
              </div>
            </div>

            <div class="ui-card" style="margin-bottom: var(--space-md)">
              <div class="ui-card__body">
                <div class="calc-card__head"><span class="calc-card__title">社保公积金缴纳明细</span></div>
                <div class="pv-table-wrap pv-table-wrap--fit">
                  <table class="ui-table">
                    <thead>
                      <tr>
                        <th>项目</th>
                        <th class="cell-num">缴费基数</th>
                        <th class="cell-num">个人比例</th>
                        <th class="cell-num">个人缴纳</th>
                        <th class="cell-num">单位比例</th>
                        <th class="cell-num">单位缴纳</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="row in detailRows" :key="row[0]">
                        <td>{{ row[0] }}</td>
                        <td class="cell-num">{{ fmt2(row[1]) }}</td>
                        <td class="cell-num">{{ row[2] ? pct(row[2]) : '—' }}</td>
                        <td class="cell-num">{{ money(row[3]) }}</td>
                        <td class="cell-num">{{ row[4] ? pct(row[4]) : '—' }}</td>
                        <td class="cell-num">{{ money(row[5]) }}</td>
                      </tr>
                    </tbody>
                    <tfoot>
                      <tr>
                        <td class="pv-strong">合计</td>
                        <td class="cell-num">—</td>
                        <td class="cell-num">—</td>
                        <td class="cell-num pv-strong">{{ money(result.personal) }}</td>
                        <td class="cell-num">—</td>
                        <td class="cell-num pv-strong">{{ money(result.employer) }}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </div>

            <div class="ui-card">
              <div class="ui-card__body">
                <div class="calc-card__head">
                  <span class="calc-card__title">个税测算过程</span>
                  <span class="calc-card__tag">累计预扣法 · 2026 年 {{ result.month }} 月</span>
                </div>
                <div class="calc-kv">
                  <div class="calc-kv__k">应发工资</div><div class="calc-kv__v">{{ money(result.gross) }}</div>
                  <div class="calc-kv__k">减除费用（起征点 × {{ result.month }} 个月）</div><div class="calc-kv__v">{{ money(result.threshold * result.month) }}</div>
                  <div class="calc-kv__k">个人社保公积金（累计 {{ result.month }} 个月）</div><div class="calc-kv__v">{{ money(result.personal * result.month) }}</div>
                  <div class="calc-kv__k">专项附加扣除（累计 {{ result.month }} 个月）</div><div class="calc-kv__v">{{ money(result.special * result.month) }}</div>
                  <div class="calc-kv__k">其他扣除（累计 {{ result.month }} 个月）</div><div class="calc-kv__v">{{ money(result.other * result.month) }}</div>
                  <div class="calc-kv__k calc-kv__row--sum">本月应纳税所得额</div><div class="calc-kv__v">{{ money(result.monthlyTaxable) }}</div>
                  <div class="calc-kv__k">累计应纳税所得额（{{ result.month }} 个月）</div><div class="calc-kv__v calc-kv__v--strong">{{ money(result.cumTaxable) }}</div>
                  <div class="calc-kv__k">适用税率 / 速算扣除数</div><div class="calc-kv__v">{{ (taxLevel.rate * 100).toFixed(0) }}% / {{ fmt2(taxLevel.quick) }}</div>
                  <div class="calc-kv__k">累计应预扣税额</div><div class="calc-kv__v">{{ money(result.cumTax) }}</div>
                  <div class="calc-kv__k">前 {{ result.month - 1 }} 个月已预扣</div><div class="calc-kv__v">{{ money(result.prevTax) }}</div>
                  <div class="calc-kv__k calc-kv__row--sum">本月应预扣个税</div><div class="calc-kv__v calc-kv__v--strong">{{ money(result.tax) }}</div>
                  <div class="calc-kv__k">本月实发工资</div><div class="calc-kv__v calc-kv__v--strong">{{ money(result.net) }}</div>
                </div>
              </div>
            </div>
          </template>
        </template>
      </div>
    </div>

    <UiModal v-model="specialOpen" title="专项附加扣除明细" size="lg">
      <div class="calc-grid2">
        <div v-for="item in SPECIAL_ITEMS" :key="item.k" class="calc-field">
          <span class="calc-field__label">{{ item.label }}</span>
          <input v-model.number="specialItems[item.k]" class="ui-input" type="number" min="0" step="0.01" />
          <span class="calc-field__hint">{{ item.hint }}</span>
        </div>
      </div>
      <div class="calc-kv" style="margin-top: var(--space-md)">
        <div class="calc-kv__k calc-kv__row--sum">月度合计</div>
        <div class="calc-kv__v calc-kv__v--strong">{{ money(specialTotal) }}</div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="specialOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="saveSpecial">保存并合计</button>
      </template>
    </UiModal>

    <UiModal v-model="saveOpen" title="保存测算结果" size="lg">
      <div class="calc-field">
        <span class="calc-field__label">测算名称<em>*</em></span>
        <input v-model="saveName" class="ui-input" placeholder="如：一线生产岗 · 标准档" @keyup.enter="doSave" />
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="saveOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="doSave">保存</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import PageHead from '@/components/ui/PageHead.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { useCalcStore } from '@/stores/calc'
import {
  RATE_FIELDS, SPECIAL_ITEMS, calcAt, validateCalc, clone,
  taxLevelOf, num
} from '@/data/calc'
import { money, fmt2, pct } from '../format.js'
import { toastOk, toastWarn } from '@/utils/toast'

const store = useCalcStore()
const router = useRouter()
function goRules() {
  router.push({ name: 'module-page', params: { module: 'calc', page: '计算规则总览' } })
}
function printResult() { window.print() }

const form = reactive({
  city: 'shanghai',
  month: 11,
  gross: '',
  siBase: '',
  hfBase: '',
  autoSi: true,
  autoHf: true,
  special: '',
  other: '',
  specialItems: { child: 0, baby: 0, edu: 0, loan: 0, rent: 0, elder: 0 },
  rates: clone(store.policies.shanghai.rates)
})

const personRates = RATE_FIELDS.filter((f) => f.who === '个人')
const employerRates = RATE_FIELDS.filter((f) => f.who === '单位')

const policy = computed(() => store.policies[form.city])

function rateValue(f) {
  const [who, key] = f.path.split('.')
  return form.rates[who][key]
}
function setRate(f, val) {
  const [who, key] = f.path.split('.')
  form.rates[who][key] = val
}

function onCityChange() {
  form.rates = clone(store.policies[form.city].rates)
}
function resetRates() {
  form.rates = clone(store.policies[form.city].rates)
  toastOk('已恢复' + store.policies[form.city].name + '默认费率')
}

const engineState = computed(() => ({
  city: form.city,
  policies: store.policies,
  rates: form.rates,
  autoSi: form.autoSi,
  siBase: form.siBase,
  autoHf: form.autoHf,
  hfBase: form.hfBase,
  gross: form.gross,
  month: form.month,
  special: form.special,
  other: form.other,
  threshold: store.threshold
}))

const missing = computed(() => {
  const miss = []
  if (form.gross === '' || !(num(form.gross) > 0)) miss.push('应发工资')
  if (!form.autoSi && (form.siBase === '' || !(num(form.siBase) > 0))) miss.push('社保缴费基数')
  if (!form.autoHf && (form.hfBase === '' || !(num(form.hfBase) > 0))) miss.push('公积金缴存基数')
  return miss
})

const result = computed(() => {
  if (!(num(form.gross) > 0)) return null
  return calcAt(engineState.value)
})
const errors = computed(() => (result.value ? validateCalc(engineState.value) : []))
const taxLevel = computed(() => taxLevelOf(result.value ? result.value.cumTaxable : 0))

const detailRows = computed(() => {
  const c = result.value
  if (!c) return []
  const r = c.rates
  return [
    ['养老保险', c.siBase, r.p.pension, c.pPension, r.e.pension, c.ePension],
    ['医疗保险', c.siBase, r.p.medical, c.pMedical, r.e.medical, c.eMedical],
    ['失业保险', c.siBase, r.p.unemp, c.pUnemp, r.e.unemp, c.eUnemp],
    ['工伤保险', c.siBase, 0, 0, r.e.injury, c.eInjury],
    ['住房公积金', c.hfBase, r.p.hf, c.pHf, r.e.hf, c.eHf]
  ]
})

function segWidth(v) {
  const base = Math.max(1, result.value ? result.value.gross : 1)
  return Math.max(0, (Number(v) || 0) / base * 100) + '%'
}
function share(v) {
  const base = Math.max(1, result.value ? result.value.gross : 1)
  return ((Number(v) || 0) / base * 100).toFixed(1)
}

function fillDemo() {
  if (!(num(form.gross) > 0)) form.gross = '20000'
  if (!form.autoSi && !(num(form.siBase) > 0)) form.siBase = '20000'
  if (!form.autoHf && !(num(form.hfBase) > 0)) form.hfBase = '20000'
  toastOk('已填入示例数据')
}

function resetAll() {
  form.city = 'shanghai'
  form.month = 10
  form.gross = ''
  form.siBase = ''
  form.hfBase = ''
  form.autoSi = true
  form.autoHf = true
  form.special = ''
  form.other = ''
  form.specialItems = { child: 0, baby: 0, edu: 0, loan: 0, rent: 0, elder: 0 }
  form.rates = clone(store.policies.shanghai.rates)
  toastOk('已重置为默认测算条件')
}

const specialOpen = ref(false)
const specialItems = reactive({ child: 0, baby: 0, edu: 0, loan: 0, rent: 0, elder: 0 })
const specialTotal = computed(() => SPECIAL_ITEMS.reduce((s, i) => s + Math.max(0, num(specialItems[i.k])), 0))

function openSpecial() {
  SPECIAL_ITEMS.forEach((i) => { specialItems[i.k] = Math.max(0, num(form.specialItems[i.k])) })
  specialOpen.value = true
}
function saveSpecial() {
  SPECIAL_ITEMS.forEach((i) => { form.specialItems[i.k] = Math.max(0, num(specialItems[i.k])) })
  form.special = String(specialTotal.value)
  specialOpen.value = false
  toastOk('专项附加扣除已更新')
}

const saveOpen = ref(false)
const saveName = ref('')
function openSave() {
  if (missing.value.length) { toastWarn('请先填写' + missing.value[0]); return }
  if (errors.value.length) { toastWarn(errors.value[0]); return }
  saveName.value = ''
  saveOpen.value = true
}
function snapshot() {
  return {
    city: form.city,
    month: form.month,
    gross: num(form.gross),
    siBase: num(form.siBase),
    hfBase: num(form.hfBase),
    autoSi: form.autoSi,
    autoHf: form.autoHf,
    special: num(form.special),
    other: num(form.other),
    threshold: store.threshold,
    specialItems: { ...form.specialItems },
    rates: clone(form.rates)
  }
}
function doSave() {
  const name = saveName.value.trim()
  if (!name) { toastWarn('请填写测算名称'); return }
  const c = result.value
  store.saveRecord(name, snapshot(), {
    gross: c.gross, net: c.net, tax: c.tax, personal: c.personal, employer: c.employer, cost: c.cost
  })
  saveOpen.value = false
  toastOk('测算结果已保存')
}

function buildText() {
  const c = result.value
  const p = policy.value
  return [
    '智能算薪测算单',
    '参保城市：' + p.name + '　计算月份：2026 年 ' + c.month + ' 月',
    '应发工资：' + money(c.gross),
    '社保基数：' + fmt2(c.siBase) + '　公积金基数：' + fmt2(c.hfBase),
    '个人社保：' + money(c.pSi) + '　个人公积金：' + money(c.pHf),
    '本月个税：' + money(c.tax),
    '实发工资：' + money(c.net),
    '单位社保公积金：' + money(c.employer),
    '企业用工成本：' + money(c.cost)
  ].join('\n')
}

function copyResult() {
  if (missing.value.length) { toastWarn('请先填写' + missing.value[0]); return }
  if (errors.value.length) { toastWarn(errors.value[0]); return }
  const text = buildText()
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => toastOk('结果已复制到剪贴板')).catch(() => fallbackCopy(text))
  } else {
    fallbackCopy(text)
  }
}
function fallbackCopy(text) {
  const ta = document.createElement('textarea')
  ta.value = text
  ta.style.position = 'fixed'
  ta.style.opacity = '0'
  document.body.appendChild(ta)
  ta.select()
  try { document.execCommand('copy'); toastOk('结果已复制到剪贴板') } catch (e) { toastWarn('复制失败，请使用导出测算单') }
  ta.remove()
}

function exportResult() {
  if (missing.value.length) { toastWarn('请先填写' + missing.value[0]); return }
  if (errors.value.length) { toastWarn(errors.value[0]); return }
  const blob = new Blob([buildText()], { type: 'text/plain;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = '算薪测算_' + policy.value.name + '.txt'
  document.body.appendChild(a)
  a.click()
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove() }, 100)
  toastOk('测算单已导出')
}

onMounted(() => {
  const s = store.reuseSnapshot
  if (!s) return
  form.city = s.city
  form.month = s.month
  form.gross = String(s.gross ?? '')
  form.siBase = s.siBase ? String(s.siBase) : ''
  form.hfBase = s.hfBase ? String(s.hfBase) : ''
  form.autoSi = !!s.autoSi
  form.autoHf = !!s.autoHf
  form.special = s.special ? String(s.special) : ''
  form.other = s.other ? String(s.other) : ''
  form.specialItems = { child: 0, baby: 0, edu: 0, loan: 0, rent: 0, elder: 0, ...(s.specialItems || {}) }
  form.rates = clone(s.rates)
  store.clearReuse()
  toastOk('已载入测算方案')
})
</script>
