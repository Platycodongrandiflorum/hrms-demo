<template>
  <div>
    <!-- 列表视图 -->
    <template v-if="view === 'list'">
      <PageHead title="薪资账单">
        <button type="button" class="ui-btn ui-btn--primary" :disabled="!openRuns.length" @click="openGen">生成账单</button>
      </PageHead>

      <div class="ui-alert ui-alert--info" style="margin-bottom: 12px">
        <span class="ui-alert__icon">i</span>
        <span>账单按账期与出账对象生成，金额取自已锁定工资表的应发工资合计。账单状态流转：待确认 → 已确认 → 已推送（客户账单生成结算单）→ 已作废；待确认账单可删除或重新生成，已确认账单可作废，已推送客户账单在未开票、未代发时可撤回。</span>
      </div>

      <div class="sal-launch">
        <div class="sal-launch__field">
          <span>账期</span>
          <input v-model="period" type="month" class="ui-input" style="width: 140px" />
        </div>
        <div class="sal-launch__field">
          <span>状态</span>
          <select v-model="statusFilter" class="ui-select" style="width: 130px">
            <option value="">全部状态</option>
            <option value="待确认">待确认</option>
            <option value="已确认">已确认</option>
            <option value="已推送">已推送</option>
            <option value="已作废">已作废</option>
          </select>
        </div>
        <div class="sal-launch__state">
          {{ periodLabel(period) }}：已锁定 <b>{{ lockedGroupCount }}</b> 组，已出账 <b>{{ coveredGroupCount }}</b> 组，待出账
          <b :class="{ 'is-warn': openRuns.length }">{{ openRuns.length }}</b> 组
          <span v-if="!openRuns.length" class="sal-muted">（无可出账薪资表）</span>
        </div>
        <div class="sal-launch__act">
          <button type="button" class="ui-btn ui-btn--default" @click="statusFilter = ''">重置状态</button>
          <button type="button" class="ui-btn ui-btn--primary" :disabled="!openRuns.length" @click="openGen">生成账单</button>
        </div>
      </div>

      <div class="sal-summary">
        <div class="sal-summary__item">待确认 <b class="is-warn">{{ summary.pending }}</b> 张</div>
        <div class="sal-summary__div"></div>
        <div class="sal-summary__item">待推送结算单 <b>{{ summary.toPush }}</b> 张</div>
        <div class="sal-summary__div"></div>
        <div class="sal-summary__item">本期服务费（已推送客户账单） <b class="is-primary">￥{{ money(summary.serviceFee) }}</b></div>
        <div class="sal-summary__div"></div>
        <div class="sal-summary__item">本期有效账单 <b>{{ summary.effectiveCount }}</b> 张 <b>￥{{ money(summary.effectiveAmount) }}</b></div>
      </div>

      <div class="ui-card">
        <div class="ui-card__body" style="padding-bottom: 0">
          <div class="sal-tabs">
            <button type="button" class="sal-tabs__i" :class="{ 'is-on': typeTab === 'all' }" @click="typeTab = 'all'">
              全部账单<small>{{ typeCounts.all }}</small>
            </button>
            <button type="button" class="sal-tabs__i" :class="{ 'is-on': typeTab === 'company' }" @click="typeTab = 'company'">
              本公司成本<small>{{ typeCounts.company }}</small>
            </button>
            <button type="button" class="sal-tabs__i" :class="{ 'is-on': typeTab === 'client' }" @click="typeTab = 'client'">
              客户账单<small>{{ typeCounts.client }}</small>
            </button>
          </div>
        </div>
        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead>
              <tr>
                <th style="width: 170px">账单编号 / 账期</th>
                <th style="width: 180px">出账对象</th>
                <th style="width: 180px">覆盖薪资组</th>
                <th style="width: 62px" class="sal-num">人数</th>
                <th style="width: 116px" class="sal-num">账单金额</th>
                <th style="width: 120px">状态</th>
                <th style="width: 270px">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="b in rows" :key="b.id">
                <td>
                  <button type="button" class="bill-code-link" @click="openDetail(b.id)">{{ b.code }}</button>
                  <div class="pv-cell__sub">{{ b.period }} · {{ b.creator }}</div>
                </td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main">{{ billTypeName(b) }}</div>
                    <div class="pv-cell__sub">{{ b.type === 'client' ? `${b.planCode || '未选方案'} · ${b.planName || '—'}` : '内部成本中心' }}</div>
                  </div>
                </td>
                <td>
                  <div class="bill-runs" :title="billRunNames(b, sal.runs)">{{ billRunNames(b, sal.runs) }}</div>
                  <div class="pv-cell__sub">共 {{ (b.groupIds || []).length }} 组</div>
                </td>
                <td class="sal-num">{{ b.people }}</td>
                <td class="sal-num pv-strong">{{ money(b.amount) }}</td>
                <td>
                  <UiTag :text="b.status" :type="statusType(b)" />
                  <div class="pv-cell__sub">{{ statusSub(b) }}</div>
                </td>
                <td>
                  <div class="pv-ops">
                    <button type="button" class="ui-btn ui-btn--link" @click="openDetail(b.id)">查看</button>
                    <button type="button" class="ui-btn ui-btn--link" @click="exportBill(b)">导出</button>
                    <template v-if="b.status === '待确认'">
                      <button type="button" class="ui-btn ui-btn--link" @click="openConfirm(b)">确认账单</button>
                      <button type="button" class="ui-btn ui-btn--link sal-danger" @click="openDelete(b)">删除</button>
                    </template>
                    <template v-else-if="b.status === '已确认'">
                      <button v-if="b.type === 'client'" type="button" class="ui-btn ui-btn--link" @click="openPush(b)">推送结算单</button>
                      <button type="button" class="ui-btn ui-btn--link" @click="openVoid(b)">作废</button>
                    </template>
                    <template v-else-if="b.status === '已推送'">
                      <button
                        type="button"
                        class="ui-btn ui-btn--link"
                        :disabled="!billCanRevert(b).ok"
                        :title="billCanRevert(b).ok ? '' : billCanRevert(b).reason"
                        @click="openRevert(b)"
                      >撤回结算单</button>
                    </template>
                  </div>
                </td>
              </tr>
              <tr v-if="!rows.length">
                <td colspan="7"><div class="pv-empty-cell">{{ periodBills.length ? '当前状态下没有账单' : '该账期暂无账单，可在上方点击「生成账单」' }}</div></td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="pv-pager"><span class="pv-pager__total">共 {{ rows.length }} 张账单</span></div>
      </div>
    </template>

    <!-- 详情视图 -->
    <template v-else-if="activeBill">
      <div class="bill-detail-head">
        <button type="button" class="ui-btn ui-btn--default" @click="backToList">← 返回列表</button>
        <span class="sal-bill-head__code">{{ activeBill.code }}</span>
        <UiTag :text="activeBill.status" :type="statusType(activeBill)" />
        <span v-if="activeBill.status === '已推送'" class="sal-mini-tag is-green">结算进度：{{ activeBill.settleStatus || '待开票' }}</span>
        <div class="sal-bill-head__act">
          <button type="button" class="ui-btn ui-btn--default" @click="openPersonExport(activeBill)">导出人员明细</button>
          <button type="button" class="ui-btn ui-btn--default" @click="exportBill(activeBill)">导出账单</button>
          <template v-if="activeBill.status === '待确认'">
            <button type="button" class="ui-btn ui-btn--danger" @click="openDelete(activeBill)">删除</button>
            <button type="button" class="ui-btn ui-btn--primary" @click="openConfirm(activeBill)">确认账单</button>
          </template>
          <template v-else-if="activeBill.status === '已确认'">
            <button type="button" class="ui-btn ui-btn--default" @click="openVoid(activeBill)">作废</button>
            <button v-if="activeBill.type === 'client'" type="button" class="ui-btn ui-btn--primary" @click="openPush(activeBill)">推送结算单</button>
          </template>
          <template v-else-if="activeBill.status === '已推送'">
            <button
              type="button"
              class="ui-btn ui-btn--default"
              :disabled="!billCanRevert(activeBill).ok"
              :title="billCanRevert(activeBill).ok ? '' : billCanRevert(activeBill).reason"
              @click="openRevert(activeBill)"
            >撤回结算单</button>
          </template>
        </div>
      </div>

      <div v-if="activeIssues.length" class="sal-warn-box" :class="{ 'is-danger': activeBill.status !== '待确认' }">
        <span class="sal-warn-box__icon">!</span>
        <div style="flex: 1">
          <div><b>来源算薪结果有变化：</b>{{ activeIssues.join('；') }}</div>
          <div v-if="activeBill.status === '待确认'" style="margin-top: 4px">
            可重新生成账单以同步最新人数与金额。
            <button type="button" class="ui-btn ui-btn--link" style="height: auto; padding: 0 4px" @click="openRegen(activeBill)">重新生成</button>
          </div>
          <div v-else style="margin-top: 4px">账单已{{ activeBill.status }}，不能直接重算；请勿直接推送或开票，可{{ activeBill.status === '已确认' ? '作废后重新出账' : '走差额调整' }}。</div>
        </div>
      </div>

      <div class="bill-detail-grid">
        <div class="ui-card">
          <div class="ui-card__body">
            <div class="sal-sub-title">基本信息</div>
            <div class="sal-detail-grid">
              <div class="sal-kv"><span class="sal-kv__label">账单编号</span><span class="sal-kv__value pv-strong">{{ activeBill.code }}</span></div>
              <div class="sal-kv"><span class="sal-kv__label">账期</span><span class="sal-kv__value">{{ periodLabel(activeBill.period) }}（{{ activeBill.period }}）</span></div>
              <div class="sal-kv"><span class="sal-kv__label">账单类型</span><span class="sal-kv__value">{{ activeBill.type === 'company' ? '本公司成本账单' : '客户薪资账单' }}</span></div>
              <div class="sal-kv"><span class="sal-kv__label">出账对象</span><span class="sal-kv__value">{{ billTypeName(activeBill) }}</span></div>
              <div class="sal-kv"><span class="sal-kv__label">覆盖薪资组</span><span class="sal-kv__value">{{ billRunNames(activeBill, sal.runs) }}（{{ (activeBill.groupIds || []).length }} 组）</span></div>
              <div class="sal-kv"><span class="sal-kv__label">数据来源</span><span class="sal-kv__value">已锁定工资表应发合计</span></div>
              <template v-if="activeBill.type === 'client'">
                <div class="sal-kv"><span class="sal-kv__label">客户</span><span class="sal-kv__value">{{ activeBill.clientName || '—' }}</span></div>
                <div class="sal-kv"><span class="sal-kv__label">服务方案</span><span class="sal-kv__value">{{ activeBill.planCode }}「{{ activeBill.planName }}」{{ activeBill.planVer }}</span></div>
                <div class="sal-kv"><span class="sal-kv__label">方案到期日</span><span class="sal-kv__value">{{ activePlan ? activePlan.to : '—' }} · {{ activeBill.planCity || '—' }}</span></div>
                <div class="sal-kv"><span class="sal-kv__label">社保出账</span><span class="sal-kv__value">社保公积金单独出账，不计入本账单</span></div>
              </template>
              <div class="sal-kv"><span class="sal-kv__label">生成</span><span class="sal-kv__value">{{ activeBill.createdAt || '—' }} · {{ activeBill.creator || '—' }}</span></div>
              <div class="sal-kv"><span class="sal-kv__label">确认</span><span class="sal-kv__value">{{ activeBill.confirmedAt ? `${activeBill.confirmedAt} · ${activeBill.confirmer}` : '—' }}</span></div>
              <div class="sal-kv"><span class="sal-kv__label">关联结算账单</span><span class="sal-kv__value">{{ activeBill.settleCode ? `${activeBill.settleCode}（${activeBill.settleStatus || '待开票'}）` : '—' }}</span></div>
              <template v-if="activeBill.status === '已作废'">
                <div class="sal-kv"><span class="sal-kv__label">作废原因</span><span class="sal-kv__value">{{ activeBill.voidReason || '—' }}</span></div>
                <div class="sal-kv"><span class="sal-kv__label">作废时间</span><span class="sal-kv__value">{{ activeBill.voidAt || '—' }}</span></div>
              </template>
            </div>
          </div>
        </div>

        <div class="ui-card">
          <div class="ui-card__body">
            <div class="sal-sub-title">账单金额</div>
            <div class="sal-amount-card">
              <div class="sal-amount-card__main">
                <div>
                  <div class="sal-amount-card__label">账单总额（应发工资合计）</div>
                  <div class="sal-amount-card__value">￥{{ money(activeBill.amount) }}</div>
                </div>
                <div style="text-align: right">
                  <div class="sal-amount-card__label">人均</div>
                  <div class="pv-strong" style="font-size: 16px; font-variant-numeric: tabular-nums">￥{{ money(activeBill.people ? activeBill.amount / activeBill.people : 0) }}</div>
                  <div class="sal-amount-card__label" style="margin-top: 4px">{{ activeBill.people }} 人 · {{ (activeBill.groupIds || []).length }} 个薪资组</div>
                </div>
              </div>
              <div class="sal-amount-card__sub">账单金额 = 应发工资合计，只含工资；社保公积金单独出账，个税与个人社保不计入。</div>
            </div>
            <div v-if="activeBill.type === 'client'" class="sal-note">
              客户薪资账单另按服务方案计取服务费，服务费不计入账单金额，在推送结算单时按薪资条线按人月项目单独列示。
            </div>
            <div v-else class="sal-note">
              本公司成本账单金额直接计入内部成本中心，不产生客户应收。
            </div>
          </div>
        </div>
      </div>

      <!-- 结算与推送 -->
      <div class="ui-card" style="margin-top: 12px">
        <div class="ui-card__body">
          <div class="sal-sub-title">
            结算与推送
            <small v-if="activeBill.type === 'company'">内部成本中心</small>
            <small v-else>客户应收结算单</small>
          </div>
          <template v-if="activeBill.type === 'company'">
            <div class="sal-info-box" style="margin-bottom: 0">
              <span class="sal-info-box__icon">i</span>
              <span>本公司成本账单只进入内部成本中心，不生成应收结算单；确认后即可作为当期人力成本计入财务核算，如需调整可作废后重新出账。</span>
            </div>
          </template>
          <template v-else>
            <div v-if="activeBill.status === '已作废'" class="sal-warn-box is-danger" style="margin-bottom: 0">
              <span class="sal-warn-box__icon">!</span>
              <span>该客户账单已作废，不生成结算单；作废原因：{{ activeBill.voidReason || '—' }}（{{ activeBill.voidAt || '—' }}）。如需重新出账，请回到列表生成新账单。</span>
            </div>
            <template v-else-if="activeBill.status === '已推送'">
              <div class="sal-detail-grid sal-detail-grid--3">
                <div class="sal-kv"><span class="sal-kv__label">结算单号</span><span class="sal-kv__value pv-strong">{{ activeBill.settleCode }}</span></div>
                <div class="sal-kv"><span class="sal-kv__label">结算进度</span><span class="sal-kv__value">{{ activeBill.settleStatus || '待开票' }}</span></div>
                <div class="sal-kv"><span class="sal-kv__label">推送时间</span><span class="sal-kv__value">{{ activeBill.pushAt || '—' }}</span></div>
                <div class="sal-kv"><span class="sal-kv__label">推送版本</span><span class="sal-kv__value">第 {{ activeBill.pushVer || 1 }} 次推送</span></div>
                <div class="sal-kv"><span class="sal-kv__label">代发批次</span><span class="sal-kv__value">{{ activeBill.batchAt ? `${activeBill.batchNo || '代发批次'} · ${activeBill.batchAt}` : '未代发' }}</span></div>
                <div class="sal-kv"><span class="sal-kv__label">撤回条件</span><span class="sal-kv__value">{{ billCanRevert(activeBill).ok ? '待开票且未代发，可撤回' : billCanRevert(activeBill).reason }}</span></div>
              </div>
              <div class="sal-sub-title" style="margin-top: 14px">结算明细 <small>来自方案 {{ activeBill.planCode }}「{{ activeBill.planName }}」</small></div>
              <div class="pv-table-wrap">
                <table class="sal-fee-table">
                  <thead>
                    <tr>
                      <th>费用项</th><th>归属</th><th>收费方式</th>
                      <th class="num">数量</th><th class="num">单价（元）</th><th class="num">金额（元）</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>工资代发</td><td>代收代付</td><td>—</td>
                      <td class="num">{{ activeBill.people }} 人</td><td class="num">—</td>
                      <td class="num">{{ money(activeBill.amount) }}</td>
                    </tr>
                    <tr v-for="f in activeBillFeeRows" :key="f.name">
                      <td>{{ f.name }}</td><td>自营收入</td><td>{{ f.mode }}</td>
                      <td class="num">{{ activeBill.people }} 人</td><td class="num">{{ money(f.price) }}</td>
                      <td class="num">{{ money(f.amount) }}</td>
                    </tr>
                    <tr class="is-total">
                      <td colspan="5">推送合计（账单金额 + 服务费）</td>
                      <td class="num">{{ money(round2(activeBill.amount + activeBillSvcFee)) }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div class="sal-note">{{ activeFeeNote }}</div>
            </template>
            <template v-else>
              <div class="sal-info-box" style="margin-bottom: 10px">
                <span class="sal-info-box__icon">i</span>
                <span>{{ activeBill.status === '待确认' ? '账单确认后状态变为「已确认」，确认后可推送结算单生成客户应收；确认前可删除或重新生成。' : '账单已确认，可推送结算单生成客户应收；推送后结算进度默认为「待开票」，可撤回（未开票且未代发时）。' }}</span>
              </div>
              <div class="sal-detail-grid">
                <div class="sal-kv"><span class="sal-kv__label">服务费规则</span><span class="sal-kv__value">按方案 {{ activeBill.planCode }}「{{ activeBill.planName }}」薪资条线按人月项目计取</span></div>
                <div class="sal-kv"><span class="sal-kv__label">预估服务费</span><span class="sal-kv__value pv-num">{{ activeFeeNote || '—' }}</span></div>
              </div>
              <div v-if="activePlanBlock" class="sal-warn-box" style="margin: 10px 0 0">
                <span class="sal-warn-box__icon">!</span>
                <span>{{ activePlanBlock }}，无法推送结算单。</span>
              </div>
              <div v-else style="margin-top: 10px">
                <button v-if="activeBill.status === '已确认'" type="button" class="ui-btn ui-btn--primary" @click="openPush(activeBill)">推送结算单</button>
              </div>
            </template>
          </template>
        </div>
      </div>

      <!-- 来源薪资组 -->
      <div class="ui-card" style="margin-top: 12px">
        <div class="ui-card__body" style="padding-bottom: 0">
          <div class="sal-sub-title">来源薪资组 <small>覆盖 {{ activeSourceRows.length }} 个核算记录</small></div>
        </div>
        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead>
              <tr>
                <th>薪资组</th>
                <th style="width: 70px" class="sal-num">人数</th>
                <th style="width: 130px" class="sal-num">应发合计</th>
                <th style="width: 100px" class="sal-num">占比</th>
                <th style="width: 230px">核算记录</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in activeSourceRows" :key="r.id">
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-strong">{{ r.groupName }}</div>
                    <div class="pv-cell__sub">{{ groupOf(r.groupId) ? groupOf(r.groupId).code : '—' }} · {{ r.period }}</div>
                  </div>
                </td>
                <td class="sal-num">{{ r.people != null ? r.people : r.count }}</td>
                <td class="sal-num">{{ money(r.gross) }}</td>
                <td class="sal-num">{{ activeBill.amount ? Math.round((r.gross / activeBill.amount) * 1000) / 10 : 0 }}%</td>
                <td>
                  <span class="pv-num">{{ r.id }}</span>
                  <UiTag :text="r.status" :type="r.status === '已锁定' ? 'success' : 'warning'" style="margin: 0 4px" />
                  <button type="button" class="ui-btn ui-btn--link" @click="goRun">查看核算记录</button>
                </td>
              </tr>
              <tr v-if="activeSourceRows.length" class="sal-total-row">
                <td>合计</td>
                <td class="sal-num">{{ activeBill.people }}</td>
                <td class="sal-num">{{ money(activeBill.amount) }}</td>
                <td class="sal-num">100%</td>
                <td></td>
              </tr>
              <tr v-if="!activeSourceRows.length"><td colspan="5"><div class="pv-empty-cell">来源算薪记录已不存在，请重新生成或作废该账单</div></td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- 需关注人员 -->
      <div class="ui-card" style="margin-top: 12px">
        <div class="ui-card__body">
          <div class="sal-sub-title">需关注人员 <small>覆盖人员中的未定薪 / 未缴社保等异常</small></div>
          <div v-if="activeWatch.length" class="pv-table-wrap">
            <table class="ui-table ui-table--wide">
              <thead><tr><th style="width: 90px">工号</th><th style="width: 100px">姓名</th><th style="width: 140px">部门</th><th>需关注原因</th></tr></thead>
              <tbody>
                <tr v-for="w in activeWatch" :key="w.empNo">
                  <td class="pv-num">{{ w.empNo }}</td>
                  <td class="pv-strong">{{ w.name }}</td>
                  <td>{{ w.dept }}</td>
                  <td><span v-for="iss in w.issues" :key="iss" class="sal-issue-dot" style="margin-right: 4px">{{ iss }}</span></td>
                </tr>
              </tbody>
            </table>
          </div>
          <div v-else class="sal-note" style="margin: 0">本账单覆盖范围内未发现需关注人员。</div>
        </div>
      </div>

      <div class="sal-summary" style="margin-top: 12px">
        <div class="sal-summary__item">
          来源薪资组合计：<b>{{ activeSourceRows.length }}</b> 组 · <b>{{ activeBill.people }}</b> 人 · <b class="is-primary">￥{{ money(activeBill.amount) }}</b>
        </div>
        <div class="sal-summary__div"></div>
        <div class="sal-summary__item" v-if="activeBill.type === 'client'">服务费 <b>￥{{ money(activeBillSvcFee) }}</b></div>
        <div class="sal-summary__item" v-if="activeBill.type === 'client'">推送合计 <b class="is-primary">￥{{ money(round2(activeBill.amount + activeBillSvcFee)) }}</b></div>
        <div style="margin-left: auto; display: flex; gap: 8px">
          <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="openPersonExport(activeBill)">导出人员明细</button>
          <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="goRun">去工资表查看</button>
        </div>
      </div>
    </template>

    <!-- 生成账单 -->
    <UiModal v-model="genModal" title="生成薪资账单" size="xl">
      <div class="gen-type-tabs">
        <button type="button" class="gen-type" :class="{ 'is-on': genType === 'company' }" @click="setGenType('company')">
          <b>本公司成本账单</b>
          <span>本公司员工薪资组，计入内部成本中心</span>
        </button>
        <button type="button" class="gen-type" :class="{ 'is-on': genType === 'client' }" @click="setGenType('client')">
          <b>客户薪资账单</b>
          <span>客户员工薪资组，按服务方案推送结算单</span>
        </button>
      </div>
      <div class="sal-form-grid" style="margin-top: 12px">
        <div class="ui-field">
          <div class="ui-field__label">账期<span class="sal-req">*</span></div>
          <input v-model="genPeriod" type="month" class="ui-input" style="max-width: 180px" @change="genSelected = []" />
        </div>
        <template v-if="genType === 'client'">
          <div class="ui-field">
            <div class="ui-field__label">客户<span class="sal-req">*</span></div>
            <select v-model="genClientId" class="ui-select" @change="onGenClientChange">
              <option value="">请选择客户</option>
              <option v-for="c in clientOptions" :key="c.id" :value="c.id">{{ c.short }}（{{ c.name }}）</option>
            </select>
          </div>
          <div class="ui-field">
            <div class="ui-field__label">服务方案<span class="sal-req">*</span></div>
            <select v-model="genPlanId" class="ui-select" :disabled="!genClientId">
              <option value="">请选择服务方案</option>
              <option v-for="p in genPlanOptions" :key="p.id" :value="p.id" :disabled="p.status !== '已生效'">
                {{ p.code }} 「{{ p.name }}」{{ p.version }}（{{ p.status }}）
              </option>
            </select>
          </div>
        </template>
      </div>

      <template v-if="genType === 'client'">
        <div v-if="genPlan" class="gen-plan-box">
          <div class="gen-plan-box__head">
            <b>{{ genPlan.name }}</b>
            <span class="sal-mini-tag" :class="genPlan.status === '已生效' ? 'is-green' : 'is-warn'">{{ genPlan.status }}</span>
            <span class="sal-mini-tag is-gray">{{ genPlan.version }}</span>
            <span class="gen-plan-box__meta">有效期 {{ genPlan.from }} ~ {{ genPlan.to }} · {{ genPlan.city }}</span>
          </div>
          <div class="gen-plan-box__items">
            <span v-for="it in genPlan.items" :key="it.name" class="sal-mini-tag" :class="it.owner === '薪资' ? 'is-blue' : 'is-gray'">
              {{ it.name }}：{{ it.mode === '按人月' ? `${it.price} 元/人/月` : it.mode === '打包价' ? '打包价' : it.mode }}
            </span>
          </div>
        </div>
        <div v-if="genClientId && genPlanBlock" class="sal-warn-box" style="margin-top: 10px">
          <span class="sal-warn-box__icon">!</span>
          <span><b>无法出账：</b>{{ genPlanBlock }}。请选择包含「工资代发」服务的有效方案，或先到服务方案中调整服务项。</span>
        </div>
        <div v-if="genPlan && genPlan.to && genPeriod && genPlan.to < nextMonthFirstDay(genPeriod)" class="sal-warn-box" style="margin-top: 10px">
          <span class="sal-warn-box__icon">!</span>
          <span>方案将于 {{ genPlan.to }} 到期，出账账期 {{ genPeriod }} 超出方案有效期，请确认续签后再出账。</span>
        </div>
      </template>

      <div class="sal-sub-title" style="margin-top: 14px">
        选择已锁定工资表
        <small>账期 {{ genPeriod }} · 待出账 {{ genCandidates.length }} 组，已选 {{ genSelected.length }} 组</small>
      </div>
      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th style="width: 42px">
                <input type="checkbox" :checked="genAllChecked" :disabled="!genCandidates.length" @change="toggleGenAll($event.target.checked)" />
              </th>
              <th>薪资组</th>
              <th style="width: 150px">出账对象</th>
              <th style="width: 64px" class="sal-num">人数</th>
              <th style="width: 120px" class="sal-num">应发合计</th>
              <th style="width: 170px">锁定时间 / 操作人</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in genCandidates" :key="r.id">
              <td><input type="checkbox" :checked="genSelected.includes(r.groupId)" @change="toggleGenRow(r.groupId, $event.target.checked)" /></td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-strong">{{ r.groupName }}</div>
                  <div class="pv-cell__sub">{{ groupOf(r.groupId) ? groupOf(r.groupId).code : '—' }} · {{ r.id }}</div>
                </div>
              </td>
              <td>{{ genType === 'client' ? `客户 · ${genClient ? genClient.short : '—'}` : '本公司成本' }}</td>
              <td class="sal-num">{{ r.people != null ? r.people : r.count }}</td>
              <td class="sal-num">{{ money(r.gross) }}</td>
              <td>
                <div>{{ r.lockedAt || '—' }}</div>
                <div class="pv-cell__sub">{{ r.operator || '—' }}</div>
              </td>
            </tr>
            <tr v-if="!genCandidates.length">
              <td colspan="6">
                <div class="pv-empty-cell">
                  {{ genType === 'client' && !genClientId ? '请先选择客户与服务方案' : '该账期没有符合条件的待出账已锁定薪资组（可能已全部出账或尚未锁定）' }}
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="sal-modal-sum">
        <span>已选 <b>{{ genSelected.length }}</b> 组</span>
        <span>人数 <b>{{ genTotals.people }}</b> 人</span>
        <span>账单金额 <b class="is-primary">￥{{ money(genTotals.amount) }}</b></span>
      </div>
      <div class="sal-note">账单金额 = 应发工资合计，只含工资；社保公积金单独出账，个税与个人社保不计入。</div>
      <div v-if="genType === 'client' && genPlanHasFee" class="sal-note">
        预估服务费（推送结算单时列示，不计入账单金额）：{{ genPlan ? planHeadFee(genPlan, '薪资') : 0 }} 元/人/月 × {{ genTotals.people }} 人 = ￥{{ money(round2((genPlan ? planHeadFee(genPlan, '薪资') : 0) * genTotals.people)) }}
      </div>
      <div v-if="genError" class="sal-warn-box is-danger" style="margin-top: 10px; margin-bottom: 0">
        <span class="sal-warn-box__icon">!</span>
        <span>{{ genError }}</span>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="genModal = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" :disabled="!genSelected.length" @click="submitGen">生成账单</button>
      </template>
    </UiModal>

    <!-- 确认账单 -->
    <UiModal v-model="confirmModal" title="确认账单">
      <template v-if="confirmTarget">
        <div class="sal-warn-box">
          <span class="sal-warn-box__icon">!</span>
          <span>确认后账单人数、覆盖薪资组与金额将<b>锁定</b>，不能直接修改；如需调整，仅可在未推送时作废后重新出账。请核对以下信息后确认。</span>
        </div>
        <div class="sal-detail-grid">
          <div class="sal-kv"><span class="sal-kv__label">账单编号</span><span class="sal-kv__value pv-strong">{{ confirmTarget.code }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">出账对象</span><span class="sal-kv__value">{{ billTypeName(confirmTarget) }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">覆盖薪资组</span><span class="sal-kv__value">{{ billRunNames(confirmTarget, sal.runs) }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">人数</span><span class="sal-kv__value">{{ confirmTarget.people }} 人</span></div>
          <div class="sal-kv"><span class="sal-kv__label">账单金额</span><span class="sal-kv__value pv-strong pv-num">￥{{ money(confirmTarget.amount) }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">生成人</span><span class="sal-kv__value">{{ confirmTarget.creator }}（{{ confirmTarget.createdAt }}）</span></div>
        </div>
        <div v-if="confirmIssues.length" class="sal-warn-box is-danger" style="margin: 10px 0 0">
          <span class="sal-warn-box__icon">!</span>
          <span>来源算薪结果已变化：{{ confirmIssues.join('；') }}。建议先重新生成账单再确认。</span>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="confirmModal = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitConfirm">确认账单</button>
      </template>
    </UiModal>

    <!-- 删除账单 -->
    <UiModal v-model="delModal" title="删除账单">
      <template v-if="delTarget">
        <div class="sal-warn-box is-danger">
          <span class="sal-warn-box__icon">!</span>
          <span>删除后账单编号 <b>{{ delTarget.code }}</b> 不再使用且不可恢复；对应薪资组在 {{ delTarget.period }} 账期可重新出账。</span>
        </div>
        <div class="sal-detail-grid">
          <div class="sal-kv"><span class="sal-kv__label">账单编号</span><span class="sal-kv__value pv-strong">{{ delTarget.code }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">出账对象</span><span class="sal-kv__value">{{ billTypeName(delTarget) }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">覆盖薪资组</span><span class="sal-kv__value">{{ billRunNames(delTarget, sal.runs) }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">账单金额</span><span class="sal-kv__value pv-strong pv-num">￥{{ money(delTarget.amount) }}</span></div>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="delModal = false">取消</button>
        <button type="button" class="ui-btn ui-btn--danger" @click="submitDelete">确认删除</button>
      </template>
    </UiModal>

    <!-- 作废账单 -->
    <UiModal v-model="voidModal" title="作废账单">
      <template v-if="voidTarget">
        <div class="sal-warn-box">
          <span class="sal-warn-box__icon">!</span>
          <span>作废后账单编号 <b>{{ voidTarget.code }}</b> 保留，状态变更为「已作废」，不再计入有效账单与应收；对应薪资组可在 {{ voidTarget.period }} 账期重新出账。</span>
        </div>
        <div class="sal-detail-grid" style="margin-bottom: 10px">
          <div class="sal-kv"><span class="sal-kv__label">账单编号</span><span class="sal-kv__value pv-strong">{{ voidTarget.code }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">账单金额</span><span class="sal-kv__value pv-num">￥{{ money(voidTarget.amount) }}</span></div>
        </div>
        <div class="ui-field">
          <div class="ui-field__label">作废原因<span class="sal-req">*</span></div>
          <textarea v-model="voidReason" class="ui-textarea" rows="3" placeholder="请填写作废原因，如：薪资项调整后重新出账"></textarea>
          <div v-if="voidError" class="ui-field__error">{{ voidError }}</div>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="voidModal = false">取消</button>
        <button type="button" class="ui-btn ui-btn--danger" @click="submitVoid">确认作废</button>
      </template>
    </UiModal>

    <!-- 推送结算单 -->
    <UiModal v-model="pushModal" title="推送结算单" size="lg">
      <template v-if="pushTarget">
        <div v-if="pushBlock" class="sal-warn-box is-danger">
          <span class="sal-warn-box__icon">!</span>
          <span>无法推送：{{ pushBlock }}。</span>
        </div>
        <div v-else-if="!pushRunsOk" class="sal-warn-box is-danger">
          <span class="sal-warn-box__icon">!</span>
          <span>来源薪资组未全部锁定或已变化，请先回到列表核对账单，必要时作废后重新出账。</span>
        </div>
        <div v-if="pushDup" class="sal-warn-box">
          <span class="sal-warn-box__icon">!</span>
          <span>同方案同账期已有已推送结算单（<b>{{ pushDup.code }}</b>），重复推送可能造成重复开票，请核对后确认。</span>
        </div>
        <div class="sal-detail-grid" style="margin-bottom: 10px">
          <div class="sal-kv"><span class="sal-kv__label">客户</span><span class="sal-kv__value">{{ pushTarget.clientName }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">服务方案</span><span class="sal-kv__value">{{ pushTarget.planCode }}「{{ pushTarget.planName }}」{{ pushTarget.planVer }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">账期</span><span class="sal-kv__value">{{ pushTarget.period }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">业务单据号</span><span class="sal-kv__value pv-strong">{{ pushTarget.code }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">覆盖人数</span><span class="sal-kv__value">{{ pushTarget.people }} 人</span></div>
          <div class="sal-kv"><span class="sal-kv__label">账单金额</span><span class="sal-kv__value pv-num">￥{{ money(pushTarget.amount) }}</span></div>
        </div>
        <div class="sal-sub-title" style="margin-top: 4px">结算单明细 <small>服务费按方案清单计取</small></div>
        <div class="pv-table-wrap">
          <table class="sal-fee-table">
            <thead>
              <tr><th>费用项</th><th>归属</th><th>收费方式</th><th class="num">数量</th><th class="num">单价（元）</th><th class="num">金额（元）</th></tr>
            </thead>
            <tbody>
              <tr>
                <td>工资代发</td><td>代收代付</td><td>—</td>
                <td class="num">{{ pushTarget.people }} 人</td><td class="num">—</td>
                <td class="num">{{ money(pushTarget.amount) }}</td>
              </tr>
              <tr v-for="f in pushFeeRows" :key="f.name">
                <td>{{ f.name }}</td><td>自营收入</td><td>{{ f.mode }}</td>
                <td class="num">{{ pushTarget.people }} 人</td><td class="num">{{ money(f.price) }}</td>
                <td class="num">{{ money(f.amount) }}</td>
              </tr>
              <tr class="is-total">
                <td colspan="5">推送合计（账单金额 + 服务费）</td>
                <td class="num">{{ money(pushTotal) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="sal-note">{{ pushFeeNote }}</div>
        <div class="sal-note">服务费来自方案清单中归属「薪资」条线的按人月项目，随结算单一并推送；推送后结算单号 {{ pushTarget.code }}，结算进度默认为「待开票」。</div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="pushModal = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" :disabled="!!pushBlock || !pushRunsOk" @click="submitPush">确认推送</button>
      </template>
    </UiModal>

    <!-- 撤回结算单（阻断） -->
    <UiModal v-model="blockedModal" title="无法撤回结算单">
      <div class="sal-warn-box is-danger" style="margin-bottom: 0">
        <span class="sal-warn-box__icon">!</span>
        <span>{{ blockReason }}</span>
      </div>
      <div class="sal-note">结算进度已开票或工资已代发后不能撤回结算单，差异请通过下期差额调整处理。</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="blockedModal = false">知道了</button>
      </template>
    </UiModal>

    <!-- 撤回结算单（确认） -->
    <UiModal v-model="revertModal" title="撤回结算单">
      <template v-if="revertTarget">
        <div class="sal-warn-box">
          <span class="sal-warn-box__icon">!</span>
          <span>撤回后账单状态回到「已确认」，<b>结算单不再在客户侧显示</b>；本次推送记录保留在历史中。如需重新推送，请再次点击「推送结算单」。</span>
        </div>
        <div class="sal-detail-grid">
          <div class="sal-kv"><span class="sal-kv__label">结算单号</span><span class="sal-kv__value pv-strong">{{ revertTarget.settleCode }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">结算进度</span><span class="sal-kv__value">{{ revertTarget.settleStatus || '待开票' }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">推送时间</span><span class="sal-kv__value">{{ revertTarget.pushAt || '—' }}（第 {{ revertTarget.pushVer || 1 }} 次）</span></div>
          <div class="sal-kv"><span class="sal-kv__label">覆盖人数</span><span class="sal-kv__value">{{ revertTarget.people }} 人</span></div>
          <div class="sal-kv"><span class="sal-kv__label">账单金额</span><span class="sal-kv__value pv-num">￥{{ money(revertTarget.amount) }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">服务费</span><span class="sal-kv__value pv-num">￥{{ money(billSvcFee(revertTarget)) }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">推送合计</span><span class="sal-kv__value pv-strong pv-num">￥{{ money(round2(revertTarget.amount + billSvcFee(revertTarget))) }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">代发批次</span><span class="sal-kv__value">{{ revertTarget.batchAt ? revertTarget.batchNo : '未代发' }}</span></div>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="revertModal = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitRevert">确认撤回</button>
      </template>
    </UiModal>

    <!-- 重新生成账单 -->
    <UiModal v-model="regenModal" title="重新生成账单">
      <template v-if="regenTarget">
        <div class="sal-info-box">
          <span class="sal-info-box__icon">i</span>
          <span>按当前已锁定工资表重新汇总人数与金额，账单编号不变，生成时间与生成人刷新为本次操作；仅待确认账单可重新生成。</span>
        </div>
        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead><tr><th>项目</th><th class="sal-num">当前账单</th><th class="sal-num">当前算薪结果</th><th class="sal-num">差异</th></tr></thead>
            <tbody>
              <tr>
                <td>覆盖薪资组</td>
                <td class="sal-num">{{ (regenTarget.groupIds || []).length }} 组</td>
                <td class="sal-num">{{ regenCalc.runs }} 组</td>
                <td class="sal-num">{{ regenCalc.runs - (regenTarget.groupIds || []).length }}</td>
              </tr>
              <tr>
                <td>人数</td>
                <td class="sal-num">{{ regenTarget.people }}</td>
                <td class="sal-num">{{ regenCalc.people }}</td>
                <td class="sal-num">{{ regenCalc.people - regenTarget.people }}</td>
              </tr>
              <tr>
                <td>账单金额</td>
                <td class="sal-num">￥{{ money(regenTarget.amount) }}</td>
                <td class="sal-num">￥{{ money(regenCalc.amount) }}</td>
                <td class="sal-num" :class="{ 'sal-warn': Math.abs(regenCalc.amount - regenTarget.amount) > 0.01 }">￥{{ money(round2(regenCalc.amount - regenTarget.amount)) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-if="regenCalc.runs < (regenTarget.groupIds || []).length" class="sal-warn-box" style="margin: 10px 0 0">
          <span class="sal-warn-box__icon">!</span>
          <span>部分来源薪资组的核算记录已不存在，重新生成后将仅保留存在的薪资组。</span>
        </div>
        <div v-else-if="Math.abs(regenCalc.amount - regenTarget.amount) <= 0.01 && regenCalc.people === regenTarget.people" class="sal-note">
          来源算薪结果没有变化，重新生成仅刷新生成时间。
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="regenModal = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitRegen">确认重新生成</button>
      </template>
    </UiModal>

    <!-- 导出人员明细 -->
    <UiModal v-model="personModal" title="导出人员明细" size="lg">
      <template v-if="exportTarget">
        <div class="sal-form-grid">
          <div class="ui-field">
            <div class="ui-field__label">导出范围</div>
            <div class="sal-radio-row">
              <label><input v-model="expScope" type="radio" value="bill" /> 本账单全部（{{ exportTarget.people }} 人）</label>
              <label><input v-model="expScope" type="radio" value="period" /> 该账期全部已锁定</label>
            </div>
            <div class="sal-note" style="margin-top: 4px">{{ expScope === 'bill' ? `仅导出账单 ${exportTarget.code} 覆盖的薪资组人员。` : `导出 ${exportTarget.period} 账期所有已锁定薪资组人员。` }}</div>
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
          <div class="ui-field__label">包含字段 <small class="sal-muted">已选 {{ expFields.length }} / {{ ALL_PERSON_FIELDS.length }}</small></div>
          <div class="sal-check-grid sal-check-grid--4">
            <label v-for="f in ALL_PERSON_FIELDS" :key="f" class="sal-check-item" :class="{ 'is-on': expFields.includes(f) }">
              <input v-model="expFields" type="checkbox" :value="f" style="margin-top: 2px" />
              <span class="sal-check-item__body"><span class="sal-check-item__main">{{ f }}</span></span>
            </label>
          </div>
        </div>
        <div class="ui-field" style="margin-top: 12px">
          <div class="ui-field__label">敏感字段</div>
          <label class="sal-check-item" :class="{ 'is-on': expSensitive }" style="max-width: 380px">
            <input v-model="expSensitive" type="checkbox" style="margin-top: 2px" />
            <span class="sal-check-item__body">
              <span class="sal-check-item__main">包含银行卡号（脱敏）</span>
              <span class="sal-check-item__sub">身份证号、银行卡号默认不导出；勾选后仅导出脱敏银行卡号（前 4 后 4）。</span>
            </span>
          </label>
        </div>
        <div class="ui-field" style="margin-top: 12px">
          <div class="ui-field__label">文件名</div>
          <div style="display: flex; align-items: center; gap: 8px">
            <input v-model.trim="personFilename" class="ui-input" style="flex: 1" />
            <span class="sal-muted">.{{ expFormat }}</span>
          </div>
        </div>
        <div class="sal-note">预计导出 {{ personExportRows.length }} 行；按人导出 ≥ 40 行时记录导出日志。</div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="personModal = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="confirmPersonExport">确认导出</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { usePeopleStore } from '@/stores/people'
import { useSalaryStore } from '@/stores/salary'
import {
  periodLabel, billSourceRows, billRunNames, billOpenRuns, billTypeName, billSettleText,
  billCanRevert, billIssues, billPlanBlock, billSvcFee, billFeeRows, billWatchRows,
  recomputeBill, round2, planById, plansOf, planHeadFee, clientById
} from '../seed'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { toastOk, toastErr } from '@/utils/toast'
import { csvDownload } from '@/views/attendance/data'

const router = useRouter()
const people = usePeopleStore()
const sal = useSalaryStore()
onMounted(() => sal.ensureSeeded(people.employees))

const view = ref('list')
const activeBillId = ref('')
const period = ref('2026-11')
const statusFilter = ref('')
const typeTab = ref('all')

function money(n) {
  return Number(n || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}
function groupOf(gid) {
  return sal.groups.find((g) => g.id === gid) || null
}
function groupDim(run) {
  const g = groupOf(run.groupId)
  return g && g.dim === 'client' ? 'client' : 'company'
}

const lockedGroupCount = computed(() => sal.runs.filter((r) => r.period === period.value && r.status === '已锁定').length)
const openRuns = computed(() => billOpenRuns(period.value, sal.runs, sal.bills))
const coveredGroupCount = computed(() => {
  const cov = {}
  sal.bills.forEach((b) => {
    if (b.period === period.value && b.status !== '已作废') (b.groupIds || []).forEach((g) => { cov[g] = 1 })
  })
  return Object.keys(cov).length
})

const periodBills = computed(() => sal.bills.filter((b) => b.period === period.value))
const typeCounts = computed(() => ({
  all: periodBills.value.length,
  company: periodBills.value.filter((b) => b.type === 'company').length,
  client: periodBills.value.filter((b) => b.type === 'client').length
}))
const rows = computed(() => periodBills.value.filter((b) => {
  if (statusFilter.value && b.status !== statusFilter.value) return false
  if (typeTab.value !== 'all' && b.type !== typeTab.value) return false
  return true
}))

const summary = computed(() => {
  const list = periodBills.value
  const pending = list.filter((b) => b.status === '待确认').length
  const toPush = list.filter((b) => b.type === 'client' && b.status === '已确认').length
  const serviceFee = round2(list.filter((b) => b.type === 'client' && b.status === '已推送').reduce((s, b) => s + billSvcFee(b), 0))
  const effective = list.filter((b) => b.status !== '已作废')
  return {
    pending, toPush, serviceFee,
    effectiveCount: effective.length,
    effectiveAmount: round2(effective.reduce((s, b) => s + b.amount, 0))
  }
})

function statusType(b) {
  if (b.status === '待确认') return 'warning'
  if (b.status === '已确认') return 'primary'
  if (b.status === '已推送') return 'success'
  return 'default'
}
function statusSub(b) {
  if (b.status === '待确认') return '确认后锁定金额'
  if (b.status === '已确认') return b.confirmedAt ? `${b.confirmedAt}` : '待推送'
  if (b.status === '已推送') return `${b.settleCode || b.code} · ${b.settleStatus || '待开票'}`
  if (b.status === '已作废') return b.voidAt || '已作废'
  return ''
}
function backToList() {
  view.value = 'list'
  activeBillId.value = ''
}
function openDetail(id) {
  activeBillId.value = id
  view.value = 'detail'
}
function goRun() {
  router.push('/m/salary/一键算薪')
}
function nextMonthFirstDay(p) {
  const [y, m] = p.split('-').map(Number)
  const ny = m === 12 ? y + 1 : y
  const nm = m === 12 ? 1 : m + 1
  return `${ny}-${String(nm).padStart(2, '0')}-01`
}
watch(period, () => { if (view.value === 'list') activeBillId.value = '' })

/* 详情 */
const activeBill = computed(() => sal.bills.find((b) => b.id === activeBillId.value) || null)
watch([activeBill, view], () => {
  if (view.value === 'detail' && !activeBill.value) {
    view.value = 'list'
  }
})
const activeSourceRows = computed(() => (activeBill.value ? billSourceRows(activeBill.value, sal.runs) : []))
const activeIssues = computed(() => (activeBill.value ? billIssues(activeBill.value, sal.runs) : []))
const activeWatch = computed(() => (activeBill.value ? billWatchRows(activeBill.value, sal.runs, people.employees) : []))
const activePlan = computed(() => (activeBill.value ? planById(activeBill.value.planId) : null))
const activePlanBlock = computed(() => (activeBill.value && activeBill.value.type === 'client' ? billPlanBlock(activeBill.value.planId) : ''))
const activeBillSvcFee = computed(() => (activeBill.value && activeBill.value.type === 'client' ? billSvcFee(activeBill.value) : 0))
const activeBillFeeRows = computed(() => (activeBill.value ? billFeeRows(activeBill.value) : []))
const activeFeeNote = computed(() => {
  const b = activeBill.value
  if (!b) return ''
  const rowsF = billFeeRows(b)
  if (!rowsF.length) return `方案 ${b.planCode}「${b.planName}」的服务项中没有薪资条线按人月服务费`
  return `${rowsF.map((f) => `${f.name} ${f.price} 元/人/月`).join('、')} × ${b.people} 人 = ￥${money(activeBillSvcFee.value)}`
})

/* 生成账单 */
const genModal = ref(false)
const genType = ref('company')
const genPeriod = ref('2026-11')
const genClientId = ref('')
const genPlanId = ref('')
const genSelected = ref([])
const genError = ref('')

const clientOptions = computed(() => {
  const ids = []
  sal.groups.forEach((g) => {
    if (g.status === '启用' && g.dim === 'client' && g.clientId && !ids.includes(g.clientId)) ids.push(g.clientId)
  })
  return ids.map((id) => clientById(id)).filter(Boolean)
})
const genClient = computed(() => (genClientId.value ? clientById(genClientId.value) : null))
const genPlanOptions = computed(() => (genClientId.value ? plansOf(genClientId.value) : []))
const genPlan = computed(() => (genPlanId.value ? planById(genPlanId.value) : null))
const genPlanBlock = computed(() => {
  if (genType.value !== 'client' || !genClientId.value) return ''
  return billPlanBlock(genPlanId.value)
})
const genPlanHasFee = computed(() => !!(genPlan.value && planHeadFee(genPlan.value, '薪资') > 0))

const genCandidates = computed(() => {
  const open = billOpenRuns(genPeriod.value, sal.runs, sal.bills)
  if (genType.value === 'company') return open.filter((r) => groupDim(r) === 'company')
  if (!genClientId.value) return []
  return open.filter((r) => {
    const g = groupOf(r.groupId)
    return g && g.dim === 'client' && g.clientId === genClientId.value
  })
})
const genAllChecked = computed(() => genCandidates.value.length > 0 && genSelected.value.length === genCandidates.value.length)
const genTotals = computed(() => {
  const runsSel = genCandidates.value.filter((r) => genSelected.value.includes(r.groupId))
  return runsSel.reduce((acc, r) => {
    acc.people += r.people != null ? r.people : r.count
    acc.amount += r.gross
    return acc
  }, { people: 0, amount: 0 })
})

function openGen() {
  genType.value = 'company'
  genPeriod.value = period.value
  genClientId.value = ''
  genPlanId.value = ''
  genSelected.value = []
  genError.value = ''
  genModal.value = true
}
function setGenType(t) {
  genType.value = t
  genSelected.value = []
  genError.value = ''
  if (t === 'client' && !genClientId.value && clientOptions.value.length) {
    genClientId.value = clientOptions.value[0].id
    onGenClientChange()
  }
}
function onGenClientChange() {
  genSelected.value = []
  genError.value = ''
  const plans = plansOf(genClientId.value)
  const usable = plans.find((p) => p.status === '已生效' && p.items.some((x) => x.name === '工资代发'))
  const firstEffective = plans.find((p) => p.status === '已生效')
  genPlanId.value = usable ? usable.id : (firstEffective ? firstEffective.id : '')
}
function toggleGenRow(gid, checked) {
  const arr = genSelected.value.slice()
  const i = arr.indexOf(gid)
  if (checked && i < 0) arr.push(gid)
  if (!checked && i >= 0) arr.splice(i, 1)
  genSelected.value = arr
  genError.value = ''
}
function toggleGenAll(checked) {
  genSelected.value = checked ? genCandidates.value.map((r) => r.groupId) : []
  genError.value = ''
}
function submitGen() {
  genError.value = ''
  if (genType.value === 'client') {
    if (!genClientId.value) { genError.value = '请选择客户'; return }
    if (!genPlanId.value) { genError.value = '请选择服务方案'; return }
    const block = billPlanBlock(genPlanId.value)
    if (block) { genError.value = `无法出账：${block}`; return }
  }
  if (!genSelected.value.length) { genError.value = '请至少选择一个已锁定工资表'; return }
  const res = sal.createBill({
    type: genType.value,
    period: genPeriod.value,
    groupIds: genSelected.value.slice(),
    clientId: genClientId.value,
    planId: genPlanId.value
  })
  if (!res.ok) { genError.value = res.message; return }
  genModal.value = false
  period.value = genPeriod.value
  typeTab.value = 'all'
  statusFilter.value = ''
  activeBillId.value = res.bill.id
  view.value = 'detail'
  toastOk(`账单 ${res.bill.code} 已生成，状态为待确认`)
}

/* 确认 / 删除 / 作废 */
const confirmModal = ref(false)
const confirmTarget = ref(null)
const confirmIssues = computed(() => (confirmTarget.value ? billIssues(confirmTarget.value, sal.runs) : []))
function openConfirm(b) {
  confirmTarget.value = b
  confirmModal.value = true
}
function submitConfirm() {
  const b = confirmTarget.value
  if (!b) return
  const res = sal.confirmBill(b.id)
  confirmModal.value = false
  if (res.ok) toastOk(`账单 ${b.code} 已确认，金额与覆盖薪资组已锁定`)
  else toastErr(res.message)
}

const delModal = ref(false)
const delTarget = ref(null)
function openDelete(b) {
  delTarget.value = b
  delModal.value = true
}
function submitDelete() {
  const b = delTarget.value
  if (!b) return
  const res = sal.deleteBill(b.id)
  delModal.value = false
  if (!res.ok) { toastErr(res.message); return }
  toastOk(`账单 ${b.code} 已删除，${b.period} 对应薪资组可重新出账`)
  if (view.value === 'detail' && activeBillId.value === b.id) backToList()
}

const voidModal = ref(false)
const voidTarget = ref(null)
const voidReason = ref('')
const voidError = ref('')
function openVoid(b) {
  voidTarget.value = b
  voidReason.value = ''
  voidError.value = ''
  voidModal.value = true
}
function submitVoid() {
  voidError.value = ''
  if (!voidReason.value.trim()) { voidError.value = '请填写作废原因'; return }
  const res = sal.voidBill(voidTarget.value.id, voidReason.value.trim())
  if (!res.ok) { voidError.value = res.message; return }
  toastOk(`账单 ${voidTarget.value.code} 已作废，编号已保留`)
  voidModal.value = false
}

/* 推送 / 撤回 */
const pushModal = ref(false)
const pushTarget = ref(null)
const pushBlock = computed(() => (pushTarget.value ? billPlanBlock(pushTarget.value.planId) : ''))
const pushRunsOk = computed(() => {
  if (!pushTarget.value) return false
  const rowsR = billSourceRows(pushTarget.value, sal.runs)
  return rowsR.length > 0 && rowsR.every((r) => r.status === '已锁定')
})
const pushDup = computed(() => {
  if (!pushTarget.value) return null
  return sal.bills.find((b) => b.id !== pushTarget.value.id && b.period === pushTarget.value.period && b.planId === pushTarget.value.planId && b.status === '已推送') || null
})
const pushFeeRows = computed(() => (pushTarget.value ? billFeeRows(pushTarget.value) : []))
const pushTotal = computed(() => {
  if (!pushTarget.value) return 0
  return round2(pushTarget.value.amount + billSvcFee(pushTarget.value))
})
const pushFeeNote = computed(() => {
  const b = pushTarget.value
  if (!b) return ''
  const fr = billFeeRows(b)
  if (!fr.length) return `方案 ${b.planCode} 中没有薪资条线按人月服务项，本次服务费为 0。`
  return `服务费 = ${fr.map((f) => `${f.name} ${f.price} 元/人/月`).join(' + ')} × ${b.people} 人 = ￥${money(billSvcFee(b))}`
})
function openPush(b) {
  pushTarget.value = b
  pushModal.value = true
}
function submitPush() {
  if (!pushTarget.value) return
  if (pushBlock.value) { toastErr(pushBlock.value); return }
  const res = sal.pushBill(pushTarget.value.id)
  pushModal.value = false
  if (!res.ok) { toastErr(res.message); return }
  toastOk(`结算单 ${res.bill.settleCode} 已推送，结算进度：待开票`)
}

const blockedModal = ref(false)
const blockReason = ref('')
const revertModal = ref(false)
const revertTarget = ref(null)
function openRevert(b) {
  const chk = billCanRevert(b)
  if (!chk.ok) {
    blockReason.value = chk.reason === '—' ? '仅已推送的客户薪资账单可撤回结算单' : chk.reason
    blockedModal.value = true
    return
  }
  revertTarget.value = b
  revertModal.value = true
}
function submitRevert() {
  const b = revertTarget.value
  if (!b) return
  const res = sal.revertBill(b.id)
  revertModal.value = false
  if (!res.ok) { toastErr(res.message); return }
  toastOk(`结算单 ${b.settleCode} 已撤回，账单状态回到已确认`)
}

/* 重新生成 */
const regenModal = ref(false)
const regenTarget = ref(null)
const regenCalc = computed(() => {
  if (!regenTarget.value) return { people: 0, amount: 0, runs: 0 }
  const tmp = { ...regenTarget.value, groupIds: [...(regenTarget.value.groupIds || [])] }
  recomputeBill(tmp, sal.runs)
  return { people: tmp.people, amount: tmp.amount, runs: billSourceRows(regenTarget.value, sal.runs).length }
})
function openRegen(b) {
  regenTarget.value = b
  regenModal.value = true
}
function submitRegen() {
  const b = regenTarget.value
  if (!b) return
  const res = sal.regenBill(b.id)
  regenModal.value = false
  if (!res.ok) { toastErr(res.message); return }
  toastOk(`账单 ${b.code} 已按当前算薪结果重新生成`)
}

/* 导出账单 */
function exportBill(b) {
  const src = billSourceRows(b, sal.runs)
  const lines = []
  lines.push(`账单编号,${b.code}`)
  lines.push(`账期,${b.period}`)
  lines.push(`账单类型,${b.type === 'company' ? '本公司成本账单' : '客户薪资账单'}`)
  lines.push(`出账对象,${b.type === 'client' ? `${b.clientName} / ${b.planCode} ${b.planName} ${b.planVer}` : '本公司成本中心'}`)
  lines.push(`覆盖薪资组,${billRunNames(b, sal.runs)}`)
  lines.push(`人数,${b.people}`)
  lines.push(`账单金额（应发工资合计）,"${money(b.amount)}"`)
  if (b.type === 'client') {
    lines.push(`服务费,"${money(billSvcFee(b))}"`)
    lines.push(`推送合计,"${money(round2(b.amount + billSvcFee(b)))}"`)
  }
  lines.push(`状态,${billSettleText(b)}`)
  lines.push(`生成,${b.createdAt || ''} ${b.creator || ''}`)
  lines.push(`确认,${b.confirmedAt || ''} ${b.confirmer || ''}`)
  if (b.settleCode) lines.push(`结算单号,${b.settleCode}`)
  if (b.voidReason) lines.push(`作废原因,${b.voidReason}`)
  lines.push('')
  lines.push('来源薪资组,人数,应发合计,占比')
  src.forEach((r) => {
    lines.push(`${r.groupName},${r.people != null ? r.people : r.count},"${money(r.gross)}",${b.amount ? Math.round((r.gross / b.amount) * 1000) / 10 : 0}%`)
  })
  csvDownload(`薪资账单_${b.code}.csv`, lines)
  toastOk(`账单 ${b.code} 已导出`)
}

/* 导出人员明细 */
const ALL_PERSON_FIELDS = ['工号', '姓名', '部门', '薪资组', '应发合计', '个人社保', '个税', '实发合计']
const personModal = ref(false)
const exportTarget = ref(null)
const expScope = ref('bill')
const expFormat = ref('csv')
const expFields = ref([...ALL_PERSON_FIELDS])
const expSensitive = ref(false)
const personFilename = ref('')

const personExportRows = computed(() => {
  if (!exportTarget.value) return []
  const b = exportTarget.value
  let list = []
  if (expScope.value === 'bill') {
    list = billSourceRows(b, sal.runs).flatMap((r) => r.payslips.map((p) => ({ p, run: r })))
  } else {
    list = sal.runs.filter((r) => r.period === b.period && r.status === '已锁定').flatMap((r) => r.payslips.map((p) => ({ p, run: r })))
  }
  return list
})
function openPersonExport(b) {
  exportTarget.value = b
  expScope.value = 'bill'
  expFormat.value = 'csv'
  expFields.value = [...ALL_PERSON_FIELDS]
  expSensitive.value = false
  personFilename.value = `人员明细_${b.code}`
  personModal.value = true
}
function confirmPersonExport() {
  const b = exportTarget.value
  if (!b) return
  if (!expFields.value.length) { toastErr('请至少勾选一个导出字段'); return }
  if (!personFilename.value) { toastErr('请填写文件名'); return }
  const mapField = (f, p, run) => {
    if (f === '工号') return p.empNo
    if (f === '姓名') return p.name
    if (f === '部门') return p.dept
    if (f === '薪资组') return run.groupName
    if (f === '应发合计') return p.gross
    if (f === '个人社保') return p.social
    if (f === '个税') return p.tax
    if (f === '实发合计') return p.net
    return ''
  }
  const header = ['账期', ...expFields.value]
  if (expSensitive.value) header.push('银行卡号（脱敏）')
  const lines = [header.join(',')]
  const rows = personExportRows.value
  rows.forEach(({ p, run }) => {
    const arr = [run.period, ...expFields.value.map((f) => mapField(f, p, run))]
    if (expSensitive.value) arr.push(p.bank || '')
    lines.push(arr.map((c) => {
      const s = c == null ? '' : String(c)
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
    }).join(','))
  })
  const ext = expFormat.value === 'xls' ? 'xls' : 'csv'
  csvDownload(`${personFilename.value}.${ext}`, lines)
  personModal.value = false
  toastOk(`已导出 ${rows.length} 行人员明细`)
  if (rows.length >= 40) {
    toastOk('按人导出已达 40 行，已记录导出日志')
  }
}
</script>

<style scoped>
.bill-code-link { border: 0; background: transparent; padding: 0; color: #003eb3; font-weight: 600; font-size: 13px; cursor: pointer; font-variant-numeric: tabular-nums; }
.bill-code-link:hover { text-decoration: underline; }
.bill-runs { font-size: 13px; color: #1f1f1f; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 180px; }
.bill-detail-head { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-bottom: 12px; }
.bill-detail-head .sal-bill-head__code { font-size: 18px; font-weight: 600; color: #1f1f1f; font-variant-numeric: tabular-nums; }
.bill-detail-grid { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr); gap: 12px; align-items: stretch; }
.bill-detail-grid > .ui-card { margin: 0; }
.gen-type-tabs { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.gen-type {
  display: flex; flex-direction: column; gap: 4px; padding: 12px 14px; border: 1px solid #e8e8e8; border-radius: 8px; background: #fff;
  text-align: left; cursor: pointer; color: #595959;
}
.gen-type b { font-size: 14px; color: #1f1f1f; }
.gen-type span { font-size: 12px; color: #8c8c8c; }
.gen-type.is-on { border-color: #003eb3; background: #f0f5ff; }
.gen-type.is-on b { color: #003eb3; }
.gen-plan-box { margin-top: 12px; padding: 10px 12px; background: #f7f9ff; border: 1px solid #d6e4ff; border-radius: 8px; }
.gen-plan-box__head { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; font-size: 13px; }
.gen-plan-box__meta { font-size: 12px; color: #8c8c8c; margin-left: 4px; }
.gen-plan-box__items { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
@media (max-width: 1100px) {
  .bill-detail-grid { grid-template-columns: 1fr; }
}
</style>
