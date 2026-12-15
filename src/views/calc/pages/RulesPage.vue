<template>
  <div>
    <PageHead title="计算规则总览" />

    <div class="ui-card" style="margin-bottom: var(--space-md)">
      <div class="ui-card__body">
        <div class="calc-card__head"><span class="calc-card__title">一、计算顺序</span></div>
        <div class="rule-text">
          ① 应发工资 → ② 确定社保 / 公积金缴费基数（自动取值时受城市上下限约束）→ ③ 按个人与单位比例计算各项缴费 →
          ④ 计算本月应纳税所得额 → ⑤ 按累计预扣法计算本月个税 → ⑥ 实发工资 = 应发 − 个人社保公积金 − 本月个税；
          企业成本 = 应发 + 单位社保公积金。
        </div>
      </div>
    </div>

    <div class="ui-card" style="margin-bottom: var(--space-md)">
      <div class="ui-card__body">
        <div class="calc-card__head">
          <span class="calc-card__title">二、个人所得税（累计预扣法）</span>
          <span class="calc-card__tag">综合所得</span>
        </div>
        <div class="rule-text" style="margin-bottom: var(--space-sm)">
          累计应纳税所得额 = 累计收入 − 累计减除费用（{{ money(store.threshold) }} × 月份数）− 累计专项扣除（个人社保公积金）− 累计专项附加扣除 − 累计其他扣除。<br />
          本月应预扣税额 = 累计应纳税额 − 截至上月已预扣税额；累计应纳税额 = 累计应纳税所得额 × 税率 − 速算扣除数。
        </div>
        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead>
              <tr>
                <th class="cell-num">级数</th>
                <th>累计应纳税所得额</th>
                <th class="cell-num">税率</th>
                <th class="cell-num">速算扣除数</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(l, i) in TAX_LEVELS" :key="i">
                <td class="cell-num">{{ i + 1 }}</td>
                <td>{{ levelRange(i, l) }}</td>
                <td class="cell-num">{{ (l.rate * 100).toFixed(0) }}%</td>
                <td class="cell-num">{{ fmt2(l.quick) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="calc-field__hint" style="margin-top: var(--space-sm)">
          减除费用：{{ money(store.threshold) }} / 月；按「本年各月收入与扣除一致」测算，正式算薪以员工累计收入、累计已预扣税额与当月实际扣除为准。
        </div>
      </div>
    </div>

    <div class="ui-card" style="margin-bottom: var(--space-md)">
      <div class="ui-card__body">
        <div class="calc-card__head"><span class="calc-card__title">三、社保与公积金</span></div>
        <div class="rule-text">
          个人缴纳：养老、医疗、失业、住房公积金；单位缴纳：养老、医疗（含生育）、失业、工伤、住房公积金。<br />
          自动模式下，社保与公积金各自取应发工资，并截断到对应城市的上下限；手动模式下按录入基数计算，二者可分别设置、互不影响。<br />
          金额按分四舍五入，分项先取整再合计，避免合计与明细尾差。
        </div>
      </div>
    </div>

    <div class="ui-card" style="margin-bottom: var(--space-md)">
      <div class="ui-card__body">
        <div class="calc-card__head"><span class="calc-card__title">四、购房贷款测算</span></div>
        <div class="rule-text">
          贷款金额 = 房屋总价 − 首付金额；公积金可贷额度 = min（账户余额 × 倍数、月缴存额 × 12 × 贷款年限 × 系数、房价 × 比例、城市额度上限）。<br />
          纯公积金按可贷额度取值，不足部分提示缺口；组合贷商业部分 = 贷款金额 − 公积金贷款额，自动补足；纯商业全部按商贷计算。<br />
          公积金利率按首套/二套与 5 年期限档位自动带出且只读，商业利率手动输入；两部分共用同一期限与还款方式，月供分项相加为合计。<br />
          按房屋总价计算首付；网签价 / 评估价孰低、公积金异地贷款等规则暂不纳入。
        </div>
      </div>
    </div>

    <div class="ui-card">
      <div class="ui-card__body">
        <div class="calc-card__head"><span class="calc-card__title">五、边界与免责</span></div>
        <div class="rule-text">
          不含年终奖单独计税、股权激励、劳务报酬等特殊所得；不含补充公积金、企业年金单位缴费等个性化项目；<br />
          城市费率与贷款政策按当前参数计算，不同户籍 / 行业 / 参保类型可能不同；测算结果仅供报价、offer 沟通与预算参考，正式发薪与贷款以社保申报、个税申报及当地公积金中心核定为准。
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import PageHead from '@/components/ui/PageHead.vue'
import { useCalcStore } from '@/stores/calc'
import { TAX_LEVELS } from '@/data/calc'
import { fmt2, money } from '../format.js'

const store = useCalcStore()

function levelRange(i, l) {
  if (i === 0) return '不超过 36,000'
  if (l.limit === Infinity) return '超过 960,000'
  return '超过 ' + fmt2(TAX_LEVELS[i - 1].limit) + ' 至 ' + fmt2(l.limit)
}
</script>

<style scoped>
.rule-text {
  font-size: 13px;
  line-height: 2;
  color: rgba(0, 0, 0, 0.72);
}
</style>
