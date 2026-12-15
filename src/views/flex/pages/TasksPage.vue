<template>
  <div>
    <PageHead title="任务管理">
      <button type="button" class="ui-btn ui-btn--primary" @click="openNew">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14" /></svg>
        新建任务包
      </button>
    </PageHead>

    <div class="ui-tabs tm-tabs" style="margin-bottom: 12px">
      <button type="button" class="ui-tabs__tab" :aria-selected="tab === 'list'" @click="switchTab('list')">任务包（{{ store.tasks.length }}）</button>
      <button type="button" class="ui-tabs__tab" :aria-selected="tab === 'pool'" @click="switchTab('pool')">任务大厅（{{ poolList.length }}）</button>
    </div>

    <template v-if="tab === 'list'">
      <div class="ui-card">
        <div class="ui-card__body" style="padding-bottom: 16px">
          <div class="pv-toolbar">
            <div class="pv-filters">
              <div class="pv-filter">
                <span class="pv-filter__label">任务包 / 岗位 / 点位</span>
                <input v-model="draft.kw" class="ui-input pv-filter__ctrl" placeholder="输入任务号、岗位或点位" @keyup.enter="apply" />
              </div>
              <div class="pv-filter">
                <span class="pv-filter__label">状态</span>
                <div class="pv-filter__ctrl">
                  <select v-model="draft.status" class="ui-select" @change="apply">
                    <option value="">全部状态</option>
                    <option>待发布</option><option>招募中</option><option>已满员</option><option>已结束</option><option>已撤回</option>
                  </select>
                </div>
              </div>
              <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
              <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
            </div>
            <span class="ui-text--tertiary">共 {{ filtered.length }} 条</span>
          </div>
        </div>

        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead>
              <tr>
                <th>任务包</th>
                <th>点位</th>
                <th>验收单位</th>
                <th>计价</th>
                <th>指导价偏离</th>
                <th>名额</th>
                <th>周期 / 时段</th>
                <th>状态</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="t in pageRows" :key="t.id">
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-strong pv-num">{{ t.id }}</div>
                    <div class="pv-cell__sub">{{ t.post }} · {{ projectOf(t)?.name }}</div>
                  </div>
                </td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main">{{ projectOf(t)?.customer || '—' }}</div>
                    <div class="pv-cell__sub">{{ siteOf(t)?.city || '—' }} · {{ siteOf(t)?.addr || '' }}</div>
                  </div>
                </td>
                <td>{{ acceptUnitText(t) }}</td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main">{{ priceMode(t) }}</div>
                    <div class="pv-cell__sub pv-num">{{ priceText(t) }}</div>
                  </div>
                </td>
                <td><UiTag :text="devLabel(t)" :type="devTone(t)" /></td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-num">{{ t.filled }} / {{ t.quota }}</div>
                    <div class="pv-cell__sub">剩余 {{ Math.max(0, t.quota - t.filled) }}</div>
                  </div>
                </td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-num">{{ t.periodStart }} ~ {{ t.periodEnd }}</div>
                    <div class="pv-cell__sub">{{ t.shiftStart ? `每日 ${t.shiftStart}~${t.shiftEnd}` : '不限定到场时段' }}</div>
                  </div>
                </td>
                <td><UiTag :text="t.status" :type="tagOf(t.status)" /></td>
                <td>
                  <div class="pv-ops">
                    <button type="button" class="ui-btn ui-btn--link" @click="openDetail(t)">详情</button>
                    <button v-if="t.status === '待发布'" type="button" class="ui-btn ui-btn--link" @click="publish(t)">发布</button>
                    <button v-if="t.status === '招募中' && t.filled < t.quota" type="button" class="ui-btn ui-btn--link" @click="openOrderModal(t, '指派')">指派</button>
                    <button v-if="['招募中', '已满员', '待发布'].includes(t.status)" type="button" class="ui-btn ui-btn--link" style="color: var(--palette-error-6)" @click="askWithdraw(t)">撤回</button>
                  </div>
                </td>
              </tr>
              <tr v-if="!pageRows.length"><td colspan="9"><div class="pv-empty-cell">没有符合条件的任务包</div></td></tr>
            </tbody>
          </table>
        </div>
        <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
      </div>
    </template>

    <template v-else>
      <div class="tm-pool-head">
        <span class="ui-text--tertiary">仅展示状态为招募中且未满员的任务包；接单或指派仅可选择协议齐套、实名认证完成、城市与技能匹配的零工。</span>
      </div>
      <div v-if="poolList.length" class="tm-pool">
        <div v-for="t in poolList" :key="t.id" class="ui-card tm-pool-card">
          <div class="tm-pool-card__top">
            <div>
              <div class="tm-pool-card__title">{{ t.post }} · {{ siteOf(t)?.city }} · {{ siteOf(t)?.addr }}</div>
              <div class="tm-pool-card__sub pv-num">{{ t.id }} · {{ projectOf(t)?.name }}</div>
            </div>
            <UiTag :text="`剩 ${Math.max(0, t.quota - t.filled)} 人`" type="warning" />
          </div>
          <div class="tm-pool-card__meta">
            <div>计价 {{ priceText(t) }}（{{ priceMode(t) }}）</div>
            <div>验收 {{ acceptUnitText(t) }}</div>
            <div class="pv-num">周期 {{ t.periodStart }} ~ {{ t.periodEnd }} · {{ t.shiftStart ? `${t.shiftStart}~${t.shiftEnd}` : '不限时段' }}</div>
            <div>接单单位 {{ t.minOrder || '按人' }} · 协议 {{ t.agreeType }}</div>
            <div>方案指导价 {{ guideText(guideOfTask(t)) }} · <UiTag :text="devLabel(t)" :type="devTone(t)" /></div>
          </div>
          <div class="tm-pool-card__ops">
            <button type="button" class="ui-btn ui-btn--primary" @click="openOrderModal(t, '接单')">接单</button>
            <button type="button" class="ui-btn ui-btn--default" @click="openOrderModal(t, '指派')">指派</button>
            <button type="button" class="ui-btn ui-btn--link" @click="openDetail(t)">详情</button>
          </div>
        </div>
      </div>
      <div v-else class="ui-card tm-pool-empty">
        <div class="tm-pool-empty__title">任务大厅暂时没有可接任务</div>
        <div class="ui-text--tertiary">先把任务包发布为招募中，即可出现在任务大厅。</div>
      </div>
    </template>

    <!-- 任务包详情 -->
    <UiModal v-model="detailOpen" :title="`任务包 ${target.id || ''}`" size="lg">
      <div class="ui-desc">
        <div class="ui-desc__item"><div class="ui-desc__label">所属项目</div><div class="ui-desc__value">{{ projectOf(target)?.name || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">点位</div><div class="ui-desc__value">{{ siteOf(target)?.city || '—' }} · {{ siteOf(target)?.addr || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value"><UiTag :text="target.status || ''" :type="tagOf(target.status)" /></div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">验收单位</div><div class="ui-desc__value">{{ acceptUnitText(target) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">计价单位</div><div class="ui-desc__value">{{ priceMode(target) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">执行价</div><div class="ui-desc__value pv-num">{{ priceText(target) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">方案指导价</div><div class="ui-desc__value">{{ guideText(guideOfTask(target)) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">指导价偏离</div><div class="ui-desc__value"><UiTag :text="devLabel(target)" :type="devTone(target)" /></div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">偏离原因</div><div class="ui-desc__value">{{ target.devReason || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">包周期</div><div class="ui-desc__value pv-num">{{ target.periodStart }} ~ {{ target.periodEnd }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">每日时段</div><div class="ui-desc__value">{{ target.shiftStart ? `${target.shiftStart} ~ ${target.shiftEnd}` : '不限定' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">名额</div><div class="ui-desc__value pv-num">{{ target.filled }} / {{ target.quota }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">接单单位</div><div class="ui-desc__value">{{ target.minOrder || '按人' }}<span v-if="Number(target.targetQty) > 0"> · 目标 {{ target.targetQty }} {{ target.qtyUnit }}</span></div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">结算周期</div><div class="ui-desc__value">{{ target.settleCycle || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">最晚验收日</div><div class="ui-desc__value pv-num">{{ target.acceptDeadline || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">协议要求</div><div class="ui-desc__value">{{ target.agreeType }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">发布人</div><div class="ui-desc__value">{{ target.publisher }} · {{ target.publishedAt || '未发布' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">验收累计</div><div class="ui-desc__value pv-num">{{ target.accShift || 0 }} 班 / {{ target.accPiece || 0 }} {{ target.qtyUnit || '件' }}</div></div>
      </div>
      <div class="pv-section" style="margin-top: 16px">
        <div class="pv-section__title">岗位要求</div>
        <div class="ui-alert ui-alert--info"><span>{{ target.need || '无特殊要求' }}</span></div>
        <div class="ui-text--tertiary" style="margin-top: 8px">技能：{{ (target.skillReq || []).join('、') || '不限' }}<span v-if="target.certReq"> · 证书：{{ target.certReq }}</span></div>
      </div>
      <div class="pv-section" style="margin-top: 16px">
        <div class="pv-section__title">履约记录</div>
        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead><tr><th>报验单</th><th>零工</th><th>验收量</th><th>状态</th></tr></thead>
            <tbody>
              <tr v-for="o in taskOrders" :key="o.id">
                <td class="pv-num">{{ o.id }}</td>
                <td>{{ store.workerById(o.worker)?.name || '—' }}</td>
                <td class="pv-num">{{ o.verifyShift || 0 }} 班 / {{ money(o.verifyPiece || 0) }} {{ target.qtyUnit || '件' }}</td>
                <td><UiTag :text="o.acceptStatus" :type="tagOf(o.acceptStatus)" /></td>
              </tr>
              <tr v-if="!taskOrders.length"><td colspan="4"><div class="pv-empty-cell">暂无履约记录</div></td></tr>
            </tbody>
          </table>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="detailOpen = false">关闭</button>
      </template>
    </UiModal>

    <!-- 接单 / 指派 -->
    <UiModal v-model="orderOpen" :title="`${orderWay}：${orderTaskRow.post || ''}`" size="lg">
      <div class="ui-text--tertiary" style="margin-bottom: 10px">
        {{ orderTaskRow.id }} · {{ siteOf(orderTaskRow)?.city }} · 剩余 {{ Math.max(0, (orderTaskRow.quota || 0) - (orderTaskRow.filled || 0)) }} 人
      </div>
      <div class="pv-table-wrap">
        <table class="ui-table">
          <thead><tr><th style="width: 48px">选择</th><th>零工</th><th>主体</th><th>技能 / 证件</th><th>履约 / 评分</th></tr></thead>
          <tbody>
            <tr v-for="w in eligibleList" :key="w.id">
              <td><input v-model="orderWorker" type="radio" :value="w.id" name="tm-order-worker" /></td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-strong">{{ w.name }}</div>
                  <div class="pv-cell__sub pv-num">{{ w.id }} · {{ w.city }}</div>
                </div>
              </td>
              <td><UiTag :text="w.entityType" /></td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ (w.skills || []).join(' / ') || '—' }}</div>
                  <div class="pv-cell__sub">{{ w.cert || '无证件' }}</div>
                </div>
              </td>
              <td class="pv-num">{{ w.orderCount || 0 }} 次 / {{ w.rating ? w.rating.toFixed(1) : '—' }}</td>
            </tr>
            <tr v-if="!eligibleList.length"><td colspan="5"><div class="pv-empty-cell">没有符合条件且协议齐套的零工</div></td></tr>
          </tbody>
        </table>
      </div>
      <div class="ui-text--tertiary" style="font-size: 12px; margin-top: 10px">仅显示「主协议 + 实名授权齐备、状态可接单、城市匹配、技能符合岗位要求」的零工；操作后生成待报验记录。</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="orderOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" :disabled="!eligibleList.length" @click="doOrder">确认{{ orderWay }}</button>
      </template>
    </UiModal>

    <!-- 新建任务包 -->
    <UiModal v-model="formOpen" title="新建任务包" size="xl">
      <div class="pv-form-grid">
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">所属项目</label>
          <select v-model="form.project" class="ui-select" @change="onProjectChange">
            <option v-for="p in activeProjects" :key="p.id" :value="p.id">{{ p.name }}</option>
          </select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">服务点位</label>
          <select v-model="form.site" class="ui-select" :class="{ 'ui-input--error': errors.site }">
            <option v-for="s in formSites" :key="s.id" :value="s.id">{{ s.city }} · {{ s.addr }}</option>
          </select>
          <div v-if="errors.site" class="ui-field__error">{{ errors.site }}</div>
          <div class="ui-text--tertiary" style="font-size: 12px; margin-top: 4px">点位决定了默认带出的城市指导价</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">岗位</label>
          <select v-model="form.post" class="ui-select" :class="{ 'ui-input--error': errors.post }">
            <option v-for="p in POSTS" :key="p" :value="p">{{ p }}</option>
          </select>
          <div v-if="errors.post" class="ui-field__error">{{ errors.post }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">名额（人）</label>
          <input v-model.number="form.quota" type="number" min="1" class="ui-input" :class="{ 'ui-input--error': errors.quota }" />
          <div v-if="errors.quota" class="ui-field__error">{{ errors.quota }}</div>
        </div>
        <div class="ui-field pv-span-2">
          <label class="ui-field__label ui-field__label--required">验收方式</label>
          <div class="tm-radio-group">
            <label class="tm-radio"><input v-model="form.acceptUnit" type="radio" value="班次" />按班次验收（验人到岗）</label>
            <label class="tm-radio"><input v-model="form.acceptUnit" type="radio" value="件量" />按件量验收（验成果）</label>
          </div>
          <div class="ui-text--tertiary" style="font-size: 12px; margin-top: 4px">客户怎么确认「这段算完成了」；验收方式与计价方式相互独立</div>
        </div>
        <div class="ui-field pv-span-2">
          <label class="ui-field__label ui-field__label--required">计价方式</label>
          <div class="tm-radio-group">
            <label class="tm-radio"><input v-model="form.priceUnit" type="radio" value="班次" />按班次</label>
            <label class="tm-radio"><input v-model="form.priceUnit" type="radio" value="件量" />按件量</label>
            <label class="tm-radio"><input v-model="form.priceUnit" type="radio" value="混合" />班次 + 件量（混合）</label>
          </div>
          <div class="ui-text--tertiary" style="font-size: 12px; margin-top: 4px">计价方式和验收方式相互独立：分拣就是「验人到岗 + 按件算钱」</div>
        </div>
      </div>

      <div class="ui-alert ui-alert--info" style="margin-top: 12px">
        <span>方案指导价（{{ formCity }}）：<b>{{ guideText(formGuide) }}</b>　执行价可偏离，偏离需在下方填写原因。</span>
      </div>

      <div class="tm-form-section">时段部分 · 客户按「来了几班」确认</div>
      <div class="pv-form-grid">
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">包周期开始</label>
          <input v-model="form.periodStart" type="date" class="ui-input" :class="{ 'ui-input--error': errors.periodStart }" />
          <div v-if="errors.periodStart" class="ui-field__error">{{ errors.periodStart }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">包周期结束</label>
          <input v-model="form.periodEnd" type="date" class="ui-input" :class="{ 'ui-input--error': errors.periodEnd }" />
          <div v-if="errors.periodEnd" class="ui-field__error">{{ errors.periodEnd }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">每日到场开始</label>
          <input v-model="form.shiftStart" type="time" class="ui-input" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">每日到场结束</label>
          <input v-model="form.shiftEnd" type="time" class="ui-input" />
        </div>
        <div v-if="form.priceUnit !== '件量'" class="ui-field">
          <label class="ui-field__label">班次单价（元 / 班）</label>
          <input v-model.number="form.shiftPrice" type="number" min="0" class="ui-input" />
        </div>
      </div>

      <template v-if="form.priceUnit !== '班次'">
        <div class="tm-form-section">计量部分 · 钱按「做了多少件」结算</div>
        <div class="pv-form-grid">
          <div class="ui-field">
            <label class="ui-field__label">计量单位</label>
            <select v-model="form.qtyUnit" class="ui-select">
              <option v-for="u in QTY_UNITS" :key="u" :value="u">{{ u }}</option>
            </select>
          </div>
          <div class="ui-field">
            <label class="ui-field__label">目标件量</label>
            <input v-model.number="form.targetQty" type="number" min="0" class="ui-input" />
          </div>
          <div class="ui-field">
            <label class="ui-field__label">件量单价（元 / {{ form.qtyUnit }}）</label>
            <input v-model.number="form.piecePrice" type="number" min="0" step="0.01" class="ui-input" />
          </div>
        </div>
      </template>

      <div v-if="formDevText" class="tm-dev">相对指导价偏离：<b>{{ formDevText }}</b>　请在「偏离原因」说明</div>

      <div class="tm-form-section">接单与结算</div>
      <div class="pv-form-grid">
        <div class="ui-field">
          <label class="ui-field__label">接单单位</label>
          <select v-model="form.minOrder" class="ui-select">
            <option v-for="m in MIN_ORDERS" :key="m" :value="m">{{ m }}</option>
          </select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">结算周期</label>
          <select v-model="form.settleCycle" class="ui-select">
            <option v-for="s in SETTLE_CYCLES" :key="s" :value="s">{{ s }}</option>
          </select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">最晚验收日</label>
          <input v-model="form.acceptDeadline" type="date" class="ui-input" />
          <div class="ui-text--tertiary" style="font-size: 12px; margin-top: 4px">超过该日期未验收的记录不进入当期结算</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">协议要求</label>
          <select v-model="form.agreeType" class="ui-select">
            <option>劳务协议</option><option>个体户·委托代征</option>
          </select>
        </div>
        <div class="ui-field pv-span-2">
          <label class="ui-field__label" :class="{ 'ui-field__label--required': needDevReason }">偏离原因</label>
          <textarea v-model="form.devReason" class="ui-textarea" :class="{ 'ui-input--error': errors.devReason }" rows="2" placeholder="执行价与方案指导价不一致时必填，如：客户要求以件量为主，班次价下调" />
          <div v-if="errors.devReason" class="ui-field__error">{{ errors.devReason }}</div>
        </div>
        <div class="ui-field pv-span-2">
          <label class="ui-field__label">岗位要求</label>
          <textarea v-model="form.need" class="ui-textarea" rows="2" placeholder="如：客服经验 ≥1 年，需进场报备" />
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="formOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="save">保存任务包</button>
      </template>
    </UiModal>

    <UiConfirm
      v-model="withdrawOpen"
      title="撤回任务包"
      :text="`确定撤回任务包 ${withdrawTarget.id || ''} 吗？撤回后零工将无法继续报名。`"
      ok-text="撤回"
      danger
      @confirm="doWithdraw"
    />
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiConfirm from '@/components/ui/UiConfirm.vue'
import { useFlexStore } from '@/stores/flex'
import { money, today } from '@/utils/bizFormat'
import { toastErr, toastOk, toastWarn } from '@/utils/toast'
import { tagOf } from '../tag'

const POSTS = ['客服', '分拣', '理货', '收银', '促销', '包装', '仓管', '内容审核']
const QTY_UNITS = ['件', '单', '箱']
const MIN_ORDERS = ['按人', '单班', '整包']
const SETTLE_CYCLES = ['月结 15 天', '月结 30 天', '按批次']

const store = useFlexStore()
const tab = ref('list')
const draft = reactive({ kw: '', status: '' })
const applied = reactive({ kw: '', status: '' })
const page = ref(1)
const size = ref(10)

const poolList = computed(() => store.tasks.filter((t) => t.status === '招募中' && t.filled < t.quota))

const filtered = computed(() =>
  store.tasks.filter((t) => {
    if (applied.status && t.status !== applied.status) return false
    if (applied.kw) {
      const site = siteOf(t)
      const hay = [t.id, t.post, site?.city, site?.addr, projectOf(t)?.name, projectOf(t)?.customer].join(' ')
      if (!hay.includes(applied.kw)) return false
    }
    return true
  })
)
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

function projectOf(t) {
  return store.projectById(t?.project)
}
function siteOf(t) {
  return store.siteById(t?.site)
}
function guideOfTask(t) {
  const rec = store.siteRec(t?.site)
  return rec ? store.guideOf(rec.project, rec.site.city) : null
}
function guideText(g) {
  if (!g) return '未设置该城市指导价'
  const seg = []
  if (Number(g.shift) > 0) seg.push(`${money(g.shift)} 元/班`)
  if (Number(g.piece) > 0) seg.push(`${g.piece} 元/${g.unit || '件'}`)
  return seg.join(' + ') || '—'
}
function acceptUnitText(t) {
  if (!t) return '—'
  const shift = t.acceptUnit === '班次' || t.priceUnit === '班次'
  const piece = t.acceptUnit === '件量' || t.priceUnit === '件量' || t.priceUnit === '混合'
  if (shift && piece) return `班次 + ${t.qtyUnit || '件'}`
  return shift ? '班次' : (t.qtyUnit || '件')
}
function priceMode(t) {
  return t.priceUnit === '件量' ? '按件量' : t.priceUnit === '混合' ? '班次 + 件量' : '按班次'
}
function priceText(t) {
  if (t.priceUnit === '件量') return `￥${t.piecePrice} / ${t.qtyUnit || '件'}`
  if (t.priceUnit === '混合') return `￥${money(t.shiftPrice)} / 班 + ￥${t.piecePrice} / ${t.qtyUnit || '件'}`
  return `￥${money(t.shiftPrice)} / 班`
}
function devInfo(t) {
  const g = guideOfTask(t)
  if (!g) return null
  const out = { shiftDev: null, pieceDev: null }
  if (Number(g.shift) > 0 && Number(t.shiftPrice) > 0) out.shiftDev = Math.round(((t.shiftPrice - g.shift) / g.shift) * 10000) / 100
  if (Number(g.piece) > 0 && Number(t.piecePrice) > 0) out.pieceDev = Math.round(((t.piecePrice - g.piece) / g.piece) * 10000) / 100
  return out
}
function devLabel(t) {
  const d = devInfo(t)
  if (!d) return '无指导价'
  const arr = []
  if (d.shiftDev !== null && Math.abs(d.shiftDev) >= 0.5) arr.push(`班次 ${d.shiftDev > 0 ? '+' : ''}${d.shiftDev}%`)
  if (d.pieceDev !== null && Math.abs(d.pieceDev) >= 0.5) arr.push(`件量 ${d.pieceDev > 0 ? '+' : ''}${d.pieceDev}%`)
  return arr.length ? `偏离 ${arr.join(' / ')}` : '与指导价一致'
}
function devTone(t) {
  const label = devLabel(t)
  if (label === '与指导价一致') return 'success'
  if (label === '无指导价') return 'outline'
  return 'warning'
}
function switchTab(v) {
  tab.value = v
  page.value = 1
}
function apply() {
  applied.kw = draft.kw.trim()
  applied.status = draft.status
  page.value = 1
}
function reset() {
  draft.kw = ''
  draft.status = ''
  apply()
}

/* ---------- 详情 ---------- */
const detailOpen = ref(false)
const target = ref({})
const taskOrders = computed(() => store.orders.filter((o) => o.task === target.value.id))
function openDetail(t) {
  target.value = { ...t }
  detailOpen.value = true
}

/* ---------- 发布 / 撤回 ---------- */
function publish(t) {
  store.publishTask(t.id)
  toastOk('任务包已发布到任务大厅')
}
const withdrawOpen = ref(false)
const withdrawTarget = ref({})
function askWithdraw(t) {
  withdrawTarget.value = t
  withdrawOpen.value = true
}
function doWithdraw() {
  store.withdrawTask(withdrawTarget.value.id)
  toastOk('任务包已撤回')
}

/* ---------- 接单 / 指派 ---------- */
const orderOpen = ref(false)
const orderTaskRow = ref({})
const orderWay = ref('指派')
const orderWorker = ref('')
const eligibleList = computed(() => store.eligibleWorkers(orderTaskRow.value))
function openOrderModal(t, way) {
  if (way === '接单' && (t.status !== '招募中' || t.filled >= t.quota)) {
    toastWarn('仅招募中且未满员的任务可以接单')
    return
  }
  if (t.filled >= t.quota) {
    toastWarn('任务名额已满，无法继续指派')
    return
  }
  const list = store.eligibleWorkers(t)
  if (!list.length) {
    toastWarn('没有符合条件且协议齐套的零工')
    return
  }
  orderTaskRow.value = t
  orderWay.value = way
  orderWorker.value = list[0].id
  orderOpen.value = true
}
function doOrder() {
  if (!orderWorker.value) return toastWarn('请选择零工')
  const r = orderWay.value === '接单'
    ? store.takeTask(orderTaskRow.value.id, orderWorker.value)
    : store.assignTask(orderTaskRow.value.id, orderWorker.value)
  if (!r.ok) return toastErr(r.reason)
  const w = store.workerById(orderWorker.value)
  orderOpen.value = false
  toastOk(`已${orderWay.value}：${w?.name || ''}，生成待报验记录`)
}

/* ---------- 新建任务包 ---------- */
const formOpen = ref(false)
const activeProjects = computed(() => store.projects.filter((p) => p.status !== '已结束'))
const form = reactive({})
const errors = reactive({ site: '', post: '', quota: '', periodStart: '', periodEnd: '', devReason: '' })
const formSites = computed(() => projectOf(form)?.sites || [])
const formCity = computed(() => formSites.value.find((s) => s.id === form.site)?.city || '—')
const formGuide = computed(() => {
  const p = projectOf(form)
  const s = formSites.value.find((x) => x.id === form.site)
  return p && s ? store.guideOf(p, s.city) : null
})
const formDev = computed(() => {
  const g = formGuide.value
  if (!g) return { text: '', need: false }
  const arr = []
  let need = false
  if (Number(g.shift) > 0 && Number(form.shiftPrice) > 0) {
    const d = Math.round(((form.shiftPrice - g.shift) / g.shift) * 10000) / 100
    arr.push(`班次 ${d > 0 ? '+' : ''}${d}%`)
    if (Math.abs(d) >= 0.5) need = true
  }
  if (Number(g.piece) > 0 && Number(form.piecePrice) > 0) {
    const d = Math.round(((form.piecePrice - g.piece) / g.piece) * 10000) / 100
    arr.push(`件量 ${d > 0 ? '+' : ''}${d}%`)
    if (Math.abs(d) >= 0.5) need = true
  }
  return { text: arr.join(' / '), need }
})
const formDevText = computed(() => formDev.value.text)
const needDevReason = computed(() => formDev.value.need)

function clearErrors() {
  Object.assign(errors, { site: '', post: '', quota: '', periodStart: '', periodEnd: '', devReason: '' })
}
function openNew() {
  const p = activeProjects.value[0]
  Object.assign(form, {
    project: p?.id || '',
    site: p?.sites[0]?.id || '',
    post: '客服',
    quota: 10,
    periodStart: today(),
    periodEnd: today(),
    shiftStart: '09:00',
    shiftEnd: '18:00',
    priceUnit: '班次',
    acceptUnit: '班次',
    shiftPrice: 0,
    piecePrice: 0,
    qtyUnit: '件',
    targetQty: 0,
    minOrder: '按人',
    settleCycle: '月结 30 天',
    acceptDeadline: today(),
    agreeType: '劳务协议',
    devReason: '',
    need: ''
  })
  clearErrors()
  // 默认带出方案指导价
  const g = formGuide.value
  if (g) {
    if (Number(g.shift) > 0) form.shiftPrice = g.shift
    if (Number(g.piece) > 0) form.piecePrice = g.piece
  }
  formOpen.value = true
}
function onProjectChange() {
  form.site = formSites.value[0]?.id || ''
  applyGuide()
}
function applyGuide() {
  const g = formGuide.value
  if (!g) return
  if (Number(g.shift) > 0) form.shiftPrice = g.shift
  if (Number(g.piece) > 0) form.piecePrice = g.piece
}
function save() {
  clearErrors()
  if (!form.site) errors.site = '请选择点位'
  if (!form.post) errors.post = '请选择岗位'
  if (!(Number(form.quota) > 0)) errors.quota = '名额必须大于 0'
  if (!form.periodStart) errors.periodStart = '请选择包周期开始'
  if (!form.periodEnd) errors.periodEnd = '请选择包周期结束'
  if (form.periodStart && form.periodEnd && form.periodStart > form.periodEnd) errors.periodEnd = '结束日期不能早于开始日期'
  const priceUnit = form.priceUnit || '班次'
  const shiftPrice = priceUnit === '件量' ? 0 : Number(form.shiftPrice) || 0
  const piecePrice = priceUnit === '班次' ? 0 : Number(form.piecePrice) || 0
  if (formDev.value.need && !form.devReason.trim()) errors.devReason = '执行价与方案指导价不一致，请填写偏离原因'
  if (errors.site || errors.post || errors.quota || errors.periodStart || errors.periodEnd || errors.devReason) return
  const rec = store.siteRec(form.site)
  store.addTask({
    project: rec?.project?.id || form.project,
    site: form.site,
    post: form.post,
    acceptUnit: form.acceptUnit || (priceUnit === '件量' ? '件量' : '班次'),
    priceUnit,
    periodStart: form.periodStart,
    periodEnd: form.periodEnd,
    shiftStart: form.shiftStart,
    shiftEnd: form.shiftEnd,
    quota: Number(form.quota) || 1,
    shiftPrice,
    qtyUnit: form.qtyUnit || '件',
    targetQty: Number(form.targetQty) || 0,
    piecePrice,
    minOrder: form.minOrder || '按人',
    need: form.need,
    agreeType: form.agreeType,
    devReason: form.devReason.trim(),
    settleCycle: form.settleCycle,
    acceptDeadline: form.acceptDeadline
  })
  formOpen.value = false
  toastOk('任务包已创建' + (formDev.value.need ? '（执行价偏离已记录原因）' : ''))
}
</script>

<style scoped>
.ui-tabs {
  display: flex;
  gap: 4px;
  border-bottom: 1px solid var(--color-border-2);
}
.tm-pool-head { margin-bottom: 10px; font-size: 12px; }
.tm-pool {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(330px, 1fr));
  gap: 12px;
}
.tm-pool-card { padding: 16px; }
.tm-pool-card__top { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; }
.tm-pool-card__title { font-weight: 600; }
.tm-pool-card__sub { font-size: 12px; color: var(--muted-foreground); margin-top: 2px; }
.tm-pool-card__meta {
  margin-top: 10px;
  font-size: 12px;
  line-height: 2;
  color: var(--muted-foreground);
}
.tm-pool-card__ops { margin-top: 12px; display: flex; align-items: center; gap: 8px; }
.tm-pool-empty { padding: 24px; text-align: center; }
.tm-pool-empty__title { font-weight: 600; margin-bottom: 6px; }
.tm-radio-group { display: flex; flex-wrap: wrap; gap: 8px 18px; padding-top: 4px; }
.tm-radio { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; cursor: pointer; }
.tm-form-section { font-size: 13px; font-weight: 600; margin: 16px 0 10px; padding-left: 8px; border-left: 3px solid var(--primary); }
.tm-dev { margin-top: 10px; font-size: 12px; color: var(--palette-warning-7); }
</style>
