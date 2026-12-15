<template>
  <div>
    <PageHead title="培训出账">
      <button type="button" class="ui-btn ui-btn--default" @click="toastOk('对账表导出任务已生成')">导出对账</button>
    </PageHead>

    <div class="page-tabs">
      <span class="page-tab" :class="{ 'is-on': tab === 'project' }" @click="tab = 'project'">项目汇总</span>
      <span class="page-tab" :class="{ 'is-on': tab === 'ledger' }" @click="tab = 'ledger'">结算单台账（{{ store.settles.length }}）</span>
    </div>

    <StatStrip :items="statItems" />

    <template v-if="tab === 'project'">
      <div class="ui-card" style="margin-bottom: 12px">
        <div class="ui-card__body" style="padding-bottom: 12px">
          <div class="pv-toolbar">
            <div class="pv-filters">
              <div class="pv-filter">
                <span class="pv-filter__label">项目</span>
                <select v-model="filters.projectId" class="ui-select pv-filter__ctrl" style="min-width: 220px" @change="apply">
                  <option value="">全部</option>
                  <option v-for="p in store.projects" :key="p.id" :value="p.id">{{ p.id }} · {{ p.customer }}</option>
                </select>
              </div>
              <div class="pv-filter">
                <span class="pv-filter__label">状态</span>
                <select v-model="filters.status" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="apply">
                  <option value="">全部</option>
                  <option value="未生成">未生成</option>
                  <option value="已生成">已生成</option>
                  <option value="已推送">已推送</option>
                  <option value="已入账单">已入账单</option>
                </select>
              </div>
              <div class="pv-filter">
                <span class="pv-filter__label">关键字</span>
                <input v-model="filters.kw" class="ui-input pv-filter__ctrl" placeholder="项目 / 客户 / 合同" @keyup.enter="apply" />
              </div>
              <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
              <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
            </div>
          </div>
        </div>
      </div>

      <div class="ui-card">
        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead>
              <tr>
                <th>项目</th>
                <th>客户 / 合同</th>
                <th>计费口径</th>
                <th class="pv-num">应收</th>
                <th class="pv-num">已出账</th>
                <th class="pv-num">待出账</th>
                <th class="pv-num">未触达</th>
                <th class="pv-num">待红冲</th>
                <th>结算单</th>
                <th style="text-align: right">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="p in rows" :key="p.id">
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-strong">{{ p.id }}</div>
                    <div class="pv-cell__sub">{{ p.name }}</div>
                  </div>
                </td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main">{{ p.customer }}</div>
                    <div class="pv-cell__sub">{{ p.contractNo || '无合同' }}</div>
                  </div>
                </td>
                <td>{{ agg(p).scope }}</td>
                <td class="pv-num">{{ agg(p).billing ? money(agg(p).ar) : '—' }}</td>
                <td class="pv-num">{{ agg(p).billing ? money(agg(p).pushed) : '—' }}</td>
                <td class="pv-num" :style="agg(p).ready ? 'color:#d46b08' : ''">{{ agg(p).ready ? money(agg(p).ready) : '—' }}</td>
                <td class="pv-num" :style="agg(p).untouched ? 'color:#d46b08' : ''">{{ agg(p).untouched ? money(agg(p).untouched) : '—' }}</td>
                <td class="pv-num" :style="agg(p).toRed ? 'color:#cf1322' : ''">{{ agg(p).toRed ? signed(agg(p).toRed) : '—' }}</td>
                <td>
                  <template v-if="agg(p).settle">
                    <div class="pv-strong">{{ agg(p).settle.id }}</div>
                    <div class="pv-cell__sub"><UiTag :text="agg(p).settle.status" :type="tagType(agg(p).settle.status)" /></div>
                  </template>
                  <span v-else style="color: #8c8c8c">未生成</span>
                </td>
                <td>
                  <div class="pv-ops">
                    <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openProject(p)">查看</button>
                    <button v-if="canGenerate(p)" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openGen(p)">生成结算单</button>
                    <button v-if="agg(p).toRed < 0" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openRed(p)">生成红字单</button>
                  </div>
                </td>
              </tr>
              <tr v-if="!rows.length"><td colspan="10" class="pv-empty-cell">没有符合条件的项目</td></tr>
            </tbody>
          </table>
        </div>
        <UiPager v-model:page="page" v-model:size="size" :total="rows.length" />
      </div>
    </template>

    <template v-else>
      <div class="ui-card" style="margin-bottom: 12px">
        <div class="ui-card__body" style="padding-bottom: 12px">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">账期</span>
              <select v-model="lFilters.period" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="applyL">
                <option value="">全部</option>
                <option v-for="x in periods" :key="x" :value="x">{{ x }}</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">状态</span>
              <select v-model="lFilters.status" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="applyL">
                <option value="">全部</option>
                <option value="已生成">已生成</option>
                <option value="已推送">已推送</option>
                <option value="已入账单">已入账单</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">类型</span>
              <select v-model="lFilters.kind" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="applyL">
                <option value="">全部</option>
                <option value="正数">正数</option>
                <option value="红字">红字</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">客户</span>
              <select v-model="lFilters.customer" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="applyL">
                <option value="">全部</option>
                <option v-for="c in customers" :key="c" :value="c">{{ c }}</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">关键字</span>
              <input v-model="lFilters.kw" class="ui-input pv-filter__ctrl" placeholder="结算单号 / 项目 / 账单号 / 发票号" @keyup.enter="applyL" />
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="applyL">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="resetL">重置</button>
          </div>
        </div>
      </div>

      <div class="ui-card">
        <div class="ui-card__body" style="padding-bottom: 10px">
          <div class="pv-toolbar" style="margin-bottom: 0">
            <div class="pv-filters">
              <span class="pv-strong">结算单台账</span>
              <span class="pv-muted-note">按「项目 + 归集账期」出单，一张单只对一个客户一个账期</span>
            </div>
          </div>
        </div>
        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead>
              <tr>
                <th style="width: 36px">
                  <input type="checkbox" :checked="allSelected" :disabled="!ledgerRows.length" @change="toggleAll($event.target.checked)" />
                </th>
                <th>结算单</th>
                <th>项目 / 客户</th>
                <th>账期</th>
                <th>类型</th>
                <th class="pv-num">金额（含税）</th>
                <th class="pv-num">税额</th>
                <th>状态</th>
                <th>账单号 / 发票</th>
                <th style="text-align: right">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="s in ledgerRows" :key="s.id">
                <td><input type="checkbox" :checked="!!sel[s.id]" @change="toggleSel(s.id, $event.target.checked)" /></td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-strong">{{ s.id }}</div>
                    <div v-if="s.redOf" class="pv-cell__sub">冲 {{ s.redOf }}</div>
                    <div v-else-if="s.pushedAt" class="pv-cell__sub">推送 {{ s.pushedAt }}</div>
                  </div>
                </td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main">{{ s.projectId }}</div>
                    <div class="pv-cell__sub">{{ store.projectById(s.projectId)?.customer || '—' }}</div>
                  </div>
                </td>
                <td>{{ s.period }}</td>
                <td><UiTag :text="s.kind" :type="s.kind === '红字' ? 'danger' : 'default'" /></td>
                <td class="pv-num" :style="settleAmount(s) < 0 ? 'color:#cf1322' : ''">{{ signed(settleAmount(s)) }}</td>
                <td class="pv-num">{{ signed(settleTax(s)) }}</td>
                <td><UiTag :text="s.status" :type="tagType(s.status)" /></td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main">{{ s.billId || '—' }}</div>
                    <div class="pv-cell__sub">{{ s.invoiced ? s.invoiceNo : '未开票' }}</div>
                  </div>
                </td>
                <td>
                  <div class="pv-ops">
                    <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openSettle(s)">明细</button>
                    <button v-if="s.status === '已生成'" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openPush(s)">推送</button>
                    <button v-if="canRevert(s)" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openRevert([s])">撤回</button>
                    <button v-if="s.status === '已推送'" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openDeliver(s)">入账单</button>
                    <button v-if="s.status === '已入账单' && !s.invoiced" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openInvoice(s)">登记发票</button>
                    <button v-if="canRed(s)" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openRed(store.projectById(s.projectId))">红冲</button>
                  </div>
                </td>
              </tr>
              <tr v-if="!ledgerRows.length"><td colspan="10" class="pv-empty-cell">还没有结算单：先到「项目汇总」把已结课的班期出成结算单</td></tr>
            </tbody>
          </table>
        </div>
        <div class="ledger-foot">
          <span class="pv-muted-note">
            共 {{ ledgerRows.length }} 张 · 合计 {{ money(ledgerSum) }}　｜　可推送 {{ pushableRows.length }} 张 {{ money(pushableSum) }}　｜　已开票 {{ invoicedCount }} 张（只能红冲，不能撤回）
          </span>
          <div class="pv-ops">
            <span class="pv-muted-note">已选 {{ selectedRows.length }} 张 · {{ money(selectedSum) }}</span>
            <button type="button" class="ui-btn ui-btn--default ui-btn--sm" :disabled="!selectedRows.length" @click="batchRevert">批量撤回</button>
            <button type="button" class="ui-btn ui-btn--primary ui-btn--sm" :disabled="!selectedRows.length" @click="batchPush">批量推送</button>
          </div>
        </div>
      </div>
    </template>

    <UiModal v-model="projectOpen" :title="current ? `${current.id} · 出账明细` : '出账明细'" size="xl">
      <template v-if="current">
        <div class="ui-desc pv-kv pv-kv--4" style="margin-bottom: 12px">
          <div class="ui-desc__item"><div class="ui-desc__label">客户 / 合同</div><div class="ui-desc__value">{{ current.customer }} · {{ current.contractNo || '无合同' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">计费口径</div><div class="ui-desc__value">{{ agg(current).scope }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">应收合计（含税）</div><div class="ui-desc__value pv-strong">{{ money(agg(current).ar) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">待红冲</div><div class="ui-desc__value">{{ agg(current).toRed ? signed(agg(current).toRed) : '—' }}</div></div>
        </div>
        <div class="ui-desc pv-kv pv-kv--4" style="margin-bottom: 12px">
          <div class="ui-desc__item"><div class="ui-desc__label">已出账</div><div class="ui-desc__value">{{ money(agg(current).pushed) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">待出账</div><div class="ui-desc__value">{{ money(agg(current).ready) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">未触达</div><div class="ui-desc__value">{{ money(agg(current).untouched) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">结算单</div><div class="ui-desc__value">{{ agg(current).settles.map((x) => x.id).join('、') || '未生成' }}</div></div>
        </div>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead><tr><th>事件号 / 类型</th><th>日期</th><th>课程 / 班期</th><th class="pv-num">人数</th><th class="pv-num">金额</th><th class="pv-num">税额</th><th>状态</th><th>结算单</th></tr></thead>
            <tbody>
              <tr v-for="e in eventsOf(current)" :key="e.id">
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-strong">{{ e.id }}</div>
                    <div class="pv-cell__sub">{{ e.type }}</div>
                  </div>
                </td>
                <td>{{ e.date || '—' }}</td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main">{{ e.course }}</div>
                    <div class="pv-cell__sub">{{ e.classId || '—' }}</div>
                  </div>
                </td>
                <td class="pv-num">{{ e.qty }}</td>
                <td class="pv-num" :style="e.amount < 0 ? 'color:#cf1322' : ''">{{ signed(e.amount) }}</td>
                <td class="pv-num">{{ signed(e.tax) }}</td>
                <td><UiTag :text="e.status" :type="tagType(e.status)" /></td>
                <td>{{ e.settleId || '—' }}</td>
              </tr>
              <tr v-if="!eventsOf(current).length"><td colspan="8" class="pv-empty-cell">该项目无出账事件</td></tr>
            </tbody>
          </table>
        </div>
        <p class="pv-muted-note" style="margin-top: 10px">只读视图：生成结算单、推送、撤回与红冲在项目汇总与结算单台账中操作。</p>
      </template>
      <template #footer><button type="button" class="ui-btn ui-btn--default" @click="projectOpen = false">关闭</button></template>
    </UiModal>

    <UiModal v-model="genOpen" :title="genProject ? `生成项目结算单 · ${genProject.id}` : '生成结算单'" size="lg">
      <template v-if="genProject">
        <div class="ui-alert ui-alert--info" style="margin-bottom: 12px">
          项目 <b>{{ genProject.id }}</b> · {{ genProject.name }} · 客户 {{ genProject.customer }}
          <span style="margin-left: 8px; color: #8c8c8c">{{ genProject.planId || '无方案' }} / {{ genProject.contractNo || '无合同' }} · 税点 {{ genProject.taxRate || 6 }}% · 账期 {{ genProject.payTerm || 0 }} 天</span>
        </div>
        <label class="ui-field" style="max-width: 420px">
          <span class="ui-field__label ui-field__label--required">归集账期</span>
          <select v-model="genPeriod" class="ui-select">
            <option v-for="x in genPeriods" :key="x" :value="x">{{ x }}（{{ genCalc(x).count }} 条 · {{ money(genCalc(x).amount) }}）</option>
          </select>
          <span class="pv-muted-note">归集口径 = 班期结课日所在月，不取开班日、不取推送日</span>
        </label>
        <div class="pv-table-wrap pv-table-wrap--fit" style="margin-top: 12px">
          <table class="ui-table">
            <thead><tr><th>课程包 / 班期</th><th class="pv-num">计费人数</th><th class="pv-num">含人数</th><th class="pv-num">单价</th><th class="pv-num">含税金额</th></tr></thead>
            <tbody>
              <tr v-for="e in genEvents" :key="e.id">
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main">{{ e.course }}</div>
                    <div class="pv-cell__sub">{{ e.classId || '—' }} · {{ e.type }}</div>
                  </div>
                </td>
                <td class="pv-num">{{ e.qty }}</td>
                <td class="pv-num">{{ e.include > 0 ? `含 ${e.include} 人` : '—' }}</td>
                <td class="pv-num">{{ money(e.price) }}</td>
                <td class="pv-num">{{ money(e.amount) }}</td>
              </tr>
              <tr v-if="!genEvents.length"><td colspan="5" class="pv-empty-cell">该账期没有可出账事件</td></tr>
            </tbody>
          </table>
        </div>
        <div class="ui-desc pv-kv pv-kv--2" style="margin-top: 10px">
          <div class="ui-desc__item"><div class="ui-desc__label">服务费合计（自营收入）</div><div class="ui-desc__value pv-strong">{{ money(genCalc(genPeriod).amount) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">其中税额</div><div class="ui-desc__value">{{ money(genCalc(genPeriod).tax) }}</div></div>
        </div>
        <div class="ui-alert ui-alert--info" style="margin-top: 12px">
          只收「待出账」事件；未触达（班期未结课）与待红冲（原单已开票）不会进本单。
          <template v-if="genPeriods.length > 1"> 当前还有 {{ genPeriods.length - 1 }} 个账期可选，本次生成后请再对本项目生成一次。</template>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="genOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" :disabled="!genEvents.length" @click="submitGen">生成结算单</button>
      </template>
    </UiModal>

    <UiModal v-model="pushOpen" :title="pushTargets.length > 1 ? `批量推送 ${pushTargets.length} 张结算单` : `推送结算单 ${pushTargets[0]?.id || ''}`" size="sm">
      <div class="ui-alert ui-alert--info" style="margin-bottom: 10px">
        推送后状态变「已推送」并回写账单号，事件同步为已推送；客户账单仍由账单管理生成（RC-账期-序号）。
      </div>
      <div v-for="s in pushTargets" :key="s.id" class="ui-desc pv-kv pv-kv--2" style="margin-bottom: 6px">
        <div class="ui-desc__item"><div class="ui-desc__label">结算单</div><div class="ui-desc__value">{{ s.id }} · {{ signed(settleAmount(s)) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">将生成账单号</div><div class="ui-desc__value">{{ nextBillId(s.period) }}</div></div>
      </div>
      <p v-if="pushSkip" class="pv-muted-note">另有 {{ pushSkip }} 张不是「已生成」状态，将跳过。</p>
      <div class="ui-alert ui-alert--info" style="margin-top: 10px">
        培训账单只有「服务费 · 自营收入」一条，没有代收代付。推送后由账单管理按「同一客户 + 同一账期」与其他来源账单组合开票。
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="pushOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitPush">推送</button>
      </template>
    </UiModal>

    <UiModal v-model="revertOpen" :title="revertTargets.length > 1 ? `批量撤回 ${revertTargets.length} 张结算单` : `撤回结算单 ${revertTargets[0]?.id || ''}`" size="sm">
      <div class="ui-alert ui-alert--warning" style="margin-bottom: 10px">
        撤回后事件退回「待出账」/「待红冲」，可并入新事件重出新单；单据号不生成 V2。已开票的单据不能撤回，只能红冲。
      </div>
      <div v-for="s in revertTargets" :key="s.id" class="pv-muted-note" style="margin-bottom: 4px">
        {{ s.id }} · {{ signed(settleAmount(s)) }}{{ s.billId ? ` · 账单管理侧的 ${s.billId} 同时作废` : '' }}
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="revertOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitRevert">确认撤回</button>
      </template>
    </UiModal>

    <UiModal v-model="deliverOpen" :title="deliverSettle ? `入账单确认 · ${deliverSettle.id}` : '入账单确认'" size="sm">
      <div v-if="deliverSettle" class="ui-alert ui-alert--info" style="margin-bottom: 10px">
        账单管理侧已受理账单 <b>{{ deliverSettle.billId }}</b>（{{ deliverSettle.period }}，{{ signed(settleAmount(deliverSettle)) }}），回写结算单为「已入账单」。
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="deliverOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitDeliver">确认入账单</button>
      </template>
    </UiModal>

    <UiModal v-model="redOpen" :title="redProject ? `生成红字结算单 · ${redProject.id}` : '生成红字单'" size="lg">
      <template v-if="redProject">
        <div class="ui-alert ui-alert--info" style="margin-bottom: 10px">
          项目 <b>{{ redProject.id }}</b> · {{ redProject.name }} · 红字单独立成单，不与下期正数账单组合抵减
        </div>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead><tr><th>事件</th><th>课程 / 班期</th><th class="pv-num">人数</th><th class="pv-num">金额</th></tr></thead>
            <tbody>
              <tr v-for="e in redEvents" :key="e.id">
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-strong">{{ e.id }}</div>
                    <div class="pv-cell__sub">{{ e.type }}</div>
                  </div>
                </td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main">{{ e.course }}</div>
                    <div class="pv-cell__sub">{{ e.classId || '—' }}</div>
                  </div>
                </td>
                <td class="pv-num">{{ e.qty }}</td>
                <td class="pv-num" style="color: #cf1322">{{ signed(e.amount) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="ui-desc pv-kv pv-kv--2" style="margin-top: 10px">
          <div class="ui-desc__item"><div class="ui-desc__label">红字金额</div><div class="ui-desc__value pv-strong">{{ signed(redTotal) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">其中税额</div><div class="ui-desc__value">{{ signed(redTax) }}</div></div>
        </div>
        <label class="ui-field" style="margin-top: 10px">
          <span class="ui-field__label">红冲说明</span>
          <textarea v-model="redReason" class="ui-textarea" rows="2" placeholder="如：学员退班，冲抵已确认人数"></textarea>
        </label>
        <div class="ui-alert ui-alert--warning" style="margin-top: 10px">
          原单已开票，税上不能在下期票里抵减，因此必须单独出一张红字结算单与红字发票。红冲单的金额为负数，账单管理侧按「红字」票据类型处理。
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="redOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitRed">生成红字单</button>
      </template>
    </UiModal>

    <UiModal v-model="invoiceOpen" title="登记发票" size="sm">
      <p style="margin: 0 0 12px; color: #595959">结算单 {{ invoiceSettle?.id }} · {{ invoiceSettle ? signed(settleAmount(invoiceSettle)) : '' }}</p>
      <label class="ui-field">
        <span class="ui-field__label ui-field__label--required">发票号码</span>
        <input v-model="invoiceNo" class="ui-input" placeholder="8 位发票号码" />
      </label>
      <p v-if="err" class="ui-field__error" style="margin-top: 8px">{{ err }}</p>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="invoiceOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitInvoice">登记</button>
      </template>
    </UiModal>

    <UiModal v-model="settleOpen" :title="currentSettle ? `结算单 ${currentSettle.id}` : '结算单明细'" size="xl">
      <template v-if="currentSettle">
        <div class="ui-desc pv-kv pv-kv--4" style="margin-bottom: 12px">
          <div class="ui-desc__item"><div class="ui-desc__label">项目 / 客户</div><div class="ui-desc__value">{{ currentSettle.projectId }} · {{ store.projectById(currentSettle.projectId)?.customer || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">账期 / 类型</div><div class="ui-desc__value">{{ currentSettle.period }} · {{ currentSettle.kind }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">金额（含税）</div><div class="ui-desc__value pv-strong">{{ signed(settleAmount(currentSettle)) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">其中税额</div><div class="ui-desc__value">{{ signed(settleTax(currentSettle)) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value"><UiTag :text="currentSettle.status" :type="tagType(currentSettle.status)" /></div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">账单号</div><div class="ui-desc__value">{{ currentSettle.billId || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">开票</div><div class="ui-desc__value">{{ currentSettle.invoiced ? `已开票 ${currentSettle.invoiceNo}` : '未开票' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">推送 / 红冲来源</div><div class="ui-desc__value">{{ currentSettle.pushedAt || '—' }}{{ currentSettle.redOf ? ` · 冲 ${currentSettle.redOf}` : '' }}</div></div>
        </div>
        <p v-if="currentSettle.voidReason" class="pv-muted-note" style="margin-bottom: 10px">红冲说明：{{ currentSettle.voidReason }}</p>
        <div class="ui-tabs" style="margin-bottom: 12px">
          <button
            v-for="t in SETTLE_TABS"
            :key="t"
            type="button"
            class="ui-tabs__tab"
            :aria-selected="stab === t"
            @click="stab = t"
          >{{ t }}</button>
        </div>
        <template v-if="stab === '计费事件'">
          <div class="pv-table-wrap pv-table-wrap--fit">
            <table class="ui-table">
              <thead><tr><th>事件 / 类型</th><th>课程 / 班期</th><th class="pv-num">人数</th><th class="pv-num">金额</th><th class="pv-num">税额</th><th>状态</th></tr></thead>
              <tbody>
                <tr v-for="e in settleEvents" :key="e.id">
                  <td>
                    <div class="pv-cell">
                      <div class="pv-cell__main pv-strong">{{ e.id }}</div>
                      <div class="pv-cell__sub">{{ e.type }} · {{ e.period }}</div>
                    </div>
                  </td>
                  <td>
                    <div class="pv-cell">
                      <div class="pv-cell__main">{{ e.course }}</div>
                      <div class="pv-cell__sub">{{ e.classId || '—' }}</div>
                    </div>
                  </td>
                  <td class="pv-num">{{ e.qty }}</td>
                  <td class="pv-num">{{ signed(e.amount) }}</td>
                  <td class="pv-num">{{ signed(e.tax) }}</td>
                  <td><UiTag :text="e.status" :type="tagType(e.status)" /></td>
                </tr>
                <tr v-if="!settleEvents.length"><td colspan="6" class="pv-empty-cell">该结算单暂无计费事件</td></tr>
              </tbody>
            </table>
          </div>
        </template>
        <template v-else-if="stab === '学员名单'">
          <div class="pv-table-wrap pv-table-wrap--fit">
            <table class="ui-table">
              <thead><tr><th>学员</th><th>班期</th><th>考核结论</th><th>证书</th><th>状态</th></tr></thead>
              <tbody>
                <tr v-for="e in settleStudents" :key="e.id">
                  <td>
                    <div class="pv-cell">
                      <div class="pv-cell__main pv-strong">{{ e.name }}</div>
                      <div class="pv-cell__sub">{{ e.idNo }}</div>
                    </div>
                  </td>
                  <td>{{ e.classId }}</td>
                  <td>{{ e.conclusion || '—' }}</td>
                  <td>{{ e.certNo || '—' }}</td>
                  <td><UiTag :text="e.status" :type="tagType(e.status)" /></td>
                </tr>
                <tr v-if="!settleStudents.length"><td colspan="5" class="pv-empty-cell">该结算单暂无学员名单</td></tr>
              </tbody>
            </table>
          </div>
        </template>
        <template v-else>
          <div class="pv-table-wrap pv-table-wrap--fit">
            <table class="ui-table">
              <thead><tr><th>人员 / 主体</th><th>主体类型</th><th>课程 / 班期</th><th class="pv-num">税前</th><th class="pv-num">代扣个税</th><th class="pv-num">实付</th><th>状态</th></tr></thead>
              <tbody>
                <tr v-for="x in settlePayrolls" :key="x.id">
                  <td>{{ x.personName }}</td>
                  <td>{{ x.subject }}</td>
                  <td>{{ x.courseName }} · {{ x.classId || '—' }}</td>
                  <td class="pv-num">{{ money(x.gross) }}</td>
                  <td class="pv-num">{{ money(x.tax) }}</td>
                  <td class="pv-num">{{ money(x.net) }}</td>
                  <td><UiTag :text="x.status" :type="tagType(x.status)" /></td>
                </tr>
                <tr v-if="!settlePayrolls.length"><td colspan="7" class="pv-empty-cell">该结算单暂无讲师课酬</td></tr>
              </tbody>
            </table>
          </div>
          <p class="pv-muted-note" style="margin-top: 8px">课酬是成本，不参与账单金额；内部员工随工资发放、外部个人代扣劳务报酬、培训机构走对公发票。</p>
        </template>
      </template>
      <template #footer><button type="button" class="ui-btn ui-btn--default" @click="settleOpen = false">关闭</button></template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import StatStrip from '../components/StatStrip.vue'
import { useTrainingStore } from '@/stores/training'
import { tagType, money, signed, eventAgg } from '../status'
import { toastOk, toastErr } from '@/utils/toast'

const store = useTrainingStore()
const tab = ref('project')
const filters = reactive({ projectId: '', status: '', kw: '' })
const applied = reactive({ projectId: '', status: '', kw: '' })
const page = ref(1)
const size = ref(10)

function eventsOf(p) {
  return store.eventsOfProject(p.id)
}
function agg(p) {
  const evs = eventsOf(p)
  const a = eventAgg(evs)
  const settle = store.settleOfProject(p.id)
  const settles = store.allSettlesOfProject(p.id)
  const allIncluded = evs.length > 0 && evs.every((e) => e.status === '不单独出账')
  const billing = !allIncluded && (evs.some((e) => e.status !== '不单独出账') || (evs.length === 0 && !!p.planId && p.bizType !== '内部培训'))
  const plan = store.planById(p.planId)
  let scope = '无方案 · 只进成本'
  if (allIncluded) scope = '含在服务费'
  else if (plan) {
    const dirs = [...new Set(store.classesOfProject(p.id).map((c) => c.dir).filter(Boolean))]
    const dir = dirs.length > 1 ? '多口径' : (dirs[0] || '客户付费')
    scope = `${(plan.items || []).length} 个课程包 · ${dir}`
  }
  return { ...a, settle, settles, scope, billing }
}
function canGenerate(p) {
  return agg(p).billing && store.billablePeriods(p.id).length > 0
}
function settleAmount(s) {
  return Math.round(store.eventsOfSettle(s.id).reduce((n, e) => n + (Number(e.amount) || 0), 0) * 100) / 100
}
function settleTax(s) {
  return Math.round(store.eventsOfSettle(s.id).reduce((n, e) => n + (Number(e.tax) || 0), 0) * 100) / 100
}

const rows = computed(() => {
  let list = store.projects.slice()
  if (applied.projectId) list = list.filter((p) => p.id === applied.projectId)
  if (applied.status) {
    list = list.filter((p) => (agg(p).settle ? agg(p).settle.status : '未生成') === applied.status)
  }
  if (applied.kw) {
    const k = applied.kw.toLowerCase()
    list = list.filter((p) => `${p.id} ${p.name} ${p.customer} ${p.contractNo}`.toLowerCase().includes(k))
  }
  return list
})

/* ---------- 台账 ---------- */
const lFilters = reactive({ period: '', status: '', kind: '', customer: '', kw: '' })
const lApplied = reactive({ period: '', status: '', kind: '', customer: '', kw: '' })
const sel = reactive({})
const periods = computed(() => [...new Set(store.settles.map((s) => s.period))].filter(Boolean).sort().reverse())
const customers = computed(() => [...new Set(store.settles.map((s) => store.projectById(s.projectId)?.customer).filter(Boolean))])

const ledgerRows = computed(() => {
  let list = store.settles.slice()
  if (lApplied.period) list = list.filter((s) => s.period === lApplied.period)
  if (lApplied.status) list = list.filter((s) => s.status === lApplied.status)
  if (lApplied.kind) list = list.filter((s) => s.kind === lApplied.kind)
  if (lApplied.customer) list = list.filter((s) => store.projectById(s.projectId)?.customer === lApplied.customer)
  if (lApplied.kw) {
    const k = lApplied.kw.toLowerCase()
    list = list.filter((s) => {
      const p = store.projectById(s.projectId)
      return `${s.id} ${s.projectId} ${s.billId || ''} ${s.invoiceNo || ''} ${p?.name || ''} ${p?.customer || ''}`.toLowerCase().includes(k)
    })
  }
  return list
})
function applyL() {
  Object.assign(lApplied, lFilters)
}
function resetL() {
  Object.assign(lFilters, { period: '', status: '', kind: '', customer: '', kw: '' })
  applyL()
}
function canRevert(s) {
  return !s.invoiced && ['已生成', '已推送'].includes(s.status)
}
function canRed(s) {
  if (!(s.status === '已推送' || s.status === '已入账单')) return false
  if (!s.invoiced) return false
  const p = store.projectById(s.projectId)
  return !!p && eventsOf(p).some((e) => e.status === '待红冲')
}
const selectedRows = computed(() => ledgerRows.value.filter((s) => sel[s.id]))
const selectedSum = computed(() => Math.round(selectedRows.value.reduce((a, s) => a + settleAmount(s), 0) * 100) / 100)
const allSelected = computed(() => ledgerRows.value.length > 0 && ledgerRows.value.every((s) => sel[s.id]))
const ledgerSum = computed(() => Math.round(ledgerRows.value.reduce((a, s) => a + settleAmount(s), 0) * 100) / 100)
const pushableRows = computed(() => ledgerRows.value.filter((s) => s.status === '已生成'))
const pushableSum = computed(() => Math.round(pushableRows.value.reduce((a, s) => a + settleAmount(s), 0) * 100) / 100)
const invoicedCount = computed(() => ledgerRows.value.filter((s) => s.invoiced).length)
function toggleSel(id, on) {
  if (on) sel[id] = true
  else delete sel[id]
}
function toggleAll(on) {
  ledgerRows.value.forEach((s) => {
    if (on) sel[s.id] = true
    else delete sel[s.id]
  })
}

function apply() {
  Object.assign(applied, filters)
  page.value = 1
}
function reset() {
  Object.assign(filters, { projectId: '', status: '', kw: '' })
  apply()
}

const statItems = computed(() => {
  let ar = 0
  let pushed = 0
  let ready = 0
  let untouched = 0
  let toRed = 0
  store.projects.forEach((p) => {
    const a = agg(p)
    if (!a.billing) return
    ar += a.ar
    pushed += a.pushed
    ready += a.ready
    untouched += a.untouched
    toRed += a.toRed
  })
  const r2 = (n) => Math.round(n * 100) / 100
  return [
    { label: '应收合计', value: money(r2(ar)) },
    { label: '已出账', value: money(r2(pushed)), tone: 'success' },
    { label: '待出账', value: money(r2(ready)), tone: 'warn' },
    { label: '未触达', value: money(r2(untouched)), tone: 'warn' },
    { label: '待红冲', value: signed(r2(toRed)), tone: toRed ? 'danger' : '' },
    { label: '结算单', value: `${store.settles.length}<span style="font-size:12px;font-weight:400"> 张</span>` }
  ]
})

/* ---------- 项目出账明细 ---------- */
const projectOpen = ref(false)
const current = ref(null)
function openProject(p) {
  current.value = p
  projectOpen.value = true
}

/* ---------- 生成结算单 ---------- */
const genOpen = ref(false)
const genProject = ref(null)
const genPeriod = ref('')
const genPeriods = computed(() => (genProject.value ? store.billablePeriods(genProject.value.id) : []))
const genEvents = computed(() => {
  if (!genProject.value) return []
  return eventsOf(genProject.value).filter((e) => e.status === '待出账' && e.period === genPeriod.value)
})
function genCalc(period) {
  const evs = genProject.value ? eventsOf(genProject.value).filter((e) => e.status === '待出账' && e.period === period) : []
  return {
    count: evs.length,
    amount: Math.round(evs.reduce((a, e) => a + (Number(e.amount) || 0), 0) * 100) / 100,
    tax: Math.round(evs.reduce((a, e) => a + (Number(e.tax) || 0), 0) * 100) / 100
  }
}
function openGen(p) {
  const ps = store.billablePeriods(p.id)
  if (!ps.length) { toastErr('没有可出账的班期结课事件'); return }
  genProject.value = p
  genPeriod.value = ps[0]
  genOpen.value = true
}
function submitGen() {
  const p = genProject.value
  if (!p || !genEvents.value.length) { toastErr('该账期没有可出账事件'); return }
  const id = store.generateSettle(p.id, genPeriod.value)
  genOpen.value = false
  toastOk(`结算单 ${id} 已生成（${genEvents.value.length} 条事件），在台账里推送`)
  tab.value = 'ledger'
  Object.keys(sel).forEach((k) => delete sel[k])
  if (id) sel[id] = true
}

/* ---------- 推送 ---------- */
const pushOpen = ref(false)
const pushTargets = ref([])
const pushSkip = ref(0)
function nextBillId(period) {
  return store.nextBillId(period)
}
function openPush(s) {
  pushTargets.value = [s]
  pushSkip.value = 0
  pushOpen.value = true
}
function batchPush() {
  const selected = selectedRows.value
  if (!selected.length) { toastErr('请先勾选结算单'); return }
  const ok = selected.filter((s) => s.status === '已生成')
  if (!ok.length) { toastErr('请先勾选「已生成」的结算单'); return }
  pushTargets.value = ok
  pushSkip.value = selected.length - ok.length
  pushOpen.value = true
}
function submitPush() {
  const ok = pushTargets.value
  ok.forEach((s) => {
    if (s.status === '已生成') store.pushSettle(s.id)
  })
  pushOpen.value = false
  Object.keys(sel).forEach((k) => delete sel[k])
  toastOk(ok.length > 1 ? `已推送 ${ok.length} 张` : `已推送，账单号 ${ok[0]?.billId || ''}`)
}

/* ---------- 撤回 ---------- */
const revertOpen = ref(false)
const revertTargets = ref([])
function openRevert(list) {
  const ok = list.filter((s) => canRevert(s))
  if (!ok.length) { toastErr('已开票的单据只能红冲，不能撤回'); return }
  revertTargets.value = ok
  revertOpen.value = true
}
function batchRevert() {
  const selected = selectedRows.value
  if (!selected.length) { toastErr('请先勾选结算单'); return }
  const ok = selected.filter((s) => canRevert(s))
  if (!ok.length) { toastErr('已开票的单据只能红冲，不能撤回'); return }
  revertTargets.value = ok
  revertOpen.value = true
}
function submitRevert() {
  const list = revertTargets.value
  const okCount = list.filter((s) => store.revertSettle(s.id)).length
  revertOpen.value = false
  Object.keys(sel).forEach((k) => delete sel[k])
  toastOk(okCount > 1 ? `已撤回 ${okCount} 张` : `已撤回 ${list[0]?.id || ''}`)
}

/* ---------- 入账单 / 发票 ---------- */
const deliverOpen = ref(false)
const deliverSettle = ref(null)
function openDeliver(s) {
  deliverSettle.value = s
  deliverOpen.value = true
}
function submitDeliver() {
  if (!deliverSettle.value) return
  store.deliverSettle(deliverSettle.value.id)
  deliverOpen.value = false
  toastOk(`结算单 ${deliverSettle.value.id} 已入账单`)
}
const invoiceOpen = ref(false)
const invoiceSettle = ref(null)
const invoiceNo = ref('')
const err = ref('')
function openInvoice(s) {
  invoiceSettle.value = s
  invoiceNo.value = ''
  err.value = ''
  invoiceOpen.value = true
}
function submitInvoice() {
  if (!/^\d{8}$/.test(invoiceNo.value.trim())) {
    err.value = '请输入 8 位发票号码'
    return
  }
  store.registerInvoice(invoiceSettle.value.id, invoiceNo.value.trim())
  invoiceOpen.value = false
  toastOk('发票已登记')
}

/* ---------- 红字单 ---------- */
const redOpen = ref(false)
const redProject = ref(null)
const redReason = ref('')
const redEvents = computed(() => (redProject.value ? eventsOf(redProject.value).filter((e) => e.status === '待红冲') : []))
const redTotal = computed(() => Math.round(redEvents.value.reduce((a, e) => a + (Number(e.amount) || 0), 0) * 100) / 100)
const redTax = computed(() => Math.round(redEvents.value.reduce((a, e) => a + (Number(e.tax) || 0), 0) * 100) / 100)
function openRed(p) {
  if (!p) return
  redProject.value = p
  redReason.value = ''
  redOpen.value = true
}
function submitRed() {
  if (!redProject.value || !redEvents.value.length) { toastErr('没有待红冲的事件'); return }
  const id = store.addRedSettle(redProject.value.id, redReason.value.trim())
  redOpen.value = false
  toastOk(`红字结算单 ${id} 已生成（${signed(redTotal.value)}），在台账里推送`)
  tab.value = 'ledger'
  Object.keys(sel).forEach((k) => delete sel[k])
  if (id) sel[id] = true
}

/* ---------- 结算单明细 ---------- */
const SETTLE_TABS = ['计费事件', '学员名单', '讲师课酬']
const settleOpen = ref(false)
const currentSettle = ref(null)
const stab = ref('计费事件')
function openSettle(s) {
  currentSettle.value = s
  stab.value = '计费事件'
  settleOpen.value = true
}
const settleEvents = computed(() => (currentSettle.value ? store.eventsOfSettle(currentSettle.value.id) : []))
const settleStudents = computed(() => {
  if (!currentSettle.value) return []
  const out = []
  const seen = {}
  settleEvents.value.forEach((e) => {
    if (!e.classId) return
    store.enrollsOfClass(e.classId).forEach((x) => {
      if (!seen[x.id]) { seen[x.id] = true; out.push(x) }
    })
  })
  return out
})
const settlePayrolls = computed(() => {
  if (!currentSettle.value) return []
  const out = []
  const seen = {}
  const cids = new Set(settleEvents.value.map((e) => e.classId).filter(Boolean))
  cids.forEach((cid) => {
    store.payrollsOfClass(cid).forEach((x) => {
      if (!seen[x.id]) { seen[x.id] = true; out.push(x) }
    })
  })
  if (!out.length && currentSettle.value.projectId) {
    store.payrollsOfProject(currentSettle.value.projectId).forEach((x) => {
      if (!seen[x.id]) { seen[x.id] = true; out.push(x) }
    })
  }
  return out
})
</script>

<style scoped>
.page-tabs {
  display: flex;
  gap: 28px;
  margin: 0 0 14px;
  border-bottom: 1px solid #e8e8e8;
}
.page-tab {
  padding: 2px 0 10px;
  font-size: 14px;
  color: #595959;
  cursor: pointer;
  border-bottom: 2px solid transparent;
  margin-bottom: -1px;
}
.page-tab.is-on {
  color: #1677ff;
  font-weight: 600;
  border-bottom-color: #1677ff;
}
.ledger-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding: 12px 16px;
  border-top: 1px solid #f0f0f0;
}
</style>
