<template>
  <div>
    <!-- ============================== 账期列表 ============================== -->
    <template v-if="view === 'list'">
      <div class="pv-page-head">
        <div class="pv-page-head__title">成本分摊</div>
        <div class="pv-page-head__act">
          <button type="button" class="ui-btn ui-btn--default" @click="exportAlloc">导出分摊表</button>
          <button type="button" class="ui-btn ui-btn--primary" @click="openBatchSettle">批量结账</button>
        </div>
      </div>

      <div class="statline">
        <div class="statline__item"><span class="statline__k">待执行</span><span class="statline__v" :class="{ 'statline__v--primary': stat.run }">{{ stat.run }} 期</span></div>
        <div class="statline__item"><span class="statline__k">待结账</span><span class="statline__v" :class="{ 'statline__v--warn': stat.settle }">{{ stat.settle }} 期</span></div>
        <div class="statline__item"><span class="statline__k">已结账</span><span class="statline__v statline__v--primary">{{ stat.settled }} 期</span></div>
        <div class="statline__item"><span class="statline__k">账期总数</span><span class="statline__v">{{ MONTHS.length }} 期</span><span class="statline__foot">{{ years.join('、') }} 年</span></div>
      </div>

      <div class="ui-card">
        <div class="ui-card__body">
          <div class="pv-toolbar">
            <div class="pv-filters">
              <div class="pv-filter">
                <span class="pv-filter__label">账期状态</span>
                <div class="pv-filter__ctrl" style="width: 150px">
                  <select v-model="draft.status" class="ui-select">
                    <option value="">全部状态</option>
                    <option value="run">未执行</option>
                    <option value="settle">待结账</option>
                    <option value="settled">已结账</option>
                    <option value="void">已作废</option>
                  </select>
                </div>
              </div>
              <div class="pv-filter">
                <span class="pv-filter__label">账期年份</span>
                <div class="pv-filter__ctrl" style="width: 140px">
                  <select v-model="draft.year" class="ui-select">
                    <option value="">全部年份</option>
                    <option v-for="y in years" :key="y" :value="y">{{ y }} 年</option>
                  </select>
                </div>
              </div>
              <button type="button" class="ui-btn ui-btn--soft" @click="resetFilter">重置</button>
              <button type="button" class="ui-btn ui-btn--primary" @click="applyFilter">查询</button>
            </div>
          </div>
        </div>

        <div class="table-card" style="margin-top: 0; border: 0; border-radius: 0">
          <div class="table-card__head">
            <div class="table-card__title">账期列表（{{ filtered.length }}）</div>
            <div class="table-card__extra">差额为分摊合计与费用总额之差，非 0 说明有费用未分摊完</div>
          </div>
          <div class="table-wrap">
            <table class="ui-table">
              <thead>
                <tr>
                  <th style="width: 40px">
                    <input
                      type="checkbox"
                      class="fin-checkbox"
                      aria-label="全选当前页可结账账期"
                      :checked="allChecked"
                      :disabled="!pageSelectable.length"
                      @change="toggleAll"
                    />
                  </th>
                  <th>账期</th>
                  <th>状态</th>
                  <th class="cell-num">费用总额</th>
                  <th class="cell-num">已分摊</th>
                  <th class="cell-num">差额</th>
                  <th>结账</th>
                  <th class="cell-op">操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in pageRows" :key="row.month" :class="{ 'is-locked': row.status === '已结账' }">
                  <td>
                    <input
                      v-if="row.status === '待结账'"
                      type="checkbox"
                      class="fin-checkbox"
                      :aria-label="`选择 ${row.month}`"
                      :checked="selected.includes(row.month)"
                      @change="toggleOne(row.month, $event.target.checked)"
                    />
                    <span v-else class="cell-na" title="只有待结账的账期可以批量结账">—</span>
                  </td>
                  <td><b>{{ row.month }}</b></td>
                  <td><UiTag :text="row.status" :type="statusType(row.status)" /></td>
                  <td class="cell-num">{{ moneyC0(row.total) }}</td>
                  <td class="cell-num">
                    <template v-if="row.has">{{ moneyC0(row.allocSum) }}</template>
                    <span v-else class="cell-na">—</span>
                  </td>
                  <td class="cell-num">
                    <template v-if="row.diff == null"><span class="cell-na">—</span></template>
                    <span v-else :class="Math.abs(row.diff) < 0.01 ? 'cell-ok' : 'cell-bad'">
                      {{ Math.abs(row.diff) < 0.01 ? '0' : moneyC0(row.diff) }}
                    </span>
                  </td>
                  <td>
                    <span v-if="row.status === '已结账'" class="settle-cell">
                      <span class="settle-cell__at">{{ row.settledAt }}</span>
                      <span v-if="row.settledBy" class="settle-cell__by">{{ row.settledBy }}</span>
                    </span>
                    <span v-else class="cell-na">—</span>
                  </td>
                  <td class="cell-op">
                    <div class="row-actions">
                      <template v-if="row.status === '已结账'">
                        <button type="button" class="ui-btn ui-btn--link" @click="openDetail(row.month)">查看</button>
                      </template>
                      <template v-else-if="row.has">
                        <button type="button" class="ui-btn ui-btn--link" @click="openDetail(row.month)">查看明细</button>
                        <span class="row-actions__divider"></span>
                        <button type="button" class="ui-btn ui-btn--link" @click="askSettle(row.month)">结账</button>
                        <span class="row-actions__divider"></span>
                        <button type="button" class="ui-btn ui-btn--link" @click="openDetail(row.month)">详情</button>
                      </template>
                      <template v-else>
                        <button
                          type="button"
                          class="ui-btn ui-btn--link"
                          :disabled="row.blocked"
                          :title="row.blocked ? '前置条件未通过，进入详情查看原因' : ''"
                          @click="requestRun(row.month)"
                        >执行分摊</button>
                        <span class="row-actions__divider"></span>
                        <button type="button" class="ui-btn ui-btn--link" @click="openDetail(row.month)">详情</button>
                      </template>
                    </div>
                  </td>
                </tr>
                <tr v-if="!pageRows.length">
                  <td colspan="8">
                    <div class="empty-block">
                      <div class="empty-block__title">没有符合条件的账期</div>
                      <div class="empty-block__desc">{{ applied.status || applied.year ? '当前筛选条件下没有账期，清除筛选可看全部' : '还没有任何账期数据' }}</div>
                      <button v-if="applied.status || applied.year" type="button" class="ui-btn ui-btn--soft" @click="resetFilter">清除筛选</button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <UiPager v-model:page="page" :total="filtered.length" :size="10" />
        </div>
      </div>
    </template>

    <!-- ============================== 账期详情（三页签） ============================== -->
    <template v-else>
      <div class="pv-page-head">
        <div class="alloc-detail-title">
          <button type="button" class="back-link" @click="backToList">成本分摊</button>
          <span class="back-sep">/</span>
          <span class="alloc-detail-title__cur">{{ detailMonth }} 账期</span>
        </div>
        <div class="pv-page-head__act">
          <template v-if="detailStatus === '已结账'">
            <button type="button" class="ui-btn ui-btn--default" @click="openVoid">作废已结账结果</button>
          </template>
          <template v-else-if="activeRows.length">
            <button type="button" class="ui-btn ui-btn--default" @click="openVoid">作废本期</button>
            <button type="button" class="ui-btn ui-btn--primary" @click="askSettle(detailMonth)">结账本期</button>
          </template>
          <template v-else>
            <button
              type="button"
              class="ui-btn ui-btn--primary"
              :disabled="checks.blocked"
              :title="checks.blocked ? '有未通过的前置条件，请先处理' : ''"
              @click="requestRun(detailMonth)"
            >执行分摊</button>
          </template>
        </div>
      </div>

      <div class="sub-tabs">
        <button type="button" class="sub-tabs__tab" :aria-selected="detailTab === 'run'" @click="detailTab = 'run'">
          分摊明细<span class="sub-tabs__hint">检查与生成</span>
        </button>
        <button type="button" class="sub-tabs__tab" :aria-selected="detailTab === 'check'" @click="detailTab = 'check'">
          核对<span class="sub-tabs__hint">与上期比对</span>
        </button>
        <button type="button" class="sub-tabs__tab" :aria-selected="detailTab === 'adjust'" @click="detailTab = 'adjust'">
          调整记录<span class="sub-tabs__hint">手工调整与作废</span>
        </button>
      </div>

      <!-- ---------- Tab 1：分摊明细 ---------- -->
      <template v-if="detailTab === 'run'">
        <div v-if="failedChecks.length" class="block-box">
          <div class="block-box__head">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 17h.01" stroke-linecap="round"/></svg>
            <span>有 {{ failedChecks.length }} 项未通过，处理完才能执行</span>
          </div>
          <div v-for="it in failedChecks" :key="it.k" class="block-row">
            <span class="block-row__dot" :class="it.soft ? 'block-row__dot--warn' : 'block-row__dot--err'"></span>
            <div class="block-row__main">
              <div class="block-row__title">{{ it.title }}</div>
              <div class="block-row__desc">{{ it.fail }}　<span class="block-row__hint">{{ it.hint }}</span></div>
            </div>
            <button v-if="it.fixTo" type="button" class="ui-btn ui-btn--link" @click="goFix(it.fixTo)">{{ it.fixText || '去处理' }}</button>
          </div>
        </div>

        <div v-if="!activeRows.length" class="table-card">
          <div class="table-card__head">
            <div class="table-card__title">分摊结果</div>
            <div class="table-card__extra">尚未生成</div>
          </div>
          <div class="empty-block">
            <div class="empty-block__title">{{ failedChecks.length ? '先处理上方问题再执行' : detailMonth + ' 还没有分摊结果' }}</div>
            <div class="empty-block__desc">{{ failedChecks.length ? '这些问题解决后，右上「执行分摊」会自动可用' : '点击右上「执行分摊」按规则计算各项目应承担的费用' }}</div>
            <button
              v-if="!failedChecks.length"
              type="button"
              class="ui-btn ui-btn--primary"
              @click="requestRun(detailMonth)"
            >执行分摊</button>
          </div>
        </div>

        <template v-else>
          <div v-if="staleRows.length" class="info-banner info-banner--warning">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 17h.01" stroke-linecap="round"/></svg>
            <span>有 <b>{{ staleRows.length }}</b> 条结果对应的费用已被修改，这些结果已失效且不计入利润。
              <button type="button" class="ui-btn ui-btn--link" @click="requestRun(detailMonth)">重新分摊 ›</button>
            </span>
          </div>

          <div v-if="activeRun" class="status-strip">
            <span class="status-strip__badge"><UiTag :text="detailStatus" :type="statusType(detailStatus)" /></span>
            <span>
              {{ activeRun.by }} 于 {{ activeRun.at }} 生成 · {{ activeRows.length }} 条明细
              <template v-if="activeRun.closedAt"> · {{ activeRun.closedBy || activeRun.by }} 于 {{ activeRun.closedAt }} 结账</template>
            </span>
          </div>

          <div class="table-card" style="margin-top: 0">
            <div class="table-card__head">
              <div class="table-card__title">分摊结果（{{ groups.length }} 类 · {{ activeRows.length }} 条）</div>
              <div class="table-card__extra">点击分组展开到项目；系统值与调整额分列，最终承担 = 系统 + 调整</div>
            </div>
            <div class="table-wrap">
              <table class="ui-table">
                <thead>
                  <tr>
                    <th>费用类型</th>
                    <th>命中规则</th>
                    <th class="cell-num">费用金额</th>
                    <th class="cell-num">系统分摊</th>
                    <th class="cell-num">手工调整</th>
                    <th class="cell-num">最终承担</th>
                    <th>校验</th>
                  </tr>
                </thead>
                <tbody>
                  <template v-for="g in groups" :key="g.expenseId">
                    <tr>
                      <td>
                        <button type="button" class="ui-btn ui-btn--link" style="font-weight: 500" @click="toggleGroup(g.expenseId)">
                          {{ expanded[g.expenseId] ? '▾' : '▸' }} {{ g.categoryName }}
                        </button>
                        <span class="cell-sub">{{ g.expenseId }} · {{ g.items.length }} 个对象</span>
                      </td>
                      <td>
                        <UiTag :text="g.basis" :type="basisType(g.basis)" />
                        <span class="cell-sub">{{ g.ruleName }} v{{ g.ruleVersion }}</span>
                      </td>
                      <td class="cell-num">{{ moneySC(g.amount) }}</td>
                      <td class="cell-num">{{ moneySC(g.sysAmt) }}</td>
                      <td class="cell-num">{{ g.adjAmt ? signedMoney(g.adjAmt) : '—' }}</td>
                      <td class="cell-num"><span class="cell-strong">{{ moneySC(g.finalAmt) }}</span></td>
                      <td>
                        <span v-if="g.balanced" class="cell-ok">✓ 平</span>
                        <span v-else class="cell-bad">! 不平</span>
                      </td>
                    </tr>
                    <template v-if="expanded[g.expenseId]">
                      <tr v-for="a in g.items" :key="a.targetId" class="alloc-sub">
                        <td style="padding-left: 28px">
                          {{ a.targetName }}
                          <span class="cell-sub">
                            {{ a.targetId }}
                            <template v-if="a.headcountSnapshot != null"> · {{ a.headcountSnapshot }} 人 · {{ a.snapshotMonth }} 快照</template>
                          </span>
                        </td>
                        <td class="cell-num">{{ money(a.weight) }}</td>
                        <td class="cell-num">{{ pct(a.ratio, 2) }}</td>
                        <td class="cell-num">
                          {{ moneySC(a.allocAmount) }}
                          <span v-if="a.isTail" class="cell-sub">承接尾差</span>
                        </td>
                        <td class="cell-num">
                          <template v-if="adjOfRow(a)">
                            <span :class="adjOfRow(a).status === '已批准' ? (adjOfRow(a).delta >= 0 ? 'adj-up' : 'adj-down') : 'adj-pending'">
                              {{ signedMoney(adjOfRow(a).delta) }}
                              <span v-if="adjOfRow(a).status === '待审批'" class="cell-sub">待审批</span>
                            </span>
                          </template>
                          <span v-else class="cell-empty">—</span>
                        </td>
                        <td class="cell-num"><span class="cell-strong">{{ moneySC(finalOf(a)) }}</span></td>
                        <td>
                          <button type="button" class="ui-btn ui-btn--link" @click="openAdjust(a)">调整</button>
                        </td>
                      </tr>
                    </template>
                  </template>
                </tbody>
              </table>
            </div>
            <div class="balance-bar">
              <div class="balance-bar__nums">
                <span>费用合计 <b>{{ moneySC(balance.expSum) }}</b></span>
                <span class="balance-bar__op">=</span>
                <span>系统分摊 <b>{{ moneySC(balance.sysTotal) }}</b></span>
                <span class="balance-bar__op">+</span>
                <span>手工调整 <b>{{ signedMoney(balance.adjTotal) }}</b></span>
                <span class="balance-bar__op">=</span>
                <span>最终承担 <b>{{ moneySC(balance.finalTotal) }}</b></span>
              </div>
              <div class="balance-bar__verdict" :class="balance.balanced ? 'is-ok' : 'is-bad'">
                {{ balance.balanced ? '✓ 完全平衡（差额 0.00）' : `! 不平，差额 ${moneySC(balance.diff)}` }}
              </div>
            </div>
          </div>
        </template>
      </template>

      <!-- ---------- Tab 2：核对 ---------- -->
      <template v-else-if="detailTab === 'check'">
        <template v-if="!activeRows.length">
          <div class="table-card" style="margin-top: 0">
            <div class="table-card__head"><div class="table-card__title">核对</div></div>
            <div class="empty-block">
              <div class="empty-block__title">{{ detailMonth }} 还没有分摊结果</div>
              <div class="empty-block__desc">先在「分摊明细」页生成结果，再来核对</div>
              <button type="button" class="ui-btn ui-btn--primary" @click="detailTab = 'run'">去执行</button>
            </div>
          </div>
        </template>
        <template v-else>
          <div v-if="swingCount" class="info-banner info-banner--warning">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 17h.01" stroke-linecap="round"/></svg>
            <span>有 <b>{{ swingCount }}</b> 个项目的分摊金额较 {{ prevMonth }} 波动超过 30%，请确认是否由人数变化、场地调整或规则变更引起。</span>
          </div>
          <div v-else-if="prevMonth" class="info-banner">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01" stroke-linecap="round"/></svg>
            <span>各项目分摊金额较上期变化均未超过 30%，波动在正常范围。</span>
          </div>
          <div v-else class="info-banner">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01" stroke-linecap="round"/></svg>
            <span>该账期是首个账期，没有上期分摊结果可供比对。</span>
          </div>

          <div class="table-card" style="margin-top: 0">
            <div class="table-card__head">
              <div class="table-card__title">本期 vs {{ prevMonth || '上期' }}（{{ checkRows.length }} 个项目）</div>
              <div class="table-card__extra">按变化额绝对值排序</div>
            </div>
            <div class="table-wrap">
              <table class="ui-table">
                <thead>
                  <tr>
                    <th>项目</th>
                    <th class="cell-num">上期分摊</th>
                    <th class="cell-num">本期分摊</th>
                    <th class="cell-num">变化额</th>
                    <th class="cell-num">变化率</th>
                    <th>判定</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="x in checkPageRows" :key="x.id" :class="{ 'row-swing': x.swing }">
                    <td>{{ x.name }}<span class="cell-sub">{{ x.id }}</span></td>
                    <td class="cell-num">{{ moneySC(x.prev) }}</td>
                    <td class="cell-num">{{ moneySC(x.cur) }}</td>
                    <td class="cell-num">{{ signedMoney(x.delta) }}</td>
                    <td class="cell-num">{{ x.rate == null ? '—' : pct(x.rate) }}</td>
                    <td>
                      <UiTag v-if="x.swing" text="波动超 30%" type="warning" />
                      <UiTag v-else text="正常" type="success" />
                    </td>
                  </tr>
                  <tr v-if="!checkPageRows.length">
                    <td colspan="6"><div class="empty-block">没有可核对的记录</div></td>
                  </tr>
                </tbody>
              </table>
            </div>
            <UiPager v-model:page="checkPage" :total="checkRows.length" :size="10" />
          </div>
        </template>
      </template>

      <!-- ---------- Tab 3：调整记录 ---------- -->
      <template v-else>
        <div class="info-banner">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01" stroke-linecap="round"/></svg>
          <span>这里记录<b>本期所有手工调整</b>及其流转状态。审核动作在「<b>调整审核</b>」菜单里完成，本页只负责查看与撤回。分摊结果不会被物理删除，所有操作留痕，可追溯到人、时间和原因。</span>
        </div>

        <div class="table-card" style="margin-top: 0">
          <div class="table-card__head">
            <div class="table-card__title">手工调整（{{ monthAdjustments.length }}）</div>
            <div class="table-card__extra">调整后合计仍须等于费用总额，否则无法提交</div>
          </div>
          <div class="table-wrap">
            <table class="ui-table">
              <thead>
                <tr>
                  <th>费用 / 单号</th>
                  <th>分摊对象</th>
                  <th class="cell-num">系统值</th>
                  <th class="cell-num">调整额</th>
                  <th class="cell-num">调整后</th>
                  <th>原因</th>
                  <th>状态</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="a in adjPageRows" :key="a.id">
                  <td>{{ a.categoryName }}<span class="cell-sub">{{ a.expenseId }} · {{ a.id }}</span></td>
                  <td>{{ a.targetName }}<span class="cell-sub">{{ a.targetId }}</span></td>
                  <td class="cell-num">{{ moneySC(a.systemAmount) }}</td>
                  <td class="cell-num">{{ signedMoney(a.delta) }}</td>
                  <td class="cell-num">{{ moneySC(round2(a.systemAmount + a.delta)) }}</td>
                  <td>{{ a.reason }}</td>
                  <td>
                    <UiTag :text="a.status" :type="adjStatusType(a.status)" />
                    <span v-if="a.approvedBy" class="cell-sub">{{ a.approvedBy }} · {{ a.approvedAt }}</span>
                  </td>
                  <td>
                    <div class="row-actions">
                      <button v-if="a.status === '待审批'" type="button" class="ui-btn ui-btn--link" @click="askRevoke(a)">撤回</button>
                      <button v-else-if="a.status === '已批准'" type="button" class="ui-btn ui-btn--link" @click="askRevoke(a)">撤销</button>
                      <span v-else class="cell-empty">—</span>
                    </div>
                  </td>
                </tr>
                <tr v-if="!monthAdjustments.length">
                  <td colspan="8">
                    <div class="empty-block">
                      <div class="empty-block__title">本期没有手工调整</div>
                      <div class="empty-block__desc">在「分摊明细」展开费用分组，点某一行右侧的「调整」即可修改该项目的承担金额</div>
                      <button type="button" class="ui-btn ui-btn--soft" @click="detailTab = 'run'">去分摊明细</button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <UiPager v-model:page="adjPage" :total="monthAdjustments.length" :size="10" />
        </div>

        <div class="table-card">
          <div class="table-card__head">
            <div class="table-card__title">作废记录（{{ monthVoids.length }}）</div>
            <div class="table-card__extra">作废的批次永久保留，不会消失</div>
          </div>
          <div class="table-wrap">
            <table class="ui-table">
              <thead>
                <tr>
                  <th>期间</th>
                  <th class="cell-num">结果条数</th>
                  <th class="cell-num">金额</th>
                  <th>作废原因</th>
                  <th>操作人 / 时间</th>
                  <th>状态</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="v in monthVoids" :key="v.at + v.month">
                  <td>{{ v.month }}</td>
                  <td class="cell-num">{{ v.rowCount }}</td>
                  <td class="cell-num">{{ moneySC(v.total) }}</td>
                  <td>{{ v.reason }}</td>
                  <td>{{ v.by }}<span class="cell-sub">{{ v.at }}</span></td>
                  <td><UiTag :text="v.status" type="warning" /></td>
                </tr>
                <tr v-if="!monthVoids.length">
                  <td colspan="6">
                    <div class="empty-block">
                      <div class="empty-block__title">本期没有作废记录</div>
                      <div class="empty-block__desc">作废用于整批重算，会记录原因与操作人</div>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </template>
    </template>

    <!-- ============================== 手工调整弹窗 ============================== -->
    <UiModal v-model="adjustOpen" title="手工调整分摊金额" size="lg">
      <div v-if="adjustTarget">
        <div class="modal-sub" style="margin-top: 0; margin-bottom: 12px">
          {{ adjustTarget.categoryName }} · 费用总额 {{ moneySC(adjustTarget.expenseAmount) }} 不变，只在项目间移动
        </div>
        <div class="impact-box">
          <div class="impact-row"><span>调整行</span><b>{{ adjustTarget.targetName }}</b></div>
          <div class="impact-row"><span>系统分摊</span><b>{{ moneySC(adjustTarget.allocAmount) }}</b></div>
          <div class="impact-row"><span>该费用总额（不变）</span><b>{{ moneySC(adjustTarget.expenseAmount) }}</b></div>
        </div>
        <div class="pv-form-grid" style="margin-top: 16px">
          <div class="ui-field pv-span-2">
            <span class="ui-field__label ui-field__label--required">本行调整额</span>
            <input v-model="adjustForm.delta" class="ui-input" placeholder="正数加、负数减，如 -2000" />
            <span class="ui-field__help">调减的金额必须由下方承接行补回，否则总额对不上，无法提交</span>
          </div>
          <div class="ui-field pv-span-2">
            <span class="ui-field__label ui-field__label--required">承接行（补足差额）</span>
            <select v-model="adjustForm.peerId" class="ui-select">
              <option value="">请选择承接行</option>
              <option v-for="p in adjustPeers" :key="p.targetId" :value="p.targetId">
                {{ p.targetName }}（当前 {{ moneySC(p.allocAmount) }}）
              </option>
            </select>
            <span class="ui-field__help">承接行会收到与调整额相反的金额，保证合计不变</span>
          </div>
          <div class="ui-field pv-span-2">
            <span class="ui-field__label ui-field__label--required">调整原因</span>
            <textarea v-model="adjustForm.reason" class="ui-textarea" rows="3" placeholder="如：3 楼主要由质检团队使用，应从产线调 2,000 给质检"></textarea>
            <span class="ui-field__help">原因会记入调整记录，审批人据此判断是否合理</span>
          </div>
        </div>
        <div class="adj-balance">
          <div v-if="adjustPreview.kind === 'warn'" class="adj-balance__warn">
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 17h.01" stroke-linecap="round"/></svg>
            <span>{{ adjustPreview.text }}</span>
          </div>
          <div v-else-if="adjustPreview.kind === 'ok'" class="adj-balance__ok">
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 13l4 4L19 7" stroke-linecap="round" stroke-linejoin="round"/></svg>
            <span>{{ adjustPreview.text }}</span>
          </div>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="adjustOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitAdjust">提交审批</button>
      </template>
    </UiModal>

    <!-- ============================== 结账确认 ============================== -->
    <UiModal v-model="settleOpen" :title="settleMonths.length > 1 ? `结账 ${settleMonths.length} 个账期` : '结账本期分摊'" size="lg">
      <div v-if="settleMonths.length > 1" class="modal-sub" style="margin-top: 0; margin-bottom: 12px">{{ settleMonths.slice().sort().join('、') }}</div>
      <div v-else class="modal-sub" style="margin-top: 0; margin-bottom: 12px">{{ settleMonths[0] }}</div>
      <div v-if="settleMonths.length > 1" class="block-box" style="margin-bottom: 12px">
        <div class="block-box__head" style="color: var(--palette-warning-7); border-bottom: 0">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 17h.01" stroke-linecap="round"/></svg>
          <span>结账后这些账期的费用与分摊结果将被锁定，如需修改必须先作废。这是财务口径的硬约束，不能靠“再算一次”绕过。</span>
        </div>
      </div>
      <div v-else>
        <div class="ui-text">结账后本期结果锁定，进入项目全成本利润口径。</div>
        <div class="impact-box" style="margin-top: 12px">
          <div class="impact-row"><span>锁定明细</span><b>{{ settleInfo.rowCount }} 条</b></div>
          <div class="impact-row"><span>最终承担合计</span><b>{{ moneySC(settleInfo.total) }}</b></div>
          <div class="impact-row"><span>涉及费用</span><b>{{ settleInfo.expCount }} 笔 / {{ moneySC(settleInfo.expSum) }}</b></div>
        </div>
        <div class="form-hint">结账后规则变更不影响本期；如需调整只能作废后重算，作废会留痕并从驾驶舱剔除本期分摊。</div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="settleOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="confirmSettle">确认结账</button>
      </template>
    </UiModal>

    <!-- ============================== 作废原因 ============================== -->
    <UiModal v-model="voidOpen" :title="detailStatus === '已结账' ? '作废已结账结果' : '作废本期分摊'" size="sm">
      <div class="modal-sub" style="margin-top: 0; margin-bottom: 10px">{{ detailMonth }} · {{ activeRows.length }} 条明细</div>
      <div class="ui-text">作废后本期结果转为「已作废」，可从驾驶舱剔除该期分摊，之后可重新执行。</div>
      <div class="impact-box" style="margin-top: 12px">
        <div class="impact-row"><span>作废明细</span><b>{{ activeRows.length }} 条</b></div>
        <div class="impact-row"><span>涉及金额</span><b>{{ moneySC(balance.finalTotal) }}</b></div>
        <div class="impact-row"><span>已批准的手工调整</span><b>{{ approvedAdjCount }} 笔将一并失效</b></div>
      </div>
      <div class="ui-field" style="margin-top: 14px">
        <span class="ui-field__label ui-field__label--required">作废原因</span>
        <textarea v-model="voidReason" class="ui-textarea" rows="3" placeholder="如：水电费规则配错，按面积算成了按人头"></textarea>
        <span v-if="voidError" class="ui-field__help" style="color: var(--palette-error-6)">{{ voidError }}</span>
        <span v-else class="ui-field__help">原因会记入作废台账，便于以后复盘</span>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="voidOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--danger" @click="confirmVoid">确认作废</button>
      </template>
    </UiModal>

    <!-- ============================== 撤回 / 撤销调整 ============================== -->
    <UiModal v-model="revokeOpen" :title="revokeTarget && revokeTarget.status === '已批准' ? '撤销已批准的调整' : '撤回待审批调整'" size="sm">
      <template v-if="revokeTarget">
        <div class="modal-sub" style="margin-top: 0; margin-bottom: 10px">{{ revokeTarget.id }} · {{ revokeTarget.categoryName }} · {{ revokeTarget.targetName }}</div>
        <div class="ui-text">{{ revokeTarget.status === '已批准' ? '撤销后该行回到系统分摊值，调整记录仍保留。' : '撤回后该调整不再进入审核，系统分摊值保持有效。' }}</div>
        <div class="impact-box" style="margin-top: 12px">
          <div class="impact-row"><span>将回退金额</span><b>{{ revokeTarget.delta >= 0 ? '−' : '+' }}{{ money(Math.abs(revokeTarget.delta)) }}</b></div>
          <div class="impact-row"><span>回退后数值</span><b>{{ moneySC(revokeTarget.systemAmount) }}</b></div>
        </div>
        <div v-if="revokeTarget.status === '已批准'" class="form-hint">如果本期已结账，撤销调整会让合计再次不等于费用总额，系统将提示重算。</div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="revokeOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--danger" @click="confirmRevoke">{{ revokeTarget && revokeTarget.status === '已批准' ? '确认撤销' : '确认撤回' }}</button>
      </template>
    </UiModal>

    <!-- ============================== 执行前置软提示 ============================== -->
    <UiModal v-model="softOpen" title="存在需确认的差异" size="lg">
      <div class="modal-sub" style="margin-top: 0; margin-bottom: 10px">{{ softMonth }}</div>
      <div class="ui-text" style="margin-bottom: 10px">以下差异不阻断执行，但请确认已知悉：</div>
      <div class="impact-box">
        <div v-for="s in softItems" :key="s.k" class="impact-row impact-row--wrap">
          <span>{{ s.title }}</span><b>{{ s.fail }}</b>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="softOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="confirmSoftRun">已知悉，继续执行</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { useBusinessStore } from '@/stores/business'
