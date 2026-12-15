<template>
  <div>
    <PageHead title="购房贷款测算">
      <button type="button" class="ui-btn ui-btn--default" @click="goRules">计算规则</button>
      <button type="button" class="ui-btn ui-btn--default" @click="copyPlan">复制结果</button>
      <button type="button" class="ui-btn ui-btn--default" @click="printPlan">打印</button>
      <button type="button" class="ui-btn ui-btn--soft" @click="resetPlan">重置</button>
    </PageHead>

    <div class="calc-layout">
      <div class="calc-col">
        <div class="ui-card">
          <div class="ui-card__body">
            <div class="calc-card__head"><span class="calc-card__title">① 购房信息</span></div>
            <div class="calc-field">
              <span class="calc-field__label">购房城市</span>
              <select v-model="plan.city" class="ui-select">
                <option v-for="(p, k) in store.loanPolicies" :key="k" :value="k">{{ p.name }}</option>
              </select>
            </div>
            <div class="calc-field">
              <span class="calc-field__label">房屋总价（元）<em>*</em></span>
              <input v-model="plan.price" class="ui-input" type="number" min="0" step="10000" placeholder="请输入房屋总价" />
            </div>
            <div class="calc-grid2">
              <div class="calc-field">
                <span class="calc-field__label">首付比例（%）<em>*</em></span>
                <input v-model="plan.downPct" class="ui-input" type="number" min="0" max="100" step="1" placeholder="如 30" />
                <span class="calc-field__hint">最低 {{ cityPolicy.minDown }}%</span>
              </div>
              <div class="calc-field">
                <span class="calc-field__label">房屋套数</span>
                <select v-model="plan.houseNo" class="ui-select">
                  <option value="first">首套</option>
                  <option value="second">二套</option>
                </select>
              </div>
            </div>
            <div class="calc-grid2">
              <div class="calc-field">
                <span class="calc-field__label">首付金额</span>
                <input :value="hasPrice ? fmt2(down.down) : ''" class="ui-input" disabled />
              </div>
              <div class="calc-field">
                <span class="calc-field__label">贷款金额</span>
                <input :value="hasPrice ? fmt2(down.loan) : ''" class="ui-input" disabled />
              </div>
            </div>
            <div class="calc-field">
              <span class="calc-field__label">房屋类型</span>
              <select v-model="plan.houseType" class="ui-select">
                <option value="new">新房</option>
                <option value="resale">二手房</option>
              </select>
            </div>
          </div>
        </div>

        <div v-if="plan.type !== 'cm'" class="ui-card">
          <div class="ui-card__body">
            <div class="calc-card__head"><span class="calc-card__title">② 借款人（家庭账户）</span></div>
            <div class="ui-segmented" style="margin-bottom: var(--space-md)">
              <button type="button" :aria-selected="plan.borrower === 'single'" @click="plan.borrower = 'single'">单人</button>
              <button type="button" :aria-selected="plan.borrower === 'couple'" @click="plan.borrower = 'couple'">夫妻双方</button>
            </div>
            <div class="calc-subtitle">主贷人</div>
            <div class="calc-grid2">
              <div class="calc-field">
                <span class="calc-field__label">账户余额（元）</span>
                <input v-model="plan.mainBalance" class="ui-input" type="number" min="0" step="1000" />
              </div>
              <div class="calc-field">
                <span class="calc-field__label">月缴存额（元）</span>
                <input v-model="plan.mainMonthly" class="ui-input" type="number" min="0" step="100" />
              </div>
              <div class="calc-field">
                <span class="calc-field__label">缴存年限（年）</span>
                <input v-model="plan.mainYears" class="ui-input" type="number" min="0" step="1" />
              </div>
            </div>
            <template v-if="plan.borrower === 'couple'">
              <div class="calc-subtitle">共同借款人</div>
              <div class="calc-grid2">
                <div class="calc-field">
                  <span class="calc-field__label">账户余额（元）</span>
                  <input v-model="plan.coBalance" class="ui-input" type="number" min="0" step="1000" />
                </div>
                <div class="calc-field">
                  <span class="calc-field__label">月缴存额（元）</span>
                  <input v-model="plan.coMonthly" class="ui-input" type="number" min="0" step="100" />
                </div>
                <div class="calc-field">
                  <span class="calc-field__label">缴存年限（年）</span>
                  <input v-model="plan.coYears" class="ui-input" type="number" min="0" step="1" />
                </div>
              </div>
            </template>
            <div class="calc-alert" style="margin: var(--space-sm) 0 0">
              可贷额度试算 <b>{{ hasPrice ? money(cap.cap) : '—' }}</b>
              <div v-if="hasPrice" class="calc-field__hint" style="margin-top: 4px">
                余额倍数 {{ money(cap.balanceCap) }} · 缴存能力 {{ money(cap.depositCap) }} · 房价比例 {{ money(cap.priceCap) }} · 城市上限 {{ money(cap.limitCap) }}（取低）
              </div>
            </div>
          </div>
        </div>

        <div class="ui-card">
          <div class="ui-card__body">
            <div class="calc-card__head"><span class="calc-card__title">③ 贷款方案</span></div>
            <div class="calc-field">
              <span class="calc-field__label">贷款类型</span>
              <div class="ui-segmented">
                <button type="button" :aria-selected="plan.type === 'hf'" @click="plan.type = 'hf'">纯公积金</button>
                <button type="button" :aria-selected="plan.type === 'combo'" @click="plan.type = 'combo'">组合贷</button>
                <button type="button" :aria-selected="plan.type === 'cm'" @click="plan.type = 'cm'">纯商业</button>
              </div>
            </div>
            <div v-if="plan.type !== 'cm'" class="calc-field">
              <span class="calc-field__label">公积金贷款额（元）<em v-if="plan.type === 'combo'">*</em></span>
              <input
                v-if="plan.type === 'combo'"
                v-model="plan.hfAmount"
                class="ui-input"
                type="number"
                min="0"
                step="1000"
                placeholder="请输入公积金贷款额"
              />
              <input v-else :value="hasPrice ? hfShown : ''" class="ui-input" disabled />
              <span class="calc-field__hint">可贷额度 {{ hasPrice ? money(cap.cap) : '—' }} · 城市上限 {{ money(cap.limitCap) }}</span>
            </div>
            <div class="calc-field">
              <span class="calc-field__label">商业贷款额</span>
              <input :value="hasPrice ? fmt2(cmShown) : ''" class="ui-input" disabled />
            </div>
            <div class="calc-grid2">
              <div class="calc-field">
                <span class="calc-field__label">贷款年限（年）<em>*</em></span>
                <input v-model="plan.years" class="ui-input" type="number" min="1" :max="cityPolicy.maxYears" step="1" :placeholder="'最长 ' + cityPolicy.maxYears + ' 年'" />
                <span class="calc-field__hint">最长 {{ cityPolicy.maxYears }} 年</span>
              </div>
              <div class="calc-field">
                <span class="calc-field__label">还款方式</span>
                <div class="ui-segmented">
                  <button type="button" :aria-selected="plan.repay === 'equalPay'" @click="plan.repay = 'equalPay'">等额本息</button>
                  <button type="button" :aria-selected="plan.repay === 'equalP'" @click="plan.repay = 'equalP'">等额本金</button>
                </div>
              </div>
            </div>
            <div class="calc-grid2">
              <div v-if="plan.type !== 'cm'" class="calc-field">
                <span class="calc-field__label">公积金利率（年）</span>
                <input :value="Number(plan.years) > 0 ? hfRate.toFixed(3) + '%' : ''" class="ui-input" disabled />
              </div>
              <div v-if="plan.type !== 'hf'" class="calc-field">
                <span class="calc-field__label">商业贷款利率（%）</span>
                <input v-model="plan.cmRate" class="ui-input" type="number" min="0" max="10" step="0.01" placeholder="如 3.1" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="calc-col">
        <div v-if="missing.length" class="calc-guide">
          <div class="calc-guide__art">¥</div>
          <div class="calc-guide__title">填写购房条件后开始测算</div>
          <div class="calc-guide__label">待填写（必填）</div>
          <div class="calc-chips">
            <span v-for="m in missing" :key="m.label" class="calc-chip calc-chip--miss">{{ m.label }}</span>
          </div>
          <div class="calc-guide__label">填写后可得到</div>
          <div class="calc-chips">
            <span class="calc-chip">可贷额度</span>
            <span class="calc-chip">月供</span>
            <span class="calc-chip">还款总额</span>
            <span class="calc-chip">利息合计</span>
          </div>
          <div class="calc-guide__actions">
            <button type="button" class="ui-btn ui-btn--primary" @click="fillDemo">填入示例数据</button>
          </div>
        </div>

        <template v-else>
          <div v-if="errors.length" class="calc-alert calc-alert--danger">
            <b>请先修正以下问题：</b>
            <ul><li v-for="e in errors" :key="e">{{ e }}</li></ul>
          </div>

          <template v-else-if="calc">
            <div v-if="calc.gap > 0" class="calc-alert">
              <b>公积金额度不足：</b>贷款需求 {{ money(calc.need) }}，纯公积金仅覆盖 {{ money(calc.covered) }}，缺口 {{ money(calc.gap) }}。可提高首付或改为组合贷。
            </div>

            <div class="calc-stats">
              <div class="calc-stat calc-stat--hero">
                <div class="calc-stat__label">{{ calc.repay === 'equalP' ? '首月月供合计' : '月供合计' }}</div>
                <div class="calc-stat__value">{{ money(calc.first) }}</div>
                <div class="calc-stat__foot">
                  {{ calc.repay === 'equalP' ? '末月 ' + money(calc.last) + ' · 月供逐月递减' : typeName + ' · 共 ' + calc.n + ' 期' }}
                </div>
              </div>
              <div class="calc-stat">
                <div class="calc-stat__label">贷款金额</div>
                <div class="calc-stat__value">{{ money(calc.need) }}</div>
                <div class="calc-stat__foot">公积金 {{ money(calc.hfAmt) }} · 商贷 {{ money(calc.cmAmt) }}</div>
              </div>
              <div class="calc-stat">
                <div class="calc-stat__label">还款总额</div>
                <div class="calc-stat__value">{{ money(calc.totalPay) }}</div>
                <div class="calc-stat__foot">本金 {{ money(calc.covered) }} + 利息 {{ money(calc.totalInterest) }}</div>
              </div>
              <div class="calc-stat">
                <div class="calc-stat__label">支付利息</div>
                <div class="calc-stat__value">{{ money(calc.totalInterest) }}</div>
                <div class="calc-stat__foot">利息占还款总额 {{ interestShare }}%</div>
              </div>
            </div>

            <div class="ui-card" style="margin-bottom: var(--space-md)">
              <div class="ui-card__body">
                <div class="calc-card__head">
                  <span class="calc-card__title">方案构成</span>
                  <span class="calc-card__tag">{{ typeName }} · {{ calc.years }} 年</span>
                </div>
                <div class="calc-metrics">
                  <div class="calc-metric"><div class="calc-metric__label">房屋总价</div><div class="calc-metric__value">{{ money(calc.price) }}</div></div>
                  <div class="calc-metric"><div class="calc-metric__label">首付金额（{{ calc.downPct }}%）</div><div class="calc-metric__value">{{ money(calc.down) }}</div></div>
                  <div class="calc-metric"><div class="calc-metric__label">贷款金额</div><div class="calc-metric__value">{{ money(calc.need) }}</div></div>
                  <div class="calc-metric"><div class="calc-metric__label">贷款类型 / 期限</div><div class="calc-metric__value">{{ typeName }} · {{ calc.years }} 年</div></div>
                </div>
                <div class="calc-parts">
                  <div v-if="calc.hfAmt > 0" class="calc-part">
                    <div class="calc-part__title"><span>公积金贷款</span><span class="calc-card__tag">{{ money(calc.hfAmt) }}</span></div>
                    <div class="calc-part__rows">
                      <span>年利率</span><b>{{ calc.hfRate.toFixed(3) }}%</b>
                      <span>首月月供</span><b>{{ money(calc.hf.first) }}</b>
                      <span>利息合计</span><b>{{ money(calc.hf.totalInterest) }}</b>
                    </div>
                  </div>
                  <div v-if="calc.cmAmt > 0" class="calc-part">
                    <div class="calc-part__title"><span>商业贷款</span><span class="calc-card__tag">{{ money(calc.cmAmt) }}</span></div>
                    <div class="calc-part__rows">
                      <span>年利率</span><b>{{ (Number(calc.cmRate) || 0).toFixed(2) }}%</b>
                      <span>首月月供</span><b>{{ money(calc.cm.first) }}</b>
                      <span>利息合计</span><b>{{ money(calc.cm.totalInterest) }}</b>
                    </div>
                  </div>
                </div>
                <div class="calc-total">
                  <div><span>合计月供{{ calc.repay === 'equalP' ? '（首月）' : '' }}</span><b>{{ money(calc.first) }}</b></div>
                  <div><span>合计利息</span><b>{{ money(calc.totalInterest) }}</b></div>
                  <div><span>还款总额</span><b>{{ money(calc.totalPay) }}</b></div>
                </div>
              </div>
            </div>

            <div v-if="calc.hfAmt > 0" class="ui-card" style="margin-bottom: var(--space-md)">
              <div class="ui-card__body">
                <div class="calc-card__head">
                  <span class="calc-card__title">额度试算</span>
                  <span class="calc-card__tag">四项取低</span>
                </div>
                <div class="calc-metrics">
                  <div class="calc-metric"><div class="calc-metric__label">账户余额 × {{ calc.L.balanceMultiplier }} 倍</div><div class="calc-metric__value">{{ money(calc.L.balanceCap) }}</div></div>
                  <div class="calc-metric"><div class="calc-metric__label">缴存能力</div><div class="calc-metric__value">{{ money(calc.L.depositCap) }}</div></div>
                  <div class="calc-metric"><div class="calc-metric__label">房价比例（{{ calc.L.priceRatio }}%）</div><div class="calc-metric__value">{{ money(calc.L.priceCap) }}</div></div>
                  <div class="calc-metric"><div class="calc-metric__label">城市上限（{{ calc.L.couple ? '家庭' : '个人' }}）</div><div class="calc-metric__value">{{ money(calc.L.limitCap) }}</div></div>
                </div>
                <div class="calc-kv">
                  <div class="calc-kv__k calc-kv__row--sum">可贷额度（四项取低）</div>
                  <div class="calc-kv__v calc-kv__v--strong">{{ money(calc.L.cap) }}</div>
                </div>
              </div>
            </div>

            <div class="ui-card">
              <div class="ui-card__body">
                <div class="calc-card__head">
                  <span class="calc-card__title">还款计划</span>
                  <button type="button" class="ui-btn ui-btn--link" @click="plan.showAll = !plan.showAll">
                    {{ plan.showAll ? '收起至前 12 期' : '展开全部 ' + calc.n + ' 期' }}
                  </button>
                </div>
                <div class="calc-scroll pv-table-wrap pv-table-wrap--fit">
                  <table class="ui-table">
                    <thead>
                      <tr>
                        <th>期数</th>
                        <th v-if="calc.hfAmt > 0" class="cell-num">公积金月供</th>
                        <th v-if="calc.cmAmt > 0" class="cell-num">商贷月供</th>
                        <th class="cell-num">合计月供</th>
                        <th class="cell-num">剩余本金</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="row in shownRows" :key="row.k">
                        <td class="pv-num">{{ row.k }}</td>
                        <td v-if="calc.hfAmt > 0" class="cell-num">{{ money(row.hfPay) }}</td>
                        <td v-if="calc.cmAmt > 0" class="cell-num">{{ money(row.cmPay) }}</td>
                        <td class="cell-num pv-strong">{{ money(row.pay) }}</td>
                        <td class="cell-num">{{ money(row.balance) }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </template>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive } from 'vue'
