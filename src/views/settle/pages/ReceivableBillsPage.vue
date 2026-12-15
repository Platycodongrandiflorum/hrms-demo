<template>
  <div>
    <!-- ==================== 自营客户整页详情 ==================== -->
    <template v-if="selfDetail">
      <PageHead :title="`${selfDetail.account.customer} · ${selfDetail.account.plan}`">
        <button type="button" class="ui-btn ui-btn--default" @click="closeSelfDetail">‹ 返回列表</button>
      </PageHead>

      <div class="ui-card">
        <div class="card-head">
          <div class="card-head__title">基本信息</div>
          <div class="card-head__extra">方案与合同由主数据带出，账单类型按来源自动判定</div>
        </div>
        <div class="ui-card__body">
          <div class="ui-desc">
            <div class="ui-desc__item"><div class="ui-desc__label">公司名称</div><div class="ui-desc__value">{{ selfDetail.account.customer }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">业务类型</div><div class="ui-desc__value">{{ selfDetail.account.biz }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">合同编号</div><div class="ui-desc__value pv-num">{{ selfDetail.account.contract }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">服务方案名称</div><div class="ui-desc__value">{{ selfDetail.account.plan }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">账单年月</div><div class="ui-desc__value pv-num">{{ selfDetail.month }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">账单类型</div><div class="ui-desc__value">{{ selfTypeText }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">账单张数</div><div class="ui-desc__value pv-num">{{ selfDetail.bills.length }} 张</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">账单合计</div><div class="ui-desc__value pv-num pv-strong">{{ money(selfDetail.amount) }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">开票主体</div><div class="ui-desc__value">{{ selfDetail.account.entity }}</div></div>
          </div>
        </div>
      </div>

      <div v-for="seg in SEGS" :key="seg.key" class="ui-card seg-card">
        <div class="card-head">
          <div class="card-head__title">{{ seg.title }}（{{ segAll(seg.key).length }} 张 · {{ money(segAmount(seg.key)) }}）</div>
          <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="openSelfUpload(seg.key)">上传账单</button>
        </div>
        <template v-if="segAll(seg.key).length">
          <div class="pv-table-wrap">
            <table class="ui-table">
              <thead>
                <tr>
                  <th>账单号</th><th>来源</th><th>业务单据号</th><th>账单类型</th>
                  <th class="pv-num">金额</th><th>状态</th><th style="width: 120px">操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="b in segPageRows(seg.key)" :key="b.id">
                  <td><button type="button" class="ui-btn ui-btn--link pv-num" @click="openBillDetail(b)">{{ b.id }}</button></td>
                  <td>{{ b.source }}</td>
                  <td class="pv-num">{{ b.bizNo || '—' }}</td>
                  <td><UiTag :text="billTypeText(b)" :type="b.source === '手工上传' ? 'outline' : 'primary'" /></td>
                  <td class="pv-num" :class="{ 'is-negative': b.amount < 0 }">{{ money(b.amount) }}</td>
                  <td><UiTag :text="b.status" :type="statusType(b.status)" /></td>
                  <td>
                    <div class="pv-ops">
                      <button type="button" class="ui-btn ui-btn--link" @click="openBillDetail(b)">明细</button>
                      <button
                        type="button"
                        class="ui-btn ui-btn--link link-danger"
                        :disabled="b.status !== '待组合'"
                        :title="b.status !== '待组合' ? '只有待组合账单可以删除' : ''"
                        @click="askRemoveBill(b)"
                      >删除</button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <UiPager v-model:page="segPages[seg.key]" v-model:size="segSizes[seg.key]" :total="segAll(seg.key).length" />
        </template>
        <div v-else class="seg-empty">
          <div>这一段还没有账单</div>
          <div class="pv-cell__sub">点右上「上传账单」补录，或回业务模块生成</div>
        </div>
      </div>

      <div class="ui-alert ui-alert--info" style="margin-top: 12px">
        自营方案没有供应商，所以三段只做「上传 / 明细 / 删除」：上传按本模块的费用类型落段，删除只对「待组合」有效，业务模块推来的单删后会同步回退为「已确认·未推送」。
      </div>
    </template>

    <!-- ==================== 实收账单列表 ==================== -->
    <template v-else>
      <PageHead title="实收账单">
        <template v-if="tab !== 'self'">
          <button type="button" class="ui-btn ui-btn--default" @click="exportBills">导出明细</button>
          <button type="button" class="ui-btn ui-btn--primary" @click="openUpload">上传账单</button>
        </template>
      </PageHead>

      <div class="ui-steps step-bar">
        <div
          v-for="(s, i) in STEPS"
          :key="s"
          class="ui-steps__item"
          :class="stepClass(i)"
          @click="goStep(i)"
        >
          <span class="ui-steps__idx">{{ i < stepCur ? '✓' : i + 1 }}</span>
          <span>{{ s }}</span>
          <span v-if="i < STEPS.length - 1" class="ui-steps__line step-line"></span>
        </div>
      </div>

      <div class="ui-card">
        <div class="ui-card__body" style="padding-bottom: 0">
          <div class="ui-tabs">
            <button type="button" class="ui-tabs__tab" :aria-selected="tab === 'self' ? 'true' : 'false'" @click="switchTab('self')">
              自营客户<span class="tab-num">{{ selfRowsAll.length }}</span>
            </button>
            <button type="button" class="ui-tabs__tab" :aria-selected="tab === 'pending' ? 'true' : 'false'" @click="switchTab('pending')">
              待组合账单<span class="tab-num">{{ pendingAll.length }}</span>
            </button>
            <button type="button" class="ui-tabs__tab" :aria-selected="tab === 'batch' ? 'true' : 'false'" @click="switchTab('batch')">
              组合单<span class="tab-num">{{ openBatchCount }}</span>
            </button>
          </div>
        </div>

        <!-- 自营客户 -->
        <template v-if="tab === 'self'">
          <div class="ui-card__body" style="padding-bottom: var(--space-md)">
            <div class="pv-toolbar">
              <div class="pv-filters">
                <div class="pv-filter">
                  <span class="pv-filter__label">公司 / 方案 / 合同号</span>
                  <input v-model="selfDraft.kw" class="ui-input pv-filter__ctrl" placeholder="输入关键词" @keyup.enter="applySelf" />
                </div>
                <div class="pv-filter">
                  <span class="pv-filter__label">账单年月</span>
                  <select v-model="selfDraft.month" class="ui-select pv-filter__ctrl" @change="applySelf">
                    <option value="">全部</option>
                    <option v-for="m in MONTHS" :key="m" :value="m">{{ m }}</option>
                  </select>
                </div>
                <div class="pv-filter">
                  <span class="pv-filter__label">业务类型</span>
                  <select v-model="selfDraft.biz" class="ui-select pv-filter__ctrl" @change="applySelf">
                    <option value="">全部</option>
                    <option v-for="b in BIZ_LIST" :key="b" :value="b">{{ b }}</option>
                  </select>
                </div>
                <button type="button" class="ui-btn ui-btn--primary" @click="applySelf">查询</button>
                <button type="button" class="ui-btn ui-btn--soft" @click="resetSelf">重置</button>
              </div>
            </div>
          </div>
          <div class="table-meta">
            <span class="table-meta__title">自营客户（{{ selfFiltered.length }}）</span>
            <span class="table-meta__extra">按服务方案列出：一行 = 一个方案 × 一个账单年月，同一客户多方案分行</span>
          </div>
          <div class="pv-table-wrap">
            <table class="ui-table ui-table--wide">
              <thead><tr><th>公司名称</th><th>服务方案名称</th><th>业务类型</th><th>合同编号</th><th>账单年月</th><th style="width: 90px">操作</th></tr></thead>
              <tbody>
                <tr v-for="r in selfPageRows" :key="`${r.accountId}-${r.month}`">
                  <td>
                    <div class="pv-cell">
                      <div class="pv-cell__main pv-strong">{{ r.account.customer }}</div>
                      <div class="pv-cell__sub">{{ r.account.no }}</div>
                    </div>
                  </td>
                  <td>
                    <div class="pv-cell">
                      <div class="pv-cell__main">{{ r.account.plan }}</div>
                      <div class="pv-cell__sub">{{ r.account.city }}</div>
                    </div>
                  </td>
                  <td>{{ r.account.biz }}</td>
                  <td class="pv-num">{{ r.account.contract }}</td>
                  <td class="pv-num">
                    {{ r.month }}
                    <div class="pv-cell__sub">{{ r.bills.length }} 张 · {{ money(r.amount) }}</div>
                  </td>
                  <td><button type="button" class="ui-btn ui-btn--link" @click="openSelfDetail(r)">详情</button></td>
                </tr>
                <tr v-if="!selfPageRows.length"><td colspan="6"><div class="pv-empty-cell">没有符合条件的自营服务方案</div></td></tr>
              </tbody>
            </table>
          </div>
          <UiPager v-model:page="selfPage" v-model:size="selfSize" :total="selfFiltered.length" />
        </template>

        <!-- 待组合账单 -->
        <template v-else-if="tab === 'pending'">
          <div class="ui-card__body" style="padding-bottom: var(--space-md)">
            <div class="pv-toolbar">
              <div class="pv-filters">
                <div class="pv-filter">
                  <span class="pv-filter__label">客户 / 账单号 / 业务单据号</span>
                  <input v-model="pendingDraft.kw" class="ui-input pv-filter__ctrl" placeholder="输入关键词" @keyup.enter="applyPending" />
                </div>
                <div class="pv-filter">
                  <span class="pv-filter__label">账期</span>
                  <select v-model="pendingDraft.month" class="ui-select pv-filter__ctrl" @change="applyPending">
                    <option value="">全部</option>
                    <option v-for="m in MONTHS" :key="m" :value="m">{{ m }}</option>
                  </select>
                </div>
                <div class="pv-filter">
                  <span class="pv-filter__label">来源模块</span>
                  <select v-model="pendingDraft.source" class="ui-select pv-filter__ctrl" @change="applyPending">
                    <option value="">全部</option>
                    <option v-for="s in SOURCES" :key="s" :value="s">{{ s }}</option>
                  </select>
                </div>
                <div class="pv-filter">
                  <span class="pv-filter__label">费用类型</span>
                  <select v-model="pendingDraft.feeType" class="ui-select pv-filter__ctrl" @change="applyPending">
                    <option value="">全部</option>
                    <option v-for="f in FEE_TYPES" :key="f" :value="f">{{ f }}</option>
                  </select>
                </div>
                <button type="button" class="ui-btn ui-btn--primary" @click="applyPending">查询</button>
                <button type="button" class="ui-btn ui-btn--soft" @click="resetPending">重置</button>
              </div>
            </div>
          </div>
          <div class="table-meta">
            <span class="table-meta__title">待组合账单（{{ pendingFiltered.length }}）</span>
            <span class="table-meta__extra">同一客户、同一账期的账单才能组合；不同开票项目会拆票</span>
          </div>
          <div class="pv-table-wrap">
            <table class="ui-table ui-table--wide">
              <thead>
                <tr>
                  <th style="width: 44px"><input type="checkbox" class="row-check" :checked="allChecked" aria-label="全选待组合账单" @change="toggleAll" /></th>
                  <th>账单号 / 来源</th><th>客户 / 服务方案</th><th>账期</th><th>费用类型</th>
                  <th class="pv-num">金额</th><th>状态</th><th style="width: 120px">操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="b in pendingPageRows" :key="b.id">
                  <td><input v-model="selected" type="checkbox" class="row-check" :value="b.id" /></td>
                  <td>
                    <button type="button" class="ui-btn ui-btn--link pv-num" @click="openBillDetail(b)">{{ b.id }}</button>
                    <div class="pv-cell__sub">{{ b.source }} · {{ b.bizNo || '—' }}</div>
                  </td>
                  <td>
                    <div class="pv-cell">
                      <div class="pv-cell__main pv-strong">{{ accountOf(b).customer }}</div>
                      <div class="pv-cell__sub">{{ accountOf(b).plan }}</div>
                    </div>
                  </td>
                  <td class="pv-num">
                    {{ b.month }}
                    <div v-if="b.amount < 0" class="pv-cell__sub is-negative">红字 · 需单独开红字票</div>
                    <div v-else-if="b.periodStart" class="pv-cell__sub">计费期间 {{ b.periodStart }} ~ {{ b.periodEnd }}</div>
                  </td>
                  <td>
                    <UiTag :text="b.feeType" :type="feeTypeColor(b.feeType)" />
                    <div class="pv-cell__sub">{{ b.lines[0]?.item }}</div>
                  </td>
                  <td class="pv-num" :class="{ 'is-negative': b.amount < 0 }">{{ money(b.amount) }}</td>
                  <td><UiTag text="待组合" type="warning" /></td>
                  <td>
                    <div class="pv-ops">
                      <button type="button" class="ui-btn ui-btn--link" @click="openBillDetail(b)">明细</button>
                      <button type="button" class="ui-btn ui-btn--link link-danger" @click="askRemoveBill(b)">删除</button>
                    </div>
                  </td>
                </tr>
                <tr v-if="!pendingPageRows.length"><td colspan="8"><div class="pv-empty-cell">没有待组合的账单</div></td></tr>
              </tbody>
            </table>
          </div>
          <UiPager v-model:page="pendingPage" v-model:size="pendingSize" :total="pendingFiltered.length" />

          <div class="settle-bulkbar">
            <div class="settle-bulkbar__info">
              已选 <b>{{ selectedBills.length }}</b> 条 ·
              <template v-for="(f, i) in selectedByFee" :key="f.t">
                {{ i ? ' · ' : '' }}{{ f.t }} <b>{{ money(f.v) }}</b>
              </template>
              · 合计 <b>{{ money(selectedTotal) }}</b>
              <span v-if="selectedGroups.length > 1" class="muted">（含 {{ selectedGroups.length }} 种开票项目，开票时将拆为 {{ selectedGroups.length }} 张发票）</span>
            </div>
            <div class="settle-bulkbar__actions">
              <button type="button" class="ui-btn ui-btn--default" :disabled="!selected.length" @click="selected = []">清空</button>
              <button type="button" class="ui-btn ui-btn--primary" :disabled="!selected.length" @click="openCombine">组合账单</button>
            </div>
          </div>
        </template>

        <!-- 组合单 -->
        <template v-else>
          <div class="ui-card__body" style="padding-bottom: var(--space-md)">
            <div class="pv-toolbar">
              <div class="pv-filters">
                <div class="pv-filter">
                  <span class="pv-filter__label">组合单号 / 客户 / 发票号</span>
                  <input v-model="batchDraft.kw" class="ui-input pv-filter__ctrl" placeholder="输入关键词" @keyup.enter="applyBatch" />
                </div>
                <div class="pv-filter">
                  <span class="pv-filter__label">账期</span>
                  <select v-model="batchDraft.month" class="ui-select pv-filter__ctrl" @change="applyBatch">
                    <option value="">全部</option>
                    <option v-for="m in MONTHS" :key="m" :value="m">{{ m }}</option>
                  </select>
                </div>
                <div class="pv-filter">
                  <span class="pv-filter__label">状态</span>
                  <select v-model="batchDraft.status" class="ui-select pv-filter__ctrl" @change="applyBatch">
                    <option value="">全部</option>
                    <option value="待开票">待开票</option>
                    <option value="已发起开票">已发起开票</option>
                    <option value="已开票">已开票</option>
                    <option value="已回款">已回款</option>
                  </select>
                </div>
                <button type="button" class="ui-btn ui-btn--primary" @click="applyBatch">查询</button>
                <button type="button" class="ui-btn ui-btn--soft" @click="resetBatch">重置</button>
              </div>
            </div>
          </div>
          <div class="table-meta">
            <span class="table-meta__title">组合单（{{ batchFiltered.length }}）</span>
            <span class="table-meta__extra">一个组合单可含多种开票项目，开票时按项目拆票</span>
          </div>
          <div class="pv-table-wrap">
            <table class="ui-table ui-table--wide">
              <thead><tr><th>组合单号</th><th>客户 / 服务方案</th><th>账期</th><th>开票项目</th><th class="pv-num">价税合计</th><th>状态</th><th style="width: 170px">操作</th></tr></thead>
              <tbody>
                <tr v-for="b in batchPageRows" :key="b.no">
                  <td>
                    <button type="button" class="ui-btn ui-btn--link pv-num" @click="openBatchDetail(b)">{{ b.no }}</button>
                    <div class="pv-cell__sub">{{ b.count }} 条账单</div>
                  </td>
                  <td>
                    <div class="pv-cell">
                      <div class="pv-cell__main pv-strong">{{ accountOfBatch(b).customer }}</div>
                      <div class="pv-cell__sub">{{ accountOfBatch(b).plan }}</div>
                    </div>
                  </td>
                  <td class="pv-num">
                    {{ b.month }}
                    <div v-if="b.amount < 0" class="pv-cell__sub is-negative">红字组合单</div>
                  </td>
                  <td>
                    <UiTag v-for="g in b.groups" :key="g.taxItem" :text="`${g.taxItem} ${money(g.amount)}`" type="outline" style="margin-right: 4px" />
                  </td>
                  <td class="pv-num pv-strong" :class="{ 'is-negative': b.amount < 0 }">{{ money(b.amount) }}</td>
                  <td>
                    <UiTag :text="batchStatus(b)" :type="statusType(batchStatus(b))" />
                    <div v-if="invoiceOfBatch(b)" class="pv-cell__sub">{{ invoiceOfBatch(b).invoiceNo ? '票号 ' + invoiceOfBatch(b).invoiceNo : invoiceOfBatch(b).no }}</div>
                  </td>
                  <td>
                    <div class="pv-ops">
                      <button type="button" class="ui-btn ui-btn--link" @click="openBatchDetail(b)">明细</button>
                      <template v-if="batchStatus(b) === '待开票'">
                        <button type="button" class="ui-btn ui-btn--link" @click="openInvoice(b)">发起开票</button>
                        <button type="button" class="ui-btn ui-btn--link" @click="askSplit(b)">拆回</button>
                      </template>
                    </div>
                  </td>
                </tr>
                <tr v-if="!batchPageRows.length"><td colspan="7"><div class="pv-empty-cell">没有符合条件的组合单</div></td></tr>
              </tbody>
            </table>
          </div>
          <UiPager v-model:page="batchPage" v-model:size="batchSize" :total="batchFiltered.length" />
        </template>
      </div>
    </template>

    <!-- ==================== 账单明细 ==================== -->
    <UiModal v-model="billVisible" :title="`账单明细 · ${billDetail?.id || ''}`" size="lg">
      <template v-if="billDetail">
        <div class="modal-sub">{{ billDetail.source }} · 业务单据 {{ billDetail.bizNo || '—' }} · {{ billDetail.month }}</div>
        <div class="ui-desc">
          <div class="ui-desc__item"><div class="ui-desc__label">客户</div><div class="ui-desc__value">{{ accountOf(billDetail).customer }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">服务方案</div><div class="ui-desc__value">{{ accountOf(billDetail).plan }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">合同编号</div><div class="ui-desc__value pv-num">{{ accountOf(billDetail).contract }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">来源模块</div><div class="ui-desc__value">{{ billDetail.source }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">业务单据号</div><div class="ui-desc__value pv-num">{{ billDetail.bizNo || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">账期</div><div class="ui-desc__value pv-num">{{ billDetail.month }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">计费期间</div><div class="ui-desc__value pv-num">{{ billDetail.periodStart ? `${billDetail.periodStart} ~ ${billDetail.periodEnd}` : '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">费用类型</div><div class="ui-desc__value">{{ billDetail.feeType }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">开票项目</div><div class="ui-desc__value">{{ billDetail.taxItem }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">收入性质</div><div class="ui-desc__value">{{ billDetail.nature }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">单据性质</div><div class="ui-desc__value"><UiTag :text="billKind(billDetail)" :type="billDetail.amount < 0 ? 'error' : 'primary'" /></div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">账单类型</div><div class="ui-desc__value"><UiTag :text="billTypeText(billDetail)" :type="billDetail.source === '手工上传' ? 'outline' : 'primary'" /></div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">推送人 / 时间</div><div class="ui-desc__value">{{ billDetail.pushBy || '系统' }} · {{ billDetail.pushedAt }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">附件</div><div class="ui-desc__value">{{ billDetail.attach || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value"><UiTag :text="billDetail.status" :type="statusType(billDetail.status)" /></div></div>
        </div>
        <div v-if="billDetail.remark" class="ui-alert ui-alert--info" style="margin-top: 12px">{{ billDetail.remark }}</div>
        <div v-if="billDetail.nature === '代收代付'" class="ui-alert ui-alert--info" style="margin-top: 12px">
          本单为代收代付：金额不计入收入，只作为过手款；毛利在各业务模块的「出账」页按业务单据号与供应商结算单配对后计算。
        </div>
        <div class="sec-title">计价项明细</div>
        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead><tr><th>计价项</th><th class="pv-num">数量</th><th class="pv-num">单价</th><th class="pv-num">金额</th></tr></thead>
            <tbody>
              <tr v-for="(l, i) in billDetail.lines" :key="i">
                <td>{{ l.item }}</td>
                <td class="pv-num">{{ l.qty }}</td>
                <td class="pv-num">{{ money(l.price) }}</td>
                <td class="pv-num" :class="{ 'is-negative': l.amount < 0 }">{{ money(l.amount) }}</td>
              </tr>
              <tr>
                <td class="pv-strong">合计</td><td></td><td></td>
                <td class="pv-num pv-strong" :class="{ 'is-negative': billDetail.amount < 0 }">{{ money(billDetail.amount) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="billVisible = false">关闭</button>
        <button type="button" class="ui-btn ui-btn--default" @click="exportOne">导出明细</button>
        <button v-if="billDetail?.status === '待组合'" type="button" class="ui-btn ui-btn--danger" @click="askRemoveBill(billDetail)">删除账单</button>
      </template>
    </UiModal>

    <!-- ==================== 上传账单（全局） ==================== -->
    <UiModal v-model="uploadVisible" title="上传账单" size="lg">
      <div class="modal-sub">社保、工资可单独补充；其他费用必须填原因与凭证</div>
      <div class="pv-form-grid">
        <label class="ui-field pv-span-2">
          <span class="ui-field__label ui-field__label--required">公司名称</span>
          <select v-model="uploadForm.accountId" class="ui-select" @change="onUploadAccountChange">
            <option v-for="a in store.accounts" :key="a.id" :value="a.id">{{ a.customer }}（{{ a.plan }}）</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">服务方案</span>
          <input :value="accountOfId(uploadForm.accountId)?.plan" class="ui-input" disabled />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">合同编号</span>
          <input :value="accountOfId(uploadForm.accountId)?.contract" class="ui-input" disabled />
        </label>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">账单年月</span>
          <select v-model="uploadForm.month" class="ui-select">
            <option v-for="m in MONTHS" :key="m" :value="m">{{ m }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">补充类型</span>
          <select v-model="uploadForm.type" class="ui-select" @change="onUploadTypeChange">
            <option v-for="t in SUPPLY_TYPES" :key="t" :value="t">{{ t }}</option>
          </select>
        </label>
        <label class="ui-field pv-span-2">
          <span class="ui-field__label">费用类型</span>
          <input :value="`${uploadFeeType}（按补充类型自动带出）`" class="ui-input" disabled />
        </label>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">账单金额（元）</span>
          <input v-model.number="uploadForm.amount" type="number" class="ui-input" placeholder="负数表示减免或冲抵" />
          <span v-if="uploadErr.amount" class="ui-field__error">{{ uploadErr.amount }}</span>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">关联业务单据号</span>
          <input v-model="uploadForm.bizNo" class="ui-input" :placeholder="uploadDefaultBizNo" />
          <span class="ui-field__help">用于与客户账单、供应商结算单配对</span>
        </label>
      </div>

      <template v-if="uploadOther">
        <div class="form-section">其他费用需说明原因</div>
        <div class="pv-form-grid">
          <label class="ui-field">
            <span class="ui-field__label ui-field__label--required">费用原因</span>
            <select v-model="uploadForm.reason" class="ui-select">
              <option v-for="r in OTHER_REASONS" :key="r" :value="r">{{ r }}</option>
            </select>
          </label>
          <label class="ui-field">
            <span class="ui-field__label ui-field__label--required">说明</span>
            <input v-model="uploadForm.note" class="ui-input" placeholder="如社保局按实际到账日核算" />
            <span v-if="uploadErr.note" class="ui-field__error">{{ uploadErr.note }}</span>
          </label>
          <div class="ui-field pv-span-2">
            <span class="ui-field__label ui-field__label--required">凭证附件</span>
            <div class="upload-box">
              <span>{{ uploadForm.file || '支持 .pdf / .xlsx，单个不超过 10MB' }}</span>
              <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="pickUploadFile">选择文件</button>
            </div>
            <span v-if="uploadErr.file" class="ui-field__error">{{ uploadErr.file }}</span>
          </div>
        </div>
      </template>

      <div v-if="uploadMonthDup.length" class="ui-alert ui-alert--warning" style="margin-top: 12px">
        该客户 {{ uploadForm.month }} 已有「{{ uploadFeeType }}」账单 {{ uploadMonthDup.map((x) => x.id).join('、') }}。唯一性按「业务单据号 + 费用类型」判重，不看账期；单据号不同可以并存（如同项目同月分批次），单据号相同才会被拒绝。
      </div>
      <div v-if="uploadExactDup" class="ui-alert ui-alert--error" style="margin-top: 12px">
        业务单据 {{ uploadBizNo }} 的「{{ uploadFeeType }}」已有账单 {{ uploadExactDup.id }}，同一单据号同一费用类型只能一张，不能重复上传
      </div>

      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="uploadVisible = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="saveUpload">确认上传</button>
      </template>
    </UiModal>

    <!-- ==================== 自营分段补录 ==================== -->
    <UiModal v-model="selfUploadVisible" :title="`上传账单 · ${selfUploadSeg?.name || ''}`" size="lg">
      <template v-if="selfDetail && selfUploadSeg">
        <div class="modal-sub">{{ selfDetail.account.customer }} · {{ selfDetail.account.plan }} · {{ selfDetail.month }}</div>
        <div class="ui-desc" style="margin-bottom: 16px">
          <div class="ui-desc__item"><div class="ui-desc__label">公司名称</div><div class="ui-desc__value">{{ selfDetail.account.customer }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">服务方案</div><div class="ui-desc__value">{{ selfDetail.account.plan }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">合同编号</div><div class="ui-desc__value pv-num">{{ selfDetail.account.contract }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">账单年月</div><div class="ui-desc__value pv-num">{{ selfDetail.month }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">费用类型</div><div class="ui-desc__value">{{ selfUploadSeg.name }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">账单类型</div><div class="ui-desc__value"><UiTag text="手工上传" type="outline" /></div></div>
        </div>
        <div class="form-section">补录信息</div>
        <div class="pv-form-grid">
          <label v-if="selfUploadForm.segKey === 'pi'" class="ui-field">
            <span class="ui-field__label ui-field__label--required">补充类型</span>
            <select v-model="selfUploadForm.sub" class="ui-select">
              <option v-for="t in SUPPLY_TYPES" :key="t" :value="t">{{ t }}</option>
            </select>
          </label>
          <label class="ui-field">
            <span class="ui-field__label ui-field__label--required">账单金额（元）</span>
            <input v-model.number="selfUploadForm.amount" type="number" class="ui-input" placeholder="负数表示减免或冲抵" />
            <span v-if="selfUploadErr.amount" class="ui-field__error">{{ selfUploadErr.amount }}</span>
          </label>
          <label class="ui-field">
            <span class="ui-field__label">业务单据号</span>
            <input v-model="selfUploadForm.bizNo" class="ui-input" placeholder="可留空" />
            <span class="ui-field__help">用于与客户账单、供应商结算单配对</span>
            <span v-if="selfUploadErr.bizNo" class="ui-field__error">{{ selfUploadErr.bizNo }}</span>
            <span v-else-if="selfUploadDup" class="ui-field__error">该方案本期已有 {{ selfUploadDup.id }}（同单据号同费用类型）</span>
          </label>
          <template v-if="selfUploadOther">
            <label class="ui-field">
              <span class="ui-field__label ui-field__label--required">费用原因</span>
              <select v-model="selfUploadForm.reason" class="ui-select">
                <option v-for="r in OTHER_REASONS" :key="r" :value="r">{{ r }}</option>
              </select>
            </label>
            <label class="ui-field">
              <span class="ui-field__label ui-field__label--required">说明</span>
              <input v-model="selfUploadForm.note" class="ui-input" placeholder="如社保局按实际到账日核算" />
              <span v-if="selfUploadErr.note" class="ui-field__error">{{ selfUploadErr.note }}</span>
            </label>
          </template>
          <div class="ui-field pv-span-2">
            <span class="ui-field__label" :class="{ 'ui-field__label--required': selfUploadOther }">{{ selfUploadOther ? '凭证附件' : '账单文件' }}</span>
            <div class="upload-box">
              <span>{{ selfUploadForm.file || '支持 .xlsx / .pdf，单个不超过 10MB' }}</span>
              <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="pickSelfFile">选择文件</button>
            </div>
            <span v-if="selfUploadErr.file" class="ui-field__error">{{ selfUploadErr.file }}</span>
          </div>
        </div>
        <div class="ui-alert ui-alert--info" style="margin-top: 16px">
          自营方案无供应商，补录只落在「{{ selfUploadSeg.name }}」段；提交后进入待组合账单池，不会自动组票。
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="selfUploadVisible = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="saveSelfUpload">确认上传</button>
      </template>
    </UiModal>

    <!-- ==================== 组合账单 ==================== -->
    <UiModal v-model="combineVisible" title="组合账单" size="lg">
      <template v-if="combineInfo">
        <div class="modal-sub">{{ accountOfId(combineInfo.accountId)?.customer }} · {{ accountOfId(combineInfo.accountId)?.plan }} · {{ combineInfo.month }}</div>
        <div class="ui-alert ui-alert--info">{{ combineHint }}</div>
        <div class="pv-table-wrap" style="margin-top: 12px">
          <table class="ui-table">
            <thead><tr><th style="width: 44px"><input type="checkbox" class="row-check" :checked="combineAll" aria-label="全选" @change="toggleCombineAll" /></th><th>账单号 / 来源</th><th>费用类型</th><th class="pv-num">金额</th><th>开票项目</th></tr></thead>
            <tbody>
              <tr v-for="b in combinePool" :key="b.id">
                <td><input v-model="combineSel" type="checkbox" class="row-check" :value="b.id" /></td>
                <td>
                  <span class="pv-num">{{ b.id }}</span>
                  <div class="pv-cell__sub">{{ b.source }}<span v-if="b.amount < 0" class="is-negative"> · 红字</span></div>
                </td>
                <td><UiTag :text="b.feeType" :type="feeTypeColor(b.feeType)" /></td>
                <td class="pv-num" :class="{ 'is-negative': b.amount < 0 }">{{ money(b.amount) }}</td>
                <td>{{ b.taxItem }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-if="combineMixed" class="ui-alert ui-alert--error" style="margin-top: 12px">
          红字账单不能与正数账单组合抵减；请取消勾选红字单，单独组合成红字单开红字发票
        </div>
        <div v-if="combineGroups.length > 1" class="ui-alert ui-alert--warning" style="margin-top: 12px">
          已选含 <b>{{ combineGroups.length }} 种开票项目</b>（{{ combineGroupText }}）。税率不同，不能开在同一张票上，提交后将拆为 <b>{{ combineGroups.length }} 张发票</b>。
        </div>
        <div v-if="combineAllRed" class="ui-alert ui-alert--warning" style="margin-top: 12px">
          本次为<b>红字账单组合</b>，合计为负数。提交后生成红字组合单，开票时须开<b>红字增值税发票</b>并与原单勾稽核销，不得并入正数账单抵减。
        </div>
        <div class="sum-line">
          <span>
            已选 {{ combineSel.length }} 条
            <template v-if="combineGroups.length">（{{ combineGroups.join(' / ') }}）</template>
          </span>
          <b :class="{ 'is-negative': combineTotal < 0 }">{{ money(combineTotal) }}</b>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="combineVisible = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" :disabled="!combineSel.length || combineMixed" @click="confirmCombine">确认组合</button>
      </template>
    </UiModal>

    <!-- ==================== 组合单明细 ==================== -->
    <UiModal v-model="batchDetailVisible" :title="`组合单 · ${batchDetail?.no || ''}`" size="lg">
      <template v-if="batchDetail">
        <div class="ui-desc">
          <div class="ui-desc__item"><div class="ui-desc__label">客户</div><div class="ui-desc__value">{{ accountOfBatch(batchDetail).customer }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">账期</div><div class="ui-desc__value pv-num">{{ batchDetail.month }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value"><UiTag :text="batchStatus(batchDetail)" :type="statusType(batchStatus(batchDetail))" /></div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">单据性质</div><div class="ui-desc__value"><UiTag :text="batchDetail.amount < 0 ? '红字组合单' : '正数组合单'" :type="batchDetail.amount < 0 ? 'error' : 'primary'" /></div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">账单条数</div><div class="ui-desc__value pv-num">{{ batchDetail.count }} 条</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">价税合计</div><div class="ui-desc__value pv-num" :class="{ 'is-negative': batchDetail.amount < 0 }">{{ money(batchDetail.amount) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">开票项目</div><div class="ui-desc__value">{{ batchDetail.groups.map((g) => g.taxItem).join(' / ') }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">开票主体</div><div class="ui-desc__value">{{ accountOfBatch(batchDetail).entity }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">创建人 / 时间</div><div class="ui-desc__value">{{ batchDetail.createdBy || '李静' }} · {{ batchDetail.createdAt }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">发票 / 申请号</div><div class="ui-desc__value pv-num">{{ invoiceOfBatch(batchDetail)?.invoiceNo || invoiceOfBatch(batchDetail)?.no || '—' }}</div></div>
        </div>
        <div class="sec-title">账单构成</div>
        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead><tr><th>账单号</th><th>来源 / 业务单据</th><th>费用类型</th><th class="pv-num">金额</th><th>开票项目</th></tr></thead>
            <tbody>
              <tr v-for="b in batchBills(batchDetail)" :key="b.id">
                <td class="pv-strong pv-num">{{ b.id }}</td>
                <td>{{ b.source }}<div class="pv-cell__sub">{{ b.bizNo || '—' }}</div></td>
                <td>{{ b.feeType }}</td>
                <td class="pv-num" :class="{ 'is-negative': b.amount < 0 }">{{ money(b.amount) }}</td>
                <td>{{ b.taxItem }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
      <template #footer><button type="button" class="ui-btn ui-btn--primary" @click="batchDetailVisible = false">关闭</button></template>
    </UiModal>

    <!-- ==================== 发起开票 ==================== -->
    <UiModal v-model="invoiceVisible" :title="invoiceIsRed ? '发起开票（红字）' : '发起开票'" size="lg">
      <template v-if="invoiceBatch">
        <div v-if="invoiceIsRed" class="ui-alert ui-alert--warning" style="margin-bottom: 12px">
          本次为<b>红字账单组合</b>，合计为负数。开票时须开<b>红字增值税发票</b>并与原单勾稽核销，不得并入正数账单抵减。
        </div>
        <div class="pv-form-grid">
          <label class="ui-field">
            <span class="ui-field__label ui-field__label--required">发票类型</span>
            <select v-model="invoiceForm.type" class="ui-select">
              <option>增值税专用发票</option>
              <option>增值税普通发票</option>
              <option>电子发票（专票）</option>
              <option>红字增值税专用发票</option>
            </select>
          </label>
          <label class="ui-field">
            <span class="ui-field__label ui-field__label--required">税率</span>
            <select v-model.number="invoiceForm.taxRate" class="ui-select">
              <option :value="6">6%</option>
              <option :value="3">3%</option>
              <option :value="0">0%</option>
            </select>
          </label>
          <label class="ui-field">
            <span class="ui-field__label">购买方名称</span>
            <input :value="accountOfBatch(invoiceBatch).customer" class="ui-input" disabled />
          </label>
          <label class="ui-field">
            <span class="ui-field__label">开票主体</span>
            <input :value="accountOfBatch(invoiceBatch).entity" class="ui-input" disabled />
          </label>
          <label class="ui-field">
            <span class="ui-field__label">价税合计</span>
            <input :value="money(invoiceBatch.amount)" class="ui-input" disabled />
          </label>
          <label class="ui-field">
            <span class="ui-field__label ui-field__label--required">纳税人识别号</span>
            <input v-model="invoiceForm.taxNo" class="ui-input" placeholder="如 91310000MA1FL2XXXX" />
          </label>
          <label class="ui-field pv-span-2">
            <span class="ui-field__label">备注</span>
            <input v-model="invoiceForm.remark" class="ui-input" placeholder="如按合同约定开票" />
          </label>
        </div>
        <div class="sec-title">按开票项目拆票（{{ invoiceBatch.groups.length }} 张）</div>
        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead><tr><th>开票项目</th><th class="pv-num">含账单</th><th class="pv-num">金额</th><th class="pv-num">税率</th></tr></thead>
            <tbody>
              <tr v-for="g in invoiceBatch.groups" :key="g.taxItem">
                <td>{{ g.taxItem }}</td>
                <td class="pv-num">{{ g.count }} 条</td>
                <td class="pv-num" :class="{ 'is-negative': g.amount < 0 }">{{ money(g.amount) }}</td>
                <td class="pv-num">{{ g.rate }}%</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="invoice-sum">
          <span>不含税金额 <b>{{ money(invoiceNet) }}</b></span>
          <span>税额 <b>{{ money(invoiceTax) }}</b></span>
          <span>价税合计 <b>{{ money(invoiceBatch.amount) }}</b></span>
        </div>
        <div class="ui-alert ui-alert--info" style="margin-top: 12px">
          提交后进入财务管理「开票申请」审核流程，财务回填发票号后状态更新为已开票。
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="invoiceVisible = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitInvoice">提交开票申请</button>
      </template>
    </UiModal>

    <UiModal v-model="confirmVisible" title="确认操作">
      <div>{{ confirmText }}</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="confirmVisible = false">取消</button>
        <button type="button" class="ui-btn ui-btn--danger" @click="runConfirm">确认</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import PageHead from '@/components/ui/PageHead.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiTag from '@/components/ui/UiTag.vue'
import { toastOk, toastErr, toastInfo } from '@/utils/toast'
import { useSettleStore } from '@/stores/settle'
import { useFinanceStore } from '@/stores/finance'

const store = useSettleStore()
const finance = useFinanceStore()

const MONTHS = ['2026-09', '2026-10', '2026-11', '2026-12']
const FEE_TYPES = ['项目费用', '服务费', '其他费用']
const SOURCES = ['社保管理', '薪资管理', '招聘管理', '培训管理', '福利管理', '测评管理', '手工上传']
const BIZ_LIST = ['劳务派遣', '外包服务', '招聘服务']
const STEPS = ['账单接收', '组合账单', '发起开票']
const SUPPLY_TYPES = ['社保', '工资', '其他费用']
const OTHER_REASONS = ['滞纳金', '补差', '违约金', '减免', '手工补录']
const SEGS = [
  { key: 'pi', title: '项目费用账单', name: '项目费用' },
  { key: 'sv', title: '服务费用', name: '服务费用' },
  { key: 'ot', title: '其他费用', name: '其他费用' }
]

const tab = ref('self')

function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100
}
function money(n) {
  return round2(n).toLocaleString('zh-CN', { maximumFractionDigits: 2 })
}
function accountOf(b) {
  return store.accountById(b.accountId) || {}
}
function accountOfBatch(b) {
  return store.accountById(b.accountId) || {}
}
function accountOfId(id) {
  return store.accountById(id)
}
function invoiceOfBatch(b) {
  return finance.invoices.find((v) => v.batchNo === b.no)
}
function batchStatus(b) {
  const inv = invoiceOfBatch(b)
  if (!inv) return '待开票'
  if (inv.status === '已开票') {
    return (inv.paid || 0) >= inv.amount - 0.01 ? '已回款' : '已开票'
  }
  if (inv.status === '已退票' || inv.status === '已驳回') return '待开票'
  return '已发起开票'
}
function batchBills(batch) {
  return store.bills.filter((b) => b.batchNo === batch.no)
}
function billTypeText(b) {
  return b.source === '手工上传' ? '手工上传' : '系统生成'
}
function billKind(b) {
  return b.kind || (b.amount < 0 ? '红字' : '正数')
}
function statusType(s) {
  if (s === '待组合' || s === '待审核' || s === '待回填票号' || s === '未回款' || s === '未认领') return 'warning'
  if (s === '待开票' || s === '已发起开票' || s === '部分回款' || s === '部分认领') return 'primary'
  if (s === '已开票' || s === '已回款' || s === '已认领') return 'success'
  if (s === '已驳回' || s === '禁止认领') return 'error'
  return 'outline'
}
function feeTypeColor(f) {
  if (f === '项目费用') return 'primary'
  if (f === '服务费' || f === '代收代付+服务费') return 'success'
  if (f === '其他费用') return 'warning'
  return 'outline'
}

// ---------- 步骤条 ----------
const stepCur = computed(() => (tab.value === 'batch' ? 2 : tab.value === 'self' ? 0 : 1))
function stepClass(i) {
  if (i === stepCur.value) return 'ui-steps__item--active'
  return i < stepCur.value ? 'ui-steps__item--done' : ''
}
function goStep(i) {
  switchTab(i === 2 ? 'batch' : 'pending')
}

// ---------- 自营客户列表 ----------
const selfAll = computed(() =>
  store.selfRows
    .map((r) => {
      const account = store.accountById(r.accountId)
      const bills = store.bills.filter((b) => b.accountId === r.accountId && b.month === r.month)
      return { ...r, account, bills, amount: round2(bills.reduce((s, b) => s + b.amount, 0)) }
    })
    .filter((r) => r.account)
)
const selfRowsAll = computed(() => selfAll.value)

const selfDraft = reactive({ kw: '', month: '', biz: '' })
const selfApplied = reactive({ kw: '', month: '', biz: '' })
const selfPage = ref(1)
const selfSize = ref(10)
const selfFiltered = computed(() =>
  selfAll.value.filter((r) => {
    if (selfApplied.month && r.month !== selfApplied.month) return false
    if (selfApplied.biz && r.account.biz !== selfApplied.biz) return false
    if (selfApplied.kw) {
      const kw = selfApplied.kw.trim()
      if (
        !r.account.customer.includes(kw) &&
        !r.account.plan.includes(kw) &&
        !r.account.contract.includes(kw) &&
        !r.account.no.includes(kw)
      )
        return false
    }
    return true
  })
)
const selfPageRows = computed(() =>
  selfFiltered.value.slice((selfPage.value - 1) * selfSize.value, selfPage.value * selfSize.value)
)

function applySelf() {
  Object.assign(selfApplied, selfDraft)
  selfPage.value = 1
}
function resetSelf() {
  Object.assign(selfDraft, { kw: '', month: '', biz: '' })
  applySelf()
}

// ---------- 自营整页详情 ----------
const selfSel = ref(null)
const selfDetail = computed(() => {
  if (!selfSel.value) return null
  const account = store.accountById(selfSel.value.accountId)
  if (!account) return null
  const bills = store.bills
    .filter((b) => b.accountId === selfSel.value.accountId && b.month === selfSel.value.month)
    .sort((a, b) => (a.id < b.id ? -1 : 1))
  return {
    accountId: selfSel.value.accountId,
    month: selfSel.value.month,
    account,
    bills,
    amount: round2(bills.reduce((s, b) => s + b.amount, 0))
  }
})
const selfManualCount = computed(() => selfDetail.value?.bills.filter((b) => b.source === '手工上传').length || 0)
const selfTypeText = computed(() =>
  selfManualCount.value ? `系统生成 + 手工上传 ${selfManualCount.value} 张` : '系统生成'
)

function openSelfDetail(r) {
  selfSel.value = { accountId: r.accountId, month: r.month }
  SEGS.forEach((s) => {
    segPages[s.key] = 1
  })
}
function closeSelfDetail() {
  selfSel.value = null
}

function segOf(b) {
  if (b.feeType === '项目费用') return 'pi'
  if (b.feeType === '其他费用') return 'ot'
  return 'sv'
}
const segPages = reactive({ pi: 1, sv: 1, ot: 1 })
const segSizes = reactive({ pi: 5, sv: 5, ot: 5 })
function segAll(key) {
  return (selfDetail.value?.bills || []).filter((b) => segOf(b) === key)
}
function segAmount(key) {
  return round2(segAll(key).reduce((s, b) => s + b.amount, 0))
}
function segPageRows(key) {
  const all = segAll(key)
  const size = segSizes[key]
  const maxPage = Math.max(1, Math.ceil(all.length / size))
  const p = Math.min(Math.max(1, segPages[key]), maxPage)
  return all.slice((p - 1) * size, p * size)
}

// ---------- 待组合 ----------
const pendingAll = computed(() => store.bills.filter((b) => b.status === '待组合'))
const pendingDraft = reactive({ kw: '', month: '', source: '', feeType: '' })
const pendingApplied = reactive({ kw: '', month: '', source: '', feeType: '' })
const pendingPage = ref(1)
const pendingSize = ref(10)
const pendingFiltered = computed(() =>
  pendingAll.value
    .filter((b) => {
      const a = accountOf(b)
      if (pendingApplied.month && b.month !== pendingApplied.month) return false
      if (pendingApplied.source && b.source !== pendingApplied.source) return false
      if (pendingApplied.feeType && b.feeType !== pendingApplied.feeType) return false
      if (pendingApplied.kw) {
        const kw = pendingApplied.kw.trim()
        if (!a.customer?.includes(kw) && !a.plan?.includes(kw) && !b.id.includes(kw) && !(b.bizNo || '').includes(kw)) return false
      }
      return true
    })
    .sort((x, y) => {
      if (x.accountId !== y.accountId) return x.accountId < y.accountId ? -1 : 1
      return x.id < y.id ? -1 : 1
    })
)
const pendingPageRows = computed(() =>
  pendingFiltered.value.slice((pendingPage.value - 1) * pendingSize.value, pendingPage.value * pendingSize.value)
)
function applyPending() {
  Object.assign(pendingApplied, pendingDraft)
  pendingPage.value = 1
}
function resetPending() {
  Object.assign(pendingDraft, { kw: '', month: '', source: '', feeType: '' })
  applyPending()
}

const selected = ref([])
const selectedBills = computed(() => store.bills.filter((b) => selected.value.includes(b.id) && b.status === '待组合'))
const selectedTotal = computed(() => round2(selectedBills.value.reduce((s, b) => s + b.amount, 0)))
const selectedByFee = computed(() =>
  FEE_TYPES.map((t) => ({
    t,
    v: round2(selectedBills.value.filter((b) => b.feeType === t).reduce((s, b) => s + b.amount, 0))
  }))
)
const selectedGroups = computed(() => [...new Set(selectedBills.value.map((b) => b.taxItem))])
const allChecked = computed(
  () => pendingFiltered.value.length > 0 && pendingFiltered.value.every((b) => selected.value.includes(b.id))
)
function toggleAll(e) {
  if (e.target.checked) {
    const ids = new Set(selected.value)
    pendingFiltered.value.forEach((b) => ids.add(b.id))
    selected.value = [...ids]
  } else {
    selected.value = []
  }
}
function switchTab(next) {
  tab.value = next
  selected.value = []
}

// ---------- 组合 ----------
const combineVisible = ref(false)
const combineInfo = ref(null)
const combinePool = ref([])
const combineSel = ref([])
const combineAll = computed(
  () => combinePool.value.length > 0 && combineSel.value.length === combinePool.value.length
)
const combineBillsData = computed(() => combinePool.value.filter((b) => combineSel.value.includes(b.id)))
const combineTotal = computed(() => round2(combineBillsData.value.reduce((s, b) => s + b.amount, 0)))
const combineGroups = computed(() => [...new Set(combineBillsData.value.map((b) => b.taxItem))])
const combineGroupText = computed(() => {
  return combineGroups.value
    .map((t) => {
      const amt = round2(combineBillsData.value.filter((b) => b.taxItem === t).reduce((s, b) => s + b.amount, 0))
      return `${t} ${money(amt)}`
    })
    .join('、')
})
const combineAllRed = computed(
  () => combineBillsData.value.length > 0 && combineBillsData.value.every((b) => b.amount < 0)
)
const combineMixed = computed(
  () => combineBillsData.value.some((b) => b.amount < 0) && combineBillsData.value.some((b) => b.amount > 0)
)
const combinePoolMixed = computed(
  () => combinePool.value.some((b) => b.amount < 0) && combinePool.value.some((b) => b.amount > 0)
)
const combineHint = computed(() => {
  if (!combineInfo.value) return ''
  if (combinePoolMixed.value) {
    return `已带出该客户在 ${combineInfo.value.month} 下的全部待组合账单（${combinePool.value.length} 条）；正数账单与红字账单不能混组，已默认勾选${combineAllRed.value ? '红字' : '正数'}账单，可切换为单独组合红字账单。`
  }
  return `已带出该客户在 ${combineInfo.value.month} 下的全部待组合账单（${combinePool.value.length} 条），默认全选；可取消勾选后只组合其中几条。`
})

function openCombine() {
  if (!selected.value.length) return toastErr('请先选择要组合的账单')
  const picked = selectedBills.value
  const first = picked[0]
  if (picked.some((b) => b.accountId !== first.accountId || b.month !== first.month)) {
    return toastErr('只能组合同一客户、同一账期的账单；请分别组合')
  }
  const hasPos = picked.some((b) => b.amount > 0)
  const hasRed = picked.some((b) => b.amount < 0)
  if (hasPos && hasRed) {
    return toastErr('红字账单不能与正数账单组合抵减；请取消勾选红字单，单独组合成红字单开红字发票')
  }
  combineInfo.value = { accountId: first.accountId, month: first.month }
  combinePool.value = store.bills
    .filter((b) => b.status === '待组合' && b.accountId === first.accountId && b.month === first.month)
    .sort((x, y) => (x.id < y.id ? -1 : 1))
  const wantRed = first.amount < 0
  combineSel.value = combinePool.value.filter((b) => (b.amount < 0) === wantRed).map((b) => b.id)
  combineVisible.value = true
}
function toggleCombineAll(e) {
  combineSel.value = e.target.checked ? combinePool.value.map((b) => b.id) : []
}
function confirmCombine() {
  if (!combineSel.value.length) return toastErr('请至少选择一条账单')
  if (combineMixed.value) {
    return toastErr('红字账单不能与正数账单组合抵减；请取消勾选红字单，单独组合成红字单开红字发票')
  }
  const batch = store.combineBills(combineSel.value)
  if (!batch) return toastErr('组合失败，请检查账单状态')
  toastOk(
    `已组合为 ${batch.no}，含 ${batch.count} 条账单，合计 ${money(batch.amount)}${
      batch.groups.length > 1 ? `；开票时拆为 ${batch.groups.length} 张` : ''
    }`
  )
  selected.value = []
  combineVisible.value = false
  tab.value = 'batch'
  batchPage.value = 1
}

// ---------- 组合单 ----------
const batchesAll = computed(() => store.batches)
const openBatchCount = computed(() => store.batches.filter((b) => batchStatus(b) !== '已回款').length)
const batchDraft = reactive({ kw: '', month: '', status: '' })
const batchApplied = reactive({ kw: '', month: '', status: '' })
const batchPage = ref(1)
const batchSize = ref(10)
const batchFiltered = computed(() =>
  store.batches
    .filter((b) => {
      const a = accountOfBatch(b)
      const inv = invoiceOfBatch(b)
      if (batchApplied.month && b.month !== batchApplied.month) return false
      if (batchApplied.status && batchStatus(b) !== batchApplied.status) return false
      if (batchApplied.kw) {
        const kw = batchApplied.kw.trim()
        if (
          !b.no.includes(kw) &&
          !a.customer?.includes(kw) &&
          !a.plan?.includes(kw) &&
          !(inv?.invoiceNo || '').includes(kw) &&
          !(inv?.no || '').includes(kw)
        )
          return false
      }
      return true
    })
    .sort((x, y) => (x.createdAt < y.createdAt ? 1 : -1))
)
const batchPageRows = computed(() =>
  batchFiltered.value.slice((batchPage.value - 1) * batchSize.value, batchPage.value * batchSize.value)
)
function applyBatch() {
  Object.assign(batchApplied, batchDraft)
  batchPage.value = 1
}
function resetBatch() {
  Object.assign(batchDraft, { kw: '', month: '', status: '' })
  applyBatch()
}

// ---------- 账单详情 ----------
const billVisible = ref(false)
const billDetail = ref(null)
function openBillDetail(b) {
  billDetail.value = b
  billVisible.value = true
}
function exportOne() {
  toastInfo(`已导出 ${billDetail.value?.id || ''} 的计价项明细`)
}
function exportBills() {
  toastInfo('已导出本期实收账单明细')
}

// ---------- 上传账单（全局） ----------
const uploadVisible = ref(false)
const uploadForm = reactive({
  accountId: 'A01',
  month: '2026-12',
  type: '其他费用',
  amount: null,
  bizNo: '',
  reason: '滞纳金',
  note: '',
  file: ''
})
const uploadErr = reactive({})
const uploadFeeType = computed(() => (uploadForm.type === '其他费用' ? '其他费用' : '项目费用'))
const uploadOther = computed(() => uploadForm.type === '其他费用')
const uploadDefaultBizNo = computed(() => `SI-${uploadForm.month.replace('-', '')}-W1`)
const uploadBizNo = computed(() => uploadForm.bizNo.trim() || uploadDefaultBizNo.value)
const uploadMonthDup = computed(() =>
  store.bills.filter(
    (b) => b.accountId === uploadForm.accountId && b.month === uploadForm.month && b.feeType === uploadFeeType.value
  )
)
const uploadExactDup = computed(() =>
  store.findDuplicateBill({
    accountId: uploadForm.accountId,
    feeType: uploadFeeType.value,
    bizNo: uploadBizNo.value
  })
)
function clearErr(obj) {
  Object.keys(obj).forEach((k) => delete obj[k])
}
function openUpload() {
  clearErr(uploadErr)
  Object.assign(uploadForm, {
    accountId: 'A01',
    month: '2026-12',
    type: '其他费用',
    amount: null,
    bizNo: 'SI-202612-W1',
    reason: '滞纳金',
    note: '',
    file: ''
  })
  uploadVisible.value = true
}
function onUploadAccountChange() {
  uploadForm.amount = null
  clearErr(uploadErr)
}
function onUploadTypeChange() {
  uploadForm.amount = null
  uploadForm.file = ''
  clearErr(uploadErr)
}
watch(
  () => uploadForm.month,
  (m, old) => {
    const oldDefault = old ? `SI-${old.replace('-', '')}-W1` : ''
    if (!uploadForm.bizNo || uploadForm.bizNo === oldDefault) {
      uploadForm.bizNo = `SI-${m.replace('-', '')}-W1`
    }
  }
)
function pickUploadFile() {
  uploadForm.file = uploadOther.value ? '其他费用凭证.pdf' : '补充账单.xlsx'
  delete uploadErr.file
}
function saveUpload() {
  clearErr(uploadErr)
  const amount = Number(uploadForm.amount)
  if (uploadForm.amount === null || uploadForm.amount === '' || Number.isNaN(amount) || amount === 0) {
    uploadErr.amount = '请输入账单金额'
    return
  }
  if (uploadOther.value) {
    if (!uploadForm.note.trim()) {
      uploadErr.note = '请填写说明'
      return
    }
    if (!uploadForm.file) {
      uploadErr.file = '请上传凭证附件'
      return
    }
  }
  const bizNo = uploadBizNo.value
  const dup = store.findDuplicateBill({
    accountId: uploadForm.accountId,
    feeType: uploadFeeType.value,
    bizNo
  })
  if (dup) {
    return toastErr(
      `业务单据 ${bizNo} 的「${uploadFeeType.value}」已有账单 ${dup.id}，同一单据号同一费用类型只能一张，不能重复上传`
    )
  }
  const taxItem =
    uploadForm.type === '工资' ? '工资代发' : uploadForm.type === '社保' ? '代收社保公积金' : '服务费'
  const nature = uploadOther.value ? '自营收入' : '代收代付'
  const itemName = uploadOther.value ? uploadForm.reason : uploadForm.type === '社保' ? '社保补录' : '工资补录'
  const bill = store.addBill({
    accountId: uploadForm.accountId,
    month: uploadForm.month,
    feeType: uploadFeeType.value,
    taxItem,
    nature,
    amount,
    bizNo,
    item: itemName,
    attach: uploadOther.value ? uploadForm.file : '',
    remark: uploadForm.note.trim(),
    source: '手工上传'
  })
  uploadVisible.value = false
  selected.value = []
  tab.value = 'pending'
  pendingPage.value = 1
  toastOk(`已上传 ${bill.id}，金额 ${money(bill.amount)}`)
}

// ---------- 自营分段补录 ----------
const selfUploadVisible = ref(false)
const selfUploadForm = reactive({
  segKey: 'pi',
  sub: '社保',
  amount: null,
  bizNo: '',
  reason: '滞纳金',
  note: '',
  file: ''
})
const selfUploadErr = reactive({})
const selfUploadSeg = computed(() => SEGS.find((s) => s.key === selfUploadForm.segKey))
const selfUploadOther = computed(() => selfUploadForm.segKey === 'ot')
const selfUploadFeeType = computed(() =>
  selfUploadForm.segKey === 'pi' ? '项目费用' : selfUploadForm.segKey === 'sv' ? '服务费' : '其他费用'
)
const selfUploadDup = computed(() => {
  if (!selfSel.value || !selfUploadForm.bizNo.trim()) return null
  return store.findDuplicateBill({
    accountId: selfSel.value.accountId,
    month: selfSel.value.month,
    feeType: selfUploadFeeType.value,
    bizNo: selfUploadForm.bizNo.trim(),
    sameMonth: true
  })
})
function openSelfUpload(segKey) {
  clearErr(selfUploadErr)
  Object.assign(selfUploadForm, {
    segKey,
    sub: '社保',
    amount: null,
    bizNo: '',
    reason: '滞纳金',
    note: '',
    file: ''
  })
  selfUploadVisible.value = true
}
function pickSelfFile() {
  selfUploadForm.file = selfUploadOther.value ? '其他费用凭证.pdf' : '自营补充账单.xlsx'
  delete selfUploadErr.file
}
function saveSelfUpload() {
  if (!selfDetail.value) return
  clearErr(selfUploadErr)
  const amount = Number(selfUploadForm.amount)
  if (selfUploadForm.amount === null || selfUploadForm.amount === '' || Number.isNaN(amount) || amount === 0) {
    selfUploadErr.amount = '请输入账单金额'
    return
  }
  if (selfUploadOther.value) {
    if (!selfUploadForm.note.trim()) {
      selfUploadErr.note = '请填写说明'
      return
    }
    if (!selfUploadForm.file) {
      selfUploadErr.file = '请上传凭证附件'
      return
    }
  }
  const bizNo = selfUploadForm.bizNo.trim()
  if (bizNo) {
    const dup = store.findDuplicateBill({
      accountId: selfDetail.value.accountId,
      month: selfDetail.value.month,
      feeType: selfUploadFeeType.value,
      bizNo,
      sameMonth: true
    })
    if (dup) {
      selfUploadErr.bizNo = `该方案本期已有 ${dup.id}（同单据号同费用类型）`
      return
    }
  }
  let taxItem = '服务费'
  let nature = '自营收入'
  let itemName = '服务费补录'
  if (selfUploadForm.segKey === 'pi') {
    if (selfUploadForm.sub === '社保') {
      taxItem = '代收社保公积金'
      nature = '代收代付'
      itemName = '社保补录（自营）'
    } else if (selfUploadForm.sub === '工资') {
      taxItem = '工资代发'
      nature = '代收代付'
      itemName = '工资补录（自营）'
    } else {
      itemName = '项目费用补录（自营）'
    }
  } else if (selfUploadOther.value) {
    itemName = selfUploadForm.reason
  }
  const bill = store.addBill({
    accountId: selfDetail.value.accountId,
    month: selfDetail.value.month,
    feeType: selfUploadFeeType.value,
    taxItem,
    nature,
    amount,
    bizNo,
    item: itemName,
    attach: selfUploadOther.value ? selfUploadForm.file : selfUploadForm.file || '',
    remark: selfUploadForm.note.trim(),
    source: '手工上传'
  })
  selfUploadVisible.value = false
  toastOk(`已上传 ${bill.id}，金额 ${money(bill.amount)}`)
}

watch(
  () => [selfDetail.value?.bills.length, selfDetail.value?.accountId, selfDetail.value?.month],
  () => {
    SEGS.forEach((s) => {
      const size = segSizes[s.key]
      const max = Math.max(1, Math.ceil(segAll(s.key).length / size))
      if (segPages[s.key] > max) segPages[s.key] = max
    })
  }
)

// ---------- 发起开票 ----------
const invoiceVisible = ref(false)
const invoiceBatch = ref(null)
const invoiceForm = reactive({ type: '增值税专用发票', taxRate: 6, taxNo: '', remark: '' })
const invoiceIsRed = computed(() => (invoiceBatch.value?.amount || 0) < 0)
const invoiceNet = computed(() => {
  if (!invoiceBatch.value) return 0
  return (
    Math.round(
      invoiceBatch.value.groups.reduce((s, g) => s + g.amount / (1 + (g.rate ?? invoiceForm.taxRate) / 100), 0) * 100
    ) / 100
  )
})
const invoiceTax = computed(() =>
  invoiceBatch.value ? Math.round((invoiceBatch.value.amount - invoiceNet.value) * 100) / 100 : 0
)
function openInvoice(b) {
  invoiceBatch.value = b
  const customer = finance.customerByName(accountOfBatch(b).customer)
  invoiceForm.type = b.amount < 0 ? '红字增值税专用发票' : '增值税专用发票'
  invoiceForm.taxRate = 6
  invoiceForm.taxNo = customer?.taxNo || ''
  invoiceForm.remark = ''
  invoiceVisible.value = true
}
function submitInvoice() {
  if (!invoiceForm.taxNo.trim()) return toastErr('请填写纳税人识别号')
  const inv = store.requestInvoice(invoiceBatch.value.no, { ...invoiceForm })
  if (!inv) return toastErr('提交失败，请检查客户信息')
  toastOk(
    `已提交开票申请 ${inv.no}${invoiceBatch.value.groups.length > 1 ? `（拆 ${invoiceBatch.value.groups.length} 张）` : ''}，等待财务审核`
  )
  invoiceVisible.value = false
  tab.value = 'batch'
}

// ---------- 删除 / 拆回 ----------
const confirmVisible = ref(false)
const confirmText = ref('')
let confirmRun = null
function askRemoveBill(b) {
  if (!b) return
  if (b.status !== '待组合') return toastErr('只有待组合账单可以删除')
  confirmText.value = `确认删除账单「${b.id}」（${b.feeType} · ${money(b.amount)}）？删除后该笔金额退出本期结算。`
  confirmRun = () => {
    if (store.removeBill(b.id)) {
      toastOk(`已删除 ${b.id}`)
      if (billDetail.value?.id === b.id) billVisible.value = false
    } else {
      toastErr('已组合的账单不能删除，请先在组合单中拆回')
    }
    selected.value = selected.value.filter((id) => id !== b.id)
  }
  confirmVisible.value = true
}
function askSplit(b) {
  if (batchStatus(b) !== '待开票') return toastErr('已发起开票的组合单不能拆回')
  confirmText.value = `确认将组合单「${b.no}」（${b.count} 条 · ${money(b.amount)}）拆回？拆回后这些账单回到待组合池，可以重新组合。`
  confirmRun = () => {
    store.splitBatch(b.no)
    toastOk('组合单已拆回')
  }
  confirmVisible.value = true
}
function runConfirm() {
  confirmRun?.()
  confirmVisible.value = false
}

const batchDetailVisible = ref(false)
const batchDetail = ref(null)
function openBatchDetail(b) {
  batchDetail.value = b
  batchDetailVisible.value = true
}

watch([selfFiltered, selfSize], () => {
  const p = Math.max(1, Math.ceil(selfFiltered.value.length / selfSize.value))
  if (selfPage.value > p) selfPage.value = p
})
watch([pendingFiltered, pendingSize], () => {
  const p = Math.max(1, Math.ceil(pendingFiltered.value.length / pendingSize.value))
  if (pendingPage.value > p) pendingPage.value = p
  selected.value = selected.value.filter((id) => store.billById(id)?.status === '待组合')
})
watch([batchFiltered, batchSize], () => {
  const p = Math.max(1, Math.ceil(batchFiltered.value.length / batchSize.value))
  if (batchPage.value > p) batchPage.value = p
})
</script>

<style scoped>
.tab-num {
  margin-left: 6px;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  display: inline-grid;
  place-items: center;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.05);
  font-size: 11px;
  color: rgba(0, 0, 0, 0.55);
}
.ui-tabs__tab[aria-selected='true'] .tab-num {
  background: var(--palette-primary-1);
  color: var(--primary);
}
.step-bar {
  display: flex;
  gap: 16px;
  padding: 12px 20px;
  margin-bottom: var(--space-md);
  background: #fff;
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-card);
}
.step-bar .ui-steps__item {
  cursor: pointer;
}
.step-line {
  margin-left: 4px;
}
.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 20px;
  border-bottom: 1px solid var(--divider-color);
}
.card-head__title {
  font-size: 14px;
  font-weight: 600;
  color: rgba(0, 0, 0, 0.88);
}
.card-head__extra {
  font-size: 12px;
  color: rgba(0, 0, 0, 0.45);
}
.seg-card {
  margin-top: var(--space-md);
}
.seg-empty {
  padding: 28px 20px;
  text-align: center;
  font-size: 13px;
  color: rgba(0, 0, 0, 0.55);
}
.table-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 20px 8px;
}
.table-meta__title {
  font-size: 13px;
  font-weight: 600;
  color: rgba(0, 0, 0, 0.88);
}
.table-meta__extra {
  font-size: 12px;
  color: rgba(0, 0, 0, 0.45);
}
.row-check {
  width: 16px;
  height: 16px;
  accent-color: var(--primary);
  cursor: pointer;
}
.settle-bulkbar {
  position: sticky;
  bottom: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 12px 20px;
  background: #fff;
  border-top: 1px solid var(--divider-color);
  box-shadow: 0 -4px 12px rgba(0, 0, 0, 0.04);
}
.settle-bulkbar__info {
  font-size: 12px;
  color: rgba(0, 0, 0, 0.55);
}
.settle-bulkbar__info b {
  font-family: var(--font-number);
  color: rgba(0, 0, 0, 0.88);
}
.settle-bulkbar__actions {
  display: flex;
  gap: 8px;
  flex: none;
}
.sec-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 16px 0 8px;
}
.sec-title {
  margin: 16px 0 8px;
  font-size: 13px;
  font-weight: 600;
}
.sec-head .sec-title {
  margin: 0;
}
.modal-sub {
  margin: -4px 0 14px;
  font-size: 12px;
  color: rgba(0, 0, 0, 0.5);
}
.form-section {
  margin: 16px 0 10px;
  font-size: 13px;
  font-weight: 600;
  color: rgba(0, 0, 0, 0.88);
}
.link-danger {
  color: var(--palette-error-6);
}
.is-negative {
  color: var(--palette-error-6);
}
.upload-box {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 12px;
  border: 1px dashed var(--border-color, #d9d9d9);
  border-radius: 6px;
  font-size: 12px;
  color: rgba(0, 0, 0, 0.45);
}
.sum-line {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 12px;
  padding: 10px 14px;
  background: var(--palette-neutral-1, #fafafa);
  border-radius: 6px;
  font-size: 13px;
}
.sum-line b {
  font-family: var(--font-number);
  font-size: 18px;
}
.invoice-sum {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  margin-top: 12px;
}
.invoice-sum span {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 10px 12px;
  background: var(--palette-neutral-1, #fafafa);
  border-radius: 6px;
  font-size: 12px;
  color: rgba(0, 0, 0, 0.5);
}
.invoice-sum b {
  font-family: var(--font-number);
  font-size: 16px;
  color: rgba(0, 0, 0, 0.88);
}
.ui-alert--info {
  background: var(--palette-primary-1);
  color: var(--palette-primary-7);
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 12px;
  line-height: 1.7;
}
.ui-alert--warning {
  background: var(--palette-warning-1);
  color: var(--palette-warning-7);
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 12px;
  line-height: 1.7;
}
.ui-alert--error {
  background: var(--palette-error-1);
  color: var(--palette-error-7);
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 12px;
  line-height: 1.7;
}
.ui-btn--link:disabled {
  color: rgba(0, 0, 0, 0.25);
  cursor: not-allowed;
}
</style>
