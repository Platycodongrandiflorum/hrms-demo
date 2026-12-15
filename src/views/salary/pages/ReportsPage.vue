<template>
  <div>
    <PageHead title="薪资报表">
      <button type="button" class="ui-btn ui-btn--default" @click="resetFilters">重置筛选</button>
      <button type="button" class="ui-btn ui-btn--primary" :disabled="!includedRuns.length && !excludedRuns.length" @click="openExport">导出报表</button>
    </PageHead>

    <div class="sal-launch">
      <div class="sal-launch__field">
        <span>账期</span>
        <input v-model="period" type="month" class="ui-input" style="width: 140px" />
      </div>
      <div class="sal-launch__field">
        <span>出账对象</span>
        <select v-model="dimFilter" class="ui-select" style="width: 140px">
          <option value="">全部出账对象</option>
          <option value="company">本公司成本</option>
          <option value="client">客户账单</option>
        </select>
      </div>
      <div class="sal-launch__field">
        <span>薪资组</span>
        <select v-model="groupFilter" class="ui-select" style="width: 170px">
          <option value="">全部薪资组</option>
          <option v-for="g in sal.groups" :key="g.id" :value="g.id">{{ g.name }}</option>
        </select>
      </div>
      <div class="sal-launch__state">
        <span class="sal-scope-pill" :class="scope.cls">{{ scope.label }}</span>
        <span style="margin-left: 8px">{{ scope.desc }}</span>
      </div>
      <div class="sal-launch__act">
        <label class="sal-chip" :class="{ 'is-on': includeDraft, 'is-warn': !includeDraft && unlockedRuns.length }">
          <input v-model="includeDraft" type="checkbox" style="margin: 0" />
          含未锁定组<span v-if="unlockedRuns.length" style="margin-left: 2px">（{{ unlockedRuns.length }}）</span>
        </label>
      </div>
    </div>

    <div class="sal-stats sal-stats--4">
      <div class="sal-stat">
        <div class="sal-stat__label">应发合计</div>
        <div class="sal-stat__value">￥{{ money(kpi.gross) }}</div>
        <div class="sal-stat__sub">纳入 {{ includedRuns.length }} 组 · {{ kpi.people }} 人{{ excludedRuns.length && !includeDraft ? ` · 未纳入 ${excludedRuns.length} 组` : '' }}</div>
      </div>
      <div class="sal-stat">
        <div class="sal-stat__label">个人社保（代扣）</div>
        <div class="sal-stat__value">￥{{ money(kpi.social) }}</div>
        <div class="sal-stat__sub">社保公积金个人缴纳部分</div>
      </div>
      <div class="sal-stat">
        <div class="sal-stat__label">代扣个税</div>
        <div class="sal-stat__value">￥{{ money(kpi.tax) }}</div>
        <div class="sal-stat__sub">按累计预扣法计算</div>
      </div>
      <div class="sal-stat">
        <div class="sal-stat__label">实发合计</div>
        <div class="sal-stat__value is-primary">￥{{ money(kpi.net) }}</div>
        <div class="sal-stat__sub">应发合计 - 个人社保 - 个税</div>
      </div>
    </div>

    <div class="ui-card">
      <div class="ui-card__body">
        <div class="sal-tabs">
          <button v-for="t in TABS" :key="t.key" type="button" class="sal-tabs__i" :class="{ 'is-on': tab === t.key }" @click="switchTab(t.key)">
            {{ t.label }}
          </button>
        </div>

        <!-- 薪资组汇总 -->
        <template v-if="tab === 'group'">
          <div class="pv-table-wrap">
            <table class="ui-table ui-table--wide">
              <thead>
                <tr>
                  <th style="width: 190px">薪资组</th>
                  <th style="width: 150px">出账对象</th>
                  <th style="width: 62px" class="sal-num">人数</th>
                  <th style="width: 120px" class="sal-num">应发合计</th>
                  <th style="width: 110px" class="sal-num">个税（代扣）</th>
                  <th style="width: 120px" class="sal-num">实发合计</th>
                  <th style="width: 110px" class="sal-num">人均应发</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="r in groupRows" :key="r.key" :class="{ 'sal-muted': !r.included }">
                  <td>
                    <div class="pv-cell">
                      <div class="pv-cell__main pv-strong">
                        {{ r.name }}
                        <span v-if="!r.included" class="sal-mini-tag is-warn">未纳入</span>
                      </div>
                      <div class="pv-cell__sub">{{ r.code }} · {{ r.runId }}</div>
                    </div>
                  </td>
                  <td>{{ r.dim }}</td>
                  <td class="sal-num">{{ r.people }}</td>
                  <td class="sal-num">{{ money(r.gross) }}</td>
                  <td class="sal-num">{{ money(r.tax) }}</td>
                  <td class="sal-num">{{ money(r.net) }}</td>
                  <td class="sal-num">{{ money(r.avg) }}</td>
                </tr>
                <tr v-if="groupRows.length" class="sal-total-row">
                  <td colspan="2">合计（纳入 {{ includedRuns.length }} 组）</td>
                  <td class="sal-num">{{ kpi.people }}</td>
                  <td class="sal-num">{{ money(kpi.gross) }}</td>
                  <td class="sal-num">{{ money(kpi.tax) }}</td>
                  <td class="sal-num">{{ money(kpi.net) }}</td>
                  <td class="sal-num">{{ money(kpi.people ? kpi.gross / kpi.people : 0) }}</td>
                </tr>
                <tr v-if="!groupRows.length"><td colspan="7"><div class="pv-empty-cell">该账期暂无算薪记录，请先在「一键算薪」完成计算</div></td></tr>
              </tbody>
            </table>
          </div>
          <div class="sal-note">口径：按薪资组汇总当期应发、代扣个税与实发；默认仅纳入已锁定薪资组，勾选「含未锁定组」后未锁定组的数据一并计入合计（表中不再标记「未纳入」）。</div>
        </template>

        <!-- 部门汇总 -->
        <template v-else-if="tab === 'dept'">
          <div class="pv-table-wrap">
            <table class="ui-table ui-table--wide">
              <thead>
                <tr>
                  <th style="width: 110px">部门</th>
                  <th style="width: 190px">项目 / 所属薪资组</th>
                  <th style="width: 62px" class="sal-num">人数</th>
                  <th style="width: 120px" class="sal-num">应发合计</th>
                  <th style="width: 120px" class="sal-num">个人社保（代扣）</th>
                  <th style="width: 110px" class="sal-num">个税（代扣）</th>
                  <th style="width: 120px" class="sal-num">实发合计</th>
                  <th style="width: 110px" class="sal-num">人均</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="r in deptRows" :key="r.dept">
                  <td class="pv-strong">{{ r.dept }}</td>
                  <td>{{ r.groups.join('、') }}</td>
                  <td class="sal-num">{{ r.people }}</td>
                  <td class="sal-num">{{ money(r.gross) }}</td>
                  <td class="sal-num">{{ money(r.social) }}</td>
                  <td class="sal-num">{{ money(r.tax) }}</td>
                  <td class="sal-num">{{ money(r.net) }}</td>
                  <td class="sal-num">{{ money(r.people ? r.gross / r.people : 0) }}</td>
                </tr>
                <tr v-if="deptRows.length" class="sal-total-row">
                  <td colspan="2">合计</td>
                  <td class="sal-num">{{ deptTotal.people }}</td>
                  <td class="sal-num">{{ money(deptTotal.gross) }}</td>
                  <td class="sal-num">{{ money(deptTotal.social) }}</td>
                  <td class="sal-num">{{ money(deptTotal.tax) }}</td>
                  <td class="sal-num">{{ money(deptTotal.net) }}</td>
                  <td class="sal-num">{{ money(deptTotal.people ? deptTotal.gross / deptTotal.people : 0) }}</td>
                </tr>
                <tr v-if="!deptRows.length"><td colspan="8"><div class="pv-empty-cell">暂无部门汇总数据</div></td></tr>
              </tbody>
            </table>
          </div>
          <div class="sal-note">口径：按人员所属部门汇总当期算薪明细；一个部门跨多个薪资组时在「项目 / 所属薪资组」列合并展示。个人社保仅含个人缴纳部分，不含单位部分。</div>
        </template>

        <!-- 应发构成 -->
        <template v-else-if="tab === 'cost'">
          <div class="cost-layout">
            <div class="cost-block">
              <div class="cost-block__title">固定项 <small>小计 ￥{{ money(cost.fixedTotal) }} · 占应发 {{ cost.fixedPct }}%</small></div>
              <div v-for="x in cost.fixed" :key="x.name" class="sal-bar-row">
                <div class="sal-bar-row__label">{{ x.name }}<small>{{ x.code }}</small></div>
                <div class="sal-bar-row__track"><div class="sal-bar-row__fill is-fixed" :style="{ width: barW(x.amount) }"></div></div>
                <div class="sal-bar-row__val">{{ money(x.amount) }}<small>{{ pctOf(x.amount) }}%</small></div>
              </div>
            </div>
            <div class="cost-block">
              <div class="cost-block__title">浮动项 <small>小计 ￥{{ money(cost.floatTotal) }} · 占应发 {{ cost.floatPct }}%</small></div>
              <div v-for="x in cost.float" :key="x.name" class="sal-bar-row">
                <div class="sal-bar-row__label">{{ x.name }}<small>{{ x.code }}</small></div>
                <div class="sal-bar-row__track"><div class="sal-bar-row__fill is-float" :style="{ width: barW(x.amount) }"></div></div>
                <div class="sal-bar-row__val">{{ money(x.amount) }}<small>{{ pctOf(x.amount) }}%</small></div>
              </div>
            </div>
            <div class="cost-block">
              <div class="cost-block__title">扣减项 <small>小计 -￥{{ money(cost.deductTotal) }} · 占应发 {{ cost.deductPct }}%</small></div>
              <div v-for="x in cost.deduct" :key="x.name" class="sal-bar-row">
                <div class="sal-bar-row__label">{{ x.name }}<small>{{ x.code }}</small></div>
                <div class="sal-bar-row__track"><div class="sal-bar-row__fill is-deduct" :style="{ width: barW(x.amount) }"></div></div>
                <div class="sal-bar-row__val">-{{ money(x.amount) }}<small>{{ pctOf(x.amount) }}%</small></div>
              </div>
            </div>
          </div>
          <div class="sal-summary" style="margin: 14px 0 0">
            <div class="sal-summary__item">应发合计 <b class="is-primary">￥{{ money(cost.gross) }}</b></div>
            <div class="sal-summary__div"></div>
            <div class="sal-summary__item">固定占比 <b>{{ cost.fixedPct }}%</b></div>
            <div class="sal-summary__div"></div>
            <div class="sal-summary__item">浮动占比 <b>{{ cost.floatPct }}%</b></div>
            <div class="sal-summary__div"></div>
            <div class="sal-summary__item">扣减占比 <b class="is-warn">{{ cost.deductPct }}%</b></div>
          </div>
          <div class="sal-note">口径：应发构成按当期纳入统计的人员薪资明细逐项汇总；固定项 = 基本工资 + 岗位工资 + 固定补贴，浮动项 = 绩效奖金 + 加班费 + 销售提成 + 其他补贴，扣减项 = 事假 / 病假 / 旷工 / 迟到扣款合计（以负数体现）。占比分母为应发合计。</div>
        </template>

        <!-- 个税汇总 -->
        <template v-else-if="tab === 'tax'">
          <div class="pv-table-wrap">
            <table class="ui-table ui-table--wide">
              <thead>
                <tr>
                  <th style="width: 200px">累计预扣税率档</th>
                  <th style="width: 80px" class="sal-num">人数</th>
                  <th style="width: 130px" class="sal-num">税额合计</th>
                  <th>税额占比</th>
                  <th style="width: 120px" class="sal-num">人均税额</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="b in taxRows" :key="b.name">
                  <td>
                    <div class="pv-cell">
                      <div class="pv-cell__main pv-strong">{{ b.name }}</div>
                      <div class="pv-cell__sub">预扣率 {{ b.rate }}</div>
                    </div>
                  </td>
                  <td class="sal-num">{{ b.count }}</td>
                  <td class="sal-num">{{ money(b.tax) }}</td>
                  <td>
                    <div class="tax-share">
                      <div class="sal-bar-row__track" style="flex: 1"><div class="sal-bar-row__fill" :style="{ width: b.share + '%' }"></div></div>
                      <span>{{ b.share }}%</span>
                    </div>
                  </td>
                  <td class="sal-num">{{ money(b.count ? b.tax / b.count : 0) }}</td>
                </tr>
                <tr v-if="taxRows.length" class="sal-total-row">
                  <td>合计</td>
                  <td class="sal-num">{{ taxTotal.count }}</td>
                  <td class="sal-num">{{ money(taxTotal.tax) }}</td>
                  <td>100%</td>
                  <td class="sal-num">{{ money(taxTotal.count ? taxTotal.tax / taxTotal.count : 0) }}</td>
                </tr>
                <tr v-if="!taxRows.length"><td colspan="5"><div class="pv-empty-cell">当期无达到起征点的人员，暂无个税数据</div></td></tr>
              </tbody>
            </table>
          </div>
          <div class="sal-note">口径：按人员应纳税所得额（应发 - 个人社保 - 5,000 元起征点）划分累计预扣税率档，汇总各档人数与税额；未达起征点人员不计入本表。个税按累计预扣法预扣，年度汇算清缴由员工个人办理。</div>
        </template>

        <!-- 月度趋势 -->
        <template v-else>
          <div class="trend-list">
            <div v-for="t in trendRows" :key="t.period" class="trend-row" :class="{ 'is-on': t.period === period, 'is-empty': !t.runs }" @click="pickPeriod(t)">
              <div class="sal-bar-row__label">
                {{ t.label }}
                <small>{{ t.runs ? `${t.runs} 个薪资组 · ${t.people} 人` : '无算薪记录' }}</small>
              </div>
              <div class="sal-bar-row__track"><div class="sal-bar-row__fill" :class="t.included ? '' : 'is-gray'" :style="{ width: trendW(t.gross) }"></div></div>
              <div class="sal-bar-row__val">
                {{ t.runs ? `￥${money(t.gross)}` : '—' }}
                <small v-if="t.runs && !t.included">未锁定未纳入</small>
                <small v-else-if="t.period === period">当前账期</small>
              </div>
            </div>
          </div>
          <div class="sal-note">口径：近 6 期应发合计（默认仅统计已锁定薪资组，勾选「含未锁定组」后灰色柱体部分计入）；点击某一期可切换当前账期。{{ trendNote }}</div>
        </template>
      </div>
    </div>

    <!-- 导出弹窗 -->
    <UiModal v-model="exportModal" title="导出薪资报表" size="lg">
      <div class="sal-info-box">
        <span class="sal-info-box__icon">i</span>
        <span>当前页签：<b>{{ tabLabel }}</b> · {{ period }}。导出按所选账期范围、统计范围与字段生成文件；按人导出 ≥ 40 行时记录导出日志，身份证号、银行卡号默认不导出。</span>
      </div>
      <div class="sal-form-grid">
        <div class="ui-field">
          <div class="ui-field__label">账期范围<span class="sal-req">*</span></div>
          <div class="sal-radio-row">
            <label><input v-model="expRange" type="radio" value="current" /> 当前账期</label>
            <label><input v-model="expRange" type="radio" value="3" /> 近 3 期</label>
            <label><input v-model="expRange" type="radio" value="6" /> 近 6 期</label>
            <label><input v-model="expRange" type="radio" value="custom" /> 自定义</label>
          </div>
          <input v-if="expRange === 'custom'" v-model="expCustomPeriod" type="month" class="ui-input" style="width: 150px; margin-top: 6px" />
        </div>
        <div class="ui-field">
          <div class="ui-field__label">统计范围</div>
          <div class="sal-radio-row">
            <label><input v-model="expScope" type="radio" value="locked" /> 仅已锁定</label>
            <label><input v-model="expScope" type="radio" value="all" /> 含未锁定</label>
          </div>
          <div class="sal-note" style="margin-top: 4px">{{ expScope === 'all' ? '未锁定薪资组数据一并导出。' : '仅导出已锁定薪资组数据，未锁定组不计入。' }}</div>
        </div>
        <div class="ui-field">
          <div class="ui-field__label">导出粒度</div>
          <div class="sal-radio-row">
            <label><input v-model="expGrain" type="radio" value="group" /> 按薪资组</label>
            <label><input v-model="expGrain" type="radio" value="dept" /> 按部门</label>
            <label><input v-model="expGrain" type="radio" value="person" /> 按人员</label>
          </div>
          <div class="sal-note" style="margin-top: 4px">{{ expGrain === 'person' ? '按人导出工号、姓名、部门与应发/社保/个税/实发明细。' : '按当前页签口径汇总导出。' }}</div>
        </div>
        <div class="ui-field">
          <div class="ui-field__label">文件格式</div>
          <div class="sal-radio-row">
            <label><input v-model="expFormat" type="radio" value="csv" /> CSV</label>
            <label><input v-model="expFormat" type="radio" value="xls" /> Excel（.xls 兼容）</label>
          </div>
        </div>
      </div>
      <div class="ui-field" style="margin-top: 12px">
        <div class="ui-field__label">包含字段 <small class="sal-muted">已选 {{ expFields.length }} / {{ expAllFields.length }}</small></div>
        <div class="sal-check-grid sal-check-grid--4">
          <label v-for="f in expAllFields" :key="f" class="sal-check-item" :class="{ 'is-on': expFields.includes(f) }">
            <input v-model="expFields" type="checkbox" :value="f" style="margin-top: 2px" />
            <span class="sal-check-item__body"><span class="sal-check-item__main">{{ f }}</span></span>
          </label>
        </div>
        <div class="sal-note">{{ expGrain === 'person' ? '按人员导出时按人工资明细字段输出，包含所选字段中的金额项。' : '未勾选的字段不会出现在导出文件中；账期列固定导出。' }}</div>
      </div>
      <div class="ui-field" style="margin-top: 12px">
        <div class="ui-field__label">文件名</div>
        <div style="display: flex; align-items: center; gap: 8px">
          <input v-model.trim="expFilename" class="ui-input" style="flex: 1" placeholder="请输入导出文件名" />
          <span class="sal-muted">.{{ expFormat }}</span>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="exportModal = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="confirmExport">确认导出</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { usePeopleStore } from '@/stores/people'