import { MONTHS, expTotal, allocChecks } from '@/data/business'
import { money, moneyC, moneyC0, moneySC, pct, round2 } from '../format.js'
import { toastOk, toastWarn } from '@/utils/toast'

const store = useBusinessStore()
const router = useRouter()

const view = ref('list')
const detailMonth = ref('')
const detailTab = ref('run')

/* ------------------------------ 列表 ------------------------------ */
const draft = reactive({ status: '', year: '' })
const applied = reactive({ status: '', year: '' })
const page = ref(1)
const selected = ref([])
const years = computed(() => [...new Set(MONTHS.map((m) => m.slice(0, 4)))])

const allRows = computed(() => {
  store.revision
  return MONTHS.slice().reverse().map((month) => {
    const run = store.allocRuns[month] || null
    const results = store.allocResults.filter((r) => r.month === month && !r.stale)
    const has = results.length > 0
    let status = '未执行'
    if (run && run.status === '已结账') status = '已结账'
    else if (has) status = '待结账'
    else if (run && run.status === '已作废') status = '已作废'
    const total = round2(store.expenses.filter((e) => e.month === month && e.isAllocable).reduce((s, e) => s + expTotal(e), 0))
    const allocSum = round2(results.reduce((s, r) => s + r.allocAmount, 0))
    const diff = has ? round2(allocSum - total) : null
    const checks = has || status === '已结账' ? null : allocChecks(month, run)
    return {
      month, status, has, run, total, allocSum, diff,
      blocked: !!(checks && checks.blocked),
      settledAt: run ? (run.closedAt || run.at || '') : '',
      settledBy: run ? (run.closedBy || run.by || '') : ''
    }
  })
})

