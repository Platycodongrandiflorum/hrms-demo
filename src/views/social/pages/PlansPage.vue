<template>
  <div>
    <PageHead title="社保方案">
      <template v-if="view === 'plans'">
        <button type="button" class="ui-btn ui-btn--default" @click="exportPlans">导出方案</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="openCreate">+ 新增社保方案</button>
      </template>
      <template v-else-if="view === 'cities'">
        <button type="button" class="ui-btn ui-btn--default" @click="view = 'plans'">返回社保方案</button>
        <button type="button" class="ui-btn ui-btn--default" @click="exportCities">导出概览</button>
      </template>
      <template v-else-if="view === 'params'">
        <button type="button" class="ui-btn ui-btn--default" @click="view = 'plans'">返回社保方案</button>
        <button type="button" class="ui-btn ui-btn--default" @click="openVersionModal()">+ 新增版本</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="openGuide">年度调基向导</button>
      </template>
      <template v-else>
        <button type="button" class="ui-btn ui-btn--default" @click="view = 'plans'">返回社保方案</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="openOverrideModal()">+ 新增覆盖</button>
      </template>
    </PageHead>

    <div class="page-tabs plan-subtabs">
      <button v-for="t in subViews" :key="t.key" type="button" class="page-tab" :class="{ 'is-on': view === t.key }" @click="view = t.key">{{ t.label }}</button>
    </div>

    <!-- 方案列表 -->
    <template v-if="view === 'plans'">
      <div v-if="unlinkedCount" class="ui-alert ui-alert--warning" style="margin-bottom: 12px">
        有 <b>{{ unlinkedCount }}</b> 名应缴人员尚未关联社保方案。未建档人员不会生成社保台账，薪资核算时社保个人为 0，可在本页「关联员工」或到「社保档案」新增。
      </div>

      <div class="ui-card" style="margin-bottom: 12px">
        <div class="ui-card__body">
          <div class="plan-stats">
            <span>方案总数 <b>{{ sal.plans.length }}</b> 含已停用</span>
            <span>启用中 <b>{{ activeCount }}</b> 停用 {{ sal.plans.length - activeCount }} 个不计台账</span>
            <span>已覆盖人员 <b>{{ linkedCount }}</b> 已关联社保档案</span>
            <span>未建档应缴人员 <b class="is-warn">{{ unlinkedCount }}</b> 社保个人为 0</span>
          </div>
        </div>
      </div>

      <div class="ui-card">
        <div class="ui-card__body" style="padding-bottom: 0">
          <div class="plan-title"><span style="font-weight: 600">方案列表</span><span class="ui-text--tertiary">共 {{ sal.plans.length }} 条</span></div>
          <div class="pv-filters" style="padding-bottom: 8px">
            <div class="pv-filter" style="width: 150px">
              <span class="pv-filter__label">缴纳城市</span>
              <div class="pv-filter__ctrl"><select v-model="draft.city" class="ui-select"><option value="">全部城市</option><option v-for="c in cities" :key="c" :value="c">{{ c }}</option></select></div>
            </div>
            <div class="pv-filter" style="width: 130px">
              <span class="pv-filter__label">是否启用</span>
              <div class="pv-filter__ctrl"><select v-model="draft.status" class="ui-select"><option value="">全部状态</option><option>启用</option><option>停用</option></select></div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">关键词</span>
              <input v-model="draft.keyword" class="ui-input pv-filter__ctrl" placeholder="方案名称 / 城市 / 地区" @keyup.enter="apply" />
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
            <button type="button" class="ui-btn ui-btn--link" @click="reset">重置</button>
          </div>
        </div>

        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead><tr><th>方案名称</th><th>缴纳城市 / 地区</th><th>缴纳险种</th><th>参保人数</th><th>缴费主体</th><th>是否启用</th><th>操作</th></tr></thead>
            <tbody>
              <tr v-for="p in filtered" :key="p.id">
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-strong">{{ p.name }}</div>
                    <div class="pv-cell__sub">服务方案：{{ p.serviceFor || '未指定' }}</div>
                  </div>
                </td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main">{{ p.city }}市 · {{ p.district }} <span v-if="p.type === '代理'" class="ui-tag ui-tag--warning">代理</span></div>
                    <div class="pv-cell__sub">{{ provinceOf(p.city) }} · {{ p.code }} · {{ p.level }}</div>
                  </div>
                </td>
                <td>
                  <div class="plan-tags">
                    <span v-for="i in p.insurances" :key="i" class="ui-tag ui-tag--outline">{{ i }}</span>
                  </div>
                  <div class="pv-cell__sub">共 {{ p.insurances.length }} 个险种　个人比例 {{ p.personRate }}% / 企业比例 {{ p.companyRate }}%</div>
                </td>
                <td>
                  <div class="pv-cell"><div class="pv-cell__main pv-num">{{ sal.planCounts[p.id] || 0 }}</div><span v-if="!sal.planCounts[p.id]" class="pv-cell__sub">尚未关联员工</span></div>
                </td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main">{{ p.payMode || '自缴' }}</div>
                    <div class="pv-cell__sub">{{ p.payMode === '代缴' ? (p.agency || '未指定代缴机构') : '我方直缴' }}</div>
                  </div>
                </td>
                <td>
                  <button type="button" class="ui-btn ui-btn--link" @click="togglePlan(p)">
                    <span class="ui-tag" :class="p.status === '启用' ? 'ui-tag--success' : 'ui-tag--outline'">{{ p.status }}</span>
                  </button>
                </td>
                <td>
                  <div class="pv-ops">
                    <button type="button" class="ui-btn ui-btn--link" :disabled="p.status !== '启用'" @click="openLink(p)">关联员工</button>
                    <button type="button" class="ui-btn ui-btn--link" @click="openParamHistory(p)">历史版本</button>
                    <button type="button" class="ui-btn ui-btn--link" @click="openEdit(p)">编辑</button>
                    <button type="button" class="ui-btn ui-btn--link ui-btn--danger" @click="removePlan(p)">删除</button>
                    <button type="button" class="ui-btn ui-btn--link" @click="openDetail(p)">详情</button>
                  </div>
                </td>
              </tr>
              <tr v-if="!filtered.length"><td colspan="7"><div class="pv-empty-cell">没有符合条件的社保方案</div></td></tr>
            </tbody>
          </table>
        </div>
        <div class="pv-pager"><span class="pv-pager__total">共 {{ filtered.length }} 条，当前第 1-{{ filtered.length }} 条</span></div>
      </div>
    </template>

    <!-- 参保城市概览 -->
    <template v-else-if="view === 'cities'">
      <div class="city-grid">
        <div v-for="c in cityRows" :key="c.city" class="ui-card city-card" :class="{ 'is-on': activeCity === c.city }" @click="activeCity = c.city">
          <div class="city-card__head">
            <span class="pv-strong">{{ c.city }}市</span>
            <UiTag :text="c.plans ? `${c.plans} 个方案` : '未配置'" :type="c.plans ? 'primary' : 'default'" />
          </div>
          <div class="city-card__main">
            <div><span class="city-card__num">{{ c.people }}</span><span class="city-card__unit">人参保</span></div>
            <div class="city-card__amount">月应缴 ￥{{ money(c.amount) }}</div>
          </div>
          <div class="city-card__meta">
            <span>个人比例 {{ c.personMin }}% - {{ c.personMax }}%</span>
            <span>企业比例 {{ c.companyMin }}% - {{ c.companyMax }}%</span>
            <span>人均基数 ￥{{ money(c.avgBase) }}</span>
            <span>{{ c.modes }}</span>
          </div>
        </div>
      </div>
      <div class="ui-card" style="margin-top: 12px">
        <div class="ui-card__body" style="padding-bottom: 0">
          <div class="plan-title"><span style="font-weight: 600">{{ activeCity }}市 · 方案明细</span><span class="ui-text--tertiary">共 {{ activeCityPlans.length }} 个方案</span></div>
        </div>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead><tr><th>方案名称</th><th>缴纳地区</th><th>险种数</th><th>参保人数</th><th>缴费主体</th><th>状态</th><th>操作</th></tr></thead>
            <tbody>
              <tr v-for="p in activeCityPlans" :key="p.id">
                <td><div class="pv-cell"><div class="pv-cell__main pv-strong">{{ p.name }}</div><div class="pv-cell__sub">{{ p.serviceFor }}</div></div></td>
                <td>{{ p.district }} · {{ p.level }}</td>
                <td>{{ p.insurances.length }} 个</td>
                <td class="pv-num">{{ sal.planCounts[p.id] || 0 }} 人</td>
                <td>{{ p.payMode || '自缴' }}<span v-if="p.agency" class="pv-cell__sub"> · {{ p.agency }}</span></td>
                <td><span class="ui-tag" :class="p.status === '启用' ? 'ui-tag--success' : 'ui-tag--outline'">{{ p.status }}</span></td>
                <td><div class="pv-ops"><button type="button" class="ui-btn ui-btn--link" @click="openDetail(p)">详情</button><button type="button" class="ui-btn ui-btn--link" @click="openEdit(p)">编辑</button></div></td>
              </tr>
              <tr v-if="!activeCityPlans.length"><td colspan="7"><div class="pv-empty-cell">该城市暂未配置社保方案</div></td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>

    <!-- 城市参数库 -->
    <template v-else-if="view === 'params'">
      <div class="ui-alert ui-alert--info" style="margin-bottom: 12px">
        参数库按城市维护年度版本：同一城市只允许一个「生效中」版本；引用该城市的方案按生效版本计算，草稿版本需设为生效后才参与台账计算。
      </div>
      <div class="ui-card">
        <div class="ui-card__body" style="padding-bottom: 0">
          <div class="plan-title"><span style="font-weight: 600">城市政策版本</span><span class="ui-text--tertiary">共 {{ versionFiltered.length }} 条</span></div>
          <div class="pv-filters" style="padding-bottom: 8px">
            <div class="pv-filter" style="width: 140px"><span class="pv-filter__label">城市</span><div class="pv-filter__ctrl"><select v-model="vDraft.city" class="ui-select"><option value="">全部城市</option><option v-for="c in cities" :key="c" :value="c">{{ c }}</option></select></div></div>
            <div class="pv-filter" style="width: 130px"><span class="pv-filter__label">状态</span><div class="pv-filter__ctrl"><select v-model="vDraft.status" class="ui-select"><option value="">全部状态</option><option>生效中</option><option>草稿</option><option>已替代</option></select></div></div>
            <button type="button" class="ui-btn ui-btn--primary" @click="vFilters.city = vDraft.city; vFilters.status = vDraft.status">查询</button>
            <button type="button" class="ui-btn ui-btn--link" @click="resetVersionFilter">重置</button>
          </div>
        </div>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead><tr><th>版本 / 城市</th><th>执行期间</th><th>社保基数上下限</th><th>公积金基数上下限</th><th>社平工资</th><th>状态</th><th>操作</th></tr></thead>
            <tbody>
              <tr v-for="v in versionFiltered" :key="v.id">
                <td><div class="pv-cell"><div class="pv-cell__main pv-strong pv-num">{{ v.id }}</div><div class="pv-cell__sub">{{ v.city }}市 · {{ v.year }} 年度</div></div></td>
                <td>{{ v.from }} 至 {{ v.to }}</td>
                <td class="pv-num">{{ money0(v.base[0]) }} ~ {{ money0(v.base[1]) }}</td>
                <td class="pv-num">{{ money0(v.hf[0]) }} ~ {{ money0(v.hf[1]) }}</td>
                <td class="pv-num">{{ money0(v.avg) }}</td>
                <td><span class="ui-tag" :class="v.status === '生效中' ? 'ui-tag--success' : v.status === '草稿' ? 'ui-tag--primary' : 'ui-tag--outline'">{{ v.status }}</span></td>
                <td>
                  <div class="pv-ops">
                    <button type="button" class="ui-btn ui-btn--link" @click="openVersion(v)">查看</button>
                    <button v-if="v.status === '草稿'" type="button" class="ui-btn ui-btn--link" @click="activateVersion(v)">设为生效</button>
                    <button type="button" class="ui-btn ui-btn--link" @click="copyVersion(v)">复制为新版本</button>
                  </div>
                </td>
              </tr>
              <tr v-if="!versionFiltered.length"><td colspan="7"><div class="pv-empty-cell">没有符合条件的政策版本</div></td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>

    <!-- 参数引用与覆盖 -->
    <template v-else>
      <div class="ui-alert ui-alert--info" style="margin-bottom: 12px">
        客户级覆盖只适用于政策本身留有弹性的项目：公积金比例 5% ~ 12%（企业 / 个人可分别取值）、工伤行业费率。覆盖按方案生效，不做员工级覆盖。
      </div>
      <div class="ui-card">
        <div class="ui-card__body" style="padding-bottom: 0">
          <div class="plan-title"><span style="font-weight: 600">方案覆盖项</span><span class="ui-text--tertiary">共 {{ sal.overrides.length }} 条 · 生效中 {{ activeOverrides }} 条</span></div>
          <div class="pv-filters" style="padding-bottom: 8px">
            <div class="pv-filter" style="width: 190px"><span class="pv-filter__label">社保方案</span><div class="pv-filter__ctrl"><select v-model="overridePlan" class="ui-select"><option value="">全部方案</option><option v-for="p in sal.plans" :key="p.id" :value="p.id">{{ p.name }}</option></select></div></div>
            <div class="pv-filter" style="width: 130px"><span class="pv-filter__label">险种</span><div class="pv-filter__ctrl"><select v-model="overrideIns" class="ui-select"><option value="">全部险种</option><option>公积金</option><option>工伤</option></select></div></div>
          </div>
        </div>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table">
            <thead><tr><th>方案</th><th>险种 / 项目</th><th>覆盖值</th><th>生效期间</th><th>依据</th><th>状态</th><th>操作</th></tr></thead>
            <tbody>
              <tr v-for="o in overrideFiltered" :key="o.id">
                <td><div class="pv-cell"><div class="pv-cell__main">{{ planName(o.planId) }}</div><div class="pv-cell__sub pv-num">{{ o.id }}</div></div></td>
                <td>{{ o.ins }} · {{ o.label }}</td>
                <td class="pv-num pv-strong">{{ isPctKey(o.key) ? (o.val * 100).toFixed(2) + '%' : o.val }}</td>
                <td>{{ o.from }} 至 {{ o.to }}</td>
                <td><div class="pv-cell"><div class="pv-cell__main">{{ o.evidence }}</div><div class="pv-cell__sub">{{ o.by }} · {{ o.at }}</div></div></td>
                <td><span class="ui-tag" :class="o.status === '生效中' ? 'ui-tag--success' : 'ui-tag--outline'">{{ o.status }}</span></td>
                <td><div class="pv-ops"><button type="button" class="ui-btn ui-btn--link" @click="openOverrideDetail(o)">详情</button><button v-if="o.status === '生效中'" type="button" class="ui-btn ui-btn--link ui-btn--danger" @click="revokeOverride(o)">停用</button></div></td>
              </tr>
              <tr v-if="!overrideFiltered.length"><td colspan="7"><div class="pv-empty-cell">没有符合条件的覆盖项</div></td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>

    <!-- 新增/编辑/详情方案 -->
    <UiModal v-model="formOpen" :title="mode === 'add' ? '新增社保方案' : mode === 'edit' ? '编辑社保方案' : `方案详情 · ${form.name}`" size="lg">
      <div v-if="mode === 'view'" class="ui-desc pv-kv pv-kv--2">
        <div class="ui-desc__item"><div class="ui-desc__label">方案名称</div><div class="ui-desc__value">{{ form.name }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">服务方案</div><div class="ui-desc__value">{{ form.serviceFor || '—' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">缴纳城市</div><div class="ui-desc__value">{{ form.city }} · {{ form.district }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">地区编码 / 层级</div><div class="ui-desc__value">{{ form.code }} · {{ form.level }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">缴费主体</div><div class="ui-desc__value">{{ form.payMode || '自缴' }}{{ form.agency ? ` · ${form.agency}` : '' }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">个人 / 企业比例</div><div class="ui-desc__value">{{ form.personRate }}% / {{ form.companyRate }}%</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value">{{ form.status }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">关联人数</div><div class="ui-desc__value">{{ sal.planCounts[form.id] || 0 }} 人</div></div>
        <div class="ui-desc__item" style="grid-column: span 2"><div class="ui-desc__label">方案描述</div><div class="ui-desc__value">{{ form.note || '—' }}</div></div>
        <div class="ui-desc__item" style="grid-column: span 2">
          <div class="ui-desc__label">政策参数</div>
          <table class="ui-table" style="margin-top: 6px">
            <thead><tr><th>险种</th><th>个人比例</th><th>企业比例</th><th>基数下限</th><th>基数上限</th></tr></thead>
            <tbody>
              <tr v-for="r in form.policy" :key="r.ins">
                <td>{{ r.ins }}</td><td class="pv-num">{{ r.pRate }}%</td><td class="pv-num">{{ r.cRate }}%</td>
                <td class="pv-num">{{ money0(r.pMin) }}</td><td class="pv-num">{{ money0(r.pMax) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <div v-else>
        <div class="pv-form-grid">
          <div class="ui-field" style="grid-column: span 2">
            <label class="ui-field__label ui-field__label--required">方案名称</label>
            <input v-model="form.name" class="ui-input" :class="{ 'ui-input--error': errors.name }" placeholder="如 北京市 · 标准社保方案" />
            <div v-if="errors.name" class="ui-field__error">{{ errors.name }}</div>
          </div>
          <div class="ui-field" style="grid-column: span 2">
            <label class="ui-field__label">服务方案</label>
            <input v-model="form.serviceFor" class="ui-input" placeholder="如 华宇电子 · 派遣标准方案（北京）" />
          </div>
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">缴费主体</label>
            <select v-model="form.payMode" class="ui-select"><option>自缴</option><option>代缴</option></select>
          </div>
          <div class="ui-field">
            <label class="ui-field__label" :class="{ 'ui-field__label--required': form.payMode === '代缴' }">代缴机构</label>
            <input v-model="form.agency" class="ui-input" :disabled="form.payMode !== '代缴'" placeholder="如 沪联人力资源服务有限公司" />
          </div>
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">缴纳城市</label>
            <select v-model="form.city" class="ui-select" @change="onCityChange">
              <option v-for="c in cities" :key="c" :value="c">{{ c }}</option>
            </select>
          </div>
          <div class="ui-field">
            <label class="ui-field__label">地区</label>
            <input v-model="form.district" class="ui-input" placeholder="如 朝阳区" />
          </div>
          <div class="ui-field">
            <label class="ui-field__label">地区编码</label>
            <input v-model="form.code" class="ui-input" placeholder="如 110000" />
          </div>
          <div class="ui-field">
            <label class="ui-field__label">统筹区类型</label>
            <select v-model="form.level" class="ui-select"><option>直辖市</option><option>市本级</option><option>省本级</option><option>园区</option></select>
          </div>
          <div class="ui-field">
            <label class="ui-field__label">方案类型</label>
            <select v-model="form.type" class="ui-select"><option>标准</option><option>代理</option><option>兼职</option></select>
          </div>
          <div class="ui-field">
            <label class="ui-field__label">状态</label>
            <select v-model="form.status" class="ui-select"><option>启用</option><option>停用</option></select>
          </div>
          <div class="ui-field" style="grid-column: span 2">
            <label class="ui-field__label">方案描述</label>
            <input v-model="form.note" class="ui-input" placeholder="如 适用范围、审批依据" />
          </div>
        </div>

        <div class="plan-block-head">
          <span class="pv-strong">社保政策参数</span>
          <div class="plan-block-ops">
            <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="applyCityPolicy">套用同城参数</button>
            <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="addPolicyRow">+ 新增险种</button>
          </div>
        </div>
        <div class="ui-text--tertiary" style="font-size: 12px; margin-bottom: 6px">比例按百分数填写（16 表示 16%）；基数下限 / 上限按元填写，用于核定申报基数区间。</div>
        <div class="pv-table-wrap" style="border: 1px solid var(--divider-color); border-radius: 6px">
          <table class="ui-table" style="min-width: 880px">
            <thead><tr><th>险种</th><th>个人比例（%）</th><th>企业比例（%）</th><th>基数下限</th><th>基数上限</th><th>操作</th></tr></thead>
            <tbody>
              <tr v-for="(r, i) in form.policy" :key="i">
                <td><select v-model="r.ins" class="ui-select" style="width: 110px"><option v-for="ins in insurances" :key="ins" :value="ins">{{ ins }}</option></select></td>
                <td><input v-model.number="r.pRate" type="number" step="0.01" class="ui-input" style="width: 92px" /></td>
                <td><input v-model.number="r.cRate" type="number" step="0.01" class="ui-input" style="width: 92px" /></td>
                <td><input v-model.number="r.pMin" type="number" class="ui-input" style="width: 100px" /></td>
                <td><input v-model.number="r.pMax" type="number" class="ui-input" style="width: 100px" /></td>
                <td><button type="button" class="ui-btn ui-btn--link ui-btn--danger" @click="form.policy.splice(i, 1)">删除行</button></td>
              </tr>
              <tr v-if="!form.policy.length"><td colspan="6"><div class="pv-empty-cell" style="padding: 18px 0">尚未配置险种，请点「新增险种」</div></td></tr>
            </tbody>
          </table>
        </div>
        <div class="plan-sum-line">已配置 <b>{{ form.policy.length }}</b> 个险种　合计个人比例 <b>{{ sumPct(form.policy, 'pRate') }}%</b> / 企业比例 <b>{{ sumPct(form.policy, 'cRate') }}%</b></div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="formOpen = false">{{ mode === 'view' ? '关闭' : '取消' }}</button>
        <button v-if="mode !== 'view'" type="button" class="ui-btn ui-btn--primary" @click="submitPlan">保存方案</button>
      </template>
    </UiModal>

    <!-- 关联员工 -->
    <UiModal v-model="linkOpen" :title="`关联员工 · ${linkPlan?.name || ''}`" size="lg">
      <div class="pv-form-grid" style="margin-bottom: 10px">
        <div class="ui-field"><label class="ui-field__label">缴纳组织</label><select v-model="linkForm.org" class="ui-select"><option v-for="o in orgs" :key="o">{{ o }}</option></select></div>
        <div class="ui-field"><label class="ui-field__label">起始缴纳月</label><input v-model="linkForm.startMonth" type="month" class="ui-input" /></div>
      </div>
      <div class="link-head">未关联社保档案的应缴人员（已选 {{ linkSelected.length }} 人）</div>
      <div class="pv-table-wrap pv-table-wrap--fit" style="max-height: 320px; overflow-y: auto">
        <table class="ui-table">
          <thead><tr><th style="width: 44px"><input type="checkbox" :checked="allLinkChecked" @change="toggleAllLink" /></th><th>姓名 / 工号</th><th>部门</th><th>用工形式</th><th>工作城市</th></tr></thead>
          <tbody>
            <tr v-for="a in linkCandidates" :key="a.empNo">
              <td><input v-model="linkSelected" type="checkbox" :value="a.empNo" /></td>
              <td><div class="pv-cell"><div class="pv-cell__main">{{ a.name }}</div><div class="pv-cell__sub pv-num">{{ a.empNo }}</div></div></td>
              <td>{{ a.dept }}</td><td>{{ a.type }}</td><td>{{ a.city }}</td>
            </tr>
            <tr v-if="!linkCandidates.length"><td colspan="5"><div class="pv-empty-cell">没有待关联的应缴人员</div></td></tr>
          </tbody>
        </table>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="linkOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" :disabled="!linkSelected.length" @click="submitLink">保存并生成社保档案</button>
      </template>
    </UiModal>

    <!-- 历史版本（方案维度） -->
    <UiModal v-model="historyOpen" :title="`社保方案历史版本 · ${historyPlan?.name || ''}`">
      <table class="ui-table">
        <thead><tr><th>版本</th><th>生效月份</th><th>个人比例</th><th>企业比例</th><th>操作人</th></tr></thead>
        <tbody>
          <tr v-for="h in historyRows" :key="h.version">
            <td class="pv-num">{{ h.version }}</td><td>{{ h.month }}</td><td>{{ h.person }}%</td><td>{{ h.company }}%</td><td>{{ h.by }}</td>
          </tr>
        </tbody>
      </table>
      <div class="pv-muted-note">方案参数变更记录用于追溯；历史出账月份以计费快照为准，不随版本调整重算。</div>
      <template #footer><button type="button" class="ui-btn ui-btn--primary" @click="historyOpen = false">关闭</button></template>
    </UiModal>

    <!-- 政策版本：查看 -->
    <UiModal v-model="versionOpen" :title="`政策版本 · ${versionCur?.id || ''}`">
      <div v-if="versionCur" class="ui-desc pv-kv pv-kv--2">
        <div class="ui-desc__item"><div class="ui-desc__label">城市 / 年度</div><div class="ui-desc__value">{{ versionCur.city }}市 · {{ versionCur.year }} 年度</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value">{{ versionCur.status }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">执行期间</div><div class="ui-desc__value">{{ versionCur.from }} 至 {{ versionCur.to }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">社平工资</div><div class="ui-desc__value pv-num">{{ money0(versionCur.avg) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">社保基数下限 / 上限</div><div class="ui-desc__value pv-num">{{ money0(versionCur.base[0]) }} / {{ money0(versionCur.base[1]) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">公积金基数下限 / 上限</div><div class="ui-desc__value pv-num">{{ money0(versionCur.hf[0]) }} / {{ money0(versionCur.hf[1]) }}</div></div>
        <div class="ui-desc__item" style="grid-column: span 2"><div class="ui-desc__label">政策来源</div><div class="ui-desc__value">{{ versionCur.source || '—' }}</div></div>
        <div class="ui-desc__item" style="grid-column: span 2"><div class="ui-desc__label">说明</div><div class="ui-desc__value">{{ versionCur.note || '—' }}</div></div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="versionOpen = false">关闭</button>
        <button v-if="versionCur?.status === '草稿'" type="button" class="ui-btn ui-btn--primary" @click="activateVersion(versionCur); versionOpen = false">设为生效</button>
      </template>
    </UiModal>

    <!-- 政策版本：新增 -->
    <UiModal v-model="newVersionOpen" title="新增城市政策版本">
      <div class="pv-form-grid">
        <div class="ui-field"><label class="ui-field__label ui-field__label--required">缴纳城市</label><select v-model="versionForm.city" class="ui-select"><option v-for="c in cities" :key="c" :value="c">{{ c }}</option></select></div>
        <div class="ui-field"><label class="ui-field__label ui-field__label--required">年度</label><input v-model.number="versionForm.year" type="number" class="ui-input" /></div>
        <div class="ui-field"><label class="ui-field__label ui-field__label--required">执行开始</label><input v-model="versionForm.from" type="date" class="ui-input" /></div>
        <div class="ui-field"><label class="ui-field__label ui-field__label--required">执行结束</label><input v-model="versionForm.to" type="date" class="ui-input" /></div>
        <div class="ui-field"><label class="ui-field__label">社保下限</label><input v-model.number="versionForm.baseMin" type="number" class="ui-input" /></div>
        <div class="ui-field"><label class="ui-field__label">社保上限</label><input v-model.number="versionForm.baseMax" type="number" class="ui-input" /></div>
        <div class="ui-field"><label class="ui-field__label">公积金下限</label><input v-model.number="versionForm.hfMin" type="number" class="ui-input" /></div>
        <div class="ui-field"><label class="ui-field__label">公积金上限</label><input v-model.number="versionForm.hfMax" type="number" class="ui-input" /></div>
        <div class="ui-field"><label class="ui-field__label">社平工资</label><input v-model.number="versionForm.avg" type="number" class="ui-input" /></div>
        <div class="ui-field"><label class="ui-field__label">状态</label><select v-model="versionForm.status" class="ui-select"><option>草稿</option><option>生效中</option></select></div>
        <div class="ui-field" style="grid-column: span 2"><label class="ui-field__label">政策来源</label><input v-model="versionForm.source" class="ui-input" placeholder="如 北京市人社局 2027 年度通知" /></div>
        <div class="ui-field" style="grid-column: span 2"><label class="ui-field__label">说明</label><input v-model="versionForm.note" class="ui-input" /></div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="newVersionOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitVersion">保存草稿</button>
      </template>
    </UiModal>

    <!-- 年度调基向导 -->
    <UiModal v-model="guideOpen" :title="`年度调基向导 · ${guide.year} 年度`" size="lg">
      <div class="guide-steps">
        <div v-for="s in 4" :key="s" class="guide-step" :class="{ 'is-on': guide.step === s, 'is-done': guide.step > s }">
          <span class="guide-step__idx">{{ s }}</span>
          <span>{{ ['选择城市', '更新参数', '试算差异', '生成变更'][s - 1] }}</span>
        </div>
      </div>

      <template v-if="guide.step === 1">
        <div class="ui-text--tertiary" style="font-size: 13px; line-height: 1.8; margin-bottom: 8px">选择本次要调基的参保城市。系统默认勾选已具备 {{ guide.year }} 年度参数草案的城市，可手工调整。</div>
        <table class="ui-table">
          <thead><tr><th style="width: 52px">参与</th><th>参保城市</th><th>当前生效版本</th><th>到期日</th><th>{{ guide.year }} 年度版本</th></tr></thead>
          <tbody>
            <tr v-for="r in guideCities" :key="r.city">
              <td><input v-model="guide.selected" type="checkbox" :value="r.city" /></td>
              <td>{{ r.city }}</td>
              <td><div class="pv-cell"><div class="pv-cell__main pv-num">{{ r.active?.id || '未配置' }}</div><div class="pv-cell__sub">{{ r.active ? `${money0(r.active.base[0])} ~ ${money0(r.active.base[1])}` : '' }}</div></div></td>
              <td class="pv-num">{{ r.active?.to || '—' }}</td>
              <td><span class="ui-tag" :class="r.draft ? 'ui-tag--primary' : 'ui-tag--warning'">{{ r.draft ? `${r.draft.id} 草稿` : '缺参数' }}</span></td>
            </tr>
          </tbody>
        </table>
      </template>

      <template v-else-if="guide.step === 2">
        <div class="ui-text--tertiary" style="font-size: 13px; margin-bottom: 8px">核对并维护 {{ guide.year }} 年度参数。保存后进入试算，试算只按新上下限核定，不改变现有申报基数。</div>
        <table class="ui-table">
          <thead><tr><th>城市</th><th>当前生效版本</th><th>社保基数下限</th><th>社保基数上限</th><th>公积金下限</th><th>公积金上限</th><th>社平工资</th></tr></thead>
          <tbody>
            <tr v-for="r in guideSelectedRows" :key="r.city">
              <td>{{ r.city }}</td>
              <td class="pv-num">{{ r.active?.id || '—' }}</td>
              <td><input v-model.number="r.draft.base[0]" type="number" class="ui-input" style="width: 96px" :disabled="!r.draft" /></td>
              <td><input v-model.number="r.draft.base[1]" type="number" class="ui-input" style="width: 96px" :disabled="!r.draft" /></td>
              <td><input v-model.number="r.draft.hf[0]" type="number" class="ui-input" style="width: 96px" :disabled="!r.draft" /></td>
              <td><input v-model.number="r.draft.hf[1]" type="number" class="ui-input" style="width: 96px" :disabled="!r.draft" /></td>
              <td><input v-model.number="r.draft.avg" type="number" class="ui-input" style="width: 96px" :disabled="!r.draft" /></td>
            </tr>
            <tr v-if="!guideSelectedRows.length"><td colspan="7"><div class="pv-empty-cell">请先选择参与城市</div></td></tr>
          </tbody>
        </table>
        <div v-if="guideSelectedRows.some((r) => !r.draft)" class="ui-alert ui-alert--warning" style="margin-top: 10px">部分城市缺少 {{ guide.year }} 年度参数，本次将跳过这些城市。可先到「城市参数库」新增版本后再执行向导。</div>
      </template>

      <template v-else-if="guide.step === 3">
        <div class="ui-text--tertiary" style="font-size: 13px; margin-bottom: 8px">申报基数不改，只按新旧上下限重算。被旧上限卡住或低于旧下限的人员才会产生变化，其余显示 0.00。</div>
        <div class="pv-table-wrap" style="max-height: 320px; overflow-y: auto">
          <table class="ui-table">
            <thead><tr><th style="width: 44px">调</th><th>员工</th><th>方案</th><th>申报基数</th><th>旧核定基数</th><th>新核定基数</th><th>个人变化</th><th>企业变化</th></tr></thead>
            <tbody>
              <tr v-for="t in guideTrials" :key="t.empNo" :style="{ opacity: t.changed ? 1 : 0.55 }">
                <td><input v-model="t.picked" type="checkbox" :disabled="!t.changed" /></td>
                <td><div class="pv-cell"><div class="pv-cell__main">{{ t.name }}</div><div class="pv-cell__sub pv-num">{{ t.empNo }}</div></div></td>
                <td>{{ t.planName }}</td>
                <td class="pv-num">{{ money0(t.declare) }}</td>
                <td class="pv-num">{{ money0(t.oldBase) }}</td>
                <td class="pv-num pv-strong">{{ money0(t.newBase) }}</td>
                <td class="pv-num">{{ signed(t.personal) }}</td>
                <td class="pv-num">{{ signed(t.company) }}</td>
              </tr>
              <tr v-if="!guideTrials.length"><td colspan="8"><div class="pv-empty-cell">所选城市没有可试算的人员</div></td></tr>
            </tbody>
          </table>
        </div>
        <div class="guide-sum">
          <span>共 <b>{{ guideTrials.length }}</b> 人</span>
          <span>有变化 <b>{{ guideChanged.length }}</b> 人</span>
          <span>月增 <b>￥{{ money(guideMonthAdd) }}</b></span>
          <span>补 4 个月差额 <b>￥{{ money(guideMonthAdd * 4) }}</b></span>
        </div>
      </template>

      <template v-else>
        <div style="font-size: 13px; line-height: 1.8">
          将生成 <b>{{ guidePicked.length }}</b> 条「基数调整」变更记录，生效月 <b>{{ guide.effectiveMonth }}</b>，生成后进入增减员清单待确认；确认前不改变台账金额。
        </div>
        <div class="guide-sum">
          <span>已选 <b>{{ guidePicked.length }}</b> 人</span>
          <span>月增 <b>￥{{ money(guidePickedAdd) }}</b></span>
          <span>补差期 <b>{{ guide.effectiveMonth }} ~ {{ guide.endMonth }}</b></span>
          <span>差额 <b>￥{{ money(guidePickedAdd * 4) }}</b></span>
        </div>
        <div class="ui-alert ui-alert--info" style="margin-top: 10px">先让新参数生效、再生成调基变更、最后出账。参数未生效就生成变更会按旧上下限核定。</div>
      </template>

      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="guideOpen = false">{{ guide.step === 4 ? '取消' : '关闭' }}</button>
        <button v-if="guide.step > 1" type="button" class="ui-btn ui-btn--default" @click="guide.step -= 1">上一步</button>
        <button v-if="guide.step < 4" type="button" class="ui-btn ui-btn--primary" @click="guideNext">{{ guide.step === 1 ? '下一步 · 更新参数' : guide.step === 2 ? '下一步 · 试算差异' : '下一步 · 生成变更' }}</button>
        <button v-else type="button" class="ui-btn ui-btn--primary" :disabled="!guidePicked.length" @click="guideGenerate">生成 {{ guidePicked.length }} 条调基变更</button>
      </template>
    </UiModal>

    <!-- 新增覆盖 -->
    <UiModal v-model="overrideOpen" title="新增方案覆盖">
      <div class="pv-form-grid">
        <div class="ui-field" style="grid-column: span 2">
          <label class="ui-field__label ui-field__label--required">社保方案</label>
          <select v-model="overrideForm.planId" class="ui-select"><option v-for="p in sal.plans" :key="p.id" :value="p.id">{{ p.name }}</option></select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">险种</label>
          <select v-model="overrideForm.ins" class="ui-select"><option>公积金</option><option>工伤</option></select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">覆盖项目</label>
          <select v-model="overrideForm.key" class="ui-select"><option v-for="it in overrideKeyOptions" :key="it.key" :value="it.key">{{ it.label }}</option></select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">覆盖值（%）</label>
          <input v-model.number="overrideForm.valPct" type="number" step="0.01" class="ui-input" :placeholder="overrideLimit.fmt" />
          <div class="ui-field__help">允许范围：{{ overrideLimit.fmt }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">生效起</label>
          <input v-model="overrideForm.from" type="date" class="ui-input" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">生效止</label>
          <input v-model="overrideForm.to" type="date" class="ui-input" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">依据</label>
          <input v-model="overrideForm.evidence" class="ui-input" placeholder="如 客户确认函 CF-2027-001" />
        </div>
        <div class="ui-field" style="grid-column: span 2">
          <label class="ui-field__label ui-field__label--required">申请原因</label>
          <textarea v-model="overrideForm.reason" class="ui-textarea" rows="2" placeholder="例：客户续签要求，公积金降至法定下限 5%，2027-01 起执行"></textarea>
        </div>
      </div>
      <div v-if="overrideError" class="ui-alert ui-alert--error" style="margin-top: 10px">{{ overrideError }}</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="overrideOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitOverride">保存并生效</button>
      </template>
    </UiModal>

    <UiModal v-model="overrideDetailOpen" :title="`覆盖项详情 · ${overrideCur?.id || ''}`">
      <div v-if="overrideCur" class="ui-desc pv-kv pv-kv--2">
        <div class="ui-desc__item"><div class="ui-desc__label">社保方案</div><div class="ui-desc__value">{{ planName(overrideCur.planId) }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">险种 / 项目</div><div class="ui-desc__value">{{ overrideCur.ins }} · {{ overrideCur.label }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">覆盖值</div><div class="ui-desc__value pv-num">{{ isPctKey(overrideCur.key) ? (overrideCur.val * 100).toFixed(2) + '%' : overrideCur.val }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value">{{ overrideCur.status }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">生效期间</div><div class="ui-desc__value">{{ overrideCur.from }} 至 {{ overrideCur.to }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">依据</div><div class="ui-desc__value">{{ overrideCur.evidence }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">登记人 / 时间</div><div class="ui-desc__value">{{ overrideCur.by }} · {{ overrideCur.at }}</div></div>
        <div class="ui-desc__item"><div class="ui-desc__label">申请原因</div><div class="ui-desc__value">{{ overrideCur.reason || '—' }}</div></div>
      </div>
      <template #footer><button type="button" class="ui-btn ui-btn--primary" @click="overrideDetailOpen = false">关闭</button></template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { usePeopleStore } from '@/stores/people'
import { useSocialStore } from '@/stores/social'
import PageHead from '@/components/ui/PageHead.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiTag from '@/components/ui/UiTag.vue'
import { toastOk, toastWarn, toastErr } from '@/utils/toast'
import { csvDownload } from '@/views/attendance/data'
import {
  SOCIAL_CITIES, INSURANCES, ORGS, CITY_POLICY_BASE, defaultPolicyOf, planPolicy,
  OVERRIDE_LABELS, OVERRIDE_LIMITS
} from '@/views/social/seed'

const people = usePeopleStore()
const sal = useSocialStore()
onMounted(() => sal.ensureSeeded(people.employees))

const cities = SOCIAL_CITIES
const insurances = INSURANCES
const orgs = ORGS
const subViews = [
  { key: 'plans', label: '方案列表' },
  { key: 'cities', label: '参保城市概览' },
  { key: 'params', label: '城市参数库' },
  { key: 'overrides', label: '参数引用与覆盖' }
]
const view = ref('plans')

const draft = reactive({ city: '', status: '', keyword: '' })
const filters = reactive({ city: '', status: '', keyword: '' })
const activeCount = computed(() => sal.plans.filter((p) => p.status === '启用').length)
const linkedCount = computed(() => sal.archives.filter((a) => a.planId).length)
const unlinkedCount = computed(() => sal.archives.filter((a) => isInsurableByArchive(a) && !a.planId && a.status !== '停保').length)
function isInsurableByArchive(a) {
  return ['正式员工', '岗位外包', '劳务派遣'].includes(a.type)
}
function provinceOf(city) {
  return (CITY_POLICY_BASE[city] || {}).province || '—'
}
function money(n) { return Number(n || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }
function money0(n) { return Number(n || 0).toLocaleString('zh-CN', { maximumFractionDigits: 0 }) }
function signed(n) { const v = Number(n || 0); return v > 0 ? `+${v.toFixed(2)}` : v < 0 ? v.toFixed(2) : '0.00' }

const filtered = computed(() =>
  sal.plans.filter((p) => {
    if (filters.city && p.city !== filters.city) return false
    if (filters.status && p.status !== filters.status) return false
    if (filters.keyword) {
      const k = filters.keyword.toLowerCase()
      if (!`${p.name}${p.city}${p.district}${p.serviceFor}`.toLowerCase().includes(k)) return false
    }
    return true
  }).slice().sort((a, b) => (a.city === b.city ? (a.priority || 99) - (b.priority || 99) : a.city.localeCompare(b.city)))
)
function apply() { Object.assign(filters, draft) }
function reset() { Object.assign(draft, { city: '', status: '', keyword: '' }); apply() }

function togglePlan(p) {
  const r = sal.togglePlan(p.id)
  toastOk(`方案「${r.name}」已${r.status === '启用' ? '启用' : '停用'}`)
}
function removePlan(p) {
  if (!sal.removePlan(p.id)) { toastErr('该方案下仍有参保员工，不能删除'); return }
  toastOk(`已删除方案：${p.name}`)
}

// 方案表单
const formOpen = ref(false)
const mode = ref('add')
const editingId = ref(null)
const errors = reactive({ name: '' })
const emptyForm = () => ({
  name: '', serviceFor: '', city: '北京', district: '朝阳区', code: '110000', level: '直辖市', type: '标准',
  payMode: '自缴', agency: '', priority: 50, status: '启用', note: '',
  insurances: ['养老', '医疗', '失业', '工伤', '生育', '公积金'],
  personRate: 17.5, companyRate: 34.35,
  policy: []
})
const form = reactive(emptyForm())
function policyToUI(policy) {
  return policy.map((r) => ({
    ins: r.ins,
    pRate: Math.round((r.pRate || 0) * 10000) / 100,
    cRate: Math.round((r.cRate || 0) * 10000) / 100,
    pMin: r.pMin || r.cMin || 0, pMax: r.pMax || r.cMax || 0,
    cMin: r.cMin || 0, cMax: r.cMax || 0
  }))
}
function uiToPolicy(rows) {
  return rows.map((r) => ({
    ins: r.ins, cRate: Number(r.cRate) / 100, pRate: Number(r.pRate) / 100,
    cMin: Number(r.pMin), cMax: Number(r.pMax), pMin: Number(r.pMin), pMax: Number(r.pMax),
    cMinFee: 0, cMaxFee: 0, pMinFee: 0, pMaxFee: 0
  }))
}
function sumPct(rows, key) {
  return (rows.reduce((n, r) => n + (Number(r[key]) || 0), 0)).toFixed(2).replace(/\.00$/, '')
}
function fillForm(p) {
  Object.assign(form, emptyForm(), {
    ...p,
    payMode: p.payMode || '自缴',
    agency: p.agency || '',
    priority: p.priority || 50,
    policy: policyToUI(planPolicy(p))
  })
  form.insurances = [...(p.insurances || [])]
}
function openCreate() {
  mode.value = 'add'; editingId.value = null; errors.name = ''
  fillForm(emptyForm())
  Object.assign(form, emptyForm())
  form.policy = policyToUI(defaultPolicyOf({ city: form.city, insurances: form.insurances }))
  formOpen.value = true
}
function openEdit(p) { mode.value = 'edit'; editingId.value = p.id; errors.name = ''; fillForm(p); formOpen.value = true }
function openDetail(p) { mode.value = 'view'; fillForm(p); formOpen.value = true }
function onCityChange() {
  const c = CITY_POLICY_BASE[form.city]
  if (!c) return
  form.code = form.city === '北京' ? '110000' : form.city === '上海' ? '310000' : form.city === '深圳' ? '440300' : form.city === '杭州' ? '330100' : '510100'
  form.level = c.areaType
  if (form.policy.length) form.policy = policyToUI(defaultPolicyOf({ city: form.city, insurances: form.policy.map((r) => r.ins) }))
}
function applyCityPolicy() {
  form.policy = policyToUI(defaultPolicyOf({ city: form.city, insurances: form.insurances.length ? form.insurances : ['养老', '医疗', '失业', '工伤', '生育', '公积金'] }))
  toastOk('已套用同城政策参数')
}
function addPolicyRow() {
  const used = form.policy.map((r) => r.ins)
  const nextIns = insurances.find((i) => !used.includes(i)) || insurances[0]
  const c = CITY_POLICY_BASE[form.city] || CITY_POLICY_BASE.北京
  const rate = c[nextIns] || [0, 0]
  const lim = nextIns.includes('公积金') ? c.hf : c.sb
  form.policy.push({ ins: nextIns, pRate: rate[1] * 100, cRate: rate[0] * 100, pMin: lim[0], pMax: lim[1] })
}
function submitPlan() {
  errors.name = form.name.trim() ? '' : '请输入方案名称'
  if (errors.name) return
  if (!form.policy.length) { toastErr('请至少配置一个缴纳险种'); return }
  if (form.payMode === '代缴' && !form.agency.trim()) { toastErr('代缴方案需填写代缴机构'); return }
  const insList = [...new Set(form.policy.map((r) => r.ins))]
  const payload = {
    ...form,
    insurances: insList,
    policy: uiToPolicy(form.policy),
    personRate: Number(sumPct(form.policy, 'pRate')),
    companyRate: Number(sumPct(form.policy, 'cRate'))
  }
  if (mode.value === 'add') {
    sal.addPlan(payload)
    toastOk('社保方案已新增')
  } else {
    sal.updatePlan(editingId.value, payload)
    toastOk('社保方案已更新')
  }
  formOpen.value = false
}

// 关联员工
const linkOpen = ref(false)
const linkPlan = ref(null)
const linkSelected = ref([])
const linkForm = reactive({ org: '北京分公司', startMonth: '2026-11' })
const linkCandidates = computed(() => sal.archives.filter((a) => isInsurableByArchive(a) && !a.planId))
const allLinkChecked = computed(() => linkCandidates.value.length > 0 && linkCandidates.value.every((a) => linkSelected.value.includes(a.empNo)))
function toggleAllLink(e) {
  linkSelected.value = e.target.checked ? linkCandidates.value.map((a) => a.empNo) : []
}
function openLink(p) {
  if (p.status !== '启用') { toastWarn('方案已停用，启用后才能关联员工'); return }
  linkPlan.value = p
  linkSelected.value = []
  linkForm.org = ORGS[0] || '北京分公司'
  linkForm.startMonth = '2026-11'
  linkOpen.value = true
}
function submitLink() {
  linkSelected.value.forEach((no) => sal.linkArchive(no, linkPlan.value.id, { org: linkForm.org, startMonth: linkForm.startMonth }))
  toastOk(`已关联 ${linkSelected.value.length} 名员工并生成社保档案`)
  linkOpen.value = false
}

// 历史版本（方案）
const historyOpen = ref(false)
const historyPlan = ref(null)
const historyRows = computed(() => {
  const p = historyPlan.value
  if (!p) return []
  return [
    { version: 'v3', month: '2026-07', person: p.personRate, company: p.companyRate, by: '陈静' },
    { version: 'v2', month: '2026-01', person: (p.personRate - 0.5).toFixed(1), company: (p.companyRate - 0.8).toFixed(2), by: '陈静' },
    { version: 'v1', month: '2025-07', person: (p.personRate - 1).toFixed(1), company: (p.companyRate - 1.5).toFixed(2), by: '王芳' }
  ]
})
function openParamHistory(p) { historyPlan.value = p; historyOpen.value = true }

function exportPlans() {
  if (!sal.plans.length) return
  const lines = ['方案名称,服务方案,城市,地区,险种,个人比例,企业比例,缴费主体,参保人数,状态']
  sal.plans.forEach((p) => lines.push([p.name, p.serviceFor, p.city, p.district, p.insurances.join('+'), p.personRate, p.companyRate, p.payMode || '自缴', sal.planCounts[p.id] || 0, p.status].join(',')))
  csvDownload('社保方案.csv', lines)
  toastOk('社保方案已导出')
}

// 参保城市概览
const activeCity = ref('北京')
const cityRows = computed(() => cities.map((city) => {
  const plans = sal.plans.filter((p) => p.city === city)
  const archives = sal.archives.filter((a) => plans.some((p) => p.id === a.planId))
  const persons = plans.map((p) => p.personRate)
  const companies = plans.map((p) => p.companyRate)
  const avgBase = archives.length ? archives.reduce((n, a) => n + (a.base || 0), 0) / archives.length : 0
  const amount = archives.reduce((n, a) => {
    const p = plans.find((x) => x.id === a.planId)
    return n + (a.base || 0) * (((p?.personRate || 0) + (p?.companyRate || 0)) / 100)
  }, 0)
  const modes = [...new Set(plans.map((p) => p.payMode || '自缴'))].join(' / ') || '—'
  return {
    city, plans: plans.length, people: archives.length, amount, avgBase, modes,
    personMin: persons.length ? Math.min(...persons) : 0, personMax: persons.length ? Math.max(...persons) : 0,
    companyMin: companies.length ? Math.min(...companies) : 0, companyMax: companies.length ? Math.max(...companies) : 0
  }
}))
const activeCityPlans = computed(() => sal.plans.filter((p) => p.city === activeCity.value))
function exportCities() {
  const lines = ['城市,方案数,参保人数,个人比例区间,企业比例区间,人均基数,月应缴估算,缴费主体']
  cityRows.value.forEach((r) => lines.push([r.city, r.plans, r.people, `${r.personMin}%-${r.personMax}%`, `${r.companyMin}%-${r.companyMax}%`, r.avgBase.toFixed(0), r.amount.toFixed(2), r.modes].join(',')))
  csvDownload('参保城市概览.csv', lines)
  toastOk('参保城市概览已导出')
}

// 城市参数库
const vDraft = reactive({ city: '', status: '' })
const vFilters = reactive({ city: '', status: '' })
const versionFiltered = computed(() => sal.policyVersions.filter((v) => {
  if (vFilters.city && v.city !== vFilters.city) return false
  if (vFilters.status && v.status !== vFilters.status) return false
  return true
}).slice().sort((a, b) => (a.city === b.city ? b.year - a.year : a.city.localeCompare(b.city))))
function resetVersionFilter() { Object.assign(vDraft, { city: '', status: '' }); Object.assign(vFilters, { city: '', status: '' }) }

const versionOpen = ref(false)
const versionCur = ref(null)
function openVersion(v) { versionCur.value = v; versionOpen.value = true }
function activateVersion(v) {
  if (!v) return
  sal.activatePolicyVersion(v.id)
  toastOk(`${v.id} 已设为当前生效版本`)
}

const newVersionOpen = ref(false)
const versionForm = reactive({ city: '北京', year: 2027, from: '2027-07-01', to: '2028-06-30', baseMin: 7012, baseMax: 36204, hfMin: 2486, hfMax: 36204, avg: 12003, status: '草稿', source: '', note: '' })
function openVersionModal(v) {
  if (v) {
    Object.assign(versionForm, {
      city: v.city, year: v.year + 1, from: `${v.year + 1}-07-01`, to: `${v.year + 2}-06-30`,
      baseMin: v.base[0], baseMax: v.base[1], hfMin: v.hf[0], hfMax: v.hf[1], avg: v.avg,
      status: '草稿', source: `${v.city}市人社局 ${v.year + 1} 年度通知（草案）`, note: `由 ${v.id} 复制`
    })
  }
  newVersionOpen.value = true
}
function copyVersion(v) {
  const row = sal.copyPolicyVersion(v.id)
  toastOk(`已复制生成 ${row.id}（草稿）`)
  openVersionModal(row)
}
function submitVersion() {
  if (!versionForm.city || !versionForm.year) { toastWarn('请填写城市与年度'); return }
  if (!(versionForm.baseMin > 0 && versionForm.baseMax >= versionForm.baseMin)) { toastWarn('请检查社保基数上下限'); return }
  const prefix = { 北京: 'BJ', 上海: 'SH', 深圳: 'SZ', 杭州: 'HZ', 成都: 'CD' }[versionForm.city] || 'CS'
  const id = `${prefix}-${versionForm.year}`
  if (sal.policyVersions.some((x) => x.id === id)) { toastWarn(`版本 ${id} 已存在`); return }
  sal.addPolicyVersion({
    id, city: versionForm.city, year: versionForm.year, from: versionForm.from, to: versionForm.to,
    base: [Number(versionForm.baseMin), Number(versionForm.baseMax)],
    hf: [Number(versionForm.hfMin), Number(versionForm.hfMax)],
    avg: Number(versionForm.avg), status: versionForm.status, source: versionForm.source, note: versionForm.note
  })
  if (versionForm.status === '生效中') sal.activatePolicyVersion(id)
  toastOk(`已新增政策版本 ${id}`)
  newVersionOpen.value = false
}

// 年度调基向导
const guideOpen = ref(false)
const guide = reactive({ year: 2027, step: 1, selected: [], effectiveMonth: '2027-07', endMonth: '2027-10' })
const guideCities = computed(() => cities.map((city) => ({
  city,
  active: sal.policyVersions.find((v) => v.city === city && v.status === '生效中') || null,
  draft: sal.policyVersions.find((v) => v.city === city && v.status === '草稿') || null
})))
const guideSelectedRows = computed(() => guideCities.value.filter((r) => guide.selected.includes(r.city) && r.draft))
const guideTrials = computed(() => {
  const rows = []
  guideSelectedRows.value.forEach((r) => {
    const active = r.active
    const draft = r.draft
    if (!draft) return
    const archives = sal.archives.filter((a) => a.city === r.city && a.planId && a.status !== '不适用' && a.status !== '停保')
    archives.forEach((a) => {
      const declare = Number(a.base) || 0
      const oldBase = Math.min(Math.max(declare, active ? active.base[0] : 0), active ? active.base[1] : declare || 0) || declare
      const newBase = Math.min(Math.max(declare, draft.base[0]), draft.base[1])
      const plan = sal.plans.find((p) => p.id === a.planId)
      const personRate = (plan?.personRate || 0) / 100
      const companyRate = (plan?.companyRate || 0) / 100
      const diff = newBase - oldBase
      rows.push({
        empNo: a.empNo, name: a.name, planName: a.planName, declare, oldBase, newBase,
        changed: Math.abs(diff) > 0.5,
        personal: diff * personRate, company: diff * companyRate,
        total: diff * (personRate + companyRate),
        picked: Math.abs(diff) > 0.5,
        city: r.city, startMonth: draft.from.slice(0, 7)
      })
    })
  })
  return rows
})
const guideChanged = computed(() => guideTrials.value.filter((t) => t.changed))
const guidePicked = computed(() => guideChanged.value.filter((t) => t.picked))
const guideMonthAdd = computed(() => guideChanged.value.reduce((n, t) => n + t.total, 0))
const guidePickedAdd = computed(() => guidePicked.value.reduce((n, t) => n + t.total, 0))
function openGuide() {
  guide.year = 2027
  guide.step = 1
  guide.effectiveMonth = '2027-07'
  guide.endMonth = '2027-10'
  guide.selected = guideCities.value.filter((r) => r.draft).map((r) => r.city)
  if (!guide.selected.length) guide.selected = guideCities.value.slice(0, 1).map((r) => r.city)
  guideOpen.value = true
}
function guideNext() {
  if (guide.step === 1 && !guide.selected.length) { toastWarn('请至少选择一个城市'); return }
  if (guide.step === 2) {
    const bad = guideSelectedRows.value.find((r) => !(r.draft.base[0] > 0 && r.draft.base[1] >= r.draft.base[0]))
    if (bad) { toastWarn(`${bad.city} 基数上下限填写有误`); return }
    guide.effectiveMonth = (guideSelectedRows.value[0]?.draft.from || '2027-07-01').slice(0, 7)
    guide.endMonth = `${guide.year}-10`
  }
  if (guide.step < 4) guide.step += 1
}
function guideGenerate() {
  const rows = guidePicked.value
  if (!rows.length) { toastWarn('没有可生成的调基变更'); return }
  const existing = new Set(sal.changes.filter((c) => c.status === '待确认' && (c.subtype === '基数调整' || String(c.content).includes('基数调整'))).map((c) => c.empNo))
  let count = 0
  rows.forEach((r) => {
    if (existing.has(r.empNo)) return
    const a = sal.archives.find((x) => x.empNo === r.empNo)
    sal.addChange({
      empNo: r.empNo, name: r.name, dept: a?.dept || '—', city: r.city, district: '',
      base: r.newBase, from: r.oldBase, to: r.newBase, subtype: '基数调整',
      type: '变更', content: `基数调整 ${money0(r.oldBase)} → ${money0(r.newBase)}`,
      startMonth: r.startMonth, source: '年度调基', sourceDate: '2026-12-14', status: '待确认',
      remark: `${guide.year} 年度调基，按新旧基数上下限重算`, org: a?.org || '', planId: a?.planId || null,
      planName: a?.planName || '', archiveNo: a?.account || '—'
    })
    existing.add(r.empNo)
    count += 1
  })
  // 生效年度草案版本，保证后续台账按新参数计算
  guideSelectedRows.value.forEach((r) => { if (r.draft) sal.activatePolicyVersion(r.draft.id) })
  guideOpen.value = false
  toastOk(`已生成 ${count} 条「基数调整」变更（生效 ${guide.effectiveMonth}），待增减员清单确认`)
}

// 参数覆盖
const overridePlan = ref('')
const overrideIns = ref('')
const activeOverrides = computed(() => sal.overrides.filter((o) => o.status === '生效中').length)
const overrideFiltered = computed(() => sal.overrides.filter((o) => {
  if (overridePlan.value && o.planId !== Number(overridePlan.value)) return false
  if (overrideIns.value && o.ins !== overrideIns.value) return false
  return true
}))
function planName(id) { return sal.plans.find((p) => p.id === id)?.name || '—' }
function isPctKey(key) { return key === 'cRate' || key === 'pRate' }
const overrideOpen = ref(false)
const overrideDetailOpen = ref(false)
const overrideCur = ref(null)
const overrideError = ref('')
const overrideForm = reactive({ planId: 1, ins: '公积金', key: 'cRate', valPct: 7, from: '2026-01-01', to: '2026-12-31', evidence: '', reason: '' })
const overrideKeyOptions = computed(() => OVERRIDE_LABELS[overrideForm.ins] || [])
const overrideLimit = computed(() => OVERRIDE_LIMITS[overrideForm.ins] || { min: 0, max: 1, fmt: '' })
function openOverrideModal() {
  Object.assign(overrideForm, { planId: sal.plans[0]?.id || 1, ins: '公积金', key: 'cRate', valPct: 7, from: '2026-01-01', to: '2026-12-31', evidence: '', reason: '' })
  overrideError.value = ''
  overrideOpen.value = true
}
function submitOverride() {
  overrideError.value = ''
  if (!overrideForm.evidence.trim()) { overrideError.value = '请填写政策依据'; return }
  if (!overrideForm.reason.trim()) { overrideError.value = '请填写申请原因'; return }
  const pct = Number(overrideForm.valPct)
  if (!(pct > 0)) { overrideError.value = '请填写有效的覆盖值'; return }
  const val = pct / 100
  const lim = overrideLimit.value
  if (val < lim.min || val > lim.max) { overrideError.value = `${overrideForm.ins} 允许范围为 ${lim.fmt}`; return }
  if (overrideForm.from && overrideForm.to && overrideForm.to < overrideForm.from) { overrideError.value = '生效止日期不能早于生效起日期'; return }
  const label = (OVERRIDE_LABELS[overrideForm.ins] || []).find((x) => x.key === overrideForm.key)?.label || overrideForm.key
  sal.addOverride({
    planId: Number(overrideForm.planId), ins: overrideForm.ins, key: overrideForm.key, label, val,
    from: overrideForm.from, to: overrideForm.to, evidence: overrideForm.evidence.trim(), reason: overrideForm.reason.trim()
  })
  // 同步写回方案政策参数
  const plan = sal.plans.find((p) => p.id === Number(overrideForm.planId))
  if (plan) {
    const policy = planPolicy(plan).map((r) => (r.ins === overrideForm.ins ? { ...r, [overrideForm.key]: val } : r))
    sal.updatePlan(plan.id, { policy })
  }
  toastOk('覆盖项已保存并生效')
  overrideOpen.value = false
}
function openOverrideDetail(o) { overrideCur.value = o; overrideDetailOpen.value = true }
function revokeOverride(o) {
  sal.revokeOverride(o.id)
  toastOk(`覆盖项 ${o.id} 已停用`)
}
</script>

<style scoped>
.plan-subtabs { margin-bottom: 12px; }
.plan-stats { display: flex; gap: 30px; flex-wrap: wrap; font-size: 13px; color: #595959; }
.plan-stats b { color: #1f1f1f; margin: 0 2px; }
.plan-stats b.is-warn { color: #d46b08; }
.plan-title { display: flex; justify-content: space-between; align-items: baseline; padding: 4px 0 10px; }
.plan-title .ui-text--tertiary { font-size: 12px; }
.plan-tags { display: flex; gap: 4px; flex-wrap: wrap; margin-bottom: 4px; }
.link-head { font-size: 13px; color: #595959; padding-bottom: 8px; }
.pv-filter__ctrl { width: 100% !important; }
.plan-block-head { display: flex; align-items: center; justify-content: space-between; margin: 18px 0 4px; }
.plan-block-ops { display: flex; gap: 8px; }
.plan-sum-line { margin-top: 8px; font-size: 12px; color: #8c8c8c; }
.plan-sum-line b { color: #1f1f1f; }
.ui-btn--link.ui-btn--danger { background: transparent; border-color: transparent; color: #ff4d4f; padding: 0; }
.ui-btn--link.ui-btn--danger:hover { background: transparent; color: #ff7875; }
.city-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 12px; }
.city-card { padding: 14px 16px; cursor: pointer; transition: border-color .15s, box-shadow .15s; border: 1px solid transparent; }
.city-card:hover, .city-card.is-on { border-color: #003eb3; box-shadow: 0 2px 10px rgba(0, 62, 179, .08); }
.city-card__head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
.city-card__main { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 8px; }
.city-card__num { font-size: 24px; font-weight: 600; font-family: var(--font-number); }
.city-card__unit { font-size: 12px; color: #8c8c8c; margin-left: 4px; }
.city-card__amount { font-size: 12px; color: #595959; }
.city-card__meta { display: flex; flex-direction: column; gap: 2px; font-size: 12px; color: #8c8c8c; }
.guide-steps { display: flex; gap: 8px; margin-bottom: 16px; flex-wrap: wrap; }
.guide-step { display: flex; align-items: center; gap: 6px; padding: 5px 10px; border-radius: 14px; background: #f5f5f5; color: #8c8c8c; font-size: 12px; }
.guide-step__idx { width: 18px; height: 18px; border-radius: 50%; display: grid; place-items: center; background: #d9d9d9; color: #fff; font-size: 11px; }
.guide-step.is-on { background: #eef4ff; color: #003eb3; }
.guide-step.is-on .guide-step__idx { background: #003eb3; }
.guide-step.is-done { color: #389e0d; }
.guide-step.is-done .guide-step__idx { background: #52c41a; }
.guide-sum { display: flex; gap: 18px; flex-wrap: wrap; padding: 10px 12px; margin-top: 10px; background: #fafafa; border-radius: 6px; font-size: 12px; color: #595959; }
.guide-sum b { color: #1f1f1f; }
</style>
