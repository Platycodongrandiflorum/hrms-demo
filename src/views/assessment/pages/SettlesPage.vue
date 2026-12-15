<template>
  <div>
    <PageHead title="测评出账">
      <button type="button" class="ui-btn ui-btn--default" @click="toastOk('对账导出任务已生成')">导出对账</button>
    </PageHead>

    <StatStrip :items="headStats" />

    <div class="ui-tabs" style="margin-bottom: 12px">
      <button type="button" class="ui-tabs__tab" :aria-selected="tab === 'projects'" @click="tab = 'projects'">项目结算</button>
      <button type="button" class="ui-tabs__tab" :aria-selected="tab === 'bills'" @click="switchBillsTab">结算单据（{{ activeBills.length }}）</button>
    </div>

    <!-- 项目结算 -->
    <template v-if="tab === 'projects'">
      <div class="ui-card" style="margin-bottom: 12px">
        <div class="ui-card__body">
          <div class="pv-toolbar">
            <div class="pv-filters">
              <input v-model="pf.kw" class="ui-input pv-filter__ctrl" style="width: 220px" placeholder="项目号 / 项目名 / 合同号" />
              <select v-model="pf.customerId" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm">
                <option value="">全部客户</option>
                <option v-for="c in store.customers" :key="c.id" :value="c.id">{{ c.short }}</option>
              </select>
              <select v-model="pf.st" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm">
                <option value="">全部状态</option>
                <option v-for="s in ['待推送', '待出账', '待红冲', '未锁定', '已闭环', '未交付']" :key="s" :value="s">{{ s }}</option>
              </select>
              <button type="button" class="ui-btn ui-btn--default" @click="resetPf">重置</button>
            </div>
            <span class="pv-count">共 {{ projectRows.length }} 个项目</span>
          </div>
        </div>
      </div>

      <div class="ui-card" style="margin-bottom: 12px">
        <div class="ui-card__body">
          <p class="wb-title">项目结算汇总</p>
          <p class="pv-muted-note" style="margin: 0 0 10px">
            五段口径：应收净额 = 已出账 + 待出账 + 未触达 − 待红冲；已出账 = 已推送 / 已入账单事件的金额；成本只在内侧核算。
          </p>
          <div class="pv-table-wrap">
            <table class="ui-table ui-table--wide">
              <thead>
                <tr>
                  <th>项目号</th>
                  <th>客户 · 项目</th>
                  <th class="pv-num">应收（含税）</th>
                  <th class="pv-num">已出账</th>
                  <th class="pv-num">待出账</th>
                  <th class="pv-num">未触达</th>
                  <th class="pv-num">待红冲</th>
                  <th class="pv-num">成本</th>
                  <th class="pv-num">毛利</th>
                  <th>状态</th>
                  <th style="text-align: right">操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="r in projectRows" :key="r.p.id">
                  <td>
                    <div class="pv-cell">
                      <div class="pv-cell__main pv-strong">{{ r.p.id }}</div>
                      <div class="pv-cell__sub">{{ r.p.contractNo || '无合同' }}</div>
                    </div>
                  </td>
                  <td>
                    <div class="pv-cell">
                      <div class="pv-cell__main">{{ customerName(r.p.customerId) }} · {{ r.p.name }}</div>
                      <div class="pv-cell__sub">{{ r.p.planId }} {{ r.p.planVersion }} · {{ r.p.settleCycle }}</div>
                    </div>
                  </td>
                  <td class="pv-num pv-strong">{{ money(r.a.total) }}</td>
                  <td class="pv-num">{{ money(r.a.pushed) }}</td>
                  <td class="pv-num" :style="r.a.ready ? 'color:#d46b08' : ''">{{ money(r.a.ready) }}</td>
                  <td class="pv-num" :style="r.a.untouched ? 'color:#8c8c8c' : ''">{{ money(r.a.untouched) }}</td>
                  <td class="pv-num" :style="r.a.red ? 'color:#cf1322' : ''">{{ r.a.red ? `−${money(r.a.red)}` : '—' }}</td>
                  <td class="pv-num">{{ money(r.cost) }}</td>
                  <td class="pv-num">
                    <div class="pv-strong">{{ money(r.profit) }}</div>
                    <div class="pv-cell__sub">{{ pct(r.rate) }}</div>
                  </td>
                  <td><UiTag :text="r.state" :type="tagType(r.state)" /></td>
                  <td>
                    <div class="pv-ops">
                      <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="jumpBills(r.p.id)">看单据</button>
                    </div>
                  </td>
                </tr>
                <tr v-if="!projectRows.length"><td colspan="11" class="pv-empty-cell">没有符合条件的项目</td></tr>
              </tbody>
              <tfoot>
                <tr class="total-row">
                  <td colspan="2">全量合计（{{ store.projects.length }} 个项目，不随筛选变化）</td>
                  <td class="pv-num">{{ money(allTotal.total) }}</td>
                  <td class="pv-num">{{ money(allTotal.pushed) }}</td>
                  <td class="pv-num">{{ money(allTotal.ready) }}</td>
                  <td class="pv-num">{{ money(allTotal.untouched) }}</td>
                  <td class="pv-num">{{ allTotal.red ? `−${money(allTotal.red)}` : '—' }}</td>
                  <td class="pv-num">{{ money(allTotal.cost) }}</td>
                  <td class="pv-num">{{ money(allTotal.profit) }}</td>
                  <td colspan="2"></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>

      <div class="ui-card">
        <div class="ui-card__body">
          <p class="wb-title">对外人员结算（跨项目）</p>
          <p class="pv-muted-note" style="margin: 0 0 10px">
            按主体类型汇总外部人员应结与实付；内部员工随工资薪金发放，已计入成本明细，不在此表重复列示，避免重复支出。
          </p>
          <div class="pv-table-wrap pv-table-wrap--fit">
            <table class="ui-table ui-table--wide">
              <thead>
                <tr><th>主体类型</th><th class="pv-num">明细数</th><th class="pv-num">应结合计</th><th class="pv-num">扣减</th><th class="pv-num">代扣个税</th><th class="pv-num">实付合计</th><th style="text-align: right">操作</th></tr>
              </thead>
              <tbody>
                <tr v-for="g in outGroups" :key="g.entity">
                  <td class="pv-strong">{{ g.entity }}</td>
                  <td class="pv-num">{{ g.count }} 条</td>
                  <td class="pv-num">{{ money(g.gross) }}</td>
                  <td class="pv-num">{{ money(g.deduct) }}</td>
                  <td class="pv-num">{{ money(g.tax) }}</td>
                  <td class="pv-num pv-strong">{{ money(g.net) }}</td>
                  <td>
                    <div class="pv-ops">
                      <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openOut(g.entity)">明细</button>
                    </div>
                  </td>
                </tr>
                <tr v-if="!outGroups.length"><td colspan="7" class="pv-empty-cell">暂无对外人员结算明细</td></tr>
                <tr v-if="outGroups.length" class="total-row">
                  <td>对外应付合计</td>
                  <td class="pv-num">{{ outTotal.count }} 条</td>
                  <td class="pv-num">{{ money(outTotal.gross) }}</td>
                  <td class="pv-num">{{ money(outTotal.deduct) }}</td>
                  <td class="pv-num">{{ money(outTotal.tax) }}</td>
                  <td class="pv-num">{{ money(outTotal.net) }}</td>
                  <td></td>
                </tr>
              </tbody>
            </table>
          </div>
          <p class="pv-muted-note" style="margin-top: 8px">
            个税口径：外部个人按劳务报酬 20%（基数 = 应结 × 80%）；个体户按经营所得核定 1.5%。代扣个税是代收代付，不计入项目成本。
          </p>
        </div>
      </div>
    </template>

    <!-- 结算单据 -->
    <template v-else>
      <div class="ui-card" style="margin-bottom: 12px">
        <div class="ui-card__body">
          <div class="pv-toolbar">
            <div class="pv-filters">
              <input v-model="bf.kw" class="ui-input pv-filter__ctrl" style="width: 220px" placeholder="结算单号 / 账单号 / 客户 / 项目" />
              <select v-model="bf.period" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm">
                <option value="">全部账期</option>
                <option v-for="per in periods" :key="per" :value="per">{{ per }}</option>
              </select>
              <select v-model="bf.status" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm">
                <option value="">全部状态</option>
                <option v-for="s in ['已生成', '已推送', '已入账单', '已红冲']" :key="s" :value="s">{{ s }}</option>
              </select>
              <span v-if="bf.projectId" class="ui-tag ui-tag--primary">
                项目 {{ bf.projectId }}
                <button type="button" class="clear-x" @click="bf.projectId = ''">×</button>
              </span>
              <button type="button" class="ui-btn ui-btn--default" @click="resetBf">重置</button>
            </div>
            <div class="pv-ops">
              <span v-if="pendingBills.length" class="pv-muted-note">待推送 {{ pendingBills.length }} 张 · {{ money(pendingSum) }}</span>
              <button type="button" class="ui-btn ui-btn--primary ui-btn--sm" :disabled="!pendingBills.length" @click="openBatchPush">批量推送账单管理</button>
            </div>
          </div>
        </div>
      </div>

      <div class="ui-card" style="margin-bottom: 12px">
        <div class="ui-card__body">
          <p class="wb-title">结算单池</p>
          <p class="pv-muted-note" style="margin: 0 0 10px">
            结算单号（TS-AS-2026-xxxx）是业务侧应收 / 应付的配对键；推送后由账单管理生成 RC-账期-序号 并回写。撤回仅限已生成；已入账单只能申请红冲，红字单独立成单。
          </p>
          <div class="pv-table-wrap">
            <table class="ui-table ui-table--wide">
              <thead>
                <tr>
                  <th>结算单号</th>
                  <th>项目 / 账期</th>
                  <th class="pv-num">应收（含税）</th>
                  <th class="pv-num">不含税 / 税</th>
                  <th class="pv-num">毛利 / 率</th>
                  <th>状态</th>
                  <th>账单号（RC）</th>
                  <th style="text-align: right">操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="b in billRows" :key="b.id">
                  <td>
                    <div class="pv-cell">
                      <div class="pv-cell__main pv-strong">{{ b.id }}</div>
                      <div v-if="b.kind === '红字'" class="pv-cell__sub" style="color: #cf1322">红字 · 冲 {{ b.redOf }}</div>
                      <div v-else class="pv-cell__sub">{{ b.createdAt || '—' }}</div>
                    </div>
                  </td>
                  <td>
                    <div class="pv-cell">
                      <div class="pv-cell__main">{{ b.project }} · {{ customerName(b.customerId) }}</div>
                      <div class="pv-cell__sub">{{ b.period }} · {{ projectName(b.project) }}</div>
                    </div>
                  </td>
                  <td class="pv-num" :style="b.total < 0 ? 'color:#cf1322' : ''"><span class="pv-strong">{{ signed(b.total) }}</span></td>
                  <td class="pv-num">{{ signed(b.net) }}<div class="pv-cell__sub">税 {{ signed(b.tax) }}</div></td>
                  <td class="pv-num">{{ b.kind === '红字' ? '—' : money(b.grossProfit) }}<div v-if="b.kind !== '红字'" class="pv-cell__sub">{{ b.margin }}%</div></td>
                  <td><UiTag :text="b.status" :type="tagType(b.status)" /></td>
                  <td>{{ b.billId || '—' }}<div v-if="b.invoiceNo" class="pv-cell__sub">发票 {{ b.invoiceNo }}</div></td>
                  <td>
                    <div class="pv-ops">
                      <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openDetail(b.id)">详情</button>
                      <button v-if="b.kind !== '红字' && b.status === '已生成'" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openPush(b)">推送</button>
                      <button v-if="b.kind !== '红字' && b.status === '已生成'" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openRevert(b)">撤回</button>
                      <button v-if="b.status === '已推送'" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openDeliver(b)">入账单</button>
                      <button v-if="b.kind !== '红字' && b.status === '已入账单'" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openRed(b)">红冲</button>
                    </div>
                  </td>
                </tr>
                <tr v-if="!billRows.length"><td colspan="8" class="pv-empty-cell">没有符合条件的结算单</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="ui-card">
        <div class="ui-card__body">
          <p class="wb-title">红冲申请表</p>
          <p class="pv-muted-note" style="margin: 0 0 10px">
            已开票入账的结算单只能红冲；申请经审批后生成负数红字结算单，原单同步置「已红冲」，应收净额按红字金额扣减。
          </p>
          <div class="pv-table-wrap pv-table-wrap--fit">
            <table class="ui-table ui-table--wide">
              <thead>
                <tr><th>红冲号</th><th>原结算单</th><th>项目</th><th class="pv-num">红冲金额</th><th>退费原因</th><th>申请日期</th><th>状态</th><th style="text-align: right">操作</th></tr>
              </thead>
              <tbody>
                <tr v-for="r in redRows" :key="r.id">
                  <td class="pv-strong">{{ r.id }}</td>
                  <td>{{ r.settleId }}</td>
                  <td>{{ r.project }} · {{ projectName(r.project) }}</td>
                  <td class="pv-num" style="color: #cf1322">{{ signed(r.amount) }}</td>
                  <td>{{ r.reason }}</td>
                  <td>{{ r.at }}</td>
                  <td><UiTag :text="r.status" :type="tagType(r.status)" /></td>
                  <td>
                    <div class="pv-ops">
                      <button v-if="r.status === '待红冲'" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openDoRed(r)">生成红字单</button>
                      <span v-else class="pv-muted-note">已生成红字单</span>
                    </div>
                  </td>
                </tr>
                <tr v-if="!redRows.length"><td colspan="8" class="pv-empty-cell">暂无红冲申请</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </template>

    <AssessmentSettleDetail v-model="detailOpen" :settle-id="detailId" />

    <!-- 推送 -->
    <UiModal v-model="pushOpen" :title="pushRows.length > 1 ? `批量推送账单管理（${pushRows.length} 张）` : `推送账单管理 · ${pushRows[0]?.id || ''}`" size="xl">
      <div class="ui-alert ui-alert--info" style="margin-top: 0; margin-bottom: 10px">
        推送后结算单状态变「已推送」，对应计费事件同步变「已推送」，项目置「已结算」，账单管理回写 RC-账期-序号。推送后不可撤回，只能待入账单后红冲。
      </div>
      <div class="pv-table-wrap pv-table-wrap--fit">
        <table class="ui-table ui-table--wide">
          <thead><tr><th>结算单号</th><th>项目</th><th>账期</th><th class="pv-num">含税</th><th class="pv-num">不含税 / 税</th><th>将生成账单号</th></tr></thead>
          <tbody>
            <tr v-for="r in pushRows" :key="r.id">
              <td class="pv-strong">{{ r.id }}</td>
              <td>{{ r.project }} · {{ projectName(r.project) }}</td>
              <td>{{ r.period }}</td>
              <td class="pv-num">{{ money(r.total) }}</td>
              <td class="pv-num">{{ money(r.net) }} / {{ money(r.tax) }}</td>
              <td class="pv-strong">{{ pushPreview[r.id] || '—' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="ui-desc pv-kv pv-kv--3" style="margin-top: 10px">
        <div class="ui-desc__item"><div class="ui-desc__label">结算单张数</div><div class="ui-desc__value">{{ pushRows.length }} 张</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">含税合计</div><div class="ui-desc__value pv-strong">{{ money(pushSum.total) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">不含税 / 销项税</div><div class="ui-desc__value">{{ money(pushSum.net) }} / {{ money(pushSum.tax) }}</div></div>
      </div>
      <p class="pv-muted-note" style="margin-top: 8px">账单号由账单管理统一编号，同账期按序号顺延，不冲突已有账单。</p>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="pushOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitPush">确认推送 {{ pushRows.length }} 张</button>
      </template>
    </UiModal>

    <!-- 撤回 -->
    <UiModal v-model="revertOpen" :title="`撤回结算单 ${revertBill?.id || ''}`" size="lg">
      <template v-if="revertBill">
        <div class="ui-alert ui-alert--warning" style="margin-top: 0; margin-bottom: 10px">
          撤回仅限「已生成」未推送的结算单：原单置「已作废」并保留原号留档，计费事件退回「待出账」，个人订单与人员结算同步解绑。
        </div>
        <div class="ui-desc pv-kv pv-kv--2">
          <div class="ui-desc__item"><div class="ui-desc__label">结算单号</div><div class="ui-desc__value">{{ revertBill.id }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">项目 / 账期</div><div class="ui-desc__value">{{ revertBill.project }} · {{ revertBill.period }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">含税金额</div><div class="ui-desc__value pv-strong">{{ money(revertBill.total) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">计价行数</div><div class="ui-desc__value">{{ (revertBill.lines || []).length }} 行</div></div>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="revertOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitRevert">确认撤回</button>
      </template>
    </UiModal>

    <!-- 入账单 -->
    <UiModal v-model="deliverOpenModal" :title="`入账单 · ${deliverBill?.id || ''}`" size="lg">
      <template v-if="deliverBill">
        <div class="ui-alert ui-alert--info" style="margin-top: 0; margin-bottom: 10px">
          已推送账单确认进入账单管理：结算单状态变「已入账单」，对应计费事件同步变「已入账单」。入账后不可撤回，如需调减须申请红冲。
        </div>
        <div class="ui-desc pv-kv pv-kv--2">
          <div class="ui-desc__item"><div class="ui-desc__label">结算单号</div><div class="ui-desc__value">{{ deliverBill.id }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">账单号（RC）</div><div class="ui-desc__value pv-strong">{{ deliverBill.billId }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">项目 / 账期</div><div class="ui-desc__value">{{ deliverBill.project }} · {{ deliverBill.period }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">含税金额</div><div class="ui-desc__value">{{ money(deliverBill.total) }}</div></div>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="deliverOpenModal = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitDeliver">确认入账单</button>
      </template>
    </UiModal>

    <!-- 红冲申请 -->
    <UiModal v-model="redOpen" :title="`申请红冲 · ${redBill?.id || ''}`" size="lg">
      <template v-if="redBill">
        <div class="ui-alert ui-alert--warning" style="margin-top: 0; margin-bottom: 10px">
          仅对已入账单的结算单发起红冲；红冲金额不超过可冲余额，退费原因必填。申请生成后须在「红冲申请表」生成红字单，原单与红字单同步置「已红冲」。
        </div>
        <div class="ui-desc pv-kv pv-kv--2" style="margin-bottom: 10px">
          <div class="ui-desc__item"><div class="ui-desc__label">原结算单</div><div class="ui-desc__value">{{ redBill.id }} · {{ redBill.period }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">账单号（RC）</div><div class="ui-desc__value">{{ redBill.billId }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">含税金额</div><div class="ui-desc__value">{{ money(redBill.total) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">可冲余额</div><div class="ui-desc__value pv-strong">{{ money(redAvail) }}</div></div>
        </div>
        <div class="pv-form-grid">
          <label class="ui-field">
            <span class="ui-field__label ui-field__label--required">红冲金额（含税）</span>
            <input v-model.number="redForm.amount" type="number" min="0" :max="redAvail" class="ui-input" />
          </label>
          <label class="ui-field">
            <span class="ui-field__label">红字单号</span>
            <input class="ui-input" :value="nextRedPreview" disabled />
          </label>
          <label class="ui-field" style="grid-column: span 2">
            <span class="ui-field__label ui-field__label--required">退费原因</span>
            <input v-model="redForm.reason" class="ui-input" placeholder="必填，将写入红字结算单与红冲记录" />
          </label>
        </div>
        <p v-if="redErr" class="ui-field__error" style="margin-top: 8px">{{ redErr }}</p>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="redOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitRed">提交红冲申请</button>
      </template>
    </UiModal>

    <!-- 生成红字单 -->
    <UiModal v-model="doRedOpen" :title="`生成红字单 · ${doRedRow?.id || ''}`" size="lg">
      <template v-if="doRedRow">
        <div class="ui-alert ui-alert--warning" style="margin-top: 0; margin-bottom: 10px">
          确认后将生成负数红字结算单（独立成单），原结算单与红字单同步置「已红冲」，应收净额按红冲金额扣减。
        </div>
        <div class="ui-desc pv-kv pv-kv--2">
          <div class="ui-desc__item"><div class="ui-desc__label">红冲号</div><div class="ui-desc__value">{{ doRedRow.id }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">原结算单</div><div class="ui-desc__value">{{ doRedRow.settleId }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">项目</div><div class="ui-desc__value">{{ doRedRow.project }} · {{ projectName(doRedRow.project) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">红冲金额</div><div class="ui-desc__value" style="color: #cf1322">{{ signed(doRedRow.amount) }}</div></div>
          <div class="ui-desc__item" style="grid-column: span 2"><div class="ui-desc__label">退费原因</div><div class="ui-desc__value">{{ doRedRow.reason }}</div></div>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="doRedOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitDoRed">确认生成红字单</button>
      </template>
    </UiModal>

    <!-- 对外人员明细 -->
    <UiModal v-model="outOpen" :title="`对外人员结算明细 · ${outEntity}`" size="xl">
      <div class="pv-table-wrap pv-table-wrap--fit">
        <table class="ui-table ui-table--wide">
          <thead><tr><th>明细号</th><th>项目</th><th>收款人</th><th>交付内容</th><th class="pv-num">应结</th><th class="pv-num">扣减</th><th class="pv-num">代扣个税</th><th class="pv-num">实付</th><th>状态</th><th>归集账单</th></tr></thead>
          <tbody>
            <tr v-for="s in outRows" :key="s.id">
              <td class="pv-strong">{{ s.id }}</td>
              <td>{{ s.project }}<div class="pv-cell__sub">{{ projectName(s.project) }}</div></td>
              <td>{{ s.payee }}</td>
              <td>{{ s.deliver }}</td>
              <td class="pv-num">{{ money(s.gross) }}</td>
              <td class="pv-num">{{ money(s.deduct) }}</td>
              <td class="pv-num">{{ money(s.tax) }}<div class="pv-cell__sub">{{ s.taxWay }}</div></td>
              <td class="pv-num">{{ money(s.net) }}</td>
              <td><UiTag :text="s.status" :type="tagType(s.status)" /></td>
              <td>{{ s.billId || '未归集' }}</td>
            </tr>
            <tr v-if="!outRows.length"><td colspan="10" class="pv-empty-cell">暂无明细</td></tr>
          </tbody>
        </table>
      </div>
      <div v-if="outRows.length" class="ui-desc pv-kv pv-kv--3" style="margin-top: 10px">
        <div class="ui-desc__item"><div class="ui-desc__label">应结合计</div><div class="ui-desc__value">{{ money(outRows.reduce((s, x) => s + x.gross, 0)) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">代扣个税</div><div class="ui-desc__value">{{ money(outRows.reduce((s, x) => s + x.tax, 0)) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">实付合计</div><div class="ui-desc__value pv-strong">{{ money(outRows.reduce((s, x) => s + x.net, 0)) }}</div></div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="outOpen = false">关闭</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiModal from '@/components/ui/UiModal.vue'
import StatStrip from '../components/StatStrip.vue'
import AssessmentSettleDetail from '../components/AssessmentSettleDetail.vue'
import { useAssessmentStore } from '@/stores/assessment'
import { tagType, money, pct } from '../status'
import { arOf, costTotal, stateOf, marginOf } from '../fin'
import { toastOk, toastErr } from '@/utils/toast'

const store = useAssessmentStore()
const tab = ref('projects')

const customerName = (id) => store.customerById(id)?.short || '—'
const projectName = (id) => store.projectById(id)?.name || '—'

/* 顶部 6 段口径 */
const headStats = computed(() => {
  const sum = store.projects.reduce(
    (acc, p) => {
      const a = arOf(p)
      acc.total += a.total
      acc.pushed += a.pushed
      acc.ready += a.ready
      acc.untouched += a.untouched
      acc.red += a.red
      return acc
    },
    { total: 0, pushed: 0, ready: 0, untouched: 0, red: 0 }
  )
  const billed = store.settles.filter(
    (b) => b.status !== '已作废' && ['已推送', '已入账单', '已红冲'].includes(b.status)
  )
  const net = billed.reduce((s, b) => s + (Number(b.net) || 0), 0)
  const cost = billed.reduce((s, b) => s + (Number(b.cost) || 0), 0)
  return [
    { label: '应收合计', value: money(sum.total), tone: 'primary', foot: '已出账 + 待出账 + 未触达 − 待红冲' },
    { label: '已出账', value: money(sum.pushed), foot: `${billed.length} 张账单` },
    { label: '待出账', value: money(sum.ready), tone: sum.ready ? 'warn' : '' },
    { label: '未触达', value: money(sum.untouched) },
    { label: '待红冲', value: sum.red ? `−${money(sum.red)}` : '—', tone: sum.red ? 'danger' : '' },
    { label: '已出账毛利', value: money(net - cost), foot: `不含税 ${money(net)} · 成本 ${money(cost)}` }
  ]
})

/* 项目结算 */
const pf = reactive({ kw: '', customerId: '', st: '' })
const projectRows = computed(() =>
  store.projects
    .map((p) => {
      const a = arOf(p)
      const cost = costTotal(p)
      const m = marginOf(a.pushed + a.ready, cost, p.taxRate)
      return { p, a, cost, profit: m.profit, rate: m.rate, state: stateOf(p) }
    })
    .filter((r) => {
      if (pf.kw && !`${r.p.id} ${r.p.name} ${r.p.contractNo}`.toLowerCase().includes(pf.kw.toLowerCase())) return false
      if (pf.customerId && r.p.customerId !== pf.customerId) return false
      if (pf.st && r.state !== pf.st) return false
      return true
    })
)
const allTotal = computed(() =>
  store.projects.reduce(
    (acc, p) => {
      const a = arOf(p)
      const cost = costTotal(p)
      const m = marginOf(a.pushed + a.ready, cost, p.taxRate)
      acc.total += a.total
      acc.pushed += a.pushed
      acc.ready += a.ready
      acc.untouched += a.untouched
      acc.red += a.red
      acc.cost += cost
      acc.profit += m.profit
      return acc
    },
    { total: 0, pushed: 0, ready: 0, untouched: 0, red: 0, cost: 0, profit: 0 }
  )
)
function resetPf() {
  Object.assign(pf, { kw: '', customerId: '', st: '' })
}

/* 对外人员结算 */
const outsourceStaff = computed(() => store.staff.filter((s) => s.entity !== '内部员工' && s.status !== '作废'))
const outGroups = computed(() =>
  ['外部个人', '个体户']
    .map((entity) => {
      const list = outsourceStaff.value.filter((s) => s.entity === entity)
      return {
        entity,
        count: list.length,
        gross: list.reduce((s, x) => s + (Number(x.gross) || 0), 0),
        deduct: list.reduce((s, x) => s + (Number(x.deduct) || 0), 0),
        tax: list.reduce((s, x) => s + (Number(x.tax) || 0), 0),
        net: list.reduce((s, x) => s + (Number(x.net) || 0), 0)
      }
    })
    .filter((g) => g.count > 0)
)
const outTotal = computed(() =>
  outGroups.value.reduce(
    (acc, g) => {
      acc.count += g.count
      acc.gross += g.gross
      acc.deduct += g.deduct
      acc.tax += g.tax
      acc.net += g.net
      return acc
    },
    { count: 0, gross: 0, deduct: 0, tax: 0, net: 0 }
  )
)
const outOpen = ref(false)
const outEntity = ref('')
const outRows = computed(() => outsourceStaff.value.filter((s) => s.entity === outEntity.value))
function openOut(entity) {
  outEntity.value = entity
  outOpen.value = true
}

/* 结算单据 */
const bf = reactive({ kw: '', period: '', status: '', projectId: '' })
const activeBills = computed(() => store.settles.filter((b) => b.status !== '已作废'))
const periods = computed(() => [...new Set(store.settles.map((b) => b.period))].sort())
const billRows = computed(() =>
  activeBills.value
    .filter((b) => {
      if (bf.projectId && b.project !== bf.projectId) return false
      if (bf.period && b.period !== bf.period) return false
      if (bf.status && b.status !== bf.status) return false
      if (bf.kw) {
        const k = bf.kw.toLowerCase()
        const text = `${b.id} ${b.billId || ''} ${b.project} ${projectName(b.project)} ${customerName(b.customerId)} ${b.customer || ''}`
        if (!text.toLowerCase().includes(k)) return false
      }
      return true
    })
    .sort((a, b) => (a.period === b.period ? (a.id < b.id ? 1 : -1) : a.period < b.period ? 1 : -1))
)
const pendingBills = computed(() => store.settles.filter((b) => b.status === '已生成' && b.kind !== '红字'))
const pendingSum = computed(() => pendingBills.value.reduce((s, b) => s + (Number(b.total) || 0), 0))
function resetBf() {
  Object.assign(bf, { kw: '', period: '', status: '', projectId: '' })
}
function switchBillsTab() {
  tab.value = 'bills'
}
function jumpBills(projectId) {
  resetBf()
  bf.projectId = projectId
  tab.value = 'bills'
}

const detailOpen = ref(false)
const detailId = ref('')
function openDetail(id) {
  detailId.value = id
  detailOpen.value = true
}

/* 推送（单张 / 批量） */
const pushOpen = ref(false)
const pushRows = ref([])
const pushPreview = computed(() => {
  const map = {}
  const seq = {}
  const periodsUsed = [...new Set(pushRows.value.map((r) => r.period))]
  periodsUsed.forEach((per) => {
    const base = store.nextBillId(per)
    seq[per] = base
  })
  pushRows.value.forEach((r) => {
    map[r.id] = seq[r.period]
    const m = /^RC-\d{6}-(\d+)$/.exec(seq[r.period] || '')
    if (m) {
      const ym = seq[r.period].slice(3, 9)
      seq[r.period] = `RC-${ym}-${String(Number(m[1]) + 1).padStart(3, '0')}`
    }
  })
  return map
})
const pushSum = computed(() =>
  pushRows.value.reduce(
    (acc, r) => {
      acc.total += Number(r.total) || 0
      acc.net += Number(r.net) || 0
      acc.tax += Number(r.tax) || 0
      return acc
    },
    { total: 0, net: 0, tax: 0 }
  )
)
function snapshot(b) {
  return { id: b.id, project: b.project, period: b.period, total: b.total, net: b.net, tax: b.tax }
}
function openPush(b) {
  pushRows.value = [snapshot(b)]
  pushOpen.value = true
}
function openBatchPush() {
  if (!pendingBills.value.length) {
    toastErr('没有待推送的结算单')
    return
  }
  pushRows.value = pendingBills.value.slice().sort((a, b) => (a.period < b.period ? -1 : a.period > b.period ? 1 : 0)).map(snapshot)
  pushOpen.value = true
}
function submitPush() {
  const rows = pushRows.value.slice()
  let done = 0
  let lastRc = ''
  rows.forEach((r) => {
    const rc = store.pushSettle(r.id)
    if (rc) {
      done += 1
      lastRc = rc
    }
  })
  pushOpen.value = false
  if (!done) {
    toastErr('推送失败：结算单状态已变化')
    return
  }
  toastOk(rows.length > 1 ? `已推送 ${done} 张结算单至账单管理（末张 ${lastRc}）` : `已推送 ${rows[0].id}，账单号 ${lastRc}`)
}

/* 撤回 */
const revertOpen = ref(false)
const revertBill = ref(null)
function openRevert(b) {
  revertBill.value = b
  revertOpen.value = true
}
function submitRevert() {
  if (!revertBill.value) return
  const ok = store.revertSettle(revertBill.value.id)
  revertOpen.value = false
  if (!ok) {
    toastErr('撤回失败：仅已生成未推送的结算单可撤回')
    return
  }
  toastOk(`${revertBill.value.id} 已作废，事件退回待出账，订单与人员结算已解绑`)
}

/* 入账单 */
const deliverOpenModal = ref(false)
const deliverBill = ref(null)
function openDeliver(b) {
  deliverBill.value = b
  deliverOpenModal.value = true
}
function submitDeliver() {
  if (!deliverBill.value) return
  const ok = store.settleDeliver(deliverBill.value.id)
  deliverOpenModal.value = false
  if (!ok) {
    toastErr('入账失败：仅已推送的结算单可入账单')
    return
  }
  toastOk(`${deliverBill.value.id} 已入账单，事件状态同步为已入账单`)
}

/* 红冲申请 */
const redOpen = ref(false)
const redBill = ref(null)
const redForm = reactive({ amount: 0, reason: '' })
const redErr = ref('')
const redUsed = computed(() =>
  redBill.value
    ? store.reds
        .filter((r) => r.settleId === redBill.value.id)
        .reduce((s, r) => s + Math.abs(Number(r.amount) || 0), 0)
    : 0
)
const redAvail = computed(() => Math.max((Number(redBill.value?.total) || 0) - redUsed.value, 0))
const nextRedPreview = computed(() => {
  const nums = store.reds.map((r) => Number(String(r.id).split('-').pop()) || 0)
  return `RD-2026-${String(Math.max(0, ...nums) + 1).padStart(3, '0')}`
})
function openRed(b) {
  redBill.value = b
  redForm.amount = redAvail.value
  redForm.reason = ''
  redErr.value = ''
  redOpen.value = true
}
function submitRed() {
  if (!redBill.value) return
  const res = store.addRedRequest(redBill.value.id, redForm.amount, redForm.reason)
  if (!res.ok) {
    redErr.value = res.msg
    return
  }
  redOpen.value = false
  toastOk(`已提交红冲申请 ${res.id}，请在红冲申请表中生成红字单`)
}

/* 红冲申请表 */
const redRows = computed(() =>
  store.reds.slice().sort((a, b) => (a.id < b.id ? 1 : -1))
)
const doRedOpen = ref(false)
const doRedRow = ref(null)
function openDoRed(r) {
  doRedRow.value = r
  doRedOpen.value = true
}
function submitDoRed() {
  if (!doRedRow.value) return
  const res = store.doRed(doRedRow.value.id)
  doRedOpen.value = false
  if (!res.ok) {
    toastErr(res.msg)
    return
  }
  toastOk(`已生成红字结算单 ${res.id}，原单同步置为已红冲`)
}

function signed(n) {
  const v = Number(n) || 0
  return `${v < 0 ? '−' : ''}${money(Math.abs(v))}`
}
</script>

<style scoped>
.wb-title {
  margin: 0 0 3px;
  font-size: 14px;
  font-weight: 600;
  color: #262626;
}
.total-row td {
  background: #fafafa;
  font-weight: 600;
  color: #262626;
  border-top: 1px solid #e8e8e8;
}
.clear-x {
  border: 0;
  background: transparent;
  margin-left: 4px;
  padding: 0 2px;
  cursor: pointer;
  color: inherit;
  font-size: 13px;
  line-height: 1;
}
</style>
