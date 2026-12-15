<template>
  <div>
    <template v-if="!detailId">
      <PageHead title="招聘项目">
        <button type="button" class="ui-btn ui-btn--primary" @click="openNew">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14" /></svg>
          新建招聘项目
        </button>
      </PageHead>

      <div class="pv-sum" style="margin-bottom: 12px">
        <div class="pv-sum__item">
          <div class="pv-sum__num">{{ activeProjects.length }}</div>
          <div class="pv-sum__label">在交付项目 · 待审批 {{ pendingCount }} · 草稿 {{ draftCount }}</div>
        </div>
        <div class="pv-sum__item">
          <div class="pv-sum__num">{{ headTotal }} / {{ onbTotal }}</div>
          <div class="pv-sum__label">需求人数 / 已到岗 · 交付率 {{ pct(onbTotal, headTotal) }}%</div>
        </div>
        <div class="pv-sum__item">
          <div class="pv-sum__num">￥{{ money(arAll) }}</div>
          <div class="pv-sum__label">项目应收（含税）· 已出账 ￥{{ money(arPush) }}</div>
        </div>
        <div class="pv-sum__item" :class="{ 'pv-sum__item--warn': risky.length }">
          <div class="pv-sum__num">{{ risky.length }}</div>
          <div class="pv-sum__label">风险项目 · 逾期 / 7 天内到期</div>
        </div>
      </div>

      <div class="ui-card">
        <div class="ui-card__body" style="padding-bottom: 16px">
          <div class="pv-toolbar">
            <div class="pv-filters">
              <div class="pv-filter">
                <span class="pv-filter__label">关键词</span>
                <input v-model="draft.kw" class="ui-input pv-filter__ctrl" placeholder="项目号 / 客户 / 方案" @keyup.enter="apply" />
              </div>
              <div class="pv-filter">
                <span class="pv-filter__label">来源</span>
                <div class="pv-filter__ctrl">
                  <select v-model="draft.source" class="ui-select" @change="apply">
                    <option value="">全部来源</option>
                    <option>招聘委托</option>
                    <option>派驻需求</option>
                  </select>
                </div>
              </div>
              <div class="pv-filter">
                <span class="pv-filter__label">状态</span>
                <div class="pv-filter__ctrl">
                  <select v-model="draft.status" class="ui-select" @change="apply">
                    <option value="">全部状态</option>
                    <option v-for="s in STATUSES" :key="s" :value="s">{{ s }}</option>
                  </select>
                </div>
              </div>
              <div class="pv-filter">
                <span class="pv-filter__label">计费归属</span>
                <div class="pv-filter__ctrl">
                  <select v-model="draft.billTo" class="ui-select" @change="apply">
                    <option value="">全部归属</option>
                    <option value="self">本项目出账</option>
                    <option value="biz">随主业务计费</option>
                  </select>
                </div>
              </div>
              <div class="pv-filter">
                <span class="pv-filter__label">负责人</span>
                <div class="pv-filter__ctrl">
                  <select v-model="draft.owner" class="ui-select" @change="apply">
                    <option value="">全部负责人</option>
                    <option v-for="o in OWNERS" :key="o" :value="o">{{ o }}</option>
                  </select>
                </div>
              </div>
              <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
              <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
            </div>
            <span class="ui-text--tertiary">共 {{ filtered.length }} 条</span>
          </div>
        </div>

        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead>
              <tr>
                <th>项目 / 来源</th>
                <th>客户 / 合同 · 方案</th>
                <th>需求 / 到岗</th>
                <th>交付率</th>
                <th>预计交付</th>
                <th>计费归属</th>
                <th>负责人</th>
                <th>状态</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="p in pageRows" :key="p.id">
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-strong">{{ p.name }}</div>
                    <div class="pv-cell__sub pv-num">
                      {{ p.id }} ·
                      <UiTag :text="p.source" :type="p.source === '派驻需求' ? 'primary' : 'default'" />
                    </div>
                  </div>
                </td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main">{{ custShort(store, p.customerId) }} <span class="plan-flag">{{ p.planId }}</span></div>
                    <div class="pv-cell__sub pv-num">{{ p.contract }}</div>
                  </div>
                </td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-num">{{ p.headcount }} / {{ store.onbOf(p.id) }}</div>
                    <div class="pv-cell__sub">缺口 {{ store.gapOf(p) }} 人</div>
                  </div>
                </td>
                <td>
                  <div class="rate-cell">
                    <div class="ui-progress" :class="{ 'ui-progress--success': rateOf(p) >= 100 }">
                      <div class="ui-progress__bar" :style="{ width: clamp(rateOf(p)) + '%' }"></div>
                    </div>
                    <span class="rate-cell__text">{{ rateOf(p) }}%</span>
                  </div>
                </td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-num">{{ p.expected }}</div>
                    <div class="pv-cell__sub"><UiTag :text="store.riskOf(p).label" :type="riskType(store.riskOf(p).key)" /></div>
                  </div>
                </td>
                <td><UiTag :text="billToText(store, p)" :type="p.billTo === 'biz' ? 'default' : 'primary'" /></td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main">{{ p.owner }}</div>
                    <div class="pv-cell__sub">SLA {{ p.sla }} 天</div>
                  </div>
                </td>
                <td><UiTag :text="p.status" :type="tagOf(p.status)" /></td>
                <td>
                  <div class="pv-ops">
                    <button type="button" class="ui-btn ui-btn--link" @click="openDetail(p)">主档</button>
                    <button v-if="p.status === '草稿'" type="button" class="ui-btn ui-btn--link" @click="submit(p)">提交审批</button>
                    <button v-if="p.status === '待审批'" type="button" class="ui-btn ui-btn--link" @click="approve(p)">立项</button>
                    <button v-if="running(p)" type="button" class="ui-btn ui-btn--link" style="color: var(--palette-error-6)" @click="askStop(p)">终止</button>
                    <button v-if="['已终止', '已交付'].includes(p.status)" type="button" class="ui-btn ui-btn--link" @click="gotoSettle">结算</button>
                    <button v-if="['草稿', '已终止'].includes(p.status)" type="button" class="ui-btn ui-btn--link" style="color: var(--palette-error-6)" @click="askRemove(p)">删除</button>
                  </div>
                </td>
              </tr>
              <tr v-if="!pageRows.length"><td colspan="9"><div class="pv-empty-cell">没有符合条件的项目</div></td></tr>
            </tbody>
          </table>
        </div>
        <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
      </div>
    </template>

    <template v-else>
      <button type="button" class="pv-detail-back" @click="detailId = null">← 返回招聘项目</button>
      <div class="pv-detail-head" style="margin-top: 10px">
        <div>
          <div class="pv-detail-name">{{ current.name }} <UiTag :text="current.status" :type="tagOf(current.status)" /></div>
          <div class="pv-detail-sub">{{ custName(store, current.customerId) }} · {{ current.contract }} · {{ planOf(current)?.name || '未选方案' }} · {{ current.id }}</div>
        </div>
        <div style="display: flex; gap: 8px; flex-wrap: wrap">
          <button type="button" class="ui-btn ui-btn--default" @click="detailId = null">返回列表</button>
          <button v-if="current.status === '草稿'" type="button" class="ui-btn ui-btn--default" @click="submit(current)">提交审批</button>
          <button v-if="current.status === '待审批'" type="button" class="ui-btn ui-btn--primary" @click="approve(current)">审批通过并立项</button>
          <button type="button" class="ui-btn ui-btn--default" @click="openEdit(current)">编辑</button>
          <button type="button" class="ui-btn ui-btn--primary" @click="openPosNew">新建职位</button>
        </div>
      </div>

      <div class="pv-sum" style="margin-bottom: 12px">
        <div class="pv-sum__item"><div class="pv-sum__num">{{ current.headcount }}</div><div class="pv-sum__label">需求人数 · 缺口 {{ store.gapOf(current) }} 人</div></div>
        <div class="pv-sum__item pv-sum__item--ok"><div class="pv-sum__num">{{ store.onbOf(current.id) }}</div><div class="pv-sum__label">已到岗 · 交付率 {{ rateOf(current) }}%</div></div>
        <div class="pv-sum__item"><div class="pv-sum__num">{{ funnel.interviewed }}</div><div class="pv-sum__label">在途候选人 · Offer {{ funnel.offers }} 份 · 待面试 {{ funnel.ivPending }}</div></div>
        <div class="pv-sum__item">
          <div class="pv-sum__num">{{ current.billTo === 'biz' ? '不单独出账' : '￥' + money(store.arOf(current.id)) }}</div>
          <div class="pv-sum__label">项目应收（含税）· 已推送 ￥{{ money(store.arPushedOf(current.id)) }}</div>
        </div>
      </div>

      <div class="ui-tabs" style="margin-bottom: 12px">
        <button v-for="t in detailTabs" :key="t.key" type="button" class="ui-tabs__tab" :aria-selected="tab === t.key" @click="tab = t.key">{{ t.label }}</button>
      </div>

      <div v-show="tab === 'overview'" class="ui-card detail-card">
        <div class="pv-section">
          <div class="pv-section__title">项目信息</div>
          <div class="ui-desc">
            <div class="ui-desc__item"><div class="ui-desc__label">项目编号</div><div class="ui-desc__value pv-num">{{ current.id }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">来源</div><div class="ui-desc__value">{{ current.source }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value">{{ current.status }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">客户</div><div class="ui-desc__value">{{ custName(store, current.customerId) }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">合同</div><div class="ui-desc__value pv-num">{{ current.contract }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">服务方案</div><div class="ui-desc__value pv-num">{{ current.planId }} {{ planOf(current)?.name || '' }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">方案快照</div><div class="ui-desc__value pv-num">{{ current.snap || '未生成' }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">计费归属</div><div class="ui-desc__value">{{ billToText(store, current) }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">结算条件</div><div class="ui-desc__value">{{ current.settleCond || '—' }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">预计交付</div><div class="ui-desc__value pv-num">{{ current.expected }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">优先级</div><div class="ui-desc__value">{{ current.priority }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">负责人</div><div class="ui-desc__value">{{ current.owner }} · SLA {{ current.sla }} 天</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">客户 HR</div><div class="ui-desc__value">{{ current.hr || '—' }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">背调策略</div><div class="ui-desc__value">{{ current.checkPolicy }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">保证期</div><div class="ui-desc__value">{{ current.guaranteeDays }} 天</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">驻场 / 点位</div><div class="ui-desc__value">{{ [current.resident, current.site].filter(Boolean).join(' · ') || '—' }}</div></div>
            <div class="ui-desc__item pv-span-3"><div class="ui-desc__label">备注</div><div class="ui-desc__value">{{ current.note || '—' }}</div></div>
          </div>
        </div>
        <div class="pv-section">
          <div class="pv-section__title">方案与计费</div>
          <div class="desc-grid">
            <div class="desc-box">
              <div class="desc-box__title">方案快照 <span class="pv-num">{{ current.snap || '未生成' }}</span></div>
              <div class="ui-desc ui-desc--1">
                <div class="ui-desc__item"><div class="ui-desc__label">服务方案</div><div class="ui-desc__value">{{ planOf(current)?.name || '未选方案' }} <span class="pv-num">{{ current.planId }}</span></div></div>
                <div class="ui-desc__item"><div class="ui-desc__label">计价方式</div><div class="ui-desc__value">{{ planPriceText(planOf(current)) }}</div></div>
                <div class="ui-desc__item"><div class="ui-desc__label">计费规则</div><div class="ui-desc__value">{{ msText }}</div></div>
                <div class="ui-desc__item"><div class="ui-desc__label">保证期 · 结算条件</div><div class="ui-desc__value">{{ current.guaranteeDays || 0 }} 天 · {{ current.settleCond || '—' }}</div></div>
                <div class="ui-desc__item"><div class="ui-desc__label">保护期 · 重推上限</div><div class="ui-desc__value">{{ planOf(current)?.protectMonths || 12 }} 个月 · {{ planOf(current)?.recount || 2 }} 次</div></div>
                <div class="ui-desc__item"><div class="ui-desc__label">计费归属</div><div class="ui-desc__value">{{ billToText(store, current) }}</div></div>
              </div>
            </div>
            <div class="desc-box">
              <div class="desc-box__title">项目应收</div>
              <div class="ui-desc ui-desc--1">
                <div class="ui-desc__item"><div class="ui-desc__label">应收合计（含税）</div><div class="ui-desc__value pv-num">{{ current.billTo === 'biz' ? '不单独出账' : '￥' + money(store.arOf(current.id)) }}</div></div>
                <div class="ui-desc__item"><div class="ui-desc__label">已出账</div><div class="ui-desc__value pv-num">￥{{ money(store.arPushedOf(current.id)) }}</div></div>
                <div class="ui-desc__item"><div class="ui-desc__label">待出账</div><div class="ui-desc__value pv-num">￥{{ money(store.arReadyOf(current.id)) }}</div></div>
                <div class="ui-desc__item"><div class="ui-desc__label">未触达</div><div class="ui-desc__value pv-num">￥{{ money(store.arUntouchedOf(current.id)) }}</div></div>
                <div class="ui-desc__item"><div class="ui-desc__label">待红冲</div><div class="ui-desc__value pv-num" style="color: var(--palette-error-6)">￥{{ money(store.arRedOf(current.id)) }}</div></div>
                <div class="ui-desc__item"><div class="ui-desc__label">立项审批号</div><div class="ui-desc__value pv-num">{{ current.approveNo || '待提交立项审批' }}</div></div>
              </div>
            </div>
          </div>
        </div>
        <div class="pv-section">
          <div class="pv-section__title">交付漏斗</div>
          <div class="funnel">
            <div v-for="f in funnelRows" :key="f.label" class="funnel__row">
              <span class="funnel__label">{{ f.label }}</span>
              <div class="funnel__track"><div class="funnel__bar" :style="{ width: f.width + '%' }"></div></div>
              <span class="funnel__value pv-num">{{ f.value }}</span>
            </div>
          </div>
        </div>
        <div class="pv-section">
          <div class="pv-section__title">操作日志</div>
          <div class="log-line" v-for="(l, i) in projectLogs" :key="i">
            <span class="log-line__dot"></span>
            <span class="log-line__time pv-num">{{ l.time }}</span>
            <span class="log-line__text">{{ l.text }}</span>
          </div>
        </div>
      </div>

      <div v-show="tab === 'nodes'" class="ui-card detail-card">
        <div class="pv-section">
          <div class="section-head">
            <div>
              <div class="pv-section__title" style="margin-bottom: 2px">节点与计费</div>
              <div class="pv-cell__sub">按方案里程碑跟踪触达时点与达成依据；到期未触达节点可批量扫描转为待推送。</div>
            </div>
            <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="scanNodes">到期扫描</button>
          </div>
          <div class="pv-table-wrap">
            <table class="ui-table">
              <thead><tr><th>节点</th><th>触发规则 · 判定依据</th><th>计划触达</th><th>实际达成</th><th>金额</th><th>状态</th><th>操作</th></tr></thead>
              <tbody>
                <tr v-for="n in nodeRows" :key="n.name">
                  <td><div class="pv-cell"><div class="pv-cell__main pv-strong">{{ n.name }}</div><div class="pv-cell__sub">{{ n.pct }}%</div></div></td>
                  <td>{{ n.ruleText }}<div class="pv-cell__sub">{{ n.hint }}</div></td>
                  <td class="pv-num">{{ n.due || '—' }}</td>
                  <td class="pv-num">{{ n.doneDate || '—' }}</td>
                  <td class="pv-num">￥{{ money(n.amount) }}</td>
                  <td><UiTag :text="n.stateText" :type="n.stateType" /></td>
                  <td>
                    <button v-if="n.state === 'ready'" type="button" class="ui-btn ui-btn--link" @click="openNode(n)">确认达成</button>
                    <span v-else-if="n.state === 'done'" class="ui-text--tertiary">已达成</span>
                    <span v-else class="ui-text--tertiary">待满足</span>
                  </td>
                </tr>
                <tr v-if="!nodeRows.length"><td colspan="7"><div class="pv-empty-cell">方案未配置里程碑节点</div></td></tr>
              </tbody>
            </table>
          </div>
          <div v-if="current.billTo === 'biz'" class="ui-alert ui-alert--info" style="margin-top: 12px">
            <span class="ui-alert__icon">i</span>
            <span>本项目随主业务计费，节点达成不单独生成应收，计费事件状态为不单独出账。</span>
          </div>
        </div>
      </div>

      <div v-show="tab === 'pos'" class="ui-card detail-card">
        <div class="pv-section">
          <div class="pv-section__title">职位（{{ detailPositions.length }}）</div>
          <div class="pv-table-wrap">
            <table class="ui-table">
              <thead><tr><th>职位</th><th>需求</th><th>简历（筛过 / 淘汰）</th><th>面试（待 / 过 / 汰）</th><th>已到岗</th><th>薪资</th><th>状态</th><th>操作</th></tr></thead>
              <tbody>
                <tr v-for="x in detailPositions" :key="x.id">
                  <td><div class="pv-cell"><div class="pv-cell__main">{{ x.name }}</div><div class="pv-cell__sub pv-num">{{ x.id }} · {{ x.city }}</div></div></td>
                  <td class="pv-num">{{ x.headcount }}</td>
                  <td class="pv-num">{{ x.arrived }}<div class="pv-cell__sub">筛过 {{ x.screened }} · 淘汰 {{ x.screenFail }}</div></td>
                  <td class="pv-num">{{ x.interviewed }}<div class="pv-cell__sub">待 {{ x.ivPending }} · 过 {{ x.ivPass }} · 汰 {{ x.ivFail }}</div></td>
                  <td class="pv-num">{{ x.onboarded }}<div class="pv-cell__sub">缺口 {{ Math.max(0, x.headcount - x.onboarded) }}</div></td>
                  <td>{{ x.salary }}</td>
                  <td><UiTag :text="x.status" :type="tagOf(x.status)" /></td>
                  <td><button type="button" class="ui-btn ui-btn--link" @click="openPosDetail(x)">查看</button></td>
                </tr>
                <tr v-if="!detailPositions.length"><td colspan="8"><div class="pv-empty-cell">还没有职位</div></td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div v-show="tab === 'onb'" class="ui-card detail-card">
        <div class="pv-section">
          <div class="pv-section__title">到岗记录（{{ detailOnboards.length }}）</div>
          <div class="pv-table-wrap">
            <table class="ui-table">
              <thead><tr><th>到岗编号</th><th>候选人 / 批次</th><th>到岗日期</th><th>确认人</th><th>状态</th><th>前置材料</th><th>员工档案</th></tr></thead>
              <tbody>
                <tr v-for="o in detailOnboards" :key="o.id">
                  <td class="pv-num">{{ o.id }}</td>
                  <td>{{ store.candidateById(o.candidate)?.name || '—' }}<div class="pv-cell__sub">{{ o.batch }}</div></td>
                  <td class="pv-num">{{ o.actual || o.plan }}</td>
                  <td>{{ o.confirmer || '—' }}</td>
                  <td><UiTag :text="o.status" :type="tagOf(o.status)" /></td>
                  <td><UiTag :text="preReady(store, o) ? '齐套' : '缺材料'" :type="preReady(store, o) ? 'success' : 'warning'" /></td>
                  <td class="pv-num">{{ o.empNo || '—' }}</td>
                </tr>
                <tr v-if="!detailOnboards.length"><td colspan="7"><div class="pv-empty-cell">还没有到岗记录</div></td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div v-show="tab === 'ev'" class="ui-card detail-card">
        <div class="pv-section">
          <div class="pv-section__title">计费事件（{{ detailEvents.length }}）</div>
          <div class="pv-table-wrap">
            <table class="ui-table">
              <thead><tr><th>事件</th><th>候选人 / 批次</th><th>触发日</th><th>计费基数</th><th>含税金额</th><th>状态</th><th>结算单 / 账单</th></tr></thead>
              <tbody>
                <tr v-for="e in detailEvents" :key="e.id">
                  <td class="pv-num">{{ e.id }}<div class="pv-cell__sub">{{ e.trigger }} · {{ e.stage }}</div></td>
                  <td>{{ store.candidateById(e.candidate)?.name || (e.qty > 1 ? `整批 ${e.qty} 人` : '整批') }}</td>
                  <td class="pv-num">{{ e.date || e.due || '—' }}</td>
                  <td class="pv-num">{{ e.base ? '￥' + money(e.base) : '—' }}</td>
                  <td class="pv-num" :style="{ color: e.amount < 0 ? 'var(--palette-error-6)' : '' }">{{ e.amount < 0 ? '−' : '' }}￥{{ money(Math.abs(e.amount)) }}</td>
                  <td><UiTag :text="e.status" :type="tagOf(e.status)" /></td>
                  <td class="pv-num">{{ e.settleNo || '—' }}<div class="pv-cell__sub">{{ e.billNo || '' }}</div></td>
                </tr>
                <tr v-if="!detailEvents.length"><td colspan="7"><div class="pv-empty-cell">还没有计费事件</div></td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </template>

    <UiModal v-model="formOpen" :title="editingId ? '编辑招聘项目' : '新建招聘项目'" size="xl">
      <div class="wiz-steps">
        <div class="wiz-step" :class="{ 'is-active': wizStep === 1, 'is-done': wizStep > 1 }"><span class="wiz-step__no">1</span>选择业务来源与方案</div>
        <div class="wiz-step__line"></div>
        <div class="wiz-step" :class="{ 'is-active': wizStep === 2 }"><span class="wiz-step__no">2</span>填写交付信息</div>
      </div>
      <div v-show="wizStep === 1" class="pv-form-grid">
        <div class="ui-field pv-span-2">
          <label class="ui-field__label ui-field__label--required">来源</label>
          <div class="radio-row">
            <label class="radio-pill" :class="{ 'is-on': form.source === '招聘委托' }"><input v-model="form.source" type="radio" value="招聘委托" @change="onSource" /> 招聘委托</label>
            <label class="radio-pill" :class="{ 'is-on': form.source === '派驻需求' }"><input v-model="form.source" type="radio" value="派驻需求" @change="onSource" /> 派驻需求</label>
          </div>
          <div class="ui-field__help">{{ form.source === '派驻需求' ? '批量蓝领 / 基层岗位派驻，招聘费通常并入主业务项目统一计费。' : '中高端岗位委托招聘，按方案比例、单价或综合报价计费。' }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">客户</label>
          <select v-model="form.customerId" class="ui-select" :class="{ 'ui-input--error': errors.customerId }" @change="onCustomer">
            <option value="">请选择客户</option>
            <option v-for="c in store.customers" :key="c.id" :value="c.id">{{ c.name }}</option>
          </select>
          <div v-if="errors.customerId" class="ui-field__error">{{ errors.customerId }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">合同</label>
          <select v-model="form.contract" class="ui-select" :class="{ 'ui-input--error': errors.contract }" @change="onContract">
            <option value="">请选择合同</option>
            <option v-for="c in contractOptions" :key="c.no" :value="c.no">{{ c.no }} · {{ c.tplName }}</option>
          </select>
          <div v-if="errors.contract" class="ui-field__error">{{ errors.contract }}</div>
        </div>
        <div class="ui-field pv-span-2">
          <label class="ui-field__label ui-field__label--required">服务方案</label>
          <select v-model="form.planId" class="ui-select" :class="{ 'ui-input--error': errors.planId }" @change="onPlan">
            <option value="">请选择方案</option>
            <option v-for="p in planOptions" :key="p.id" :value="p.id">{{ p.id }} {{ p.name }}</option>
          </select>
          <div v-if="errors.planId" class="ui-field__error">{{ errors.planId }}</div>
          <div v-if="form.customerId && !planOptions.length" class="ui-field__help" style="color: var(--palette-error-6)">该客户暂无可用的招聘服务方案，请先在客户档案中新建方案。</div>
        </div>
        <div v-if="wizPlan" class="ui-field pv-span-2">
          <div class="snap-preview">
            <div class="snap-preview__head">方案快照预览 <span class="pv-num">{{ wizSnap }}</span></div>
            <div class="snap-preview__grid">
              <div><span class="ui-text--tertiary">方案</span><b>{{ wizPlan.name }}</b></div>
              <div><span class="ui-text--tertiary">计价</span><b>{{ planPriceText(wizPlan) }}</b></div>
              <div><span class="ui-text--tertiary">保证期</span><b>{{ wizPlan.guaranteeDays ?? 0 }} 天</b></div>
              <div><span class="ui-text--tertiary">结算条件</span><b>{{ wizPlan.settleCycle || '按里程碑' }}</b></div>
              <div><span class="ui-text--tertiary">里程碑</span><b>{{ msTextOf(wizPlan) }}</b></div>
              <div><span class="ui-text--tertiary">保护期</span><b>{{ wizPlan.protectMonths || 12 }} 个月</b></div>
            </div>
          </div>
        </div>
        <div class="ui-field pv-span-2">
          <label class="ui-field__label ui-field__label--required">项目名称</label>
          <input v-model="form.name" class="ui-input" :class="{ 'ui-input--error': errors.name }" placeholder="如：2027 届研发校招" />
          <div v-if="errors.name" class="ui-field__error">{{ errors.name }}</div>
        </div>
      </div>
      <div v-show="wizStep === 2" class="pv-form-grid">
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">需求人数</label>
          <input v-model.number="form.headcount" type="number" min="1" class="ui-input" :class="{ 'ui-input--error': errors.headcount }" placeholder="请输入人数" />
          <div v-if="errors.headcount" class="ui-field__error">{{ errors.headcount }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">预计交付日</label>
          <input v-model="form.expected" type="date" class="ui-input" :class="{ 'ui-input--error': errors.expected }" />
          <div v-if="errors.expected" class="ui-field__error">{{ errors.expected }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">优先级</label>
          <select v-model="form.priority" class="ui-select"><option>高</option><option>中</option><option>低</option></select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">负责人</label>
          <select v-model="form.owner" class="ui-select"><option v-for="o in OWNERS" :key="o" :value="o">{{ o }}</option></select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">SLA（天）</label>
          <input v-model.number="form.sla" type="number" min="1" class="ui-input" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">背调策略</label>
          <select v-model="form.checkPolicy" class="ui-select"><option>第三方背调</option><option>自主背调</option><option>免背调</option></select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">保证期（天）</label>
          <input v-model.number="form.guaranteeDays" type="number" min="0" class="ui-input" />
        </div>
        <div class="ui-field pv-span-2">
          <label class="ui-field__label">计费归属</label>
          <div class="radio-row">
            <label class="radio-pill" :class="{ 'is-on': form.billTo === 'self' }"><input v-model="form.billTo" type="radio" value="self" /> 本项目出账</label>
            <label class="radio-pill" :class="{ 'is-on': form.billTo === 'biz' }"><input v-model="form.billTo" type="radio" value="biz" /> 随主业务计费</label>
          </div>
        </div>
        <div v-if="form.billTo === 'biz'" class="ui-field">
          <label class="ui-field__label ui-field__label--required">主业务项目</label>
          <select v-model="form.bizProject" class="ui-select" :class="{ 'ui-input--error': errors.bizProject }">
            <option value="">请选择主业务项目</option>
            <option v-for="b in bizOptions" :key="b.id" :value="b.id">{{ b.id }} {{ b.name }}</option>
          </select>
          <div v-if="errors.bizProject" class="ui-field__error">{{ errors.bizProject }}</div>
        </div>
        <template v-if="form.source === '招聘委托'">
          <div class="ui-field">
            <label class="ui-field__label">客户对接人</label>
            <input v-model="form.hr" class="ui-input" placeholder="客户 HR 对接人" />
          </div>
          <div class="ui-field pv-span-2 check-row">
            <label class="check-row__item"><input v-model="form.confidential" type="checkbox" /> 候选人信息保密</label>
            <label class="check-row__item"><input v-model="form.exclusive" type="checkbox" /> 独家委托</label>
          </div>
        </template>
        <template v-else>
          <div class="ui-field">
            <label class="ui-field__label">驻场客服</label>
            <select v-model="form.resident" class="ui-select">
              <option value="">请选择</option>
              <option v-for="r in RESIDENTS" :key="r" :value="r">{{ r }}</option>
            </select>
          </div>
          <div class="ui-field">
            <label class="ui-field__label">服务地点</label>
            <input v-model="form.site" class="ui-input" placeholder="如：武汉江夏仓" />
          </div>
        </template>
        <div class="ui-field pv-span-2">
          <label class="ui-field__label">备注</label>
          <textarea v-model="form.note" class="ui-textarea" rows="2" placeholder="交付要求、保密要求等"></textarea>
        </div>
        <div class="ui-field pv-span-2">
          <div class="snap-preview">
            <div class="snap-preview__head">立项摘要</div>
            <div class="snap-preview__grid">
              <div><span class="ui-text--tertiary">客户</span><b>{{ custName(store, form.customerId) }}</b></div>
              <div><span class="ui-text--tertiary">方案</span><b>{{ wizPlan?.name || '未选方案' }} · {{ wizSnap }}</b></div>
              <div><span class="ui-text--tertiary">来源</span><b>{{ form.source }}</b></div>
              <div><span class="ui-text--tertiary">计费归属</span><b>{{ form.billTo === 'biz' ? '随主业务计费' : '本项目出账' }}</b></div>
            </div>
          </div>
        </div>
        <div class="ui-field pv-span-2">
          <div class="ui-alert ui-alert--info">
            <span class="ui-alert__icon">i</span>
            <span>保存后项目为草稿，需提交立项审批；审批通过后进入招聘中，方案快照随项目锁定。</span>
          </div>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="formOpen = false">取消</button>
        <button v-if="wizStep === 2 && !editingId" type="button" class="ui-btn ui-btn--default" @click="wizStep = 1">上一步</button>
        <button v-if="wizStep === 1 && !editingId" type="button" class="ui-btn ui-btn--primary" @click="nextWiz">下一步</button>
        <button v-else type="button" class="ui-btn ui-btn--primary" @click="save">{{ editingId ? '保存修改' : '创建项目' }}</button>
      </template>
    </UiModal>

    <UiModal v-model="posOpen" title="新建职位" size="lg">
      <div class="pv-form-grid">
        <div class="ui-field pv-span-2">
          <label class="ui-field__label ui-field__label--required">职位名称</label>
          <input v-model="posForm.name" class="ui-input" :class="{ 'ui-input--error': posErr.name }" placeholder="如：高级后端工程师" />
          <div v-if="posErr.name" class="ui-field__error">{{ posErr.name }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">需求人数</label>
          <input v-model.number="posForm.headcount" type="number" min="1" class="ui-input" :class="{ 'ui-input--error': posErr.headcount }" />
          <div v-if="posErr.headcount" class="ui-field__error">{{ posErr.headcount }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">薪资范围</label>
          <input v-model="posForm.salary" class="ui-input" placeholder="如：30-40K" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">城市</label>
          <input v-model="posForm.city" class="ui-input" placeholder="如：苏州" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">负责人</label>
          <select v-model="posForm.owner" class="ui-select"><option v-for="o in OWNERS" :key="o" :value="o">{{ o }}</option></select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">期望关闭日</label>
          <input v-model="posForm.close" type="date" class="ui-input" />
        </div>
        <div class="ui-field pv-span-2">
          <label class="ui-field__label">发布渠道</label>
          <div class="check-row">
            <label v-for="ch in CHANNELS" :key="ch" class="check-row__item"><input v-model="posForm.channel" type="checkbox" :value="ch" /> {{ ch }}</label>
          </div>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="posOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="savePos">创建</button>
      </template>
    </UiModal>

    <UiModal v-model="posViewOpen" :title="`职位详情 · ${posTarget.name || ''}`" size="lg">
      <div class="ui-desc">
        <div class="ui-desc__item"><div class="ui-desc__label">职位编号</div><div class="ui-desc__value pv-num">{{ posTarget.id }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">所属项目</div><div class="ui-desc__value pv-num">{{ posTarget.project }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">城市</div><div class="ui-desc__value">{{ posTarget.city }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">需求 / 到岗</div><div class="ui-desc__value pv-num">{{ posTarget.headcount }} / {{ posTarget.onboarded }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">简历</div><div class="ui-desc__value pv-num">{{ posTarget.arrived }} · 筛过 {{ posTarget.screened }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">面试</div><div class="ui-desc__value pv-num">{{ posTarget.interviewed }} · 待 {{ posTarget.ivPending }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">Offer</div><div class="ui-desc__value pv-num">{{ posTarget.offers }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">薪资</div><div class="ui-desc__value">{{ posTarget.salary }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">渠道</div><div class="ui-desc__value">{{ (posTarget.channel || []).join('、') || '未选渠道' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">负责人</div><div class="ui-desc__value">{{ posTarget.owner }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value"><UiTag :text="posTarget.status || ''" :type="tagOf(posTarget.status)" /></div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">期望关闭</div><div class="ui-desc__value pv-num">{{ posTarget.close || '—' }}</div></div>
      </div>
      <div class="pv-section" style="margin-top: 16px">
        <div class="pv-section__title">该职位面试（{{ store.interviews.filter((x) => x.position === posTarget.id).length }}）</div>
        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead><tr><th>面试编号</th><th>候选人</th><th>时间</th><th>方式</th><th>阶段</th><th>状态 / 结果</th></tr></thead>
            <tbody>
              <tr v-for="iv in store.interviews.filter((x) => x.position === posTarget.id)" :key="iv.id">
                <td class="pv-num">{{ iv.id }}</td>
                <td>{{ store.candidateById(iv.candidate)?.name || iv.candidate }}</td>
                <td class="pv-num">{{ iv.time }}</td>
                <td>{{ iv.mode || '—' }}</td>
                <td>{{ iv.round || '—' }}</td>
                <td><UiTag :text="iv.status" :type="tagOf(iv.status)" /> <UiTag :text="iv.result" :type="tagOf(iv.result)" /></td>
              </tr>
              <tr v-if="!store.interviews.some((x) => x.position === posTarget.id)"><td colspan="6"><div class="pv-empty-cell">暂无面试安排</div></td></tr>
            </tbody>
          </table>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="posViewOpen = false">关闭</button>
      </template>
    </UiModal>

    <UiModal v-model="nodeOpen" :title="`确认节点达成 · ${nodeTarget.name || ''}`" size="sm">
      <div class="pv-form-grid pv-form-grid--1">
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">达成日期</label>
          <input v-model="nodeForm.date" type="date" class="ui-input" :class="{ 'ui-input--error': nodeErr.date }" />
          <div v-if="nodeErr.date" class="ui-field__error">{{ nodeErr.date }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">确认人</label>
          <input v-model="nodeForm.confirmer" class="ui-input" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label" :class="{ 'ui-field__label--required': nodeTarget.rule === 'projectClose' }">举证材料</label>
          <textarea v-model="nodeForm.evidence" class="ui-textarea" rows="2" placeholder="结项证明、到岗名册等"></textarea>
          <div v-if="nodeErr.evidence" class="ui-field__error">{{ nodeErr.evidence }}</div>
        </div>
      </div>
      <div class="ui-alert ui-alert--info" style="margin-top: 12px">
        <span class="ui-alert__icon">i</span>
        <span>确认后节点生成待推送计费事件，可在结算中心按账期生成结算单。</span>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="nodeOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="doConfirmNode">确认达成</button>
      </template>
    </UiModal>

    <UiConfirm v-model="stopOpen" title="终止项目" :text="`确定终止「${stopTarget.name || ''}」吗？终止后不再接收新简历与到岗。`" ok-text="终止项目" danger @confirm="doStop" />
    <UiConfirm v-model="removeOpen" title="删除项目" :text="`确定删除「${removeTarget.name || ''}」吗？项目下的职位将一并删除。`" ok-text="删除" danger @confirm="doRemove" />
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
import { money, today } from '@/utils/bizFormat'
import { toastErr, toastOk, toastWarn } from '@/utils/toast'
import { tagOf } from '../tag'
import { billToText, custName, custShort, msCondition, msRuleText, normMilestones, pct, planPriceText, preReady, projectPlanTotal, riskType } from '../util'

const STATUSES = ['草稿', '待审批', '招聘中', '部分交付', '已交付', '已终止']
const OWNERS = ['王婷', '陈晨', '李静', '赵敏']
const RESIDENTS = ['张倩', '赵磊', '孙浩', '孙悦']
const CHANNELS = ['猎聘', '58同城', 'BOSS直聘', '内推', '微信社群', '校招']

const store = useRecruitStore()
const router = useRouter()
const draft = reactive({ kw: '', source: '', status: '', billTo: '', owner: '' })
const applied = reactive({ kw: '', source: '', status: '', billTo: '', owner: '' })
const page = ref(1)
const size = ref(10)
const detailId = ref(null)
const tab = ref('overview')

const filtered = computed(() =>
  store.projects.filter((p) => {
    if (applied.source && p.source !== applied.source) return false
    if (applied.status && p.status !== applied.status) return false
    if (applied.billTo && p.billTo !== applied.billTo) return false
    if (applied.owner && p.owner !== applied.owner) return false
    if (applied.kw) {
      const hay = [p.id, p.name, custName(store, p.customerId), store.planById(p.planId)?.name].join(' ')
      if (!hay.includes(applied.kw)) return false
    }
    return true
  })
)
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))
const current = computed(() => store.projectById(detailId.value) || {})
const activeProjects = computed(() => store.projects.filter((p) => p.status !== '已终止'))
const pendingCount = computed(() => store.projects.filter((p) => p.status === '待审批').length)
const draftCount = computed(() => store.projects.filter((p) => p.status === '草稿').length)
const headTotal = computed(() => activeProjects.value.reduce((s, p) => s + Number(p.headcount || 0), 0))
const onbTotal = computed(() => activeProjects.value.reduce((s, p) => s + store.onbOf(p.id), 0))
const arAll = computed(() => store.projects.reduce((s, p) => s + store.arOf(p.id), 0))
const arPush = computed(() => store.projects.reduce((s, p) => s + store.arPushedOf(p.id), 0))
const risky = computed(() => store.projects.filter((p) => ['over', 'warn'].includes(store.riskOf(p).key)))
const funnel = computed(() => (detailId.value ? store.funnelOf(detailId.value) : {}))
const detailPositions = computed(() => store.positions.filter((x) => x.project === detailId.value))
const detailOnboards = computed(() => store.onboards.filter((x) => x.project === detailId.value))
const detailEvents = computed(() => store.bev.filter((x) => x.project === detailId.value))
const detailTabs = computed(() => [
  { key: 'overview', label: '概览' },
  { key: 'nodes', label: '节点与计费' },
  { key: 'pos', label: `职位 ${detailPositions.value.length}` },
  { key: 'onb', label: `到岗记录 ${detailOnboards.value.length}` },
  { key: 'ev', label: `计费事件 ${detailEvents.value.length}` }
])
const msText = computed(() => msTextOf(planOf(current.value)))
function msTextOf(plan) {
  if (!plan) return '未选方案'
  return normMilestones(plan)
    .map((m) => `${m.name} ${m.pct}%`)
    .join(' / ')
}
const firstOnboardDate = computed(() => {
  const list = detailOnboards.value
    .filter((x) => x.status === '已确认' && x.actual)
    .map((x) => x.actual)
    .sort()
  return list[0] || ''
})
const nodeRows = computed(() => {
  const p = current.value
  if (!p || !p.id) return []
  const plan = planOf(p)
  if (!plan) return []
  const msList = normMilestones(plan)
  const onbCount = store.onbOf(p.id)
  const pjTotal =
    plan.priceMode === '综合报价'
      ? Number(plan.packagePrice || 0)
      : plan.priceMode === '单价'
        ? Number(plan.unitPrice || 0) * Number(p.headcount || 0)
        : Number(plan.floor || 0) * Number(p.headcount || 0)
  let allocated = 0
  return msList.map((m, i) => {
    const isLast = i === msList.length - 1
    const amount = isLast ? pjTotal - allocated : Math.round((pjTotal * Number(m.pct || 0)) / 100)
    allocated += amount
    const cond = msCondition(store, p, m, firstOnboardDate.value, onbCount)
    const ev =
      detailEvents.value.find((e) => e.node === m.name && Number(e.amount || 0) === amount) ||
      detailEvents.value.find((e) => e.node === m.name && !['已作废'].includes(e.status))
    let state = 'waiting'
    let stateText = '待满足'
    let stateType = 'default'
    let doneDate = ''
    if (ev && (!['待触达', '已作废'].includes(ev.status) || ev.date)) {
      state = 'done'
      stateText = ev.status === '待触达' ? '已达成' : ev.status
      stateType = ev.status === '待红冲' ? 'error' : 'success'
      doneDate = ev.date || ''
    } else if (cond.ok) {
      state = 'ready'
      stateText = '可确认'
      stateType = 'warning'
    }
    return {
      name: m.name,
      pct: m.pct || 0,
      rule: m.rule || 'onboard',
      ruleText: msRuleText(m),
      hint: cond.hint,
      due: cond.due || ev?.due || '',
      doneDate,
      amount,
      state,
      stateText,
      stateType
    }
  })
})
const projectLogs = computed(() => {
  const p = current.value
  if (!p || !p.id) return []
  const logs = []
  logs.push({ time: p.created || '—', text: `项目创建（${p.source}，草稿）` })
  if (p.approveNo) logs.push({ time: p.approveNo.slice(3, 11).replace(/(\d{4})(\d{2})(\d{2})/, '$1-$2-$3'), text: `立项审批通过（${p.approveNo}），项目进入${p.status}` })
  else if (p.status === '待审批') logs.push({ time: '—', text: '已提交立项审批，等待审批' })
  const onbList = detailOnboards.value.filter((x) => x.status === '已确认').sort((a, b) => (a.actual < b.actual ? 1 : -1))
  onbList.slice(0, 5).forEach((o) => {
    logs.push({ time: o.actual || '—', text: `到岗确认：${store.candidateById(o.candidate)?.name || o.candidate}（${o.batch}）` })
  })
  if (p.status === '已终止') logs.push({ time: '—', text: '项目已终止' })
  return logs
})
const wizSnap = computed(() => {
  const p = current.value
  if (editingId.value && p && form.planId === p.planId && p.snap) return p.snap
  return `SNP-${today().replace(/-/g, '')}-01`
})
const wizPlan = computed(() => store.planById(form.planId))
const funnelRows = computed(() => {
  const f = funnel.value
  const max = Math.max(1, f.arrived || 0)
  return [
    { label: '收到简历', value: f.arrived || 0, width: 100 },
    { label: '初筛通过', value: f.screened || 0, width: Math.round(((f.screened || 0) / max) * 100) },
    { label: '推荐', value: f.referred || 0, width: Math.round(((f.referred || 0) / max) * 100) },
    { label: '面试', value: f.interviewed || 0, width: Math.round(((f.interviewed || 0) / max) * 100) },
    { label: 'Offer', value: f.offers || 0, width: Math.round(((f.offers || 0) / max) * 100) },
    { label: '到岗', value: f.onboarded || 0, width: Math.round(((f.onboarded || 0) / max) * 100) }
  ]
})

function planOf(p) {
  return store.planById(p?.planId)
}
function rateOf(p) {
  return store.rateOf(p)
}
function clamp(n) {
  return Math.max(0, Math.min(100, n))
}
function running(p) {
  return ['招聘中', '部分交付'].includes(p.status)
}
function apply() {
  Object.assign(applied, draft)
  page.value = 1
}
function reset() {
  Object.assign(draft, { kw: '', source: '', status: '', billTo: '', owner: '' })
  apply()
}
function openDetail(p) {
  detailId.value = p.id
  tab.value = 'overview'
  window.scrollTo({ top: 0 })
}
function gotoSettle() {
  router.push({ name: 'module-page', params: { module: 'recruit', page: '招聘结算' } })
}
function submit(p) {
  const r = store.submitProject(p.id)
  if (!r.ok) {
    toastErr(r.reason || '不能提交审批')
    return
  }
  toastOk('已提交立项审批')
}
function approve(p) {
  store.approveProject(p.id)
  toastOk('审批通过，项目进入招聘中')
}

const formOpen = ref(false)
const editingId = ref('')
const wizStep = ref(1)
const form = reactive({})
const errors = reactive({})
const contractOptions = computed(() => {
  const list = form.customerId ? store.contracts.filter((c) => c.customerId === form.customerId) : store.contracts
  if (form.source === '派驻需求') return list.filter((c) => c.status !== '已到期')
  return list.filter((c) => c.recruit || c.business === '招聘服务')
})
const planOptions = computed(() => {
  const list = store.plans.filter((p) =>
    form.source === '派驻需求' ? p.bizType !== '招聘服务' : p.bizType === '招聘服务'
  )
  const own = form.customerId ? list.filter((p) => p.customerId === form.customerId) : list
  const byContract = form.contract ? own.filter((p) => !p.contractNo || p.contractNo === form.contract) : own
  return byContract.length ? byContract : own
})
const bizOptions = computed(() =>
  form.customerId ? store.bizProjects.filter((b) => b.customerId === form.customerId) : store.bizProjects
)

function blankForm() {
  return {
    name: '',
    source: '招聘委托',
    customerId: '',
    contract: '',
    planId: '',
    headcount: 1,
    expected: '',
    priority: '中',
    owner: '王婷',
    sla: 5,
    checkPolicy: '第三方背调',
    guaranteeDays: 90,
    billTo: 'self',
    bizProject: '',
    hr: '',
    resident: '',
    site: '',
    note: '',
    confidential: false,
    exclusive: false,
    submitNow: true
  }
}
function clearErrors() {
  Object.keys(errors).forEach((k) => delete errors[k])
}
function openNew() {
  editingId.value = ''
  wizStep.value = 1
  Object.assign(form, blankForm())
  clearErrors()
  formOpen.value = true
}
function openEdit(p) {
  editingId.value = p.id
  wizStep.value = 2
  Object.assign(form, blankForm(), {
    name: p.name,
    source: p.source,
    customerId: p.customerId,
    contract: p.contract,
    planId: p.planId,
    headcount: p.headcount,
    expected: p.expected,
    priority: p.priority,
    owner: p.owner,
    sla: p.sla,
    checkPolicy: p.checkPolicy,
    guaranteeDays: p.guaranteeDays,
    billTo: p.billTo,
    bizProject: p.bizProject || '',
    hr: p.hr || '',
    resident: p.resident || '',
    site: p.site || '',
    note: p.note || '',
    confidential: !!p.confidential,
    exclusive: !!p.exclusive
  })
  clearErrors()
  formOpen.value = true
}
function onSource() {
  form.contract = ''
  form.planId = ''
  errors.contract = ''
  errors.planId = ''
}
function onCustomer() {
  form.contract = ''
  form.planId = ''
  form.bizProject = ''
  const contract = contractOptions.value[0]
  if (contract) {
    form.contract = contract.no
    onContract()
  }
}
function onContract() {
  const match = planOptions.value.find((p) => p.contractNo === form.contract) || planOptions.value[0]
  form.planId = match?.id || ''
  if (match) onPlan()
}
function onPlan() {
  const plan = store.planById(form.planId)
  if (plan) {
    form.guaranteeDays = plan.guaranteeDays ?? form.guaranteeDays
    if (form.source === '招聘委托') form.billTo = form.billTo || 'self'
  }
}
function nextWiz() {
  clearErrors()
  if (!form.customerId) errors.customerId = '请选择客户'
  if (!form.contract) errors.contract = '请选择合同'
  if (!form.planId) errors.planId = '请选择服务方案'
  if (!form.name.trim()) errors.name = '请输入项目名称'
  if (Object.keys(errors).length) {
    toastErr('请完善业务来源与方案信息')
    return
  }
  wizStep.value = 2
}
function save() {
  clearErrors()
  if (!form.name.trim()) errors.name = '请输入项目名称'
  if (!form.customerId) errors.customerId = '请选择客户'
  if (!form.contract) errors.contract = '请选择合同'
  if (!form.planId) errors.planId = '请选择服务方案'
  if (!form.headcount || form.headcount < 1) errors.headcount = '需求人数至少为 1'
  if (!form.expected) errors.expected = '请选择预计交付日'
  if (form.billTo === 'biz' && !form.bizProject) errors.bizProject = '请选择主业务项目'
  if (Object.keys(errors).length) {
    toastErr('请完善必填信息')
    return
  }
  const plan = store.planById(form.planId)
  const payload = {
    name: form.name.trim(),
    source: form.source,
    customerId: form.customerId,
    contract: form.contract,
    planId: form.planId,
    snap: wizSnap.value,
    billTo: form.billTo,
    bizProject: form.billTo === 'biz' ? form.bizProject : '',
    headcount: Number(form.headcount),
    expected: form.expected,
    priority: form.priority,
    owner: form.owner,
    sla: Number(form.sla) || 5,
    checkPolicy: form.checkPolicy,
    guaranteeDays: Number(form.guaranteeDays) || 0,
    settleCond: plan ? `按方案里程碑 · ${plan.settleCycle || '到岗后结算'}` : '按方案里程碑',
    confidential: form.confidential,
    exclusive: form.exclusive,
    hr: form.hr,
    resident: form.resident,
    site: form.site,
    note: form.note
  }
  if (editingId.value) {
    store.updateProject(editingId.value, payload)
    toastOk('项目已保存')
  } else {
    const id = store.addProject(payload)
    detailId.value = id
    tab.value = 'overview'
    toastOk('项目草稿已创建，请提交立项审批')
  }
  formOpen.value = false
}

const stopOpen = ref(false)
const stopTarget = ref({})
function askStop(p) {
  stopTarget.value = p
  stopOpen.value = true
}
function doStop() {
  store.terminateProject(stopTarget.value.id)
  toastWarn('项目已终止')
}
const removeOpen = ref(false)
const removeTarget = ref({})
function askRemove(p) {
  removeTarget.value = p
  removeOpen.value = true
}
function doRemove() {
  const r = store.removeProject(removeTarget.value.id)
  if (!r.ok) {
    toastErr(r.reason || '项目不能删除')
    return
  }
  if (detailId.value === removeTarget.value.id) detailId.value = null
  toastOk('项目已删除')
}

const posOpen = ref(false)
const posForm = reactive({})
const posErr = reactive({})
function openPosNew() {
  Object.assign(posForm, {
    name: '',
    headcount: 1,
    salary: '',
    city: store.customerById(current.value.customerId)?.city || '苏州',
    owner: current.value.owner || '王婷',
    close: current.value.expected || '',
    channel: ['BOSS直聘']
  })
  posErr.name = ''
  posErr.headcount = ''
  posOpen.value = true
}
function savePos() {
  posErr.name = posForm.name.trim() ? '' : '请输入职位名称'
  posErr.headcount = posForm.headcount > 0 ? '' : '需求人数至少为 1'
  if (posErr.name || posErr.headcount) return
  store.addPosition({
    project: current.value.id,
    name: posForm.name.trim(),
    headcount: Number(posForm.headcount),
    salary: posForm.salary || '面议',
    city: posForm.city,
    owner: posForm.owner,
    close: posForm.close,
    channel: [...(posForm.channel || [])]
  })
  posOpen.value = false
  toastOk('职位已创建，状态为寻访中')
}

const nodeOpen = ref(false)
const nodeTarget = ref({})
const nodeForm = reactive({ date: '', confirmer: '王静', evidence: '' })
const nodeErr = reactive({ date: '', evidence: '' })
function openNode(n) {
  nodeTarget.value = n
  Object.assign(nodeForm, { date: today(), confirmer: '王静', evidence: '' })
  nodeErr.date = ''
  nodeErr.evidence = ''
  nodeOpen.value = true
}
function doConfirmNode() {
  nodeErr.date = nodeForm.date ? '' : '请选择达成日期'
  nodeErr.evidence = nodeTarget.value.rule === 'projectClose' && !nodeForm.evidence.trim() ? '请填写举证材料' : ''
  if (nodeErr.date || nodeErr.evidence) {
    toastErr('请完善节点达成信息')
    return
  }
  const r = store.confirmProjectNode(detailId.value, nodeTarget.value.name, {
    date: nodeForm.date,
    confirmer: nodeForm.confirmer,
    evidence: nodeForm.evidence.trim()
  })
  if (!r.ok) {
    toastErr(r.reason || '确认失败')
    return
  }
  nodeOpen.value = false
  toastOk(`节点「${nodeTarget.value.name}」已确认达成，计费事件已进入待推送`)
}
function scanNodes() {
  const n = store.scanProjectNodes(detailId.value)
  if (n) toastOk(`已扫描到 ${n} 个到期节点并转为待推送`)
  else toastOk('暂无到期未触达节点')
}
const posViewOpen = ref(false)
const posTarget = ref({})
function openPosDetail(x) {
  posTarget.value = x
  posViewOpen.value = true
}
</script>

<style scoped>
.pv-filters :deep(.pv-filter__ctrl) {
  width: 160px;
}
.pv-filters > .pv-filter:first-child :deep(.pv-filter__ctrl) {
  width: 180px;
}
.plan-flag {
  display: inline-block;
  padding: 0 5px;
  border-radius: 3px;
  font-size: 11px;
  line-height: 16px;
  color: var(--palette-primary-7);
  background: var(--palette-primary-1);
}
.rate-cell {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 90px;
}
.rate-cell .ui-progress {
  flex: 1;
}
.rate-cell__text {
  font-size: var(--font-size-xs);
  color: var(--muted-foreground);
  font-variant-numeric: tabular-nums;
}
.detail-card {
  padding: var(--space-lg) var(--card-padding);
}
.detail-card .pv-section {
  padding: 0;
}
.funnel {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-width: 720px;
}
.funnel__row {
  display: grid;
  grid-template-columns: 76px 1fr 48px;
  align-items: center;
  gap: 10px;
}
.funnel__label {
  font-size: var(--font-size-sm);
  color: var(--muted-foreground);
}
.funnel__track {
  height: 14px;
  border-radius: 7px;
  background: var(--palette-neutral-2);
  overflow: hidden;
}
.funnel__bar {
  height: 100%;
  border-radius: 7px;
  background: var(--palette-primary-5);
}
.funnel__value {
  text-align: right;
  font-size: var(--font-size-sm);
}
.check-row {
  flex-direction: row;
  align-items: center;
  gap: 20px;
}
.check-row__item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: var(--font-size-sm);
}
.wiz-steps {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}
.wiz-step {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--text-color-secondary, #666);
}
.wiz-step__no {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: var(--palette-neutral-3, #eee);
  font-size: 12px;
}

.wiz-step.is-active {
  color: var(--palette-primary-6, #1677ff);
  font-weight: 600;
}
.wiz-step.is-active .wiz-step__no {
  background: var(--palette-primary-6, #1677ff);
  color: #fff;
}
.wiz-step.is-done .wiz-step__no {
  background: var(--palette-success-6, #52c41a);
  color: #fff;
}
.wiz-step__line {
  flex: 1;
  height: 1px;
  background: var(--divider-color, #ebeef5);
}
.radio-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.radio-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  border: 1px solid var(--divider-color, #dcdfe6);
  border-radius: 6px;
  font-size: 13px;
  cursor: pointer;
}
.radio-pill input {
  margin: 0;
}
.radio-pill.is-on {
  border-color: var(--palette-primary-5, #4096ff);
  background: var(--palette-primary-1, #e6f4ff);
  color: var(--palette-primary-7, #0958d9);
}
.snap-preview {
  padding: 12px 14px;
  border: 1px dashed var(--divider-color, #d9d9d9);
  border-radius: 8px;
  background: var(--palette-neutral-1, #fafafa);
}
.snap-preview__head {
  display: flex;
  justify-content: space-between;
  margin-bottom: 8px;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-color-secondary, #666);
}
.snap-preview__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px 16px;
  font-size: 12px;
}
.snap-preview__grid > div {
  display: flex;
  gap: 8px;
}
.desc-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
.desc-box {
  padding: 12px 14px;
  border: 1px solid var(--divider-color, #ebeef5);
  border-radius: 8px;
}
.desc-box__title {
  display: flex;
  justify-content: space-between;
  margin-bottom: 8px;
  font-size: 13px;
  font-weight: 600;
}
.ui-desc--1 {
  grid-template-columns: 1fr;
}
.log-line {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 0;
  font-size: 13px;
}
.log-line__dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--palette-primary-5, #4096ff);
}
.log-line__time {
  color: var(--text-color-secondary, #888);
  font-size: 12px;
  min-width: 90px;
}
.section-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}
@media (max-width: 900px) {
  .desc-grid {
    grid-template-columns: 1fr;
  }
}
</style>