const stat = computed(() => {
  const s = { run: 0, settle: 0, settled: 0 }
  allRows.value.forEach((r) => {
    if (r.status === '已结账') s.settled++
    else if (r.status === '待结账') s.settle++
    else if (r.status === '未执行') s.run++
  })
  return s
})

const filtered = computed(() => allRows.value.filter((r) => {
  const key = r.status === '已结账' ? 'settled' : r.status === '待结账' ? 'settle' : r.status === '已作废' ? 'void' : 'run'
  if (applied.status && applied.status !== key) return false
  if (applied.year && r.month.slice(0, 4) !== applied.year) return false
  return true
}))
const pageRows = computed(() => filtered.value.slice((page.value - 1) * 10, page.value * 10))
const pageSelectable = computed(() => pageRows.value.filter((r) => r.status === '待结账'))
const allChecked = computed(() => pageSelectable.value.length > 0 && pageSelectable.value.every((r) => selected.value.includes(r.month)))

function applyFilter() {
  Object.assign(applied, draft)
  page.value = 1
}
function resetFilter() {
  Object.assign(draft, { status: '', year: '' })
  applyFilter()
}
function toggleOne(month, on) {
  if (on) {
    if (!selected.value.includes(month)) selected.value.push(month)
  } else {
    selected.value = selected.value.filter((m) => m !== month)
  }
}
function toggleAll(e) {
  const on = e.target.checked
  const months = pageSelectable.value.map((r) => r.month)
  if (on) selected.value = [...new Set([...selected.value, ...months])]
  else selected.value = selected.value.filter((m) => !months.includes(m))
}

