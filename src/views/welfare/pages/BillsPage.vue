<template>
  <div>
    <PageHead title="福利账单">
      <button type="button" class="ui-btn ui-btn--default" @click="toastOk(tab === 'project' ? '项目结算汇总导出任务已生成' : '单据台账导出任务已生成')">导出{{ tab === 'project' ? '结算汇总' : '单据台账' }}</button>
      <button type="button" class="ui-btn ui-btn--default" @click="openBatch">批量推送</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="openGen()">生成账单</button>
    </PageHead>

    <div class="tabs-line" style="margin-bottom: 12px">
      <span class="tabs-line__tab" :class="{ 'is-on': tab === 'bill' }" @click="tab = 'bill'">单据</span>
      <span class="tabs-line__tab" :class="{ 'is-on': tab === 'project' }" @click="tab = 'project'">项目汇总</span>
    </div>

    <!-- 单据页签 -->
    <template v-if="tab === 'bill'">
      <div class="pv-note" style="margin-bottom: 12px">
        <b>四段口径：</b>应收合计 = 已出账 + 待出账 + 未触达 + 待红冲。<b>归集账期 = 交付完成日所在月</b>（批单生效日 / 核销回传日 / 到检日），不取投保日、不取下单日、不取推送日。<br>
        <b>三种资金性质：</b>代收代付（保费 / 采购 / 到检，不计收入）、服务费（代收代付 × 方案费率，唯一自营收入）、应税福利（面值进应收、个税单列由客户代扣）。<b>不对客的费用照样出单</b>，只是出的是内部核算单。
      </div>

      <StatStrip :items="statItems" />

      <div class="ui-card" style="margin-bottom: 12px">
        <div class="ui-card__body" style="padding-bottom: 10px">
          <div class="pv-toolbar">
            <div class="pv-filters">
              <div class="pv-filter">
                <span class="pv-filter__label">类型</span>
                <select v-model="filters.kind" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="applyBillFilter">
                  <option value="">全部</option>
                  <option>客户账单</option><option>内部核算单</option>
                </select>
              </div>
              <div class="pv-filter">
                <span class="pv-filter__label">状态</span>
                <select v-model="filters.state" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="applyBillFilter">
                  <option value="">全部</option>
                  <option>已生成</option><option>已推送</option><option>已入账单</option><option>已核算</option><option>已归档</option>
                </select>
              </div>
              <button type="button" class="ui-btn ui-btn--primary" @click="applyBillFilter">查询</button>
              <button type="button" class="ui-btn ui-btn--soft" @click="resetBillFilter">重置</button>
            </div>
          </div>
        </div>
      </div>

      <div class="ui-card">
        <p class="pv-section__title" style="margin-top: 0">一、结算单</p>
        <p class="pv-section__hint">业务单据号 TS- 是 AR / AP 配对键；内部核算单 IC- 不对客、不进应收、不推送，只归集成本。计价行、人员勾稽、事件追溯在行内「明细」中查看。</p>
        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead>
              <tr>
                <th>业务单据</th>
                <th>类型</th>
                <th>项目 / 客户</th>
                <th>账期</th>
                <th class="pv-num">应收</th>
                <th class="pv-num">供应商成本</th>
                <th>账单号 / 发票</th>
                <th>状态</th>
                <th style="text-align: right; min-width: 220px">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="b in pageRows" :key="b.id">
                <td>
                  <div class="bill-id">
                    <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openDetail(b)">{{ b.id }}</button>
                    <UiTag v-if="b.docKind === '红字'" text="红字" type="warning" />
                    <UiTag v-if="b.kind === '内部核算单'" text="内部" type="danger" />
                  </div>
                  <div v-if="b.apAt" class="pv-cell__sub">应付 {{ b.apNo }}</div>
                </td>
                <td><UiTag :text="b.kind" :type="b.kind === '内部核算单' ? 'danger' : 'success'" /></td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main">{{ b.project }}</div>
                    <div class="pv-cell__sub">{{ clientName(b.project) }}</div>
                  </div>
                </td>
                <td>{{ b.period }}</td>
                <td class="pv-num">
                  <span v-if="b.kind === '内部核算单'" class="pv-muted">不进应收</span>
                  <span v-else-if="receivable(b) < 0" class="pv-warn">{{ signed(receivable(b)) }}</span>
                  <span v-else>{{ money0(receivable(b)) }}</span>
                </td>
                <td class="pv-num">{{ money0(b.kind === '内部核算单' ? internalCost(b) : cost(b)) }}</td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main">{{ b.billId || (b.kind === '内部核算单' ? '—' : '未推送') }}</div>
                    <div v-if="b.invoiced" class="pv-cell__sub">发票 {{ b.invoiceNo }}</div>
                    <div v-else class="pv-cell__sub">{{ b.kind === '内部核算单' ? '不对客开票' : '未开票' }}</div>
                  </div>
                </td>
                <td><UiTag :text="b.state" :type="tagType(b.state)" /></td>
                <td>
                  <div class="pv-ops bill-ops">
                    <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openDetail(b)">明细</button>
                    <template v-if="b.kind === '内部核算单'">
                      <button v-if="b.state !== '已归档'" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openLock(b)">成本锁定</button>
                    </template>
                    <template v-else>
                      <template v-if="b.state === '已生成'">
                        <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openPush(b)">推送</button>
                        <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="askRevert(b)">撤回</button>
                      </template>
                      <template v-else-if="b.state === '已推送'">
                        <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openInvoice(b)">登记开票</button>
                        <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="askRevert(b)">撤回</button>
                      </template>
                      <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openDiff(b)">成本差异</button>
                    </template>
                    <button v-if="b.state !== '已归档'" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openAp(b)">{{ b.apAt ? '应付 ✓' : '应付' }}</button>
                  </div>
                </td>
              </tr>
              <tr v-if="!pageRows.length"><td colspan="9" class="pv-empty-cell">还没有单据：完成交付后点「生成账单」</td></tr>
            </tbody>
          </table>
        </div>
        <UiPager v-model:page="page" v-model:size="size" :total="filteredBills.length" />
        <p class="pv-section__hint" style="margin: 8px 12px 12px">
          客户应收合计 {{ money0(customerReceivableAll) }}；内部核算成本 {{ money0(internalCostAll) }}（不对客、不进应收）。共 {{ customerCount }} 张客户账单 / {{ internalCount }} 张内部核算单。
        </p>
      </div>
    </template>

    <!-- 项目汇总页签 -->
    <template v-else>
      <div class="pv-note" style="margin-bottom: 12px">
        <b>四段加得平：</b>应收合计 = 已出账 + 待出账 + 未触达 + 待红冲，四段之和恒等于合计。<b>未触达</b>是核销没回传、履约未完成，只做预估不进账单；<b>待红冲</b>是原单已开票的清退，必须单独出红字单。<br>
        <b>附加项</b>没有自己的收入（含在主项目报价内），它的成本记为「成本归集」，单列但不计入自营毛利。<b>本期边界：</b>只做项目口径的金额汇总与人员层面的代扣个税，不生成给客户的结算账单、公司的成本账单。
      </div>

      <StatStrip :items="statItems" />

      <div class="ui-card" style="margin-bottom: 12px">
        <p class="pv-section__title" style="margin-top: 0">一、项目结算汇总</p>
        <p class="pv-section__hint">按项目看四段应收；成本只影响毛利，不进账单</p>
        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead>
              <tr>
                <th>项目号</th>
                <th>客户 / 项目名称</th>
                <th class="pv-num">应收合计</th>
                <th class="pv-num">已出账</th>
                <th class="pv-num">待出账</th>
                <th class="pv-num">未触达</th>
                <th class="pv-num">待红冲</th>
                <th class="pv-num">供应商成本</th>
                <th class="pv-num">内部核算成本</th>
                <th class="pv-num">毛利</th>
                <th>状态</th>
                <th style="text-align: right">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in projectPageRows" :key="r.project">
                <td>
                  <span class="pv-strong">{{ r.project }}</span>
                  <UiTag v-if="r.addon" text="附加" type="default" style="margin-left: 6px" />
                </td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main">{{ r.customer }}</div>
                    <div class="pv-cell__sub">{{ r.name }}</div>
                  </div>
                </td>
                <td class="pv-num">{{ money0(r.ar.total) }}</td>
                <td class="pv-num">{{ money0(r.ar.pushed) }}</td>
                <td class="pv-num">{{ r.ar.ready ? signed(r.ar.ready) : '0' }}</td>
                <td class="pv-num">{{ r.ar.untouched ? money0(r.ar.untouched) : '0' }}</td>
                <td class="pv-num">{{ r.ar.red ? signed(r.ar.red) : '0' }}</td>
                <td class="pv-num">{{ money0(r.cost) }}</td>
                <td class="pv-num">{{ r.inner ? money0(r.inner) : '—' }}</td>
                <td class="pv-num">
                  <span v-if="r.gross < 0" class="pv-warn">{{ signed(r.gross) }}</span>
                  <span v-else>{{ money0(r.gross) }}</span>
                </td>
                <td><UiTag :text="r.state" :type="tagType(r.state)" /></td>
                <td>
                  <div class="pv-ops">
                    <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openSettle(r)">结算明细</button>
                    <button v-if="r.ar.ready" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openGen(r.project)">出账</button>
                    <button v-if="r.ar.red" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openRed(r.project)">红字单</button>
                  </div>
                </td>
              </tr>
              <tr v-if="!projectPageRows.length"><td colspan="12" class="pv-empty-cell">本期无结算数据</td></tr>
              <tr v-if="projectPageRows.length" class="total-row">
                <td class="pv-strong">合计</td>
                <td>—</td>
                <td class="pv-num pv-strong">{{ money0(projTotals.total) }}</td>
                <td class="pv-num">{{ money0(projTotals.pushed) }}</td>
                <td class="pv-num">{{ signed(projTotals.ready) }}</td>
                <td class="pv-num">{{ money0(projTotals.untouched) }}</td>
                <td class="pv-num">{{ signed(projTotals.red) }}</td>
                <td class="pv-num">{{ money0(projTotals.cost) }}</td>
                <td class="pv-num">{{ money0(projTotals.inner) }}</td>
                <td class="pv-num pv-strong">{{ signed(projTotals.gross) }}</td>
                <td>—</td>
                <td>—</td>
              </tr>
            </tbody>
          </table>
        </div>
        <UiPager v-model:page="projectPage" v-model:size="projectSize" :total="projectRows.length" />
      </div>

      <div class="ui-card" style="margin-bottom: 12px">
        <p class="pv-section__title" style="margin-top: 0">二、推送包结构</p>
        <p class="pv-section__hint">应收与成本分两个方向接收，物理拆开，避免对客导出时泄露成本率</p>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead><tr><th>方向</th><th>来源单据</th><th>内容</th><th>落点</th></tr></thead>
            <tbody>
              <tr><td><UiTag text="应收" type="success" /></td><td>客户账单 TS- → RC-</td><td>代收代付 + 服务费 + 应税福利面值</td><td>客户预收 / 应收余额</td></tr>
              <tr><td><UiTag text="成本" type="danger" /></td><td>内部核算单 IC-</td><td>内部成本金额与分摊期间</td><td>项目成本汇总（本期只汇总，不出成本账单）</td></tr>
              <tr><td><UiTag text="代扣个税" type="warning" /></td><td>客户账单（应税福利行）</td><td>人 × 应税金额 × 10%</td><td>推送客户工资代扣，不进入我方收入</td></tr>
            </tbody>
          </table>
        </div>
        <div class="pv-note" style="margin-top: 10px">内部核算单<b>不推送账单管理</b>：它不对客、不开票、不进应收，只在项目侧归集成本。成本率（0.96 / 0.92 / 0.90）只存在于内部单据，客户账单导出永远是干净的。</div>
      </div>

      <div class="ui-card">
        <p class="pv-section__title" style="margin-top: 0">三、人员结算与代扣</p>
        <p class="pv-section__hint">应税福利按人并入工资薪金，由客户代扣；我方只提供明细与凭证，不代扣、不申报</p>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead><tr><th>项目</th><th>员工</th><th>福利事项</th><th class="pv-num">应税金额</th><th class="pv-num">个税（10%）</th><th>处理</th></tr></thead>
            <tbody>
              <tr v-for="(r, i) in taxRows" :key="i">
                <td>{{ r.project }}</td>
                <td class="pv-strong">{{ r.person }}</td>
                <td>{{ r.item }}</td>
                <td class="pv-num">{{ money0(r.amount) }}</td>
                <td class="pv-num">{{ money0(r.tax) }}</td>
                <td><UiTag :text="r.state" :type="r.state === '推送客户代扣' ? 'primary' : 'warning'" /></td>
              </tr>
              <tr v-if="!taxRows.length"><td colspan="6" class="pv-empty-cell">暂无应税福利代扣明细</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>

    <!-- 生成账单 -->
    <UiModal v-model="genOpen" :title="genModel.isInner ? `生成内部核算单 · ${genForm.project}` : `生成客户账单 · ${genForm.project}`" size="xl">
      <div class="pv-note" style="margin-top: 0">
        福利账单按「项目 × 归集账期」出单，账期 = <b>交付完成日所在月</b>，不取投保日、不取下单日、不取推送日。
        <template v-if="genForm.project && projectAllPeriods.length > 1"> 本项目还有 {{ projectAllPeriods.length - 1 }} 个账期可选，本次生成后请再生成一次。</template>
      </div>
      <div class="pv-form-grid" style="margin: 10px 0 12px">
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">福利项目</span>
          <select v-model="genForm.project" class="ui-select" @change="onGenProject">
            <option v-for="p in store.projects" :key="p.id" :value="p.id">{{ p.id }} · {{ p.name }}{{ p.kind === '附加项' ? '（附加项）' : '' }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">归集账期</span>
          <select v-model="genForm.period" class="ui-select" @change="err = ''">
            <option v-for="p in genPeriods" :key="p" :value="p">{{ p }}（{{ periodPreview(p).count }} 条 · {{ money0(periodPreview(p).total) }}）</option>
            <option v-if="!genPeriods.length" value="">该账期没有待出账事件</option>
          </select>
        </label>
      </div>
      <template v-if="genModel.count">
        <div class="sum-row">
          <span><span class="sum-row__k">单据类型</span><span class="sum-row__v">{{ genModel.isInner ? '内部核算单（不对客）' : '客户账单' }}</span></span>
          <span><span class="sum-row__k">归集账期</span><span class="sum-row__v">{{ genForm.period }}</span></span>
          <span><span class="sum-row__k">可出账事件</span><span class="sum-row__v">{{ genModel.count }} 条</span></span>
          <span><span class="sum-row__k">{{ genModel.isInner ? '内部成本' : '客户应收' }}</span><span class="sum-row__v">{{ money0(genModel.total) }}</span></span>
        </div>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead><tr><th>事件</th><th>业务线</th><th class="pv-num">数量</th><th class="pv-num">单价</th><th class="pv-num">金额</th><th>性质</th></tr></thead>
            <tbody>
              <tr v-for="e in genModel.events" :key="e.id">
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-strong">{{ e.id }}</div>
                    <div class="pv-cell__sub">{{ e.type }} · {{ e.ref }}</div>
                  </div>
                </td>
                <td>{{ e.line }}</td>
                <td class="pv-num">{{ qtyStr(e.qty) }}</td>
                <td class="pv-num">{{ money0(e.unit) }}</td>
                <td class="pv-num">{{ e.amount < 0 ? signed(e.amount) : money0(e.amount) }}</td>
                <td>{{ e.nature }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="pv-note" style="margin-top: 10px">
          <template v-if="genModel.isInner">附加项含在主项目报价内：只出内部核算单，有完整明细与成本，<b>不出客户账单、不进客户应收</b>，成本并入主项目毛利。</template>
          <template v-else>服务费 = 代收代付 {{ money0(genModel.dp) }} × {{ feeRate }}% = {{ money0(genModel.fee) }}<template v-if="genModel.goods">；应税福利面值 {{ money0(genModel.goods) }} 进应收，个税单列推送客户代扣</template>。<b>未触达</b>（核销未回传）与<b>待红冲</b>（原单已开票）的事件不进本单。</template>
        </div>
      </template>
      <p v-else-if="genForm.project" class="pv-section__hint" style="margin-top: 8px">没有待出账事件：批单生效 / 核销回传 / 到检完成后才产生可出账事件。</p>
      <p v-if="err" class="ui-field__error" style="margin-top: 8px">{{ err }}</p>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="genOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" :disabled="!genModel.count" @click="submitGen">生成</button>
      </template>
    </UiModal>

    <!-- 红字单 -->
    <UiModal v-model="redOpen" title="生成红字结算单" size="xl">
      <div class="pv-note" style="margin-top: 0">原单已开票，税上不能在下期票里抵减，因此<b>必须单独出一张红字单与红字发票</b>。红字单不参与下期正数账单抵减。</div>
      <div class="pv-form-grid" style="margin: 10px 0 12px">
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">福利项目</span>
          <select v-model="redForm.project" class="ui-select">
            <option v-for="p in redProjects" :key="p.id" :value="p.id">{{ p.id }} · {{ p.name }}</option>
          </select>
        </label>
      </div>
      <template v-if="redInfo.events.length">
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead><tr><th>事件</th><th>类型</th><th>依据</th><th class="pv-num">数量</th><th class="pv-num">金额</th></tr></thead>
            <tbody>
              <tr v-for="e in redInfo.events" :key="e.id">
                <td class="pv-strong">{{ e.id }}</td>
                <td>{{ e.type }}</td>
                <td>{{ e.line }} · {{ e.ref }}</td>
                <td class="pv-num">{{ qtyStr(e.qty) }}</td>
                <td class="pv-num pv-warn">{{ signed(e.amount) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="sum-row" style="margin-top: 10px">
          <span><span class="sum-row__k">红字金额</span><span class="sum-row__v">{{ signed(redInfo.amt) }}</span></span>
          <span><span class="sum-row__k">红字服务费</span><span class="sum-row__v">{{ signed(redInfo.fee) }}</span></span>
          <span><span class="sum-row__k">冲销源单</span><span class="sum-row__v">{{ redInfo.original ? `${redInfo.original.id}（${redInfo.original.billId || '未推送'}）` : '—' }}</span></span>
          <span><span class="sum-row__k">合计冲减</span><span class="sum-row__v pv-warn">{{ signed(redInfo.total) }}</span></span>
        </div>
      </template>
      <p v-else class="pv-section__hint">当前项目没有待红冲事件。</p>
      <p v-if="err" class="ui-field__error" style="margin-top: 8px">{{ err }}</p>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="redOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" :disabled="!redInfo.events.length" @click="submitRed">生成红字单</button>
      </template>
    </UiModal>

    <!-- 推送单张 -->
    <UiModal v-model="pushOpen" :title="pushTarget ? `推送 ${pushTarget.id}` : '推送'" size="lg">
      <template v-if="pushTarget">
        <div class="ui-desc pv-kv pv-kv--2">
          <div class="ui-desc__item"><div class="ui-desc__label">项目 / 客户</div><div class="ui-desc__value">{{ pushTarget.project }} · {{ clientName(pushTarget.project) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">归集账期</div><div class="ui-desc__value">{{ pushTarget.period }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">代收代付</div><div class="ui-desc__value">{{ signed(sumOf(pushTarget, '代收代付')) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">服务费（自营收入）</div><div class="ui-desc__value">{{ signed(sumOf(pushTarget, '自营收入')) }}</div></div>
          <div v-if="sumOf(pushTarget, '应税福利')" class="ui-desc__item"><div class="ui-desc__label">应税福利面值</div><div class="ui-desc__value">{{ signed(sumOf(pushTarget, '应税福利')) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">客户应收</div><div class="ui-desc__value pv-strong">{{ signed(receivable(pushTarget)) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">将生成账单号</div><div class="ui-desc__value pv-strong">{{ pushRc }}</div></div>
        </div>
        <div class="pv-note" style="margin-top: 10px">推送的是<b>一张对客结算单</b>；账单管理按「同一客户 + 同一账期」把它与其他业务线的单据组合开票。<b>成本不随本单走</b>——成本由内部核算单在项目侧归集，避免对客导出时泄露成本率。</div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="pushOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitPush">推送</button>
      </template>
    </UiModal>

    <!-- 批量推送 -->
    <UiModal v-model="batchOpen" :title="`批量推送 ${batchRows.length} 张客户账单`" size="xl">
      <div class="pv-note" style="margin-top: 0">账单管理按「同一客户 + 同一账期」组合开票；本次回写的账单号如下。</div>
      <div class="pv-table-wrap pv-table-wrap--fit" style="margin-top: 10px">
        <table class="ui-table">
          <thead><tr><th>业务单据</th><th>项目</th><th>账期</th><th class="pv-num">金额</th><th>账单号</th></tr></thead>
          <tbody>
            <tr v-for="r in batchRows" :key="r.bill.id">
              <td class="pv-strong">{{ r.bill.id }}</td>
              <td>{{ r.bill.project }} · {{ clientName(r.bill.project) }}</td>
              <td>{{ r.bill.period }}</td>
              <td class="pv-num">{{ money0(receivable(r.bill)) }}</td>
              <td class="pv-strong">{{ r.rc }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="batchOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitBatch">确认推送</button>
      </template>
    </UiModal>

    <!-- 登记开票 -->
    <UiModal v-model="invoiceOpen" :title="invoiceTarget ? `登记开票 · ${invoiceTarget.id}` : '登记开票'" size="lg">
      <template v-if="invoiceTarget">
        <div class="pv-form-grid">
          <label class="ui-field">
            <span class="ui-field__label ui-field__label--required">发票号</span>
            <input v-model="invoiceForm.no" class="ui-input" placeholder="如：04512033" />
          </label>
          <label class="ui-field">
            <span class="ui-field__label ui-field__label--required">开票日期</span>
            <input v-model="invoiceForm.date" type="date" class="ui-input" />
          </label>
          <label class="ui-field">
            <span class="ui-field__label">开票金额</span>
            <input :value="money0(receivable(invoiceTarget))" class="ui-input" disabled />
          </label>
          <label class="ui-field">
            <span class="ui-field__label">账单号</span>
            <input :value="invoiceTarget.billId || '—'" class="ui-input" disabled />
          </label>
        </div>
        <div class="pv-note" style="margin-top: 10px">登记后单据进入「已入账单」，<b>不再允许撤回</b>；要冲减只能出红字单。</div>
      </template>
      <p v-if="err" class="ui-field__error" style="margin-top: 8px">{{ err }}</p>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="invoiceOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitInvoice">登记</button>
      </template>
    </UiModal>

    <!-- 成本差异 -->
    <UiModal v-model="diffOpen" :title="diffTarget ? `登记供应商对账差异 · ${diffTarget.id}` : '成本差异'" size="lg">
      <template v-if="diffTarget">
        <div class="pv-note" style="margin-top: 0"><b>差异只调成本，不动客户应收。</b>客户应收以我方交付事实与方案快照为准；供应商多计的部分是我方与供应商之间的成本分歧，不能让客户承担，也不能拿它改应收原单。</div>
        <div class="ui-desc pv-kv pv-kv--2" style="margin: 10px 0">
          <div class="ui-desc__item"><div class="ui-desc__label">当前客户应收</div><div class="ui-desc__value">{{ money0(receivable(diffTarget)) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">当前供应商成本</div><div class="ui-desc__value">{{ money0(cost(diffTarget)) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">已登记差异</div><div class="ui-desc__value">{{ signed(diffTarget.supDiff || 0) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">当前差异原因</div><div class="ui-desc__value">{{ diffTarget.supDiffReason || '—' }}</div></div>
        </div>
        <div class="pv-form-grid">
          <label class="ui-field">
            <span class="ui-field__label ui-field__label--required">成本调整金额</span>
            <input v-model="diffForm.amt" type="number" class="ui-input" placeholder="负数表示供应商多计，如 -450" />
          </label>
          <label class="ui-field">
            <span class="ui-field__label ui-field__label--required">差异原因</span>
            <input v-model="diffForm.reason" class="ui-input" placeholder="必填，如：爽约 1 人供应商按 7 人计费" />
          </label>
        </div>
        <p v-if="Number(diffForm.amt)" class="pv-section__hint" style="margin-top: 8px">保存后供应商成本变为 {{ money0(cost(diffTarget) + Number(diffForm.amt)) }}，客户应收保持 {{ money0(receivable(diffTarget)) }} 不变。</p>
      </template>
      <p v-if="err" class="ui-field__error" style="margin-top: 8px">{{ err }}</p>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="diffOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitDiff">保存</button>
      </template>
    </UiModal>

    <!-- 应付基准 -->
    <UiModal v-model="apOpen" :title="apTarget ? `${apTarget.apAt ? '应付基准（已推送）· ' : '推送应付基准 · '}${apTarget.id}` : '应付基准'" size="lg">
      <template v-if="apTarget">
        <div class="ui-desc pv-kv pv-kv--2">
          <div class="ui-desc__item"><div class="ui-desc__label">项目 / 客户</div><div class="ui-desc__value">{{ apTarget.project }} · {{ clientName(apTarget.project) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">账期</div><div class="ui-desc__value">{{ apTarget.period }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">应付金额（供应商成本）</div><div class="ui-desc__value pv-strong">{{ money0(apTarget.kind === '内部核算单' ? internalCost(apTarget) : cost(apTarget)) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">应付单号</div><div class="ui-desc__value">{{ apTarget.apAt ? apTarget.apNo : '推送后生成 AP-账期-序号' }}</div></div>
        </div>
        <div class="pv-note" style="margin-top: 10px">应付基准把本单的供应商成本推给账单管理生成 AP，与应收推送互不影响；推送后可在供应商付款中按应付单号付款。<b>只调整成本，不影响客户应收。</b></div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="apOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitAp">{{ apTarget?.apAt ? '重新推送' : '确认推送' }}</button>
      </template>
    </UiModal>

    <!-- 成本锁定 -->
    <UiModal v-model="lockOpen" :title="lockTarget ? `成本锁定 · ${lockTarget.id}` : '成本锁定'" size="lg">
      <template v-if="lockTarget">
        <div class="pv-note" style="margin-top: 0">锁定后成本不可再改，单据可归档。内部核算单<b>没有「推送客户」动作</b>。</div>
        <div class="ui-desc pv-kv pv-kv--2" style="margin-top: 10px">
          <div class="ui-desc__item"><div class="ui-desc__label">内部成本</div><div class="ui-desc__value pv-strong">{{ money0(internalCost(lockTarget)) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">分摊</div><div class="ui-desc__value">{{ lockTarget.allocate || '按账期一次计入' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">成本归属</div><div class="ui-desc__value">{{ ownerOf(lockTarget) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">客户可见</div><div class="ui-desc__value"><UiTag text="不可见" type="danger" /></div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">账期 / 项目</div><div class="ui-desc__value">{{ lockTarget.period }} · {{ lockTarget.project }}</div></div>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="lockOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitLock">锁定成本</button>
      </template>
    </UiModal>

    <UiConfirm
      v-model="revertOpen"
      title="撤回结算单"
      :text="revertTarget ? `确认撤回 ${revertTarget.id}？` : ''"
      :extra="revertTarget ? `撤回后事件退回「待出账」（负数事件退回「待红冲」），可并入新事件重新出单；单号不复用、不生成 V2。${revertTarget.billId ? ` 关联账单号 ${revertTarget.billId} 同步作废。` : ''}` : ''"
      ok-text="确认撤回"
      danger
      @confirm="submitRevert"
    />

    <BillDetailModal v-model="detailOpen" :bill="current" />
    <ProjectDetailModal
      v-model="projectDetailOpen"
      :project-id="projectDetailId"
      initial-tab="bills"
      @navigate="onProjectNavigate"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiConfirm from '@/components/ui/UiConfirm.vue'
import StatStrip from '../components/StatStrip.vue'
import BillDetailModal from '../components/BillDetailModal.vue'
import ProjectDetailModal from '../components/ProjectDetailModal.vue'
import { useWelfareStore } from '@/stores/welfare'
import { tagType, money0, signed, qtyStr, todayStr } from '../status'
import {
  projAr, billReceivable, billInternalCost, billCost, billTax,
  billablePeriods, genPreview, projectSummaryRows, personPool
} from '../welfare'
import { toastOk, toastWarn, toastInfo } from '@/utils/toast'

const store = useWelfareStore()
const route = useRoute()
const router = useRouter()
const tab = ref('bill')
const err = ref('')

const clientName = (projectId) => {
  const p = store.projectById(projectId)
  return p ? store.clientById(p.customerId)?.short || '—' : '—'
}
const receivable = (b) => billReceivable(b)
const cost = (b) => billCost(b)
const internalCost = (b) => billInternalCost(b)
const sumOf = (b, nature) => (b.lines || []).filter((l) => l.nature === nature).reduce((s, l) => s + l.amount, 0)
const ownerOf = (b) => {
  const p = store.projectById(b.project)
  if (!p) return '—'
  return p.kind === '附加项' ? `并入主项目 ${p.parentId || '—'} 毛利` : `项目 ${p.id} 自营毛利`
}

/* ---------- 统计 ---------- */
const allAr = computed(() => {
  return store.projects.map((p) => projAr(store, p.id)).reduce((o, a) => ({
    total: o.total + a.total, pushed: o.pushed + a.pushed, ready: o.ready + a.ready,
    untouched: o.untouched + a.untouched, red: o.red + a.red, goods: o.goods + a.goods
  }), { total: 0, pushed: 0, ready: 0, untouched: 0, red: 0, goods: 0 })
})
const customerBills = computed(() => store.bills.filter((b) => b.kind !== '内部核算单'))
const internalBills = computed(() => store.bills.filter((b) => b.kind === '内部核算单'))
const feeAll = computed(() => customerBills.value.reduce((s, b) => s + sumOf(b, '自营收入'), 0))
const taxAll = computed(() => customerBills.value.reduce((s, b) => s + billTax(b), 0))
const internalCostAll = computed(() => internalBills.value.reduce((s, b) => s + internalCost(b), 0))
const customerReceivableAll = computed(() => customerBills.value.reduce((s, b) => s + receivable(b), 0))
const customerCount = computed(() => customerBills.value.length)
const internalCount = computed(() => internalBills.value.length)

const projectRows = computed(() => projectSummaryRows(store))
const projTotals = computed(() => projectRows.value.reduce((o, r) => ({
  total: o.total + r.ar.total, pushed: o.pushed + r.ar.pushed, ready: o.ready + r.ar.ready,
  untouched: o.untouched + r.ar.untouched, red: o.red + r.ar.red,
  cost: o.cost + r.cost, inner: o.inner + r.inner, tax: o.tax + r.tax,
  gross: o.gross + (r.addon ? 0 : r.gross),
  addonCost: o.addonCost + (r.addon ? r.inner : 0)
}), { total: 0, pushed: 0, ready: 0, untouched: 0, red: 0, cost: 0, inner: 0, tax: 0, gross: 0, addonCost: 0 }))

const billStatItems = computed(() => [
  { label: '应收合计', value: money0(allAr.value.total), foot: `含未触达 ${money0(allAr.value.untouched)}`, tone: 'primary' },
  { label: '待出账', value: signed(allAr.value.ready), tone: allAr.value.ready ? 'warn' : '' },
  { label: '未触达', value: money0(allAr.value.untouched) },
  { label: '待红冲', value: signed(allAr.value.red), tone: allAr.value.red ? 'danger' : '' },
  { label: '服务费收入', value: money0(feeAll.value), foot: `不含税 ${money0(feeAll.value / 1.06)}` },
  { label: '内部核算成本', value: money0(internalCostAll.value), foot: `个税 ${money0(taxAll.value)}` }
])
const projStatItems = computed(() => [
  { label: '应收合计', value: money0(projTotals.value.total), foot: `含未触达 ${money0(projTotals.value.untouched)}`, tone: 'primary' },
  { label: '已出账', value: money0(projTotals.value.pushed) },
  { label: '待出账', value: signed(projTotals.value.ready), tone: projTotals.value.ready ? 'warn' : '' },
  { label: '待红冲', value: signed(projTotals.value.red), tone: projTotals.value.red ? 'danger' : '' },
  { label: '自营毛利', value: signed(projTotals.value.gross) },
  { label: '成本归集（附加项）', value: money0(projTotals.value.addonCost) }
])
const statItems = computed(() => (tab.value === 'project' ? projStatItems.value : billStatItems.value))

/* ---------- 单据列表筛选与分页 ---------- */
const filters = reactive({ kind: '', state: '' })
const applied = reactive({ kind: '', state: '' })
const page = ref(1)
const size = ref(10)
const filteredBills = computed(() => {
  let list = store.bills.slice()
  if (applied.kind) list = list.filter((b) => b.kind === applied.kind)
  if (applied.state) list = list.filter((b) => b.state === applied.state)
  return list
})
const pageRows = computed(() => filteredBills.value.slice((page.value - 1) * size.value, page.value * size.value))
function applyBillFilter() {
  Object.assign(applied, filters)
  page.value = 1
}
function resetBillFilter() {
  Object.assign(filters, { kind: '', state: '' })
  applyBillFilter()
}
const projectPage = ref(1)
const projectSize = ref(10)
const projectPageRows = computed(() => projectRows.value.slice((projectPage.value - 1) * projectSize.value, projectPage.value * projectSize.value))

/* ---------- 人员结算与代扣 ---------- */
const taxRows = computed(() => {
  const fallbackNames = ['王强', '李娜', '周洁', '陈磊']
  const rows = []
  store.events.filter((e) => e.nature === '应税福利' && e.status !== '已作废').forEach((e) => {
    const n = Math.max(0, Math.abs(Number(e.qty) || 0))
    if (!n) return
    const pool = personPool(store, e.project).filter((p) => !['黄磊', '吴敏'].includes(p))
    const perAmt = Math.round(e.amount / n)
    const perTax = Math.round((e.tax || 0) / n)
    const done = ['已推送', '已入账单'].includes(e.status)
    for (let i = 0; i < n; i++) {
      rows.push({
        project: e.project,
        person: pool[i] || fallbackNames[i] || `员工 ${i + 1}`,
        item: `${e.line} · ${e.type} 1 份（${e.ref}）`,
        amount: perAmt,
        tax: perTax,
        state: done ? '推送客户代扣' : '待随单推送'
      })
    }
  })
  return rows
})

/* ---------- 生成账单 ---------- */
const genOpen = ref(false)
const genForm = reactive({ project: '', period: '' })
const genPeriods = computed(() => billablePeriods(store, genForm.project))
const projectAllPeriods = computed(() => billablePeriods(store, genForm.project))
const genModel = computed(() => (genForm.project && genForm.period ? genPreview(store, genForm.project, genForm.period) : { events: [], count: 0, dp: 0, goods: 0, cost: 0, fee: 0, isInner: false, total: 0 }))
const feeRate = computed(() => store.feeRateOf(genForm.project))
function periodPreview(period) {
  return genPreview(store, genForm.project, period)
}
function selectGenProject(pid, preferPeriod) {
  genForm.project = pid || ''
  const periods = billablePeriods(store, pid)
  genForm.period = preferPeriod && periods.includes(preferPeriod) ? preferPeriod : (periods[0] || '')
}
function openGen(projectId) {
  err.value = ''
  let pid = projectId ? String(projectId) : ''
  if (pid && !billablePeriods(store, pid).length) {
    toastWarn('没有待出账事件：批单生效 / 核销回传 / 到检完成后才产生可出账事件')
    return
  }
  if (!pid) {
    const cand = store.projects.find((p) => billablePeriods(store, p.id).length)
    if (!cand) {
      toastWarn('没有待出账事件：批单生效 / 核销回传 / 到检完成后才产生可出账事件')
      return
    }
    pid = cand.id
  }
  selectGenProject(pid)
  genOpen.value = true
}
function onGenProject() {
  selectGenProject(genForm.project)
  err.value = ''
}
function submitGen() {
  if (!genForm.project) { err.value = '请选择福利项目'; return }
  if (!genForm.period) { err.value = '该账期没有待出账事件'; return }
  const preview = { count: genModel.value.count, total: genModel.value.total }
  const id = store.createBill(genForm.project, genForm.period)
  if (!id) { err.value = '该账期没有待出账事件'; return }
  const bill = store.bills.find((b) => b.id === id)
  genOpen.value = false
  tab.value = 'bill'
  resetBillFilter()
  const inner = bill?.kind === '内部核算单'
  toastOk(`已生成 ${id}（${preview.count} 条事件，${money0(preview.total)}）${inner ? '，仅内部核算' : '，待推送账单管理'}`)
  if (bill) {
    current.value = bill
    detailOpen.value = true
  }
}

/* ---------- 红字单 ---------- */
const redOpen = ref(false)
const redForm = reactive({ project: '' })
const redProjects = computed(() => store.projects.filter((p) => store.events.some((e) => e.project === p.id && e.status === '待红冲')))
const redInfo = computed(() => {
  const p = redForm.project
  const events = store.events.filter((e) => e.project === p && e.status === '待红冲')
  const amt = events.reduce((s, e) => s + e.amount, 0)
  const rate = store.feeRateOf(p)
  const dp = events.filter((e) => e.nature === '代收代付').reduce((s, e) => s + e.amount, 0)
  const fee = Math.round((dp * rate) / 100)
  const original = store.bills.find((b) => b.project === p && b.kind !== '内部核算单' && b.docKind === '正数')
  return { events, amt, fee, original, total: amt + fee }
})
function openRed(projectId) {
  err.value = ''
  const list = redProjects.value
  if (!list.length) {
    toastWarn('没有待红冲的事件')
    return
  }
  const pid = projectId ? String(projectId) : ''
  if (pid && !list.some((p) => p.id === pid)) {
    toastWarn('该项目没有待红冲的事件')
    return
  }
  redForm.project = pid || list[0].id
  redOpen.value = true
}
function submitRed() {
  if (!redForm.project || !redInfo.value.events.length) { err.value = '没有待红冲的事件'; return }
  const info = redInfo.value
  const id = store.createRedBill(redForm.project)
  if (!id) { err.value = '没有待红冲的事件'; return }
  const bill = store.bills.find((b) => b.id === id)
  redOpen.value = false
  tab.value = 'bill'
  resetBillFilter()
  toastOk(`红字结算单 ${id} 已生成（${signed(info.total)}）`)
  if (bill) {
    current.value = bill
    detailOpen.value = true
  }
}

/* ---------- 推送 ---------- */
const pushOpen = ref(false)
const pushTarget = ref(null)
const pushRc = ref('')
function openPush(b) {
  if (b.kind === '内部核算单') { toastInfo('内部核算单不对客，没有推送动作（成本已计入项目核算）'); return }
  if (b.state !== '已生成') { toastInfo(`该单已推送，账单号 ${b.billId || '—'}`); return }
  pushTarget.value = b
  pushRc.value = store.nextRcNo(b.period)
  pushOpen.value = true
}
function submitPush() {
  if (!pushTarget.value) return
  const rc = store.pushBill(pushTarget.value.id)
  pushOpen.value = false
  toastOk(`已推送，账单号 ${rc}`)
}

const batchOpen = ref(false)
const batchRows = ref([])
function openBatch() {
  const todo = store.bills.filter((b) => b.kind !== '内部核算单' && b.state === '已生成')
  if (!todo.length) {
    toastWarn('没有待推送的客户账单')
    return
  }
  const counters = {}
  const rows = todo.map((b) => {
    const ym = String(b.period || '').replace('-', '')
    if (counters[ym] == null) {
      const prefix = `RC-${ym}-`
      counters[ym] = Math.max(0, ...store.bills
        .filter((x) => String(x.billId || '').startsWith(prefix))
        .map((x) => Number(/(\d+)$/.exec(x.billId || '')?.[1] || 0)))
    }
    counters[ym] += 1
    return { bill: b, rc: `RC-${ym}-${String(counters[ym]).padStart(3, '0')}` }
  })
  batchRows.value = rows
  batchOpen.value = true
}
function submitBatch() {
  const rows = batchRows.value.slice()
  let count = 0
  rows.forEach((r) => {
    if (store.pushBill(r.bill.id)) count += 1
  })
  batchOpen.value = false
  toastOk(`已推送 ${count} 张客户账单`)
}

/* ---------- 撤回 ---------- */
const revertOpen = ref(false)
const revertTarget = ref(null)
function askRevert(b) {
  if (b.invoiced) {
    toastWarn(`该单已开票（${b.invoiceNo}），只能红冲，不能撤回`)
    return
  }
  if (!['已生成', '已推送'].includes(b.state)) {
    toastWarn(`当前状态 ${b.state} 不可撤回`)
    return
  }
  revertTarget.value = b
  revertOpen.value = true
}
function submitRevert() {
  if (!revertTarget.value) return
  const res = store.revertBill(revertTarget.value.id)
  if (!res.ok) {
    toastWarn(res.message)
    return
  }
  toastOk(`已撤回 ${res.id}，事件退回待出账`)
  revertTarget.value = null
}

/* ---------- 开票 ---------- */
const invoiceOpen = ref(false)
const invoiceTarget = ref(null)
const invoiceForm = reactive({ no: '', date: todayStr() })
function openInvoice(b) {
  if (b.kind === '内部核算单') { toastInfo('内部核算单不开票'); return }
  if (b.state !== '已推送') { toastInfo('只有已推送的单据可以登记开票'); return }
  invoiceTarget.value = b
  invoiceForm.no = ''
  invoiceForm.date = todayStr()
  err.value = ''
  invoiceOpen.value = true
}
function submitInvoice() {
  if (!invoiceTarget.value) return
  const no = invoiceForm.no.trim()
  if (!no) { err.value = '发票号必填'; return }
  if (!/^\d{8}$/.test(no)) { err.value = '请输入 8 位发票号码，如 04512033'; return }
  if (!invoiceForm.date) { err.value = '请选择开票日期'; return }
  store.registerInvoice(invoiceTarget.value.id, no, invoiceForm.date)
  invoiceOpen.value = false
  toastOk(`${invoiceTarget.value.id} 已登记发票 ${no}，进入已入账单`)
}

/* ---------- 成本差异 ---------- */
const diffOpen = ref(false)
const diffTarget = ref(null)
const diffForm = reactive({ amt: '', reason: '' })
function openDiff(b) {
  if (b.kind === '内部核算单') { toastInfo('内部核算单无供应商对账差异'); return }
  diffTarget.value = b
  diffForm.amt = ''
  diffForm.reason = ''
  err.value = ''
  diffOpen.value = true
}
function submitDiff() {
  if (!diffTarget.value) return
  const amt = Number(diffForm.amt)
  if (!amt) { err.value = '请填写调整金额（不能为 0）'; return }
  if (!diffForm.reason.trim()) { err.value = '请填写差异原因'; return }
  const next = (Number(diffTarget.value.supDiff) || 0) + amt
  store.registerCostDiff(diffTarget.value.id, next, diffForm.reason.trim())
  diffOpen.value = false
  toastOk(`${diffTarget.value.id} 成本调整 ${signed(amt)}，客户应收不变`)
}

/* ---------- 应付 ---------- */
const apOpen = ref(false)
const apTarget = ref(null)
function openAp(b) {
  apTarget.value = b
  apOpen.value = true
}
function submitAp() {
  if (!apTarget.value) return
  const no = store.pushAp(apTarget.value.id)
  apOpen.value = false
  toastOk(`应付基准已推送，应付单号 ${no}`)
}

/* ---------- 成本锁定 ---------- */
const lockOpen = ref(false)
const lockTarget = ref(null)
function openLock(b) {
  if (b.kind !== '内部核算单') { toastInfo('客户账单不适用成本锁定'); return }
  lockTarget.value = b
  lockOpen.value = true
}
function submitLock() {
  if (!lockTarget.value) return
  store.lockInternalBill(lockTarget.value.id)
  const id = lockTarget.value.id
  const amount = internalCost(lockTarget.value)
  lockOpen.value = false
  toastOk(`内部核算单 ${id} 成本已锁定并归档（${money0(amount)}）`)
}

/* ---------- 明细与项目主档 ---------- */
const detailOpen = ref(false)
const current = ref(null)
function openDetail(b) {
  current.value = b
  detailOpen.value = true
}
const projectDetailOpen = ref(false)
const projectDetailId = ref('')
function openSettle(r) {
  projectDetailId.value = r.project
  projectDetailOpen.value = true
}
function onProjectNavigate({ page, query }) {
  projectDetailOpen.value = false
  router.push({ name: 'module-page', params: { module: 'welfare', page }, query: query || {} })
}

function applyRouteQuery() {
  let handled = false
  if (route.query.tab === 'project') {
    tab.value = 'project'
    handled = true
  }
  if (route.query.open) {
    const b = store.bills.find((x) => x.id === String(route.query.open))
    if (b) {
      tab.value = 'bill'
      openDetail(b)
    }
    handled = true
  }
  if (route.query.project && route.query.generate === '1') {
    tab.value = 'bill'
    openGen(String(route.query.project))
    handled = true
  } else if (route.query.project && route.query.red === '1') {
    tab.value = 'bill'
    openRed(String(route.query.project))
    handled = true
  }
  if (handled && Object.keys(route.query).length) {
    router.replace({ name: 'module-page', params: { module: 'welfare', page: '福利账单' } })
  }
}
onMounted(applyRouteQuery)
watch(() => route.fullPath, () => {
  if (route.params.module === 'welfare' && route.params.page === '福利账单') applyRouteQuery()
})
</script>

<style scoped>
.tabs-line {
  display: flex;
  gap: 26px;
  border-bottom: 1px solid #f0f0f0;
}
.tabs-line__tab {
  font-size: 13px;
  color: #595959;
  padding: 2px 0 9px;
  cursor: pointer;
  border-bottom: 2px solid transparent;
  margin-bottom: -1px;
}
.tabs-line__tab.is-on {
  color: #1677ff;
  font-weight: 600;
  border-bottom-color: #1677ff;
}
.bill-id {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
}
.bill-ops {
  justify-content: flex-end;
  flex-wrap: wrap;
  row-gap: 2px;
}
.pv-warn {
  color: #cf1322;
}
.pv-muted {
  color: #8c8c8c;
}
.total-row td {
  background: #fafafa;
  border-top: 1px solid #e8e8e8;
}
.sum-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 22px;
  padding: 10px 14px;
  margin-bottom: 12px;
  background: #fafafa;
  border: 1px solid #f0f0f0;
  border-radius: 6px;
  font-size: 13px;
}
.sum-row__k {
  color: #8c8c8c;
  margin-right: 6px;
}
.sum-row__v {
  color: #262626;
  font-weight: 600;
}

.pv-note {
  display: block;
  padding: 9px 12px;
  border: 1px dashed #d9d9d9;
  border-radius: 8px;
  background: #fafafa;
  color: #595959;
  font-size: 12px;
  line-height: 1.75;
}
.pv-note b {
  color: #262626;
}
</style>