import { useRouter } from 'vue-router'
import PageHead from '@/components/ui/PageHead.vue'
import { useCalcStore } from '@/stores/calc'
import {
  num, round2, planDown, planCap, planHfRate, planCalc, planMissing, validatePlan
} from '@/data/calc'
import { money, fmt2 } from '../format.js'
import { toastOk, toastWarn } from '@/utils/toast'

const store = useCalcStore()
const router = useRouter()
function goRules() {
  router.push({ name: 'module-page', params: { module: 'calc', page: '计算规则总览' } })
}

const plan = reactive({
  city: 'shanghai',
  price: '',
  downPct: '',
  houseNo: 'first',
  houseType: 'new',
  type: 'combo',
  hfAmount: '',
  years: '',
  repay: 'equalPay',
  cmRate: '',
  borrower: 'single',
  mainBalance: '',
  mainMonthly: '',
  mainYears: '',
  coBalance: '',
  coMonthly: '',
  coYears: '',
  showAll: false
})

const cityPolicy = computed(() => store.loanPolicies[plan.city])
const engine = computed(() => ({ plan, loanPolicies: store.loanPolicies, loanRates: store.loanRates }))

const hasPrice = computed(() => plan.price !== '' && num(plan.price) > 0)
const down = computed(() => planDown(engine.value))
const cap = computed(() => planCap(engine.value))
const hfRate = computed(() => planHfRate(engine.value))