/* ------------------------------ 详情基础 ------------------------------ */
function openDetail(month) {
  detailMonth.value = month
  detailTab.value = 'run'
  checkPage.value = 1
  adjPage.value = 1
  expanded.value = {}
  view.value = 'detail'
  try { window.scrollTo({ top: 0 }) } catch (e) { /* ignore */ }
}
function backToList() {
  view.value = 'list'
}

const activeRun = computed(() => {
  store.revision
  return store.allocRuns[detailMonth.value] || null
})
const detailStatus = computed(() => {
  store.revision
  if (activeRun.value && activeRun.value.status === '已结账') return '已结账'
  if (activeRows.value.length) return '待结账'
  if (activeRun.value && activeRun.value.status === '已作废') return '已作废'
  return '未执行'
})
const monthResults = computed(() => {
  store.revision
  return store.allocResults.filter((r) => r.month === detailMonth.value)
})
const activeRows = computed(() => monthResults.value.filter((r) => !r.stale))
const staleRows = computed(() => monthResults.value.filter((r) => r.stale))
const checks = computed(() => {
  store.revision
  return allocChecks(detailMonth.value, activeRun.value)
})
const failedChecks = computed(() => checks.value.items.filter((it) => !it.ok))

/* ------------------------------ 调整与金额口径 ------------------------------ */
function adjOfRow(a) {
  store.revision
  return store.adjustments.find((x) => x.month === a.month && x.expenseId === a.expenseId &&
    x.targetId === a.targetId && x.status !== '已驳回') || null
}
function finalOf(a) {
  const adj = adjOfRow(a)
  return round2(a.allocAmount + (adj && adj.status === '已批准' ? adj.delta : 0))
}
function signedMoney(n) {
  const v = round2(n)
  return (v > 0 ? '+' : '') + money(v)
}

