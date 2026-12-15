<template>
  <UiModal :model-value="modelValue" :title="p ? `项目主档 · ${p.id}` : '项目主档'" size="2xl" @update:model-value="$emit('update:modelValue', $event)">
    <template v-if="p">
      <div class="detail-head">
        <div>
          <div class="detail-head__main">{{ p.name }} <UiTag :text="p.status" :type="tagType(p.status)" style="margin-left: 6px" /></div>
          <div class="detail-head__sub">{{ clientName }} · {{ p.contract || '无合同' }} · {{ p.kind }}{{ p.kind === '附加项' ? `（父项目 ${p.parentId}）` : '' }} · {{ p.start }} ~ {{ p.end }}</div>
        </div>
        <div class="pv-ops">
          <button v-if="p.status === '草稿'" type="button" class="ui-btn ui-btn--primary ui-btn--sm" @click="activate">立项</button>
          <button v-if="p.kind === '项目'" type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="$emit('navigate', { page: '福利项目', query: { open: p.id } })">在项目列表打开</button>
        </div>
      </div>

      <div class="tabs-line" style="margin-bottom: 14px">
        <span v-for="t in tabs" :key="t.k" class="tabs-line__tab" :class="{ 'is-on': tab === t.k }" @click="tab = t.k">{{ t.t }}</span>
      </div>

      <!-- 概览 -->
      <template v-if="tab === 'info'">
        <div v-if="p.kind === '附加项'" class="ui-desc pv-kv pv-kv--3" style="margin-bottom: 14px">
          <div class="ui-desc__item"><div class="ui-desc__label">附加项名称</div><div class="ui-desc__value">{{ p.name }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">关联主体项目</div><div class="ui-desc__value">{{ p.parentId || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">客户</div><div class="ui-desc__value">{{ clientName }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">收费模式</div><div class="ui-desc__value">{{ chargeDesc(store, p) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">目录编号 / 名称</div><div class="ui-desc__value">{{ p.addonId || '—' }} · {{ addonCat?.name || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">供应商</div><div class="ui-desc__value">{{ addonCat?.vendor || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">目录价格 / 成本</div><div class="ui-desc__value">{{ money0(addonCat?.price || 0) }} / {{ money0(addonCat?.cost || 0) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">适用范围</div><div class="ui-desc__value">{{ addonCat?.scope || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">覆盖人数 / 状态</div><div class="ui-desc__value">{{ p.headcount }} 人 · {{ p.status }}</div></div>
        </div>
        <div v-else class="ui-desc pv-kv pv-kv--4" style="margin-bottom: 14px">
          <div class="ui-desc__item"><div class="ui-desc__label">项目号 / 名称</div><div class="ui-desc__value">{{ p.id }} · {{ p.name }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">客户</div><div class="ui-desc__value">{{ clientName }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">合同号</div><div class="ui-desc__value">{{ p.contract || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">业务类型</div><div class="ui-desc__value">{{ p.bizType }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">服务方案</div><div class="ui-desc__value">{{ p.planId || '—' }} {{ p.scheme || '' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">方案版本</div><div class="ui-desc__value">{{ p.ver || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">快照编号</div><div class="ui-desc__value">{{ p.snapshot || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">覆盖人数</div><div class="ui-desc__value">{{ p.headcount }} 人</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">合同预算</div><div class="ui-desc__value">{{ p.budget == null ? '按实结算' : money0(p.budget) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">封顶金额</div><div class="ui-desc__value">{{ p.capping == null ? '—' : money0(p.capping) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">服务期</div><div class="ui-desc__value">{{ p.start }} ~ {{ p.end }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">负责人</div><div class="ui-desc__value">{{ p.owner }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">人员来源</div><div class="ui-desc__value">{{ p.personSource }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">价格来源</div><div class="ui-desc__value">{{ p.priceSource }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">收费模式</div><div class="ui-desc__value">{{ p.chargeMode }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">业务线</div><div class="ui-desc__value">{{ (p.lines || []).join(' / ') || '—' }}</div></div>
        </div>

        <template v-if="p.kind === '项目'">
          <p class="pv-section__title">预算执行</p>
          <div class="budget-bar">
            <div class="budget-bar__head">
              <span>已发生 {{ money0(used.total) }} / 预算 {{ p.budget == null ? '按实结算' : money0(p.budget) }}</span>
              <span :style="budgetRate > 1 ? 'color:#cf1322' : ''">执行率 {{ p.budget ? pct(budgetRate) : '—' }}</span>
            </div>
            <div class="budget-bar__track"><div class="budget-bar__fill" :class="{ 'is-over': budgetRate > 1 }" :style="{ width: Math.min(100, budgetRate * 100) + '%' }"></div></div>
          </div>
          <p class="pv-section__title" style="margin-top: 14px">预算构成</p>
          <div class="pv-table-wrap pv-table-wrap--fit" style="margin-bottom: 12px">
            <table class="ui-table">
              <thead><tr><th>构成项</th><th>取数口径</th><th class="pv-num">已发生金额</th><th class="pv-num">占预算</th></tr></thead>
              <tbody>
                <tr><td class="pv-strong">商业险保费</td><td>本项目保单年保费合计（不含已到期）</td><td class="pv-num">{{ money0(comp.policy) }}</td><td class="pv-num">{{ p.budget ? pct(comp.policy / p.budget) : '—' }}</td></tr>
                <tr><td class="pv-strong">弹性福利采购</td><td>采购批次金额合计（名单人数 × 人均额度）</td><td class="pv-num">{{ money0(comp.purchase) }}</td><td class="pv-num">{{ p.budget ? pct(comp.purchase / p.budget) : '—' }}</td></tr>
                <tr><td class="pv-strong">健康服务名额</td><td>名额数 × 套餐价（购买名额，不等于到检计费）</td><td class="pv-num">{{ money0(comp.health) }}</td><td class="pv-num">{{ p.budget ? pct(comp.health / p.budget) : '—' }}</td></tr>
                <tr v-if="comp.addon"><td class="pv-strong">附加项成本</td><td>附加项保单保费 / 采购金额合计</td><td class="pv-num">{{ money0(comp.addon) }}</td><td class="pv-num">{{ p.budget ? pct(comp.addon / p.budget) : '—' }}</td></tr>
                <tr>
                  <td class="pv-strong">合计</td><td>预算内已发生</td>
                  <td class="pv-num pv-strong">{{ money0(comp.total) }}</td><td class="pv-num">{{ p.budget ? pct(comp.total / p.budget) : '—' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="pv-note">预算只做额度控制提示，不阻断交付；健康服务按购买名额计入预算，实际账单仅按到检人次计费，爽约不计费。附加项按收费模式区分：含在主项目报价的只归集成本不单独向客户收费，单独收费的单独出账，客户直付供应商的仅记台账。</div>
          <template v-if="addons.length">
            <p class="pv-section__title" style="margin-top: 14px">附加项（{{ addons.length }}）</p>
            <div class="pv-table-wrap pv-table-wrap--fit">
              <table class="ui-table">
                <thead><tr><th>附加项编号</th><th>名称</th><th>业务线</th><th>收费模式</th><th class="pv-num">覆盖</th><th>状态</th><th>操作</th></tr></thead>
                <tbody>
                  <tr v-for="a in addons" :key="a.id">
                    <td class="pv-strong">{{ a.id }}</td><td>{{ a.name }}</td><td>{{ (a.lines || []).join(' / ') }}</td>
                    <td><UiTag :text="chargeDesc(store, a)" :type="a.chargeMode === '单独收费' ? 'success' : a.chargeMode === '含在主项目报价' ? 'warning' : 'default'" /></td>
                    <td class="pv-num">{{ a.headcount }} 人</td><td><UiTag :text="a.status" :type="tagType(a.status)" /></td>
                    <td><button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openChild(a)">主档</button></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </template>
        </template>

        <template v-else>
          <p class="pv-note">附加项与主项目的关系：{{ p.chargeMode === '含在主项目报价' ? '含在主项目报价，不单独向客户收费；交付后生成内部核算单归集成本，作为主项目毛利抵减。' : p.chargeMode === '单独收费' ? '单独收费，按自身交付对象生成客户账单；附加项不另收服务费。' : '客户直付供应商，不生成客户账单，仅保留交付台账。' }}</p>
        </template>
      </template>

      <!-- 计划与交付 -->
      <template v-else-if="tab === 'plans'">
        <div class="pv-table-wrap pv-table-wrap--fit" style="margin-bottom: 14px">
          <table class="ui-table">
            <thead><tr><th>计划号</th><th>计划名称</th><th>业务线</th><th class="pv-num">覆盖</th><th>有效期</th><th>交付对象</th><th>状态</th><th>操作</th></tr></thead>
            <tbody>
              <tr v-for="pl in plans" :key="pl.id">
                <td class="pv-strong">{{ pl.id }}</td><td>{{ pl.name }}</td>
                <td><UiTag :text="pl.line" type="primary" /></td>
                <td class="pv-num">{{ pl.headcount }} 人</td>
                <td>{{ pl.start }} ~ {{ pl.end }}</td>
                <td>{{ deliveryText(pl) }}</td>
                <td><UiTag :text="pl.status" :type="tagType(pl.status)" /></td>
                <td><button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openPlan(pl)">详情</button></td>
              </tr>
              <tr v-if="!plans.length"><td colspan="8" class="pv-empty-cell">暂无福利计划</td></tr>
            </tbody>
          </table>
        </div>
        <p class="pv-section__title">交付结构</p>
        <div class="tree">
          <div class="tree__root">{{ p.id }} · {{ p.name }}</div>
          <div v-for="pl in plans" :key="pl.id" class="tree__branch">
            <div class="tree__node">
              <span class="tree__line">{{ pl.line }}</span>
              <span class="pv-strong">{{ pl.id }}</span>
              <span>{{ pl.name }}</span>
              <span class="pv-cell__sub">{{ deliveryText(pl) }}</span>
              <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openPlan(pl)">查看计划</button>
            </div>
            <div v-for="po in store.policies.filter((x) => x.plan === pl.id)" :key="po.id" class="tree__leaf">
              保单 {{ po.policyNo === '—' ? po.id : po.policyNo }} · {{ po.product }} · {{ po.insured }} 人 · {{ money0(po.premium) }} · {{ po.status }}
            </div>
            <div v-for="pu in store.purchases.filter((x) => x.plan === pl.id)" :key="pu.id" class="tree__leaf">
              采购批次 {{ pu.id }} · {{ pkgName(pu.pkgId) }} · {{ pu.people }} 份 · {{ money0(pu.amount) }} · {{ pu.state }}
            </div>
            <div v-for="h in store.healthPlan.filter((x) => x.plan === pl.id)" :key="h.id" class="tree__leaf">
              体检名额 {{ h.id }} · {{ h.pkg }} · 名额 {{ h.quota }} / 已报送 {{ h.issued }} · {{ h.vendor }}
            </div>
          </div>
          <div v-for="a in addons" :key="a.id" class="tree__branch">
            <div class="tree__node">
              <span class="tree__line is-addon">附加项</span>
              <span class="pv-strong">{{ a.id }}</span>
              <span>{{ a.name }}</span>
              <span class="pv-cell__sub">{{ chargeDesc(store, a) }}</span>
              <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openChild(a)">查看主档</button>
            </div>
            <div v-for="po in store.policies.filter((x) => x.project === a.id)" :key="po.id" class="tree__leaf">
              保单 {{ po.policyNo === '—' ? po.id : po.policyNo }} · {{ po.product }} · {{ po.insured }} 人 · {{ money0(po.premium) }} · {{ po.status }}
            </div>
          </div>
          <div v-if="!plans.length && !addons.length" class="pv-empty-cell">尚无交付结构</div>
        </div>
      </template>

      <!-- 保单 -->
      <template v-else-if="tab === 'policies'">
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead><tr><th>保单号</th><th>计划</th><th>产品</th><th>供应商</th><th class="pv-num">在保</th><th class="pv-num">年保费</th><th>保障期间</th><th>状态</th><th>操作</th></tr></thead>
            <tbody>
              <tr v-for="po in policies" :key="po.id">
                <td>
                  <div class="pv-cell__main pv-strong">{{ po.policyNo === '—' ? po.id : po.policyNo }}</div>
                  <div v-if="po.policyNo === '—'" class="pv-cell__sub">投保中</div>
                </td>
                <td>{{ po.plan || '—' }}</td>
                <td>{{ po.product }}</td>
                <td>{{ po.vendor }}</td>
                <td class="pv-num">{{ po.insured }}</td>
                <td class="pv-num">{{ money0(po.premium) }}</td>
                <td>{{ po.start }} ~ {{ po.end }}</td>
                <td><UiTag :text="po.status" :type="tagType(po.status)" /></td>
                <td><button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openPolicy(po)">详情</button></td>
              </tr>
              <tr v-if="!policies.length"><td colspan="9" class="pv-empty-cell">暂无保单</td></tr>
            </tbody>
          </table>
        </div>
        <div class="pv-note" style="margin-top: 10px">保单是商业险唯一的承保凭证；增减员、替换只能走批单，续保生成新保单并终止旧保单。</div>
      </template>

      <!-- 采购与核销 -->
      <template v-else-if="tab === 'purchases'">
        <p class="pv-section__title">采购批次（{{ purchases.length }}）</p>
        <div class="pv-table-wrap pv-table-wrap--fit" style="margin-bottom: 14px">
          <table class="ui-table">
            <thead><tr><th>批次号</th><th>计划</th><th>福利包</th><th class="pv-num">人数</th><th class="pv-num">采购额</th><th class="pv-num">已核销</th><th>结算口径</th><th>状态</th><th>操作</th></tr></thead>
            <tbody>
              <tr v-for="pu in purchases" :key="pu.id">
                <td class="pv-strong">{{ pu.id }}</td><td>{{ pu.plan }}</td><td>{{ pkgName(pu.pkgId) }}</td>
                <td class="pv-num">{{ pu.people }} 份</td><td class="pv-num">{{ money0(pu.amount) }}</td>
                <td class="pv-num">{{ pu.redeemed }} 份</td><td>{{ pu.settle }}</td>
                <td><UiTag :text="pu.state" :type="tagType(pu.state)" /></td>
                <td><button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openPurchase(pu)">详情</button></td>
              </tr>
              <tr v-if="!purchases.length"><td colspan="9" class="pv-empty-cell">暂无采购批次</td></tr>
            </tbody>
          </table>
        </div>
        <p class="pv-section__title">健康服务名额（{{ healthPlans.length }}）</p>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead><tr><th>名额号</th><th>计划</th><th>套餐</th><th>机构</th><th class="pv-num">购买名额</th><th class="pv-num">已报送</th><th class="pv-num">到检计费</th><th>操作</th></tr></thead>
            <tbody>
              <tr v-for="h in healthPlans" :key="h.id">
                <td class="pv-strong">{{ h.id }}</td><td>{{ h.plan }}</td><td>{{ h.pkg }}</td><td>{{ h.vendor }}</td>
                <td class="pv-num">{{ h.quota }} 人</td><td class="pv-num">{{ h.issued }} 人</td>
                <td class="pv-num">{{ checkedOf(h) }} 人 · {{ money0(checkedOf(h) * h.price) }}</td>
                <td><button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openHealth(h)">名单</button></td>
              </tr>
              <tr v-if="!healthPlans.length"><td colspan="8" class="pv-empty-cell">暂无体检名额</td></tr>
            </tbody>
          </table>
        </div>
        <div class="pv-note" style="margin-top: 10px">健康服务仅到检计费：已到检 / 报告已出事件计费，爽约计费 0 但保留名单；报送名单占用名额，超出名额整批阻断。</div>
      </template>

      <!-- 账单结算 -->
      <template v-else-if="tab === 'bills'">
        <p class="pv-section__title">① 应收四段</p>
        <div class="pv-table-wrap pv-table-wrap--fit" style="margin-bottom: 14px">
          <table class="ui-table">
            <thead><tr><th>段位</th><th>口径</th><th class="pv-num">金额</th><th>处理</th></tr></thead>
            <tbody>
              <tr v-for="s in segs" :key="s.key">
                <td class="pv-strong">{{ s.label }}</td><td class="pv-cell__sub">{{ s.basis }}</td>
                <td class="pv-num pv-strong">{{ signed(s.amount) }}</td><td>{{ s.action }}</td>
              </tr>
              <tr>
                <td class="pv-strong">应收合计</td><td class="pv-cell__sub">已出账 + 待出账 + 未触达 + 待红冲</td>
                <td class="pv-num pv-strong">{{ signed(ar.total) }}</td><td>—</td>
              </tr>
            </tbody>
          </table>
        </div>

        <p class="pv-section__title">② 计费事件（{{ events.length }}）</p>
        <div class="pv-table-wrap pv-table-wrap--fit" style="margin-bottom: 14px">
          <table class="ui-table">
            <thead><tr><th>事件号</th><th>业务线</th><th>类型</th><th>依据</th><th>业务日期</th><th>账期</th><th class="pv-num">数量</th><th class="pv-num">金额</th><th>性质</th><th>状态</th><th>结算单</th></tr></thead>
            <tbody>
              <tr v-for="e in sortedEvents" :key="e.id">
                <td class="pv-strong">{{ e.id }}</td><td>{{ e.line }}</td><td>{{ e.type }}</td><td>{{ e.ref }}</td>
                <td>{{ e.date }}</td><td>{{ e.period }}</td><td class="pv-num">{{ qtyStr(e.qty) }}</td>
                <td class="pv-num" :style="e.amount < 0 ? 'color:#cf1322' : ''">{{ signed(e.amount) }}</td>
                <td>{{ e.nature }}</td><td><UiTag :text="e.status" :type="tagType(e.status)" /></td>
                <td>
                  <button v-if="e.billId" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openBillById(e.billId)">{{ e.billId }}</button>
                  <span v-else class="pv-cell__sub">—</span>
                </td>
              </tr>
              <tr v-if="!events.length"><td colspan="11" class="pv-empty-cell">暂无计费事件</td></tr>
            </tbody>
          </table>
        </div>

        <p class="pv-section__title">③ 结算单（{{ bills.length }}）</p>
        <div class="pv-table-wrap pv-table-wrap--fit" style="margin-bottom: 14px">
          <table class="ui-table">
            <thead><tr><th>单据</th><th>类型</th><th>账期</th><th class="pv-num">应收</th><th class="pv-num">成本</th><th>账单号 / 发票</th><th>状态</th><th>操作</th></tr></thead>
            <tbody>
              <tr v-for="b in bills" :key="b.id">
                <td class="pv-strong">{{ b.id }}</td>
                <td>
                  <UiTag :text="b.kind === '内部核算单' ? '内部核算单' : '客户账单'" :type="b.kind === '内部核算单' ? 'default' : 'success'" />
                  <UiTag v-if="b.docKind === '红字'" text="红字" type="error" style="margin-left: 4px" />
                </td>
                <td>{{ b.period }}</td>
                <td class="pv-num">{{ b.kind === '内部核算单' ? '不进应收' : money0(billReceivable(b)) }}</td>
                <td class="pv-num">{{ money0(billCost(b)) }}</td>
                <td>
                  <div class="pv-cell__main">{{ b.billId || '—' }}</div>
                  <div class="pv-cell__sub">{{ b.invoiced ? `发票 ${b.invoiceNo}` : '未开票' }}</div>
                </td>
                <td><UiTag :text="b.state" :type="tagType(b.state)" /></td>
                <td>
                  <div class="pv-ops">
                    <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openBill(b)">查看</button>
                    <button v-if="b.kind !== '内部核算单' && b.state === '已生成'" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="pushOne(b)">推送</button>
                  </div>
                </td>
              </tr>
              <tr v-if="!bills.length"><td colspan="8" class="pv-empty-cell">暂无结算单</td></tr>
            </tbody>
          </table>
        </div>
        <div class="pv-ops" style="margin-bottom: 14px; flex-wrap: wrap">
          <button type="button" class="ui-btn ui-btn--primary ui-btn--sm" :disabled="!billPeriods.length" @click="goBills({ generate: '1' })">生成账单</button>
          <button type="button" class="ui-btn ui-btn--default ui-btn--sm" :disabled="!hasRed" @click="goBills({ red: '1' })">生成红字单</button>
          <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="$emit('navigate', { page: '福利账单', query: { tab: 'project' } })">结算明细</button>
        </div>

        <p class="pv-section__title">④ 毛利与归属</p>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead><tr><th>归属对象</th><th class="pv-num">累计应收</th><th class="pv-num">客户账单成本</th><th class="pv-num">内部核算成本</th><th class="pv-num">附加项吸收</th><th class="pv-num">毛利</th></tr></thead>
            <tbody>
              <tr>
                <td class="pv-strong">{{ p.id }} · {{ p.name }}</td>
                <td class="pv-num">{{ money0(grossInfo.receivable) }}</td>
                <td class="pv-num">{{ money0(grossInfo.cost) }}</td>
                <td class="pv-num">{{ money0(grossInfo.inner) }}</td>
                <td class="pv-num">{{ money0(grossInfo.absorbed) }}</td>
                <td class="pv-num pv-strong" :style="grossInfo.gross < 0 ? 'color:#cf1322' : 'color:#389e0d'">{{ money0(grossInfo.gross) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="pv-note" style="margin-top: 10px">服务费是唯一自营收入（代收代付 × 方案费率）；应税福利面值进应收、个税 10% 由客户在工资中代扣，不进我方收入；内部核算单不产生应收；含在主项目报价的附加项成本由主项目吸收。</div>
      </template>

      <!-- 方案与合规 -->
      <template v-else>
        <template v-if="p.kind === '附加项'">
          <p class="pv-section__title">附加服务目录</p>
          <div class="ui-desc pv-kv pv-kv--2">
            <div class="ui-desc__item"><div class="ui-desc__label">目录编号</div><div class="ui-desc__value">{{ p.addonId || '—' }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">服务名称</div><div class="ui-desc__value">{{ addonCat?.name || p.name }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">业务线</div><div class="ui-desc__value">{{ addonCat?.line || (p.lines || []).join(' / ') }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">供应商</div><div class="ui-desc__value">{{ addonCat?.vendor || '—' }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">单位 / 价格 / 成本</div><div class="ui-desc__value">{{ addonCat?.unit || '—' }} · {{ money0(addonCat?.price || 0) }} / {{ money0(addonCat?.cost || 0) }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">适用范围</div><div class="ui-desc__value">{{ addonCat?.scope || '—' }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">收费模式</div><div class="ui-desc__value">{{ chargeDesc(store, p) }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">所属主体项目</div><div class="ui-desc__value">{{ p.parentId || '—' }}</div></div>
          </div>
          <p class="pv-section__title" style="margin-top: 14px">收费模式口径</p>
          <div class="pv-table-wrap pv-table-wrap--fit">
            <table class="ui-table">
              <thead><tr><th>收费模式</th><th>客户账单</th><th>内部核算</th><th>服务费</th></tr></thead>
              <tbody>
                <tr><td class="pv-strong">单独收费</td><td>按附加项交付对象单独出账</td><td>—</td><td>附加项不另收服务费</td></tr>
                <tr><td class="pv-strong">含在主项目报价</td><td>不出客户账单</td><td>生成内部核算单归集成本，吸收进主项目毛利</td><td>—</td></tr>
                <tr><td class="pv-strong">客户直付供应商</td><td>不出账单</td><td>—</td><td>仅记交付台账</td></tr>
              </tbody>
            </table>
          </div>
        </template>
        <template v-else>
          <p class="pv-section__title">服务方案（立项时固化快照）</p>
          <div v-if="scheme" class="ui-desc pv-kv pv-kv--2">
            <div class="ui-desc__item"><div class="ui-desc__label">方案编号 / 版本</div><div class="ui-desc__value">{{ scheme.planId }} · {{ scheme.code }} · {{ scheme.ver }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">方案名称</div><div class="ui-desc__value">{{ scheme.name }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">客户 / 合同</div><div class="ui-desc__value">{{ clientName }} · {{ scheme.contractNo || '—' }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">服务费率（唯一自营收入）</div><div class="ui-desc__value">{{ scheme.ratio }}%</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">税率 / 结算周期</div><div class="ui-desc__value">{{ scheme.taxRate || 6 }}% · {{ scheme.cycle || '每月' }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">结算方式</div><div class="ui-desc__value">{{ scheme.settleMode || '—' }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">方案快照编号</div><div class="ui-desc__value">{{ p.snapshot || '—' }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">方案最后更新</div><div class="ui-desc__value">{{ scheme.updated || '—' }}</div></div>
          </div>
          <div v-else class="pv-empty-cell" style="text-align: left">该项目为外部项目，未关联服务方案。</div>
          <div class="pv-ops" style="margin: 12px 0">
            <button type="button" class="ui-btn ui-btn--default ui-btn--sm" :disabled="!scheme" @click="schemeOpen = true">查看方案快照明细</button>
            <span class="pv-section__hint" style="margin: 0">方案与快照只读；改价需在方案模块新增版本后重新立项。</span>
          </div>
          <p class="pv-section__title">附加项收费模式口径</p>
          <div class="pv-table-wrap pv-table-wrap--fit">
            <table class="ui-table">
              <thead><tr><th>收费模式</th><th>客户账单</th><th>内部核算</th><th>服务费</th></tr></thead>
              <tbody>
                <tr><td class="pv-strong">单独收费</td><td>按附加项交付对象单独出账</td><td>—</td><td>附加项不另收服务费</td></tr>
                <tr><td class="pv-strong">含在主项目报价</td><td>不出客户账单</td><td>生成内部核算单归集成本，吸收进主项目毛利</td><td>—</td></tr>
                <tr><td class="pv-strong">客户直付供应商</td><td>不出账单</td><td>—</td><td>仅记交付台账</td></tr>
              </tbody>
            </table>
          </div>
          <div class="pv-note" style="margin-top: 10px">三条业务线：商业险（保单 + 批单）、弹性福利（采购批次 + 核销）、健康服务（体检名额 + 到检计费）。所有项目业务均按此三类交付形态配置方案快照。</div>
        </template>
      </template>
    </template>

    <template #footer>
      <button v-if="p && p.status === '草稿'" type="button" class="ui-btn ui-btn--primary" @click="activate">立项</button>
      <button type="button" class="ui-btn ui-btn--default" @click="$emit('update:modelValue', false)">关闭</button>
    </template>
  </UiModal>

  <SchemeModal v-model="schemeOpen" :project-id="p?.id || ''" />
  <PlanDetailModal
    v-model="planOpen"
    :plan="planCurrent"
    @primary="onPlanPrimary"
    @view-project="closeChildForProject"
    @view-policy="openPolicy"
    @view-purchase="openPurchase"
    @view-health="openHealth"
  />
  <PolicyDetailModal v-model="policyOpen" :policy="policyCurrent" />
  <PurchaseDetailModal
    v-model="purchaseOpen"
    :purchase="purchaseCurrent"
    @order="goPurchases(purchaseCurrent, 'order')"
    @return="goPurchases(purchaseCurrent, 'return')"
  />
  <HealthDetailModal v-model="healthOpen" :hp="healthCurrent" @action="onHealthAction" />
  <BillDetailModal v-model="billOpen" :bill="billCurrent" />
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import UiModal from '@/components/ui/UiModal.vue'
import UiTag from '@/components/ui/UiTag.vue'
import SchemeModal from './SchemeModal.vue'
import PlanDetailModal from './PlanDetailModal.vue'
import PolicyDetailModal from './PolicyDetailModal.vue'
import PurchaseDetailModal from './PurchaseDetailModal.vue'
import HealthDetailModal from './HealthDetailModal.vue'
import BillDetailModal from './BillDetailModal.vue'
import { useWelfareStore } from '@/stores/welfare'
import {
  schemeOf, addonCatOf, budgetUsed, projAr, arSegments, projectGross, internalCostOfProject,
  billablePeriods, billReceivable, billCost, eventsOf, chargeDesc
} from '../welfare'
import { tagType, money0, money, pct, signed, qtyStr } from '../status'
import { toastOk } from '@/utils/toast'

const props = defineProps({ modelValue: Boolean, projectId: { type: String, default: '' }, initialTab: { type: String, default: 'info' } })
const emit = defineEmits(['update:modelValue', 'navigate'])

const store = useWelfareStore()
const router = useRouter()
const tab = ref('info')
const schemeOpen = ref(false)
const planOpen = ref(false)
const planCurrent = ref(null)
const policyOpen = ref(false)
const policyCurrent = ref(null)
const purchaseOpen = ref(false)
const purchaseCurrent = ref(null)
const healthOpen = ref(false)
const healthCurrent = ref(null)
const billOpen = ref(false)
const billCurrent = ref(null)
const childProjectId = ref('')

watch(() => props.modelValue, (v) => {
  if (v) {
    tab.value = props.initialTab || 'info'
    childProjectId.value = ''
  }
})
watch(() => props.projectId, () => {
  tab.value = props.initialTab || 'info'
  childProjectId.value = ''
})

const p = computed(() => store.projectById(childProjectId.value || props.projectId))
const clientName = computed(() => store.clientById(p.value?.customerId)?.short || '—')
const scheme = computed(() => schemeOf(store, p.value))
const addonCat = computed(() => addonCatOf(store, p.value?.addonId))
const plans = computed(() => (p.value ? store.plans.filter((x) => x.project === p.value.id) : []))
const policies = computed(() => (p.value ? store.policies.filter((x) => x.project === p.value.id) : []))
const purchases = computed(() => (p.value ? store.purchases.filter((x) => x.project === p.value.id) : []))
const healthPlans = computed(() => (p.value ? store.healthPlan.filter((x) => x.project === p.value.id) : []))
const addons = computed(() => (p.value && p.value.kind === '项目' ? store.projects.filter((a) => a.kind === '附加项' && a.parentId === p.value.id) : []))
const bills = computed(() => (p.value ? store.bills.filter((b) => b.project === p.value.id) : []))
const events = computed(() => (p.value ? eventsOf(store, p.value.id) : []))
const sortedEvents = computed(() => events.value.slice().sort((a, b) => String(a.date).localeCompare(String(b.date)) || String(a.id).localeCompare(String(b.id))))
const ar = computed(() => (p.value ? projAr(store, p.value.id) : { pushed: 0, ready: 0, untouched: 0, red: 0, total: 0 }))
const segs = computed(() => (p.value ? arSegments(store, p.value.id) : []))
const used = computed(() => (p.value ? budgetUsed(store, p.value.id) : { total: 0 }))

const comp = computed(() => {
  if (!p.value) return { policy: 0, purchase: 0, health: 0, addon: 0, total: 0 }
  const policy = policies.value.filter((x) => x.status !== '已到期').reduce((s, x) => s + x.premium, 0)
  const purchase = purchases.value.filter((x) => x.state !== '已取消').reduce((s, x) => s + x.amount, 0)
  const health = healthPlans.value.reduce((s, h) => s + h.quota * h.price, 0)
  const addon = addons.value.reduce((s, a) => s + store.policies.filter((x) => x.project === a.id && x.status !== '已到期').reduce((t, x) => t + x.premium, 0), 0)
  return { policy, purchase, health, addon, total: policy + purchase + health + addon }
})
const budgetRate = computed(() => (p.value?.budget ? comp.value.total / p.value.budget : 0))
const billPeriods = computed(() => (p.value ? billablePeriods(store, p.value.id) : []))
const hasRed = computed(() => events.value.some((e) => e.status === '待红冲'))

const grossInfo = computed(() => {
  if (!p.value) return { receivable: 0, cost: 0, inner: 0, absorbed: 0, gross: 0 }
  const cb = bills.value.filter((b) => b.kind !== '内部核算单')
  const ib = bills.value.filter((b) => b.kind === '内部核算单')
  const absorbed = addons.value
    .filter((a) => a.chargeMode === '含在主项目报价')
    .reduce((s, a) => s + internalCostOfProject(store, a.id), 0)
  return {
    receivable: cb.reduce((s, b) => s + billReceivable(b), 0),
    cost: cb.reduce((s, b) => s + billCost(b), 0),
    inner: ib.reduce((s, b) => s + billCost(b), 0),
    absorbed,
    gross: projectGross(store, p.value)
  }
})

const tabs = computed(() => [
  { k: 'info', t: '概览' },
  { k: 'plans', t: `计划与交付 ${plans.value.length + addons.value.length}` },
  { k: 'policies', t: `保单 ${policies.value.length + addons.value.reduce((s, a) => s + store.policies.filter((x) => x.project === a.id).length, 0)}` },
  { k: 'purchases', t: `采购与核销 ${purchases.value.length + healthPlans.value.length}` },
  { k: 'bills', t: `账单结算 ${bills.value.length}` },
  { k: 'compliance', t: '方案与合规' }
])

function pkgName(id) {
  return store.catalogById(id)?.name || addonCatOf(store, id)?.name || '—'
}
function deliveryText(pl) {
  if (pl.line === '商业险') return `${store.policies.filter((x) => x.plan === pl.id).length} 张保单`
  if (pl.line === '弹性福利') return `${store.purchases.filter((x) => x.plan === pl.id).length} 个采购批次`
  return `${store.healthPlan.filter((x) => x.plan === pl.id).length} 份体检名额`
}
function checkedOf(h) {
  return store.health.filter((x) => x.project === h.project && x.pkg === h.pkg && ['已到检', '报告已出'].includes(x.state)).length
}

function activate() {
  if (!p.value) return
  store.activateProject(p.value.id)
  toastOk(`项目 ${p.value.id} 已立项`)
}
function openChild(a) {
  childProjectId.value = a.id
  tab.value = 'info'
}
function closeChildForProject() {
  planOpen.value = false
  if (childProjectId.value) {
    childProjectId.value = ''
    tab.value = 'plans'
  }
}
function openPlan(pl) {
  planCurrent.value = pl
  planOpen.value = true
}
function openPolicy(po) {
  planOpen.value = false
  policyCurrent.value = po
  policyOpen.value = true
}
function openPurchase(pu) {
  planOpen.value = false
  purchaseCurrent.value = pu
  purchaseOpen.value = true
}
function openHealth(h) {
  planOpen.value = false
  healthCurrent.value = h
  healthOpen.value = true
}
function openBill(b) {
  billCurrent.value = b
  billOpen.value = true
}
function openBillById(id) {
  const b = store.bills.find((x) => x.id === id)
  if (b) openBill(b)
}
function pushOne(b) {
  const rc = store.pushBill(b.id)
  if (rc) toastOk(`账单已推送，账单号 ${rc}`)
}
function goBills(extra) {
  if (!p.value) return
  emit('update:modelValue', false)
  router.push({ name: 'module-page', params: { module: 'welfare', page: '福利账单' }, query: { project: p.value.id, ...extra } })
}
function goPurchases(pu, action) {
  if (!pu) return
  purchaseOpen.value = false
  emit('update:modelValue', false)
  router.push({ name: 'module-page', params: { module: 'welfare', page: '采购批次' }, query: { open: pu.id, action } })
}
function goHealth(h) {
  if (!h) return
  healthOpen.value = false
  emit('update:modelValue', false)
  router.push({ name: 'module-page', params: { module: 'welfare', page: '健康服务名单' }, query: { hp: h.id, open: '1' } })
}
function onPlanPrimary(pl) {
  planOpen.value = false
  emit('update:modelValue', false)
  if (pl.line === '商业险') {
    router.push({ name: 'module-page', params: { module: 'welfare', page: '商业险保单' }, query: { new: '1', project: pl.project, plan: pl.id } })
  } else if (pl.line === '弹性福利') {
    router.push({ name: 'module-page', params: { module: 'welfare', page: '采购批次' }, query: { new: '1', project: pl.project, plan: pl.id } })
  } else {
    router.push({ name: 'module-page', params: { module: 'welfare', page: '健康服务名单' }, query: { new: '1', project: pl.project, plan: pl.id } })
  }
}
function onHealthAction(payload) {
  healthOpen.value = false
  if (payload.type === 'export') {
    toastOk('当前页签导出任务已生成')
    return
  }
  const hp = payload.hp
  goHealth(hp)
}
</script>

<style scoped>
.detail-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}
.detail-head__main {
  font-size: 15px;
  font-weight: 600;
  color: #262626;
}
.detail-head__sub {
  margin-top: 4px;
  font-size: 12px;
  color: #8c8c8c;
}
.tabs-line {
  display: flex;
  gap: 22px;
  border-bottom: 1px solid #f0f0f0;
  flex-wrap: wrap;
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
.budget-bar__head {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: #595959;
  margin-bottom: 6px;
}
.budget-bar__track {
  height: 6px;
  background: #f0f0f0;
  border-radius: 3px;
  overflow: hidden;
}
.budget-bar__fill {
  height: 100%;
  background: #faad14;
  border-radius: 3px;
}
.budget-bar__fill.is-over {
  background: #cf1322;
}
.tree {
  border: 1px solid #f0f0f0;
  border-radius: 6px;
  padding: 12px 14px;
  background: #fafafa;
}
.tree__root {
  font-weight: 600;
  color: #262626;
  font-size: 13px;
  margin-bottom: 8px;
}
.tree__branch {
  margin: 8px 0 8px 12px;
  padding-left: 12px;
  border-left: 1px dashed #d9d9d9;
}
.tree__node {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 13px;
  padding: 4px 0;
}
.tree__leaf {
  margin: 2px 0 2px 18px;
  font-size: 12px;
  color: #595959;
  padding: 3px 8px;
  background: #fff;
  border: 1px solid #f0f0f0;
  border-radius: 4px;
  display: inline-block;
}
.tree__line {
  font-size: 11px;
  padding: 1px 6px;
  border-radius: 3px;
  background: #e6f4ff;
  color: #1677ff;
}
.tree__line.is-addon {
  background: #fff7e6;
  color: #d46b08;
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
