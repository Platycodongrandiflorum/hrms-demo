<template>
  <div>
    <template v-if="!detailId">
      <PageHead title="灵工项目">
        <button type="button" class="ui-btn ui-btn--primary" @click="openWizard">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14" /></svg>
          新建项目
        </button>
      </PageHead>

      <div class="pv-sum" style="margin-bottom: 12px">
        <div class="pv-sum__item"><div class="pv-sum__num">{{ store.projects.length }}</div><div class="pv-sum__label">项目总数</div></div>
        <div class="pv-sum__item pv-sum__item--ok"><div class="pv-sum__num">{{ countStatus('执行中') }}</div><div class="pv-sum__label">执行中</div></div>
        <div class="pv-sum__item"><div class="pv-sum__num">{{ countStatus('筹备中') }}</div><div class="pv-sum__label">筹备中</div></div>
        <div class="pv-sum__item pv-sum__item--warn"><div class="pv-sum__num">{{ totalPending }}</div><div class="pv-sum__label">待验收报验单</div></div>
      </div>

      <div class="ui-card">
        <div class="ui-card__body" style="padding-bottom: 16px">
          <div class="pv-toolbar">
            <div class="pv-filters">
              <div class="pv-filter">
                <span class="pv-filter__label">项目 / 客户 / 合同</span>
                <input v-model="draft.kw" class="ui-input pv-filter__ctrl" placeholder="输入项目名称、客户或合同号" @keyup.enter="apply" />
              </div>
              <div class="pv-filter">
                <span class="pv-filter__label">状态</span>
                <div class="pv-filter__ctrl">
                  <select v-model="draft.status" class="ui-select" @change="apply">
                    <option value="">全部状态</option>
                    <option>筹备中</option><option>执行中</option><option>已结束</option>
                  </select>
                </div>
              </div>
              <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
              <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
            </div>
          </div>
        </div>

        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead>
              <tr>
                <th>项目</th>
                <th>合同 / 结算</th>
                <th>客户 / 负责人</th>
                <th>点位</th>
                <th>名额（已接 / 总）</th>
                <th>合同金额</th>
                <th>状态</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="p in pageRows" :key="p.id">
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-strong">{{ p.name }}</div>
                    <div class="pv-cell__sub pv-num">{{ p.id }} · {{ p.contract }} · 方案 {{ p.planId }}</div>
                  </div>
                </td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-num">{{ p.contract }}</div>
                    <div class="pv-cell__sub">{{ p.settleCycle }}</div>
                  </div>
                </td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main">{{ p.customer }}</div>
                    <div class="pv-cell__sub">{{ p.owner }} · {{ p.id }}</div>
                  </div>
                </td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main">{{ p.sites.length }} 个</div>
                    <div class="pv-cell__sub pv-ellipsis">{{ p.sites.map((s) => s.city).join(' / ') || '—' }}</div>
                  </div>
                </td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-num">{{ filledOf(p) }} / {{ quotaOf(p) }}</div>
                    <div class="pv-cell__sub">完成率 {{ fillRate(p) }}%</div>
                  </div>
                </td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-num">￥{{ money(p.amount) }}</div>
                    <div class="pv-cell__sub">已出账 ￥{{ money(billedOf(p)) }} · 服务费 ￥{{ money(feeOf(p)) }}</div>
                  </div>
                </td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main"><UiTag :text="p.status" :type="tagOf(p.status)" /></div>
                    <div class="pv-cell__sub">待验收 {{ pendingOf(p) }} 单</div>
                  </div>
                </td>
                <td>
                  <div class="pv-ops">
                    <button type="button" class="ui-btn ui-btn--link" @click="openDetail(p)">详情</button>
                    <button type="button" class="ui-btn ui-btn--link" @click="openEdit(p)">编辑</button>
                    <button v-if="p.status !== '已结束'" type="button" class="ui-btn ui-btn--link" style="color: var(--palette-error-6)" @click="askEnd(p)">结束项目</button>
                  </div>
                </td>
              </tr>
              <tr v-if="!pageRows.length"><td colspan="8"><div class="pv-empty-cell">没有符合条件的灵工项目</div></td></tr>
            </tbody>
          </table>
        </div>
        <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
      </div>
    </template>

    <template v-else>
      <button type="button" class="pv-detail-back" @click="detailId = null">← 返回灵工项目</button>
      <div class="pv-detail-head" style="margin-top: 10px">
        <div>
          <div class="pv-detail-name">{{ current.name }} <UiTag :text="current.status" :type="tagOf(current.status)" /></div>
          <div class="pv-detail-sub">{{ current.id }} · {{ current.contract }} · {{ current.customer }} · 方案 {{ current.planId }} · 负责人 {{ current.owner }}</div>
        </div>
        <div style="display: flex; gap: 8px">
          <button type="button" class="ui-btn ui-btn--default" @click="detailId = null">返回列表</button>
          <button type="button" class="ui-btn ui-btn--default" @click="openEdit(current)">编辑项目</button>
          <button v-if="current.status !== '已结束'" type="button" class="ui-btn ui-btn--danger" @click="askEnd(current)">结束项目</button>
        </div>
      </div>

      <div class="pv-sum pv-sum--6" style="margin-bottom: 12px">
        <div class="pv-sum__item"><div class="pv-sum__num">￥{{ money(current.amount) }}</div><div class="pv-sum__label">合同金额</div></div>
        <div class="pv-sum__item"><div class="pv-sum__num">￥{{ money(stat.billed) }}</div><div class="pv-sum__label">出账合计</div></div>
        <div class="pv-sum__item"><div class="pv-sum__num">￥{{ money(stat.cost) }}</div><div class="pv-sum__label">人员成本</div></div>
        <div class="pv-sum__item pv-sum__item--ok"><div class="pv-sum__num">￥{{ money(stat.fee) }}</div><div class="pv-sum__label">服务费已出</div></div>
        <div class="pv-sum__item"><div class="pv-sum__num">{{ stat.filled }} / {{ stat.quota }}</div><div class="pv-sum__label">名额完成</div></div>
        <div class="pv-sum__item" :class="stat.agreeReady < stat.onsite ? 'pv-sum__item--warn' : 'pv-sum__item--ok'">
          <div class="pv-sum__num">{{ stat.agreeReady }} / {{ stat.onsite }}</div><div class="pv-sum__label">协议齐套</div>
        </div>
      </div>

      <div class="pj-detail-grid">
        <div>
          <div class="ui-card pj-block">
            <div class="pv-section">
              <div class="pj-section-head">
                <div class="pv-section__title" style="margin: 0">服务方案信息</div>
                <button v-if="currentPlan" type="button" class="ui-btn ui-btn--link" @click="planOpen = true">查看方案</button>
              </div>
              <div class="ui-desc">
                <div class="ui-desc__item"><div class="ui-desc__label">方案编号 / 名称</div><div class="ui-desc__value">{{ current.planId }} · {{ currentPlan?.name || '方案缺失' }}</div></div>
                <div class="ui-desc__item"><div class="ui-desc__label">关联合同</div><div class="ui-desc__value pv-num">{{ current.contract }} · {{ currentContract?.status || '合同缺失' }}</div></div>
                <div class="ui-desc__item"><div class="ui-desc__label">客户</div><div class="ui-desc__value">{{ current.customer }}（{{ current.customerId }}）</div></div>
                <div class="ui-desc__item"><div class="ui-desc__label">业务负责人</div><div class="ui-desc__value">{{ current.owner }}</div></div>
                <div class="ui-desc__item"><div class="ui-desc__label">计价方式</div><div class="ui-desc__value">{{ currentPlan ? store.planModeLabel(current.planId) : '—' }}</div></div>
                <div class="ui-desc__item"><div class="ui-desc__label">税点</div><div class="ui-desc__value">{{ current.taxRate }}%</div></div>
                <div class="ui-desc__item"><div class="ui-desc__label">结算账期</div><div class="ui-desc__value">{{ current.settleCycle }}</div></div>
                <div class="ui-desc__item"><div class="ui-desc__label">计价周期</div><div class="ui-desc__value">{{ planCycleText }}</div></div>
              </div>
              <div v-if="currentPlan" class="pj-guide">
                <div class="pj-guide__title">城市指导价（任务包执行价来源）</div>
                <div class="pv-table-wrap">
                  <table class="ui-table">
                    <thead><tr><th>城市</th><th>班次指导价</th><th>件量指导价</th></tr></thead>
                    <tbody>
                      <tr v-for="g in currentPlan.cities" :key="g.city">
                        <td>{{ g.city }}</td>
                        <td class="pv-num">{{ g.shift ? `￥${money(g.shift)} / 班` : '—' }}</td>
                        <td class="pv-num">{{ g.piece ? `￥${g.piece} / ${g.unit || '件'}` : '—' }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          <div class="ui-card pj-block">
            <div class="pv-section">
              <div class="pj-section-head">
                <div class="pv-section__title" style="margin: 0">子项目 / 点位</div>
                <button v-if="current.status !== '已结束'" type="button" class="ui-btn ui-btn--soft" @click="openSite">新增点位</button>
              </div>
              <div class="pv-table-wrap">
                <table class="ui-table ui-table--wide">
                  <thead><tr><th>点位</th><th>城市</th><th>地址</th><th>负责人</th><th>名额（已接 / 总）</th><th>指导价</th><th>状态</th><th>操作</th></tr></thead>
                  <tbody>
                    <tr v-for="s in current.sites" :key="s.id">
                      <td class="pv-num">{{ s.id }}</td>
                      <td>{{ s.city }}</td>
                      <td>{{ s.addr }}</td>
                      <td>{{ s.owner }}</td>
                      <td class="pv-num">{{ siteFilled(s) }} / {{ s.quota }}</td>
                      <td class="pv-num">{{ guideText(store.guideOf(current, s.city)) }}</td>
                      <td><UiTag :text="s.status" :type="tagOf(s.status)" /></td>
                      <td><button type="button" class="ui-btn ui-btn--link" @click="goTasks">新建任务包</button></td>
                    </tr>
                    <tr v-if="!current.sites.length"><td colspan="8"><div class="pv-empty-cell">暂无服务点位</div></td></tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div class="ui-card pj-block">
            <div class="pv-section">
              <div class="pj-section-head">
                <div class="pv-section__title" style="margin: 0">任务包</div>
                <button type="button" class="ui-btn ui-btn--link" @click="goTasks">前往任务管理</button>
              </div>
              <div class="pv-table-wrap">
                <table class="ui-table ui-table--wide">
                  <thead><tr><th>任务包</th><th>点位</th><th>验收单位</th><th>计价</th><th>指导价偏离</th><th>名额</th><th>周期 / 时段</th><th>状态</th><th>操作</th></tr></thead>
                  <tbody>
                    <tr v-for="t in projectTasks" :key="t.id">
                      <td><div class="pv-cell"><div class="pv-cell__main pv-strong pv-num">{{ t.id }}</div><div class="pv-cell__sub">{{ t.post }}</div></div></td>
                      <td>{{ store.siteById(t.site)?.city || '—' }}</td>
                      <td>{{ acceptUnitText(t) }}</td>
                      <td>
                        <div class="pv-cell">
                          <div class="pv-cell__main">{{ priceMode(t) }}</div>
                          <div class="pv-cell__sub pv-num">{{ priceText(t) }}</div>
                        </div>
                      </td>
                      <td><UiTag :text="devLabel(t)" :type="devTone(t)" /></td>
                      <td class="pv-num">{{ t.filled }} / {{ t.quota }}</td>
                      <td>
                        <div class="pv-cell">
                          <div class="pv-cell__main pv-num">{{ t.periodStart }} ~ {{ t.periodEnd }}</div>
                          <div class="pv-cell__sub">{{ t.shiftStart ? `每日 ${t.shiftStart}~${t.shiftEnd}` : '不限定到场时段' }}</div>
                        </div>
                      </td>
                      <td><UiTag :text="t.status" :type="tagOf(t.status)" /></td>
                      <td><button type="button" class="ui-btn ui-btn--link" @click="openTask(t)">详情</button></td>
                    </tr>
                    <tr v-if="!projectTasks.length"><td colspan="9"><div class="pv-empty-cell">项目下暂无任务包</div></td></tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div class="ui-card pj-block">
            <div class="pv-section">
              <div class="pj-section-head">
                <div class="pv-section__title" style="margin: 0">项目结算账单</div>
                <span class="ui-text--tertiary">仅显示未作废账单</span>
              </div>
              <div class="pv-table-wrap">
                <table class="ui-table ui-table--wide">
                  <thead><tr><th>账单</th><th>账期</th><th>人员成本</th><th>服务费</th><th>客户应收</th><th>状态</th><th>操作</th></tr></thead>
                  <tbody>
                    <tr v-for="b in projectBills" :key="b.id">
                      <td class="pv-num">{{ b.id }}</td>
                      <td class="pv-num">{{ b.period }}</td>
                      <td class="pv-num">￥{{ money(b.costTotal ?? b.labor) }}</td>
                      <td class="pv-num">￥{{ money(b.serviceFee) }}</td>
                      <td class="pv-num pv-strong">￥{{ money(b.total) }}</td>
                      <td><UiTag :text="b.status" :type="tagOf(b.status)" /></td>
                      <td><button type="button" class="ui-btn ui-btn--link" @click="openBill(b)">明细</button></td>
                    </tr>
                    <tr v-if="!projectBills.length"><td colspan="7"><div class="pv-empty-cell">暂无结算账单</div></td></tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        <div>
          <div class="ui-card pj-side">
            <div class="pj-side__title">四流一致</div>
            <div class="pj-flow" v-for="f in fourFlow" :key="f.name" :class="{ 'is-warn': !f.ok }">
              <div class="pj-flow__head">
                <span class="pj-flow__name">{{ f.name }}</span>
                <UiTag :text="f.ok ? '一致' : '待核对'" :type="f.ok ? 'success' : 'warning'" />
              </div>
              <div class="pj-flow__desc">{{ f.desc }}</div>
            </div>
          </div>

          <div class="ui-card pj-side">
            <div class="pj-side__title">结算汇总</div>
            <div class="pj-sum-row"><span>人员报酬</span><b class="pv-num">￥{{ money(stat.cost) }}</b></div>
            <div class="pj-sum-row"><span>服务费</span><b class="pv-num">￥{{ money(stat.fee) }}</b></div>
            <div class="pj-sum-row"><span>客户应收</span><b class="pv-num">￥{{ money(stat.billed) }}</b></div>
            <div class="pj-sum-row"><span>代扣个税</span><b class="pv-num">￥{{ money(stat.tax) }}</b></div>
            <div v-if="isPackage" class="pj-balance">
              <div class="pj-sum-row"><span>综合报价总额</span><b class="pv-num">￥{{ money(currentPlan.packagePrice) }}</b></div>
              <div class="pj-sum-row"><span>服务费余额</span><b class="pv-num">￥{{ money(stat.feeBalance) }}</b></div>
            </div>
            <div class="ui-text--tertiary" style="margin-top: 8px; font-size: 12px">账单仅统计未作废记录；作废账单后对应明细回到待结算。</div>
          </div>

          <div class="ui-card pj-side">
            <div class="pj-side__title">业务进度</div>
            <div class="pj-sum-row"><span>任务包</span><b>{{ stat.tasks }} 个</b></div>
            <div class="pj-sum-row"><span>验收班次 / 件量</span><b class="pv-num">{{ stat.accShift }} 班 / {{ stat.accPiece }} 件</b></div>
            <div class="pj-sum-row"><span>待验收报验单</span><b>{{ stat.wait }} 单</b></div>
            <div class="pj-sum-row"><span>涉及岗位</span><b>{{ stat.posts || '—' }}</b></div>
          </div>
        </div>
      </div>
    </template>

    <!-- 新建项目 3 步向导 -->
    <UiModal v-model="wizardOpen" title="新建灵工项目" size="xl">
      <div class="pj-steps">
        <template v-for="(s, i) in WIZ_STEPS" :key="s">
          <div class="pj-step" :class="{ 'is-active': wizard.step === i + 1, 'is-done': wizard.step > i + 1 }">
            <span class="pj-step__idx">{{ wizard.step > i + 1 ? '✓' : i + 1 }}</span>
            <span>{{ s }}</span>
          </div>
          <div v-if="i < WIZ_STEPS.length - 1" class="pj-step__line" :class="{ 'is-done': wizard.step > i + 1 }"></div>
        </template>
      </div>

      <template v-if="wizard.step === 1">
        <div class="pj-hint">仅列出业务类型为灵活用工且状态为启用的服务方案；方案关联合同须处于履约中。</div>
        <div v-for="pl in wizardPlans" :key="pl.id" class="pj-plan-card" :class="{ 'is-selected': wizard.planId === pl.id }" @click="pickPlan(pl)">
          <div class="pj-plan-card__top">
            <span class="pj-plan-card__title">{{ pl.id }} · {{ pl.name }}</span>
            <UiTag :text="store.planAvail(pl.id).ok ? '可用' : '合同异常'" :type="store.planAvail(pl.id).ok ? 'success' : 'warning'" />
          </div>
          <div class="pj-plan-card__line">
            客户 {{ pl.customer }}（{{ pl.customerId }}）｜ 合同 {{ pl.contractNo }} ｜ 业务负责人 {{ pl.owner }}
          </div>
          <div class="pj-plan-card__line">
            {{ store.planModeLabel(pl.id) }} ｜ 税点 {{ pl.taxRate }}% ｜ 账期 {{ pl.settleCycle }} ｜ 已建项目 {{ store.planAvail(pl.id).used }} 个
          </div>
          <div class="pj-plan-card__line">指导价：{{ pl.cities.map((c) => `${c.city} ${guideText(c)}`).join('；') }}</div>
        </div>
        <div v-if="!wizardPlans.length" class="pv-empty-cell">暂无可用的灵活用工服务方案</div>
      </template>

      <template v-else-if="wizard.step === 2">
        <div class="pj-info-card">
          <div class="pj-info-card__title">方案带出（不可编辑）</div>
          <div class="ui-desc">
            <div class="ui-desc__item"><div class="ui-desc__label">客户</div><div class="ui-desc__value">{{ wizPlan.customer }}（{{ wizPlan.customerId }}）</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">关联合同</div><div class="ui-desc__value pv-num">{{ wizPlan.contractNo }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">业务类型</div><div class="ui-desc__value">{{ wizPlan.bizType }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">项目负责人</div><div class="ui-desc__value">{{ wizPlan.owner }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">合同金额</div><div class="ui-desc__value pv-num">￥{{ money(wizContract?.amount || 0) }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">结算账期</div><div class="ui-desc__value">{{ wizPlan.settleCycle }}</div></div>
          </div>
        </div>
        <div class="pj-info-card" style="margin-top: 12px">
          <div class="pj-info-card__title">项目信息</div>
          <div class="pv-form-grid">
            <div class="ui-field pv-span-2">
              <label class="ui-field__label ui-field__label--required">项目名称</label>
              <input v-model="wizard.name" class="ui-input" :class="{ 'ui-input--error': wizardErrors.name }" placeholder="如：华宇电子·客服/包装灵工项目" />
              <div v-if="wizardErrors.name" class="ui-field__error">{{ wizardErrors.name }}</div>
            </div>
            <div class="ui-field">
              <label class="ui-field__label ui-field__label--required">开始日期</label>
              <input v-model="wizard.start" type="date" class="ui-input" :class="{ 'ui-input--error': wizardErrors.start }" :min="wizContract?.start" :max="wizContract?.end" />
              <div v-if="wizardErrors.start" class="ui-field__error">{{ wizardErrors.start }}</div>
              <div class="ui-text--tertiary" style="font-size: 12px; margin-top: 4px">不得早于合同起始日 {{ wizContract?.start || '—' }}</div>
            </div>
            <div class="ui-field">
              <label class="ui-field__label ui-field__label--required">结束日期</label>
              <input v-model="wizard.end" type="date" class="ui-input" :class="{ 'ui-input--error': wizardErrors.end }" :min="wizContract?.start" :max="wizContract?.end" />
              <div v-if="wizardErrors.end" class="ui-field__error">{{ wizardErrors.end }}</div>
              <div class="ui-text--tertiary" style="font-size: 12px; margin-top: 4px">不得晚于合同到期日 {{ wizContract?.end || '—' }}</div>
            </div>
          </div>
          <div class="ui-text--tertiary" style="font-size: 12px; margin-top: 8px">合同有效期 {{ wizContract?.start }} ~ {{ wizContract?.end }}；超出合同期的部分无法结算。</div>
        </div>
      </template>

      <template v-else>
        <div class="ui-alert ui-alert--info" style="margin-bottom: 12px"><span>点位可以稍后在项目详情里继续补充；先建一个点位就能立刻下发任务包。</span></div>
        <div class="pj-info-card">
          <div class="pj-info-card__title">首个点位（可跳过）</div>
          <div class="pv-form-grid">
            <div class="ui-field">
              <label class="ui-field__label">地区</label>
              <select v-model="wizardSite.city" class="ui-select">
                <option v-for="c in wizPlan.cities" :key="c.city" :value="c.city">{{ c.city }}</option>
              </select>
            </div>
            <div class="ui-field">
              <label class="ui-field__label">现场负责人</label>
              <input v-model="wizardSite.owner" class="ui-input" />
            </div>
            <div class="ui-field">
              <label class="ui-field__label ui-field__label--required">名额（人）</label>
              <input v-model.number="wizardSite.quota" type="number" min="1" class="ui-input" :class="{ 'ui-input--error': wizardErrors.quota }" />
              <div v-if="wizardErrors.quota" class="ui-field__error">{{ wizardErrors.quota }}</div>
            </div>
            <div class="ui-field">
              <label class="ui-field__label">点位状态</label>
              <select v-model="wizardSite.status" class="ui-select">
                <option>筹备中</option><option>招募中</option><option>执行中</option>
              </select>
            </div>
            <div class="ui-field pv-span-2">
              <label class="ui-field__label ui-field__label--required">服务地址</label>
              <input v-model="wizardSite.addr" class="ui-input" :class="{ 'ui-input--error': wizardErrors.addr }" placeholder="城市 + 区 + 详细地址" />
              <div v-if="wizardErrors.addr" class="ui-field__error">{{ wizardErrors.addr }}</div>
            </div>
          </div>
          <div class="ui-text--tertiary" style="font-size: 12px; margin-top: 8px">该城市的指导价：{{ guideText(store.guideOf({ planId: wizard.planId }, wizardSite.city)) }}</div>
        </div>
      </template>

      <template #footer>
        <template v-if="wizard.step === 1">
          <button type="button" class="ui-btn ui-btn--default" @click="wizardOpen = false">取消</button>
          <button type="button" class="ui-btn ui-btn--primary" :disabled="!wizard.planId" @click="wizNext">下一步：确认信息</button>
        </template>
        <template v-else-if="wizard.step === 2">
          <button type="button" class="ui-btn ui-btn--default" @click="wizard.step = 1">上一步</button>
          <button type="button" class="ui-btn ui-btn--primary" @click="wizNext3">下一步：设置点位</button>
        </template>
        <template v-else>
          <button type="button" class="ui-btn ui-btn--default" @click="wizard.step = 2">上一步</button>
          <button type="button" class="ui-btn ui-btn--default" @click="saveWizard(true)">跳过，仅创建项目</button>
          <button type="button" class="ui-btn ui-btn--primary" @click="saveWizard(false)">完成创建</button>
        </template>
      </template>
    </UiModal>

    <!-- 编辑项目：方案带出只读 -->
    <UiModal v-model="formOpen" title="编辑灵工项目" size="lg">
      <div class="pj-info-card">
        <div class="pj-info-card__title">方案带出（不可编辑）</div>
        <div class="ui-desc">
          <div class="ui-desc__item"><div class="ui-desc__label">客户</div><div class="ui-desc__value">{{ editSource.customer }}（{{ editSource.customerId }}）</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">关联合同</div><div class="ui-desc__value pv-num">{{ editSource.contract }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">服务方案</div><div class="ui-desc__value">{{ editSource.planId }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">项目负责人</div><div class="ui-desc__value">{{ editSource.owner }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">合同金额</div><div class="ui-desc__value pv-num">￥{{ money(editSource.amount) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">结算账期</div><div class="ui-desc__value">{{ editSource.settleCycle }}</div></div>
        </div>
      </div>
      <div class="pj-info-card" style="margin-top: 12px">
        <div class="pj-info-card__title">可编辑</div>
        <div class="pv-form-grid">
          <div class="ui-field pv-span-2">
            <label class="ui-field__label ui-field__label--required">项目名称</label>
            <input v-model="form.name" class="ui-input" :class="{ 'ui-input--error': errors.name }" />
            <div v-if="errors.name" class="ui-field__error">{{ errors.name }}</div>
          </div>
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">开始日期</label>
            <input v-model="form.start" type="date" class="ui-input" :class="{ 'ui-input--error': errors.start }" />
            <div v-if="errors.start" class="ui-field__error">{{ errors.start }}</div>
          </div>
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">结束日期</label>
            <input v-model="form.end" type="date" class="ui-input" :class="{ 'ui-input--error': errors.end }" />
            <div v-if="errors.end" class="ui-field__error">{{ errors.end }}</div>
          </div>
          <div class="ui-field">
            <label class="ui-field__label">项目状态</label>
            <select v-model="form.status" class="ui-select">
              <option>筹备中</option><option>执行中</option><option>已结束</option>
            </select>
          </div>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="formOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="saveEdit">保存</button>
      </template>
    </UiModal>

    <!-- 新增点位 -->
    <UiModal v-model="siteOpen" title="新增点位" size="lg">
      <div class="ui-text--tertiary" style="margin-bottom: 12px">{{ current.name }} · {{ current.id }} · 方案指导价按城市带出</div>
      <div class="pv-form-grid">
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">地区</label>
          <select v-model="siteForm.city" class="ui-select">
            <option v-for="c in currentPlan?.cities || []" :key="c.city" :value="c.city">{{ c.city }}</option>
          </select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">现场负责人</label>
          <input v-model="siteForm.owner" class="ui-input" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">名额（人）</label>
          <input v-model.number="siteForm.quota" type="number" min="1" class="ui-input" :class="{ 'ui-input--error': siteErrors.quota }" />
          <div v-if="siteErrors.quota" class="ui-field__error">{{ siteErrors.quota }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">点位状态</label>
          <select v-model="siteForm.status" class="ui-select">
            <option>筹备中</option><option>招募中</option><option>执行中</option>
          </select>
        </div>
        <div class="ui-field pv-span-2">
          <label class="ui-field__label ui-field__label--required">服务地址</label>
          <input v-model="siteForm.addr" class="ui-input" :class="{ 'ui-input--error': siteErrors.addr }" placeholder="城市 + 区 + 详细地址" />
          <div v-if="siteErrors.addr" class="ui-field__error">{{ siteErrors.addr }}</div>
        </div>
      </div>
      <div class="ui-text--tertiary" style="font-size: 12px; margin-top: 8px">该城市指导价：{{ guideText(store.guideOf(current, siteForm.city)) }}</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="siteOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="saveSite">保存点位</button>
      </template>
    </UiModal>

    <!-- 服务方案 -->
    <UiModal v-model="planOpen" :title="`服务方案 ${currentPlan?.id || ''}`" size="lg">
      <div v-if="currentPlan" class="ui-desc">
        <div class="ui-desc__item"><div class="ui-desc__label">方案名称</div><div class="ui-desc__value">{{ currentPlan.name }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">业务类型</div><div class="ui-desc__value"><UiTag :text="currentPlan.bizType" /></div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">客户</div><div class="ui-desc__value">{{ currentPlan.customer }}（{{ currentPlan.customerId }}）</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">关联合同</div><div class="ui-desc__value pv-num">{{ currentPlan.contractNo }} · {{ currentContract?.settle || '' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">业务负责人</div><div class="ui-desc__value">{{ currentPlan.owner }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">计价方式</div><div class="ui-desc__value">{{ store.planModeLabel(currentPlan.id) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">税点</div><div class="ui-desc__value">{{ currentPlan.taxRate }}%</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">计价周期</div><div class="ui-desc__value">{{ planCycleText }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">付款账期</div><div class="ui-desc__value">{{ currentPlan.settleCycle }}</div></div>
      </div>
      <div v-if="currentPlan" class="pv-section" style="margin-top: 16px">
        <div class="pv-section__title">服务费怎么算</div>
        <div class="ui-alert ui-alert--info"><span>{{ feeRuleText }}</span></div>
      </div>
      <div v-if="currentPlan" class="pv-section" style="margin-top: 16px">
        <div class="pv-section__title">城市指导价（执行价来源）</div>
        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead><tr><th>城市</th><th>班次指导价</th><th>件量指导价</th></tr></thead>
            <tbody>
              <tr v-for="c in currentPlan.cities" :key="c.city">
                <td>{{ c.city }}</td>
                <td class="pv-num">{{ c.shift ? `￥${money(c.shift)} / 班` : '—' }}</td>
                <td class="pv-num">{{ c.piece ? `￥${c.piece} / ${c.unit || '件'}` : '—' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="ui-text--tertiary" style="font-size: 12px; margin-top: 8px">方案层只约定服务费计价、税点与付款账期；班次/件量属执行价，由灵工项目在任务包中带出并可偏离。</div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="planOpen = false">关闭</button>
      </template>
    </UiModal>

    <!-- 任务包详情 -->
    <UiModal v-model="taskOpen" :title="`任务包详情 · ${taskTarget.id || ''}`" size="lg">
      <div class="ui-desc">
        <div class="ui-desc__item"><div class="ui-desc__label">岗位 / 状态</div><div class="ui-desc__value">{{ taskTarget.post }} · <UiTag :text="taskTarget.status || ''" :type="tagOf(taskTarget.status)" /></div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">点位</div><div class="ui-desc__value">{{ store.siteById(taskTarget.site)?.city }} · {{ store.siteById(taskTarget.site)?.addr }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">名额</div><div class="ui-desc__value pv-num">{{ taskTarget.filled }} / {{ taskTarget.quota }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">验收单位 / 计价</div><div class="ui-desc__value">{{ acceptUnitText(taskTarget) }} · {{ priceText(taskTarget) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">方案指导价</div><div class="ui-desc__value">{{ guideText(store.guideOf(current, store.siteById(taskTarget.site)?.city)) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">指导价偏离</div><div class="ui-desc__value"><UiTag :text="devLabel(taskTarget)" :type="devTone(taskTarget)" /></div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">包周期 / 时段</div><div class="ui-desc__value pv-num">{{ taskTarget.periodStart }} ~ {{ taskTarget.periodEnd }} · {{ taskTarget.shiftStart ? `${taskTarget.shiftStart}~${taskTarget.shiftEnd}` : '不限时段' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">结算周期 / 最晚验收日</div><div class="ui-desc__value">{{ taskTarget.settleCycle || '—' }} · {{ taskTarget.acceptDeadline || '—' }}</div></div>
      </div>
      <div v-if="taskTarget.devReason" class="ui-alert ui-alert--warning" style="margin-top: 12px"><span>偏离原因：{{ taskTarget.devReason }}</span></div>
      <div class="pv-section" style="margin-top: 16px">
        <div class="pv-section__title">履约记录</div>
        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead><tr><th>报验单</th><th>零工</th><th>验收量</th><th>状态</th></tr></thead>
            <tbody>
              <tr v-for="o in taskOrders" :key="o.id">
                <td class="pv-num">{{ o.id }}</td>
                <td>{{ store.workerById(o.worker)?.name || o.worker }}</td>
                <td class="pv-num">{{ o.verifyShift || 0 }} 班 / {{ o.verifyPiece || 0 }} {{ taskTarget.qtyUnit || '件' }}</td>
                <td><UiTag :text="o.acceptStatus" :type="tagOf(o.acceptStatus)" /></td>
              </tr>
              <tr v-if="!taskOrders.length"><td colspan="4"><div class="pv-empty-cell">暂无履约记录</div></td></tr>
            </tbody>
          </table>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="taskOpen = false">关闭</button>
      </template>
    </UiModal>

    <!-- 账单明细 -->
    <UiModal v-model="billOpen" :title="`账单明细 · ${billTarget.id || ''}`" size="lg">
      <div class="ui-desc" style="margin-bottom: 12px">
        <div class="ui-desc__item"><div class="ui-desc__label">项目 / 客户</div><div class="ui-desc__value">{{ billTarget.project }} · {{ billTarget.customer }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">账期</div><div class="ui-desc__value pv-num">{{ billTarget.period }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">计费口径</div><div class="ui-desc__value">{{ billTarget.feeText }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">人员成本 / 服务费 / 客户应收</div><div class="ui-desc__value pv-num">￥{{ money(billTarget.costTotal ?? billTarget.labor) }} / ￥{{ money(billTarget.serviceFee) }} / ￥{{ money(billTarget.total) }}</div></div>
      </div>
      <div class="pv-table-wrap">
        <table class="ui-table">
          <thead><tr><th>明细号</th><th>零工</th><th>应结</th><th>个税</th><th>实付</th><th>状态</th></tr></thead>
          <tbody>
            <tr v-for="d in billDetails" :key="d.id">
              <td class="pv-num">{{ d.id }}</td>
              <td>{{ store.workerById(d.worker)?.name || d.worker }}</td>
              <td class="pv-num">￥{{ money(d.gross) }}</td>
              <td class="pv-num">￥{{ money(d.tax) }}</td>
              <td class="pv-num">￥{{ money(d.net) }}</td>
              <td><UiTag :text="d.status" :type="tagOf(d.status)" /></td>
            </tr>
            <tr v-if="!billDetails.length"><td colspan="6"><div class="pv-empty-cell">账单下暂无人员明细</div></td></tr>
          </tbody>
        </table>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="billOpen = false">关闭</button>
      </template>
    </UiModal>

    <UiConfirm
      v-model="endOpen"
      title="结束项目"
      :text="`确定结束「${endTarget.name || ''}」吗？项目点位将同步结束。`"
      extra="项目下仍有招募中或已满员的任务包时，需先撤回任务。"
      ok-text="结束项目"
      danger
      @confirm="doEnd"
    />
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
import { useFlexStore } from '@/stores/flex'
import { money, today } from '@/utils/bizFormat'
import { toastErr, toastOk, toastWarn } from '@/utils/toast'
import { tagOf } from '../tag'

const router = useRouter()
const store = useFlexStore()
const draft = reactive({ kw: '', status: '' })
const applied = reactive({ kw: '', status: '' })
const page = ref(1)
const size = ref(10)
const detailId = ref(null)

const WIZ_STEPS = ['选择服务方案', '确认项目信息', '设置点位']

const filtered = computed(() =>
  store.projects.filter((p) => {
    if (applied.kw && ![p.name, p.customer, p.contract, p.id].some((v) => String(v).includes(applied.kw))) return false
    if (applied.status && p.status !== applied.status) return false
    return true
  })
)
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))
const current = computed(() => store.projectById(detailId.value) || { sites: [] })
const currentPlan = computed(() => store.planById(current.value.planId))
const currentContract = computed(() => store.contractByNo(current.value.contract))
const projectTasks = computed(() => store.tasks.filter((t) => t.project === detailId.value))
const projectBills = computed(() => store.billsOfProject(detailId.value))
const totalPending = computed(() => store.orders.filter((o) => o.acceptStatus === '待验收').length)

function tasksOf(p) {
  return store.tasks.filter((t) => t.project === p.id)
}
function filledOf(p) {
  return tasksOf(p).reduce((s, t) => s + Number(t.filled || 0), 0)
}
function quotaOf(p) {
  return (p.sites || []).reduce((s, x) => s + Number(x.quota || 0), 0)
}
function fillRate(p) {
  const q = quotaOf(p)
  return q ? Math.round((filledOf(p) / q) * 1000) / 10 : 0
}
function billedOf(p) {
  return store.billsOfProject(p.id).reduce((s, b) => s + Number(b.total), 0)
}
function feeOf(p) {
  return store.billsOfProject(p.id).reduce((s, b) => s + Number(b.serviceFee), 0)
}
function pendingOf(p) {
  const ids = new Set(tasksOf(p).map((t) => t.id))
  return store.orders.filter((o) => ids.has(o.task) && o.acceptStatus === '待验收').length
}
function countStatus(st) {
  return store.projects.filter((p) => p.status === st).length
}
function siteFilled(site) {
  return store.tasks.filter((t) => t.site === site.id).reduce((s, t) => s + Number(t.filled || 0), 0)
}
function apply() {
  applied.kw = draft.kw.trim()
  applied.status = draft.status
  page.value = 1
}
function reset() {
  draft.kw = ''
  draft.status = ''
  apply()
}
function openDetail(p) {
  detailId.value = p.id
}
function goTasks() {
  router.push('/m/flex/任务管理')
}

const stat = computed(() => {
  const p = current.value
  const tasks = projectTasks.value
  const siteQuota = quotaOf(p)
  const filled = filledOf(p)
  const taskIds = new Set(tasks.map((t) => t.id))
  const orders = store.orders.filter((o) => taskIds.has(o.task))
  const wait = orders.filter((o) => o.acceptStatus === '待验收').length
  const onsiteWorkers = new Set(orders.filter((o) => o.acceptStatus !== '退回整改').map((o) => o.worker))
  const ready = [...onsiteWorkers].filter((wid) => store.canTakeOrder(store.workerById(wid))).length
  const bills = projectBills.value
  const billed = bills.reduce((s, b) => s + Number(b.total), 0)
  const cost = bills.reduce((s, b) => s + Number(b.costTotal ?? b.labor), 0)
  const fee = bills.reduce((s, b) => s + Number(b.serviceFee), 0)
  const tax = bills.reduce((s, b) => s + Number(b.taxSum || 0), 0)
  const posts = [...new Set(tasks.map((t) => t.post))].join(' / ')
  const feeBalance = currentPlan.value?.priceMode === '综合报价'
    ? Math.max(0, Number(currentPlan.value.packagePrice || 0) - fee)
    : 0
  return {
    quota: siteQuota, filled,
    accShift: tasks.reduce((s, t) => s + Number(t.accShift || 0), 0),
    accPiece: tasks.reduce((s, t) => s + Number(t.accPiece || 0), 0),
    wait, tasks: tasks.length,
    onsite: onsiteWorkers.size, agreeReady: ready,
    billed, cost, fee, tax, feeBalance, posts
  }
})

const isPackage = computed(() => currentPlan.value?.priceMode === '综合报价')
const planCycleText = computed(() => {
  const pl = currentPlan.value
  if (!pl) return '—'
  if (pl.priceMode === '综合报价') return pl.cycle === '每月' ? '按月均摊' : '一次性收取'
  return '每月（随人数 / 报酬同步）'
})
const feeRuleText = computed(() => {
  const pl = currentPlan.value
  if (!pl) return '方案缺失'
  if (pl.priceMode === '单价') {
    return `按人月计：本账期有验收通过记录的人员去重计数，每人每月计一次，不满月按整月计；同一人员当月多个点位不重复计。服务费 = ${money(pl.unitPrice)} ${pl.priceUnit || '元/人月'} × 人数。`
  }
  if (pl.priceMode === '比例') {
    return `按人员报酬比例计：服务费 = 人员报酬 × ${pl.ratio}%，人员报酬全额代收代付，服务费另行开票。`
  }
  if (pl.cycle === '每月') {
    return `按项目总价计：服务费总额 ${money(pl.packagePrice)} 元/项目，按项目起止月数均摊、逐月出账；末期按「总价 − 已出」收口，收口后不再计提。`
  }
  return `按项目总价计：服务费总额 ${money(pl.packagePrice)} 元/项目，在项目首期账单一次性收取，后续账期不再计提。`
})

const fourFlow = computed(() => {
  const p = current.value
  const pl = currentPlan.value
  const ct = currentContract.value
  const bills = projectBills.value
  const taskIds = new Set(projectTasks.value.map((t) => t.id))
  const orders = store.orders.filter((o) => taskIds.has(o.task))
  const accepted = orders.filter((o) => o.acceptStatus === '已通过').length
  return [
    {
      name: '合同流',
      ok: !!ct && ct.status === '履约中' && p.contract === pl?.contractNo,
      desc: ct ? `合同 ${ct.no}（${ct.customer}），状态 ${ct.status}，金额 ￥${money(ct.amount)}，账期 ${ct.settle}` : '未找到关联商务合同'
    },
    {
      name: '方案流',
      ok: !!pl && pl.status === '启用',
      desc: pl ? `方案 ${pl.id}（${pl.name}），${store.planModeLabel(pl.id)}，税点 ${pl.taxRate}%` : '未找到关联服务方案'
    },
    {
      name: '业务流',
      ok: projectTasks.value.length > 0,
      desc: `任务包 ${projectTasks.value.length} 个，报验 ${orders.length} 单，验收通过 ${accepted} 单`
    },
    {
      name: '资金流',
      ok: bills.length > 0,
      desc: bills.length ? `已出账 ${bills.length} 张（未作废），客户应收 ￥${money(stat.value.billed)}，服务费 ￥${money(stat.value.fee)}` : '尚未生成结算账单'
    }
  ]
})

function priceMode(t) {
  return t.priceUnit === '件量' ? '按件量' : t.priceUnit === '混合' ? '班次 + 件量' : '按班次'
}
function priceText(t) {
  if (t.priceUnit === '件量') return `￥${t.piecePrice} / ${t.qtyUnit}`
  if (t.priceUnit === '混合') return `￥${money(t.shiftPrice)} / 班 + ￥${t.piecePrice} / ${t.qtyUnit}`
  return `￥${money(t.shiftPrice)} / 班`
}
function acceptUnitText(t) {
  if (!t) return '—'
  const shift = t.acceptUnit === '班次' || t.priceUnit === '班次'
  const piece = t.acceptUnit === '件量' || t.priceUnit === '件量' || t.priceUnit === '混合'
  if (shift && piece) return `班次 + ${t.qtyUnit || '件'}`
  return shift ? '班次' : (t.qtyUnit || '件')
}
function guideText(g) {
  if (!g) return '未设置该城市指导价'
  const seg = []
  if (Number(g.shift) > 0) seg.push(`${money(g.shift)} 元/班`)
  if (Number(g.piece) > 0) seg.push(`${g.piece} 元/${g.unit || '件'}`)
  return seg.join(' + ') || '—'
}
function devInfo(t) {
  const rec = store.siteRec(t.site)
  const g = rec ? store.guideOf(rec.project, rec.site.city) : null
  if (!g) return null
  const out = { shiftDev: null, pieceDev: null }
  if (Number(g.shift) > 0 && Number(t.shiftPrice) > 0) out.shiftDev = Math.round(((t.shiftPrice - g.shift) / g.shift) * 10000) / 100
  if (Number(g.piece) > 0 && Number(t.piecePrice) > 0) out.pieceDev = Math.round(((t.piecePrice - g.piece) / g.piece) * 10000) / 100
  return out
}
function devLabel(t) {
  const d = devInfo(t)
  if (!d) return '无指导价'
  const arr = []
  if (d.shiftDev !== null && Math.abs(d.shiftDev) >= 0.5) arr.push(`班次 ${d.shiftDev > 0 ? '+' : ''}${d.shiftDev}%`)
  if (d.pieceDev !== null && Math.abs(d.pieceDev) >= 0.5) arr.push(`件量 ${d.pieceDev > 0 ? '+' : ''}${d.pieceDev}%`)
  return arr.length ? `偏离 ${arr.join(' / ')}` : '与指导价一致'
}
function devTone(t) {
  const label = devLabel(t)
  if (label === '与指导价一致') return 'success'
  if (label === '无指导价') return 'outline'
  return 'warning'
}

/* ---------- 新建向导 ---------- */
const wizardOpen = ref(false)
const wizard = reactive({ step: 1, planId: '', name: '', start: '', end: '' })
const wizardSite = reactive({ city: '', owner: '', quota: 10, status: '筹备中', addr: '' })
const wizardErrors = reactive({ name: '', start: '', end: '', quota: '', addr: '' })
const wizardPlans = computed(() => store.plans.filter((p) => p.bizType === '灵活用工' && p.status === '启用'))
const wizPlan = computed(() => store.planById(wizard.planId))
const wizContract = computed(() => store.contractByNo(wizPlan.value?.contractNo))

function shortName(name) {
  return String(name || '').replace(/股份有限公司|有限公司|集团/g, '')
}
function clearWizardErrors() {
  Object.assign(wizardErrors, { name: '', start: '', end: '', quota: '', addr: '' })
}
function openWizard() {
  clearWizardErrors()
  Object.assign(wizard, { step: 1, planId: '', name: '', start: '', end: '' })
  wizardOpen.value = true
}
function pickPlan(pl) {
  wizard.planId = pl.id
  const ct = store.contractByNo(pl.contractNo)
  wizard.name = `${shortName(pl.customer)}·${pl.posts.join('/')}灵工项目`
  wizard.start = ct?.start || today()
  wizard.end = ct?.end || today()
  Object.assign(wizardSite, {
    city: pl.cities[0]?.city || '',
    owner: pl.owner,
    quota: 10,
    status: '筹备中',
    addr: ''
  })
}
function wizNext() {
  if (!wizard.planId) return toastWarn('请先选择服务方案')
  if (!store.planAvail(wizard.planId).ok) return toastWarn('该方案关联的合同不处于履约中，无法创建项目')
  wizard.step = 2
}
function wizNext3() {
  clearWizardErrors()
  const ct = wizContract.value
  if (!wizard.name.trim()) wizardErrors.name = '请填写项目名称'
  if (!wizard.start) wizardErrors.start = '请选择开始日期'
  if (!wizard.end) wizardErrors.end = '请选择结束日期'
  if (wizard.start && wizard.end && wizard.start > wizard.end) wizardErrors.end = '结束日期不能早于开始日期'
  if (ct && wizard.start && wizard.start < ct.start) wizardErrors.start = `不得早于合同起始日 ${ct.start}`
  if (ct && wizard.end && wizard.end > ct.end) wizardErrors.end = `不得晚于合同到期日 ${ct.end}`
  if (wizardErrors.name || wizardErrors.start || wizardErrors.end) return
  wizard.step = 3
}
function saveWizard(skip) {
  clearWizardErrors()
  if (!skip) {
    if (!wizardSite.addr.trim()) wizardErrors.addr = '请填写服务地址'
    if (!(Number(wizardSite.quota) > 0)) wizardErrors.quota = '名额必须大于 0'
    if (wizardErrors.addr || wizardErrors.quota) return
  }
  const pl = wizPlan.value
  const ct = wizContract.value
  const id = store.addProject({
    planId: pl.id,
    name: wizard.name.trim() || `灵工项目 ${pl.id}`,
    customerId: pl.customerId,
    customer: pl.customer,
    contract: pl.contractNo,
    bizType: pl.bizType,
    owner: pl.owner,
    amount: ct?.amount || 0,
    taxRate: pl.taxRate,
    settleCycle: pl.settleCycle,
    start: wizard.start,
    end: wizard.end,
    sites: skip ? [] : [{
      city: wizardSite.city || pl.cities[0]?.city || '',
      addr: wizardSite.addr.trim(),
      owner: wizardSite.owner.trim() || pl.owner,
      quota: Number(wizardSite.quota) || 10,
      status: wizardSite.status
    }]
  })
  wizardOpen.value = false
  toastOk(`项目已创建：${wizard.name.trim()}，客户与合同由方案「${pl.id}」带出`)
  detailId.value = id
}

/* ---------- 编辑项目 ---------- */
const formOpen = ref(false)
const formId = ref('')
const form = reactive({ name: '', start: '', end: '', status: '筹备中' })
const editSource = reactive({ customer: '', customerId: '', contract: '', planId: '', owner: '', amount: 0, settleCycle: '' })
const errors = reactive({ name: '', start: '', end: '' })
function openEdit(p) {
  formId.value = p.id
  Object.assign(form, {
    name: p.name,
    start: p.start,
    end: p.end,
    status: p.status === '已结束' ? '已结束' : p.status
  })
  Object.assign(editSource, {
    customer: p.customer,
    customerId: p.customerId,
    contract: p.contract,
    planId: p.planId,
    owner: p.owner,
    amount: p.amount,
    settleCycle: p.settleCycle
  })
  Object.assign(errors, { name: '', start: '', end: '' })
  formOpen.value = true
}
function saveEdit() {
  Object.assign(errors, {
    name: form.name.trim() ? '' : '请填写项目名称',
    start: form.start ? '' : '请选择开始日期',
    end: form.end ? '' : '请选择结束日期'
  })
  if (!errors.end && form.start && form.end && form.start > form.end) errors.end = '结束日期不能早于开始日期'
  if (errors.name || errors.start || errors.end) return
  store.updateProject(formId.value, {
    name: form.name.trim(),
    start: form.start,
    end: form.end,
    status: form.status
  })
  formOpen.value = false
  toastOk('项目已更新')
}

/* ---------- 新增点位 ---------- */
const siteOpen = ref(false)
const siteForm = reactive({ city: '', owner: '', quota: 10, status: '筹备中', addr: '' })
const siteErrors = reactive({ quota: '', addr: '' })
function openSite() {
  Object.assign(siteForm, {
    city: currentPlan.value?.cities[0]?.city || '',
    owner: current.value.owner,
    quota: 10,
    status: '筹备中',
    addr: ''
  })
  Object.assign(siteErrors, { quota: '', addr: '' })
  siteOpen.value = true
}
function saveSite() {
  Object.assign(siteErrors, {
    addr: siteForm.addr.trim() ? '' : '请填写服务地址',
    quota: Number(siteForm.quota) > 0 ? '' : '名额必须大于 0'
  })
  if (siteErrors.addr || siteErrors.quota) return
  store.addSite(current.value.id, { ...siteForm, addr: siteForm.addr.trim(), quota: Number(siteForm.quota) })
  siteOpen.value = false
  toastOk('点位已新增')
}

/* ---------- 方案 / 任务 / 账单 ---------- */
const planOpen = ref(false)
const taskOpen = ref(false)
const taskTarget = ref({})
const taskOrders = computed(() => store.orders.filter((o) => o.task === taskTarget.value.id))
function openTask(t) {
  taskTarget.value = t
  taskOpen.value = true
}
const billOpen = ref(false)
const billTarget = ref({})
const billDetails = computed(() => (billTarget.value.id ? store.details.filter((d) => d.billId === billTarget.value.id) : []))
function openBill(b) {
  billTarget.value = b
  billOpen.value = true
}

const endOpen = ref(false)
const endTarget = ref({})
function askEnd(p) {
  endTarget.value = p
  endOpen.value = true
}
function doEnd() {
  const r = store.endProject(endTarget.value.id)
  if (!r.ok) {
    toastErr(r.reason)
    return
  }
  toastWarn('项目已结束')
}
</script>

<style scoped>
.pj-detail-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 320px;
  gap: 12px;
  align-items: start;
}
.pj-block { margin-bottom: 12px; }
.pj-side { padding: 16px; margin-bottom: 12px; }
.pj-side__title { font-weight: 600; margin-bottom: 10px; }
.pj-section-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
.pj-guide { margin-top: 14px; }
.pj-guide__title { font-size: 12px; font-weight: 600; margin-bottom: 8px; color: var(--muted-foreground); }
.pj-flow { padding: 8px 0; border-bottom: 1px solid var(--divider-color); }
.pj-flow:last-child { border-bottom: 0; }
.pj-flow__head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px; }
.pj-flow__name { font-weight: 600; font-size: 13px; }
.pj-flow__desc { font-size: 12px; line-height: 1.6; color: var(--muted-foreground); }
.pj-sum-row { display: flex; justify-content: space-between; gap: 12px; padding: 6px 0; font-size: 13px; }
.pj-balance { margin-top: 8px; padding-top: 8px; border-top: 1px dashed var(--divider-color); }
.pj-steps { display: flex; align-items: center; gap: 4px; margin-bottom: 16px; }
.pj-step { display: flex; align-items: center; gap: 6px; font-size: 13px; color: var(--muted-foreground); white-space: nowrap; }
.pj-step__idx { width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; border: 1px solid var(--border); font-size: 12px; }
.pj-step.is-active { color: var(--primary); font-weight: 600; }
.pj-step.is-active .pj-step__idx { border-color: var(--primary); }
.pj-step.is-done { color: var(--primary); }
.pj-step.is-done .pj-step__idx { background: var(--primary); border-color: var(--primary); color: #fff; }
.pj-step__line { flex: 1; height: 1px; background: var(--border); margin: 0 8px; }
.pj-step__line.is-done { background: var(--primary); }
.pj-hint { font-size: 12px; color: var(--muted-foreground); margin-bottom: 10px; }
.pj-plan-card { padding: 12px 14px; border: 1px solid var(--card-border); border-radius: var(--radius); margin-bottom: 8px; cursor: pointer; }
.pj-plan-card.is-selected { border-color: var(--primary); background: var(--accent); }
.pj-plan-card__top { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 4px; }
.pj-plan-card__title { font-weight: 600; }
.pj-plan-card__line { font-size: 12px; color: var(--muted-foreground); margin-top: 3px; }
.pj-info-card { padding: 12px 14px; border: 1px solid var(--card-border); border-radius: var(--radius); }
.pj-info-card__title { font-size: 12px; font-weight: 600; color: var(--muted-foreground); margin-bottom: 10px; }
.pv-sum--6 { grid-template-columns: repeat(6, minmax(0, 1fr)); }
@media (max-width: 1200px) {
  .pj-detail-grid { grid-template-columns: 1fr; }
  .pv-sum--6 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
</style>
