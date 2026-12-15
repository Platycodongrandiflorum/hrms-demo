<template>
  <div>
    <PageHead title="招聘结算">
      <button type="button" class="ui-btn ui-btn--default" @click="toastInfo('结算台账已导出')">导出结算台账</button>
    </PageHead>

    <div class="kpi-grid">
      <div class="kpi">
        <div class="kpi__k">应收（含税）</div>
        <div class="kpi__v">￥{{ money(arAll) }}</div>
      </div>
      <div class="kpi">
        <div class="kpi__k">已出账</div>
        <div class="kpi__v">￥{{ money(arPush) }}</div>
      </div>
      <div class="kpi">
        <div class="kpi__k">待出账（已触发）</div>
        <div class="kpi__v" style="color: var(--palette-warning-7)">￥{{ money(arReady) }}</div>
      </div>
      <div class="kpi">
        <div class="kpi__k">未触达（节点未到期）</div>
        <div class="kpi__v" style="color: var(--muted-foreground)">￥{{ money(arUntouched) }}</div>
      </div>
      <div class="kpi">
        <div class="kpi__k">待红冲</div>
        <div class="kpi__v" style="color: var(--palette-error-7)">{{ arRed ? '−￥' + money(Math.abs(arRed)) : '—' }}</div>
      </div>
      <div class="kpi">
        <div class="kpi__k">人员实付（已代扣 ￥{{ money(psTax) }}）</div>
        <div class="kpi__v">￥{{ money(psAll) }}</div>
      </div>
    </div>

    <div class="ui-card">
      <div class="ui-card__body" style="padding-bottom: 16px">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">关键词</span>
              <input v-model="draft.kw" class="ui-input pv-filter__ctrl" placeholder="项目 / 客户" @keyup.enter="apply" />
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">出账状态</span>
              <div class="pv-filter__ctrl">
                <select v-model="draft.status" class="ui-select" @change="apply">
                  <option value="">全部</option>
                  <option value="待出账">待出账</option>
                  <option value="已结清">已结清</option>
                </select>
              </div>
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
          </div>
          <span class="ui-text--tertiary">共 {{ filtered.length }} 个项目</span>
        </div>
      </div>

      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>项目</th>
              <th>客户 / 合同</th>
              <th>计费归属</th>
              <th>应收（含税）</th>
              <th>已出账</th>
              <th>待出账</th>
              <th>未触达</th>
              <th>待红冲</th>
              <th>结算单</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in pageRows" :key="p.id">
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-strong">
                    <button type="button" class="link-name" @click="openDetail(p)">{{ p.name }}</button>
                  </div>
                  <div class="pv-cell__sub pv-num">{{ p.id }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ custShort(store, p.customerId) }}</div>
                  <div class="pv-cell__sub pv-num">{{ p.contract }}</div>
                </div>
              </td>
              <td><UiTag :text="billToText(store, p)" :type="p.billTo === 'biz' ? 'default' : 'primary'" /></td>
              <td class="pv-num">{{ isBiz(p) ? '—' : '￥' + money(store.arOf(p.id)) }}</td>
              <td class="pv-num">{{ isBiz(p) ? '—' : '￥' + money(store.arPushedOf(p.id)) }}</td>
              <td class="pv-num">{{ isBiz(p) ? '—' : '￥' + money(store.arReadyOf(p.id)) }}</td>
              <td class="pv-num" style="color: var(--muted-foreground)">{{ isBiz(p) ? '—' : '￥' + money(store.arUntouchedOf(p.id)) }}</td>
              <td class="pv-num" :style="{ color: store.arRedOf(p.id) ? 'var(--palette-error-6)' : '' }">
                {{ isBiz(p) ? '—' : store.arRedOf(p.id) ? '−￥' + money(Math.abs(store.arRedOf(p.id))) : '—' }}
              </td>
              <td>
                <div v-if="latestSettle(p)" class="pv-cell">
                  <div class="pv-cell__main"><UiTag :text="latestSettle(p).status" :type="tagOf(latestSettle(p).status)" /></div>
                  <div class="pv-cell__sub pv-num">{{ latestSettle(p).id }} · {{ latestSettle(p).period }}</div>
                </div>
                <UiTag v-else text="未生成" type="default" />
              </td>
              <td><button type="button" class="ui-btn ui-btn--link" @click="openDetail(p)">结算</button></td>
            </tr>
            <tr v-if="!pageRows.length"><td colspan="10"><div class="pv-empty-cell">没有符合条件的项目</div></td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <UiModal v-model="detailOpen" :title="`项目结算 · ${current.name || ''}`" size="xl">
      <div class="detail-head">
        <div>
          <div class="detail-head__name">{{ current.name }} <UiTag :text="current.status" :type="tagOf(current.status)" /></div>
          <div class="detail-head__sub">
            {{ custName(store, current.customerId) }} · {{ current.contract }} · 方案 {{ planOf(current)?.name || '未选' }} · {{ current.id }}
          </div>
        </div>
        <div class="detail-head__acts">
          <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="goProject">项目主档</button>
        </div>
      </div>
      <div class="ui-desc" style="margin-bottom: 12px">
        <div class="ui-desc__item"><div class="ui-desc__label">计费归属</div><div class="ui-desc__value">{{ billToText(store, current) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">方案快照</div><div class="ui-desc__value pv-num">{{ current.snap || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">应收 / 已出账</div><div class="ui-desc__value pv-num">{{ isBiz(current) ? '不单独出账' : '￥' + money(store.arOf(current.id)) + ' / ￥' + money(store.arPushedOf(current.id)) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">待出账 / 未触达</div><div class="ui-desc__value pv-num">{{ isBiz(current) ? '—' : '￥' + money(store.arReadyOf(current.id)) + ' / ￥' + money(store.arUntouchedOf(current.id)) }}</div></div>
      </div>

      <div class="ui-tabs" style="margin-bottom: 12px">
        <button v-for="t in tabs" :key="t.key" type="button" class="ui-tabs__tab" :aria-selected="tab === t.key" @click="tab = t.key">
          {{ t.label }} <span v-if="t.count" class="tab-count">{{ t.count }}</span>
        </button>
      </div>

      <!-- 客户应收 -->
      <div v-show="tab === 'ar'">
        <div v-if="isBiz(current)" class="ui-alert ui-alert--info" style="margin-bottom: 12px">
          <span class="ui-alert__icon">i</span>
          <span>本项目随主业务项目计费，不单独生成客户应收结算单；人员与成本可通过成本页转出至主业务项目。</span>
        </div>
        <div class="tab-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">账期</span>
              <div class="pv-filter__ctrl">
                <select v-model="arPeriod" class="ui-select">
                  <option value="">全部账期</option>
                  <option v-for="p in periods" :key="p" :value="p">{{ p }}</option>
                </select>
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">状态</span>
              <div class="pv-filter__ctrl">
                <select v-model="arStatus" class="ui-select">
                  <option value="">全部状态</option>
                  <option value="untouched">未触达</option>
                  <option value="wait">待出账</option>
                  <option value="pushed">已出账</option>
                  <option value="red">待红冲</option>
                </select>
              </div>
            </div>
            <span class="ui-text--tertiary" style="align-self: center">筛选 {{ arRows.length }} 条 · 含税合计 ￥{{ money(arRowSum) }}</span>
          </div>
          <div class="detail-head__acts">
            <button type="button" class="ui-btn ui-btn--default ui-btn--sm" :disabled="!redEvents.length" @click="openRed">生成红字单</button>
            <button type="button" class="ui-btn ui-btn--primary ui-btn--sm" :disabled="isBiz(current) || !billableEvents.length" @click="openGen">生成结算单</button>
          </div>
        </div>
        <div class="ar-check">
          <span class="pv-strong">应收勾稽：</span>
          应收合计 ￥{{ money(arCheck.total) }} =
          已出账 ￥{{ money(arCheck.pushed) }} + 待出账 ￥{{ money(arCheck.ready) }} + 未触达 ￥{{ money(arCheck.untouched) }} + 待红冲 ￥{{ money(arCheck.red) }}
          <UiTag v-if="Math.abs(arCheck.diff) < 0.01" text="勾稽平衡" type="success" />
          <UiTag v-else :text="`差额 ￥${money(arCheck.diff)}`" type="error" />
        </div>
        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead><tr><th>事件</th><th>候选人 / 批次</th><th>阶段</th><th>账期</th><th>计费基数</th><th>含税金额</th><th>税额</th><th>状态</th><th>结算单 / 账单</th></tr></thead>
            <tbody>
              <tr v-for="e in arRows" :key="e.id">
                <td class="pv-num">{{ e.id }}<div class="pv-cell__sub">{{ e.trigger }}</div></td>
                <td>{{ store.candidateById(e.candidate)?.name || (e.qty > 1 ? `整批 ${e.qty} 人` : '整批') }}</td>
                <td>{{ e.stage }}<div class="pv-cell__sub pv-num">{{ e.date || '待触发 ' + (e.due || '—') }}</div></td>
                <td class="pv-num">{{ e.period || '未归集' }}</td>
                <td class="pv-num">{{ e.base ? '￥' + money(e.base) : '—' }}</td>
                <td class="pv-num" :style="{ color: e.amount < 0 ? 'var(--palette-error-6)' : '' }">{{ e.amount < 0 ? '−' : '' }}￥{{ money(Math.abs(e.amount)) }}</td>
                <td class="pv-num">{{ e.tax ? (e.tax < 0 ? '−' : '') + '￥' + money(Math.abs(e.tax)) : '—' }}</td>
                <td><UiTag :text="e.status" :type="tagOf(e.status)" /></td>
                <td class="pv-num">{{ e.settleNo || '—' }}<div class="pv-cell__sub">{{ e.billNo || '' }}</div></td>
              </tr>
              <tr v-if="!arRows.length"><td colspan="9"><div class="pv-empty-cell">没有符合条件的计费事件</div></td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- 人员结算 -->
      <div v-show="tab === 'ps'">
        <div class="tab-toolbar">
          <div class="ui-text--tertiary">内部人员并入工资（PR 单号），外部人员生成付款单（PM 单号）；仅待付记录可操作。</div>
          <div class="detail-head__acts">
            <span class="pv-num">实付合计 ￥{{ money(psNetSum) }} · 代扣税 ￥{{ money(psTaxSum) }}</span>
          </div>
        </div>
        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead><tr><th>人员 / 角色</th><th>归属</th><th>账期</th><th>结算依据</th><th>应发</th><th>代扣税</th><th>实付</th><th>去向</th><th>结算单号</th><th>状态</th><th>操作</th></tr></thead>
            <tbody>
              <tr v-for="x in detailPs" :key="x.id">
                <td><div class="pv-cell"><div class="pv-cell__main">{{ x.person }}</div><div class="pv-cell__sub">{{ x.role }} · {{ x.id }}</div></div></td>
                <td><UiTag :text="x.kind" :type="x.kind === '内部' ? 'primary' : 'outline'" /></td>
                <td class="pv-num">{{ x.period }}</td>
                <td>{{ x.basis }}</td>
                <td class="pv-num">￥{{ money(x.gross) }}</td>
                <td class="pv-num">￥{{ money(x.tax) }}</td>
                <td class="pv-num pv-strong">￥{{ money(x.net) }}</td>
                <td>{{ x.transferTo ? '转出至 ' + x.transferTo : x.settleTo === 'payroll' ? '并入工资' : '付款单' }}</td>
                <td class="pv-num">{{ x.psNo || '—' }}</td>
                <td><UiTag :text="x.status" :type="tagOf(x.status)" /></td>
                <td>
                  <button v-if="x.status === '待付' && x.settleTo === 'payroll'" type="button" class="ui-btn ui-btn--link" @click="doPs(x)">并入工资</button>
                  <button v-else-if="x.status === '待付' && x.settleTo === 'labor'" type="button" class="ui-btn ui-btn--link" @click="doPs(x)">生成付款单</button>
                  <span v-else class="ui-text--tertiary">—</span>
                </td>
              </tr>
              <tr v-if="!detailPs.length"><td colspan="11"><div class="pv-empty-cell">没有人员结算记录</div></td></tr>
            </tbody>
          </table>
        </div>
        <div class="ui-text--tertiary" style="margin-top: 8px">内部人员实付并入工资表发放；外部内推 / 渠道人员生成付款单，按劳务报酬代扣个税。</div>
      </div>

      <!-- 成本与渠道 -->
      <div v-show="tab === 'cost'">
        <div class="tab-toolbar">
          <div class="ui-text--tertiary">成本合计 ￥{{ money(costSum) }} · 本项目自担 ￥{{ money(costOwn) }} · 人员实付自担 ￥{{ money(psNetOwn) }}</div>
          <div class="detail-head__acts">
            <button v-if="isBiz(current)" type="button" class="ui-btn ui-btn--default ui-btn--sm" :disabled="!bizPend" @click="doTransfer">
              转出成本至主业务项目（{{ bizPend }} 笔）
            </button>
          </div>
        </div>
        <div v-if="isBiz(current) && bizPend" class="ui-alert ui-alert--info" style="margin-bottom: 12px">
          <span class="ui-alert__icon">i</span>
          <span>随主业务计费项目可将本项目成本与人员结算统一转出至 {{ current.bizProject }}，转出后不再计入本项目自担成本。</span>
        </div>
        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead><tr><th>成本单</th><th>供应商</th><th>项目 / 科目</th><th>账期</th><th>金额</th><th>发票</th><th>转出归属</th></tr></thead>
            <tbody>
              <tr v-for="x in detailCosts" :key="x.id">
                <td class="pv-num">{{ x.id }}</td>
                <td>{{ x.vendor }}</td>
                <td>{{ x.item }}</td>
                <td class="pv-num">{{ x.period }}</td>
                <td class="pv-num">￥{{ money(x.amount) }}</td>
                <td>{{ x.invoice || '—' }}</td>
                <td><UiTag :text="x.transferTo ? '归 ' + x.transferTo : '本项目自担'" :type="x.transferTo ? 'default' : 'primary'" /></td>
              </tr>
              <tr v-if="!detailCosts.length"><td colspan="7"><div class="pv-empty-cell">没有成本记录</div></td></tr>
            </tbody>
          </table>
        </div>
        <div class="ui-text--tertiary" style="margin-top: 8px">本项目出账时成本计入项目毛利；随主业务计费时统一转出至主业务项目核算。</div>
      </div>

      <!-- 结算单 -->
      <div v-show="tab === 'st'">
        <div class="tab-toolbar">
          <div class="ui-text--tertiary">结算单经业务单据号推送至结算中心，已推送且未开票可撤重回退计费事件；已开票需走红字冲抵。</div>
        </div>
        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead><tr><th>结算单</th><th>账期 / 类型</th><th>应收</th><th>税额</th><th>净额</th><th>人员实付</th><th>成本</th><th>状态</th><th>账单 / 开票</th><th>操作</th></tr></thead>
            <tbody>
              <tr v-for="x in detailSettles" :key="x.id">
                <td class="pv-num">
                  {{ x.id }}
                  <div v-if="x.redOf" class="pv-cell__sub">红字冲抵 {{ x.redOf }}</div>
                </td>
                <td class="pv-num">{{ x.period }}<div class="pv-cell__sub">{{ x.redOf ? '红字单' : '正数单' }}</div></td>
                <td class="pv-num" :style="{ color: x.ar < 0 ? 'var(--palette-error-6)' : '' }">￥{{ money(x.ar) }}</td>
                <td class="pv-num">￥{{ money(x.tax) }}</td>
                <td class="pv-num">￥{{ money(x.net) }}</td>
                <td class="pv-num">￥{{ money(x.ps) }}</td>
                <td class="pv-num">￥{{ money(x.cost) }}</td>
                <td>
                  <UiTag :text="x.status" :type="tagOf(x.status)" />
                  <div v-if="x.voidReason" class="pv-cell__sub">{{ x.voidReason }}</div>
                </td>
                <td class="pv-num">
                  {{ x.billId || '—' }}
                  <div class="pv-cell__sub">{{ x.pushedAt ? '推送 ' + x.pushedAt : '' }} {{ x.invoiced ? '已开票 ' + x.invoiceNo : '未开票' }}</div>
                </td>
                <td>
                  <div class="pv-ops">
                    <button v-if="x.status === '已生成'" type="button" class="ui-btn ui-btn--link" @click="openPush(x)">推送结算中心</button>
                    <button v-if="x.status === '已推送' && !x.invoiced" type="button" class="ui-btn ui-btn--link" @click="askRevert(x)">撤回</button>
                    <button v-if="['已推送', '已入账单'].includes(x.status) && !x.invoiced" type="button" class="ui-btn ui-btn--link" @click="doInvoice(x)">登记开票</button>
                  </div>
                </td>
              </tr>
              <tr v-if="!detailSettles.length"><td colspan="10"><div class="pv-empty-cell">还没有结算单</div></td></tr>
            </tbody>
          </table>
        </div>
        <div class="ui-alert ui-alert--info" style="margin-top: 12px">
          <span class="ui-alert__icon">i</span>
          <span>结算单三条出口：推送结算中心生成账单、人员并入工资 / 生成付款单、成本转出至主业务项目。</span>
        </div>
      </div>

      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="detailOpen = false">关闭</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="detailOpen = false">完成</button>
      </template>
    </UiModal>

    <!-- 生成结算单 -->
    <UiModal v-model="genOpen" title="生成结算单" :sub="current.name" size="lg">
      <div class="pv-form-grid">
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">结算账期</label>
          <select v-model="genPeriod" class="ui-select">
            <option v-for="p in genPeriods" :key="p" :value="p">{{ p }}</option>
          </select>
          <div class="ui-field__help">仅归集所选账期状态为待推送的计费事件</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">事件条数</label>
          <div class="ui-desc__value pv-num">{{ genRows.length }} 条</div>
        </div>
      </div>
      <div class="pv-table-wrap" style="margin-top: 12px">
        <table class="ui-table">
          <thead><tr><th>事件</th><th>候选人 / 批次</th><th>阶段</th><th>含税金额</th><th>税额</th></tr></thead>
          <tbody>
            <tr v-for="e in genRows" :key="e.id">
              <td class="pv-num">{{ e.id }}</td>
              <td>{{ store.candidateById(e.candidate)?.name || (e.qty > 1 ? `整批 ${e.qty} 人` : '整批') }}</td>
              <td>{{ e.stage }}</td>
              <td class="pv-num">￥{{ money(e.amount) }}</td>
              <td class="pv-num">￥{{ money(e.tax) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="sum-line">合计含税 ￥{{ money(genTotal) }} · 税额 ￥{{ money(genTax) }} · 净额 ￥{{ money(genTotal - genTax) }}</div>
      <div v-if="pendingRedAmount" class="ui-alert ui-alert--warning" style="margin-top: 10px">
        <span class="ui-alert__icon">!</span>
        <span>另有待红冲事件 ￥{{ money(pendingRedAmount) }} 不随本次正数结算单归集，请单独生成红字单；未触达事件不纳入本次结算。</span>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="genOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="doGen">确认生成</button>
      </template>
    </UiModal>

    <!-- 推送结算中心 -->
    <UiModal v-model="pushOpen" title="推送结算中心" :sub="pushTarget.id" size="lg">
      <div class="ui-desc">
        <div class="ui-desc__item"><div class="ui-desc__label">客户</div><div class="ui-desc__value">{{ custName(store, current.customerId) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">项目</div><div class="ui-desc__value">{{ current.name }}（{{ current.id }}）</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">合同</div><div class="ui-desc__value pv-num">{{ current.contract }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">账期</div><div class="ui-desc__value pv-num">{{ pushTarget.period }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">结算单</div><div class="ui-desc__value pv-num">{{ pushTarget.id }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">方案 / 快照</div><div class="ui-desc__value">{{ planOf(current)?.name || '—' }} · {{ current.snap || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value"><UiTag :text="pushTarget.status || ''" :type="tagOf(pushTarget.status)" /></div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">服务费（自营收入）</div><div class="ui-desc__value pv-num">￥{{ money(pushTarget.ar) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">税额 / 净额</div><div class="ui-desc__value pv-num">￥{{ money(pushTarget.tax) }} / ￥{{ money(pushTarget.net) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">人员实付 / 成本</div><div class="ui-desc__value pv-num">￥{{ money(pushTarget.ps) }} / ￥{{ money(pushTarget.cost) }}</div></div>
      </div>
      <div class="ui-alert ui-alert--info" style="margin-top: 12px">
        <span class="ui-alert__icon">i</span>
        <span>推送后生成业务单据号并同步结算中心，计费事件状态更新为已推送。</span>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="pushOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="doPush">确认推送</button>
      </template>
    </UiModal>

    <!-- 生成红字单 -->
    <UiModal v-model="redOpen" title="生成红字单" :sub="current.name" size="lg">
      <div class="pv-form-grid">
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">红冲账期</label>
          <select v-model="redPeriod" class="ui-select">
            <option v-for="p in redPeriods" :key="p" :value="p">{{ p }}</option>
          </select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">红冲金额</label>
          <div class="ui-desc__value pv-num">￥{{ money(redRows.reduce((s, e) => s + Number(e.amount || 0), 0)) }}</div>
        </div>
      </div>
      <div class="pv-table-wrap" style="margin-top: 12px">
        <table class="ui-table">
          <thead><tr><th>事件</th><th>候选人 / 批次</th><th>阶段</th><th>金额</th><th>税额</th><th>原结算单</th></tr></thead>
          <tbody>
            <tr v-for="e in redRows" :key="e.id">
              <td class="pv-num">{{ e.id }}</td>
              <td>{{ store.candidateById(e.candidate)?.name || (e.qty > 1 ? `整批 ${e.qty} 人` : '整批') }}</td>
              <td>{{ e.stage }}</td>
              <td class="pv-num" style="color: var(--palette-error-6)">￥{{ money(e.amount) }}</td>
              <td class="pv-num">￥{{ money(e.tax) }}</td>
              <td class="pv-num">{{ e.settleNo || '—' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="ui-text--tertiary" style="margin-top: 8px">红字单金额为负数，人员实付与成本为 0，生成后需推送结算中心完成冲抵。</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="redOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--danger" @click="doRed">确认生成红字单</button>
      </template>
    </UiModal>

    <UiConfirm
      v-model="revertOpen"
      title="撤回结算单"
      :text="`确认撤回结算单「${revertTarget.id || ''}」吗？`"
      extra="撤回后计费事件恢复为待推送，可重新生成结算单；业务单据号重新推送时沿用原账期编号规则。"
      ok-text="确认撤回"
      @confirm="doRevert"
    />
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiConfirm from '@/components/ui/UiConfirm.vue'
import { useRecruitStore } from '@/stores/recruit'
import { money } from '@/utils/bizFormat'
import { toastErr, toastInfo, toastOk, toastWarn } from '@/utils/toast'
import { tagOf } from '../tag'
import { billToText, custName, custShort, psNetOf, psTaxOf } from '../util'

const store = useRecruitStore()
const router = useRouter()
const draft = reactive({ kw: '', status: '' })
const applied = reactive({ kw: '', status: '' })
const page = ref(1)
const size = ref(10)
const detailOpen = ref(false)
const current = ref({})
const tab = ref('ar')
const arPeriod = ref('')
const arStatus = ref('')

const filtered = computed(() =>
  store.projects.filter((p) => {
    if (applied.status === '待出账' && store.arReadyOf(p.id) <= 0) return false
    if (applied.status === '已结清' && (store.arReadyOf(p.id) > 0 || store.arRedOf(p.id) !== 0)) return false
    if (applied.kw && ![p.id, p.name, custName(store, p.customerId)].join(' ').includes(applied.kw)) return false
    return true
  })
)
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))
const arAll = computed(() => store.projects.reduce((s, p) => s + (isBiz(p) ? 0 : store.arOf(p.id)), 0))
const arPush = computed(() => store.projects.reduce((s, p) => s + (isBiz(p) ? 0 : store.arPushedOf(p.id)), 0))
const arReady = computed(() => store.projects.reduce((s, p) => s + (isBiz(p) ? 0 : store.arReadyOf(p.id)), 0))
const arUntouched = computed(() => store.projects.reduce((s, p) => s + (isBiz(p) ? 0 : store.arUntouchedOf(p.id)), 0))
const arRed = computed(() => store.projects.reduce((s, p) => s + store.arRedOf(p.id), 0))
const psAll = computed(() => store.psettle.reduce((s, x) => s + Number(x.net || 0), 0))
const psTax = computed(() => store.psettle.reduce((s, x) => s + Number(x.tax || 0), 0))

const detailEvents = computed(() => store.bev.filter((e) => e.project === current.value.id))
const detailPs = computed(() => store.psettle.filter((x) => x.project === current.value.id))
const detailCosts = computed(() => store.costs.filter((x) => x.project === current.value.id))
const detailSettles = computed(() => store.settlements.filter((x) => x.project === current.value.id))
const periods = computed(() => [...new Set(detailEvents.value.map((e) => e.period).filter(Boolean))].sort().reverse())
const arCheck = computed(() => (current.value.id ? store.arCheckOf(current.value.id) : { total: 0, pushed: 0, ready: 0, untouched: 0, red: 0, diff: 0 }))
const tabs = computed(() => [
  { key: 'ar', label: '客户应收', count: detailEvents.value.length },
  { key: 'ps', label: '人员结算', count: detailPs.value.length },
  { key: 'cost', label: '成本与渠道', count: detailCosts.value.length },
  { key: 'st', label: '结算单', count: detailSettles.value.length }
])
const arRows = computed(() =>
  detailEvents.value.filter((e) => {
    if (arPeriod.value && e.period !== arPeriod.value) return false
    if (arStatus.value === 'untouched' && !['待触达', '待到岗确认'].includes(e.status)) return false
    if (arStatus.value === 'wait' && e.status !== '待推送') return false
    if (arStatus.value === 'pushed' && !['已推送', '已入账单', '已并入'].includes(e.status)) return false
    if (arStatus.value === 'red' && e.status !== '待红冲') return false
    return true
  })
)
const arRowSum = computed(() => arRows.value.reduce((s, e) => s + Number(e.amount || 0), 0))
const psNetSum = computed(() => detailPs.value.reduce((s, x) => s + Number(x.net || 0), 0))
const psTaxSum = computed(() => detailPs.value.reduce((s, x) => s + Number(x.tax || 0), 0))
const costSum = computed(() => detailCosts.value.reduce((s, x) => s + Number(x.amount || 0), 0))
const costOwn = computed(() => detailCosts.value.filter((x) => !x.transferTo).reduce((s, x) => s + Number(x.amount || 0), 0))
const psNetOwn = computed(() => detailPs.value.filter((x) => !x.transferTo).reduce((s, x) => s + Number(x.net || 0), 0))
const bizPend = computed(
  () =>
    detailCosts.value.filter((x) => !x.transferTo).length +
    detailPs.value.filter((x) => !x.transferTo).length
)
const billableEvents = computed(() => detailEvents.value.filter((e) => e.status === '待推送' && Number(e.amount || 0) !== 0))
const redEvents = computed(() => detailEvents.value.filter((e) => e.status === '待红冲'))

function isBiz(p) {
  return p?.billTo === 'biz'
}
function planOf(p) {
  return store.planById(p?.planId)
}
function latestSettle(p) {
  return store.settlements.find((x) => x.project === p.id)
}
function apply() {
  Object.assign(applied, draft)
  page.value = 1
}
function reset() {
  Object.assign(draft, { kw: '', status: '' })
  apply()
}
function openDetail(p) {
  current.value = p
  tab.value = 'ar'
  arPeriod.value = ''
  arStatus.value = ''
  detailOpen.value = true
}
function goProject() {
  detailOpen.value = false
  router.push({ name: 'module-page', params: { module: 'recruit', page: '招聘项目' } })
}

const genOpen = ref(false)
const genPeriod = ref('')
const genPeriods = computed(() =>
  [...new Set(billableEvents.value.map((e) => e.period).filter(Boolean))].sort().reverse()
)
const genRows = computed(() => billableEvents.value.filter((e) => e.period === genPeriod.value))
const genTotal = computed(() => genRows.value.reduce((s, e) => s + Number(e.amount || 0), 0))
const genTax = computed(() => genRows.value.reduce((s, e) => s + Number(e.tax || 0), 0))
const pendingRedAmount = computed(() => Math.abs(redEvents.value.reduce((s, e) => s + Number(e.amount || 0), 0)))
function openGen() {
  if (!billableEvents.value.length) {
    toastWarn('没有可出账的待推送事件')
    return
  }
  genPeriod.value = genPeriods.value[0] || ''
  genOpen.value = true
}
function doGen() {
  const id = store.generateSettlement(current.value.id, genPeriod.value)
  if (!id) {
    toastErr('所选账期没有可出账事件')
    return
  }
  genOpen.value = false
  tab.value = 'st'
  toastOk(`结算单 ${id} 已生成，计费事件状态更新为已并入`)
}

const pushOpen = ref(false)
const pushTarget = ref({})
function openPush(st) {
  pushTarget.value = st
  pushOpen.value = true
}
function doPush() {
  const r = store.pushSettlement(pushTarget.value.id)
  if (!r.ok) {
    toastErr(r.reason || '推送失败')
    return
  }
  pushOpen.value = false
  toastOk(`已推送结算中心，业务单据号 ${pushTarget.value.billId}`)
}

const revertOpen = ref(false)
const revertTarget = ref({})
function askRevert(st) {
  revertTarget.value = st
  revertOpen.value = true
}
function doRevert() {
  const r = store.revertSettlement(revertTarget.value.id)
  if (!r.ok) {
    toastErr(r.reason || '撤回失败')
    return
  }
  revertOpen.value = false
  toastOk('结算单已撤回，计费事件恢复为待推送')
}

const redOpen = ref(false)
const redPeriod = ref('')
const redPeriods = computed(() => [...new Set(redEvents.value.map((e) => e.period).filter(Boolean))].sort().reverse())
const redRows = computed(() => redEvents.value.filter((e) => e.period === redPeriod.value))
function openRed() {
  if (!redEvents.value.length) {
    toastWarn('没有待红冲的计费事件')
    return
  }
  redPeriod.value = redPeriods.value[0] || ''
  redOpen.value = true
}
function doRed() {
  const id = store.redSettlement(current.value.id, redPeriod.value)
  if (!id) {
    toastErr('生成红字单失败')
    return
  }
  redOpen.value = false
  tab.value = 'st'
  toastOk(`红字单 ${id} 已生成，请推送结算中心完成冲抵`)
}

function doPs(x) {
  const r = x.settleTo === 'payroll' ? store.payrollSettle(x.id) : store.laborSettle(x.id)
  if (!r.ok) {
    toastErr(r.reason || '操作失败')
    return
  }
  toastOk(x.settleTo === 'payroll' ? `已并入工资，单号 ${r.psNo}` : `已生成付款单，单号 ${r.psNo}`)
}
function doTransfer() {
  const r = store.transferCosts(current.value.id)
  if (!r.ok) {
    toastErr(r.reason || '转出失败')
    return
  }
  toastOk(`已转出 ${r.count} 笔至 ${current.value.bizProject}：成本 ￥${money(r.cost)}，人员实付 ￥${money(r.ps)}`)
}
function doInvoice(st) {
  const r = store.invoiceSettlement(st.id)
  if (!r.ok) {
    toastErr(r.reason || '登记开票失败')
    return
  }
  toastOk(`已登记开票，发票号 ${r.invoiceNo}`)
}
</script>

<style scoped>
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 12px;
}
.kpi {
  padding: 12px 14px;
  border-radius: var(--radius);
  background: var(--palette-neutral-1);
}
.kpi__k {
  font-size: var(--font-size-xs);
  color: var(--muted-foreground);
  margin-bottom: 4px;
}
.kpi__v {
  font-size: var(--font-size-lg);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.link-name {
  padding: 0;
  border: 0;
  background: none;
  color: var(--palette-primary-6);
  font: inherit;
  cursor: pointer;
}
.detail-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--divider-color, #ebeef5);
}
.detail-head__name {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 4px;
}
.detail-head__sub {
  font-size: 12px;
  color: var(--text-color-secondary, #666);
}
.detail-head__acts {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.tab-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 10px;
  flex-wrap: wrap;
}
.tab-count {
  display: inline-block;
  margin-left: 4px;
  padding: 0 5px;
  border-radius: 8px;
  background: var(--fill-color-tertiary, #f0f0f0);
  color: var(--text-color-secondary, #666);
  font-size: 11px;
  line-height: 16px;
}
.ar-check {
  padding: 8px 12px;
  margin-bottom: 10px;
  border-radius: 6px;
  background: var(--palette-neutral-1, #fafafa);
  font-size: 12px;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
.sum-line {
  margin-top: 10px;
  text-align: right;
  font-size: 13px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
@media (max-width: 1200px) {
  .kpi-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
</style>