const expanded = reactive({})
function toggleGroup(id) {
  expanded[id] = !expanded[id]
}

const groups = computed(() => {
  store.revision
  const map = new Map()
  const order = []
  activeRows.value.forEach((a) => {
    if (!map.has(a.expenseId)) {
      map.set(a.expenseId, {
        expenseId: a.expenseId, categoryName: a.categoryName, ruleName: a.ruleName,
        ruleVersion: a.ruleVersion, basis: a.basis, amount: a.expenseAmount, items: []
      })
      order.push(a.expenseId)
    }
    map.get(a.expenseId).items.push(a)
  })
  return order.map((k) => {
    const g = map.get(k)
    const sysAmt = round2(g.items.reduce((s, a) => s + a.allocAmount, 0))
    const adjAmt = round2(g.items.reduce((s, a) => {
      const adj = adjOfRow(a)
      return s + (adj && adj.status === '已批准' ? adj.delta : 0)
    }, 0))
    const finalAmt = round2(sysAmt + adjAmt)
    return {
      ...g, sysAmt, adjAmt, finalAmt,
      balanced: Math.abs(round2(finalAmt - g.amount)) < 0.02
    }
  })
})

const balance = computed(() => {
  store.revision
  const expSum = round2(groups.value.reduce((s, g) => s + g.amount, 0))
  const sysTotal = round2(activeRows.value.reduce((s, a) => s + a.allocAmount, 0))
  const adjTotal = round2(activeRows.value.reduce((s, a) => {
    const adj = adjOfRow(a)
    return s + (adj && adj.status === '已批准' ? adj.delta : 0)
  }, 0))
  const finalTotal = round2(sysTotal + adjTotal)
  const diff = round2(finalTotal - expSum)
  return { expSum, sysTotal, adjTotal, finalTotal, diff, balanced: Math.abs(diff) < 0.005 }
})