const hfShown = computed(() => {
  const d = down.value
  const c = cap.value
  if (!hasPrice.value) return 0
  if (plan.type === 'combo') return Math.min(d.loan, c.cap, Math.max(0, num(plan.hfAmount)))
  return Math.min(d.loan, c.cap)
})
const cmShown = computed(() => {
  const d = down.value
  if (!hasPrice.value) return 0
  if (plan.type === 'combo') return round2(d.loan - hfShown.value)
  return plan.type === 'cm' ? d.loan : 0
})

const missing = computed(() => planMissing(engine.value))
const errors = computed(() => (missing.value.length ? [] : validatePlan(engine.value)))
const calc = computed(() => (missing.value.length || errors.value.length ? null : planCalc(engine.value)))

const typeName = computed(() => {
  if (!calc.value) return ''
  return calc.value.type === 'hf' ? '纯公积金' : calc.value.type === 'cm' ? '纯商业' : '组合贷'
})
const interestShare = computed(() => {
  if (!calc.value || calc.value.totalPay <= 0) return '0.0'
  return (calc.value.totalInterest / calc.value.totalPay * 100).toFixed(1)
})
const shownRows = computed(() => {
  if (!calc.value) return []
  return plan.showAll ? calc.value.rows : calc.value.rows.slice(0, 12)
})

