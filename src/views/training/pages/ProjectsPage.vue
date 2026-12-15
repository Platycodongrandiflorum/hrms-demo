<template>
  <div>
    <PageHead title="培训项目">
      <button type="button" class="ui-btn ui-btn--default" @click="exportData">导出</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="openCreate">＋ 新建培训项目</button>
    </PageHead>

    <StatStrip :items="statItems" />

    <div class="ui-card" style="margin-bottom: 12px">
      <div class="ui-card__body" style="padding-bottom: 12px">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">状态</span>
              <select v-model="filters.status" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="apply">
                <option value="">全部</option>
                <option v-for="s in STATUS" :key="s" :value="s">{{ s }}</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">客户</span>
              <select v-model="filters.customer" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="apply">
                <option value="">全部</option>
                <option v-for="c in customers" :key="c" :value="c">{{ c }}</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">业务类型</span>
              <select v-model="filters.biz" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="apply">
                <option value="">全部</option>
                <option v-for="b in BIZ_TYPES" :key="b" :value="b">{{ b }}</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">关键字</span>
              <input v-model="filters.kw" class="ui-input pv-filter__ctrl" placeholder="项目号 / 名称 / 合同号" @keyup.enter="apply" />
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
              <th>项目 / 名称</th>
              <th>服务方案 / 合同</th>
              <th>客户 / 负责人</th>
              <th class="pv-num">班期 / 需求</th>
              <th>计费方向</th>
              <th class="pv-num">应收（含税）</th>
              <th class="pv-num">成本 / 毛利</th>
              <th>结算</th>
              <th>状态</th>
              <th style="text-align: right">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in pageRows" :key="p.id">
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-strong">{{ p.id }}</div>
                  <div class="pv-cell__sub">{{ p.name }}</div>
                </div>
              </td>
              <td>
                <div v-if="planOf(p)" class="pv-cell">
                  <div class="pv-cell__main">{{ planOf(p).id }} · {{ planOf(p).name }}</div>
                  <div class="pv-cell__sub">{{ p.contractNo || '无合同' }}</div>
                </div>
                <div v-else class="pv-cell">
                  <div class="pv-cell__main" style="color: #8c8c8c">无方案</div>
                  <div class="pv-cell__sub">无合同</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ p.customer }}</div>
                  <div class="pv-cell__sub">{{ p.owner }} · {{ p.bizType }}</div>
                </div>
              </td>
              <td class="pv-num">
                {{ classCount(p) }} / {{ p.needIds.length }}
                <div class="pv-cell__sub">班期 / 需求</div>
              </td>
              <td><UiTag :text="dirOf(p).label" :type="dirOf(p).type" /></td>
              <td class="pv-num">
                <template v-if="fin(p).billable">{{ money(fin(p).gross) }}</template>
                <span v-else style="color: #8c8c8c">不计费</span>
                <div class="pv-cell__sub">{{ fin(p).sub }}</div>
              </td>
              <td class="pv-num">
                {{ money(fin(p).cost) }}
                <div class="pv-cell__sub">毛利 {{ money(fin(p).profit) }}</div>
              </td>
              <td>
                <template v-if="p.settleId">
                  <UiTag :text="settleOf(p).status" :type="tagType(settleOf(p).status)" />
                  <div class="pv-cell__sub">{{ settleOf(p).billId || '未推送' }}</div>
                </template>
                <UiTag v-else-if="canSettle(p)" text="可生成" type="warning" />
                <span v-else style="color: #8c8c8c">未结课</span>
              </td>
              <td><UiTag :text="p.status" :type="tagType(p.status)" /></td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openDetail(p)">详情</button>
                  <button v-if="p.settleId" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="gotoSettle(p)">账单</button>
                  <button v-else-if="canSettle(p)" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="gotoSettle(p)">去出账</button>
                  <button v-else type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openClassForm(p)">排班</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length">
              <td colspan="10" class="pv-empty-cell">没有符合条件的培训项目</td>
            </tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <UiModal v-model="createOpen" title="新建培训项目" size="xl">
      <div class="wiz-steps">
        <div
          v-for="(s, i) in WIZ_STEPS"
          :key="s"
          class="wiz-step"
          :class="{ 'is-on': wiz.step === i + 1, 'is-done': wiz.step > i + 1 }"
        >
          <span class="wiz-step__no">{{ wiz.step > i + 1 ? '✓' : i + 1 }}</span>
          <span>{{ s }}</span>
        </div>
      </div>

      <template v-if="wiz.step === 1">
        <div class="pv-form-grid">
          <label class="ui-field">
            <span class="ui-field__label ui-field__label--required">服务方案</span>
            <select v-model="wiz.planId" class="ui-select" @change="onPlanChange">
              <option value="">请选择服务方案</option>
              <option v-for="pl in store.plans" :key="pl.id" :value="pl.id">{{ pl.id }} · {{ pl.name }}</option>
            </select>
          </label>
          <label class="ui-field">
            <span class="ui-field__label ui-field__label--required">培训服务项</span>
            <select v-model="wiz.itemId" class="ui-select" :disabled="!wizPlan" @change="syncItem">
              <option value="">请选择服务项</option>
              <option v-for="it in wizPlan?.items || []" :key="it.id" :value="it.id">
                {{ it.code }} {{ it.name }} · {{ it.price ? `¥${it.price}/人` : '含在服务费' }}
              </option>
            </select>
          </label>
        </div>
        <div v-if="wizPlan && wizItem" class="ui-desc pv-kv pv-kv--4 wiz-card">
          <div class="ui-desc__item"><div class="ui-desc__label">客户</div><div class="ui-desc__value">{{ wizPlan.customer }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">关联合同</div><div class="ui-desc__value">{{ wizPlan.contractNo || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">业务类型</div><div class="ui-desc__value">{{ wizPlan.bizType }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">税点 / 账期</div><div class="ui-desc__value">{{ wizPlan.taxRate }}% · {{ wizPlan.payTerm }} 天</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">服务项</div><div class="ui-desc__value">{{ wizItem.code }} · {{ wizItem.name }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">课程 / 证书</div><div class="ui-desc__value">{{ wizCourse?.name || '—' }} · {{ wizCert?.name || '不发证' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">计费方向</div><div class="ui-desc__value">{{ wizItem.dir }}{{ wizItem.dir === '客户付费' ? ` · ¥${wizItem.price}/人` : '' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">课时 / 含人数 / 超额单价</div><div class="ui-desc__value">{{ wizItem.hours }} 课时 · {{ wizItem.include || 0 }} 人 · {{ wizItem.overPrice ? `¥${wizItem.overPrice}/人` : '—' }}</div></div>
        </div>
        <div class="ui-alert ui-alert--info" v-else style="margin-top: 12px">选择服务方案及培训服务项后，自动带出客户、合同、业务类型、税点账期与计费口径。</div>
        <label class="ui-field" style="margin-top: 12px">
          <span class="ui-field__label ui-field__label--required">项目名称</span>
          <input v-model="wiz.name" class="ui-input" placeholder="如：华宇电子 · 客服岗前培训 2026" />
        </label>
        <label class="ui-field" style="margin-top: 10px">
          <span class="ui-field__label">项目负责人</span>
          <select v-model="wiz.owner" class="ui-select">
            <option v-for="o in OWNERS" :key="o" :value="o">{{ o }}</option>
          </select>
        </label>
        <p v-if="wizErr" class="ui-field__error" style="margin-top: 8px">{{ wizErr }}</p>
      </template>

      <template v-else-if="wiz.step === 2">
        <div v-if="wizPlan && wizItem" class="ui-alert ui-alert--info" style="margin-bottom: 12px">
          服务项 <b>{{ wizItem.code }} {{ wizItem.name }}</b> · {{ wizCourse?.name || '—' }} · {{ wizItem.hours }} 课时 ·
          计费方向 {{ wizItem.dir }} · 单价 {{ wizItem.dir === '客户付费' ? `¥${wizItem.price}/人` : '含在服务费' }}
        </div>
        <div class="pv-form-grid">
          <label class="ui-field">
            <span class="ui-field__label ui-field__label--required">每班人数</span>
            <input v-model.number="wiz.head" type="number" min="1" class="ui-input" />
          </label>
          <label class="ui-field">
            <span class="ui-field__label ui-field__label--required">班期数量</span>
            <input v-model.number="wiz.classCount" type="number" min="1" class="ui-input" />
          </label>
          <label class="ui-field">
            <span class="ui-field__label ui-field__label--required">每班天数</span>
            <input v-model.number="wiz.days" type="number" min="1" class="ui-input" />
          </label>
          <label class="ui-field">
            <span class="ui-field__label ui-field__label--required">首班开始</span>
            <input v-model="wiz.start" type="date" class="ui-input" />
          </label>
          <label class="ui-field">
            <span class="ui-field__label ui-field__label--required">讲师</span>
            <select v-model="wiz.instructorId" class="ui-select">
              <option value="">请选择讲师</option>
              <option v-for="i in wizInstructors" :key="i.id" :value="i.id">
                {{ i.name }}（{{ i.type }} · ¥{{ i.rate }}/课时）
              </option>
            </select>
            <span v-if="!wizInstructors.length && wizCourse" class="pv-muted-note">该课程暂无讲师，请先维护讲师库</span>
          </label>
          <label class="ui-field">
            <span class="ui-field__label ui-field__label--required">培训地点</span>
            <input v-model="wiz.site" class="ui-input" placeholder="如：北京·朝阳 ST-02" />
          </label>
        </div>
        <div class="ui-card wiz-card">
          <div class="ui-card__body">
            <div class="wiz-card-title">成本与毛利测算</div>
            <div class="ui-desc pv-kv pv-kv--4">
              <div class="ui-desc__item"><div class="ui-desc__label">预计应收（含税）</div><div class="ui-desc__value pv-strong">{{ money(wizCalc.gross) }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">不含税收入</div><div class="ui-desc__value">{{ money(wizCalc.net) }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">讲师课酬（税前）</div><div class="ui-desc__value">{{ money(wizCalc.teach) }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">场地 / 物料</div><div class="ui-desc__value">{{ money(wizCalc.siteMat) }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">成本合计</div><div class="ui-desc__value pv-strong">{{ money(wizCalc.cost) }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">预计毛利</div><div class="ui-desc__value pv-strong">{{ money(wizCalc.profit) }}</div></div>
            </div>
          </div>
        </div>
        <p v-if="wizErr" class="ui-field__error" style="margin-top: 8px">{{ wizErr }}</p>
      </template>

      <template v-else>
        <div class="ui-card wiz-card" style="margin-top: 0">
          <div class="ui-card__body">
            <div class="wiz-card-title">项目概览</div>
            <div class="ui-desc pv-kv pv-kv--4">
              <div class="ui-desc__item"><div class="ui-desc__label">项目名称</div><div class="ui-desc__value">{{ wiz.name }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">服务方案</div><div class="ui-desc__value">{{ wizPlan?.id }} · {{ wizPlan?.name }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">关联合同</div><div class="ui-desc__value">{{ wizPlan?.contractNo || '—' }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">客户</div><div class="ui-desc__value">{{ wizPlan?.customer }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">业务类型</div><div class="ui-desc__value">{{ wizPlan?.bizType }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">税点 / 账期</div><div class="ui-desc__value">{{ wizPlan?.taxRate }}% · {{ wizPlan?.payTerm }} 天</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">服务项</div><div class="ui-desc__value">{{ wizItem?.code }} · {{ wizItem?.name }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">计费方向</div><div class="ui-desc__value">{{ wizItem?.dir }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">培训地点</div><div class="ui-desc__value">{{ wiz.site }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">负责人</div><div class="ui-desc__value">{{ wiz.owner }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">班期安排</div><div class="ui-desc__value">{{ wiz.classCount }} 个 · 每班 {{ wiz.head }} 人 · 首班 {{ wiz.start }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">讲师</div><div class="ui-desc__value">{{ wizInstr?.name || '—' }}（{{ wizInstr?.type || '—' }}）</div></div>
            </div>
          </div>
        </div>
        <div class="ui-card wiz-card">
          <div class="ui-card__body">
            <div class="wiz-card-title">金额测算</div>
            <div class="ui-desc pv-kv pv-kv--4">
              <div class="ui-desc__item"><div class="ui-desc__label">预计应收（含税）</div><div class="ui-desc__value pv-strong">{{ money(wizCalc.gross) }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">不含税收入</div><div class="ui-desc__value">{{ money(wizCalc.net) }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">成本合计</div><div class="ui-desc__value">{{ money(wizCalc.cost) }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">预计毛利</div><div class="ui-desc__value pv-strong">{{ money(wizCalc.profit) }}</div></div>
            </div>
          </div>
        </div>
        <div class="ui-alert ui-alert--info" style="margin-top: 12px">
          创建后会同时生成：1 个项目、1 条需求明细、{{ wiz.classCount }} 个班期、{{ wizCalc.gross > 0 ? '1 条' : '0 条' }}讲师课酬结算（待结算）。
        </div>
        <p v-if="wizErr" class="ui-field__error" style="margin-top: 8px">{{ wizErr }}</p>
      </template>

      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="createOpen = false">取消</button>
        <template v-if="wiz.step > 1">
          <button type="button" class="ui-btn ui-btn--default" @click="wizPrev">上一步</button>
        </template>
        <button v-if="wiz.step < 3" type="button" class="ui-btn ui-btn--primary" @click="wizNext">下一步</button>
        <button v-else type="button" class="ui-btn ui-btn--primary" @click="wizSubmit">确认创建</button>
      </template>
    </UiModal>

    <UiModal v-model="detailOpen" :title="detail ? `${detail.id} · ${detail.name}` : '项目详情'" size="xl">
      <template v-if="detail">
        <div class="pv-toolbar" style="margin-bottom: 12px">
          <div class="pv-filters">
            <span class="pv-muted-note">项目详情以查看为主；出账在「培训出账」统一处理，本页账单页签只读。</span>
          </div>
          <div class="pv-ops">
            <button v-if="detail.status === '待启动'" type="button" class="ui-btn ui-btn--primary ui-btn--sm" @click="activate(detail)">项目立项</button>
            <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="openClassForm(detail)">＋ 新增班期</button>
            <button v-if="detail.settleId" type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="gotoSettle(detail)">查看账单</button>
            <button v-if="canSettle(detail) || dFin.agg.ready > 0 || dFin.agg.toRed < 0" type="button" class="ui-btn ui-btn--primary ui-btn--sm" @click="gotoSettle(detail)">去出账</button>
          </div>
        </div>
        <div class="ui-tabs" style="margin-bottom: 16px">
          <button
            v-for="t in detailTabs"
            :key="t.key"
            type="button"
            class="ui-tabs__tab"
            :aria-selected="dtab === t.key"
            @click="dtab = t.key"
          >{{ t.label }}</button>
        </div>

        <template v-if="dtab === 'overview'">
          <div v-if="!dPlan" class="ui-alert ui-alert--warning" style="margin-bottom: 12px">
            内部项目：无服务方案、无合同，不向客户收费，只归集成本。
          </div>
          <div v-else-if="dItem && dItem.dir !== '客户付费'" class="ui-alert ui-alert--info" style="margin-bottom: 12px">
            计费方向「{{ dItem.dir }}」：培训成本摊入主服务费，不单独向客户出应收。
          </div>
          <div class="prj-grid">
            <div class="ui-card">
              <div class="ui-card__body">
                <div class="prj-card-title">项目信息</div>
                <div class="ui-desc pv-kv pv-kv--2">
                  <div class="ui-desc__item"><div class="ui-desc__label">服务方案</div><div class="ui-desc__value">{{ dPlan ? `${dPlan.id} · ${dPlan.name}` : '无方案' }}</div></div>
                  <div class="ui-desc__item"><div class="ui-desc__label">关联合同</div><div class="ui-desc__value">{{ detail.contractNo || '无合同' }}</div></div>
                  <div class="ui-desc__item"><div class="ui-desc__label">客户</div><div class="ui-desc__value">{{ detail.customer }}</div></div>
                  <div class="ui-desc__item"><div class="ui-desc__label">业务类型</div><div class="ui-desc__value">{{ detail.bizType }}</div></div>
                  <div class="ui-desc__item"><div class="ui-desc__label">税点 / 账期</div><div class="ui-desc__value">{{ detail.taxRate }}% · {{ detail.payTerm }} 天</div></div>
                  <div class="ui-desc__item"><div class="ui-desc__label">计价方式</div><div class="ui-desc__value">{{ dItem ? `${dItem.dir} · ${dItem.price ? money(dItem.price) + '/人' : '含在服务费'}` : '按成本核算' }}</div></div>
                  <div class="ui-desc__item"><div class="ui-desc__label">课程包</div><div class="ui-desc__value">{{ dItem ? `${dCourse?.name || '—'}（${dItem.hours} 课时）` : '—' }}</div></div>
                  <div class="ui-desc__item"><div class="ui-desc__label">计费方向</div><div class="ui-desc__value">{{ dirOf(detail).label }}</div></div>
                  <div class="ui-desc__item"><div class="ui-desc__label">项目周期</div><div class="ui-desc__value">{{ detail.start }} ~ {{ detail.end }}</div></div>
                  <div class="ui-desc__item"><div class="ui-desc__label">负责人</div><div class="ui-desc__value">{{ detail.owner }}</div></div>
                </div>
                <p v-if="detail.remark" class="pv-muted-note" style="margin-top: 10px">{{ detail.remark }}</p>
                <div class="ui-alert ui-alert--info" style="margin-top: 10px">
                  计费口径取自方案服务项并在排班时锁定；课酬、场地物料只进成本，不参与客户账单金额。
                </div>
              </div>
            </div>
            <div class="ui-card">
              <div class="ui-card__body">
                <div class="prj-card-title">金额构成</div>
                <div class="ui-desc pv-kv pv-kv--2">
                  <div class="ui-desc__item"><div class="ui-desc__label">应收（含税）</div><div class="ui-desc__value pv-strong">{{ money(dFin.gross) }}</div></div>
                  <div class="ui-desc__item"><div class="ui-desc__label">不含税收入</div><div class="ui-desc__value">{{ money(dFin.net) }}</div></div>
                  <div class="ui-desc__item"><div class="ui-desc__label">销项税额</div><div class="ui-desc__value">{{ money(dFin.tax) }}</div></div>
                  <div class="ui-desc__item"><div class="ui-desc__label">讲师 / 机构课酬（税前）</div><div class="ui-desc__value">{{ money(dFin.teach) }}</div></div>
                  <div class="ui-desc__item"><div class="ui-desc__label">场地 / 物料</div><div class="ui-desc__value">{{ money(dFin.extra) }}</div></div>
                  <div class="ui-desc__item"><div class="ui-desc__label">成本合计</div><div class="ui-desc__value">{{ money(dFin.cost) }}</div></div>
                  <div class="ui-desc__item"><div class="ui-desc__label">毛利</div><div class="ui-desc__value pv-strong">{{ money(dFin.profit) }}</div></div>
                </div>
                <div class="prj-sub-title">代扣个税</div>
                <div class="ui-desc pv-kv pv-kv--4">
                  <div class="ui-desc__item"><div class="ui-desc__label">税前合计</div><div class="ui-desc__value">{{ money(dFin.payGross) }}</div></div>
                  <div class="ui-desc__item"><div class="ui-desc__label">代扣个税</div><div class="ui-desc__value">{{ money(dFin.payTax) }}</div></div>
                  <div class="ui-desc__item"><div class="ui-desc__label">实付合计</div><div class="ui-desc__value">{{ money(dFin.payNet) }}</div></div>
                </div>
              </div>
            </div>
          </div>
        </template>

        <template v-else-if="dtab === 'class'">
          <div class="pv-table-wrap pv-table-wrap--fit">
            <table class="ui-table">
              <thead>
                <tr>
                  <th>班期</th><th>课程 / 证书</th><th>起止 / 考核</th><th>讲师</th>
                  <th class="pv-num">报名 / 计划</th><th class="pv-num">结业 / 发证</th>
                  <th>计费方向</th><th class="pv-num">应收</th><th>结算</th><th style="text-align: right">操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="c in dClasses" :key="c.id">
                  <td>
                    <div class="pv-cell">
                      <div class="pv-cell__main pv-strong">{{ c.id }}</div>
                      <div class="pv-cell__sub">{{ c.needId || '未关联需求' }}</div>
                    </div>
                  </td>
                  <td>
                    <div class="pv-cell">
                      <div class="pv-cell__main">{{ courseName(c.courseId) }}</div>
                      <div class="pv-cell__sub">{{ certName(c.courseId) }}</div>
                    </div>
                  </td>
                  <td>
                    <div class="pv-cell">
                      <div class="pv-cell__main">{{ c.start }} ~ {{ c.end }}</div>
                      <div class="pv-cell__sub">考核 {{ c.examDate }} · {{ c.days }} 天</div>
                    </div>
                  </td>
                  <td>{{ instructorName(c.instructorId) }}</td>
                  <td class="pv-num">{{ c.enrolled }} / {{ c.planned }}</td>
                  <td class="pv-num">{{ c.finished }} / {{ c.certIssued }}</td>
                  <td><UiTag :text="c.dir" :type="c.dir === '客户付费' ? 'primary' : 'default'" /></td>
                  <td class="pv-num">{{ c.dir === '客户付费' ? money(c.finished * c.price) : '—' }}</td>
                  <td><UiTag :text="classSettleLabel(c)" :type="tagType(classSettleLabel(c))" /></td>
                  <td>
                    <div class="pv-ops">
                      <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openClassDetail(c)">详情</button>
                      <button v-if="['报名中', '草稿', '延期'].includes(c.status)" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="startClass(c)">开班</button>
                    </div>
                  </td>
                </tr>
                <tr v-if="!dClasses.length"><td colspan="10" class="pv-empty-cell">暂无班期，点右上角「新增班期」</td></tr>
              </tbody>
            </table>
          </div>
        </template>

        <template v-else-if="dtab === 'need'">
          <div class="pv-table-wrap pv-table-wrap--fit">
            <table class="ui-table">
              <thead>
                <tr><th>需求号 / 来源</th><th>培训内容</th><th class="pv-num">需求人数</th><th class="pv-num">已取证</th><th>计费方向</th><th>要求完成</th><th>状态</th><th style="text-align: right">操作</th></tr>
              </thead>
              <tbody>
                <tr v-for="n in dNeeds" :key="n.id">
                  <td>
                    <div class="pv-cell">
                      <div class="pv-cell__main pv-strong">{{ n.id }}</div>
                      <div class="pv-cell__sub">{{ n.source1 }} / {{ n.source2 }}</div>
                    </div>
                  </td>
                  <td>
                    <div class="pv-cell">
                      <div class="pv-cell__main">{{ n.content }}</div>
                      <div class="pv-cell__sub">{{ n.planId ? `${n.planId} · ${n.planItemId}` : '无方案' }}</div>
                    </div>
                  </td>
                  <td class="pv-num">{{ n.headcount }}</td>
                  <td class="pv-num">{{ n.filled }}</td>
                  <td>{{ n.dir }}{{ n.price ? ` · ¥${n.price}/人` : '' }}</td>
                  <td>{{ n.due }}</td>
                  <td><UiTag :text="n.status" :type="tagType(n.status)" /></td>
                  <td>
                    <div class="pv-ops">
                      <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openClassForm(detail, n)">排班期</button>
                      <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openNeedDetail(n)">详情</button>
                    </div>
                  </td>
                </tr>
                <tr v-if="!dNeeds.length"><td colspan="8" class="pv-empty-cell">暂无培训需求</td></tr>
              </tbody>
            </table>
          </div>
        </template>

        <template v-else-if="dtab === 'payroll'">
          <div class="ui-desc pv-kv pv-kv--4" style="margin-bottom: 12px">
            <div class="ui-desc__item"><div class="ui-desc__label">税前课酬</div><div class="ui-desc__value pv-strong">{{ money(dFin.payGross) }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">代扣个税</div><div class="ui-desc__value">{{ money(dFin.payTax) }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">实付合计</div><div class="ui-desc__value">{{ money(dFin.payNet) }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">待付金额</div><div class="ui-desc__value">{{ money(dFin.payDue) }}</div></div>
          </div>
          <div class="ui-alert ui-alert--info" style="margin-bottom: 10px">
            课酬是<b>成本</b>，不参与账单金额。内部员工随工资发放、外部个人代扣劳务报酬、培训机构走对公发票——三账分开，税前金额才进项目成本。
          </div>
          <div class="pv-toolbar" style="margin-bottom: 10px">
            <div></div>
            <button type="button" class="ui-btn ui-btn--primary" @click="openPayrollCreate">＋ 新增结算明细</button>
          </div>
          <div class="pv-table-wrap pv-table-wrap--fit">
            <table class="ui-table">
              <thead>
                <tr><th>人员 / 主体</th><th>主体类型</th><th>课程 / 班期</th><th>课时 × 费率</th><th class="pv-num">税前</th><th class="pv-num">代扣个税</th><th class="pv-num">实付</th><th>状态</th><th style="text-align: right">操作</th></tr>
              </thead>
              <tbody>
                <tr v-for="x in dPayrolls" :key="x.id">
                  <td>
                    <div class="pv-cell">
                      <div class="pv-cell__main pv-strong">{{ x.personName }}</div>
                      <div class="pv-cell__sub">{{ x.id }}</div>
                    </div>
                  </td>
                  <td>{{ x.subject }}</td>
                  <td>
                    <div class="pv-cell">
                      <div class="pv-cell__main">{{ x.courseName }}</div>
                      <div class="pv-cell__sub">{{ x.classId || '—' }}</div>
                    </div>
                  </td>
                  <td>{{ x.hours }} × {{ money(x.rate) }}</td>
                  <td class="pv-num">{{ money(x.gross) }}</td>
                  <td class="pv-num">{{ money(x.tax) }}</td>
                  <td class="pv-num">{{ money(x.net) }}</td>
                  <td><UiTag :text="x.status" :type="tagType(x.status)" /></td>
                  <td>
                    <div class="pv-ops">
                      <button v-if="x.status === '待班期结课'" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="confirmPay(x)">确认</button>
                      <button v-if="['待结算', '待支付'].includes(x.status)" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="payPay(x)">支付</button>
                      <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openPayrollDetail(x)">查看</button>
                    </div>
                  </td>
                </tr>
                <tr v-if="!dPayrolls.length"><td colspan="9" class="pv-empty-cell">暂无人员结算明细</td></tr>
              </tbody>
            </table>
          </div>
        </template>

        <template v-else>
          <div class="ui-alert ui-alert--info" style="margin-bottom: 12px">
            项目账单只读：应收按「计费事件」归集，不按合同额或计划人数预估；出账、推送、撤回统一在「培训出账」处理。
          </div>
          <div class="ui-desc pv-kv pv-kv--2" style="margin-bottom: 12px">
            <div class="ui-desc__item"><div class="ui-desc__label">应收合计（含税）</div><div class="ui-desc__value pv-strong">{{ money(dFin.agg.ar) }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">已出账（已推送 / 已入账单）</div><div class="ui-desc__value">{{ money(dFin.agg.pushed) }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">待出账（已结课未出单 / 已生成未推送）</div><div class="ui-desc__value">{{ money(dFin.agg.ready) }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">未触达（预估，未结课）</div><div class="ui-desc__value">{{ money(dFin.agg.untouched) }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">待红冲（原单已开票）</div><div class="ui-desc__value">{{ signed(dFin.agg.toRed) }}</div></div>
          </div>
          <div class="prj-sub-title">计费事件</div>
          <div class="pv-table-wrap pv-table-wrap--fit">
            <table class="ui-table">
              <thead>
                <tr><th>事件 / 类型</th><th>课程 / 班期</th><th>账期</th><th class="pv-num">人数</th><th class="pv-num">金额</th><th class="pv-num">税额</th><th>状态</th></tr>
              </thead>
              <tbody>
                <tr v-for="e in evPageRows" :key="e.id">
                  <td>
                    <div class="pv-cell">
                      <div class="pv-cell__main pv-strong">{{ e.id }}</div>
                      <div class="pv-cell__sub">{{ e.type }}</div>
                    </div>
                  </td>
                  <td>
                    <div class="pv-cell">
                      <div class="pv-cell__main">{{ e.course }}</div>
                      <div class="pv-cell__sub">{{ e.classId || '—' }} · {{ e.date || '未结课' }}</div>
                    </div>
                  </td>
                  <td>{{ e.period || '—' }}</td>
                  <td class="pv-num">{{ e.qty }}</td>
                  <td class="pv-num" :style="e.amount < 0 ? 'color:#cf1322' : ''">{{ signed(e.amount) }}</td>
                  <td class="pv-num">{{ signed(e.tax) }}</td>
                  <td><UiTag :text="e.status" :type="tagType(e.status)" /></td>
                </tr>
                <tr v-if="!dEvents.length"><td colspan="7" class="pv-empty-cell">暂无计费事件，班期结课后自动生成</td></tr>
              </tbody>
            </table>
          </div>
          <div v-if="dEvents.length > evSize" class="prj-pager">
            <button type="button" class="ui-btn ui-btn--default ui-btn--sm" :disabled="evPage <= 1" @click="evPage--">上一页</button>
            <span class="pv-muted-note">第 {{ evPage }} / {{ evPages }} 页</span>
            <button type="button" class="ui-btn ui-btn--default ui-btn--sm" :disabled="evPage >= evPages" @click="evPage++">下一页</button>
          </div>

          <div class="prj-sub-title">结算单</div>
          <div class="pv-table-wrap pv-table-wrap--fit">
            <table class="ui-table">
              <thead>
                <tr><th>结算单</th><th>账期</th><th>类型</th><th class="pv-num">金额（含税）</th><th class="pv-num">税额</th><th>状态</th><th>账单号</th><th style="text-align: right">操作</th></tr>
              </thead>
              <tbody>
                <tr v-for="s in dSettles" :key="s.id">
                  <td class="pv-strong">{{ s.id }}<div v-if="s.redOf" class="pv-cell__sub">冲 {{ s.redOf }}</div></td>
                  <td>{{ s.period }}</td>
                  <td><UiTag :text="s.kind" :type="s.kind === '红字' ? 'danger' : 'default'" /></td>
                  <td class="pv-num" :style="settleAmount(s) < 0 ? 'color:#cf1322' : ''">{{ signed(settleAmount(s)) }}</td>
                  <td class="pv-num">{{ signed(settleTax(s)) }}</td>
                  <td><UiTag :text="s.status" :type="tagType(s.status)" /></td>
                  <td>{{ s.billId || '—' }}</td>
                  <td><button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openSettleDetail(s)">明细</button></td>
                </tr>
                <tr v-if="!dSettles.length"><td colspan="8" class="pv-empty-cell">尚未生成结算单</td></tr>
              </tbody>
            </table>
          </div>
          <div class="prj-sub-title">成本</div>
          <div class="ui-desc pv-kv pv-kv--4">
            <div class="ui-desc__item"><div class="ui-desc__label">讲师 / 机构课酬（税前）</div><div class="ui-desc__value">{{ money(dFin.teach) }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">场地 / 物料</div><div class="ui-desc__value">{{ money(dFin.extra) }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">成本合计</div><div class="ui-desc__value pv-strong">{{ money(dFin.cost) }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">项目毛利</div><div class="ui-desc__value pv-strong">{{ money(dFin.profit) }}</div></div>
          </div>
          <div style="margin-top: 12px">
            <button v-if="dFin.agg.ready > 0 || dFin.agg.toRed < 0" type="button" class="ui-btn ui-btn--primary" @click="gotoSettle(detail)">去出账</button>
          </div>
        </template>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="detailOpen = false">返回项目列表</button>
      </template>
    </UiModal>

    <UiModal v-model="classOpen" title="新建班期" size="lg">
      <div class="pv-form-grid">
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">归属项目</span>
          <select v-model="classForm.projectId" class="ui-select">
            <option v-for="p in store.projects" :key="p.id" :value="p.id">{{ p.id }} · {{ p.name }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">课程</span>
          <select v-model="classForm.courseId" class="ui-select">
            <option v-for="c in store.courses" :key="c.id" :value="c.id">{{ c.name }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">开始日期</span>
          <input v-model="classForm.start" type="date" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">结束日期</span>
          <input v-model="classForm.end" type="date" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">讲师</span>
          <select v-model="classForm.instructorId" class="ui-select">
            <option v-for="i in store.instructors" :key="i.id" :value="i.id">{{ i.name }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">计划人数</span>
          <input v-model.number="classForm.planned" type="number" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">培训地点</span>
          <input v-model="classForm.site" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">计费方向</span>
          <select v-model="classForm.dir" class="ui-select">
            <option value="客户付费">客户付费</option>
            <option value="含在服务费">含在服务费</option>
          </select>
        </label>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="classOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitClass">创建班期</button>
      </template>
    </UiModal>

    <UiModal v-model="needOpen" :title="need ? `需求 ${need.id}` : '需求详情'" size="lg">
      <div v-if="need" class="ui-desc pv-kv pv-kv--2">
        <div class="ui-desc__item"><div class="ui-desc__label">来源</div><div class="ui-desc__value">{{ need.source1 }} / {{ need.source2 }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">所属项目</div><div class="ui-desc__value">{{ need.projectId || '未挂项目' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">客户 / 点位</div><div class="ui-desc__value">{{ need.client || '本公司' }}<br />{{ need.site }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">培训内容</div><div class="ui-desc__value">{{ need.content }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">人数 / 已取证</div><div class="ui-desc__value">{{ need.headcount }} 人 / 已取 {{ need.filled }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">要求完成</div><div class="ui-desc__value">{{ need.due }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">计费方向</div><div class="ui-desc__value">{{ need.dir }}{{ need.price ? ` · 客户 ${money(need.price)}/人` : '' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">价格快照</div><div class="ui-desc__value">{{ need.priceSnapshot || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value"><UiTag :text="need.status" :type="tagType(need.status)" /></div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">已排班期</div><div class="ui-desc__value">{{ (need.classIds || []).join('、') || '—' }}</div></div>
      </div>
      <div v-if="need && need.source2" class="ui-alert ui-alert--info" style="margin-top: 12px">
        客户来源的计费方向有「客户付费」（单独开培训服务费发票）与「含在服务费」（成本摊进主服务费，不单独收费）两种；方向取自方案服务项，排班时锁定。
      </div>
      <template #footer><button type="button" class="ui-btn ui-btn--default" @click="needOpen = false">关闭</button></template>
    </UiModal>

    <UiModal v-model="classDetailOpen" :title="cls ? `班期 ${cls.id}` : '班期详情'" size="xl">
      <template v-if="cls">
        <div class="ui-desc pv-kv pv-kv--4" style="margin-bottom: 16px">
          <div class="ui-desc__item"><div class="ui-desc__label">课程 / 证书</div><div class="ui-desc__value">{{ courseName(cls.courseId) }} · {{ certName(cls.courseId) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">客户 / 点位</div><div class="ui-desc__value">{{ cls.client }}<br />{{ cls.site }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">起止 / 考核</div><div class="ui-desc__value">{{ cls.start }} ~ {{ cls.end }}<br />考核 {{ cls.examDate }} · {{ cls.days }} 天</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">讲师 / 状态</div><div class="ui-desc__value">{{ instructorName(cls.instructorId) }} · {{ cls.status }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">报名 / 计划 / 最小</div><div class="ui-desc__value">{{ cls.enrolled }} / {{ cls.planned }} / {{ cls.min }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">结业 / 发证</div><div class="ui-desc__value">{{ cls.finished }} / {{ cls.certIssued }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">计费方向</div><div class="ui-desc__value">{{ cls.dir === '客户付费' ? `客户付费 ¥${cls.price}/人` : cls.dir }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">客户对接人</div><div class="ui-desc__value">{{ cls.contact || '—' }}</div></div>
        </div>
        <div class="ui-alert ui-alert--info" style="margin-bottom: 10px">
          学员名单、签到登记、成绩发证与结课请在「班期管理」中操作；本页展示班期与学员概况。
        </div>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead><tr><th>姓名</th><th>来源</th><th>签到方式</th><th>考核结论</th><th>证书</th><th>状态</th></tr></thead>
            <tbody>
              <tr v-for="e in store.enrollsOfClass(cls.id)" :key="e.id">
                <td>{{ e.name }}</td>
                <td>{{ e.source }}</td>
                <td>{{ e.signMethod || '—' }}</td>
                <td>{{ e.conclusion || '—' }}</td>
                <td>{{ e.certNo || '—' }}</td>
                <td><UiTag :text="e.status" :type="tagType(e.status)" /></td>
              </tr>
              <tr v-if="!store.enrollsOfClass(cls.id).length"><td colspan="6" class="pv-empty-cell">暂无在册学员</td></tr>
            </tbody>
          </table>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="gotoClasses">进入班期管理</button>
        <button type="button" class="ui-btn ui-btn--default" @click="classDetailOpen = false">关闭</button>
      </template>
    </UiModal>

    <UiModal v-model="payrollOpen" title="新增结算明细" size="lg">
      <div class="pv-form-grid">
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">人员姓名 / 机构</span>
          <input v-model="payForm.personName" class="ui-input" placeholder="如：王敏" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">主体类型</span>
          <select v-model="payForm.subject" class="ui-select">
            <option>外部个人</option><option>内部员工</option><option>培训机构</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">角色</span>
          <select v-model="payForm.role" class="ui-select">
            <option>讲师</option><option>助教</option><option>机构</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">课程</span>
          <input v-model="payForm.courseName" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">关联班期</span>
          <select v-model="payForm.classId" class="ui-select">
            <option value="">不关联班期</option>
            <option v-for="c in dClasses" :key="c.id" :value="c.id">{{ c.id }} · {{ courseName(c.courseId) }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">课时</span>
          <input v-model.number="payForm.hours" type="number" min="0" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">费率（元/课时，税前）</span>
          <input v-model.number="payForm.rate" type="number" min="0" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">税前金额</span>
          <input :value="payGross" class="ui-input" readonly />
        </label>
      </div>
      <div class="ui-alert ui-alert--info" style="margin-top: 12px">
        外部个人按劳务报酬预扣个税；内部员工并入工资薪金、不在此扣税；培训机构走对公发票。税前金额计入项目成本。
      </div>
      <p v-if="payErr" class="ui-field__error" style="margin-top: 8px">{{ payErr }}</p>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="payrollOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitPayroll">保存</button>
      </template>
    </UiModal>

    <UiModal v-model="payrollDetailOpen" :title="payrollDetail ? `结算明细 ${payrollDetail.id}` : '结算明细'" size="lg">
      <div v-if="payrollDetail" class="ui-desc pv-kv pv-kv--2">
        <div class="ui-desc__item"><div class="ui-desc__label">人员 / 主体</div><div class="ui-desc__value">{{ payrollDetail.personName }} · {{ payrollDetail.subject }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">角色</div><div class="ui-desc__value">{{ payrollDetail.role }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">课程 / 班期</div><div class="ui-desc__value">{{ payrollDetail.courseName }} · {{ payrollDetail.classId || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">课时 × 费率</div><div class="ui-desc__value">{{ payrollDetail.hours }} × {{ money(payrollDetail.rate) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">税前</div><div class="ui-desc__value">{{ money(payrollDetail.gross) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">个税口径</div><div class="ui-desc__value">{{ payrollDetail.taxType }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">代扣个税</div><div class="ui-desc__value">{{ money(payrollDetail.tax) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">实付</div><div class="ui-desc__value pv-strong">{{ money(payrollDetail.net) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value"><UiTag :text="payrollDetail.status" :type="tagType(payrollDetail.status)" /></div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">支付日期 / 渠道</div><div class="ui-desc__value">{{ payrollDetail.paidAt || '—' }} · {{ payrollDetail.payChannel || '—' }}</div></div>
      </div>
      <template #footer><button type="button" class="ui-btn ui-btn--default" @click="payrollDetailOpen = false">关闭</button></template>
    </UiModal>

    <UiModal v-model="settleDetailOpen" :title="settleDetail ? `结算单 ${settleDetail.id}` : '结算单明细'" size="lg">
      <template v-if="settleDetail">
        <div class="ui-desc pv-kv pv-kv--4" style="margin-bottom: 12px">
          <div class="ui-desc__item"><div class="ui-desc__label">账期</div><div class="ui-desc__value">{{ settleDetail.period }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">类型</div><div class="ui-desc__value">{{ settleDetail.kind }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value"><UiTag :text="settleDetail.status" :type="tagType(settleDetail.status)" /></div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">账单号 / 发票</div><div class="ui-desc__value">{{ settleDetail.billId || '—' }}{{ settleDetail.invoiceNo ? ` / ${settleDetail.invoiceNo}` : '' }}</div></div>
        </div>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead><tr><th>事件 / 类型</th><th>课程 / 班期</th><th class="pv-num">人数</th><th class="pv-num">金额</th><th class="pv-num">税额</th><th>状态</th></tr></thead>
            <tbody>
              <tr v-for="e in store.eventsOfSettle(settleDetail.id)" :key="e.id">
                <td>{{ e.id }} · {{ e.type }}</td>
                <td>{{ e.course }} · {{ e.classId || '—' }}</td>
                <td class="pv-num">{{ e.qty }}</td>
                <td class="pv-num">{{ signed(e.amount) }}</td>
                <td class="pv-num">{{ signed(e.tax) }}</td>
                <td><UiTag :text="e.status" :type="tagType(e.status)" /></td>
              </tr>
            </tbody>
          </table>
        </div>
        <p class="pv-muted-note" style="margin-top: 8px">单据推送、撤回、红冲与发票登记请在「培训出账 · 结算单台账」操作。</p>
      </template>
      <template #footer><button type="button" class="ui-btn ui-btn--default" @click="settleDetailOpen = false">关闭</button></template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import StatStrip from '../components/StatStrip.vue'
import { useTrainingStore } from '@/stores/training'
import { tagType, money, signed, eventAgg, todayStr } from '../status'
import { toastOk, toastWarn } from '@/utils/toast'

const store = useTrainingStore()
const router = useRouter()

const STATUS = ['待启动', '执行中', '待结算', '已结算', '已关闭']
const BIZ_TYPES = ['培训服务', '劳务派遣', '外包服务', '内部培训']
const OWNERS = ['李静', '王强', '赵敏', '陈蓉', '陈静']
const WIZ_STEPS = ['选服务方案', '排课程与班期', '确认生成']
const EXTRA_COST = { 'TP-2026-021': 5600, 'TP-2026-020': 2000, 'TP-2026-022': 3200, 'TP-2026-018': 1200, 'TP-2026-023': 3200 }

const filters = reactive({ status: '', customer: '', biz: '', kw: '' })
const applied = reactive({ status: '', customer: '', biz: '', kw: '' })
const page = ref(1)
const size = ref(10)

const customers = computed(() => [...new Set(store.projects.map((p) => p.customer))])

const filtered = computed(() => {
  let list = store.projects.slice()
  if (applied.status) list = list.filter((p) => p.status === applied.status)
  if (applied.customer) list = list.filter((p) => p.customer === applied.customer)
  if (applied.biz) list = list.filter((p) => p.bizType === applied.biz)
  if (applied.kw) {
    const k = applied.kw.toLowerCase()
    list = list.filter((p) => `${p.id} ${p.name} ${p.customer} ${p.contractNo || ''} ${p.owner}`.toLowerCase().includes(k))
  }
  return list
})
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

function apply() {
  Object.assign(applied, filters)
  page.value = 1
}
function reset() {
  Object.assign(filters, { status: '', customer: '', biz: '', kw: '' })
  apply()
}

function planOf(p) {
  return store.planById(p.planId)
}
function classCount(p) {
  return store.classesOfProject(p.id).length
}
function courseName(id) {
  return store.courseById(id)?.name || '—'
}
function certName(courseId) {
  const c = store.courseById(courseId)
  return c ? (store.certifyType(c.certCode)?.name || '—') : '—'
}
function instructorName(id) {
  return store.instructorById(id)?.name || '—'
}
function settleOf(p) {
  return store.settleById(p.settleId) || { status: '—', billId: '' }
}
function canSettle(p) {
  if (p.settleId) return false
  if (['待启动', '已关闭'].includes(p.status)) return false
  return store.classesOfProject(p.id).some((c) => c.status === '已完成')
}
function fin(p) {
  const events = store.events.filter((e) => e.projectId === p.id)
  const agg = eventAgg(events)
  const billable = events.some((e) => e.amount !== 0) || p.bizType !== '内部培训'
  const gross = agg.ar
  const payrollCost = store.payrolls.filter((x) => x.projectId === p.id).reduce((s, x) => s + (x.gross || 0), 0)
  const cost = payrollCost + (EXTRA_COST[p.id] || 0)
  const netRev = p.bizType === '内部培训' ? 0 : Math.round((gross - agg.tax) * 100) / 100
  const profit = netRev - cost
  return {
    billable,
    gross,
    cost,
    profit,
    sub: gross ? `${store.classesOfProject(p.id).reduce((s, c) => s + c.finished, 0)} 人结业` : '预估待结课'
  }
}
function dirOf(p) {
  const classes = store.classesOfProject(p.id)
  const dirs = [...new Set(classes.map((c) => c.dir))]
  if (dirs.length > 1) return { label: '多课程包 · 多口径', type: 'warning' }
  const dir = dirs[0] || (p.bizType === '内部培训' ? '含在服务费' : '客户付费')
  return { label: dir, type: dir === '客户付费' ? 'primary' : 'default' }
}

const statItems = computed(() => {
  const running = store.projects.filter((p) => p.status === '执行中').length
  const pending = store.projects.filter((p) => canSettle(p)).length
  const billable = store.projects.filter((p) => fin(p).billable && fin(p).gross > 0)
  const grossAll = billable.reduce((s, p) => s + fin(p).gross, 0)
  const costAll = billable.reduce((s, p) => s + fin(p).cost, 0)
  const profitAll = billable.reduce((s, p) => s + fin(p).profit, 0)
  return [
    { label: '执行中项目', value: `${running}<span style="font-size:12px;font-weight:400"> 个</span>`, tone: 'primary' },
    { label: '待结算', value: `${pending}<span style="font-size:12px;font-weight:400"> 个</span>`, tone: pending ? 'warn' : '' },
    { label: '应收合计（含税）', value: money(grossAll) },
    { label: '成本 / 毛利', value: `${money(costAll)} / ${money(profitAll)}` }
  ]
})

/* ---------- 3 步向导 ---------- */
const createOpen = ref(false)
const wizErr = ref('')
const wiz = reactive({
  step: 1, planId: '', itemId: '', name: '', head: 30, classCount: 1, days: 2,
  start: todayStr(), instructorId: '', site: '', owner: '李静'
})
const wizPlan = computed(() => store.planById(wiz.planId))
const wizItem = computed(() => wizPlan.value?.items?.find((it) => it.id === wiz.itemId) || null)
const wizCourse = computed(() => (wizItem.value ? store.courseById(wizItem.value.courseId) : null))
const wizCert = computed(() => (wizCourse.value ? store.certifyType(wizCourse.value.certCode) : null))
const wizInstructors = computed(() => (wizCourse.value ? store.instructors.filter((i) => (i.courses || []).includes(wizCourse.value.id)) : []))
const wizInstr = computed(() => store.instructorById(wiz.instructorId))
const wizCalc = computed(() => {
  const it = wizItem.value
  const co = wizCourse.value
  const ins = wizInstr.value
  const plan = wizPlan.value
  const head = Number(wiz.head) || 0
  const classCount = Number(wiz.classCount) || 0
  const days = Number(wiz.days) || 0
  const rate = (plan?.taxRate ?? 6) / 100
  const gross = it && it.dir === '客户付费' ? Math.round(head * (Number(it.price) || 0) * classCount) : 0
  const net = Math.round((gross / (1 + rate)) * 100) / 100
  const teach = Math.round((co ? co.hours : 0) * (ins ? ins.rate : 0) * classCount * 100) / 100
  const site = days * 600 * classCount
  const mat = head * 40 * classCount
  const cost = teach + site + mat
  return { gross, net, teach, siteMat: site + mat, cost, profit: Math.round((net - cost) * 100) / 100 }
})

function shortCustomer(name) {
  return String(name || '').replace(/(股份有限公司|有限责任公司|有限公司|集团)$/g, '')
}
function syncItem() {
  const plan = wizPlan.value
  const it = wizItem.value
  if (plan) wiz.owner = plan.owner || wiz.owner
  if (it) {
    const co = store.courseById(it.courseId)
    const year = new Date().getFullYear()
    wiz.name = `${shortCustomer(plan.customer)} · ${it.name} ${year}`
    wiz.days = 2
    const pool = store.instructors.filter((i) => (i.courses || []).includes(it.courseId))
    wiz.instructorId = pool.length ? pool[0].id : ''
    if (!wiz.site && co) wiz.site = ''
  }
}
function onPlanChange() {
  const plan = wizPlan.value
  wiz.itemId = plan?.items?.[0]?.id || ''
  syncItem()
}
function openCreate() {
  Object.assign(wiz, {
    step: 1, planId: store.plans[0]?.id || '', itemId: '', name: '',
    head: 30, classCount: 1, days: 2, start: todayStr(), instructorId: '', site: '', owner: '李静'
  })
  const plan = store.plans[0]
  if (plan) {
    wiz.owner = plan.owner || '李静'
    wiz.itemId = plan.items?.[0]?.id || ''
    syncItem()
  }
  wizErr.value = ''
  createOpen.value = true
}
function wizNext() {
  wizErr.value = ''
  if (wiz.step === 1) {
    if (!wiz.planId) { wizErr.value = '请选择服务方案'; return }
    if (!wiz.itemId) { wizErr.value = '请选择培训服务项'; return }
    if (!wiz.name.trim()) { wizErr.value = '请填写项目名称'; return }
    wiz.step = 2
    return
  }
  if (wiz.step === 2) {
    if (!(Number(wiz.head) > 0)) { wizErr.value = '每班人数必须大于 0'; return }
    if (!(Number(wiz.classCount) > 0)) { wizErr.value = '班期数量必须大于 0'; return }
    if (!(Number(wiz.days) > 0)) { wizErr.value = '每班天数必须大于 0'; return }
    if (!wiz.start) { wizErr.value = '请选择首班开始日期'; return }
    if (!wizInstructors.value.length) { wizErr.value = '该课程暂无讲师，请先维护讲师库'; return }
    if (!wiz.instructorId) { wizErr.value = '请选择讲师'; return }
    if (!wiz.site.trim()) { wizErr.value = '请填写培训地点'; return }
    wiz.step = 3
  }
}
function wizPrev() {
  wizErr.value = ''
  if (wiz.step > 1) wiz.step -= 1
}
function wizSubmit() {
  wizErr.value = ''
  if (!wiz.planId || !wizItem.value || !wiz.name.trim() || !wiz.instructorId || !wiz.site.trim()) {
    wizErr.value = '请补全项目信息'
    return
  }
  const id = store.createProjectWizard({
    planId: wiz.planId,
    planItemId: wizItem.value.id,
    name: wiz.name.trim(),
    head: Number(wiz.head),
    classCount: Number(wiz.classCount),
    days: Number(wiz.days),
    start: wiz.start,
    instructorId: wiz.instructorId,
    site: wiz.site.trim(),
    owner: wiz.owner
  })
  if (!id) { wizErr.value = '创建失败，请检查服务方案与服务项'; return }
  createOpen.value = false
  page.value = 1
  toastOk(`项目 ${id} 已创建：${wiz.classCount} 个班期、1 条需求`)
  openDetail(store.projectById(id))
}
function activate(p) {
  store.activateProject(p.id)
  toastOk('项目已立项')
}
function exportData() {
  toastOk('导出任务已生成')
}

/* ---------- 项目详情 ---------- */
const detailOpen = ref(false)
const detailId = ref('')
const detail = computed(() => (detailId.value ? store.projectById(detailId.value) : null))
const dtab = ref('overview')
const detailTabs = computed(() => {
  if (!detail.value) return []
  return [
    { key: 'overview', label: '概览' },
    { key: 'class', label: `班期 ${dClasses.value.length}` },
    { key: 'need', label: `需求 ${dNeeds.value.length}` },
    { key: 'payroll', label: `人员结算 ${dPayrolls.value.length}` },
    { key: 'bill', label: '项目账单' }
  ]
})
const dPlan = computed(() => (detail.value ? store.planById(detail.value.planId) : null))
const dItem = computed(() => {
  if (!detail.value || !dPlan.value) return null
  return (dPlan.value.items || []).find((it) => it.id === (detail.value.planItemId || '')) || null
})
const dCourse = computed(() => (dItem.value ? store.courseById(dItem.value.courseId) : null))
const dClasses = computed(() => (detail.value ? store.classesOfProject(detail.value.id) : []))
const dNeeds = computed(() => (detail.value ? store.needsOfProject(detail.value.id) : []))
const dPayrolls = computed(() => (detail.value ? store.payrollsOfProject(detail.value.id) : []))
const dEvents = computed(() => (detail.value ? store.eventsOfProject(detail.value.id) : []))
const dSettles = computed(() => (detail.value ? store.allSettlesOfProject(detail.value.id) : []))

const evPage = ref(1)
const evSize = 8
const evPages = computed(() => Math.max(1, Math.ceil(dEvents.value.length / evSize)))
const evPageRows = computed(() => {
  const p = Math.min(evPage.value, evPages.value)
  return dEvents.value.slice((p - 1) * evSize, p * evSize)
})

const dFin = computed(() => {
  const p = detail.value
  const agg = eventAgg(dEvents.value)
  const payGross = dPayrolls.value.reduce((s, x) => s + (Number(x.gross) || 0), 0)
  const payTax = dPayrolls.value.reduce((s, x) => s + (Number(x.tax) || 0), 0)
  const payNet = dPayrolls.value.reduce((s, x) => s + (Number(x.net) || 0), 0)
  const payDue = dPayrolls.value.filter((x) => x.status !== '已支付').reduce((s, x) => s + (Number(x.net) || 0), 0)
  const extra = p ? (EXTRA_COST[p.id] || 0) : 0
  const teach = payGross
  const cost = teach + extra
  const net = Math.round((agg.ar - agg.tax) * 100) / 100
  const profit = net - cost
  return {
    agg, payGross, payTax, payNet, payDue, extra, teach, cost, net,
    tax: agg.tax, gross: agg.ar, profit: p && p.bizType === '内部培训' ? -cost : profit
  }
})

function openDetail(p) {
  if (!p) return
  detailId.value = p.id
  dtab.value = 'overview'
  evPage.value = 1
  detailOpen.value = true
}
function classSettleLabel(c) {
  const st = detail.value ? store.settleOfProject(detail.value.id) : null
  if (st && ['已推送', '已入账单'].includes(st.status)) return '已结算'
  if (c.finished > 0 || c.status === '已完成') return '待结算'
  return c.status
}
function startClass(c) {
  if (c.enrolled < c.min) {
    toastWarn(`当前报名 ${c.enrolled} 人，低于最小开班人数 ${c.min} 人，请延期或并班`)
    return
  }
  store.startClass(c.id)
  toastOk(`班期 ${c.id} 已开班`)
}
function openNeedDetail(n) {
  need.value = n
  needOpen.value = true
}
function settleAmount(s) {
  return Math.round(store.eventsOfSettle(s.id).reduce((a, e) => a + (Number(e.amount) || 0), 0) * 100) / 100
}
function settleTax(s) {
  return Math.round(store.eventsOfSettle(s.id).reduce((a, e) => a + (Number(e.tax) || 0), 0) * 100) / 100
}
const settleDetailOpen = ref(false)
const settleDetail = ref(null)
function openSettleDetail(s) {
  settleDetail.value = s
  settleDetailOpen.value = true
}

function gotoSettle(p) {
  detailOpen.value = false
  router.push({ name: 'module-page', params: { module: 'training', page: '培训出账' } })
}
function gotoClasses() {
  classDetailOpen.value = false
  detailOpen.value = false
  router.push({ name: 'module-page', params: { module: 'training', page: '班期管理' } })
}

/* ---------- 排班 ---------- */
const classOpen = ref(false)
const classForm = reactive({ projectId: '', courseId: '', needId: '', start: todayStr(), end: todayStr(), instructorId: 'I01', planned: 30, site: '', dir: '客户付费' })
function openClassForm(p, needRow = null) {
  const plan = store.planById(p.planId)
  const item = needRow && needRow.planItemId
    ? (plan?.items || []).find((i) => i.id === needRow.planItemId)
    : plan?.items?.find((i) => i.id === p.planItemId)
  const courseId = item?.courseId || 'C01'
  const pool = store.instructors.filter((i) => (i.courses || []).includes(courseId))
  Object.assign(classForm, {
    projectId: p.id,
    courseId,
    needId: needRow ? needRow.id : '',
    start: needRow?.due || p.start || todayStr(),
    end: needRow?.due || p.end || todayStr(),
    instructorId: pool[0]?.id || 'I01',
    planned: needRow ? Math.min(needRow.headcount, 50) || 30 : 30,
    site: needRow?.site || p.site || '',
    dir: needRow?.dir || item?.dir || (p.bizType === '内部培训' ? '含在服务费' : '客户付费')
  })
  classOpen.value = true
}
function submitClass() {
  const p = store.projectById(classForm.projectId)
  const course = store.courseById(classForm.courseId)
  const item = p ? (store.planById(p.planId)?.items || []).find((i) => i.id === p.planItemId) : null
  store.addClass({
    ...classForm,
    client: p ? p.customer : '',
    planItemId: p?.planItemId || '',
    status: '报名中',
    price: classForm.dir === '客户付费' ? (item?.price || course?.price || 0) : 0
  })
  classOpen.value = false
  toastOk('班期已创建')
}

/* ---------- 需求详情 / 班期详情 ---------- */
const needOpen = ref(false)
const need = ref(null)
const classDetailOpen = ref(false)
const cls = ref(null)
function openClassDetail(c) {
  cls.value = c
  classDetailOpen.value = true
}

/* ---------- 人员结算 ---------- */
const payrollOpen = ref(false)
const payErr = ref('')
const payForm = reactive({ personName: '', subject: '外部个人', role: '讲师', courseName: '', classId: '', hours: 6, rate: 600 })
const payGross = computed(() => Math.round((Number(payForm.hours) || 0) * (Number(payForm.rate) || 0) * 100) / 100)
function calcIit(gross) {
  const g = Number(gross) || 0
  if (g <= 800) return 0
  const taxable = g <= 4000 ? g - 800 : Math.round(g * 0.8 * 100) / 100
  let tax
  if (taxable <= 20000) tax = taxable * 0.2
  else if (taxable <= 50000) tax = taxable * 0.3 - 2000
  else tax = taxable * 0.4 - 7000
  return Math.round(Math.max(0, tax) * 100) / 100
}
function openPayrollCreate() {
  const c0 = dClasses.value[0]
  Object.assign(payForm, {
    personName: '', subject: '外部个人', role: '讲师',
    courseName: c0 ? courseName(c0.courseId) : '', classId: c0?.id || '', hours: 6, rate: 600
  })
  payErr.value = ''
  payrollOpen.value = true
}
function submitPayroll() {
  payErr.value = ''
  if (!payForm.personName.trim()) { payErr.value = '请填写人员姓名或机构名称'; return }
  if (!(payGross.value > 0)) { payErr.value = '税前金额必须大于 0'; return }
  const gross = payGross.value
  const tax = payForm.subject === '外部个人' ? calcIit(gross) : 0
  store.addPayroll({
    projectId: detailId.value,
    classId: payForm.classId,
    personName: payForm.personName.trim(),
    role: payForm.role,
    subject: payForm.subject,
    courseName: payForm.courseName || (payForm.classId ? courseName(store.classById(payForm.classId)?.courseId) : '—'),
    hours: Number(payForm.hours) || 0,
    rate: Number(payForm.rate) || 0,
    gross,
    tax,
    net: Math.round((gross - tax) * 100) / 100,
    status: '待结算'
  })
  payrollOpen.value = false
  toastOk('结算明细已新增')
}
function confirmPay(x) {
  store.updatePayroll(x.id, { status: '待结算' })
  toastOk(`${x.personName} 的结算明细已确认`)
}
function payPay(x) {
  store.payPayroll(x.id)
  toastOk(`${x.personName} 的课酬已支付`)
}
const payrollDetailOpen = ref(false)
const payrollDetail = ref(null)
function openPayrollDetail(x) {
  payrollDetail.value = x
  payrollDetailOpen.value = true
}
</script>

<style scoped>
.wiz-steps { display: flex; gap: 8px; margin-bottom: 18px; flex-wrap: wrap; }
.wiz-step {
  flex: 1; min-width: 150px; display: flex; align-items: center; gap: 8px;
  padding: 8px 12px; border-radius: 8px; background: #fafafa; color: #8c8c8c; font-size: 13px;
}
.wiz-step__no {
  width: 22px; height: 22px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center;
  background: #e8e8e8; color: #595959; font-size: 12px; font-weight: 600;
}
.wiz-step.is-on { background: #e6f4ff; color: #1677ff; font-weight: 600; }
.wiz-step.is-on .wiz-step__no { background: #1677ff; color: #fff; }
.wiz-step.is-done { color: #389e0d; background: #f6ffed; }
.wiz-step.is-done .wiz-step__no { background: #52c41a; color: #fff; }
.wiz-card { margin-top: 12px; }
.wiz-card-title, .prj-card-title { font-size: 14px; font-weight: 600; margin-bottom: 10px; }
.prj-sub-title { font-size: 13px; font-weight: 600; margin: 14px 0 8px; }
.prj-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.prj-pager { display: flex; align-items: center; justify-content: flex-end; gap: 8px; margin-top: 8px; }
@media (max-width: 900px) { .prj-grid { grid-template-columns: 1fr; } }
</style>