const approvedAdjCount = computed(() => {
  store.revision
  return store.adjustments.filter((a) => a.month === detailMonth.value && a.status === '已批准').length
})

/* ------------------------------ 执行分摊 ------------------------------ */
function requestRun(month) {
  const c = allocChecks(month, store.allocRuns[month] || null)
  if (c.blocked) {
    const first = c.items.find((it) => !it.ok && !it.soft)
    toastWarn(`还有未处理的前置条件：${first ? first.fail : '请进入详情查看'}`)
    return
  }
  const soft = c.items.filter((it) => !it.ok && it.soft)
  if (soft.length) {
    softMonth.value = month
    softItems.value = soft
    softOpen.value = true
    return
  }
  doRun(month)
}
function doRun(month) {
  const res = store.runAllocation(month, store.currentUser)
  toastOk(`已生成 ${res.rowCount} 条分摊明细`)
  if (view.value === 'detail' && detailMonth.value === month) {
    detailTab.value = 'run'
    Object.keys(expanded).forEach((k) => delete expanded[k])
  }
}
const softOpen = ref(false)
const softMonth = ref('')
const softItems = ref([])
function confirmSoftRun() {
  const m = softMonth.value
  softOpen.value = false
  doRun(m)
}

function goFix(fixTo) {
  if (fixTo === 'run') { requestRun(detailMonth.value); return }
  if (fixTo === 'void') { openVoid(); return }
  const pageName = fixTo === 'rules' ? '成本分摊~分摊规则' : '成本分摊~场地档案'
  router.push({ name: 'module-page', params: { module: 'business_analysis', page: pageName } })
}