function fillDemo() {
  if (!(num(plan.price) > 0)) plan.price = '3000000'
  if (plan.downPct === '') plan.downPct = '30'
  if (!(num(plan.years) > 0)) plan.years = '30'
  if (!(num(plan.mainBalance) > 0)) plan.mainBalance = '150000'
  if (!(num(plan.mainMonthly) > 0)) plan.mainMonthly = '3000'
  if (!(num(plan.mainYears) > 0)) plan.mainYears = '8'
  if (plan.type === 'combo' && plan.hfAmount === '') plan.hfAmount = '600000'
  if (!(num(plan.coBalance) > 0)) plan.coBalance = '80000'
  if (!(num(plan.coMonthly) > 0)) plan.coMonthly = '2000'
  if (!(num(plan.coYears) > 0)) plan.coYears = '6'
  toastOk('已填入示例数据')
}

function resetPlan() {
  Object.assign(plan, {
    city: 'shanghai', price: '', downPct: '30', houseNo: 'first', houseType: 'new',
    type: 'combo', hfAmount: '', years: '30', repay: 'equalPay', cmRate: '3.1',
    borrower: 'single', mainBalance: '', mainMonthly: '', mainYears: '',
    coBalance: '', coMonthly: '', coYears: '', showAll: false
  })
  toastOk('已重置为默认测算条件')
}

