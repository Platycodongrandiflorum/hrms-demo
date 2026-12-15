<template>
  <div>
    <PageHead title="灵工结算">
      <button type="button" class="ui-btn ui-btn--default" :disabled="!pendingOrderCount" :title="pendingOrderCount ? '' : '暂无验收通过且未结算的记录'" @click="openDetailPreview">
        生成人员明细（{{ pendingOrderCount }}）
      </button>
      <button type="button" class="ui-btn ui-btn--primary" :disabled="!pendingDetailCount" :title="pendingDetailCount ? '' : '暂无可归集的人员明细'" @click="openGenerateBill">
        生成项目账单（{{ pendingDetailCount }} 条 · {{ pendingPeriodList.length }} 个账期）
      </button>
      <button type="button" class="ui-btn ui-btn--default" @click="openExport">导出</button>
    </PageHead>

    <div class="pv-sum pv-sum--5" style="margin-bottom: 12px">
      <div class="pv-sum__item">
        <div class="pv-sum__num">{{ pendingDetailCount }} 条</div>
        <div class="pv-sum__label">待结算明细 · 应结 ￥{{ amt(pendingGross) }}</div>
      </div>
      <div class="pv-sum__item pv-sum__item--warn"><div class="pv-sum__num">￥{{ amt(sumBills('待确认')) }}</div><div class="pv-sum__label">待确认</div></div>
      <div class="pv-sum__item"><div class="pv-sum__num">￥{{ amt(sumBills('已确认')) }}</div><div class="pv-sum__label">待推送</div></div>
      <div class="pv-sum__item pv-sum__item--ok"><div class="pv-sum__num">￥{{ amt(sumBills('已推送')) }}</div><div class="pv-sum__label">已推送结算</div></div>
      <div class="pv-sum__item pv-sum__item--block"><div class="pv-sum__num">￥{{ amt(totalTax) }}</div><div class="pv-sum__label">代扣个税</div></div>
    </div>

    <div class="ui-tabs" style="margin-bottom: 12px">
      <button type="button" class="ui-tabs__tab" :aria-selected="tab === 'bill'" @click="switchTab('bill')">项目结算账单</button>
      <button type="button" class="ui-tabs__tab" :aria-selected="tab === 'detail'" @click="switchTab('detail')">人员结算明细</button>
    </div>

    <div class="ui-card">
      <div class="ui-card__body" style="padding-bottom: 16px">
        <div v-if="tab === 'bill'" class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">账单 / 项目 / 客户</span>
              <input v-model="billDraft.kw" class="ui-input pv-filter__ctrl" placeholder="输入账单号、项目或客户" @keyup.enter="applyBill" />
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">账期</span>
              <div class="pv-filter__ctrl">
                <select v-model="billDraft.period" class="ui-select" @change="applyBill">
                  <option value="">全部账期</option>
                  <option v-for="p in billPeriods" :key="p" :value="p">{{ p }}</option>
                </select>
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">状态</span>
              <div class="pv-filter__ctrl">
                <select v-model="billDraft.status" class="ui-select" @change="applyBill">
                  <option value="">全部状态</option>
                  <option v-for="s in BILL_STATUS" :key="s" :value="s">{{ s }}</option>
                </select>
              </div>
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="applyBill">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="resetBill">重置</button>
          </div>
        </div>
        <div v-else class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">明细 / 零工 / 点位</span>
              <input v-model="detailDraft.kw" class="ui-input pv-filter__ctrl" placeholder="输入明细号、零工姓名或点位" @keyup.enter="applyDetail" />
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">项目</span>
              <div class="pv-filter__ctrl">
                <select v-model="detailDraft.project" class="ui-select" @change="applyDetail">
                  <option value="">全部项目</option>
                  <option v-for="p in store.projects" :key="p.id" :value="p.id">{{ p.name }}</option>
                </select>
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">状态</span>
              <div class="pv-filter__ctrl">
                <select v-model="detailDraft.status" class="ui-select" @change="applyDetail">
                  <option value="">全部状态</option>
                  <option v-for="s in DETAIL_STATUS" :key="s" :value="s">{{ s }}</option>
                </select>
              </div>
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="applyDetail">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="resetDetail">重置</button>
          </div>
          <span v-if="detailFilteredActive" class="ui-text--tertiary">导出将按当前筛选结果</span>
        </div>
      </div>

      <template v-if="tab === 'bill'">
        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead>
              <tr>
                <th>账单</th>
                <th>项目 / 客户</th>
                <th>方案</th>
                <th>人员报酬</th>
                <th>服务费</th>
                <th>客户应收</th>
                <th>状态</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="b in billRows" :key="b.id">
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-strong pv-num">{{ b.id }}</div>
                    <div class="pv-cell__sub pv-num">{{ b.period }}</div>
                  </div>
                </td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main">{{ projectName(b.project) }}</div>
                    <div class="pv-cell__sub">{{ b.customer }} · {{ b.contract }}</div>
                  </div>
                </td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-num">{{ b.planId }}</div>
                    <div class="pv-cell__sub">{{ b.planMode || '—' }} · 税 {{ b.taxRate }}%</div>
                  </div>
                </td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-num">￥{{ amt(b.labor) }}</div>
                    <div class="pv-cell__sub">{{ b.detailCount }} 条明细 · {{ b.headcount }} 人</div>
                  </div>
                </td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-num">￥{{ amt(b.serviceFee) }}</div>
                    <div class="pv-cell__sub">{{ b.planMode || '—' }}</div>
                  </div>
                </td>
                <td class="pv-num pv-strong">￥{{ amt(b.total) }}</td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main"><UiTag :text="billLabel(b)" :type="tagOf(billLabel(b))" /></div>
                    <div class="pv-cell__sub">{{ billFoot(b) }}</div>
                  </div>
                </td>
                <td>
                  <div class="pv-ops sl-ops">
                    <button type="button" class="ui-btn ui-btn--link" @click="openBill(b)">明细</button>
                    <button type="button" class="ui-btn ui-btn--link" title="导出该账单下全部人员明细（CSV）" @click="exportBillDetail(b.id)">导出</button>
                    <template v-if="b.status === '待确认'">
                      <button type="button" class="ui-btn ui-btn--link" @click="openConfirm(b)">确认</button>
                      <button type="button" class="ui-btn ui-btn--link sl-danger" @click="askVoid(b)">作废</button>
                    </template>
                    <template v-else-if="b.status === '已确认'">
                      <button type="button" class="ui-btn ui-btn--link" title="把本账期待结算的明细并入后重算金额" @click="openRecalc(b)">重算</button>
                      <button type="button" class="ui-btn ui-btn--link" @click="openPush(b)">推送</button>
                      <button type="button" class="ui-btn ui-btn--link sl-danger" @click="askVoid(b)">作废</button>
                    </template>
                    <template v-else-if="b.status === '已推送'">
                      <button type="button" class="ui-btn ui-btn--link" :disabled="!!revertBlockReasonOf(b.settle)" :title="revertBlockReasonOf(b.settle) || '撤回结算单，退回已确认'" @click="openRevert(b)">撤回</button>
                    </template>
                  </div>
                </td>
              </tr>
              <tr v-if="!billRows.length"><td colspan="8"><div class="pv-empty-cell">没有符合条件的结算账单</div></td></tr>
            </tbody>
          </table>
        </div>
        <UiPager v-model:page="page" v-model:size="size" :total="filteredBills.length" />
      </template>

      <template v-else>
        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead>
              <tr>
                <th>明细</th>
                <th>零工</th>
                <th>点位 / 岗位</th>
                <th>应结</th>
                <th>扣减</th>
                <th>代扣个税</th>
                <th>实付</th>
                <th>状态</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="d in detailRows" :key="d.id">
                <td :title="d.billId ? `已归集至账单 ${d.billId}` : '尚未归集账单'">
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-strong pv-num">{{ d.id }}</div>
                    <div class="pv-cell__sub pv-num">账期 {{ d.period }}</div>
                  </div>
                </td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main">{{ workerName(d.worker) }}</div>
                    <div class="pv-cell__sub">{{ store.workerById(d.worker)?.entityType || '—' }}</div>
                  </div>
                </td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main">{{ siteName(d.site) }}</div>
                    <div class="pv-cell__sub">{{ store.taskById(d.task)?.post || '—' }}</div>
                  </div>
                </td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-num">￥{{ amt(d.gross) }}</div>
                    <div class="pv-cell__sub sl-lines" :title="linesSummary(d)">{{ linesSummary(d) }}</div>
                  </div>
                </td>
                <td class="pv-num">￥{{ amt(d.deduct || 0) }}</td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-num">￥{{ amt(d.tax) }}</div>
                    <div class="pv-cell__sub">{{ d.taxWay }}</div>
                  </div>
                </td>
                <td class="pv-num pv-strong">￥{{ amt(d.net) }}</td>
                <td><UiTag :text="d.status" :type="tagOf(d.status)" /></td>
                <td>
                  <div class="pv-ops sl-ops">
                    <button type="button" class="ui-btn ui-btn--link" @click="openDetail(d)">明细</button>
                    <button v-if="d.status === '待结算'" type="button" class="ui-btn ui-btn--link sl-danger" @click="doVoidDetail(d)">作废</button>
                  </div>
                </td>
              </tr>
              <tr v-if="!detailRows.length"><td colspan="9"><div class="pv-empty-cell">没有符合条件的人员明细</div></td></tr>
            </tbody>
          </table>
        </div>
        <UiPager v-model:page="page" v-model:size="size" :total="filteredDetails.length" />
      </template>
    </div>

    <!-- 生成人员结算明细预览 -->
    <UiModal v-model="previewOpen" title="生成人员结算明细" size="xl">
      <div class="ui-text--tertiary" style="margin-bottom: 10px">按「零工 + 任务包 + 账期」分组，每张明细内单价唯一</div>
      <div class="pv-table-wrap">
        <table class="ui-table">
          <thead><tr><th>零工</th><th>任务包</th><th>账期</th><th>验收量</th><th>应结</th><th>代扣个税</th><th>实付</th></tr></thead>
          <tbody>
            <tr v-for="(g, i) in detailPreview" :key="i">
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ g.workerName }}</div>
                  <div class="pv-cell__sub">{{ g.entityType }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ g.post }} · {{ g.siteName }}</div>
                  <div class="pv-cell__sub pv-num">{{ g.task }}</div>
                </div>
              </td>
              <td class="pv-num">{{ g.period }}</td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-num">{{ g.vs ? `${g.vs} 班` : '—' }}</div>
                  <div class="pv-cell__sub pv-num">{{ g.vp ? `${amt(g.vp)} ${g.qtyUnit}` : '—' }}</div>
                </div>
              </td>
              <td class="pv-num pv-strong">￥{{ amt(g.gross) }}</td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-num">￥{{ amt(g.tax) }}</div>
                  <div class="pv-cell__sub">{{ g.taxWay }}</div>
                </div>
              </td>
              <td class="pv-num">￥{{ amt(g.net) }}</td>
            </tr>
            <tr v-if="!detailPreview.length"><td colspan="7"><div class="pv-empty-cell">没有可结算的验收通过记录</div></td></tr>
          </tbody>
        </table>
      </div>
      <div class="ui-alert ui-alert--info" style="margin-top: 12px">
        <span>混合计价会拆成「班次（保底）+ 件量（计件）」两行明细，不给单一总数。个税按零工主体类型自动选择：自然人走劳务报酬三级预扣，个体户走经营所得核定 1.5%。</span>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="previewOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" :disabled="!detailPreview.length" @click="doGenerateDetails">生成 {{ detailPreview.length }} 张明细</button>
      </template>
    </UiModal>

    <!-- 生成项目结算账单 -->
    <UiModal v-model="genBill.open" title="生成项目结算账单" size="xl">
      <div class="ui-text--tertiary" style="margin-bottom: 10px">按「项目 + 账期」归集，一个项目一个账期只出一张账单</div>
      <div class="pv-form-grid">
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">归集账期</label>
          <select v-model="genBill.period" class="ui-select">
            <option v-for="p in pendingPeriodList" :key="p" :value="p">{{ p }}</option>
          </select>
          <div class="ui-text--tertiary" style="font-size: 12px; margin-top: 4px">只归集该账期的待结算明细，跨账期不会合并；账期按任务包验收通过日归属</div>
        </div>
      </div>

      <div class="sl-modal-section">本次可生成（{{ genAvailable.length }} 张）</div>
      <div v-if="genAvailable.length" class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead><tr><th>项目</th><th>结算周期</th><th>人员报酬</th><th>管理服务费</th><th>客户应收</th><th>人数</th></tr></thead>
          <tbody>
            <tr v-for="g in genAvailable" :key="g.project">
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-strong">{{ g.p?.name || '—' }}</div>
                  <div class="pv-cell__sub pv-num">{{ g.project }} · {{ g.list.length }} 条明细</div>
                </div>
              </td>
              <td class="pv-num">
                <template v-if="g.span.start">{{ g.span.start }}<span class="pv-cell__sub">~ {{ g.span.end }}</span></template>
                <template v-else>—</template>
              </td>
              <td class="pv-num">￥{{ amt(g.labor) }}</td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-num">￥{{ amt(g.calc.amount) }}</div>
                  <div class="pv-cell__sub">{{ g.calc.mode || '—' }}</div>
                </div>
              </td>
              <td class="pv-num pv-strong">￥{{ amt(round2(g.labor + g.calc.amount)) }}</td>
              <td class="pv-num">{{ g.headcount }} 人</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-else class="ui-alert ui-alert--info"><span>该账期没有可归集的明细。已存在账单的项目请在原账单上用「重算」并入。</span></div>

      <template v-if="genBlocked.length">
        <div class="sl-modal-section">已有账单 · 不重复生成</div>
        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead><tr><th>项目</th><th>该账期新到明细</th><th>已有账单</th><th>怎么处理</th></tr></thead>
            <tbody>
              <tr v-for="g in genBlocked" :key="g.project">
                <td>{{ g.p?.name || g.project }}</td>
                <td class="pv-num">￥{{ amt(g.labor) }}<span class="pv-cell__sub">{{ g.list.length }} 条</span></td>
                <td class="pv-num">{{ g.existing.id }}<span class="pv-cell__sub">{{ g.existing.status }}</span></td>
                <td>{{ g.existing.status === '已推送' ? '先撤回结算单，再重算' : '到该账单点「重算」并入' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>

      <div v-for="w in genOnceWarns" :key="w.project" class="ui-alert ui-alert--warning" style="margin-top: 10px">
        <span>项目「{{ w.name }}」服务费占客户应收 {{ w.ratio }}%，首期金额偏高。本方案「一次全收」，后续账期不再计提服务费；如需客户分期付款，请在结算中心做收款计划，不要拆账单。</span>
      </div>

      <div v-for="pkg in genPkgCards" :key="pkg.project" class="sl-pkg-card">
        <div class="sl-pkg-card__title">服务费进度 · {{ pkg.name }}</div>
        <div class="ui-desc">
          <div class="ui-desc__item"><div class="ui-desc__label">项目总价</div><div class="ui-desc__value pv-num">￥{{ amt(pkg.total) }}（{{ pkg.cycleText }}）</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">累计已出</div><div class="ui-desc__value pv-num">￥{{ amt(pkg.used) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">本期</div><div class="ui-desc__value pv-num">￥{{ amt(pkg.amount) }}</div></div>
        </div>
        <div class="ui-text--tertiary" style="font-size: 12px; margin-top: 8px">本期后余额 ￥{{ amt(pkg.left) }}。{{ pkg.tail }}</div>
      </div>

      <div class="ui-text--tertiary" style="font-size: 12px; margin-top: 12px">
        服务费按方案的计价方式计算（人月 / 比例 / 项目总价），人员报酬为代垫成本。增值税差额征税、其他费用与开票由结算中心处理。同项目同账期只出一张账单，后到的明细并入原单，不另开新单。
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="genBill.open = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" :disabled="!genAvailable.length" @click="doGenerateBills">生成 {{ genAvailable.length }} 张账单</button>
      </template>
    </UiModal>

    <!-- 确认账单 -->
    <UiModal v-model="confirmOpen" title="确认项目结算账单" size="md">
      <div class="ui-desc">
        <div class="ui-desc__item"><div class="ui-desc__label">客户 / 项目</div><div class="ui-desc__value">{{ confirmTarget.customer }} / {{ projectName(confirmTarget.project) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">人数 / 明细</div><div class="ui-desc__value">{{ confirmTarget.headcount }} 人 · {{ confirmTarget.detailCount }} 条</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">人员报酬</div><div class="ui-desc__value pv-num">￥{{ amt(confirmTarget.labor) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">服务费</div><div class="ui-desc__value pv-num">￥{{ amt(confirmTarget.serviceFee) }}（{{ confirmTarget.planMode }}）</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">客户应收</div><div class="ui-desc__value pv-num pv-strong">￥{{ amt(confirmTarget.total) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">代扣个税</div><div class="ui-desc__value pv-num">￥{{ amt(confirmTarget.taxSum || 0) }}（代扣代缴，不计成本）</div></div>
      </div>
      <div class="ui-alert ui-alert--warning" style="margin-top: 12px">
        <span>确认后金额锁定，账单进入「已确认」，可推送结算单。确认前如发现明细有误，先作废重出——确认后再改数就得到结算单里去撤回。</span>
      </div>
      <div class="ui-text--tertiary" style="font-size: 12px; margin-top: 8px">确认只是内部核对动作，不产生对外单据；推送后才生成结算单并计入应收。</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="confirmOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="doConfirm">确认账单</button>
      </template>
    </UiModal>

    <!-- 推送结算单 -->
    <UiModal v-model="pushOpen" title="推送结算单" size="lg">
      <div class="ui-desc">
        <div class="ui-desc__item"><div class="ui-desc__label">客户</div><div class="ui-desc__value">{{ pushTarget.customer }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">项目 / 合同</div><div class="ui-desc__value">{{ projectName(pushTarget.project) }} / {{ pushTarget.contract }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">账期 / 计费期间</div><div class="ui-desc__value pv-num">{{ pushTarget.period }}<template v-if="pushTarget.periodStart"> · {{ pushTarget.periodStart }} ~ {{ pushTarget.periodEnd }}</template></div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">人数 / 明细</div><div class="ui-desc__value">{{ pushTarget.headcount }} 人 · {{ pushTarget.detailCount }} 条</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">服务方案</div><div class="ui-desc__value">{{ pushTarget.planId }} · {{ pushTarget.planMode }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">当前状态</div><div class="ui-desc__value"><UiTag :text="billLabel(pushTarget)" :type="tagOf(billLabel(pushTarget))" /></div></div>
      </div>
      <div class="sl-modal-section">结算明细</div>
      <div class="pv-table-wrap">
        <table class="ui-table">
          <thead><tr><th>费用类型</th><th>金额</th><th>开票项目</th><th>收入性质</th><th>金额来源</th></tr></thead>
          <tbody>
            <tr>
              <td>项目费用</td>
              <td class="pv-num">￥{{ amt(pushTarget.labor) }}</td>
              <td>人力资源服务*劳务费</td>
              <td>代收代付</td>
              <td>人员结算明细 {{ pushTarget.detailCount }} 条</td>
            </tr>
            <tr>
              <td>服务费</td>
              <td class="pv-num">￥{{ amt(pushTarget.serviceFee) }}</td>
              <td>人力资源服务*灵活用工</td>
              <td>自营收入</td>
              <td>{{ pushTarget.feeText || '—' }}</td>
            </tr>
            <tr>
              <td><b>合计</b></td>
              <td class="pv-num"><b>￥{{ amt(pushTarget.total) }}</b></td>
              <td colspan="3" class="pv-cell__sub">业务单据号 {{ pushTarget.id }}（AR / AP 靠它配对）</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="ui-alert ui-alert--info" style="margin-top: 12px">
        <span>增值税全额开票、差额计税：销售额 = 客户应收 {{ amt(pushTarget.total) }} − 人员报酬 {{ amt(pushTarget.labor) }} = {{ amt(pushTarget.serviceFee) }}，由结算中心计算，本单不重复算。</span>
      </div>
      <div class="ui-text--tertiary" style="font-size: 12px; margin-top: 8px; line-height: 1.9">
        推送后锁定「已推送·待开票」，金额不再随明细重算。要改数：结算单未开票时行内「撤回」，退回已确认后可并入新明细或重算。<br />
        其他费用（加急、跨城差旅、物料代购）请在结算中心补录，本单只带项目费用与服务费。
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="pushOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="doPush">确认推送</button>
      </template>
    </UiModal>

    <!-- 重算账单 -->
    <UiModal v-model="recalcOpen" title="重新计算账单" size="md">
      <template v-if="recalcPreview">
        <div class="ui-text" style="font-size: 13px; line-height: 1.7">
          <template v-if="recalcPreview.pool.length">本账期还有 <b>{{ recalcPreview.pool.length }} 条</b>明细未并入任何账单（合计 ￥{{ amt(recalcPreview.add) }}），重算会把它们并入本单。</template>
          <template v-else>本账期没有新的待结算明细，重算只按当前明细重新汇总金额。</template>
        </div>
        <div class="pv-table-wrap" style="margin-top: 12px">
          <table class="ui-table">
            <thead><tr><th>项目</th><th>当前</th><th>重算后</th></tr></thead>
            <tbody>
              <tr>
                <td>人员报酬</td>
                <td class="pv-num">￥{{ amt(recalcTarget.labor) }}</td>
                <td class="pv-num">￥{{ amt(recalcPreview.newLabor) }}</td>
              </tr>
              <tr>
                <td>服务费<span class="pv-cell__sub">{{ recalcTarget.planMode || '—' }}</span></td>
                <td class="pv-num">￥{{ amt(recalcTarget.serviceFee) }}</td>
                <td class="pv-num">￥{{ amt(recalcPreview.newFee) }}</td>
              </tr>
              <tr>
                <td><b>客户应收</b></td>
                <td class="pv-num">￥{{ amt(recalcTarget.total) }}</td>
                <td class="pv-num"><b>￥{{ amt(recalcPreview.newTotal) }}</b></td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="ui-text--tertiary" style="font-size: 12px; margin-top: 8px">服务费口径：{{ recalcPreview.text }}</div>
        <div class="ui-alert ui-alert--info" style="margin-top: 12px">
          <span>重算只改变本单金额，不改已推送的结算单——已推送的必须先撤回。重算后仍需手动推送。</span>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="recalcOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="doRecalc">重算</button>
      </template>
    </UiModal>

    <!-- 撤回结算单 -->
    <UiModal v-model="revertOpen" title="撤回结算单" size="md">
      <div class="ui-text" style="font-size: 13px; line-height: 1.7">将删除结算单 <b>{{ revertTarget.id }}</b>，共 2 条明细：</div>
      <div class="pv-table-wrap" style="margin-top: 10px">
        <table class="ui-table">
          <thead><tr><th>费用类型</th><th>金额</th><th>收入性质</th></tr></thead>
          <tbody>
            <tr><td>项目费用（人员报酬）</td><td class="pv-num">￥{{ amt(revertTarget.labor) }}</td><td>代收代付</td></tr>
            <tr><td>服务费（管理服务费）</td><td class="pv-num">￥{{ amt(revertTarget.serviceFee) }}</td><td>自营收入</td></tr>
          </tbody>
        </table>
      </div>
      <div class="ui-alert ui-alert--warning" style="margin-top: 12px">
        <span>删除后本单退回「已确认」，金额按推送时快照保留。撤回后可：① 点「重算」把新到的验收明细并入并重算；② 直接改完再推。单据号沿用，不生成 V2。</span>
      </div>
      <div class="ui-text--tertiary" style="font-size: 12px; margin-top: 8px">已开票的结算单不能撤回：钱已经成立，只能红冲。已回款的同样不能撤回，差异走下期调整。</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="revertOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--danger" @click="doRevert">撤回并解锁</button>
      </template>
    </UiModal>

    <!-- 账单明细 -->
    <UiModal v-model="billOpen" :title="`项目结算账单 · ${bill.id || ''}`" size="xl">
      <div class="ui-desc">
        <div class="ui-desc__item"><div class="ui-desc__label">项目</div><div class="ui-desc__value">{{ projectName(bill.project) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">客户</div><div class="ui-desc__value">{{ bill.customer }}　{{ bill.customerId }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">合同 / 方案</div><div class="ui-desc__value pv-num">{{ bill.contract }} / {{ bill.planId }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">账期 / 计费期间</div><div class="ui-desc__value pv-num">{{ bill.period }}<template v-if="bill.periodStart"> · {{ bill.periodStart }} ~ {{ bill.periodEnd }}</template></div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">业务负责人</div><div class="ui-desc__value">{{ bill.owner || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value"><UiTag :text="billLabel(bill)" :type="tagOf(billLabel(bill))" /></div></div>
      </div>

      <div class="sl-modal-section">一、客户应收（出账给客户）</div>
      <div class="pv-table-wrap">
        <table class="ui-table">
          <thead><tr><th>项目</th><th>口径</th><th>金额</th></tr></thead>
          <tbody>
            <tr>
              <td>人员报酬（代付）</td>
              <td>{{ bill.headcount }} 人 · {{ bill.detailCount }} 条明细</td>
              <td class="pv-num">￥{{ amt(bill.labor) }}</td>
            </tr>
            <tr>
              <td>服务费</td>
              <td>{{ bill.feeText || bill.planMode || '—' }}</td>
              <td class="pv-num">￥{{ amt(bill.serviceFee) }}</td>
            </tr>
            <tr>
              <td><b>客户应收合计</b></td>
              <td>价税合计（增值税差额征税由结算中心处理）</td>
              <td class="pv-num"><b>￥{{ amt(bill.total) }}</b></td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="sl-modal-section">二、人员成本（付给零工）</div>
      <div class="pv-table-wrap">
        <table class="ui-table">
          <thead><tr><th>项目</th><th>口径</th><th>金额</th></tr></thead>
          <tbody>
            <tr>
              <td>人员应结</td>
              <td>{{ bill.detailCount }} 条明细合计</td>
              <td class="pv-num">￥{{ amt(bill.labor) }}</td>
            </tr>
            <tr>
              <td>代扣个税</td>
              <td>代扣代缴，不计成本（实付 ￥{{ amt(round2((bill.labor || 0) - (bill.taxSum || 0))) }}）</td>
              <td class="pv-num">￥{{ amt(bill.taxSum || 0) }}</td>
            </tr>
            <tr>
              <td><b>成本合计</b></td>
              <td>人员应结（代垫，与客户应收中人员报酬同额）</td>
              <td class="pv-num"><b>￥{{ amt(bill.costTotal ?? bill.labor) }}</b></td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="ui-text--tertiary" style="font-size: 12px; margin-top: 8px">人员报酬向客户收多少、付给零工就是多少，两边同额，不从中赚差价；服务费是唯一另计的一笔。</div>

      <template v-if="billPkg">
        <div class="sl-modal-section">三、服务费余额</div>
        <div class="ui-desc">
          <div class="ui-desc__item"><div class="ui-desc__label">项目总价</div><div class="ui-desc__value pv-num">￥{{ amt(billPkg.total) }}（{{ billPkg.cycleText }}）</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">累计已出</div><div class="ui-desc__value pv-num">￥{{ amt(billPkg.used) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">余额</div><div class="ui-desc__value pv-num"><b>￥{{ amt(billPkg.left) }}</b><template v-if="billPkg.left <= 0">（已收口，后续账期不再计提）</template></div></div>
        </div>
      </template>

      <div class="sl-modal-section">{{ billPkg ? '四' : '三' }}、推送与结算</div>
      <div class="ui-desc">
        <div class="ui-desc__item"><div class="ui-desc__label">结算单号</div><div class="ui-desc__value pv-num">{{ bill.settleNo || '未推送' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">结算状态</div><div class="ui-desc__value">{{ bill.status === '已推送' ? `已推送·${bill.settle || '待开票'}` : bill.status }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">推送时间</div><div class="ui-desc__value pv-num">{{ bill.pushedAt || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">开票</div><div class="ui-desc__value pv-num">{{ bill.invoiceNo ? `${bill.invoiceNo}（${bill.settleAt}）` : '未发起' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">撤回条件</div><div class="ui-desc__value">{{ bill.status !== '已推送' ? '未推送，无需撤回' : (billRevertWhy || '结算单未开票，可撤回改数') }}</div></div>
      </div>

      <div class="sl-modal-section">人员明细（{{ billDetails.length }} 条 · {{ bill.headcount }} 人）</div>
      <div class="ui-alert ui-alert--info">
        <span>本账单由 {{ billDetails.length }} 条明细归集（{{ bill.headcount }} 人）。人员多时不便逐条展示，点下方「导出人员明细」可查看每人的应结、扣减、代扣个税、实付与验收来源。</span>
      </div>
      <div class="ui-text--tertiary" style="font-size: 12px; margin-top: 10px">推送后由结算中心承接其他费用、开票收款与成本配对；人员报酬与代扣个税的实付、转付在这里就结束了。</div>

      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="billOpen = false">关闭</button>
        <button type="button" class="ui-btn ui-btn--default" @click="exportBillDetail(bill.id)">导出人员明细</button>
        <button v-if="bill.status === '待确认'" type="button" class="ui-btn ui-btn--primary" @click="confirmFromBill">确认账单</button>
        <template v-if="bill.status === '已确认'">
          <button type="button" class="ui-btn ui-btn--default" @click="recalcFromBill">重算</button>
          <button type="button" class="ui-btn ui-btn--primary" @click="pushFromBill">推送结算单</button>
        </template>
        <button v-if="bill.status === '已推送' && !billRevertWhy" type="button" class="ui-btn ui-btn--danger" @click="revertFromBill">撤回结算单</button>
      </template>
    </UiModal>

    <!-- 人员结算明细 -->
    <UiModal v-model="detailOpen" :title="`人员结算明细 · ${detail.id || ''}`" size="lg">
      <div class="ui-desc">
        <div class="ui-desc__item"><div class="ui-desc__label">零工</div><div class="ui-desc__value">{{ workerName(detail.worker) }}（{{ detail.worker }}）</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">主体 / 收款</div><div class="ui-desc__value">{{ store.workerById(detail.worker)?.entityType || '—' }} · {{ store.workerById(detail.worker)?.bank || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">任务包</div><div class="ui-desc__value pv-num">{{ detail.task }} · {{ store.taskById(detail.task)?.post || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">点位</div><div class="ui-desc__value">{{ siteName(detail.site) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">结算周期</div><div class="ui-desc__value pv-num">{{ detail.periodText }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value"><UiTag :text="detail.status || ''" :type="tagOf(detail.status)" /></div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">个税口径</div><div class="ui-desc__value">{{ detail.taxWay }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">所属账单</div><div class="ui-desc__value pv-num">{{ detail.billId || '未并入账单' }}</div></div>
      </div>

      <div class="sl-modal-section">结算明细</div>
      <div class="pv-table-wrap">
        <table class="ui-table">
          <thead><tr><th>项目</th><th>数量</th><th>单价</th><th>金额</th></tr></thead>
          <tbody>
            <tr v-for="(l, i) in detail.lines || []" :key="i">
              <td>{{ l.name }}</td>
              <td class="pv-num">{{ l.qty }} {{ l.unit }}</td>
              <td class="pv-num">￥{{ amt(l.price) }}</td>
              <td class="pv-num">￥{{ amt(l.amount) }}</td>
            </tr>
            <tr v-if="!(detail.lines || []).length"><td colspan="4"><div class="pv-empty-cell">暂无结算明细</div></td></tr>
          </tbody>
        </table>
      </div>

      <div class="ui-desc" style="margin-top: 14px">
        <div class="ui-desc__item"><div class="ui-desc__label">应结</div><div class="ui-desc__value pv-num">￥{{ amt(detail.gross) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">扣减</div><div class="ui-desc__value pv-num">￥{{ amt(detail.deduct || 0) }}</div></div>
        <div class="ui-desc__item">
          <div class="ui-desc__label">代扣个税</div>
          <div class="ui-desc__value pv-num">￥{{ amt(detail.tax) }}<span class="pv-cell__sub">{{ detailTaxNote }}</span></div>
        </div>
        <div class="ui-desc__item"><div class="ui-desc__label">实付</div><div class="ui-desc__value pv-num pv-strong">￥{{ amt(detail.net) }}</div></div>
      </div>

      <div class="sl-modal-section">结算依据（验收通过记录，可回溯）</div>
      <div class="pv-table-wrap">
        <table class="ui-table">
          <thead><tr><th>报验单</th><th>验收量</th><th>凭证</th><th>验收时间</th></tr></thead>
          <tbody>
            <tr v-for="(x, i) in detail.basis || []" :key="i">
              <td class="pv-num">{{ x.order }}</td>
              <td class="pv-num">{{ x.qty }}</td>
              <td>{{ x.proof || '—' }}<span v-if="x.fileCount" class="pv-cell__sub">（{{ x.fileCount }} 个附件）</span></td>
              <td class="pv-num">{{ x.at || '—' }}</td>
            </tr>
            <tr v-if="!(detail.basis || []).length"><td colspan="4"><div class="pv-empty-cell">暂无关联记录</div></td></tr>
          </tbody>
        </table>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="detailOpen = false">关闭</button>
      </template>
    </UiModal>

    <!-- 导出结算数据 -->
    <UiModal v-model="ex.open" title="导出结算数据" size="lg">
      <div class="ui-text--tertiary" style="margin-bottom: 10px">按当前筛选结果导出，CSV 可直接用 Excel 打开</div>

      <div class="sl-modal-section" style="margin-top: 0">一、导出内容</div>
      <div class="sl-radio-group">
        <label class="sl-radio"><input v-model="ex.kind" type="radio" value="detail" @change="onExKindChange" />人员结算明细（一行一人）</label>
        <label class="sl-radio"><input v-model="ex.kind" type="radio" value="bill" @change="onExKindChange" />项目结算账单（一行一张账单）</label>
      </div>
      <div class="ui-text--tertiary" style="font-size: 12px; margin: 6px 0 12px">
        <template v-if="ex.kind === 'bill'">账单台账适合财务对账与账龄管理，共 {{ store.bills.length }} 张。</template>
        <template v-else>人员明细适合核对个人结算金额，当前筛选共 {{ filteredDetails.length }} 条；一个项目几百人时导出比翻页更实际。</template>
      </div>

      <div class="sl-modal-section">二、导出范围</div>
      <div class="sl-radio-group">
        <label v-for="o in exScopeOptions" :key="o.value" class="sl-radio">
          <input v-model="ex.scope" type="radio" :value="o.value" />{{ o.label }}
        </label>
      </div>
      <div v-if="ex.kind === 'detail' && ex.scope === 'bill'" class="pv-form-grid" style="margin-top: 12px">
        <div class="ui-field pv-span-2">
          <label class="ui-field__label">指定账单</label>
          <select v-model="ex.billId" class="ui-select">
            <option v-for="b in store.bills" :key="b.id" :value="b.id">{{ b.id }}（{{ b.period }} · {{ b.customer }} · {{ b.status }}）</option>
          </select>
          <div class="ui-text--tertiary" style="font-size: 12px; margin-top: 4px">导出该账单下全部人员明细，不受列表筛选影响</div>
        </div>
      </div>

      <div class="sl-modal-section">三、导出字段</div>
      <div class="sl-ex-groups">
        <label v-for="g in exGroups" :key="g.key" class="sl-ex-group">
          <input v-model="ex.groups[g.key]" type="checkbox" />
          <span>
            <span class="sl-ex-group__label">{{ g.label }}</span>
            <span class="sl-ex-group__desc">{{ g.desc }}</span>
          </span>
        </label>
      </div>

      <div class="sl-modal-section">四、导出格式</div>
      <div class="sl-fmt">
        <div class="sl-fmt__name">CSV（UTF-8 BOM）</div>
        <div class="sl-fmt__desc">Excel / WPS 双击即可打开，金额列为纯数字可直接求和。</div>
      </div>

      <div class="sl-ex-summary">
        <div class="sl-ex-summary__row">
          <span>将导出</span><b>{{ exSummary.rows }}</b><span>{{ ex.kind === 'bill' ? '张账单' : '条明细' }}、{{ exSummary.cols }} 列</span>
        </div>
        <div class="sl-ex-summary__row">
          <span>{{ ex.kind === 'bill' ? '客户应收合计' : '应结合计' }}</span><b>￥{{ amt(exSummary.money) }}</b>
        </div>
        <div class="sl-ex-summary__file">文件名：{{ exSummary.fileName }}</div>
      </div>

      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="ex.open = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="doExport">导出 CSV</button>
      </template>
    </UiModal>

    <UiConfirm
      v-model="voidOpen"
      title="作废结算账单"
      :text="`作废后账单不再推送结算中心，其下人员明细会回到「待结算」可重新归集。确定作废 ${voidTarget.id || ''}？`"
      ok-text="确认作废"
      danger
      @confirm="doVoid"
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
import { calcTax, revertBlockReasonOf, useFlexStore } from '@/stores/flex'
import { today } from '@/utils/bizFormat'
import { toastErr, toastOk, toastWarn } from '@/utils/toast'
import { amt, tagOf } from '../tag'

const BILL_STATUS = ['待确认', '已确认', '已推送', '已作废']
const DETAIL_STATUS = ['待结算', '已并入账单', '已作废']

const store = useFlexStore()
const tab = ref('bill')
const page = ref(1)
const size = ref(10)

function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100
}

/* ---------- 筛选 ---------- */
const billDraft = reactive({ kw: '', period: '', status: '' })
const billApplied = reactive({ kw: '', period: '', status: '' })
const detailDraft = reactive({ kw: '', project: '', status: '' })
const detailApplied = reactive({ kw: '', project: '', status: '' })

const billPeriods = computed(() => [...new Set(store.bills.map((b) => b.period))].sort().reverse())
const pendingPeriodList = computed(() =>
  [...new Set(store.details.filter((d) => d.status === '待结算').map((d) => d.period))].sort().reverse()
)

const filteredBills = computed(() =>
  store.bills
    .filter((b) => {
      if (billApplied.kw && ![b.id, b.customer, b.contract, projectName(b.project)].some((v) => String(v).includes(billApplied.kw))) return false
      if (billApplied.period && b.period !== billApplied.period) return false
      if (billApplied.status && b.status !== billApplied.status) return false
      return true
    })
    .slice()
    .sort((a, b) => (String(a.created) < String(b.created) ? 1 : String(a.created) > String(b.created) ? -1 : 0))
)
const filteredDetails = computed(() =>
  store.details
    .filter((d) => {
      if (detailApplied.kw) {
        const hay = [d.id, workerName(d.worker), d.task, d.period, siteName(d.site)].join(' ')
        if (!hay.includes(detailApplied.kw)) return false
      }
      if (detailApplied.project && d.project !== detailApplied.project) return false
      if (detailApplied.status && d.status !== detailApplied.status) return false
      return true
    })
    .slice()
    .sort((a, b) => (String(a.created) < String(b.created) ? 1 : String(a.created) > String(b.created) ? -1 : 0))
)
const billRows = computed(() => filteredBills.value.slice((page.value - 1) * size.value, page.value * size.value))
const detailRows = computed(() => filteredDetails.value.slice((page.value - 1) * size.value, page.value * size.value))
const detailFilteredActive = computed(() => !!(detailApplied.kw || detailApplied.project || detailApplied.status))

const pendingDetailCount = computed(() => store.details.filter((d) => d.status === '待结算').length)
const pendingOrderCount = computed(() => store.pendingOrders().length)
const pendingGross = computed(() => round2(store.details.filter((d) => d.status === '待结算').reduce((s, d) => s + Number(d.gross), 0)))
const totalTax = computed(() => round2(store.details.filter((d) => d.status !== '已作废').reduce((s, d) => s + Number(d.tax), 0)))

function projectName(id) {
  return store.projectById(id)?.name || id || '—'
}
function siteName(id) {
  return store.siteById(id)?.city || '—'
}
function workerName(id) {
  return store.workerById(id)?.name || id || '—'
}
function linesSummary(d) {
  return (d.lines || []).map((l) => `${l.name} ${l.qty}${l.unit} × ${amt(l.price)}`).join(' + ')
}
function sumBills(st) {
  return round2(store.bills.filter((b) => b.status === st).reduce((s, b) => s + Number(b.total), 0))
}
function billLabel(b) {
  if (!b) return ''
  if (b.status === '已推送') return `已推送·${b.settle || '待开票'}`
  return b.status
}
function billFoot(b) {
  if (b.status === '已推送') return b.invoiceNo ? `开票 ${b.invoiceNo}` : `推送 ${b.pushedAt || '—'}`
  if (b.status === '已作废') return `生成 ${b.created || '—'}`
  if (b.status === '已确认') return `确认 ${b.confirmedAt || '—'}`
  return `生成 ${b.created || '—'}`
}
function switchTab(v) {
  tab.value = v
  page.value = 1
}
function applyBill() {
  billApplied.kw = billDraft.kw.trim()
  billApplied.period = billDraft.period
  billApplied.status = billDraft.status
  page.value = 1
}
function resetBill() {
  Object.assign(billDraft, { kw: '', period: '', status: '' })
  applyBill()
}
function applyDetail() {
  detailApplied.kw = detailDraft.kw.trim()
  detailApplied.project = detailDraft.project
  detailApplied.status = detailDraft.status
  page.value = 1
}
function resetDetail() {
  Object.assign(detailDraft, { kw: '', project: '', status: '' })
  applyDetail()
}

/* ---------- 个税口径 ---------- */
function taxWayOf(w) {
  if (!w) return '劳务报酬（预扣预缴）'
  const main = store.agrees.find(
    (a) => a.worker === w.id && (a.agreeType === '劳务协议' || a.agreeType === '个体户·委托代征')
  )
  if (main) return main.agreeType === '个体户·委托代征' ? '经营所得（核定征收）' : '劳务报酬（预扣预缴）'
  return w.entityType === '个体户' ? '经营所得（核定征收）' : '劳务报酬（预扣预缴）'
}

/* ---------- 生成人员明细预览 ---------- */
const previewOpen = ref(false)
const detailPreview = computed(() => {
  const map = {}
  store.pendingOrders().forEach((o) => {
    const t = store.taskById(o.task)
    if (!t) return
    const period = String(o.acceptAt || '').slice(0, 7) || today().slice(0, 7)
    const key = `${o.worker}|${o.task}|${period}`
    if (!map[key]) map[key] = { worker: o.worker, task: o.task, period, vs: 0, vp: 0, ids: [] }
    map[key].vs += Number(o.verifyShift) || 0
    map[key].vp += Number(o.verifyPiece) || 0
    map[key].ids.push(o.id)
  })
  return Object.values(map)
    .map((g) => {
      const t = store.taskById(g.task)
      const w = store.workerById(g.worker)
      if (!t || !w) return null
      const lines = store.settleLines(t, g.vs, g.vp)
      const gross = round2(lines.reduce((s, l) => s + l.amount, 0))
      if (!gross) return null
      const taxWay = taxWayOf(w)
      const tax = calcTax(gross, taxWay)
      const rec = store.siteRec(t.site)
      return {
        ...g,
        workerName: w.name,
        entityType: w.entityType,
        post: t.post,
        qtyUnit: t.qtyUnit || '件',
        siteName: rec ? `${rec.site.city} · ${rec.site.addr}` : '—',
        gross, taxWay, tax, net: round2(gross - tax)
      }
    })
    .filter(Boolean)
})
function openDetailPreview() {
  if (!detailPreview.value.length) {
    toastWarn('没有可结算的验收通过记录')
    return
  }
  previewOpen.value = true
}
function doGenerateDetails() {
  if (!detailPreview.value.length) return
  const ids = store.generateDetails()
  previewOpen.value = false
  if (!ids.length) return toastWarn('没有生成人员明细')
  toastOk(`已生成 ${ids.length} 张人员结算明细（待结算）`)
}

/* ---------- 生成项目账单 ---------- */
const genBill = reactive({ open: false, period: '' })
function spanOfDetails(list) {
  const dates = list
    .map((d) => String(d.periodText || ''))
    .filter((x) => x.includes('~'))
    .map((x) => x.split('~').map((v) => v.trim()))
  const starts = dates.map((x) => x[0]).filter(Boolean).sort()
  const ends = dates.map((x) => x[1]).filter(Boolean).sort()
  return { start: starts[0] || '', end: ends[ends.length - 1] || '' }
}
function monthsOf(p) {
  if (!p?.start || !p?.end) return 1
  const a = String(p.start).split('-')
  const b = String(p.end).split('-')
  const n = (Number(b[0]) - Number(a[0])) * 12 + (Number(b[1]) - Number(a[1])) + 1
  return n > 0 ? n : 1
}
const genAllGroups = computed(() => {
  if (!genBill.open || !genBill.period) return []
  return store.billGroups(genBill.period).map((g) => {
    const p = store.projectById(g.project)
    const plan = store.planById(p?.planId)
    const labor = round2(g.list.reduce((s, d) => s + Number(d.gross), 0))
    const headcount = new Set(g.list.map((d) => d.worker)).size
    return {
      ...g,
      p,
      plan,
      labor,
      headcount,
      span: spanOfDetails(g.list),
      calc: store.planFeeOf(p?.planId, { project: p, labor, headcount })
    }
  })
})
const genAvailable = computed(() => genAllGroups.value.filter((g) => !g.blocked))
const genBlocked = computed(() => genAllGroups.value.filter((g) => g.blocked))
const genPkgCards = computed(() =>
  genAvailable.value
    .filter((g) => g.plan?.priceMode === '综合报价')
    .map((g) => {
      const total = Number(g.plan.packagePrice) || 0
      const used = round2(store.billsOfProject(g.project).reduce((s, b) => s + Number(b.serviceFee || 0), 0))
      const amount = g.calc.amount
      const left = round2(total - used - amount)
      const cycleText = g.plan.cycle === '每月' ? `按 ${monthsOf(g.p)} 期均摊` : '一次收取'
      const tail = g.plan.cycle === '每月'
        ? (left <= 0 ? '本期已把总价收完，后续账期不再计提服务费。' : '末期按「总价 − 已出」收口。')
        : '本方案为一次全收，后续账期不再计提。'
      return { project: g.project, name: g.p?.name || g.project, total, used, amount, left, cycleText, tail }
    })
)
const genOnceWarns = computed(() =>
  genAvailable.value
    .filter((g) => g.plan?.priceMode === '综合报价' && g.plan.cycle !== '每月')
    .map((g) => {
      const total = round2(g.labor + g.calc.amount)
      const ratio = total ? ((g.calc.amount / total) * 100).toFixed(1) : '0.0'
      return { project: g.project, name: g.p?.name || g.project, ratio: Number(ratio) }
    })
    .filter((x) => x.ratio >= 40)
)
function openGenerateBill() {
  if (!pendingPeriodList.value.length) {
    toastWarn('没有待结算的人员明细')
    return
  }
  genBill.period = pendingPeriodList.value[0]
  genBill.open = true
}
function doGenerateBills() {
  if (!genAvailable.value.length) return
  const ids = store.generateBills(genBill.period)
  genBill.open = false
  if (!ids.length) return toastWarn('没有生成新的账单')
  toastOk(`已生成 ${ids.length} 张项目结算账单（待确认）`)
}

/* ---------- 账单动作 ---------- */
const confirmOpen = ref(false)
const confirmTarget = ref({})
function openConfirm(b) {
  if (b.status !== '待确认') return toastWarn('当前状态不可确认')
  confirmTarget.value = b
  confirmOpen.value = true
}
function doConfirm() {
  store.confirmBill(confirmTarget.value.id)
  confirmOpen.value = false
  toastOk('账单已确认，可推送结算单')
}

const pushOpen = ref(false)
const pushTarget = ref({})
function openPush(b) {
  if (b.status !== '已确认') return toastWarn('只有已确认的账单可以推送，请先确认')
  const dup = store.bills.find((x) => x.id !== b.id && x.project === b.project && x.period === b.period && x.status === '已推送')
  if (dup) return toastErr(`本项目 ${b.period} 已推送结算单 ${dup.id}，同项目同账期只出一张。请撤回原单改数重推，或先把新明细并入原单`)
  pushTarget.value = b
  pushOpen.value = true
}
function doPush() {
  const r = store.pushBill(pushTarget.value.id)
  if (!r.ok) return toastErr(r.reason || '推送失败')
  const id = pushTarget.value.id
  pushOpen.value = false
  toastOk(`已推送结算单 ${id}，拆为 2 条明细（项目费用 + 服务费）`)
}

const recalcOpen = ref(false)
const recalcTarget = ref({})
const recalcPreview = computed(() => {
  const b = recalcTarget.value
  if (!b?.id) return null
  const p = store.projectById(b.project)
  const pool = store.details.filter((d) => d.status === '待结算' && d.project === b.project && d.period === b.period)
  const add = round2(pool.reduce((s, d) => s + Number(d.gross), 0))
  const wk = new Set(store.details.filter((d) => d.billId === b.id).map((d) => d.worker))
  pool.forEach((d) => wk.add(d.worker))
  const newLabor = round2(Number(b.labor) + add)
  const newHead = wk.size
  const calc = store.planFeeOf(b.planId || p?.planId, { project: p, labor: newLabor, headcount: newHead, excludeId: b.id })
  const newFee = calc.amount
  return { pool, add, newLabor, newHead, newFee, newTotal: round2(newLabor + newFee), text: calc.text }
})
function openRecalc(b) {
  if (b.status !== '已确认') return toastWarn('只有已确认状态可以重算')
  recalcTarget.value = b
  recalcOpen.value = true
}
function doRecalc() {
  const r = store.recalcBill(recalcTarget.value.id)
  if (!r.ok) return toastWarn(r.reason || '重算失败')
  recalcOpen.value = false
  toastOk(`已并入 ${r.added} 条明细，客户应收重算为 ￥${amt(r.after.total)}`)
}

const revertOpen = ref(false)
const revertTarget = ref({})
function openRevert(b) {
  const why = revertBlockReasonOf(b.settle)
  if (why) return toastWarn(why)
  revertTarget.value = b
  revertOpen.value = true
}
function doRevert() {
  const r = store.revertBill(revertTarget.value.id)
  if (!r.ok) return toastWarn(r.reason || '撤回失败')
  const id = revertTarget.value.id
  revertOpen.value = false
  toastOk(`已撤回结算单，退回「已确认」，单据号沿用 ${id}`)
}

const voidOpen = ref(false)
const voidTarget = ref({})
function askVoid(b) {
  if (b.status === '已推送') return toastWarn('已推送的账单不能作废，请先撤回结算单')
  if (b.status === '已作废') return toastWarn('账单已作废')
  voidTarget.value = b
  voidOpen.value = true
}
function doVoid() {
  const r = store.voidBill(voidTarget.value.id)
  if (!r.ok) return toastErr(r.reason || '当前状态不能作废')
  toastOk('账单已作废，明细已回到待结算')
}

/* ---------- 账单明细弹窗 ---------- */
const bill = ref({})
const billOpen = ref(false)
const billDetails = computed(() => (bill.value.id ? store.details.filter((d) => d.billId === bill.value.id) : []))
const billPlan = computed(() => {
  if (!bill.value.id) return null
  return store.planById(bill.value.planId) || store.planById(store.projectById(bill.value.project)?.planId)
})
const billPkg = computed(() => {
  const pl = billPlan.value
  if (!pl || pl.priceMode !== '综合报价') return null
  const total = Number(pl.packagePrice) || 0
  const used = round2(store.billsOfProject(bill.value.project).reduce((s, b) => s + Number(b.serviceFee || 0), 0))
  const left = round2(total - used)
  const cycleText = pl.cycle === '每月' ? `按 ${monthsOf(store.projectById(bill.value.project))} 期均摊` : '一次收取'
  return { total, used, left, cycleText }
})
const billRevertWhy = computed(() => (bill.value.status === '已推送' ? revertBlockReasonOf(bill.value.settle) : ''))
function openBill(b) {
  bill.value = b
  billOpen.value = true
}
function confirmFromBill() {
  const b = bill.value
  billOpen.value = false
  openConfirm(b)
}
function pushFromBill() {
  const b = bill.value
  billOpen.value = false
  openPush(b)
}
function recalcFromBill() {
  const b = bill.value
  billOpen.value = false
  openRecalc(b)
}
function revertFromBill() {
  const b = bill.value
  billOpen.value = false
  openRevert(b)
}

/* ---------- 人员明细弹窗 ---------- */
const detail = ref({})
const detailOpen = ref(false)
const detailTaxNote = computed(() => (detail.value.id ? store.taxNote(detail.value.gross, detail.value.taxWay) : ''))
function openDetail(d) {
  detail.value = d
  detailOpen.value = true
}
function doVoidDetail(d) {
  const r = store.voidDetail(d.id)
  if (!r.ok) return toastWarn(r.reason || '无法作废')
  toastOk('明细已作废，对应验收记录回到可结算池')
}

/* ---------- 导出 ---------- */
const EX_GROUPS_DETAIL = [
  { key: 'base', label: '明细基础', desc: '明细号 · 账期 · 计费期间 · 状态 · 生成信息' },
  { key: 'worker', label: '零工信息', desc: '编号 · 姓名 · 主体类型 · 证件号 · 手机 · 城市' },
  { key: 'org', label: '项目与点位', desc: '项目 · 客户 · 合同 · 方案 · 点位 · 岗位 · 任务包' },
  { key: 'amount', label: '结算金额', desc: '应结 · 扣减 · 代扣个税 · 实付' },
  { key: 'tax', label: '个税与构成', desc: '个税口径 · 个税说明 · 应结构成 · 验收/计价单位' },
  { key: 'basis', label: '归集依据', desc: '所属账单 · 验收来源 · 验收量 · 凭证 · 附件数' }
]
const EX_GROUPS_BILL = [
  { key: 'base', label: '账单与账期', desc: '账单号 · 账期 · 生成时间' },
  { key: 'org', label: '项目与客户', desc: '项目 · 客户 · 合同 · 方案' },
  { key: 'rate', label: '计价与税率', desc: '计价方式 · 服务费口径 · 增值税率' },
  { key: 'amount', label: '金额', desc: '人员报酬 · 服务费 · 应收 · 人员成本' },
  { key: 'state', label: '状态与推送', desc: '状态 · 明细条数 · 人数 · 个税 · 结算单号 · 结算进度' }
]
const EX_COLS_DETAIL = [
  { g: 'base', h: '明细号', v: (d) => d.id },
  { g: 'base', h: '账期', v: (d) => d.period },
  { g: 'base', h: '计费期间', v: (d) => d.periodText },
  { g: 'base', h: '状态', v: (d) => d.status },
  { g: 'base', h: '生成时间', v: (d) => d.created },
  { g: 'base', h: '生成人', v: (d) => d.creator },
  { g: 'worker', h: '零工编号', v: (d) => d.worker },
  { g: 'worker', h: '零工姓名', v: (d) => store.workerById(d.worker)?.name || '' },
  { g: 'worker', h: '主体类型', v: (d) => store.workerById(d.worker)?.entityType || '' },
  { g: 'worker', h: '证件号', v: (d) => store.workerById(d.worker)?.idNo || '' },
  { g: 'worker', h: '手机', v: (d) => store.workerById(d.worker)?.phone || '' },
  { g: 'worker', h: '零工所在城市', v: (d) => store.workerById(d.worker)?.city || '' },
  { g: 'org', h: '项目编号', v: (d) => d.project },
  { g: 'org', h: '项目名称', v: (d) => store.projectById(d.project)?.name || '' },
  { g: 'org', h: '客户', v: (d) => store.projectById(d.project)?.customer || '' },
  { g: 'org', h: '合同号', v: (d) => store.projectById(d.project)?.contract || '' },
  { g: 'org', h: '服务方案', v: (d) => store.projectById(d.project)?.planId || '' },
  { g: 'org', h: '点位', v: (d) => siteName(d.site) },
  { g: 'org', h: '岗位', v: (d) => store.taskById(d.task)?.post || '' },
  { g: 'org', h: '任务包', v: (d) => d.task },
  { g: 'amount', h: '应结(元)', n: true, v: (d) => d.gross },
  { g: 'amount', h: '扣减(元)', n: true, v: (d) => d.deduct },
  { g: 'amount', h: '代扣个税(元)', n: true, v: (d) => d.tax },
  { g: 'amount', h: '实付(元)', n: true, v: (d) => d.net },
  { g: 'tax', h: '个税口径', v: (d) => d.taxWay },
  { g: 'tax', h: '个税说明', v: (d) => store.taxNote(d.gross, d.taxWay) },
  { g: 'tax', h: '应结构成', v: (d) => (d.lines || []).map((l) => `${l.name} ${l.qty}${l.unit}×${l.price}`).join(' + ') },
  { g: 'tax', h: '验收单位', v: (d) => store.taskById(d.task)?.acceptUnit || '' },
  { g: 'tax', h: '计价单位', v: (d) => store.taskById(d.task)?.priceUnit || '' },
  { g: 'basis', h: '所属账单', v: (d) => d.billId || '未归集' },
  { g: 'basis', h: '验收来源单号', v: (d) => (d.basis || []).map((b) => b.order).join(' / ') },
  { g: 'basis', h: '验收量', v: (d) => (d.basis || []).map((b) => b.qty).join(' / ') },
  { g: 'basis', h: '凭证说明', v: (d) => (d.basis || []).map((b) => b.proof || '').join(' / ') },
  {
    g: 'basis', h: '凭证附件数', n: true,
    v: (d) => (d.basis || []).reduce((s, b) => {
      if (typeof b.fileCount === 'number') return s + b.fileCount
      return s + (store.orderById(b.order)?.files?.length || 0)
    }, 0)
  }
]
const EX_COLS_BILL = [
  { g: 'base', h: '账单号', v: (b) => b.id },
  { g: 'base', h: '账期', v: (b) => b.period },
  { g: 'base', h: '生成时间', v: (b) => b.created },
  { g: 'org', h: '项目编号', v: (b) => b.project },
  { g: 'org', h: '项目名称', v: (b) => store.projectById(b.project)?.name || '' },
  { g: 'org', h: '客户', v: (b) => b.customer },
  { g: 'org', h: '合同号', v: (b) => b.contract },
  { g: 'org', h: '服务方案', v: (b) => b.planId },
  { g: 'rate', h: '计价方式', v: (b) => b.planMode || '' },
  { g: 'rate', h: '服务费口径', v: (b) => b.feeText || '' },
  { g: 'rate', h: '税率(%)', n: true, v: (b) => b.taxRate },
  { g: 'amount', h: '人员报酬(元)', n: true, v: (b) => b.labor },
  { g: 'amount', h: '服务费(元)', n: true, v: (b) => b.serviceFee },
  { g: 'amount', h: '客户应收(元)', n: true, v: (b) => b.total },
  { g: 'amount', h: '人员成本(元)', n: true, v: (b) => b.costTotal ?? b.labor },
  { g: 'state', h: '状态', v: (b) => b.status },
  { g: 'state', h: '明细条数', n: true, v: (b) => b.detailCount },
  { g: 'state', h: '人数', n: true, v: (b) => b.headcount },
  { g: 'state', h: '代扣个税合计(元)', n: true, v: (b) => b.taxSum },
  { g: 'state', h: '结算单号', v: (b) => b.settleNo || '' },
  { g: 'state', h: '结算进度', v: (b) => (b.status === '已推送' ? (b.settle || '待开票') : '') },
  { g: 'state', h: '推送时间', v: (b) => b.pushedAt || '' }
]
const ex = reactive({ open: false, kind: 'bill', scope: 'filter', billId: '', groups: {} })
const exGroups = computed(() => (ex.kind === 'bill' ? EX_GROUPS_BILL : EX_GROUPS_DETAIL))
function defaultExGroups(kind) {
  const g = {}
  ;(kind === 'bill' ? EX_GROUPS_BILL : EX_GROUPS_DETAIL).forEach((x) => (g[x.key] = true))
  return g
}
function openExport() {
  ex.kind = tab.value === 'detail' ? 'detail' : 'bill'
  ex.scope = 'filter'
  ex.billId = store.bills[0]?.id || ''
  ex.groups = defaultExGroups(ex.kind)
  ex.open = true
}
function onExKindChange() {
  ex.scope = 'filter'
  ex.groups = defaultExGroups(ex.kind)
}
const exScopeOptions = computed(() => {
  if (ex.kind === 'bill') {
    return [
      { value: 'filter', label: `当前筛选结果（${filteredBills.value.length} 张）` },
      { value: 'page', label: `仅当前页（${billRows.value.length} 张）` }
    ]
  }
  return [
    { value: 'filter', label: `当前筛选结果（${filteredDetails.value.length} 条）` },
    { value: 'page', label: `仅当前页（${detailRows.value.length} 条）` },
    { value: 'bill', label: '指定账单（不受上方筛选影响）' }
  ]
})
const exRows = computed(() => {
  if (ex.kind === 'bill') {
    return ex.scope === 'page' ? billRows.value.slice() : filteredBills.value.slice()
  }
  if (ex.scope === 'bill' && ex.billId) {
    return store.details
      .filter((d) => d.billId === ex.billId)
      .slice()
      .sort((a, b) => (String(a.created) < String(b.created) ? 1 : String(a.created) > String(b.created) ? -1 : 0))
  }
  return ex.scope === 'page' ? detailRows.value.slice() : filteredDetails.value.slice()
})
const exCols = computed(() => (ex.kind === 'bill' ? EX_COLS_BILL : EX_COLS_DETAIL).filter((c) => ex.groups[c.g] !== false))
function exStamp() {
  const d = new Date()
  const p = (n) => (n < 10 ? '0' : '') + n
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}`
}
const exSummary = computed(() => {
  const rows = exRows.value
  const cols = exCols.value
  let sum = 0
  if (ex.kind === 'bill') rows.forEach((b) => (sum += Number(b.total || 0)))
  else rows.forEach((d) => (sum += Number(d.gross || 0)))
  const fileName = `${ex.kind === 'bill' ? '灵活用工_项目结算账单_' : '灵活用工_人员结算明细_'}${exStamp()}.csv`
  return { rows: rows.length, cols: cols.length, money: round2(sum), fileName }
})
function csvCell(v) {
  const s = v == null ? '' : String(v)
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}
function csvText(cols, rows) {
  const out = [cols.map((c) => csvCell(c.h)).join(',')]
  rows.forEach((r) => {
    out.push(
      cols
        .map((c) => {
          const v = c.v(r)
          if (c.n && v !== '' && v != null && !isNaN(Number(v))) return Number(v).toFixed(2)
          return csvCell(v)
        })
        .join(',')
    )
  })
  return '﻿' + out.join('\r\n')
}
function downloadFile(name, text) {
  const blob = new Blob([text], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  setTimeout(() => {
    if (a.parentNode) a.parentNode.removeChild(a)
    URL.revokeObjectURL(url)
  }, 200)
}
function exRun(kind, rows, cols, prefix) {
  downloadFile(prefix + exStamp() + '.csv', csvText(cols, rows))
  const sum = round2(rows.reduce((s, r) => s + Number(kind === 'bill' ? r.total : r.gross), 0))
  toastOk(`已导出 ${rows.length} ${kind === 'bill' ? '张账单' : '条明细'}、${cols.length} 列（累计 ￥${amt(sum)}）`)
}
function doExport() {
  if (!exCols.value.length) return toastWarn('至少勾选一组导出字段')
  if (!exRows.value.length) return toastWarn('当前范围内没有可导出的数据')
  const kind = ex.kind
  const rows = exRows.value.slice()
  const cols = exCols.value.slice()
  ex.open = false
  exRun(kind, rows, cols, kind === 'bill' ? '灵活用工_项目结算账单_' : '灵活用工_人员结算明细_')
}
function exportBillDetail(billId) {
  const rows = store.details
    .filter((d) => d.billId === billId)
    .slice()
    .sort((a, b) => (String(a.created) < String(b.created) ? 1 : String(a.created) > String(b.created) ? -1 : 0))
  if (!rows.length) return toastWarn('该账单下暂无人员明细')
  billOpen.value = false
  exRun('detail', rows, EX_COLS_DETAIL, `灵活用工_账单明细_${billId}_`)
}
</script>

<style scoped>
.pv-sum--5 {
  grid-template-columns: repeat(5, minmax(0, 1fr));
}
@media (max-width: 1100px) {
  .pv-sum--5 {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
.ui-tabs {
  display: flex;
  gap: 4px;
  border-bottom: 1px solid var(--color-border-2);
}
.sl-ops .ui-btn--link { padding: 0; }
.sl-ops .ui-btn--link:disabled { color: var(--muted-foreground); opacity: .45; cursor: not-allowed; }
.sl-danger { color: var(--palette-error-6); }
.sl-lines { max-width: 220px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sl-modal-section {
  font-size: 13px;
  font-weight: 600;
  margin: 16px 0 10px;
  padding-left: 8px;
  border-left: 3px solid var(--primary);
}
.sl-pkg-card {
  margin-top: 12px;
  padding: 12px 14px;
  border: 1px solid var(--card-border);
  border-radius: var(--radius);
}
.sl-pkg-card__title { font-weight: 600; margin-bottom: 10px; }
.sl-radio-group { display: flex; flex-wrap: wrap; gap: 8px 20px; }
.sl-radio { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; cursor: pointer; }
.sl-ex-groups {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px 12px;
}
.sl-ex-group {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 8px 10px;
  border: 1px solid var(--card-border);
  border-radius: var(--radius);
  cursor: pointer;
}
.sl-ex-group input { margin-top: 3px; }
.sl-ex-group__label { display: block; font-size: 13px; font-weight: 600; }
.sl-ex-group__desc { display: block; font-size: 12px; color: var(--muted-foreground); margin-top: 2px; }
.sl-fmt {
  padding: 10px 12px;
  border: 1px solid var(--card-border);
  border-radius: var(--radius);
}
.sl-fmt__name { font-weight: 600; font-size: 13px; }
.sl-fmt__desc { font-size: 12px; color: var(--muted-foreground); margin-top: 2px; }
.sl-ex-summary {
  margin-top: 14px;
  padding: 10px 12px;
  border-radius: var(--radius);
  background: var(--accent);
  font-size: 13px;
  line-height: 1.9;
}
.sl-ex-summary__row { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.sl-ex-summary__file { font-size: 12px; color: var(--muted-foreground); word-break: break-all; }
</style>