import { useSalaryStore } from '@/stores/salary'
import { clientById, round2 } from '../seed'
import PageHead from '@/components/ui/PageHead.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { toastOk, toastInfo } from '@/utils/toast'
import { csvDownload } from '@/views/attendance/data'

const people = usePeopleStore()
const sal = useSalaryStore()
onMounted(() => sal.ensureSeeded(people.employees))

const TABS = [
  { key: 'group', label: '薪资组汇总' },
  { key: 'dept', label: '部门汇总' },
  { key: 'cost', label: '应发构成' },
  { key: 'tax', label: '个税汇总' },
  { key: 'trend', label: '月度趋势' }
]
const TAX_BUCKETS = [
  { name: '不超过 3,000 元', rate: '3%', min: 0, max: 3000 },
  { name: '3,000 ~ 12,000 元', rate: '10%', min: 3000, max: 12000 },
  { name: '12,000 ~ 25,000 元', rate: '20%', min: 12000, max: 25000 },
  { name: '25,000 ~ 35,000 元', rate: '25%', min: 25000, max: 35000 },
  { name: '35,000 ~ 55,000 元', rate: '30%', min: 35000, max: 55000 },
  { name: '超过 55,000 元', rate: '35%', min: 55000, max: Infinity }
]

const period = ref('2026-11')
const dimFilter = ref('')
const groupFilter = ref('')
const includeDraft = ref(false)
const tab = ref('group')