function buildText() {
  const c = calc.value
  return [
    '购房贷款测算',
    '购房城市：' + c.L.name,
    '房屋总价：' + money(c.price) + '　首付：' + money(c.down) + '（' + c.downPct + '%）',
    '贷款金额：' + money(c.need),
    '贷款类型：' + typeName.value + '　期限：' + c.years + ' 年（' + c.n + ' 期）',
    '还款方式：' + (c.repay === 'equalP' ? '等额本金' : '等额本息'),
    c.hfAmt > 0 ? '公积金贷款：' + money(c.hfAmt) + '，年利率 ' + c.hfRate.toFixed(3) + '%，首月月供 ' + money(c.hf.first) : '',
    c.cmAmt > 0 ? '商业贷款：' + money(c.cmAmt) + '，年利率 ' + (Number(c.cmRate) || 0).toFixed(2) + '%，首月月供 ' + money(c.cm.first) : '',
    '合计月供' + (c.repay === 'equalP' ? '（首月）' : '') + '：' + money(c.first),
    '支付利息：' + money(c.totalInterest),
    '还款总额：' + money(c.totalPay),
    c.gap > 0 ? '公积金缺口：' + money(c.gap) : ''
  ].filter(Boolean).join('\n')
}

function copyPlan() {
  if (!calc.value) { toastWarn('请先填写完整的购房条件'); return }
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
  try { document.execCommand('copy'); toastOk('结果已复制到剪贴板') } catch (e) { toastWarn('复制失败') }
  ta.remove()
}

function printPlan() {
  if (!calc.value) { toastWarn('请先填写完整的购房条件'); return }
  window.print()
}
</script>
