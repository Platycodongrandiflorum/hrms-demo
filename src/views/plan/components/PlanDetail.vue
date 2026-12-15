<template>
  <div class="plan-detail-grid">
    <div class="plan-detail-main">
      <div class="ui-card plan-detail-card">
        <div class="ui-card__head">基本信息</div>
        <div class="ui-card__body plan-detail-body">
          <div class="ui-desc plan-desc-2">
            <div class="ui-desc__item">
              <div class="ui-desc__label">服务配置名称</div>
              <div class="ui-desc__value">{{ plan.name }}</div>
            </div>
            <div class="ui-desc__item">
              <div class="ui-desc__label">关联合同</div>
              <div class="ui-desc__value pv-num">{{ plan.contractNo }}</div>
            </div>
            <div class="ui-desc__item">
              <div class="ui-desc__label">客户</div>
              <div class="ui-desc__value">{{ plan.customer }}</div>
            </div>
            <div class="ui-desc__item">
              <div class="ui-desc__label">业务类型</div>
              <div class="ui-desc__value"><UiTag :text="plan.bizType" :type="tagType(plan.bizType)" /></div>
            </div>
            <div class="ui-desc__item">
              <div class="ui-desc__label">方案版本</div>
              <div class="ui-desc__value">{{ plan.version || 'v1.0' }}</div>
            </div>
            <div class="ui-desc__item">
              <div class="ui-desc__label">方案编码</div>
              <div class="ui-desc__value">{{ plan.code || '—' }}</div>
            </div>
            <div class="ui-desc__item">
              <div class="ui-desc__label">业务负责人</div>
              <div class="ui-desc__value">{{ plan.owner }}</div>
            </div>
            <div class="ui-desc__item">
              <div class="ui-desc__label">状态</div>
              <div class="ui-desc__value"><UiTag :text="plan.status" /></div>
            </div>
            <div class="ui-desc__item">
              <div class="ui-desc__label">创建人</div>
              <div class="ui-desc__value">{{ plan.creator || '—' }}</div>
            </div>
            <div class="ui-desc__item">
              <div class="ui-desc__label">创建时间</div>
              <div class="ui-desc__value pv-num">{{ plan.createdAt || '—' }}</div>
            </div>
          </div>
        </div>
      </div>

      <div class="ui-card plan-detail-card">
        <div class="ui-card__head">
          <span>价目表</span>
          <span class="plan-card-hint">方案只定价格，不定数量；项目立项时按此快照冻结</span>
        </div>
        <div class="ui-card__body plan-detail-body">
          <div class="plan-table-wrap">
            <table class="ui-table plan-table">
              <thead>
                <tr>
                  <th>收费项</th>
                  <th>单位</th>
                  <th class="plan-num">销售价</th>
                  <th class="plan-num">成本价</th>
                  <th class="plan-num">单件毛利</th>
                  <th class="plan-num">毛利率</th>
                  <th>说明</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(r, i) in priceRows" :key="i">
                  <td><span class="pv-strong">{{ r.code }}</span> {{ r.name }}</td>
                  <td>{{ r.unit }}</td>
                  <td class="plan-num">{{ fmtMoney(r.sale) }}</td>
                  <td class="plan-num">{{ fmtMoney(r.cost) }}</td>
                  <td class="plan-num">{{ fmtMoney(r.gp) }}</td>
                  <td class="plan-num">{{ r.rate }}</td>
                  <td>{{ r.note || '—' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="plan-muted-note">
            账单行 = 价目表一行 × 实际数量，且必须带来源类型（订单 / 交付物 / 账期）。方案调价不回溯已立项项目。
          </div>
        </div>
      </div>

      <div class="ui-card plan-detail-card">
        <div class="ui-card__head">报价方案</div>
        <div class="ui-card__body plan-detail-body">
          <div class="ui-desc plan-desc-2">
            <div class="ui-desc__item">
              <div class="ui-desc__label">计价方式</div>
              <div class="ui-desc__value">{{ plan.priceMode }}</div>
            </div>
            <div class="ui-desc__item">
              <div class="ui-desc__label">计费价</div>
              <div class="ui-desc__value">{{ priceText(plan) }}</div>
            </div>
            <div class="ui-desc__item">
              <div class="ui-desc__label">计价周期</div>
              <div class="ui-desc__value">{{ plan.cycle }}</div>
            </div>
            <div v-if="plan.bizType !== '招聘服务'" class="ui-desc__item">
              <div class="ui-desc__label">整户费</div>
              <div class="ui-desc__value">{{ plan.wholeFee ? `${fmtMoney(plan.wholeFee)} 元` : '不设保底' }}</div>
            </div>
            <div class="ui-desc__item">
              <div class="ui-desc__label">月摊方式</div>
              <div class="ui-desc__value">{{ monthlyText(plan) }}</div>
            </div>
            <div class="ui-desc__item">
              <div class="ui-desc__label">税点</div>
              <div class="ui-desc__value">{{ plan.taxRate ?? 0 }}%</div>
            </div>

            <template v-if="plan.bizType === '灵活用工'">
              <div class="ui-desc__item">
                <div class="ui-desc__label">灵工指导价（执行价来源）</div>
                <div class="ui-desc__value">{{ guideText(plan) }}</div>
              </div>
              <div class="ui-desc__item">
                <div class="ui-desc__label">结算账期</div>
                <div class="ui-desc__value">随关联合同账期</div>
              </div>
            </template>

            <template v-if="plan.bizType === '员工福利'">
              <div class="ui-desc__item">
                <div class="ui-desc__label">服务费计提</div>
                <div class="ui-desc__value">按代收代付金额 × {{ Number(plan.ratio) || 0 }}%</div>
              </div>
              <div class="ui-desc__item">
                <div class="ui-desc__label">福利包目录</div>
                <div class="ui-desc__value">{{ (plan.welfarePkgs || []).length }} 项（福利项目只读继承）</div>
              </div>
            </template>

            <template v-if="plan.bizType === '人才测评'">
              <div class="ui-desc__item">
                <div class="ui-desc__label">计价单位</div>
                <div class="ui-desc__value">{{ plan.priceUnit || '元/人次' }}</div>
              </div>
              <div class="ui-desc__item">
                <div class="ui-desc__label">结算账期</div>
                <div class="ui-desc__value">{{ plan.settleCycle || '—' }}</div>
              </div>
              <div class="ui-desc__item">
                <div class="ui-desc__label">开票主体</div>
                <div class="ui-desc__value">{{ plan.invoiceEntity || '—' }}</div>
              </div>
              <div class="ui-desc__item">
                <div class="ui-desc__label">起订量</div>
                <div class="ui-desc__value">{{ plan.minQty || 0 }} 人次（立项低于此数拦截）</div>
              </div>
              <div class="ui-desc__item">
                <div class="ui-desc__label">量表数量</div>
                <div class="ui-desc__value">{{ (plan.assessGuide || []).length }} 个</div>
              </div>
            </template>

            <template v-if="plan.bizType === '招聘服务'">
              <div class="ui-desc__item">
                <div class="ui-desc__label">保底</div>
                <div class="ui-desc__value">
                  {{ Number(plan.floor) > 0 ? `${fmtMoney(plan.floor)} 元（低于保底按保底收）` : '不设保底' }}
                </div>
              </div>
              <div class="ui-desc__item">
                <div class="ui-desc__label">分期节点</div>
                <div class="ui-desc__value">{{ splitTextFull(plan) }}</div>
              </div>
              <div class="ui-desc__item">
                <div class="ui-desc__label">保证期</div>
                <div class="ui-desc__value">{{ plan.guaranteeDays || 0 }} 天（期内离职触发冲抵）</div>
              </div>
              <div class="ui-desc__item">
                <div class="ui-desc__label">结算账期</div>
                <div class="ui-desc__value">{{ plan.settleCycle || '—' }}</div>
              </div>
              <div class="ui-desc__item">
                <div class="ui-desc__label">开票主体</div>
                <div class="ui-desc__value">{{ plan.invoiceEntity || '—' }}</div>
              </div>
              <div class="ui-desc__item">
                <div class="ui-desc__label">收几次钱</div>
                <div class="ui-desc__value">{{ (plan.milestones || []).length }} 次，由节点事件触发，不按月</div>
              </div>
            </template>

            <template v-if="plan.bizType === '培训服务'">
              <div class="ui-desc__item">
                <div class="ui-desc__label">课程包</div>
                <div class="ui-desc__value">
                  {{ (plan.trainItems || []).length }} 门，其中
                  {{ (plan.trainItems || []).filter((x) => (x.direct || '客户付费') === '客户付费').length }} 门出应收
                </div>
              </div>
              <div class="ui-desc__item">
                <div class="ui-desc__label">计费口径</div>
                <div class="ui-desc__value">计费人数 × 单价 + 超额人数 × 超额单价</div>
              </div>
              <div class="ui-desc__item">
                <div class="ui-desc__label">客户确认</div>
                <div class="ui-desc__value">只减不增（min 结业人数, 确认人数）</div>
              </div>
              <div class="ui-desc__item">
                <div class="ui-desc__label">出账触发</div>
                <div class="ui-desc__value">班期结课（归集账期 = 结课日所在月）</div>
              </div>
              <div class="ui-desc__item">
                <div class="ui-desc__label">结算账期</div>
                <div class="ui-desc__value">{{ plan.settleCycle || '—' }}</div>
              </div>
              <div class="ui-desc__item">
                <div class="ui-desc__label">开票主体</div>
                <div class="ui-desc__value">{{ plan.invoiceEntity || '—' }}</div>
              </div>
            </template>
          </div>

          <div class="plan-form-section">阶梯优惠</div>
          <div v-if="(plan.tiers || []).length" class="plan-table-wrap">
            <table class="ui-table plan-table">
              <thead>
                <tr>
                  <th>人数区间</th>
                  <th class="plan-num">单价（元/人）</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(t, i) in plan.tiers" :key="i">
                  <td>{{ t.from }} - {{ t.to >= 9999 ? '以上' : t.to }} 人</td>
                  <td class="plan-num">{{ fmtMoney(t.price) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div v-else class="plan-empty-text">未设置阶梯，按基础单价计价</div>

          <div class="plan-form-section">城市价格</div>
          <div class="plan-table-wrap">
            <table class="ui-table plan-table">
              <thead>
                <tr>
                  <th>城市</th>
                  <th class="plan-num">单价 / 综合报价（元）</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(c, i) in plan.cities || []" :key="i">
                  <td>{{ c.city }}</td>
                  <td class="plan-num">{{ fmtMoney(c.price) }}</td>
                </tr>
                <tr v-if="!(plan.cities || []).length">
                  <td colspan="2"><div class="plan-empty-text">暂无城市价格</div></td>
                </tr>
              </tbody>
            </table>
          </div>

          <template v-if="plan.bizType === '员工福利'">
            <div class="plan-form-section">福利包目录（福利项目按此试算与计价）</div>
            <div v-if="(plan.welfarePkgs || []).length" class="plan-table-wrap">
              <table class="ui-table plan-table">
                <thead>
                  <tr>
                    <th>业务线</th>
                    <th>福利包 / 产品</th>
                    <th>计价单位</th>
                    <th class="plan-num">基准价（元）</th>
                    <th>结算 / 等待期</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(x, i) in plan.welfarePkgs" :key="i">
                    <td><UiTag :text="x.line" :type="tagType(x.line)" /></td>
                    <td>{{ x.name }}</td>
                    <td>{{ x.unit }}</td>
                    <td class="plan-num">{{ fmtMoney(x.price) }}</td>
                    <td>{{ x.settle || (x.wait ? `等待期 ${x.wait} 天` : '—') }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div v-else class="plan-empty-text">未配置福利包</div>
          </template>

          <template v-if="plan.bizType === '人才测评'">
            <div class="plan-form-section">量表目录（立项时按此快照生成「参评人 × 量表」计费人次）</div>
            <div v-if="(plan.assessGuide || []).length" class="plan-table-wrap">
              <table class="ui-table plan-table">
                <thead>
                  <tr>
                    <th>编码</th>
                    <th>量表名称</th>
                    <th>供应商</th>
                    <th>报告级别</th>
                    <th class="plan-num">量采价</th>
                    <th class="plan-num">销售价</th>
                    <th class="plan-num">单人次毛利</th>
                    <th>个人报告</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(x, i) in assessRows" :key="i">
                    <td><span class="pv-strong">{{ x.code }}</span></td>
                    <td>{{ x.name }}</td>
                    <td><UiTag :text="x.vendor" :type="tagType(x.vendor)" /></td>
                    <td>{{ x.level }}</td>
                    <td class="plan-num">{{ fmtMoney(x.vendPrice) }}</td>
                    <td class="plan-num">{{ fmtMoney(x.salePrice) }}</td>
                    <td class="plan-num">{{ fmtMoney(x.gp) }}（{{ x.rate }}）</td>
                    <td>{{ x.includeReport ? '含' : '不含' }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div v-else class="plan-empty-text">未配置量表，项目立项时无法选择测评工具</div>
          </template>

          <template v-if="plan.bizType === '培训服务'">
            <div class="plan-form-section">课程包目录（班期结课时按此快照 × 计费人数计价）</div>
            <div v-if="(plan.trainItems || []).length" class="plan-table-wrap">
              <table class="ui-table plan-table">
                <thead>
                  <tr>
                    <th>代码</th>
                    <th>课程名称</th>
                    <th>课时</th>
                    <th class="plan-num">单价（元/人）</th>
                    <th class="plan-num">含人数</th>
                    <th class="plan-num">超额单价</th>
                    <th>计费方向</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(x, i) in plan.trainItems" :key="i">
                    <td><span class="pv-strong">{{ x.code }}</span></td>
                    <td>{{ x.name }}</td>
                    <td>{{ Number(x.hours) || 0 }}</td>
                    <td class="plan-num">{{ fmtMoney(x.price) }}</td>
                    <td class="plan-num">{{ Number(x.include) > 0 ? x.include : '—' }}</td>
                    <td class="plan-num">{{ Number(x.include) > 0 ? fmtMoney(x.overPrice) : '—' }}</td>
                    <td><UiTag :text="x.direct || '客户付费'" :type="tagType(x.direct || '客户付费')" /></td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div v-else class="plan-empty-text">尚未配置课程包，方案无法按班期计价</div>
            <div v-if="(plan.trainItems || []).length" class="plan-muted-note">
              「含在服务费」「内部承担」的课程包不生成结算单，只把讲师、场地、教材成本计入项目毛利。含人数为 0
              表示全部按单价计，不设超额档。
            </div>
          </template>
        </div>
      </div>

      <div class="ui-card plan-detail-card">
        <div class="ui-card__head">其他费用</div>
        <div class="ui-card__body plan-detail-body">
          <div v-if="(plan.extras || []).length" class="plan-table-wrap">
            <table class="ui-table plan-table">
              <thead>
                <tr>
                  <th>费用名称</th>
                  <th class="plan-num">金额（元）</th>
                  <th>周期</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(x, i) in plan.extras" :key="i">
                  <td>{{ x.name }}</td>
                  <td class="plan-num">{{ fmtMoney(x.amount) }}</td>
                  <td><UiTag :text="x.cycle" :type="tagType(x.cycle)" /></td>
                </tr>
              </tbody>
            </table>
          </div>
          <div v-else class="plan-empty-text">无独立费用项</div>
          <div class="ui-desc plan-desc-2" style="margin-top: 16px">
            <div class="ui-desc__item">
              <div class="ui-desc__label">补缴服务费</div>
              <div class="ui-desc__value">
                {{ plan.makeupFee ? `${fmtMoney(plan.makeupFee)} 元 / ${plan.makeupMode || '人'}` : '不收取' }}
              </div>
            </div>
            <div class="ui-desc__item">
              <div class="ui-desc__label">档案服务</div>
              <div class="ui-desc__value">
                {{ plan.archive ? `提供，${fmtMoney(plan.archiveFee)} 元/人/月` : '不提供' }}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="plan-detail-side">
      <div class="ui-card plan-side-card">
        <div class="ui-card__head">关联项目（只读反查）</div>
        <div class="ui-card__body">
          <template v-if="projects.length">
            <div class="plan-table-wrap plan-table-wrap--mini">
              <table class="ui-table plan-table plan-mini-table">
                <thead>
                  <tr>
                    <th>项目编码</th>
                    <th>项目名称</th>
                    <th>客户</th>
                    <th>状态</th>
                    <th class="plan-num">已出账单（含税）</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="x in projects" :key="x.no">
                    <td><span class="pv-strong">{{ x.no }}</span></td>
                    <td>{{ x.name }}</td>
                    <td>{{ x.customer }}</td>
                    <td><UiTag :text="x.status" :type="tagType(x.status)" /></td>
                    <td class="plan-num">{{ x.amount ? fmtMoney(x.amount) : '—' }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div class="plan-muted-note">
              项目按立项时的方案版本快照执行；此处调价不影响已立项项目，改价请「复制为新方案」。
            </div>
          </template>
          <div v-else class="plan-empty-text">尚无项目引用该方案，可自由调价或删除。</div>
          <div class="plan-muted-note">项目是唯一聚合容器；本表由项目侧回写，方案侧不维护。</div>
        </div>
      </div>

      <div class="ui-card plan-side-card">
        <div class="ui-card__head">版本</div>
        <div class="ui-card__body">
          <div class="plan-status-flow">
            <div class="plan-status-row">
              <span class="plan-status-dot plan-status-dot--on"></span>
              <div class="plan-status-body">
                <div class="plan-status-title">{{ plan.version || 'v1.0' }} · 启用（当前）</div>
                <div class="plan-status-desc">生效 {{ plan.effective || '—' }}；已立项项目按本版快照执行</div>
              </div>
            </div>
            <div class="plan-status-row">
              <span class="plan-status-dot"></span>
              <div class="plan-status-body">
                <div class="plan-status-title">改价须升版</div>
                <div class="plan-status-desc">保存为新版本后，旧版本仍对已立项项目生效，不回溯</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="ui-card plan-side-card">
        <div class="ui-card__head">计费示例</div>
        <div class="ui-card__body">
          <div class="plan-muted-note" style="margin: 0 0 8px">
            {{
              plan.bizType === '灵活用工'
                ? '示例口径仅用于核对报价结构；实际按账期内有验收记录的人数与项目起止月数计算'
                : '按 100 人、月薪 8000 元、上海口径估算，仅用于核对报价结构'
            }}
          </div>
          <div v-for="(b, i) in estimate.blocks" :key="i" class="plan-est-block" :class="`plan-est-block--${b.type}`">
            <template v-for="(part, j) in b.parts" :key="j">
              <b v-if="part.strong">{{ part.text }}</b>
              <span v-else-if="part.muted" class="plan-est-muted">{{ part.text }}</span>
              <span v-else>{{ part.text }}</span>
            </template>
          </div>
          <div class="plan-muted-note">
            {{
              plan.bizType === '灵活用工'
                ? '人月计费：本账期有验收通过记录的人员去重计数，不满月按整月计，同一人多个点位不重复计；人员报酬为代收代付，不计入服务费。'
                : '实际账单按在岗人数、社保基数与增减员计算，代收代付部分不计入服务费。'
            }}
          </div>
        </div>
      </div>

      <div class="ui-card plan-side-card">
        <div class="ui-card__head">出账情况</div>
        <div class="ui-card__body">
          <div class="plan-status-flow">
            <div class="plan-status-row">
              <span class="plan-status-dot plan-status-dot--on"></span>
              <div class="plan-status-body">
                <div class="plan-status-title">已产生 {{ plan.bills || 0 }} 期账单</div>
                <div class="plan-status-desc">
                  {{
                    plan.bills
                      ? '已有账单引用该方案，删除会破坏历史账单，请使用「停用」。'
                      : '尚未出账，可直接删除。'
                  }}
                </div>
              </div>
            </div>
            <div class="plan-status-row">
              <span class="plan-status-dot"></span>
              <div class="plan-status-body">
                <div class="plan-status-title">方案状态：{{ plan.status }}</div>
                <div class="plan-status-desc">
                  {{ plan.status === '启用' ? '参与本月的账单计算。' : '停用后不再生成新账单，历史账单保留。' }}
                </div>
              </div>
            </div>
          </div>
          <div class="plan-side-actions">
            <button v-if="plan.status === '启用'" type="button" class="ui-btn ui-btn--default" @click="emit('stop')">停用方案</button>
            <button v-else type="button" class="ui-btn ui-btn--primary" @click="emit('start')">启用方案</button>
            <button type="button" class="ui-btn ui-btn--danger" @click="emit('remove')">删除</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import UiTag from '@/components/ui/UiTag.vue'
import {
  estimateOf,
  fmtMoney,
  guideText,
  monthlyText,
  priceBookRows,
  priceText,
  splitTextFull,
  tagType
} from '../helpers'

const props = defineProps({
  plan: { type: Object, required: true },
  projects: { type: Array, default: () => [] }
})
const emit = defineEmits(['stop', 'start', 'remove'])

const priceRows = computed(() =>
  priceBookRows(props.plan).map((r) => {
    const gp = r.sale - r.cost
    const rate = r.sale > 0 ? `${((gp / r.sale) * 100).toFixed(0)}%` : '—'
    return { ...r, gp, rate }
  })
)

const assessRows = computed(() =>
  (props.plan.assessGuide || []).map((x) => {
    const sale = Number(x.salePrice) || 0
    const vend = Number(x.vendPrice) || 0
    const gp = sale - vend
    const rate = sale ? `${((gp / sale) * 100).toFixed(1)}%` : '—'
    return { ...x, gp, rate }
  })
)

const estimate = computed(() => estimateOf(props.plan))
</script>

<style scoped>
.plan-detail-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 360px;
  gap: 16px;
  align-items: start;
}
.plan-detail-main {
  min-width: 0;
}
.plan-detail-side {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 16px;
  position: sticky;
  top: 16px;
}
.plan-detail-card {
  margin-bottom: 16px;
}
.plan-detail-card:last-child {
  margin-bottom: 0;
}
.plan-detail-body {
  padding: 20px;
}
.plan-card-hint {
  font-size: 12px;
  font-weight: 400;
  color: var(--muted-foreground);
}
.plan-desc-2 {
  --desc-cols: 2;
}
.plan-form-section {
  margin: 18px 0 8px;
  font-size: 12px;
  color: var(--muted-foreground);
}
.plan-table-wrap {
  width: 100%;
  overflow-x: auto;
  border: 1px solid var(--card-border);
  border-radius: var(--radius-lg);
}
.plan-table-wrap--mini {
  border: 0;
  overflow: visible;
}
.plan-table th {
  height: 40px;
  padding: 0 8px;
  white-space: nowrap;
}
.plan-table td {
  height: 44px;
  padding: 0 8px;
  vertical-align: middle;
}
.plan-num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.plan-empty-text {
  font-size: 12px;
  color: var(--muted-foreground);
}
.plan-muted-note {
  margin-top: 8px;
  font-size: 12px;
  color: var(--muted-foreground);
  line-height: 1.7;
}
.plan-side-card .ui-card__head {
  min-height: 46px;
  padding: 0 16px;
  font-size: 14px;
}
.plan-side-card .ui-card__body {
  padding: 16px;
}
.plan-mini-table {
  width: 100%;
  table-layout: fixed;
  font-size: 11px;
}
.plan-mini-table th {
  height: auto;
  padding: 5px 4px;
  font-size: 11px;
  white-space: normal;
  line-height: 1.4;
  vertical-align: bottom;
}
.plan-mini-table td {
  height: auto;
  padding: 7px 4px;
  font-size: 11px;
  line-height: 1.5;
  vertical-align: top;
  word-break: break-word;
  border-bottom: 0;
}
.plan-mini-table th:nth-child(1),
.plan-mini-table td:nth-child(1) {
  width: 25%;
  white-space: nowrap;
}
.plan-mini-table th:nth-child(2),
.plan-mini-table td:nth-child(2) {
  width: 27%;
}
.plan-mini-table th:nth-child(3),
.plan-mini-table td:nth-child(3) {
  width: 17%;
}
.plan-mini-table th:nth-child(4),
.plan-mini-table td:nth-child(4) {
  width: 14%;
}
.plan-mini-table th:nth-child(5),
.plan-mini-table td:nth-child(5) {
  width: 17%;
}
.plan-mini-table td:nth-child(5) {
  white-space: nowrap;
}
.plan-mini-table :deep(.ui-tag) {
  padding: 0 4px;
  font-size: 10px;
  line-height: 18px;
  white-space: nowrap;
}
.plan-status-flow {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.plan-status-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}
.plan-status-dot {
  width: 8px;
  height: 8px;
  margin-top: 6px;
  border-radius: 999px;
  background: var(--border, #d9d9d9);
  flex: none;
}
.plan-status-dot--on {
  background: var(--primary);
}
.plan-status-body {
  min-width: 0;
}
.plan-status-title {
  font-size: 13px;
  line-height: 1.5;
}
.plan-status-desc {
  font-size: 12px;
  color: var(--muted-foreground);
  line-height: 1.6;
}
.plan-side-actions {
  display: flex;
  gap: 8px;
  margin-top: 16px;
}
.plan-est-block {
  font-size: 12px;
  line-height: 1.9;
  word-break: break-word;
  overflow-wrap: anywhere;
}
.plan-est-block--subhead {
  margin-top: 6px;
  color: var(--muted-foreground);
}
.plan-est-block--summary {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--divider-color);
  font-size: 13px;
}
.plan-est-muted {
  color: var(--muted-foreground);
}
.plan-est-block b {
  font-family: var(--font-number);
  font-weight: 600;
}
@media (max-width: 1230px) {
  .plan-detail-grid {
    grid-template-columns: minmax(0, 1fr) 320px;
  }
  .plan-detail-side {
    position: static;
  }
}
@media (max-width: 1060px) {
  .plan-detail-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