function money(n) {
  return Number(n || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}
function resetFilters() {
  period.value = '2026-11'
  dimFilter.value = ''
  groupFilter.value = ''
  includeDraft.value = false
}
function switchTab(k) {
  tab.value = k
}
function pickPeriod(t) {
  if (!t.runs) return
  period.value = t.period
}
function shiftMonth(p, delta) {
  const [y, m] = p.split('-').map(Number)
  let idx = y * 12 + (m - 1) + delta
  const ny = Math.floor(idx / 12)
  const nm = (idx % 12) + 1
  return `${ny}-${String(nm).padStart(2, '0')}`
}
function groupOfRun(r) {
  return sal.groups.find((g) => g.id === r.groupId) || null
}
function runDim(r) {
  const g = groupOfRun(r)
  return g && g.dim === 'client' ? 'client' : 'company'
}
function dimLabel(r) {
  const g = groupOfRun(r)
  if (!g) return '—'
  if (g.dim === 'client') {
    const c = clientById(g.clientId)
    return `客户 · ${c ? c.short : g.clientName}`
  }
  return '本公司成本'
}

function runsOf(p, includeUnlocked) {
  return sal.runs.filter((r) => {
    if (r.period !== p) return false
    if (!includeUnlocked && r.status !== '已锁定') return false
    if (dimFilter.value && runDim(r) !== dimFilter.value) return false
    if (groupFilter.value !== '' && r.groupId !== Number(groupFilter.value)) return false
    return true
  })
}

const allRuns = computed(() => sal.runs.filter((r) => r.period === period.value && (!dimFilter.value || runDim(r) === dimFilter.value) && (groupFilter.value === '' || r.groupId === Number(groupFilter.value))))
const lockedRuns = computed(() => allRuns.value.filter((r) => r.status === '已锁定'))
const unlockedRuns = computed(() => allRuns.value.filter((r) => r.status !== '已锁定'))
const includedRuns = computed(() => (includeDraft.value ? allRuns.value : lockedRuns.value))
const excludedRuns = computed(() => (includeDraft.value ? [] : unlockedRuns.value))

const scope = computed(() => {
  if (!allRuns.value.length) return { label: '无记录', cls: '', desc: '该账期暂无符合条件的算薪记录' }
  if (!lockedRuns.value.length) return { label: '无已锁定', cls: 'is-warn', desc: '该账期薪资组均未锁定，无法纳入统计，请先锁定或勾选「含未锁定组」' }
  if (unlockedRuns.value.length && !includeDraft.value) {
    return { label: '含未锁定', cls: 'is-warn', desc: `已锁定 ${lockedRuns.value.length} 组纳入统计，另有 ${unlockedRuns.value.length} 组未锁定未纳入` }
  }
  if (unlockedRuns.value.length && includeDraft.value) {
    return { label: '含未锁定', cls: 'is-warn', desc: `已锁定 ${lockedRuns.value.length} 组、未锁定 ${unlockedRuns.value.length} 组，共 ${allRuns.value.length} 组全部纳入统计` }
  }
  return { label: '全部锁定', cls: 'is-ok', desc: `已锁定 ${lockedRuns.value.length} 组，全部纳入统计` }
})

function totalsOf(runs) {
  return runs.reduce((acc, r) => {
    acc.people += r.people != null ? r.people : r.count
    acc.gross += r.gross
    acc.social += r.social || 0
    acc.tax += r.tax
    acc.net += r.net
    return acc
  }, { people: 0, gross: 0, social: 0, tax: 0, net: 0 })
}
const kpi = computed(() => totalsOf(includedRuns.value))

/* 薪资组汇总 */
const groupRows = computed(() => {
  const mk = (r, included) => {
    const g = groupOfRun(r)
    return {
      key: r.id, runId: r.id, included,
      name: r.groupName,
      code: g ? g.code : '—',
      dim: dimLabel(r),
      people: r.people != null ? r.people : r.count,
      gross: r.gross, tax: r.tax, net: r.net,
      avg: r.people ? r.gross / r.people : 0
    }
  }
  return [...includedRuns.value.map((r) => mk(r, true)), ...excludedRuns.value.map((r) => mk(r, false))]
})

/* 部门汇总 */
function deptRowsOf(runs) {
  const map = {}
  runs.forEach((r) => {
    r.payslips.forEach((p) => {
      const d = map[p.dept] || (map[p.dept] = { dept: p.dept, groups: [], people: 0, gross: 0, social: 0, tax: 0, net: 0 })
      if (!d.groups.includes(r.groupName)) d.groups.push(r.groupName)
      d.people += 1
      d.gross += p.gross
      d.social += p.social
      d.tax += p.tax
      d.net += p.net
    })
  })
  return Object.values(map).sort((a, b) => b.gross - a.gross)
}
const deptRows = computed(() => deptRowsOf(includedRuns.value))
const deptTotal = computed(() =>
  deptRows.value.reduce((acc, r) => {
    acc.people += r.people; acc.gross += r.gross; acc.social += r.social; acc.tax += r.tax; acc.net += r.net
    return acc
  }, { people: 0, gross: 0, social: 0, tax: 0, net: 0 })
)

/* 应发构成 */
const cost = computed(() => {
  const sum = { base: 0, post: 0, allowance: 0, perf: 0, otPay: 0, salesBonus: 0, other: 0, deduct: 0 }
  includedRuns.value.forEach((r) => {
    r.payslips.forEach((p) => {
      sum.base += p.base; sum.post += p.post; sum.allowance += p.allowance
      sum.perf += p.perf; sum.otPay += p.otPay; sum.salesBonus += p.salesBonus || 0; sum.other += p.other || 0
      sum.deduct += (p.leaveDeduct || 0) + (p.sickDeduct || 0) + (p.absentDeduct || 0) + (p.lateDeduct || 0)
    })
  })
  const fixed = [
    { name: '基本工资', code: 'base', amount: round2(sum.base) },
    { name: '岗位工资', code: 'post', amount: round2(sum.post) },
    { name: '固定补贴', code: 'allowance', amount: round2(sum.allowance) }
  ]
  const float = [
    { name: '绩效奖金', code: 'perf', amount: round2(sum.perf) },
    { name: '加班费', code: 'otPay', amount: round2(sum.otPay) },
    { name: '销售提成', code: 'salesBonus', amount: round2(sum.salesBonus) },
    { name: '其他补贴', code: 'other', amount: round2(sum.other) }
  ].filter((x) => x.amount > 0 || x.code === 'perf' || x.code === 'otPay')
  const deduct = [
    { name: '考勤扣款（事假 / 病假 / 旷工 / 迟到）', code: 'attendanceDeduct', amount: round2(sum.deduct) }
  ]
  const fixedTotal = round2(fixed.reduce((s, x) => s + x.amount, 0))
  const floatTotal = round2(float.reduce((s, x) => s + x.amount, 0))
  const deductTotal = round2(deduct.reduce((s, x) => s + x.amount, 0))
  const gross = round2(kpi.value.gross)
  const pct = (v) => (gross ? Math.round((v / gross) * 1000) / 10 : 0)
  return {
    fixed, float, deduct, fixedTotal, floatTotal, deductTotal, gross,
    fixedPct: pct(fixedTotal), floatPct: pct(floatTotal), deductPct: pct(deductTotal)
  }
})
const costMax = computed(() => Math.max(1, cost.value.fixedTotal, cost.value.floatTotal, cost.value.deductTotal))
function barW(v) {
  return `${Math.min(100, Math.round((v / costMax.value) * 100))}%`
}
function pctOf(v) {
  const g = cost.value.gross
  return g ? Math.round((v / g) * 1000) / 10 : 0
}

/* 个税汇总 */
const taxRows = computed(() => {
  const buckets = TAX_BUCKETS.map((b) => ({ ...b, count: 0, tax: 0, share: 0 }))
  includedRuns.value.forEach((r) => {
    r.payslips.forEach((p) => {
      if (!(p.tax > 0)) return
      const t = p.taxable || 0
      const b = buckets.find((x) => t > x.min && t <= x.max) || buckets.find((x) => t <= x.min) || buckets[buckets.length - 1]
      b.count += 1
      b.tax += p.tax
    })
  })
  const total = buckets.reduce((s, b) => s + b.tax, 0)
  return buckets.filter((b) => b.count > 0).map((b) => ({
    ...b, tax: round2(b.tax), share: total ? Math.round((b.tax / total) * 1000) / 10 : 0
  }))
})
const taxTotal = computed(() => taxRows.value.reduce((acc, b) => { acc.count += b.count; acc.tax += b.tax; return acc }, { count: 0, tax: 0 }))

/* 月度趋势 */
const trendRows = computed(() => {
  const months = []
  for (let i = 5; i >= 0; i--) months.push(shiftMonth(period.value, -i))
  const rows = months.map((p) => {
    const all = sal.runs.filter((r) => r.period === p && (!dimFilter.value || runDim(r) === dimFilter.value) && (groupFilter.value === '' || r.groupId === Number(groupFilter.value)))
    const inc = includeDraft.value ? all : all.filter((r) => r.status === '已锁定')
    const t = totalsOf(inc)
    return {
      period: p, label: `${p.slice(0, 4)} 年 ${p.slice(5)} 月`,
      runs: all.length, people: t.people, gross: t.gross, included: all.length > 0 && inc.length === all.length
    }
  })
  return rows
})
const trendMax = computed(() => Math.max(1, ...trendRows.value.map((t) => t.gross)))
function trendW(v) {
  return `${Math.min(100, Math.round((v / trendMax.value) * 100))}%`
}
const trendNote = computed(() => {
  const zero = trendRows.value.filter((t) => !t.runs).length
  return zero ? `近 6 期中有 ${zero} 期无算薪记录。` : ''
})

/* 导出 */
const exportModal = ref(false)
const expRange = ref('current')
const expCustomPeriod = ref('2026-11')
const expScope = ref('locked')
const expGrain = ref('group')
const expFormat = ref('csv')
const expFilename = ref('')
const expFields = ref([])
const tabLabel = computed(() => (TABS.find((t) => t.key === tab.value) || {}).label || '')
const CANON = {
  group: ['人数', '应发合计', '个税（代扣）', '实发合计', '人均应发'],
  dept: ['人数', '应发合计', '个人社保（代扣）', '个税（代扣）', '实发合计', '人均'],
  cost: ['类别', '项目', '金额', '占应发比'],
  tax: ['税率档', '预扣率', '人数', '税额合计', '税额占比', '人均税额'],
  trend: ['人数', '应发合计', '实发合计', '人均应发']
}
const expAllFields = computed(() => CANON[tab.value] || [])
watch([tab], () => { expFields.value = [...expAllFields.value] })
watch(expRange, (v) => {
  if (v === 'current') expCustomPeriod.value = period.value
  if (v === '3') expCustomPeriod.value = shiftMonth(period.value, -2)
  if (v === '6') expCustomPeriod.value = shiftMonth(period.value, -5)
})
function defaultFilename() {
  return `薪资报表_${tabLabel.value}_${period.value}`
}
function openExport() {
  expRange.value = 'current'
  expCustomPeriod.value = period.value
  expScope.value = includeDraft.value ? 'all' : 'locked'
  expGrain.value = 'group'
  expFormat.value = 'csv'
  expFilename.value = defaultFilename()
  expFields.value = [...expAllFields.value]
  exportModal.value = true
}

function expPeriods() {
  if (tab.value === 'trend' || expRange.value === 'current') return [period.value]
  if (expRange.value === '3') return [shiftMonth(period.value, -2), shiftMonth(period.value, -1), period.value]
  if (expRange.value === '6') return Array.from({ length: 6 }, (_, i) => shiftMonth(period.value, -5 + i))
  return [expCustomPeriod.value || period.value]
}

function tabExportFor(p, includeUnlocked, grain) {
  const runs = sal.runs.filter((r) => {
    if (r.period !== p) return false
    if (!includeUnlocked && r.status !== '已锁定') return false
    if (dimFilter.value && runDim(r) !== dimFilter.value) return false
    if (groupFilter.value !== '' && r.groupId !== Number(groupFilter.value)) return false
    return true
  })
  if (grain === 'person') {
    const headers = ['账期', '薪资组', '工号', '姓名', '部门', '应发合计', '个人社保', '个税', '实发合计']
    const rows = []
    runs.forEach((r) => r.payslips.forEach((x) => rows.push([p, r.groupName, x.empNo, x.name, x.dept, x.gross, x.social, x.tax, x.net])))
    return { headers, rows }
  }
  if (tab.value === 'group') {
    const headers = ['账期', '薪资组', '出账对象', '人数', '应发合计', '个税（代扣）', '实发合计', '人均应发']
    const rows = runs.map((r) => [p, r.groupName, dimLabel(r), r.people != null ? r.people : r.count, r.gross, r.tax, r.net, round2(r.people ? r.gross / r.people : 0)])
    return { headers, rows }
  }
  if (tab.value === 'dept') {
    const headers = ['账期', '部门', '所属薪资组', '人数', '应发合计', '个人社保（代扣）', '个税（代扣）', '实发合计', '人均']
    const rows = deptRowsOf(runs).map((d) => [p, d.dept, d.groups.join('、'), d.people, d.gross, d.social, d.tax, d.net, round2(d.people ? d.gross / d.people : 0)])
    return { headers, rows }
  }
  if (tab.value === 'tax') {
    const buckets = TAX_BUCKETS.map((b) => ({ ...b, count: 0, tax: 0 }))
    runs.forEach((r) => r.payslips.forEach((x) => {
      if (!(x.tax > 0)) return
      const t = x.taxable || 0
      const b = buckets.find((y) => t > y.min && t <= y.max) || buckets.find((y) => t <= y.min) || buckets[buckets.length - 1]
      b.count += 1; b.tax += x.tax
    }))
    const total = buckets.reduce((s, b) => s + b.tax, 0)
    const headers = ['账期', '税率档', '预扣率', '人数', '税额合计', '税额占比', '人均税额']
    const rows = buckets.filter((b) => b.count > 0).map((b) => [
      p, b.name, b.rate, b.count, round2(b.tax), `${total ? Math.round((b.tax / total) * 1000) / 10 : 0}%`, round2(b.count ? b.tax / b.count : 0)
    ])
    return { headers, rows }
  }
  if (tab.value === 'cost') {
    const sum = { base: 0, post: 0, allowance: 0, perf: 0, otPay: 0, salesBonus: 0, other: 0, deduct: 0 }
    runs.forEach((r) => r.payslips.forEach((x) => {
      sum.base += x.base; sum.post += x.post; sum.allowance += x.allowance
      sum.perf += x.perf; sum.otPay += x.otPay; sum.salesBonus += x.salesBonus || 0; sum.other += x.other || 0
      sum.deduct += (x.leaveDeduct || 0) + (x.sickDeduct || 0) + (x.absentDeduct || 0) + (x.lateDeduct || 0)
    }))
    const gross = runs.reduce((s, r) => s + r.gross, 0)
    const items = [
      ['固定项', '基本工资', sum.base], ['固定项', '岗位工资', sum.post], ['固定项', '固定补贴', sum.allowance],
      ['浮动项', '绩效奖金', sum.perf], ['浮动项', '加班费', sum.otPay], ['浮动项', '销售提成', sum.salesBonus], ['浮动项', '其他补贴', sum.other],
      ['扣减项', '考勤扣款', -sum.deduct]
    ]
    const headers = ['账期', '类别', '项目', '金额', '占应发比']
    const rows = items.map(([cat, name, amt]) => [p, cat, name, round2(amt), `${gross ? Math.round((Math.abs(amt) / gross) * 1000) / 10 : 0}%`])
    rows.push([p, '汇总', '应发合计', round2(gross), '100%'])
    return { headers, rows }
  }
  // trend
  const t = totalsOf(runs)
  return { headers: ['账期', '人数', '应发合计', '实发合计', '人均应发'], rows: [[p, t.people, round2(t.gross), round2(t.net), round2(t.people ? t.gross / t.people : 0)]] }
}

function confirmExport() {
  if (!expFilename.value) { toastInfo('请填写导出文件名'); return }
  if (!expFields.value.length) { toastInfo('请至少勾选一个导出字段'); return }
  const periods = expPeriods()
  const includeUnlocked = expScope.value === 'all'
  const grain = expGrain.value

  let headers = []
  let rows = []
  periods.forEach((p) => {
    const one = tabExportFor(p, includeUnlocked, grain)
    if (grain === 'person') {
      headers = one.headers
      rows = rows.concat(one.rows)
      return
    }
    const keepIdx = one.headers.map((h, i) => (i === 0 || expFields.value.includes(h) ? i : -1)).filter((i) => i >= 0)
    headers = keepIdx.map((i) => one.headers[i])
    rows = rows.concat(one.rows.map((r) => keepIdx.map((i) => r[i])))
  })
  const lines = [headers.join(','), ...rows.map((r) => r.map((c) => {
    const s = c == null ? '' : String(c)
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }).join(','))]
  const ext = expFormat.value === 'xls' ? 'xls' : 'csv'
  csvDownload(`${expFilename.value}.${ext}`, lines)
  exportModal.value = false
  toastOk(`已导出 ${rows.length} 行数据，文件已开始下载`)
  if (grain === 'person' && rows.length >= 40) {
    toastInfo(`按人导出 ${rows.length} 行，已记录导出日志`)
  }
}
</script>

<style scoped>
.cost-layout { display: flex; flex-direction: column; gap: 4px; }
.cost-block { padding: 10px 14px; border: 1px solid #f0f0f0; border-radius: 8px; margin-bottom: 8px; }
.cost-block__title { font-size: 13px; font-weight: 600; color: #1f1f1f; margin-bottom: 4px; }
.cost-block__title small { font-weight: 400; color: #8c8c8c; margin-left: 6px; font-size: 12px; }
.tax-share { display: flex; align-items: center; gap: 8px; font-size: 12px; color: #595959; }
.trend-list { padding: 4px 2px; }
.trend-row { display: grid; grid-template-columns: 180px 1fr 170px; gap: 12px; align-items: center; padding: 9px 8px; border-radius: 6px; cursor: pointer; }
.trend-row:hover { background: #f7f9ff; }
.trend-row.is-on { background: #f0f5ff; }
.trend-row.is-empty { cursor: default; }
.trend-row.is-empty:hover { background: transparent; }
</style>