/* ------------------------------ 结账 ------------------------------ */
const settleOpen = ref(false)
const settleMonths = ref([])
const settleInfo = computed(() => {
  store.revision
  const months = settleMonths.value
  let rowCount = 0
  let total = 0
  const expSet = new Set()
  const expMap = new Map()
  months.forEach((m) => {
    const rows = store.allocResults.filter((r) => r.month === m && !r.stale)
    rows.forEach((r) => {
      rowCount++
      const adj = store.adjustments.find((x) => x.month === r.month && x.expenseId === r.expenseId &&
        x.targetId === r.targetId && x.status !== '已驳回')
      total += r.allocAmount + (adj && adj.status === '已批准' ? adj.delta : 0)
      expSet.add(r.expenseId)
      expMap.set(r.expenseId, r.expenseAmount)
    })
  })
  const expSum = round2([...expMap.values()].reduce((s, v) => s + v, 0))
  return { rowCount, total: round2(total), expCount: expSet.size, expSum }
})

function askSettle(month) {
  store.revision
  const pending = store.adjustments.filter((a) => a.month === month && a.status === '待审批')
  if (pending.length) {
    toastWarn(`还有 ${pending.length} 笔调整待审批，批准或驳回后才能结账`)
    return
  }
  settleMonths.value = [month]
  settleOpen.value = true
}
function openBatchSettle() {
  store.revision
  const targets = selected.value.filter((m) => {
    const run = store.allocRuns[m]
    const has = store.allocResults.some((r) => r.month === m && !r.stale)
    return has && !(run && run.status === '已结账')
  })
  if (!targets.length) {
    toastWarn('请先勾选要结账的账期（只有待结账的期可结账）')
    return
  }
  settleMonths.value = targets
  settleOpen.value = true
}
function confirmSettle() {
  const targets = settleMonths.value.slice()
  if (!targets.length) return
  targets.forEach((m) => store.closeAllocation(m, store.currentUser))
  selected.value = selected.value.filter((m) => !targets.includes(m))
  settleOpen.value = false
  toastOk(targets.length > 1 ? `已结账 ${targets.length} 个账期` : `已结账 ${targets[0]}`)
}

/* ------------------------------ 作废 ------------------------------ */
const voidOpen = ref(false)
const voidReason = ref('')
const voidError = ref('')
function openVoid() {
  voidReason.value = ''
  voidError.value = ''
  voidOpen.value = true
}
function confirmVoid() {
  const reason = voidReason.value.trim()
  if (!reason) {
    voidError.value = '请填写作废原因'
    return
  }
  const m = detailMonth.value
  store.voidAllocation(m, reason, store.currentUser)
  selected.value = selected.value.filter((x) => x !== m)
  voidOpen.value = false
  Object.keys(expanded).forEach((k) => delete expanded[k])
  detailTab.value = 'run'
  toastWarn(`已作废 ${m} 分摊结果，可重新执行`)
}

/* ------------------------------ 手工调整 ------------------------------ */
const adjustOpen = ref(false)
const adjustTarget = ref(null)
const adjustPeers = ref([])
const adjustForm = reactive({ delta: '', peerId: '', reason: '' })

