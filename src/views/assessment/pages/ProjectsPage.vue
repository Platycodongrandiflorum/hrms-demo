<template>
  <div>
    <PageHead title="测评项目">
      <button type="button" class="ui-btn ui-btn--default" @click="toastOk('项目清单导出任务已生成')">导出</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="wizOpen = true">新建测评项目</button>
    </PageHead>

    <div class="quick-jump">
      <span class="quick-jump__label">快速跳转</span>
      <select v-model="quickId" class="ui-select quick-jump__ctrl" @change="onQuickJump">
        <option value="">选择项目...</option>
        <option v-for="p in store.projects" :key="p.id" :value="p.id">{{ p.id }} · {{ p.name }}</option>
      </select>
    </div>

    <div class="ui-card" style="margin-bottom: 12px">
      <div class="ui-card__body" style="padding-bottom: 12px">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <input v-model="filters.kw" class="ui-input pv-filter__ctrl" style="width: 240px" placeholder="项目号 / 项目名 / 合同号" @keyup.enter="apply" />
            <div class="pv-filter">
              <span class="pv-filter__label">客户</span>
              <select v-model="filters.customerId" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="apply">
                <option value="">全部</option>
                <option v-for="c in store.customers" :key="c.id" :value="c.id">{{ c.short }}</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">方案</span>
              <select v-model="filters.planId" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="apply">
                <option value="">全部</option>
                <option v-for="pl in talentPlans" :key="pl.id" :value="pl.id">{{ pl.id }} · {{ pl.name }}</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">状态</span>
              <select v-model="filters.status" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="apply">
                <option value="">全部</option>
                <option>待结算</option><option>已结算</option><option>草稿</option>
              </select>
            </div>
            <button type="button" class="ui-btn ui-btn--default" @click="reset">重置</button>
          </div>
          <span class="pv-count">共 {{ filtered.length }} 条</span>
        </div>
      </div>
    </div>

    <div class="ui-card">
      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>项目号</th>
              <th>客户 · 项目</th>
              <th>方案</th>
              <th>状态</th>
              <th class="pv-num">完成 / 发放</th>
              <th class="pv-num">应收（含税）</th>
              <th>结算单</th>
              <th style="text-align: right">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in pageRows" :key="p.id">
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-strong">{{ p.id }}</div>
                  <div class="pv-cell__sub">{{ p.contractNo || '无合同' }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ customerName(p.customerId) }} · {{ p.name }}</div>
                  <div class="pv-cell__sub">{{ p.scene }} · 负责人 {{ p.head }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ p.planId }} {{ p.planVersion }}</div>
                  <div class="pv-cell__sub">{{ p.scales.length }} 个量表 · 税 {{ p.taxRate }}%</div>
                </div>
              </td>
              <td><UiTag :text="p.status" :type="tagType(p.status)" /></td>
              <td class="pv-num">
                {{ p.stats.completed }} / {{ p.stats.sent }}
                <div class="pv-cell__sub">{{ p.stats.sent ? pct(p.stats.completed / p.stats.sent) : '0.0%' }}</div>
              </td>
              <td class="pv-num">
                {{ money0(arOf(p).total) }}
                <div v-if="arOf(p).ready" class="pv-cell__sub" style="color: #d46b08">待出账 {{ money0(arOf(p).ready) }}</div>
                <div v-if="arOf(p).untouched" class="pv-cell__sub">未触达 {{ money0(arOf(p).untouched) }}</div>
              </td>
              <td>
                <template v-if="settleOfProject(p)">
                  <div class="pv-cell__main">{{ settleOfProject(p).id }}</div>
                  <div style="margin-top: 4px"><UiTag :text="settleOfProject(p).status" :type="tagType(settleOfProject(p).status)" /></div>
                </template>
                <span v-else style="color: #8c8c8c">未出账</span>
              </td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openWB(p, 'overview')">进入工作台</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length"><td colspan="8" class="pv-empty-cell">没有符合条件的测评项目</td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <AssessmentWizard v-model="wizOpen" @created="onCreated" />

    <!-- 项目工作台 -->
    <UiModal v-model="wbOpen" :title="detail ? `${detail.id} · 项目工作台` : '项目工作台'" size="2xl">
      <template v-if="detail">
        <div class="ticket">
          <div class="ticket__top">
            <div>
              <div class="ticket__id">
                {{ detail.id }}
                <UiTag :text="detail.status" :type="tagType(detail.status)" />
                <UiTag :text="detail.locked ? '已锁定' : '未锁定'" :type="detail.locked ? 'success' : 'default'" />
              </div>
              <div class="ticket__name">{{ customerName(detail.customerId) }} · {{ detail.name }}</div>
              <div class="ticket__meta">
                方案 {{ detail.planId }} {{ detail.planVersion }} · 合同 {{ detail.contractNo }} · 负责人 {{ detail.head }} · {{ detail.settleCycle }} / 税 {{ detail.taxRate }}% · 回传 {{ detail.reportChannel }}
              </div>
            </div>
            <div class="ticket__right">
              <select v-model="wbId" class="ui-select" style="min-width: 260px" @change="onJump">
                <option v-for="(p, i) in store.projects" :key="p.id" :value="p.id">{{ i + 1 }}/{{ store.projects.length }}　{{ p.id }}　{{ customerName(p.customerId) }}·{{ p.name }}</option>
              </select>
              <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="wbOpen = false">返回项目列表</button>
            </div>
          </div>
          <div class="ticket__kpis">
            <div class="ticket__kpi">发放<b>{{ num(detail.stats.sent) }}</b></div>
            <div class="ticket__kpi">完成<b>{{ num(detail.stats.completed) }}</b></div>
            <div class="ticket__kpi">完成率<b>{{ pct(detail.stats.sent ? detail.stats.completed / detail.stats.sent : 0) }}</b></div>
            <div class="ticket__kpi">应收（含税）<b>{{ money(ticket.landed) }}</b></div>
            <div class="ticket__kpi">成本<b>{{ money(ticket.cost) }}</b></div>
            <div class="ticket__kpi">毛利<b>{{ money(ticket.profit) }}</b></div>
            <div class="ticket__kpi">
              账单
              <b v-if="ticket.bill">{{ ticket.bill.id.replace('TS-AS-2026-', '#') }} <UiTag :text="ticket.bill.status" :type="tagType(ticket.bill.status)" /></b>
              <b v-else>未出账</b>
            </div>
          </div>
        </div>

        <div class="ui-tabs" style="margin-bottom: 12px">
          <button
            v-for="t in WB_TABS"
            :key="t.k"
            type="button"
            class="ui-tabs__tab"
            :aria-selected="tab === t.k"
            @click="tab = t.k"
          >{{ t.t }}</button>
        </div>
        <div v-if="subTabs" class="sub-tabs">
          <button
            v-for="t in subTabs"
            :key="t.k"
            type="button"
            class="sub-tab"
            :class="{ 'is-on': bodyTab === t.k }"
            @click="wbSub[tab] = t.k"
          >{{ t.t }}</button>
        </div>

        <!-- 总览 -->
        <template v-if="bodyTab === 'overview'">
          <div class="wb-grid">
            <div class="ui-card">
              <div class="ui-card__body">
                <p class="wb-title">项目主数据</p>
                <p class="wb-sub">来自方案快照与主数据，项目内不可改</p>
                <div class="ui-desc pv-kv pv-kv--2">
                  <div class="ui-desc__item"><div class="ui-desc__label">客户</div><div class="ui-desc__value">{{ detail.customerId }} {{ customerName(detail.customerId) }}</div></div>
                  <div class="ui-desc__item"><div class="ui-desc__label">合同</div><div class="ui-desc__value">{{ detail.contractNo }} · {{ contractStat }}</div></div>
                  <div class="ui-desc__item"><div class="ui-desc__label">服务方案</div><div class="ui-desc__value">{{ detail.planId }} {{ detail.planVersion }}（价格快照）</div></div>
                  <div class="ui-desc__item"><div class="ui-desc__label">场景 / 负责人</div><div class="ui-desc__value">{{ detail.scene }} · {{ detail.head }}</div></div>
                  <div class="ui-desc__item"><div class="ui-desc__label">测评周期</div><div class="ui-desc__value">{{ detail.start }} ~ {{ detail.end }}</div></div>
                  <div class="ui-desc__item"><div class="ui-desc__label">账期 / 税点</div><div class="ui-desc__value">{{ detail.settleCycle }} · {{ detail.taxRate }}% · {{ detail.invoiceEntity }}</div></div>
                  <div class="ui-desc__item"><div class="ui-desc__label">回传方式</div><div class="ui-desc__value">{{ detail.reportChannel }} · 上次 {{ detail.lastSync }}</div></div>
                  <div class="ui-desc__item"><div class="ui-desc__label">量表</div><div class="ui-desc__value">{{ detail.scales.join(' + ') }}</div></div>
                </div>
              </div>
            </div>
            <div class="ui-card">
              <div class="ui-card__body">
                <p class="wb-title">金额构成</p>
                <p class="wb-sub">收入 = 客户应收；成本 = 我方应付，两者不合并为一个「项目费用」</p>
                <div class="wb-sum"><span>应收（含税）</span><b>{{ money(ticket.totalAmt) }}</b></div>
                <div class="wb-sum"><span>不含税收入</span><b>{{ money(ticket.net) }}</b></div>
                <div class="wb-sum"><span>销项税（{{ detail.taxRate }}%）</span><b>{{ money(ticket.tax) }}</b></div>
                <div class="wb-sum"><span>成本合计</span><b>{{ money(ticket.cost) }}</b></div>
                <div class="wb-sum wb-sum--total"><span>毛利（不含税 − 成本）</span><b>{{ money(ticket.profit) }}（{{ pct(ticket.taxable ? ticket.profit / ticket.taxable : 0) }}）</b></div>
              </div>
            </div>
          </div>

          <div class="ui-card" style="margin-top: 12px">
            <div class="ui-card__body">
              <p class="wb-title">收入侧（应收客户，推送账单管理）</p>
              <p class="wb-sub">每一行 = 方案价目表一行 × 实际数量；来源决定取数方式</p>
              <div class="pv-table-wrap pv-table-wrap--fit">
                <table class="ui-table ui-table--wide">
                  <thead><tr><th>收费项</th><th>来源类型</th><th>来源单据</th><th class="pv-num">数量</th><th class="pv-num">单价</th><th class="pv-num">金额</th></tr></thead>
                  <tbody>
                    <tr v-for="(l, i) in overviewRev" :key="i">
                      <td class="pv-strong">{{ l.code }} {{ l.name }}</td>
                      <td><UiTag :text="l.source" :type="l.source === '订单' ? 'primary' : l.source === '保底' ? 'warning' : 'success'" /></td>
                      <td>{{ l.ref }}</td>
                      <td class="pv-num">{{ num(l.qty) }} {{ l.unit }}</td>
                      <td class="pv-num">{{ money(l.price) }}</td>
                      <td class="pv-num">{{ money(l.amount) }}</td>
                    </tr>
                    <tr v-if="!overviewRev.length"><td colspan="6" class="pv-empty-cell">暂无收入侧计费事件</td></tr>
                  </tbody>
                </table>
              </div>
              <p class="pv-muted-note" style="margin-top: 8px">未确认的交付物不计入本行；确认后自动进入下一张账单。</p>
            </div>
          </div>

          <div class="ui-card" style="margin-top: 12px">
            <div class="ui-card__body">
              <p class="wb-title">成本侧（内部核算，不推送）</p>
              <p class="wb-sub">采购价、人员应结、差旅均按实际发生</p>
              <div class="pv-table-wrap pv-table-wrap--fit">
                <table class="ui-table ui-table--wide">
                  <thead><tr><th>成本项</th><th>来源</th><th class="pv-num">数量</th><th class="pv-num">单价</th><th class="pv-num">金额</th></tr></thead>
                  <tbody>
                    <tr v-for="(l, i) in overviewCost" :key="i">
                      <td class="pv-strong">{{ l.name }}</td>
                      <td>{{ l.source }}</td>
                      <td class="pv-num">{{ num(l.qty) }}</td>
                      <td class="pv-num">{{ money(l.price) }}</td>
                      <td class="pv-num">{{ money(l.amount) }}</td>
                    </tr>
                    <tr v-if="!overviewCost.length"><td colspan="5" class="pv-empty-cell">暂无成本发生</td></tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div class="ui-card" style="margin-top: 12px">
            <div class="ui-card__body">
              <p class="wb-title">出账前置检查（{{ checks.length }} 项）</p>
              <p class="wb-sub">{{ blockCount ? `当前 ${blockCount} 项阻断，必须处理后才能生成账单` : '全部通过，可生成本期账单' }}</p>
              <div class="pv-table-wrap pv-table-wrap--fit">
                <table class="ui-table ui-table--wide">
                  <thead><tr><th>检查项</th><th>结果</th><th>说明</th></tr></thead>
                  <tbody>
                    <tr v-for="c in checks" :key="c.a">
                      <td class="pv-strong">{{ c.a }}</td>
                      <td><UiTag :text="c.r" :type="c.tone" /></td>
                      <td>{{ c.d }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p class="pv-muted-note" style="margin-top: 8px">
                {{ blockCount ? '存在阻断项，请先处理。' : '已具备出账条件。' }}
                <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="tab = 'bills'">前往账单 →</button>
                <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="tab = 'reconcile'">人次核对 →</button>
              </p>
            </div>
          </div>
        </template>

        <!-- 参评人 -->
        <template v-else-if="bodyTab === 'participants'">
          <div class="ui-alert ui-alert--info" style="margin-bottom: 10px">
            <b>回传是双通道的：</b>有接口的供应商（SHL / 北森）走 API 定时同步；无接口的走「导入回传文件」，人工上传 CSV 并留存原文件与操作人。两条通道都写 channel 字段，审计可追溯。<br />
            <b>项目回传方式：</b>{{ detail.reportChannel }} · 上次同步 {{ detail.lastSync }}。计费人次按「参评人 × 量表」去重，重发与断线重进不新增计费。
          </div>
          <StatStrip :items="partStats" />
          <div class="pv-toolbar" style="margin-bottom: 10px">
            <div class="pv-filters">
              <input v-model="pKw" class="ui-input pv-filter__ctrl" placeholder="姓名 / 手机 / 岗位" />
              <select v-model="pState" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm">
                <option value="">全部状态</option>
                <option v-for="s in ['待发放', '已开考', '已完成', '已失效', '已作废']" :key="s" :value="s">{{ s }}</option>
              </select>
            </div>
            <div class="pv-ops">
              <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="openParticipant">新增参评人</button>
              <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="openImport">导入名单</button>
              <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="openChannel">回传设置</button>
              <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="toastOk('回传文件已导入并留档')">导入回传文件</button>
              <button type="button" class="ui-btn ui-btn--primary ui-btn--sm" @click="toastOk('已同步最新回传数据')">立即同步</button>
            </div>
          </div>
          <div class="pv-table-wrap pv-table-wrap--fit">
            <table class="ui-table ui-table--wide">
              <thead>
                <tr><th>参评人</th><th>手机号</th><th>量表</th><th>来源</th><th>岗位</th><th>状态</th><th>渠道</th><th>发放</th><th>开考</th><th>完成</th><th class="pv-num">重发</th><th>报告</th></tr>
              </thead>
              <tbody>
                <tr v-for="(r, i) in filteredParts" :key="i">
                  <td class="pv-strong">{{ r.name }}</td>
                  <td>{{ r.phone }}</td>
                  <td>{{ r.scale }}</td>
                  <td>{{ r.src }}</td>
                  <td>{{ r.job || '—' }}</td>
                  <td><UiTag :text="r.state" :type="tagType(r.state)" /></td>
                  <td>{{ r.channel }}</td>
                  <td>{{ r.sent }}</td>
                  <td>{{ r.start }}</td>
                  <td>{{ r.done }}</td>
                  <td class="pv-num">{{ r.resend }}</td>
                  <td>{{ r.report }}</td>
                </tr>
                <tr v-if="!filteredParts.length"><td colspan="12" class="pv-empty-cell">暂无参评人名单</td></tr>
              </tbody>
            </table>
          </div>
          <p class="pv-muted-note" style="margin-top: 8px">同一人两个量表即两行；身份键为手机号，落库哈希索引、展示脱敏。</p>
        </template>

        <!-- 个人订单 -->
        <template v-else-if="bodyTab === 'orders'">
          <div class="ui-alert ui-alert--info" style="margin-bottom: 10px">
            <b>订单是账单的唯一来源：</b>一条订单 = 一个参评人 × 一个量表。单价取方案快照，订单生成后不受方案调价影响。
          </div>
          <div class="pv-toolbar" style="margin-bottom: 10px">
            <div class="pv-filters">
              <input v-model="oFilters.kw" class="ui-input pv-filter__ctrl" placeholder="订单号 / 参评人 / 量表" />
              <select v-model="oFilters.scale" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm">
                <option value="">全部量表</option>
                <option v-for="s in detail.scales" :key="s" :value="s">{{ s }}</option>
              </select>
              <select v-model="oFilters.period" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm">
                <option value="">全部账期</option>
                <option v-for="x in orderPeriods" :key="x" :value="x">{{ x }}</option>
              </select>
              <select v-model="oFilters.bill" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm">
                <option value="">全部</option>
                <option value="已归集">已归集</option>
                <option value="未归集">未归集</option>
              </select>
            </div>
            <div class="pv-ops">
              <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="toastOk('订单导出任务已生成')">导出订单</button>
              <button type="button" class="ui-btn ui-btn--primary ui-btn--sm" @click="genOrders">生成订单</button>
            </div>
          </div>
          <p class="pv-muted-note" style="margin-bottom: 8px">个人订单 · {{ detail.id }} · 共 {{ filteredOrders.length }} 条（订单是账单唯一来源，重发 / 断线重进不新增订单）</p>
          <div class="pv-table-wrap pv-table-wrap--fit">
            <table class="ui-table ui-table--wide">
              <thead><tr><th>订单号</th><th>参评人</th><th>量表</th><th class="pv-num">单价</th><th>状态</th><th>账期</th><th>归集账单</th></tr></thead>
              <tbody>
                <tr v-for="o in orderPageRows" :key="o.no">
                  <td class="pv-strong">{{ o.no }}</td>
                  <td>{{ o.name }}</td>
                  <td>{{ o.scale }}</td>
                  <td class="pv-num">{{ money(o.price) }}</td>
                  <td><UiTag :text="o.status" :type="tagType(o.status)" /></td>
                  <td>{{ o.period }}</td>
                  <td>{{ o.billId || '未归集' }}</td>
                </tr>
                <tr v-if="!orderPageRows.length"><td colspan="7" class="pv-empty-cell">{{ detail.locked ? '尚未生成订单，请点击「生成订单」' : '尚未生成订单，请先在「人次核对」锁定人次' }}</td></tr>
              </tbody>
            </table>
          </div>
          <UiPager v-model:page="orderPage" v-model:size="orderSize" :total="filteredOrders.length" />
        </template>

        <!-- 交付成果 -->
        <template v-else-if="bodyTab === 'delivery'">
          <div class="ui-alert ui-alert--info" style="margin-bottom: 10px">
            <b>交付物是计费的唯一凭据：</b>保存 → 上传成果物「已交付」→ 客户确认「已确认」→ 才转成账单行。未确认不计费。<br />
            <b>依赖：</b>个人报告齐套率 100% 才能安排解读会；解读会须在汇总报告确认后。
          </div>
          <StatStrip :items="delivStats" />
          <div class="pv-toolbar" style="margin-bottom: 10px">
            <span class="pv-strong">交付物清单</span>
            <div class="pv-ops">
              <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="toastOk('交付清单导出任务已生成')">导出</button>
              <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="openStaffAdd">人员结算登记</button>
              <button type="button" class="ui-btn ui-btn--primary ui-btn--sm" @click="openDeliverNew">新建交付物</button>
            </div>
          </div>
          <div class="pv-table-wrap pv-table-wrap--fit">
            <table class="ui-table ui-table--wide">
              <thead><tr><th>编号</th><th>交付物</th><th>收费项</th><th class="pv-num">数量</th><th class="pv-num">单价</th><th>执行人</th><th>计划日期</th><th>状态</th><th>客户确认</th><th style="text-align: right">操作</th></tr></thead>
              <tbody>
                <tr v-for="d in projectDeliv" :key="d.id">
                  <td class="pv-strong">{{ d.id }}</td>
                  <td>{{ d.kind }}</td>
                  <td>{{ d.code }}</td>
                  <td class="pv-num">{{ d.qty }}</td>
                  <td class="pv-num">{{ money(d.price) }}</td>
                  <td>{{ d.owner }}</td>
                  <td>{{ d.planDate }}</td>
                  <td><UiTag :text="delivState(d).text" :type="delivState(d).tone" /></td>
                  <td>
                    <template v-if="d.confirmed">{{ d.by }}<div class="pv-cell__sub">{{ d.at }}</div></template>
                    <span v-else style="color: #8c8c8c">—</span>
                  </td>
                  <td>
                    <div class="pv-ops">
                      <button v-if="!d.confirmed" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="confirmDeliver(d)">确认</button>
                      <span v-else class="pv-muted-note">已完成</span>
                    </div>
                  </td>
                </tr>
                <tr v-if="!projectDeliv.length"><td colspan="10" class="pv-empty-cell">尚未创建交付物</td></tr>
              </tbody>
            </table>
          </div>

          <div class="pv-toolbar" style="margin: 16px 0 10px">
            <div>
              <span class="pv-strong">个人报告归档</span>
              <span class="pv-muted-note" style="margin-left: 8px">按供应商侧参评人 ID 匹配，失败进入待认领池；本模块只归档不解析</span>
            </div>
          </div>
          <div class="pv-table-wrap pv-table-wrap--fit">
            <table class="ui-table ui-table--wide">
              <thead><tr><th>参评人</th><th>量表</th><th>外部 ID</th><th>匹配</th><th>报告级别</th><th>回传时间</th><th style="text-align: right">操作</th></tr></thead>
              <tbody>
                <tr v-for="(r, i) in projectReps" :key="i">
                  <td class="pv-strong">{{ r.name }}</td>
                  <td>{{ r.scale }}</td>
                  <td>{{ r.ext }}</td>
                  <td><UiTag :text="r.matched ? '已匹配' : '待认领'" :type="r.matched ? 'success' : 'warning'" /></td>
                  <td>{{ r.level }}</td>
                  <td>{{ r.time }}</td>
                  <td>
                    <div class="pv-ops">
                      <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="r.matched ? toastOk('报告已归档') : openClaim(r)">{{ r.matched ? '查看' : '认领' }}</button>
                    </div>
                  </td>
                </tr>
                <tr v-if="!projectReps.length"><td colspan="7" class="pv-empty-cell">尚无回传报告</td></tr>
              </tbody>
            </table>
          </div>
        </template>

        <!-- 人次核对 -->
        <template v-else-if="bodyTab === 'reconcile'">
          <div class="ui-alert ui-alert--info" style="margin-bottom: 10px">
            <b>核对对象是「项目 × 账期」</b>，同一客户多项目各自成单。口径只决定「按哪个数算」，不决定「这个数是多少」；差额为 0 也须留档。
            <template v-if="detail.locked"><br /><b>本项目已锁定</b>，人次不可再改，如需调整须申请解锁并留痕。</template>
          </div>
          <div class="ui-card" style="margin-bottom: 12px">
            <div class="ui-card__body">
              <p class="wb-title">一、三张名单</p>
              <p class="wb-sub">我方统计 vs 供应商回传，只在项目内对撞</p>
              <div class="pv-table-wrap pv-table-wrap--fit">
                <table class="ui-table ui-table--wide">
                  <thead><tr><th>名单</th><th class="pv-num">我方统计</th><th class="pv-num">供应商回传</th><th class="pv-num">差额</th><th>状态</th></tr></thead>
                  <tbody>
                    <tr><td>发放名单（去重后）</td><td class="pv-num">{{ detail.stats.sent }}</td><td class="pv-num">—</td><td class="pv-num">—</td><td><UiTag text="已去重" type="success" /></td></tr>
                    <tr><td>开考名单</td><td class="pv-num">{{ detail.stats.started }}</td><td class="pv-num">{{ detail.stats.started }}</td><td class="pv-num">0</td><td><UiTag text="一致" type="success" /></td></tr>
                    <tr>
                      <td>完成名单</td><td class="pv-num">{{ detail.stats.completed }}</td><td class="pv-num">{{ detail.vendorCompleted }}</td>
                      <td class="pv-num">{{ diff }}</td>
                      <td>
                        <UiTag v-if="diff === 0" text="一致" type="success" />
                        <UiTag v-else-if="detail.attr" text="已归因" type="success" />
                        <UiTag v-else :text="`差 ${diff}`" type="danger" />
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p class="pv-muted-note" style="margin-top: 8px">发放原始 {{ detail.stats.imported }} 条，按手机号去重合并 {{ detail.stats.dup }} 条，去重后 {{ detail.stats.sent }}。</p>
            </div>
          </div>
          <div class="ui-card" style="margin-bottom: 12px">
            <div class="ui-card__body">
              <p class="wb-title">二、差额归因</p>
              <p class="wb-sub">{{ diff ? `完成名单差额 ${diff} 人，须归因后方可锁定` : '无差额，仍需留档确认' }}</p>
              <div class="pv-table-wrap pv-table-wrap--fit">
                <table class="ui-table ui-table--wide">
                  <thead><tr><th>归因项</th><th class="pv-num">人数</th><th>说明</th><th>举证</th><th>处理</th></tr></thead>
                  <tbody>
                    <tr><td>名单重复</td><td class="pv-num">{{ detail.stats.dup }}</td><td>导入时按手机号合并，不进入计费</td><td>去重日志</td><td>—</td></tr>
                    <tr><td>作废作答</td><td class="pv-num">0</td><td>无逐人名单时不认扣减</td><td>—</td><td>—</td></tr>
                    <tr>
                      <td>回传时点差异</td><td class="pv-num">{{ Math.max(diff, 0) }}</td>
                      <td>我方 {{ detail.stats.completed }} / 供应商 {{ detail.vendorCompleted }}，截数时点不同</td>
                      <td>双方截数时间戳</td>
                      <td>
                        <UiTag v-if="detail.attr" text="已归因" type="success" />
                        <button v-else-if="diff > 0" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="attributeCross">归入下期</button>
                        <UiTag v-else text="无差额" type="success" />
                      </td>
                    </tr>
                    <tr><td>供应商剔除</td><td class="pv-num">{{ disputeCount || '—' }}</td><td>{{ disputeCount ? '见争议记录，已拒收' : '无剔除扣减' }}</td><td>{{ disputeCount ? '逐人名单' : '—' }}</td><td>{{ disputeCount ? '已拒收' : '—' }}</td></tr>
                  </tbody>
                </table>
              </div>
              <p class="pv-muted-note" style="margin-top: 8px">{{ detail.attr ? `归因结果：${detail.attr}，完成人次按 ${detail.vendorCompleted} 计。` : '归因完成前不可锁定，避免差额被自动吸收。' }}</p>
            </div>
          </div>
          <div class="ui-card" style="margin-bottom: 12px">
            <div class="ui-card__body">
              <p class="wb-title">三、计费口径与订单</p>
              <p class="wb-sub">锁定 → 生成订单 → 归集账单</p>
              <div class="pv-table-wrap pv-table-wrap--fit">
                <table class="ui-table ui-table--wide">
                  <thead><tr><th>口径项</th><th>客户（方案快照）</th><th>供应商（合同）</th><th>结论</th></tr></thead>
                  <tbody>
                    <tr><td>计费口径</td><td>完成人次</td><td>完成人次</td><td><UiTag text="可直接结算" type="success" /></td></tr>
                    <tr>
                      <td>计费人次</td>
                      <td>{{ detail.scales.map((s) => `${s} 各 ${detail.stats.completed}`).join(' + ') }} = {{ num(detail.stats.completed * detail.scales.length) }}</td>
                      <td>{{ num(detail.stats.completed * detail.scales.length) }}</td>
                      <td><UiTag text="一致" type="success" /></td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p class="pv-muted-note" style="margin-top: 8px">个人订单 <b>{{ projectOrders.length }}</b> 条（参评人 × 量表）；订单是账单唯一来源，重发/断线不新增订单。{{ detail.locked ? '' : '锁定后方可生成订单。' }}</p>
            </div>
          </div>
          <div class="ui-card">
            <div class="ui-card__body">
              <p class="wb-title">四、锁定检查</p>
              <div class="pv-table-wrap pv-table-wrap--fit">
                <table class="ui-table ui-table--wide">
                  <thead><tr><th>检查项</th><th>结果</th></tr></thead>
                  <tbody>
                    <tr><td>发放名单已去重</td><td><UiTag text="通过" type="success" /></td></tr>
                    <tr><td>开考人数已一致</td><td><UiTag text="通过" type="success" /></td></tr>
                    <tr>
                      <td>完成人数差额已归因</td>
                      <td><UiTag :text="diff === 0 || detail.attr ? '通过' : '未通过'" :type="diff === 0 || detail.attr ? 'success' : 'danger'" /></td>
                    </tr>
                    <tr>
                      <td>交付成果客户确认</td>
                      <td><UiTag :text="allDelivConfirmed ? '通过' : '部分未确认'" :type="allDelivConfirmed ? 'success' : 'warning'" /></td>
                    </tr>
                    <tr><td>锁定状态</td><td><UiTag :text="detail.locked ? '已锁定' : '未锁定'" :type="detail.locked ? 'success' : 'default'" /></td></tr>
                  </tbody>
                </table>
              </div>
              <div class="pv-ops" style="margin-top: 12px">
                <button v-if="detail.locked" type="button" class="ui-btn ui-btn--default" @click="toastOk('解锁申请已提交，待项目负责人审批')">申请解锁</button>
                <button v-else type="button" class="ui-btn ui-btn--primary" @click="openLock">锁定本批人次</button>
              </div>
              <p class="pv-muted-note" style="margin-top: 8px">{{ detail.locked ? '已锁定，可前往「结算」页签生成本期账单。' : '锁定后本项目人次不可再改；如需调整须走变更单。' }}</p>
            </div>
          </div>
        </template>

        <!-- 争议 -->
        <template v-else-if="bodyTab === 'disputes'">
          <div class="ui-alert ui-alert--info" style="margin-bottom: 10px">
            <b>争议处理原则：</b>供应商剔除人次但无逐人名单时，本模块不接受扣减，按我方统计全额计费。争议必须留档，是核对差额归因的举证材料。
          </div>
          <div class="pv-table-wrap pv-table-wrap--fit">
            <table class="ui-table ui-table--wide">
              <thead><tr><th>争议号</th><th>量表</th><th class="pv-num">剔除人数</th><th>供应商理由</th><th>举证</th><th>处理结果</th><th>状态</th><th style="text-align: right">操作</th></tr></thead>
              <tbody>
                <tr v-for="d in projectDisputes" :key="d.id">
                  <td class="pv-strong">{{ d.id }}</td>
                  <td>{{ d.scale }}</td>
                  <td class="pv-num">{{ d.count }}</td>
                  <td>{{ d.reason }}</td>
                  <td>{{ d.evidence }}</td>
                  <td>{{ d.action }}</td>
                  <td><UiTag :text="d.status" :type="tagType(d.status)" /></td>
                  <td>
                    <div class="pv-ops">
                      <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openEvidence(d)">{{ d.evidence === '—' || !d.evidence ? '上传举证' : '处理' }}</button>
                      <button v-if="d.status !== '已关闭'" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="closeDispute(d)">关闭</button>
                    </div>
                  </td>
                </tr>
                <tr v-if="!projectDisputes.length"><td colspan="8" class="pv-empty-cell">本项目无争议记录</td></tr>
              </tbody>
            </table>
          </div>
        </template>

        <!-- 账单 -->
        <template v-else-if="bodyTab === 'bills'">
          <div class="ui-alert ui-alert--info" style="margin-bottom: 10px">
            本项目只出「项目结算单」（业务侧 TS-AS-2026-xxxx，是应收 / 应付的配对键），推送后由账单管理生成 RC-账期-序号 并回写，业务侧不自造 AR 号。
            <b>账期看交付完成日，不看开票日</b>：人次按核对锁定的账期、交付物按客户确认日、整户保底在账期末算。<b>成本只在内侧，不推送、不出现在对客单据上。</b>
          </div>
          <StatStrip :items="billStats" />
          <div class="pv-toolbar" style="margin-bottom: 10px">
            <div>
              <span class="pv-strong">项目结算单</span>
              <span class="pv-muted-note" style="margin-left: 8px">同一账期只能出一张；作废后可按原号重新生成，不重新编号</span>
            </div>
            <div class="pv-ops">
              <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="toastOk('账单导出任务已生成')">导出账单</button>
              <button type="button" class="ui-btn ui-btn--primary ui-btn--sm" :disabled="!genPeriods.length" @click="openGen">生成结算单</button>
            </div>
          </div>
          <div class="pv-table-wrap pv-table-wrap--fit">
            <table class="ui-table ui-table--wide">
              <thead>
                <tr><th>结算单号</th><th>账期</th><th class="pv-num">应收（含税）</th><th class="pv-num">不含税 / 税</th><th class="pv-num">成本</th><th class="pv-num">毛利 / 率</th><th>状态</th><th>账单号（RC）</th><th style="text-align: right">操作</th></tr>
              </thead>
              <tbody>
                <tr v-for="b in projectSettles" :key="b.id">
                  <td>
                    <div class="pv-cell">
                      <div class="pv-cell__main pv-strong">{{ b.id }}</div>
                      <div v-if="b.kind === '红字'" class="pv-cell__sub">红字 · 冲 {{ b.redOf }}</div>
                    </div>
                  </td>
                  <td>{{ b.period }}</td>
                  <td class="pv-num" :style="b.total < 0 ? 'color:#cf1322' : ''">{{ signed(b.total) }}</td>
                  <td class="pv-num">{{ money(b.net) }}<div class="pv-cell__sub">税 {{ money(b.tax) }}</div></td>
                  <td class="pv-num">{{ money(b.cost) }}</td>
                  <td class="pv-num">{{ money(b.grossProfit) }}<div class="pv-cell__sub">{{ b.margin }}%</div></td>
                  <td><UiTag :text="b.status" :type="tagType(b.status)" /></td>
                  <td>{{ b.billId || '—' }}<div v-if="b.invoiceNo" class="pv-cell__sub">{{ b.invoiceNo }}</div></td>
                  <td>
                    <div class="pv-ops">
                      <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openSettleDetail(b.id)">详情</button>
                    </div>
                  </td>
                </tr>
                <tr v-if="!projectSettles.length"><td colspan="9" class="pv-empty-cell">本项目尚未生成结算单</td></tr>
              </tbody>
            </table>
          </div>
          <div class="pv-toolbar" style="margin: 16px 0 10px">
            <div>
              <span class="pv-strong">计费事件（应收的来源）</span>
              <span class="pv-muted-note" style="margin-left: 8px">每一笔钱先落成事件，带账期与状态；只有「待出账」能被结算单取走，取走后变「已生成」，推送后变「已推送 / 已入账单」</span>
            </div>
          </div>
          <div class="pv-table-wrap pv-table-wrap--fit">
            <table class="ui-table ui-table--wide">
              <thead><tr><th>账期</th><th>收费项</th><th>来源</th><th class="pv-num">数量</th><th class="pv-num">单价</th><th class="pv-num">金额</th><th>状态</th></tr></thead>
              <tbody>
                <tr v-for="e in projectEvents" :key="e.id">
                  <td>{{ e.period }}</td>
                  <td>
                    <div class="pv-cell">
                      <div class="pv-cell__main">{{ e.code }} {{ e.name }}</div>
                      <div class="pv-cell__sub">{{ e.ref }}</div>
                    </div>
                  </td>
                  <td><UiTag :text="e.source" :type="e.source === '订单' ? 'primary' : e.source === '保底' ? 'warning' : 'success'" /></td>
                  <td class="pv-num">{{ num(e.qty) }} {{ e.unit }}</td>
                  <td class="pv-num">{{ e.price ? money(e.price) : '—' }}</td>
                  <td class="pv-num">{{ money(e.amount) }}</td>
                  <td>
                    <UiTag :text="e.status" :type="tagType(e.status)" />
                    <div v-if="e.note" class="pv-cell__sub">{{ e.note }}</div>
                  </td>
                </tr>
                <tr v-if="!projectEvents.length"><td colspan="7" class="pv-empty-cell">本项目无计费事件</td></tr>
              </tbody>
            </table>
          </div>
        </template>

        <!-- 人员结算 -->
        <template v-else-if="bodyTab === 'staff'">
          <div class="ui-alert ui-alert--info" style="margin-bottom: 10px">
            <b>个税口径三种：</b>内部员工走工资薪金不代扣；外部个人按劳务报酬 20%（基数 = 应结 × 80%）；个体户按经营所得核定 1.5%。<b>代扣个税是代收代付，不计入项目成本。</b>
          </div>
          <StatStrip :items="staffStats" />
          <div class="pv-toolbar" style="margin-bottom: 10px">
            <div class="pv-filters">
              <input v-model="sFilters.kw" class="ui-input pv-filter__ctrl" placeholder="明细号 / 收款人 / 交付内容" />
              <select v-model="sFilters.entity" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm">
                <option value="">全部主体</option>
                <option>内部员工</option><option>外部个人</option><option>个体户</option>
              </select>
              <select v-model="sFilters.status" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm">
                <option value="">全部状态</option>
                <option>未归集</option><option>已归集</option><option>作废</option>
              </select>
            </div>
            <div class="pv-ops">
              <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="toastOk('人员结算导出任务已生成')">导出</button>
              <button type="button" class="ui-btn ui-btn--primary ui-btn--sm" @click="openStaffAdd">新增结算明细</button>
            </div>
          </div>
          <div class="pv-table-wrap pv-table-wrap--fit">
            <table class="ui-table ui-table--wide">
              <thead>
                <tr><th>明细号</th><th>收款人</th><th>主体类型</th><th>交付内容</th><th class="pv-num">应结</th><th class="pv-num">扣减</th><th class="pv-num">代扣个税</th><th class="pv-num">实付</th><th>状态</th><th style="text-align: right">操作</th></tr>
              </thead>
              <tbody>
                <tr v-for="s in filteredStaff" :key="s.id">
                  <td class="pv-strong">{{ s.id }}</td>
                  <td>{{ s.payee }}</td>
                  <td><UiTag :text="s.entity" type="primary" /></td>
                  <td>{{ s.deliver }}</td>
                  <td class="pv-num">{{ money(s.gross) }}</td>
                  <td class="pv-num">{{ money(s.deduct) }}</td>
                  <td class="pv-num">{{ money(s.tax) }}<div class="pv-cell__sub">{{ s.taxWay }}</div></td>
                  <td class="pv-num">{{ money(s.net) }}</td>
                  <td><UiTag :text="s.status" :type="tagType(s.status)" /></td>
                  <td>
                    <div class="pv-ops">
                      <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openStaffDetail(s)">详情</button>
                      <button v-if="s.status !== '作废'" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openStaffAdjust(s)">调整</button>
                      <button v-if="s.status !== '作废'" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openStaffVoid(s)">作废</button>
                    </div>
                  </td>
                </tr>
                <tr v-if="!filteredStaff.length"><td colspan="10" class="pv-empty-cell">本项目尚无人员结算明细</td></tr>
              </tbody>
            </table>
          </div>
        </template>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="wbOpen = false">关闭工作台</button>
      </template>
    </UiModal>

    <!-- 新增参评人 -->
    <UiModal v-model="partOpen" title="新增参评人" size="lg">
      <div class="pv-form-grid">
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">姓名</span>
          <input v-model="partForm.name" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">手机号</span>
          <input v-model="partForm.phone" class="ui-input" maxlength="11" placeholder="11 位手机号，用于身份去重" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">量表</span>
          <select v-model="partForm.scale" class="ui-select">
            <option v-for="s in detail?.scales || []" :key="s" :value="s">{{ s }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">来源</span>
          <select v-model="partForm.src" class="ui-select">
            <option>Excel 导入</option><option>招聘带入</option><option>培训带入</option><option>手工录入</option>
          </select>
        </label>
        <label class="ui-field" style="grid-column: span 2">
          <span class="ui-field__label">岗位</span>
          <input v-model="partForm.job" class="ui-input" />
        </label>
      </div>
      <p v-if="partErr" class="ui-field__error" style="margin-top: 8px">{{ partErr }}</p>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="partOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitParticipant">添加</button>
      </template>
    </UiModal>

    <!-- 导入名单 -->
    <UiModal v-model="importOpen" title="导入参评人名单" size="lg">
      <div class="pv-form-grid">
        <label class="ui-field">
          <span class="ui-field__label">数据来源</span>
          <select v-model="importSrc" class="ui-select">
            <option>Excel 导入</option><option>招聘系统带入</option><option>培训系统带入</option>
          </select>
        </label>
      </div>
      <label class="ui-field" style="margin-top: 10px">
        <span class="ui-field__label">名单（每行：姓名,手机号,岗位）</span>
        <textarea v-model="importText" class="ui-textarea" rows="6" placeholder="每行：姓名,手机号,岗位（示例：杨帆,手机号,后端开发）"></textarea>
      </label>
      <div class="ui-alert ui-alert--info" style="margin-top: 10px">身份键为手机号；重复行按手机号合并，不进入计费。每个量表各生成一条记录，导入后进入「待发放」。</div>
      <p v-if="importErr" class="ui-field__error" style="margin-top: 8px">{{ importErr }}</p>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="importOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitImport">确认导入</button>
      </template>
    </UiModal>

    <!-- 回传设置 -->
    <UiModal v-model="channelOpen" :title="`回传设置 · ${detail?.id || ''}`" size="lg">
      <div class="ui-alert ui-alert--info" style="margin-top: 0; margin-bottom: 10px">有接口的供应商走 API 定时同步；无接口的走人工导入。两条通道都记录通道与操作人，审计可追溯。</div>
      <div class="pv-form-grid">
        <label class="ui-field">
          <span class="ui-field__label">回传方式</span>
          <select v-model="channelForm.channel" class="ui-select">
            <option value="API">API 对接（供应商接口）</option>
            <option value="人工导入">人工导入（后台导出 CSV）</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">供应商</span>
          <select class="ui-select"><option>SHL</option><option>北森</option><option>倍智</option></select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">同步频率</span>
          <select class="ui-select"><option>每 30 分钟</option><option>每小时</option><option>每天 09:00</option></select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">字段映射</span>
          <input class="ui-input" value="Candidate ID / Status / Score / Report URL" disabled />
        </label>
      </div>
      <p class="pv-muted-note" style="margin-top: 8px">切换为人工导入后，「立即同步」将改为引导上传文件。</p>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="channelOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="saveChannel">保存</button>
      </template>
    </UiModal>

    <!-- 新建交付物 -->
    <UiModal v-model="deliverOpen" :title="`新建交付物 · ${detail?.id || ''}`" size="lg">
      <div class="pv-form-grid">
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">交付物类型</span>
          <select v-model="deliverForm.code" class="ui-select">
            <option v-for="c in deliverOptions" :key="c.code" :value="c.code">{{ c.code }} {{ c.name }}（{{ money(c.price) }}/{{ c.unit }}）</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">数量</span>
          <input v-model.number="deliverForm.qty" type="number" min="1" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">执行人</span>
          <select v-model="deliverForm.owner" class="ui-select">
            <option>李静</option><option>王恺</option><option>孙悦</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">计划日期</span>
          <input v-model="deliverForm.planDate" type="date" class="ui-input" />
        </label>
      </div>
      <div class="ui-alert ui-alert--info" style="margin-top: 10px">保存后为「未开始」→ 上传成果物「已交付」→ 客户确认「已确认」→ 才可计费。</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="deliverOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitDeliverNew">保存</button>
      </template>
    </UiModal>

    <!-- 报告认领 -->
    <UiModal v-model="claimOpen" title="认领回传报告" size="lg">
      <div class="pv-form-grid">
        <label class="ui-field">
          <span class="ui-field__label">外部 ID</span>
          <input class="ui-input" :value="claimRep?.ext || ''" disabled />
        </label>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">关联参评人</span>
          <select v-model="claimName" class="ui-select">
            <option value="">请选择参评人</option>
            <option v-for="(r, i) in projectParts" :key="i" :value="r.name">{{ r.name }} · {{ r.scale }}</option>
          </select>
        </label>
      </div>
      <div class="ui-alert ui-alert--info" style="margin-top: 10px">认领后报告归档到对应参评人，不改变计费人次。</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="claimOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitClaim">确认认领</button>
      </template>
    </UiModal>

    <!-- 锁定人次 -->
    <UiModal v-model="lockOpen" :title="lockMode === 'diff' ? '完成人次存在差额' : `锁定本批人次 · ${detail?.id || ''}`" size="lg">
      <template v-if="detail">
        <template v-if="lockMode === 'diff'">
          <div class="ui-alert ui-alert--warning" style="margin-bottom: 10px">
            我方 <b>{{ detail.stats.completed }}</b> 人，供应商回传 <b>{{ detail.vendorCompleted }}</b> 人，差额 <b>{{ diff }}</b> 人。归因前不可锁定，避免差额被自动吸收。
          </div>
          <div class="ui-desc pv-kv pv-kv--2">
            <div class="ui-desc__item"><div class="ui-desc__label">归因项</div><div class="ui-desc__value">回传时点差异（跨期）</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">处理</div><div class="ui-desc__value">计入下期，本期按 {{ detail.vendorCompleted }} 计</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">举证</div><div class="ui-desc__value">双方截数时间戳</div></div>
          </div>
        </template>
        <template v-else>
          <div class="ui-alert ui-alert--info" style="margin-bottom: 10px">锁定后本项目人次不可再改，订单与账单将以 <b>{{ detail.stats.completed }}</b> 人次为准。如需调整须走变更单并申请解锁。</div>
          <div class="ui-desc pv-kv pv-kv--2">
            <div class="ui-desc__item"><div class="ui-desc__label">完成人次</div><div class="ui-desc__value">{{ detail.stats.completed }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">计费人次</div><div class="ui-desc__value">{{ num(detail.stats.completed * detail.scales.length) }}（{{ detail.scales.join(' + ') }}）</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">归因结果</div><div class="ui-desc__value">{{ detail.attr || '无差额' }}</div></div>
          </div>
        </template>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="lockOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitLock">{{ lockMode === 'diff' ? '按跨期归因并锁定' : '确认锁定' }}</button>
      </template>
    </UiModal>

    <!-- 争议举证 -->
    <UiModal v-model="evidenceOpen" :title="`处理争议 · ${evidenceRow?.id || ''}`" size="lg">
      <div v-if="evidenceRow" class="pv-form-grid">
        <label class="ui-field">
          <span class="ui-field__label">供应商理由</span>
          <input class="ui-input" :value="evidenceRow.reason" disabled />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">剔除人数</span>
          <input class="ui-input" :value="evidenceRow.count" disabled />
        </label>
        <label class="ui-field" style="grid-column: span 2">
          <span class="ui-field__label">举证材料</span>
          <select v-model="evidenceForm.evidence" class="ui-select">
            <option value="无">无</option><option value="已上传逐人名单">已上传逐人名单</option><option value="已上传作答日志">已上传作答日志</option>
          </select>
        </label>
        <label class="ui-field" style="grid-column: span 2">
          <span class="ui-field__label">处理结论</span>
          <select v-model="evidenceForm.action" class="ui-select">
            <option>已拒收，按全额计</option><option>部分认可，按举证名单扣减</option>
          </select>
        </label>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="evidenceOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitEvidence">保存处理</button>
      </template>
    </UiModal>

    <!-- 生成结算单 -->
    <UiModal v-model="genOpen" :title="`生成项目结算单 · ${detail?.id || ''}`" size="2xl">
      <template v-if="detail">
        <div class="pv-form-grid" style="margin-bottom: 10px">
          <label class="ui-field">
            <span class="ui-field__label ui-field__label--required">账期</span>
            <select v-model="genPeriod" class="ui-select">
              <option v-for="x in genPeriods" :key="x" :value="x">{{ x }}</option>
            </select>
            <span class="pv-muted-note">{{ genPeriods.length > 1 ? '可有多个账期待出账，逐期生成' : '账期由交付完成日决定' }}</span>
          </label>
          <label class="ui-field">
            <span class="ui-field__label">结算单号（业务侧）</span>
            <input class="ui-input" :value="nextSettlePreview" disabled />
            <span class="pv-muted-note">推送后由账单管理回写 RC-账期-序号</span>
          </label>
        </div>
        <p class="wb-title">出处核对</p>
        <div class="pv-table-wrap pv-table-wrap--fit" style="margin-bottom: 12px">
          <table class="ui-table">
            <tbody>
              <tr>
                <td style="width: 38%">人次核对</td>
                <td>
                  <UiTag :text="(detail.lockedPeriods || []).includes(genPeriod) ? '已锁定' : '未锁定'" :type="(detail.lockedPeriods || []).includes(genPeriod) ? 'success' : 'warning'" />
                  完成 {{ num(genPeriodQty) }} 人次
                </td>
              </tr>
              <tr><td>待出账事件</td><td>{{ genEvents.length }} 条 · 合计 {{ money(genTotal) }}</td></tr>
              <tr>
                <td>未触达（不进本单）</td>
                <td>{{ genWait.length ? `${genWait.length} 条 · ${money(genWaitTotal)}（${genWait.map((e) => e.name).join('、')}）` : '无' }}</td>
              </tr>
              <tr>
                <td>整户保底</td>
                <td>
                  <template v-if="genGap">
                    整户 {{ genGap.group.join(' + ') }} 本期合计 {{ money(genGap.sum) }} / 保底 {{ money(genGap.whole) }}
                    <UiTag :text="genGap.gap ? `需补差 ${money(genGap.gap)}` : '已达标，不补差'" :type="genGap.gap ? 'warning' : 'success'" />
                  </template>
                  <template v-else>本方案不设整户保底</template>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p class="wb-title">客户可见计价行（推送账单管理）</p>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead><tr><th>收费项</th><th>来源</th><th class="pv-num">数量</th><th class="pv-num">单价</th><th class="pv-num">金额</th></tr></thead>
            <tbody>
              <tr v-for="e in genEvents" :key="e.id">
                <td>{{ e.code }} {{ e.name }}</td>
                <td>{{ e.source }}</td>
                <td class="pv-num">{{ num(e.qty) }} {{ e.unit }}</td>
                <td class="pv-num">{{ e.price ? money(e.price) : '—' }}</td>
                <td class="pv-num">{{ money(e.amount) }}</td>
              </tr>
              <tr v-if="!genEvents.length"><td colspan="5" class="pv-empty-cell">该账期没有待出账事件</td></tr>
            </tbody>
          </table>
        </div>
        <div class="ui-desc pv-kv pv-kv--2" style="margin-top: 10px">
          <div class="ui-desc__item"><div class="ui-desc__label">含税合计</div><div class="ui-desc__value pv-strong">{{ money(genTotal) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">不含税 / 销项税（{{ detail.taxRate }}%）</div><div class="ui-desc__value">{{ money(genNet) }} / {{ money(genTax) }}</div></div>
        </div>
        <p class="wb-title" style="margin-top: 14px">成本行（不推送，只算毛利）</p>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead><tr><th>成本项</th><th>来源</th><th class="pv-num">金额</th></tr></thead>
            <tbody>
              <tr v-for="(l, i) in genCosts" :key="i">
                <td>{{ l.name }}</td><td>{{ l.source }}</td><td class="pv-num">{{ money(l.amount) }}</td>
              </tr>
              <tr v-if="!genCosts.length"><td colspan="3" class="pv-empty-cell">该账期无成本发生</td></tr>
            </tbody>
          </table>
        </div>
        <div class="ui-desc pv-kv pv-kv--2" style="margin-top: 10px">
          <div class="ui-desc__item"><div class="ui-desc__label">成本合计</div><div class="ui-desc__value">{{ money(genCost) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">毛利（不含税 − 成本）</div><div class="ui-desc__value pv-strong">{{ money(genNet - genCost) }}</div></div>
        </div>
        <div class="ui-alert ui-alert--info" style="margin-top: 12px">生成后事件变「已生成」，仍计入待出账；推送后变「已推送」。生成后不能改人数，只能撤回或红冲。</div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="genOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" :disabled="!genEvents.length" @click="submitGen">生成结算单</button>
      </template>
    </UiModal>

    <AssessmentSettleDetail v-model="sdOpen" :settle-id="sdId" />

    <!-- 人员结算：新增 / 调整 / 详情 / 作废 -->
    <UiModal v-model="staffAddOpen" :title="`新增人员结算明细 · ${detail?.id || ''}`" size="lg">
      <div class="pv-form-grid">
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">收款人</span>
          <input v-model="staffAddForm.payee" class="ui-input" placeholder="姓名 / 机构" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">主体类型</span>
          <select v-model="staffAddForm.entity" class="ui-select">
            <option>内部员工</option><option>外部个人</option><option>个体户</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">交付内容</span>
          <input v-model="staffAddForm.deliver" class="ui-input" placeholder="如：解读会 1 场" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">应结金额</span>
          <input v-model.number="staffAddForm.gross" type="number" min="0" class="ui-input" />
        </label>
      </div>
      <div class="ui-alert ui-alert--info" style="margin-top: 10px">个税口径：内部员工走工资薪金不代扣；外部个人按劳务报酬 20%（基数 = 应结 × 80%）；个体户按经营所得核定 1.5%。</div>
      <p v-if="staffErr" class="ui-field__error" style="margin-top: 8px">{{ staffErr }}</p>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="staffAddOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitStaffAdd">保存</button>
      </template>
    </UiModal>

    <UiModal v-model="staffAdjustOpen" :title="`调整结算 · ${staffCur?.id || ''}`" size="lg">
      <template v-if="staffCur">
        <div class="pv-form-grid">
          <label class="ui-field"><span class="ui-field__label">收款人</span><input class="ui-input" :value="staffCur.payee" disabled /></label>
          <label class="ui-field"><span class="ui-field__label">主体类型</span><input class="ui-input" :value="staffCur.entity" disabled /></label>
          <label class="ui-field"><span class="ui-field__label">应结</span><input class="ui-input" :value="money(staffCur.gross)" disabled /></label>
          <label class="ui-field">
            <span class="ui-field__label">扣减</span>
            <input v-model.number="staffAdjustForm.deduct" type="number" min="0" class="ui-input" />
            <span class="pv-muted-note">质量扣款、预支冲抵，不能为负</span>
          </label>
          <label class="ui-field" style="grid-column: span 2">
            <span class="ui-field__label ui-field__label--required">调整原因</span>
            <input v-model="staffAdjustForm.reason" class="ui-input" placeholder="必填，将留痕" />
          </label>
        </div>
        <div class="ui-alert ui-alert--info" style="margin-top: 10px">保存后个税与实付按主体类型口径自动重算：内部员工不代扣 / 外部个人 20%（基数 × 80%）/ 个体户 1.5%。</div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="staffAdjustOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitStaffAdjust">保存并重算</button>
      </template>
    </UiModal>

    <UiModal v-model="staffDetailOpen" :title="`结算明细 · ${staffCur?.id || ''}`" size="lg">
      <template v-if="staffCur">
        <div class="ui-desc pv-kv pv-kv--2" style="margin-bottom: 12px">
          <div class="ui-desc__item"><div class="ui-desc__label">收款人 / 主体</div><div class="ui-desc__value">{{ staffCur.payee }} · {{ staffCur.entity }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">交付内容</div><div class="ui-desc__value">{{ staffCur.deliver }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">应结</div><div class="ui-desc__value">{{ money(staffCur.gross) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">扣减</div><div class="ui-desc__value">{{ money(staffCur.deduct) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">代扣个税</div><div class="ui-desc__value">{{ money(staffCur.tax) }} · {{ staffCur.taxWay }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">实付</div><div class="ui-desc__value pv-strong">{{ money(staffCur.net) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">归集账单</div><div class="ui-desc__value">{{ staffCur.billId || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value"><UiTag :text="staffCur.status" :type="tagType(staffCur.status)" /></div></div>
        </div>
        <p class="wb-title">个税计算过程</p>
        <div class="ui-alert ui-alert--info">{{ staffFormula }}</div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="staffDetailOpen = false">关闭</button>
        <button v-if="staffCur && staffCur.status !== '作废'" type="button" class="ui-btn ui-btn--primary" @click="openStaffAdjust(staffCur)">调整扣减</button>
      </template>
    </UiModal>

    <UiModal v-model="staffVoidOpen" :title="`作废结算明细 ${staffCur?.id || ''}`" size="sm">
      <template v-if="staffCur">
        <div class="ui-alert ui-alert--warning" style="margin-bottom: 10px">作废后该明细不再计入成本与账单；已归集账单的须先解绑，否则成本口径会对不上。</div>
        <div class="ui-desc pv-kv pv-kv--2">
          <div class="ui-desc__item"><div class="ui-desc__label">收款人</div><div class="ui-desc__value">{{ staffCur.payee }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">实付</div><div class="ui-desc__value">{{ money(staffCur.net) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">归集账单</div><div class="ui-desc__value">{{ staffCur.billId || '未归集' }}</div></div>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="staffVoidOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitStaffVoid">确认作废</button>
      </template>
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
import AssessmentWizard from '../components/AssessmentWizard.vue'
import AssessmentSettleDetail from '../components/AssessmentSettleDetail.vue'
import { useAssessmentStore } from '@/stores/assessment'
import { tagType, money, money0, pct, num, todayStr } from '../status'
import { arOf, revLines, costLines, costTotal, wholeGapOf } from '../fin'
import { toastOk, toastErr } from '@/utils/toast'

const store = useAssessmentStore()

const talentPlans = computed(() => store.plans.filter((p) => p.bizType === '人才测评'))
const customerName = (id) => store.customerById(id)?.short || '—'

/* ---------- 列表 ---------- */
const filters = reactive({ kw: '', customerId: '', planId: '', status: '' })
const applied = reactive({ kw: '', customerId: '', planId: '', status: '' })
const page = ref(1)
const size = ref(10)
const filtered = computed(() => {
  let list = store.projects.slice()
  if (applied.kw) {
    const k = applied.kw.toLowerCase()
    list = list.filter((p) => `${p.id} ${p.name} ${p.contractNo}`.toLowerCase().includes(k))
  }
  if (applied.customerId) list = list.filter((p) => p.customerId === applied.customerId)
  if (applied.planId) list = list.filter((p) => p.planId === applied.planId)
  if (applied.status) list = list.filter((p) => p.status === applied.status)
  return list
})
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))
function apply() {
  Object.assign(applied, filters)
  page.value = 1
}
function reset() {
  Object.assign(filters, { kw: '', customerId: '', planId: '', status: '' })
  apply()
}
function settleOfProject(p) {
  return store.settleOfProject(p.id)
}

const wizOpen = ref(false)
const quickId = ref('')
function onQuickJump() {
  const p = store.projectById(quickId.value)
  if (p) openWB(p, 'overview')
  quickId.value = ''
}
function onCreated(id) {
  const p = store.projectById(id)
  if (p) openWB(p, 'overview')
}

/* ---------- 工作台 ---------- */
const WB_TABS = [
  { k: 'overview', t: '总览' },
  { k: 'participants', t: '参评人' },
  { k: 'delivery', t: '交付成果' },
  { k: 'reconcile', t: '核对与争议' },
  { k: 'bills', t: '结算' }
]
const SUB_MAP = {
  participants: [
    { k: 'participants', t: '名单' },
    { k: 'orders', t: '个人订单' }
  ],
  reconcile: [
    { k: 'reconcile', t: '人次核对' },
    { k: 'disputes', t: '争议' }
  ],
  bills: [
    { k: 'bills', t: '账单' },
    { k: 'staff', t: '人员结算' }
  ]
}
const wbOpen = ref(false)
const wbId = ref('')
const tab = ref('overview')
const wbSub = reactive({ participants: 'participants', reconcile: 'reconcile', bills: 'bills' })
const detail = computed(() => (wbId.value ? store.projectById(wbId.value) : null))
const subTabs = computed(() => SUB_MAP[tab.value] || null)
const bodyTab = computed(() => (subTabs.value ? wbSub[tab.value] : tab.value))
const projectParts = computed(() => (detail.value ? store.partsOfProject(detail.value.id) : []))
const projectDeliv = computed(() => (detail.value ? store.delivOfProject(detail.value.id) : []))
const projectReps = computed(() => (detail.value ? store.repsOfProject(detail.value.id) : []))
const projectOrders = computed(() => (detail.value ? store.ordersOfProject(detail.value.id) : []))
const projectEvents = computed(() =>
  detail.value ? store.eventsOfProject(detail.value.id).slice().sort((a, b) => (a.period === b.period ? (a.id < b.id ? -1 : 1) : a.period < b.period ? -1 : 1)) : []
)
const projectDisputes = computed(() => (detail.value ? store.disputesOfProject(detail.value.id) : []))
const projectStaff = computed(() => (detail.value ? store.staffAllOfProject(detail.value.id) : []))
const projectSettles = computed(() =>
  detail.value ? store.settlesOfProject(detail.value.id).filter((b) => b.status !== '已作废') : []
)
const contractStat = computed(() => {
  if (!detail.value) return '—'
  const ct = store.contractByNo(detail.value.contractNo)
  return ct ? ct.status : '—'
})
const ticket = computed(() => {
  const p = detail.value
  if (!p) return { landed: 0, cost: 0, profit: 0, totalAmt: 0, net: 0, tax: 0, taxable: 0, bill: null }
  const a = arOf(p)
  const landed = a.pushed + a.ready
  const tax = Math.round(landed - landed / (1 + (p.taxRate || 6) / 100))
  const netR = landed - tax
  const cost = costTotal(p)
  return { landed, cost, profit: netR - cost, totalAmt: landed, net: netR, tax, taxable: netR, bill: store.settleOfProject(p.id) }
})
function openWB(p, t = 'overview') {
  wbId.value = p.id
  tab.value = t
  wbOpen.value = true
}
function onJump() {
  tab.value = 'overview'
}

/* 总览 */
const overviewRev = computed(() => (detail.value ? revLines(detail.value) : []))
const overviewCost = computed(() => (detail.value ? costLines(detail.value) : []))
const checks = computed(() => {
  const p = detail.value
  if (!p) return []
  const diff = p.stats.completed - p.vendorCompleted
  const dl = projectDeliv.value
  const batchOK = (p.charges || [])
    .filter((c) => c.code === 'CH-01')
    .every((ch) => {
      const rq = (p.reserve || []).filter((r) => r.scale === ch.item).reduce((s, r) => s + (Number(r.qty) || 0), 0)
      return rq >= p.stats.completed || store.batches.some((x) => x.scale === ch.item && x.left >= p.stats.completed)
    })
  const ct = store.contractByNo(p.contractNo)
  const limitOK = ct ? ct.amount - ct.used >= 0 : true
  const orders = projectOrders.value.length
  const bill = store.settleOfProject(p.id)
  return [
    {
      a: '发放名单已去重',
      r: p.stats.imported - p.stats.dup === p.stats.sent ? '通过' : '异常',
      tone: p.stats.imported - p.stats.dup === p.stats.sent ? 'success' : 'danger',
      d: `原始 ${p.stats.imported} 条，合并 ${p.stats.dup} 条 → ${p.stats.sent}`
    },
    {
      a: '完成人次差额已归因',
      r: diff === 0 || p.attr ? '通过' : '未通过',
      tone: diff === 0 || p.attr ? 'success' : 'danger',
      d: `我方 ${p.stats.completed} / 供应商 ${p.vendorCompleted}${p.attr ? `，${p.attr}` : ''}`
    },
    {
      a: '个人订单已生成',
      r: orders ? '通过' : '未生成',
      tone: orders ? 'success' : 'default',
      d: orders ? `${orders} 条（参评人 × 量表）` : '需先锁定人次'
    },
    {
      a: '交付成果客户确认',
      r: dl.length && dl.every((d) => d.confirmed) ? '通过' : '部分未确认',
      tone: dl.length && dl.every((d) => d.confirmed) ? 'success' : 'warning',
      d: `${dl.filter((d) => d.confirmed).length} / ${dl.length} 项已确认`
    },
    {
      a: '点数批次充足',
      r: batchOK ? '通过' : '不足',
      tone: batchOK ? 'success' : 'danger',
      d: (p.charges || [])
        .filter((c) => c.code === 'CH-01')
        .map((ch) => `${ch.item} 需 ${p.stats.completed}`)
        .join('、')
    },
    {
      a: '合同额度充足',
      r: limitOK ? '通过' : '超额',
      tone: limitOK ? 'success' : 'danger',
      d: `剩余 ${money0((ct?.amount || 0) - (ct?.used || 0))} / ${money0(ct?.amount || 0)}`
    },
    {
      a: '同账期未重复出账',
      r: bill ? '已出账' : '未出账',
      tone: bill ? 'warning' : 'success',
      d: bill ? `${bill.id} · ${bill.period}` : `可生成 ${p.firstPeriod} 账单`
    }
  ]
})
const blockCount = computed(() => checks.value.filter((c) => c.tone === 'danger').length)

/* 参评人 */
const partStats = computed(() => {
  const p = detail.value
  if (!p) return []
  const ps = p.stats
  const notDone = Math.max(ps.sent - ps.completed, 0)
  return [
    { label: '应发放（去重后）', value: num(ps.sent), foot: `导入 ${ps.imported} / 去重 ${ps.dup}`, tone: 'primary' },
    { label: '开考', value: num(ps.started), foot: `开考率 ${pct(ps.sent ? ps.started / ps.sent : 0)}` },
    { label: '完成（我方）', value: num(ps.completed), foot: `完成率 ${pct(ps.sent ? ps.completed / ps.sent : 0)}` },
    { label: '未完成', value: num(notDone), tone: notDone ? 'warn' : '' }
  ]
})
const pKw = ref('')
const pState = ref('')
const filteredParts = computed(() =>
  projectParts.value.filter((r) => {
    if (pState.value && r.state !== pState.value) return false
    if (pKw.value && !`${r.name} ${r.phone} ${r.job}`.toLowerCase().includes(pKw.value.toLowerCase())) return false
    return true
  })
)
const partOpen = ref(false)
const partErr = ref('')
const partForm = reactive({ name: '', phone: '', scale: '', src: '手工录入', job: '' })
function openParticipant() {
  Object.assign(partForm, { name: '', phone: '', scale: detail.value?.scales?.[0] || '', src: '手工录入', job: '' })
  partErr.value = ''
  partOpen.value = true
}
function submitParticipant() {
  if (!partForm.name.trim()) { partErr.value = '请填写姓名'; return }
  if (!/^\d{11}$/.test(partForm.phone.trim())) { partErr.value = '请填写 11 位手机号'; return }
  if (!partForm.scale) { partErr.value = '请选择量表'; return }
  store.addParticipant(wbId.value, { ...partForm, name: partForm.name.trim(), phone: partForm.phone.trim() })
  partOpen.value = false
  toastOk('参评人已添加')
}
const importOpen = ref(false)
const importSrc = ref('Excel 导入')
const importText = ref('')
const importErr = ref('')
function openImport() {
  importSrc.value = 'Excel 导入'
  importText.value = ''
  importErr.value = ''
  importOpen.value = true
}
function submitImport() {
  const lines = importText.value
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean)
  if (!lines.length) { importErr.value = '请粘贴参评人名单'; return }
  const rows = []
  for (const line of lines) {
    const [name, phone, job] = line.split(/[,，\t]/).map((x) => (x || '').trim())
    if (!name || !/^\d{11}$/.test(phone || '')) { importErr.value = `格式错误：${line}`; return }
    rows.push({ name, phone, job: job || '' })
  }
  const scales = detail.value?.scales || []
  rows.forEach((r) => {
    scales.forEach((sc) => {
      store.addParticipant(wbId.value, { name: r.name, phone: r.phone, job: r.job, scale: sc, src: importSrc.value })
    })
  })
  importOpen.value = false
  toastOk(`已导入 ${rows.length} 人，生成 ${rows.length * scales.length} 条记录`)
}
const channelOpen = ref(false)
const channelForm = reactive({ channel: 'API' })
function openChannel() {
  channelForm.channel = detail.value?.reportChannel || 'API'
  channelOpen.value = true
}
function saveChannel() {
  if (detail.value) store.updateProject(detail.value.id, { reportChannel: channelForm.channel })
  channelOpen.value = false
  toastOk(`回传方式已更新为 ${channelForm.channel}`)
}

/* 个人订单 */
const oFilters = reactive({ kw: '', scale: '', period: '', bill: '' })
const orderPage = ref(1)
const orderSize = ref(10)
const orderPeriods = computed(() => [...new Set(projectOrders.value.map((o) => o.period))].filter(Boolean))
const filteredOrders = computed(() =>
  projectOrders.value.filter((o) => {
    if (oFilters.kw && !`${o.no} ${o.name} ${o.scale}`.toLowerCase().includes(oFilters.kw.toLowerCase())) return false
    if (oFilters.scale && o.scale !== oFilters.scale) return false
    if (oFilters.period && o.period !== oFilters.period) return false
    if (oFilters.bill === '已归集' && !o.billId) return false
    if (oFilters.bill === '未归集' && o.billId) return false
    return true
  })
)
const orderPageRows = computed(() =>
  filteredOrders.value.slice((orderPage.value - 1) * orderSize.value, orderPage.value * orderSize.value)
)
function genOrders() {
  const res = store.generateOrders(wbId.value)
  if (!res.ok) {
    toastErr(res.msg)
    return
  }
  toastOk(res.existed ? `订单已存在 ${res.count} 条（幂等，不重复生成）` : `已生成 ${res.count} 条个人订单（参评人 × 量表）`)
}

/* 交付成果 */
function delivState(d) {
  if (d.confirmed) return { text: '已确认', tone: 'success' }
  if (d.done) return { text: '已交付', tone: 'warning' }
  return { text: '未开始', tone: 'default' }
}
const delivStats = computed(() => {
  const p = detail.value
  if (!p) return []
  const dl = projectDeliv.value
  const conf = dl.filter((d) => d.confirmed)
  const reps = projectReps.value
  const matched = reps.filter((r) => r.matched).length
  const sumReport = dl.filter((d) => d.code === 'CH-04')
  const meetings = dl.filter((d) => d.code === 'CH-06' || d.code === 'CH-07')
  return [
    { label: '个人报告归档', value: `${matched} / ${p.stats.sent}`, foot: `待认领 ${reps.length - matched} 份`, tone: 'primary' },
    { label: '汇总报告', value: `${sumReport.filter((d) => d.confirmed).length} / ${sumReport.length}` },
    { label: '解读会', value: `${meetings.filter((d) => d.confirmed).length} / ${meetings.length}` },
    { label: '可计费金额', value: money(conf.reduce((s, d) => s + d.qty * d.price, 0)), foot: `待确认 ${money(dl.filter((d) => !d.confirmed).reduce((s, d) => s + d.qty * d.price, 0))}` }
  ]
})
const deliverOpen = ref(false)
const deliverForm = reactive({ code: '', qty: 1, owner: '', planDate: '' })
const deliverOptions = computed(() => {
  const p = detail.value
  if (!p) return []
  const CI = { 'CH-04': '汇总报告', 'CH-06': '解读会·本地', 'CH-07': '解读会·异地' }
  return (p.charges || [])
    .filter((c) => c.code !== 'CH-01' && c.code !== 'CH-02')
    .map((c) => ({ code: c.code, name: CI[c.code] || c.name, price: c.price, unit: c.unit }))
})
function openDeliverNew() {
  if (!deliverOptions.value.length) { toastErr('本项目方案未配置可交付的收费项'); return }
  Object.assign(deliverForm, { code: deliverOptions.value[0].code, qty: 1, owner: detail.value?.head || '李静', planDate: todayStr() })
  deliverOpen.value = true
}
function submitDeliverNew() {
  if (!deliverForm.code) { toastErr('请选择交付物类型'); return }
  if (!deliverForm.qty || deliverForm.qty < 1) { toastErr('请填写数量'); return }
  if (!deliverForm.planDate) { toastErr('请选择计划日期'); return }
  const id = store.addDeliver(wbId.value, { ...deliverForm })
  deliverOpen.value = false
  if (id) toastOk(`已创建交付物 ${id}`)
}
function confirmDeliver(d) {
  store.confirmDeliver(d.id)
  toastOk(`${d.id} 已客户确认，可计入账单（${money(d.qty * d.price)}）`)
}
const claimOpen = ref(false)
const claimRep = ref(null)
const claimName = ref('')
function openClaim(r) {
  claimRep.value = r
  claimName.value = ''
  claimOpen.value = true
}
function submitClaim() {
  if (!claimName.value) { toastErr('请选择关联参评人'); return }
  store.claimRep(wbId.value, claimRep.value.ext, claimName.value)
  claimOpen.value = false
  toastOk('已认领并归档')
}

/* 人次核对 */
const diff = computed(() => (detail.value ? detail.value.stats.completed - detail.value.vendorCompleted : 0))
const disputeCount = computed(() => projectDisputes.value.reduce((s, d) => s + (Number(d.count) || 0), 0))
const allDelivConfirmed = computed(() => projectDeliv.value.length > 0 && projectDeliv.value.every((d) => d.confirmed))
function attributeCross() {
  if (!detail.value) return
  const d = diff.value
  store.updateProject(detail.value.id, { attr: `跨期 ${Math.max(d, 0)} 人计入下期，本期按 ${detail.value.vendorCompleted} 计` })
  store.projectById(detail.value.id).attr = `跨期 ${Math.max(d, 0)} 人计入下期，本期按 ${detail.value.vendorCompleted} 计`
  toastOk('已归因为跨期，可锁定')
}
const lockOpen = ref(false)
const lockMode = ref('normal')
function openLock() {
  if (!detail.value) return
  lockMode.value = diff.value !== 0 && !detail.value.attr ? 'diff' : 'normal'
  lockOpen.value = true
}
function submitLock() {
  if (!detail.value) return
  if (lockMode.value === 'diff') {
    const d = diff.value
    store.updateProject(detail.value.id, { attr: `跨期 ${d} 人计入下期，本期按 ${detail.value.vendorCompleted} 计` })
    store.lockProject(detail.value.id)
    lockOpen.value = false
    toastOk(`已按跨期归因并锁定 ${detail.value.id}，可生成个人订单与账单`)
    return
  }
  store.lockProject(detail.value.id)
  lockOpen.value = false
  toastOk(`已锁定 ${detail.value.id}，可生成个人订单与账单`)
}

/* 争议 */
const evidenceOpen = ref(false)
const evidenceRow = ref(null)
const evidenceForm = reactive({ evidence: '无', action: '已拒收，按全额计' })
function openEvidence(d) {
  evidenceRow.value = d
  evidenceForm.evidence = d.evidence && d.evidence !== '—' ? d.evidence : '无'
  evidenceForm.action = d.action && d.action !== '—' ? d.action : '已拒收，按全额计'
  evidenceOpen.value = true
}
function submitEvidence() {
  if (!evidenceRow.value) return
  store.updateDispute(evidenceRow.value.id, {
    evidence: evidenceForm.evidence,
    action: evidenceForm.evidence === '无' ? '无举证，不接受扣减' : evidenceForm.action
  })
  evidenceOpen.value = false
  toastOk('争议处理已保存')
}
function closeDispute(d) {
  if (d.evidence === '—' || !d.evidence) store.updateDispute(d.id, { evidence: '无', action: '无举证，不接受扣减' })
  store.updateDispute(d.id, { status: '已关闭' })
  toastOk(`${d.id} 已关闭`)
}

/* 账单 */
const billStats = computed(() => {
  const p = detail.value
  if (!p) return []
  const a = arOf(p)
  const locked = projectSettles.value.filter((b) => ['已生成', '已推送', '已入账单', '已红冲'].includes(b.status))
  const netPushed = locked.reduce((s, b) => s + (Number(b.net) || 0), 0)
  const costPushed = locked.reduce((s, b) => s + (Number(b.cost) || 0), 0)
  const gp = netPushed - costPushed
  return [
    { label: '应收合计', value: money(a.total), tone: 'primary' },
    { label: '已出账', value: money(a.pushed), foot: `${projectSettles.value.filter((b) => ['已推送', '已入账单'].includes(b.status)).length} 张` },
    { label: '待出账', value: money(a.ready), foot: genPeriods.value.length ? `可生成 ${genPeriods.value.length} 张` : a.ready ? '已生成未推送' : '无', tone: a.ready ? 'warn' : '' },
    { label: '未触达', value: money(a.untouched) },
    { label: '待红冲', value: a.red ? `−${money(a.red)}` : '—', tone: a.red ? 'danger' : '' },
    { label: '已锁定毛利', value: money(gp), foot: `不含税 ${money(netPushed)} · 率 ${netPushed ? ((gp / netPushed) * 100).toFixed(1) : '0.0'}%` }
  ]
})
const genPeriods = computed(() => (detail.value ? store.genPeriodsOf(detail.value.id) : []))
const genOpen = ref(false)
const genPeriod = ref('')
const nextSettlePreview = computed(() => `TS-AS-2026-${String(store.settleSeq + 1).padStart(4, '0')}`)
const genEvents = computed(() =>
  detail.value ? store.eventsOfProject(detail.value.id).filter((e) => e.period === genPeriod.value && e.status === '待出账') : []
)
const genWait = computed(() =>
  detail.value ? store.eventsOfProject(detail.value.id).filter((e) => e.period === genPeriod.value && e.status === '待触达') : []
)
const genWaitTotal = computed(() => genWait.value.reduce((s, e) => s + e.amount, 0))
const genTotal = computed(() => genEvents.value.reduce((s, e) => s + e.amount, 0))
const genTax = computed(() => Math.round(genTotal.value - genTotal.value / (1 + (detail.value?.taxRate || 6) / 100)))
const genNet = computed(() => genTotal.value - genTax.value)
const genCosts = computed(() => (detail.value ? costLines(detail.value, genPeriod.value) : []))
const genCost = computed(() => genCosts.value.reduce((s, l) => s + l.amount, 0))
const genGap = computed(() => (detail.value && genPeriod.value ? wholeGapOf(detail.value, genPeriod.value) : null))
const genPeriodQty = computed(() => {
  const p = detail.value
  if (!p) return 0
  const pq = (p.periodQty || {})[genPeriod.value] || {}
  return Object.values(pq).reduce((s, n) => s + (Number(n) || 0), 0)
})
function openGen() {
  if (!genPeriods.value.length) {
    toastErr('本期无可出账事件：人次未锁定或交付物未确认，见「未触达」段')
    return
  }
  genPeriod.value = genPeriods.value[0]
  genOpen.value = true
}
function submitGen() {
  if (!detail.value) return
  const res = store.generateSettle(detail.value.id, genPeriod.value)
  if (!res.ok) {
    toastErr(res.msg)
    return
  }
  genOpen.value = false
  toastOk(`已生成 ${res.id}（含税 ${money(res.total)}）`)
}
const sdOpen = ref(false)
const sdId = ref('')
function openSettleDetail(id) {
  sdId.value = id
  sdOpen.value = true
}

/* 人员结算 */
const sFilters = reactive({ kw: '', entity: '', status: '' })
const filteredStaff = computed(() =>
  projectStaff.value.filter((s) => {
    if (sFilters.entity && s.entity !== sFilters.entity) return false
    if (sFilters.status && s.status !== sFilters.status) return false
    if (sFilters.kw && !`${s.id} ${s.payee} ${s.deliver}`.toLowerCase().includes(sFilters.kw.toLowerCase())) return false
    return true
  })
)
const staffStats = computed(() => {
  const list = projectStaff.value.filter((s) => s.status !== '作废')
  const gross = list.reduce((s, x) => s + (Number(x.gross) || 0), 0)
  const deduct = list.reduce((s, x) => s + (Number(x.deduct) || 0), 0)
  const tax = list.reduce((s, x) => s + (Number(x.tax) || 0), 0)
  return [
    { label: '应结合计', value: money(gross), foot: `${list.length} 条`, tone: 'primary' },
    { label: '扣减', value: money(deduct) },
    { label: '代扣个税', value: money(tax) },
    { label: '实付合计', value: money(gross - deduct - tax) }
  ]
})
const staffAddOpen = ref(false)
const staffErr = ref('')
const staffAddForm = reactive({ payee: '', entity: '外部个人', deliver: '', gross: 0 })
function openStaffAdd() {
  Object.assign(staffAddForm, { payee: '', entity: '外部个人', deliver: '', gross: 0 })
  staffErr.value = ''
  staffAddOpen.value = true
}
function submitStaffAdd() {
  if (!staffAddForm.payee.trim()) { staffErr.value = '请填写收款人'; return }
  if (!staffAddForm.gross || Number(staffAddForm.gross) <= 0) { staffErr.value = '请填写应结金额'; return }
  const id = store.addStaff(wbId.value, { ...staffAddForm, payee: staffAddForm.payee.trim() })
  staffAddOpen.value = false
  const s = store.staff.find((x) => x.id === id)
  toastOk(`已登记：应结 ${money(s.gross)}，代扣个税 ${money(s.tax)}，实付 ${money(s.net)}`)
}
const staffCur = ref(null)
const staffAdjustOpen = ref(false)
const staffAdjustForm = reactive({ deduct: 0, reason: '' })
const staffDetailOpen = ref(false)
const staffVoidOpen = ref(false)
const staffFormula = computed(() => {
  const s = staffCur.value
  if (!s) return ''
  const base = Math.max(s.gross - s.deduct, 0)
  if (s.entity === '内部员工') return '不代扣（工资薪金由薪资模块处理）'
  if (s.entity === '外部个人') return `${money(base)} × 80% × 20% = ${money(s.tax)}`
  return `${money(base)} × 1.5% = ${money(s.tax)}`
})
function openStaffDetail(s) {
  staffCur.value = s
  staffDetailOpen.value = true
}
function openStaffAdjust(s) {
  staffCur.value = s
  staffDetailOpen.value = false
  staffAdjustForm.deduct = s.deduct || 0
  staffAdjustForm.reason = ''
  staffAdjustOpen.value = true
}
function submitStaffAdjust() {
  if (!staffCur.value) return
  const res = store.adjustStaff(staffCur.value.id, staffAdjustForm.deduct, staffAdjustForm.reason)
  if (!res.ok) {
    toastErr(res.msg)
    return
  }
  staffAdjustOpen.value = false
  toastOk('已调整，个税与实付已重算')
}
function openStaffVoid(s) {
  staffCur.value = s
  staffVoidOpen.value = true
}
function submitStaffVoid() {
  if (!staffCur.value) return
  const res = store.voidStaff(staffCur.value.id)
  if (!res.ok) {
    toastErr(res.msg)
    return
  }
  staffVoidOpen.value = false
  toastOk('已作废，留痕已记录')
}

function signed(n) {
  const v = Number(n) || 0
  return `${v < 0 ? '−' : ''}${money(Math.abs(v))}`
}
</script>

<style scoped>
.quick-jump {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}
.quick-jump__label {
  font-size: 13px;
  color: #595959;
}
.quick-jump__ctrl {
  width: 280px;
}
.ticket {
  border: 1px solid #e8e8e8;
  border-radius: 6px;
  padding: 12px 14px;
  margin-bottom: 12px;
  background: #fafafa;
}
.ticket__top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  flex-wrap: wrap;
}
.ticket__right {
  display: flex;
  align-items: center;
  gap: 8px;
}
.ticket__id {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  font-weight: 600;
  color: #262626;
}
.ticket__name {
  margin-top: 4px;
  font-size: 15px;
  font-weight: 600;
  color: #262626;
}
.ticket__meta {
  margin-top: 4px;
  font-size: 12px;
  color: #8c8c8c;
}
.ticket__kpis {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 22px;
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px dashed #e8e8e8;
}
.ticket__kpi {
  font-size: 12px;
  color: #8c8c8c;
}
.ticket__kpi b {
  margin-left: 6px;
  font-size: 14px;
  font-weight: 600;
  color: #262626;
}
.sub-tabs {
  display: flex;
  gap: 18px;
  margin: -4px 0 12px;
  padding-left: 2px;
}
.sub-tab {
  border: 0;
  background: transparent;
  padding: 2px 0 5px;
  font-size: 13px;
  color: #595959;
  cursor: pointer;
  border-bottom: 2px solid transparent;
}
.sub-tab.is-on {
  color: #1677ff;
  font-weight: 600;
  border-bottom-color: #1677ff;
}
.wb-grid {
  display: grid;
  grid-template-columns: 1.15fr 1fr;
  gap: 12px;
  align-items: start;
}
.wb-title {
  margin: 0 0 3px;
  font-size: 14px;
  font-weight: 600;
  color: #262626;
}
.wb-sub {
  margin: 0 0 10px;
  font-size: 12px;
  color: #8c8c8c;
}
.wb-sum {
  display: flex;
  justify-content: space-between;
  padding: 6px 0;
  font-size: 13px;
  color: #595959;
  border-bottom: 1px dashed #f0f0f0;
}
.wb-sum b {
  color: #262626;
  font-weight: 600;
}
.wb-sum--total {
  border-bottom: 0;
  border-top: 1px solid #e8e8e8;
  margin-top: 4px;
  padding-top: 8px;
}
@media (max-width: 900px) {
  .wb-grid {
    grid-template-columns: 1fr;
  }
}
</style>