function openAdjust(a) {
  const target = activeRows.value.find((r) => r.expenseId === a.expenseId && r.targetId === a.targetId)
  if (!target) { toastWarn('找不到对应的分摊行'); return }
  const existing = adjOfRow(a)
  adjustTarget.value = target
  adjustPeers.value = activeRows.value.filter((r) => r.expenseId === a.expenseId && r.targetId !== a.targetId)
  adjustForm.delta = existing ? String(existing.delta) : ''
  adjustForm.peerId = existing && existing.peerTargetId ? existing.peerTargetId : ''
  adjustForm.reason = existing ? existing.reason : ''
  adjustOpen.value = true
}
const adjustPeer = computed(() => adjustPeers.value.find((p) => p.targetId === adjustForm.peerId) || null)
const adjustPreview = computed(() => {
  const target = adjustTarget.value
  if (!target) return { kind: 'none', text: '' }
  const raw = String(adjustForm.delta || '').trim()
  const d = Number(raw)
  if (!raw || !Number.isFinite(d) || d === 0) return { kind: 'none', text: '' }
  const peer = adjustPeer.value
  if (!peer) return { kind: 'warn', text: `请选择承接行，否则总额会差 ${moneySC(-d)}` }
  const net = round2(target.allocAmount + d)
  const peerNet = round2(peer.allocAmount - d)
  if (net < -0.005) return { kind: 'warn', text: `调整过大：${target.targetName} 会变成负数` }
  if (peerNet < -0.005) return { kind: 'warn', text: `调整过大：${peer.targetName} 会变成负数` }
  return {
    kind: 'ok',
    text: `合计仍等于费用总额 ${moneySC(target.expenseAmount)}　｜　${target.targetName} ${moneySC(target.allocAmount)} → ${moneySC(net)}，${peer.targetName} ${moneySC(peer.allocAmount)} → ${moneySC(peerNet)}`
  }
})
function submitAdjust() {
  const target = adjustTarget.value
  if (!target) return
  const raw = String(adjustForm.delta || '').trim()
  const d = Number(raw)
  if (!raw || !Number.isFinite(d) || d === 0) { toastWarn('请填写非 0 的调整金额'); return }
  const peerId = adjustForm.peerId
  if (!peerId) { toastWarn('必须选择承接行，否则费用总额无法平衡'); return }
  const reason = adjustForm.reason.trim()
  if (reason.length < 4) { toastWarn('请填写不少于 4 个字的原因'); return }
  const peer = adjustPeers.value.find((p) => p.targetId === peerId)
  if (!peer) { toastWarn('承接行无效'); return }
  if (round2(target.allocAmount + d) < -0.005) { toastWarn(`调整后本行为负数，不能超过 ${moneySC(target.allocAmount)}`); return }
  if (round2(peer.allocAmount - d) < -0.005) { toastWarn(`承接行会变成负数，最多可调 ${moneySC(peer.allocAmount)}`); return }
  store.submitAdjustmentPair({
    month: detailMonth.value, expenseId: target.expenseId, targetId: target.targetId, peerId,
    delta: d, reason,
    categoryName: target.categoryName, targetName: target.targetName,
    peerTargetName: peer.targetName,
    systemAmount: target.allocAmount, peerAmount: peer.allocAmount,
    createdBy: store.currentUser
  })
  adjustOpen.value = false
  toastOk(`已提交调整：${target.targetName} ${signedMoney(d)}，${peer.targetName} ${signedMoney(-d)}`)
}

/* ------------------------------ 核对 Tab ------------------------------ */
const prevMonth = computed(() => {
  const idx = MONTHS.indexOf(detailMonth.value)
  return idx > 0 ? MONTHS[idx - 1] : ''
})
const checkRows = computed(() => {
  store.revision
  const map = new Map()
  const addTo = (key, r, field) => {
    if (!map.has(key)) map.set(key, { id: r.targetId, name: r.targetName, cur: 0, prev: 0 })
    map.get(key)[field] += finalOf(r)
  }
  activeRows.value.forEach((r) => addTo(r.targetId, r, 'cur'))
  if (prevMonth.value) {
    store.allocResults.filter((r) => r.month === prevMonth.value && !r.stale).forEach((r) => addTo(r.targetId, r, 'prev'))
  }
  return [...map.values()].map((x) => {
    x.cur = round2(x.cur)
    x.prev = round2(x.prev)
    x.delta = round2(x.cur - x.prev)
    x.rate = x.prev ? x.delta / x.prev : null
    x.swing = !!(x.prev && Math.abs(x.rate) > 0.3)
    return x
  }).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
})
const swingCount = computed(() => checkRows.value.filter((x) => x.swing).length)
const checkPage = ref(1)
const checkPageRows = computed(() => checkRows.value.slice((checkPage.value - 1) * 10, checkPage.value * 10))

/* ------------------------------ 调整记录 Tab ------------------------------ */
const adjPage = ref(1)
const monthAdjustments = computed(() => {
  store.revision
  return store.adjustments.filter((a) => a.month === detailMonth.value)
    .slice().sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
})
const adjPageRows = computed(() => monthAdjustments.value.slice((adjPage.value - 1) * 10, adjPage.value * 10))
const monthVoids = computed(() => {
  store.revision
  return store.allocVoided.filter((v) => v.month === detailMonth.value)
})

const revokeOpen = ref(false)
const revokeTarget = ref(null)
function askRevoke(a) {
  revokeTarget.value = a
  revokeOpen.value = true
}
function confirmRevoke() {
  if (!revokeTarget.value) return
  const a = revokeTarget.value
  const wasApproved = a.status === '已批准'
  store.revokeAdjustment(a.id, store.currentUser)
  revokeOpen.value = false
  toastWarn(`${wasApproved ? '已撤销' : '已撤回'}调整 ${a.id}`)
}

/* ------------------------------ 导出 ------------------------------ */
function exportAlloc() {
  const lines = [['账期', '状态', '费用总额', '已分摊', '差额']]
  visibleExportRows().forEach((r) => lines.push([r.month, r.status, r.total, r.has ? r.allocSum : '', r.diff == null ? '' : r.diff]))
  const csv = '﻿' + lines.map((l) => l.join(',')).join('\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = '成本分摊表-2026.csv'
  a.click()
  URL.revokeObjectURL(url)
  toastOk('分摊表已导出')
}
function visibleExportRows() {
  return filtered.value
}

/* ------------------------------ 展示辅助 ------------------------------ */
function statusType(status) {
  if (status === '已结账') return 'success'
  if (status === '待结账') return 'primary'
  if (status === '已作废') return 'warning'
  return 'default'
}
function adjStatusType(status) {
  if (status === '已批准') return 'success'
  if (status === '已驳回') return 'error'
  return 'warning'
}
function basisType(basis) {
  if (basis === '按面积' || basis === '按人头') return 'primary'
  if (basis === '按收入') return 'success'
  if (basis === '按工位数' || basis === '按人均定额') return 'warning'
  if (basis === '手工比例') return 'default'
  return 'default'
}
</script>
