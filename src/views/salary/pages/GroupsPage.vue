<template>
  <div>
    <!-- 列表 -->
    <template v-if="view === 'list'">
      <PageHead title="配置算薪表">
        <button type="button" class="ui-btn ui-btn--primary" @click="openEditor()">＋ 新建薪资组</button>
      </PageHead>

      <div class="ui-card" style="margin-bottom: 12px">
        <div class="ui-card__body">
          <div class="pv-filters" style="margin-bottom: 0">
            <div class="pv-filter">
              <span class="pv-filter__label">薪资组名称 / 编码</span>
              <input v-model="filters.kw" class="ui-input" style="width: 200px" placeholder="如 总部月薪制" />
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">状态</span>
              <select v-model="filters.status" class="ui-select" style="width: 110px">
                <option value="">全部状态</option>
                <option value="启用">启用</option>
                <option value="停用">停用</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">人员维度</span>
              <select v-model="filters.dim" class="ui-select" style="width: 140px">
                <option value="">全部维度</option>
                <option value="company">本公司员工</option>
                <option value="client">客户员工</option>
              </select>
            </div>
            <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="resetFilters">重置</button>
            <span class="grp-count">共 {{ filtered.length }} 个薪资组</span>
          </div>
        </div>
      </div>

      <div class="ui-card">
        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead>
              <tr>
                <th style="width: 210px">薪资组</th>
                <th style="width: 210px">算薪人员</th>
                <th style="width: 150px">报税与折算</th>
                <th style="width: 150px">算薪规则</th>
                <th style="width: 80px">状态</th>
                <th style="width: 110px">已核算</th>
                <th style="width: 210px">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="g in pageRows" :key="g.id">
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-strong">{{ g.name }}</div>
                    <div class="pv-cell__sub pv-num">{{ g.code }} · {{ g.taxEntity }}</div>
                  </div>
                </td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main">
                      <span class="pv-strong">{{ memberCount(g) }}</span> 人
                      <span v-if="groupDim(g) === 'client'" class="sal-mini-tag is-blue" style="margin-left: 4px">客户</span>
                    </div>
                    <div class="pv-cell__sub">{{ dimText(g) }}</div>
                  </div>
                </td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main">{{ g.taxCycle }}</div>
                    <div class="pv-cell__sub">{{ g.cycle || '自然月' }} · {{ g.adjust || '无' }}</div>
                  </div>
                </td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main">
                      <span class="sal-mini-tag" :class="g.mode === 'Excel' ? 'is-warn' : 'is-blue'">{{ g.mode === 'Excel' ? 'Excel 配置' : '页面公式' }}</span>
                    </div>
                    <div class="pv-cell__sub">{{ g.sheet || '—' }}</div>
                  </div>
                </td>
                <td><UiTag :text="g.status" /></td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-num">{{ runCountOf(g) }} 期</div>
                    <div class="pv-cell__sub">{{ g.creator || '—' }} 创建</div>
                  </div>
                </td>
                <td>
                  <div class="pv-ops">
                    <button type="button" class="ui-btn ui-btn--link" @click="openDetail(g)">详情</button>
                    <button type="button" class="ui-btn ui-btn--link" @click="openEditor(g)">编辑</button>
                    <button type="button" class="ui-btn ui-btn--link" @click="copyGroup(g)">复制</button>
                    <button type="button" class="ui-btn ui-btn--link" @click="toggleStatus(g)">{{ g.status === '启用' ? '停用' : '启用' }}</button>
                    <button type="button" class="ui-btn ui-btn--link sal-danger" @click="askDelete(g)">删除</button>
                  </div>
                </td>
              </tr>
              <tr v-if="!pageRows.length"><td colspan="7"><div class="pv-empty-cell">没有符合条件的薪资组</div></td></tr>
            </tbody>
          </table>
        </div>
        <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
      </div>
    </template>

    <!-- 详情 -->
    <template v-else-if="view === 'detail' && detailGroup">
      <button type="button" class="pv-detail-back" @click="backToList">← 返回配置算薪表</button>
      <div class="pv-detail-head" style="margin-top: 10px">
        <div>
          <div class="pv-detail-name">
            {{ detailGroup.name }}
            <UiTag :text="detailGroup.status" style="margin-left: 6px; vertical-align: middle" />
            <span v-if="groupDim(detailGroup) === 'client'" class="sal-mini-tag is-blue" style="margin-left: 4px">客户</span>
          </div>
          <div class="pv-detail-sub">{{ detailGroup.code }} · {{ detailGroup.taxEntity }} · {{ detailGroup.creator || '—' }} 创建于 {{ detailGroup.createdAt || '—' }}</div>
        </div>
        <div class="grp-detail-act">
          <button type="button" class="ui-btn ui-btn--default" @click="openEditor(detailGroup)">编辑配置</button>
          <button type="button" class="ui-btn ui-btn--default" @click="copyGroup(detailGroup)">复制薪资组</button>
          <button type="button" class="ui-btn ui-btn--default" @click="toggleStatus(detailGroup)">{{ detailGroup.status === '启用' ? '停用' : '启用' }}</button>
          <button type="button" class="ui-btn ui-btn--primary" @click="goRun">去一键算薪</button>
        </div>
      </div>

      <div class="ui-card">
        <div class="ui-card__body">
          <div class="sal-sub-title" style="margin-top: 0">基本信息</div>
          <div class="ui-desc pv-kv pv-kv--4">
            <div class="ui-desc__item"><div class="ui-desc__label">薪资组编码</div><div class="ui-desc__value pv-num">{{ detailGroup.code }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">人员维度</div><div class="ui-desc__value">{{ groupDim(detailGroup) === 'client' ? '客户员工（按客户出账）' : '本公司员工（计入本公司成本）' }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">客户</div><div class="ui-desc__value">{{ groupDim(detailGroup) === 'client' ? (detailClientName || detailGroup.clientName || '—') : '—' }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">服务方案</div><div class="ui-desc__value">{{ groupDim(detailGroup) === 'client' ? `${detailGroup.planCode || '未选方案'} · ${detailGroup.planName || '—'}${detailGroup.planVer ? `（${detailGroup.planVer}）` : ''}` : '—' }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">方案有效期 / 城市</div><div class="ui-desc__value">{{ groupDim(detailGroup) === 'client' ? `${detailGroup.planTo || '—'} · ${detailGroup.planCity || '—'}` : '—' }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">部门 / 项目</div><div class="ui-desc__value">{{ (detailGroup.depts || []).join('、') || '—' }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">部门范围成员</div><div class="ui-desc__value">{{ detailMembers.length }} 人</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">无需算薪人员</div><div class="ui-desc__value">{{ (detailGroup.exclude || []).join('、') || '无' }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">报税周期</div><div class="ui-desc__value">{{ detailGroup.taxCycle }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">报税主体</div><div class="ui-desc__value">{{ detailGroup.taxEntity }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">计薪周期</div><div class="ui-desc__value">{{ detailGroup.cycle || '自然月' }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">调薪折算规则</div><div class="ui-desc__value">{{ detailGroup.adjust || '无' }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">计薪规则方式</div><div class="ui-desc__value">{{ detailGroup.mode === 'Excel' ? 'Excel 配置' : '页面公式' }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">算薪模板</div><div class="ui-desc__value">{{ detailGroup.sheet || '—' }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">计税方式</div><div class="ui-desc__value">累计预扣法</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">已核算期数</div><div class="ui-desc__value pv-num">{{ runCountOf(detailGroup) }} 期</div></div>
          </div>
          <div v-if="detailGroup.mode === 'Excel'" class="sal-info-box" style="margin-bottom: 0">
            <span class="sal-info-box__icon">i</span>
            <span>该薪资组采用 Excel 配置模式，算薪工作区按上传的算薪表取值{{ detailGroup.excelFile ? `（当前文件：${detailGroup.excelFile}）` : '' }}；锁定结果后可生成薪资账单。</span>
          </div>
        </div>
      </div>

      <div class="ui-card" style="margin-top: 12px">
        <div class="ui-card__body">
          <div class="sal-sub-title" style="margin-top: 0">算薪成员 <span class="sal-sub-title__extra">共 {{ detailMembers.length }} 人 · 按人员维度与部门范围自动匹配{{ (detailGroup.exclude || []).length ? `，已排除 ${detailGroup.exclude.join('、')}` : '' }}</span></div>
          <div class="pv-table-wrap">
            <table class="ui-table ui-table--wide">
              <thead>
                <tr><th style="width: 86px">工号</th><th style="width: 96px">姓名</th><th style="width: 120px">部门</th><th style="width: 140px">岗位</th><th style="width: 100px">用工类型</th><th style="width: 110px">入职日期</th></tr>
              </thead>
              <tbody>
                <tr v-for="e in detailMembers" :key="e.no">
                  <td class="pv-num">{{ e.no }}</td>
                  <td class="pv-strong">{{ e.name }}</td>
                  <td>{{ e.dept }}</td>
                  <td>{{ e.position || '—' }}</td>
                  <td>{{ e.type }}</td>
                  <td class="pv-num">{{ e.hireDate || '—' }}</td>
                </tr>
                <tr v-if="!detailMembers.length"><td colspan="6"><div class="pv-empty-cell">当前条件下没有匹配的算薪成员</div></td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="ui-card" style="margin-top: 12px">
        <div class="ui-card__body">
          <div class="sal-sub-title" style="margin-top: 0">算薪项与公式配置 <span class="sal-sub-title__extra">共 {{ detailItems.length }} 项 · {{ detailGroup.mode === 'Excel' ? 'Excel 配置' : '页面公式' }}</span></div>
          <div class="pv-table-wrap">
            <table class="ui-table ui-table--wide">
              <thead>
                <tr><th style="width: 150px">薪资项</th><th style="width: 110px">编码</th><th style="width: 110px">所属类别</th><th style="width: 80px">数据来源</th><th>计算公式 / 取数说明</th></tr>
              </thead>
              <tbody>
                <tr v-for="it in detailItems" :key="it.id">
                  <td class="pv-strong">{{ it.name }}</td>
                  <td class="pv-num">{{ it.code }}</td>
                  <td>{{ it.category }}</td>
                  <td><span class="sal-mini-tag" :class="srcClass(it.source)">{{ it.source }}</span></td>
                  <td>
                    <span v-if="detailFormula(it)" class="grp-formula-text">{{ detailFormula(it) }}</span>
                    <span v-else class="ui-text--tertiary">—</span>
                  </td>
                </tr>
                <tr v-if="!detailItems.length"><td colspan="5"><div class="pv-empty-cell">该薪资组暂未配置薪资项</div></td></tr>
              </tbody>
            </table>
          </div>
          <div class="sal-note">公式修改与薪资项勾选可在「编辑配置」中调整；报税周期、报税主体与调薪折算规则在算薪取数时生效。</div>
        </div>
      </div>
    </template>

    <!-- 三步编辑器 -->
    <template v-else-if="view === 'editor'">
      <div class="grp-head">
        <button type="button" class="ui-btn ui-btn--default" @click="cancelEditor">← 返回配置算薪表</button>
        <div class="grp-head__title">
          <span class="pv-strong">{{ editingId ? '编辑薪资组' : '新建薪资组' }}</span>
          <span class="sal-muted">· {{ form.name || '未命名' }}</span>
          <UiTag :text="form.status" />
        </div>
      </div>

      <div class="sal-steps">
        <template v-for="(t, i) in stepTitles" :key="t">
          <button type="button" class="sal-step" :class="{ 'is-on': step === i, 'is-done': step > i }" @click="goStep(i)">
            <span class="sal-step__no">{{ step > i ? '✓' : i + 1 }}</span>{{ t }}
          </button>
          <span v-if="i < stepTitles.length - 1" class="sal-step__sep">›</span>
        </template>
      </div>

      <!-- 步骤 1 基本信息 -->
      <template v-if="step === 0">
        <div class="ui-card">
          <div class="ui-card__body">
            <div class="sal-editor-sec">基本信息</div>
            <div class="sal-form-grid sal-form-grid--3">
              <div class="ui-field">
                <div class="ui-field__label">薪资组名称<span class="sal-req">*</span></div>
                <input v-model="form.name" class="ui-input" maxlength="20" placeholder="如 华东销售提成组" />
                <div v-if="showErrs && step1Errs.name" class="ui-field__error">{{ step1Errs.name }}</div>
              </div>
              <div class="ui-field">
                <div class="ui-field__label">薪资组编码<span class="sal-req">*</span></div>
                <input v-model="form.code" class="ui-input" placeholder="如 SG-SALE-002" />
                <div v-if="showErrs && step1Errs.code" class="ui-field__error">{{ step1Errs.code }}</div>
              </div>
              <div class="ui-field">
                <div class="ui-field__label">状态</div>
                <div class="sal-radio-row" style="padding-top: 7px">
                  <UiTag :text="form.status" />
                  <span class="sal-muted" style="font-size: 12px">保存草稿为停用，保存薪资组为启用</span>
                </div>
              </div>
            </div>

            <div class="sal-editor-sec">报税与计薪</div>
            <div class="sal-form-grid sal-form-grid--3">
              <div class="ui-field">
                <div class="ui-field__label">报税周期<span class="sal-req">*</span></div>
                <select v-model="form.taxCycle" class="ui-select">
                  <option v-for="t in TAX_PERIODS" :key="t" :value="t">{{ t }}</option>
                </select>
              </div>
              <div class="ui-field">
                <div class="ui-field__label">报税主体<span class="sal-req">*</span></div>
                <select v-model="form.taxEntity" class="ui-select">
                  <option v-for="t in TAX_ENTITIES" :key="t" :value="t">{{ t }}</option>
                </select>
              </div>
              <div class="ui-field">
                <div class="ui-field__label">计薪周期</div>
                <select v-model="form.cycle" class="ui-select">
                  <option value="自然月">自然月（每月 1 日至月末）</option>
                  <option value="按排班月">按排班月（排班周期）</option>
                </select>
              </div>
              <div class="ui-field">
                <div class="ui-field__label">调薪折算规则</div>
                <select v-model="form.adjust" class="ui-select">
                  <option v-for="t in ADJUST_MODES" :key="t" :value="t">{{ t }}</option>
                </select>
              </div>
              <div class="ui-field" style="grid-column: span 2">
                <div class="ui-field__label">计薪规则设定方式</div>
                <div class="sal-radio-row">
                  <label><input v-model="form.mode" type="radio" value="页面公式" /> 页面公式配置</label>
                  <label><input v-model="form.mode" type="radio" value="Excel" /> Excel 算薪表配置</label>
                </div>
                <div class="sal-muted" style="font-size: 12px; margin-top: 4px">{{ form.mode === 'Excel' ? '按上传的 Excel 算薪表取值，适合客户提供固定算薪表的外包项目' : '在「算薪规则」中维护各薪资项公式，保存前可按示例员工试算' }}</div>
              </div>
            </div>

            <div class="sal-editor-sec">人员范围</div>
            <div class="ui-field">
              <div class="ui-field__label">人员维度<span class="sal-req">*</span></div>
              <div class="sal-radio-row">
                <label><input v-model="form.dim" type="radio" value="company" @change="onDimChange" /> 本公司员工（计入本公司成本）</label>
                <label><input v-model="form.dim" type="radio" value="client" @change="onDimChange" /> 客户员工（岗位外包 / 劳务派遣，按客户账单出账）</label>
              </div>
            </div>

            <template v-if="form.dim === 'client'">
              <div class="sal-form-grid sal-form-grid--3" style="margin-top: 10px">
                <div class="ui-field">
                  <div class="ui-field__label">所属客户<span class="sal-req">*</span></div>
                  <select v-model="form.clientId" class="ui-select" @change="onClientChange">
                    <option value="">请选择客户</option>
                    <option v-for="c in CLIENTS" :key="c.id" :value="c.id">{{ c.short }} · {{ c.name }}</option>
                  </select>
                  <div v-if="showErrs && step1Errs.client" class="ui-field__error">{{ step1Errs.client }}</div>
                </div>
                <div class="ui-field">
                  <div class="ui-field__label">服务方案<span class="sal-req">*</span></div>
                  <select v-model="form.planId" class="ui-select" @change="onPlanChange">
                    <option value="">请选择服务方案</option>
                    <option v-for="p in planOptions" :key="p.id" :value="p.id" :disabled="p.status !== '已生效'">{{ p.code }} · {{ p.name }}（{{ p.status }}）</option>
                  </select>
                  <div v-if="showErrs && step1Errs.plan" class="ui-field__error">{{ step1Errs.plan }}</div>
                </div>
                <div class="ui-field">
                  <div class="ui-field__label">方案信息</div>
                  <div v-if="selectedPlan" class="grp-plan-meta">
                    <div><b>{{ selectedPlan.code }}</b> · {{ selectedPlan.version }} · {{ selectedPlan.status }}</div>
                    <div>{{ selectedPlan.from }} ~ {{ selectedPlan.to }} · {{ selectedPlan.city }}</div>
                    <div class="grp-plan-items">
                      <span v-for="x in selectedPlan.items" :key="x.name" class="sal-mini-tag" :class="x.owner === '薪资' ? 'is-blue' : 'is-gray'">{{ x.name }}</span>
                    </div>
                  </div>
                  <div v-else class="sal-muted" style="font-size: 12px; padding-top: 8px">选择方案后显示版本、有效期与服务项</div>
                </div>
              </div>
              <div v-if="selectedPlan && planNoPayroll" class="sal-warn-box" style="margin-top: 10px">
                <span class="sal-warn-box__icon">!</span>
                <span>方案 {{ selectedPlan.code }}「{{ selectedPlan.name }}」的服务项里没有「工资代发」，无法用于客户算薪账单，请更换方案。</span>
              </div>
              <div v-if="selectedPlan && planNearExpire" class="sal-warn-box" style="margin-top: 10px">
                <span class="sal-warn-box__icon">!</span>
                <span>服务方案将于 {{ selectedPlan.to }} 到期，请确认续签后再用于客户算薪与出账。</span>
              </div>
            </template>

            <div class="ui-field" style="margin-top: 12px">
              <div class="ui-field__label">部门 / 项目<span class="sal-req">*</span> <span class="sal-muted" style="font-weight: 400; font-size: 12px">{{ form.dim === 'client' ? '部门来自所选客户在服部门' : '选择本公司部门，按部门成员自动匹配算薪人员' }}</span></div>
              <div class="sal-check-grid sal-check-grid--4">
                <label v-for="d in deptOptions" :key="d.name" class="sal-check-item" :class="{ 'is-on': form.depts.includes(d.name) }">
                  <input type="checkbox" :checked="form.depts.includes(d.name)" @change="toggleDept(d.name)" />
                  <span class="sal-check-item__body">
                    <span class="sal-check-item__main">{{ d.name }}</span>
                    <span class="sal-check-item__sub">在册 {{ d.count }} 人</span>
                  </span>
                </label>
              </div>
              <div v-if="!deptOptions.length" class="sal-note">{{ form.dim === 'client' ? '请先选择客户' : '暂无可选部门' }}</div>
              <div v-if="showErrs && step1Errs.depts" class="ui-field__error">{{ step1Errs.depts }}</div>
            </div>

            <div class="ui-field" style="margin-top: 12px; max-width: 640px">
              <div class="ui-field__label">无需算薪人员</div>
              <input v-model="form.excludeText" class="ui-input" placeholder="多个姓名用顿号或逗号分隔，如 钱伟、林晓" />
              <div class="sal-muted" style="font-size: 12px; margin-top: 4px">该部分人员即使属于所选部门 / 项目也不参与本薪资组算薪（如已离职待办、停薪留职等）。</div>
            </div>
          </div>
        </div>
      </template>

      <!-- 步骤 2 薪资项配置 -->
      <template v-else-if="step === 1">
        <div class="ui-card">
          <div class="ui-card__body">
            <div class="sal-editor-sec">算薪模板</div>
            <div class="grp-tpl-row">
              <button v-for="t in SHEET_TPL" :key="t" type="button" class="ui-btn" :class="form.sheet === t ? 'ui-btn--primary' : 'ui-btn--default'" @click="applyTpl(t)">{{ t }}</button>
              <span class="sal-muted" style="font-size: 12px; align-self: center">{{ tplDesc }}</span>
            </div>

            <div class="sal-editor-sec">薪资项配置 <span class="sal-sub-title__extra">已选 {{ form.selected.length }} / {{ sal.items.length }} 项</span></div>
            <div class="grp-picker">
              <div class="grp-cat">
                <button type="button" class="grp-cat__i" :class="{ 'is-on': activeCat === '' }" @click="activeCat = ''">
                  <span>全部薪资项</span><span class="grp-cat__n">{{ form.selected.length }}/{{ sal.items.length }}</span>
                </button>
                <button v-for="c in sal.categories" :key="c.id" type="button" class="grp-cat__i" :class="{ 'is-on': activeCat === c.id }" @click="activeCat = c.id">
                  <span>{{ c.name }}</span><span class="grp-cat__n">{{ catStat[c.id].sel }}/{{ catStat[c.id].total }}</span>
                </button>
              </div>
              <div>
                <div class="sal-check-grid sal-check-grid--4">
                  <label v-for="it in pickerItems" :key="it.id" class="sal-check-item" :class="{ 'is-on': form.selected.includes(it.id), 'is-disabled': !!lockReason(it) }">
                    <input type="checkbox" :checked="form.selected.includes(it.id)" :disabled="!!lockReason(it)" @change="toggleItem(it)" />
                    <span class="sal-check-item__body">
                      <span class="sal-check-item__main">{{ it.name }}</span>
                      <span class="sal-check-item__sub">{{ it.code }} · {{ it.source }}</span>
                    </span>
                    <span v-if="lockReason(it)" class="sal-mini-tag is-gray">{{ lockReason(it) }}</span>
                  </label>
                </div>
                <div v-if="!pickerItems.length" class="pv-empty-cell">该类别下暂无薪资项</div>
                <div class="sal-note">社保公积金、应发、实发与个税为系统默认项，始终参与算薪；勾选「绩效奖金」时自动引用并锁定「绩效基数」「绩效系数」。未勾选的薪资项不参与该薪资组的计算与工资表展示。</div>
                <div v-if="showErrs && !form.selected.length" class="ui-field__error">请至少选择一个薪资项</div>
              </div>
            </div>
          </div>
        </div>
      </template>

      <!-- 步骤 3 算薪规则 -->
      <template v-else>
        <div class="ui-card">
          <div class="ui-card__body">
            <div class="sal-editor-sec">
              算薪规则 · {{ form.mode === 'Excel' ? 'Excel 配置' : '页面公式' }}
              <span class="sal-sub-title__extra">模板：{{ form.sheet }} · 已选 {{ selectedItems.length }} 项</span>
            </div>

            <template v-if="form.mode === 'Excel'">
              <div class="sal-upload">
                <div>{{ form.excelFile || '点击选择算薪 Excel 文件，或拖拽到此处' }}</div>
                <small>Excel 首行为薪资项表头（与薪资项名称一致），首列工号；未出现在表中的薪资项按系统默认公式计算</small>
                <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="form.excelFile = `算薪表_${form.sheet}.xlsx`">选择文件</button>
              </div>
              <div class="sal-note">当前为 Excel 配置模式：算薪工作区按上传的算薪表取值；下表展示本组启用的薪资项与对应取数说明。</div>
            </template>
            <template v-else>
              <div class="sal-info-box">
                <span class="sal-info-box__icon">i</span>
                <span>固定薪资项与考勤项取数自花名册 / 考勤月报；浮动薪资项可按公式计算，公式支持四则运算、ROUND / MIN / MAX / IF 及已启用薪资项名称。右侧试算值按本组首位员工（{{ previewName }}）当前取数实时计算，仅作配置校验，不影响实际算薪。</span>
              </div>
            </template>

            <div class="pv-table-wrap">
              <table class="ui-table ui-table--wide">
                <thead>
                  <tr>
                    <th style="width: 140px">薪资项</th>
                    <th style="width: 110px">所属类别</th>
                    <th style="width: 76px">来源</th>
                    <th>公式 / 取数说明</th>
                    <th style="width: 160px" class="sal-num">试算值（{{ previewName }}）</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="it in selectedItems" :key="it.id">
                    <td>
                      <div class="pv-strong">{{ it.name }}</div>
                      <div class="pv-cell__sub pv-num">{{ it.code }}</div>
                    </td>
                    <td>{{ it.category }}</td>
                    <td><span class="sal-mini-tag" :class="srcClass(it.source)">{{ it.source }}</span></td>
                    <td>
                      <template v-if="form.mode !== 'Excel' && isEditable(it)">
                        <textarea class="ui-textarea grp-formula" rows="2" :value="formulaOf(it)" @input="onFormula(it, $event)"></textarea>
                        <div v-if="trialOf(it) && !trialOf(it).ok" class="sal-trial-val is-error">{{ trialOf(it).error }}</div>
                      </template>
                      <span v-else class="grp-formula-text">{{ displayDesc(it) }}</span>
                    </td>
                    <td class="sal-num">
                      <template v-if="form.mode !== 'Excel' && isEditable(it)">
                        <span v-if="trialOf(it) && trialOf(it).ok" class="sal-trial-val">￥{{ money(trialOf(it).value) }}</span>
                        <span v-else class="sal-trial-val is-error">无法试算</span>
                      </template>
                      <span v-else class="ui-text--tertiary">—</span>
                    </td>
                  </tr>
                  <tr v-if="!selectedItems.length"><td colspan="5"><div class="pv-empty-cell">尚未选择薪资项，请返回上一步配置</div></td></tr>
                </tbody>
              </table>
            </div>
            <div class="sal-note">页面公式模式下，保存前会校验所有可编辑公式非空且可试算；公式修改仅作用于本薪资组，不影响「薪资项管理」中的默认公式。</div>
          </div>
        </div>
      </template>

      <div class="sal-footbar">
        <div class="sal-footbar__info">
          <span>步骤 {{ step + 1 }} / 3 · {{ stepTitles[step] }}</span>
          <span class="sal-muted">已选 {{ form.selected.length }} 个薪资项 · {{ form.dim === 'client' ? `客户员工${form.clientName ? `（${form.clientName}）` : ''}` : '本公司员工' }}</span>
        </div>
        <div class="sal-footbar__act">
          <button type="button" class="ui-btn ui-btn--default" @click="cancelEditor">取消</button>
          <button v-if="step > 0" type="button" class="ui-btn ui-btn--default" @click="prevStep">上一步</button>
          <button type="button" class="ui-btn ui-btn--default" @click="saveDraft">保存草稿</button>
          <button v-if="step < 2" type="button" class="ui-btn ui-btn--primary" @click="nextStep">下一步</button>
          <button v-if="step === 2" type="button" class="ui-btn ui-btn--primary" @click="saveGroup">保存薪资组</button>
        </div>
      </div>
    </template>

    <!-- 删除确认 -->
    <UiModal v-model="delModal" title="删除薪资组">
      <template v-if="delTarget">
        <div v-if="delBlocked" class="sal-warn-box is-danger">
          <span class="sal-warn-box__icon">!</span>
          <span>薪资组「{{ delTarget.name }}」已有 {{ runCountOf(delTarget) }} 期核算记录，<b>不能删除</b>；如不再使用可将其停用，历史核算与账单不受影响。</span>
        </div>
        <div v-else class="sal-warn-box">
          <span class="sal-warn-box__icon">!</span>
          <span>删除后该薪资组配置不可恢复。{{ memberCount(delTarget) ? `组内 ${memberCount(delTarget)} 名成员将不再按本组算薪，成员本身保留在花名册中。` : '' }}如只是暂停使用，建议改为「停用」。</span>
        </div>
        <div class="sal-detail-grid">
          <div class="sal-kv"><span class="sal-kv__label">薪资组</span><span class="sal-kv__value">{{ delTarget.name }}（{{ delTarget.code }}）</span></div>
          <div class="sal-kv"><span class="sal-kv__label">人员维度</span><span class="sal-kv__value">{{ dimText(delTarget) }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">算薪成员</span><span class="sal-kv__value">{{ memberCount(delTarget) }} 人</span></div>
          <div class="sal-kv"><span class="sal-kv__label">核算记录</span><span class="sal-kv__value">{{ runCountOf(delTarget) }} 期</span></div>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="delModal = false">{{ delBlocked ? '知道了' : '取消' }}</button>
        <button v-if="!delBlocked" type="button" class="ui-btn ui-btn--danger" @click="confirmDelete">确认删除</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { usePeopleStore } from '@/stores/people'
import { useSalaryStore } from '@/stores/salary'
import {
  CLIENTS, SHEET_TPL, TAX_PERIODS, ADJUST_MODES, TAX_ENTITIES,
  groupDim, groupDepts, dimText, groupIdOfEmp, clientById, planById, plansOf, planHasItem,
  calcPayslip
} from '../seed'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { toastOk, toastWarn, toastErr } from '@/utils/toast'

const router = useRouter()
const people = usePeopleStore()
const sal = useSalaryStore()
onMounted(() => sal.ensureSeeded(people.employees))

function money(n) {
  return Number(n || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

/* ---------------- 模板与工具 ---------------- */
const TPL_CODES = {
  '无绩效奖金版': [
    'empNo', 'name', 'dept', 'joinDate', 'stdDays', 'actualDays', 'absent', 'personalLeave', 'sick', 'late', 'gapDays',
    'base', 'post', 'allowance', 'otPay', 'leaveDeduct', 'sickDeduct', 'absentDeduct', 'lateDeduct',
    'siBase', 'fundBase', 'siPension', 'siMedical', 'siUnemp', 'siFund', 'siPersonal', 'gross', 'tax', 'net'
  ],
  '有绩效奖金版': [
    'empNo', 'name', 'dept', 'joinDate', 'stdDays', 'actualDays', 'absent', 'personalLeave', 'sick', 'late', 'gapDays',
    'base', 'post', 'allowance', 'perfBase', 'perf', 'perfCoef', 'otPay',
    'leaveDeduct', 'sickDeduct', 'absentDeduct', 'lateDeduct',
    'siBase', 'fundBase', 'siPension', 'siMedical', 'siUnemp', 'siFund', 'siPersonal', 'gross', 'tax', 'net'
  ],
  '自定义算薪表-外包': [
    'empNo', 'name', 'dept', 'actualDays', 'overtime', 'base', 'post', 'otPay',
    'siBase', 'siPension', 'siMedical', 'siUnemp', 'siPersonal', 'gross', 'tax', 'net'
  ]
}
const TPL_DESC = {
  '无绩效奖金版': '适用于工厂时薪、实习兼职等不发放绩效奖金的薪资组',
  '有绩效奖金版': '适用于总部月薪、销售提成等含绩效奖金与绩效系数的薪资组',
  '自定义算薪表-外包': '适用于岗位外包 / 劳务派遣等按客户算薪表精简取数、由 Excel 配置的薪资组'
}
const SRC_CLASS = { '同步': 'is-blue', '导入': 'is-warn', '公式': 'is-green', '内置': 'is-gray' }
const srcClass = (s) => SRC_CLASS[s] || 'is-gray'

function templateIds(tpl) {
  const codes = TPL_CODES[tpl] || TPL_CODES['有绩效奖金版']
  return sal.items.filter((it) => codes.includes(it.code)).map((it) => it.id)
}
function parseExclude(text) {
  return String(text || '').split(/[、,，\s]+/).map((s) => s.trim()).filter(Boolean)
}
function descOf(it) {
  if (it.source === '同步') {
    return ['base', 'post', 'allowance', 'perfBase'].includes(it.code) ? '取自定薪调薪结果（花名册）' : '同步自花名册 / 考勤 / 社保模块'
  }
  if (it.source === '导入') return it.code === 'perfCoef' ? '绩效模块同步或手工填写' : '按员工导入'
  if (it.source === '内置') return it.formula || '系统内置，不可修改'
  return '—'
}
function isEditable(it) {
  return (it.cat === 'float' && it.source === '公式') || it.code === 'perf'
}

/* ---------------- 成员计算 ---------------- */
function groupMembers(g) {
  if (!g) return []
  const excluded = new Set(g.exclude || [])
  const map = new Map()
  people.employees.forEach((e) => {
    if (groupIdOfEmp(e) === g.id || (g.people || []).includes(e.no)) map.set(e.no, e)
  })
  const deptSet = new Set(g.depts || [])
  people.employees.forEach((e) => {
    if (deptSet.has(e.dept) && !map.has(e.no)) map.set(e.no, e)
  })
  return [...map.values()].filter((e) => !excluded.has(e.name))
}
function memberCount(g) {
  return groupMembers(g).length
}
function runCountOf(g) {
  if (!g) return 0
  const actual = sal.runs.filter((r) => r.groupId === g.id).length
  return Math.max(actual, Number(g.runs || 0))
}

/* ---------------- 列表 ---------------- */
const view = ref('list')
const filters = reactive({ kw: '', status: '', dim: '' })
const page = ref(1)
const size = ref(10)
const filtered = computed(() => sal.groups.filter((g) => {
  const kw = filters.kw.trim().toLowerCase()
  if (kw && !`${g.name} ${g.code}`.toLowerCase().includes(kw)) return false
  if (filters.status && g.status !== filters.status) return false
  if (filters.dim && groupDim(g) !== filters.dim) return false
  return true
}))
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))
watch(filters, () => { page.value = 1 }, { deep: true })
watch(size, () => { page.value = 1 })
function resetFilters() {
  filters.kw = ''
  filters.status = ''
  filters.dim = ''
}
function backToList() {
  view.value = 'list'
  detailId.value = 0
}
function copyGroup(g) {
  const c = sal.copyGroup(g.id)
  if (!c) return toastErr('复制失败')
  toastOk(`已复制为「${c.name}」，默认为停用状态，可按需调整后启用`)
}
function toggleStatus(g) {
  const next = g.status === '启用' ? '停用' : '启用'
  sal.updateGroup(g.id, { status: next })
  toastOk(`薪资组「${g.name}」已${next}`)
}
function goRun() {
  router.push('/m/salary/一键算薪')
}

/* 删除 */
const delModal = ref(false)
const delTarget = ref(null)
const delBlocked = computed(() => !!delTarget.value && (sal.runs.some((r) => r.groupId === delTarget.value.id) || (delTarget.value.runs || 0) > 0))
function askDelete(g) {
  delTarget.value = g
  delModal.value = true
}
function confirmDelete() {
  if (!delTarget.value) return
  const res = sal.removeGroup(delTarget.value.id)
  if (!res.ok) {
    toastWarn(res.message)
    delModal.value = false
    return
  }
  const name = delTarget.value.name
  delModal.value = false
  toastOk(`薪资组「${name}」已删除`)
  if (view.value === 'detail' && detailId.value === delTarget.value.id) backToList()
  delTarget.value = null
  if (page.value > 1 && !pageRows.value.length) page.value -= 1
}

/* ---------------- 详情 ---------------- */
const detailId = ref(0)
const detailGroup = computed(() => sal.groups.find((g) => g.id === detailId.value) || null)
const detailClientName = computed(() => (detailGroup.value ? (clientById(detailGroup.value.clientId)?.name || '') : ''))
const detailMembers = computed(() => (detailGroup.value ? groupMembers(detailGroup.value) : []))
const detailItems = computed(() => {
  const g = detailGroup.value
  if (!g) return []
  const ids = g.items && g.items.length ? g.items : templateIds(g.sheet || '有绩效奖金版')
  return sal.items.filter((it) => ids.includes(it.id))
})
function detailFormula(it) {
  const g = detailGroup.value
  if (!g) return ''
  if (g.formulas && g.formulas[it.code]) return g.formulas[it.code]
  return it.formula || descOf(it)
}
function openDetail(g) {
  detailId.value = g.id
  view.value = 'detail'
  window.scrollTo({ top: 0 })
}

/* ---------------- 编辑器 ---------------- */
const editingId = ref(null)
const step = ref(0)
const showErrs = ref(false)
const activeCat = ref('')
const stepTitles = ['基本信息', '薪资项配置', '算薪规则']
const form = reactive({
  id: 0, name: '', code: '', status: '停用',
  dim: 'company', clientId: '', clientName: '', planId: '',
  depts: [], people: [], excludeText: '',
  taxCycle: '次月报税', taxEntity: TAX_ENTITIES[0], cycle: '自然月', adjust: '按计薪日折算',
  mode: '页面公式', sheet: '有绩效奖金版', selected: [], formulas: {}, excelFile: ''
})

const step1Errs = computed(() => {
  const e = { name: '', code: '', client: '', plan: '', depts: '' }
  const name = form.name.trim()
  if (!name) e.name = '请输入薪资组名称'
  else if (name.length > 20) e.name = '名称不超过 20 个字'
  const code = form.code.trim()
  if (!code) e.code = '请输入薪资组编码'
  else if (!/^[A-Za-z0-9-]+$/.test(code)) e.code = '编码仅支持字母、数字与短横线'
  else if (sal.groups.some((g) => g.code === code && g.id !== editingId.value)) e.code = '编码已存在，请更换'
  if (form.dim === 'client') {
    if (!form.clientId) e.client = '请选择客户'
    const p = planById(form.planId)
    if (!form.planId) e.plan = '请选择服务方案'
    else if (!p) e.plan = '服务方案不存在，请重新选择'
    else if (p.status !== '已生效') e.plan = '仅可选择已生效的服务方案'
  }
  if (!form.depts.length) e.depts = '请至少选择一个部门 / 项目'
  return e
})

const selectedItems = computed(() => sal.items.filter((it) => form.selected.includes(it.id)))
const selectedCodes = computed(() => new Set(selectedItems.value.map((it) => it.code)))
const pickerItems = computed(() => (activeCat.value ? sal.items.filter((it) => it.cat === activeCat.value) : sal.items))
const catStat = computed(() => {
  const m = {}
  sal.categories.forEach((c) => {
    const list = sal.items.filter((it) => it.cat === c.id)
    m[c.id] = { total: list.length, sel: list.filter((it) => form.selected.includes(it.id)).length }
  })
  return m
})
const tplDesc = computed(() => TPL_DESC[form.sheet] || '')

const planOptions = computed(() => (form.clientId ? plansOf(form.clientId) : []))
const selectedPlan = computed(() => planById(form.planId))
const planNoPayroll = computed(() => !!selectedPlan.value && !planHasItem(selectedPlan.value, '工资代发'))
const planNearExpire = computed(() => !!selectedPlan.value && !!selectedPlan.value.to && selectedPlan.value.to < '2027-01-01')

const deptOptions = computed(() => {
  const base = form.dim === 'client' ? (clientById(form.clientId)?.depts || []) : groupDepts({ dim: 'company' })
  const list = base.map((d) => ({ name: d.name, count: d.count }))
  ;(form.depts || []).forEach((n) => {
    if (!list.some((x) => x.name === n)) list.push({ name: n, count: people.employees.filter((e) => e.dept === n).length })
  })
  return list
})

function lockReason(it) {
  if (['si', 'gross', 'net'].includes(it.cat)) return '系统默认'
  if (['perfBase', 'perfCoef'].includes(it.code) && selectedCodes.value.has('perf')) return '被引用'
  return ''
}
function ensureLocked() {
  const add = (it) => { if (it && !form.selected.includes(it.id)) form.selected.push(it.id) }
  sal.items.forEach((it) => {
    if (['si', 'gross', 'net'].includes(it.cat)) add(it)
  })
  if (selectedCodes.value.has('perf')) {
    add(sal.items.find((it) => it.code === 'perfBase'))
    add(sal.items.find((it) => it.code === 'perfCoef'))
  }
}
function toggleItem(it) {
  if (lockReason(it)) return
  const idx = form.selected.indexOf(it.id)
  if (idx >= 0) {
    form.selected.splice(idx, 1)
  } else {
    form.selected.push(it.id)
    if (it.code === 'perf') {
      ;['perfBase', 'perfCoef'].forEach((code) => {
        const x = sal.items.find((i) => i.code === code)
        if (x && !form.selected.includes(x.id)) form.selected.push(x.id)
      })
    }
  }
}
function applyTpl(t) {
  form.sheet = t
  form.selected = templateIds(t)
  selectedItems.value.forEach((it) => {
    if (isEditable(it) && form.formulas[it.code] == null) form.formulas[it.code] = it.formula || ''
  })
  toastOk(`已套用「${t}」模板，自动勾选 ${form.selected.length} 项`)
}
function toggleDept(name) {
  const idx = form.depts.indexOf(name)
  if (idx >= 0) form.depts.splice(idx, 1)
  else form.depts.push(name)
}
function onDimChange() {
  if (form.dim === 'company') {
    form.clientId = ''
    form.clientName = ''
    form.planId = ''
  } else {
    form.depts = []
  }
}
function onClientChange() {
  const c = clientById(form.clientId)
  form.clientName = c ? c.short : ''
  form.planId = ''
  form.depts = c ? c.depts.map((d) => d.name) : []
  const p = plansOf(form.clientId).find((x) => x.status === '已生效')
  if (p) form.planId = p.id
  syncPlanFields()
}
function onPlanChange() {
  syncPlanFields()
}
function syncPlanFields() {
  const p = planById(form.planId)
  if (!p) return
  const c = clientById(p.clientId)
  if (c && c.id === form.clientId) form.clientName = c.short
}

function formulaOf(it) {
  return form.formulas[it.code] != null ? form.formulas[it.code] : (it.formula || '')
}
function onFormula(it, ev) {
  form.formulas[it.code] = ev.target.value
}
function displayDesc(it) {
  return it.formula || descOf(it)
}

/* 公式试算 */
const previewGroupObj = computed(() => ({
  id: form.id || 0, name: form.name, dim: form.dim, mode: form.mode,
  depts: [...form.depts], exclude: parseExclude(form.excludeText), people: [...(form.people || [])]
}))
const previewMembers = computed(() => groupMembers(previewGroupObj.value))
const previewEmp = computed(() => previewMembers.value[0] || people.employees[0] || null)
const previewName = computed(() => (previewEmp.value ? previewEmp.value.name : '示例员工'))
const previewPayslip = computed(() => {
  if (!previewEmp.value) return null
  try {
    return calcPayslip(previewEmp.value, '2026-12', previewGroupObj.value)
  } catch (e) {
    return null
  }
})
function buildEnv(p) {
  const env = {
    基本工资: p.base, 岗位工资: p.post, 固定补贴: p.allowance, 绩效基数: p.perfBase, 绩效系数: p.perfCoef,
    绩效奖金: p.perf, 应发工资: p.gross, 加班时长: p.overtime, 事假天数: p.personalLeave,
    病假天数: p.sick, 旷工天数: p.absent, 迟到次数: p.late, 缺勤差额天数: p.gapDays,
    应出勤天数: p.stdDays, 实际出勤天数: p.actualDays, 计薪天数: p.stdDays || 21.75,
    社保基数: p.siBase, 公积金基数: p.fundBase,
    养老个人: p.pension, 医疗个人: p.medical, 失业个人: p.unemploy, 公积金个人: p.hf,
    '养老（个人）': p.pension, '医疗（个人）': p.medical, '失业（个人）': p.unemploy, '公积金（个人）': p.hf,
    '社保公积金合计（个人）': p.social, 个人所得税: p.tax, 实发工资: p.net,
    薪资月份: 12, 入职日期: 0
  }
  sal.items.forEach((it) => {
    if (env[it.name] === undefined && env[it.code] !== undefined) env[it.name] = env[it.code]
  })
  return env
}
function escRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
function evalFormula(formula, env) {
  const f = String(formula || '').trim()
  if (!f) return { ok: false, error: '公式不能为空' }
  const keys = Object.keys(env).filter((k) => /[一-龥]/.test(k)).sort((a, b) => b.length - a.length)
  if (!keys.length) return { ok: false, error: '缺少取数数据' }
  const idxMap = new Map(keys.map((k, i) => [k, i]))
  const vals = keys.map((k) => env[k])
  const re = new RegExp(keys.map(escRe).join('|'), 'g')
  const expr = f
    .replace(re, (m) => `__v(${idxMap.get(m)})`)
    .replace(/\bROUND\s*\(/gi, '__round(')
    .replace(/\bMIN\s*\(/gi, '__min(')
    .replace(/\bMAX\s*\(/gi, '__max(')
    .replace(/\bIF\s*\(/gi, '__if(')
    .replace(/(\d+(?:\.\d+)?)%/g, '($1/100)')
  if (/[一-龥]/.test(expr)) return { ok: false, error: '公式中存在无法识别的字段名称' }
  try {
    const fn = new Function('__v', '__round', '__min', '__max', '__if', `"use strict"; return (${expr});`)
    const val = fn(
      (i) => { const v = vals[i]; return v != null && !isNaN(Number(v)) ? Number(v) : 0 },
      (v, d = 0) => Math.round(Number(v) * Math.pow(10, d)) / Math.pow(10, d),
      (...a) => Math.min(...a),
      (...a) => Math.max(...a),
      (c, a, b) => (c ? a : b)
    )
    if (typeof val !== 'number' || !isFinite(val)) return { ok: false, error: '计算结果无效，请检查公式' }
    return { ok: true, value: Math.round(val * 100) / 100 }
  } catch (e) {
    return { ok: false, error: '公式语法错误，请检查括号与运算符' }
  }
}
const trialMap = computed(() => {
  const out = {}
  const p = previewPayslip.value
  if (!p) return out
  const env = buildEnv(p)
  selectedItems.value.forEach((it) => {
    if (!isEditable(it)) return
    out[it.code] = evalFormula(formulaOf(it), env)
  })
  return out
})
function trialOf(it) {
  if (!isEditable(it)) return null
  return trialMap.value[it.code] || null
}

/* 打开编辑器 */
function openEditor(g) {
  editingId.value = g ? g.id : null
  const tpl = (g && g.sheet && TPL_CODES[g.sheet]) ? g.sheet : '有绩效奖金版'
  Object.assign(form, {
    id: g ? g.id : 0,
    name: g ? g.name : '',
    code: g ? g.code : '',
    status: g ? g.status : '停用',
    dim: g ? groupDim(g) : 'company',
    clientId: g ? (g.clientId || '') : '',
    clientName: g ? (g.clientName || '') : '',
    planId: g ? (g.planId || '') : '',
    depts: g ? [...(g.depts || [])] : [],
    people: g ? [...(g.people || [])] : [],
    excludeText: g ? (g.exclude || []).join('、') : '',
    taxCycle: g ? (g.taxCycle || '次月报税') : '次月报税',
    taxEntity: g ? (g.taxEntity || TAX_ENTITIES[0]) : TAX_ENTITIES[0],
    cycle: g ? (g.cycle || '自然月') : '自然月',
    adjust: g ? (g.adjust || '按计薪日折算') : '按计薪日折算',
    mode: g ? (g.mode === 'Excel' ? 'Excel' : '页面公式') : '页面公式',
    sheet: tpl,
    selected: g && g.items && g.items.length ? [...g.items] : templateIds(tpl),
    formulas: {},
    excelFile: g ? (g.excelFile || (g.mode === 'Excel' ? `算薪表_${tpl}.xlsx` : '')) : ''
  })
  selectedItems.value.forEach((it) => {
    if (isEditable(it)) form.formulas[it.code] = (g && g.formulas && g.formulas[it.code]) || it.formula || ''
  })
  ensureLocked()
  activeCat.value = ''
  step.value = 0
  showErrs.value = false
  view.value = 'editor'
  window.scrollTo({ top: 0 })
}
function cancelEditor() {
  showErrs.value = false
  if (editingId.value) {
    detailId.value = editingId.value
    view.value = 'detail'
  } else {
    view.value = 'list'
  }
}

function validateStep1() {
  const e = step1Errs.value
  return !e.name && !e.code && !e.client && !e.plan && !e.depts
}
function validateStep2() {
  ensureLocked()
  return form.selected.length > 0
}
function validateFormulas() {
  if (form.mode === 'Excel') return ''
  for (const it of selectedItems.value) {
    if (!isEditable(it)) continue
    const f = formulaOf(it).trim()
    if (!f) return `「${it.name}」公式不能为空`
    const t = trialMap.value[it.code]
    if (!t || !t.ok) return `「${it.name}」公式无法试算：${t ? t.error : '缺少取数数据'}`
  }
  return ''
}
function nextStep() {
  showErrs.value = true
  if (step.value === 0) {
    if (!validateStep1()) return toastWarn('请完善基本信息')
    step.value = 1
  } else if (step.value === 1) {
    if (!validateStep2()) return toastWarn('请至少选择一个薪资项')
    step.value = 2
  }
  window.scrollTo({ top: 0 })
}
function prevStep() {
  showErrs.value = false
  step.value = Math.max(0, step.value - 1)
  window.scrollTo({ top: 0 })
}
function goStep(i) {
  if (i === step.value) return
  if (i > step.value) {
    showErrs.value = true
    if (step.value === 0 && !validateStep1()) return toastWarn('请完善基本信息')
    if (step.value <= 1 && !validateStep2()) return toastWarn('请至少选择一个薪资项')
  }
  showErrs.value = false
  step.value = i
  window.scrollTo({ top: 0 })
}

function buildPayload(status) {
  const p = planById(form.planId)
  const isClient = form.dim === 'client'
  return {
    name: form.name.trim(),
    code: form.code.trim(),
    status,
    mode: form.mode,
    sheet: form.sheet,
    taxCycle: form.taxCycle,
    taxEntity: form.taxEntity,
    cycle: form.cycle,
    adjust: form.adjust,
    dim: form.dim,
    clientId: isClient ? form.clientId : '',
    clientName: isClient ? (clientById(form.clientId)?.short || '') : '',
    planId: isClient ? form.planId : '',
    planCode: isClient && p ? p.code : '',
    planName: isClient && p ? p.name : '',
    planVer: isClient && p ? p.version : '',
    planCity: isClient && p ? p.city : '',
    planTo: isClient && p ? p.to : '',
    depts: [...form.depts],
    people: [...(form.people || [])],
    exclude: parseExclude(form.excludeText),
    items: [...form.selected],
    formulas: { ...form.formulas },
    excelFile: form.mode === 'Excel' ? form.excelFile : ''
  }
}
function doSave(status) {
  const payload = buildPayload(status)
  let id = editingId.value
  if (id) {
    sal.updateGroup(id, payload)
  } else {
    id = sal.addGroup(payload)
    editingId.value = id
  }
  detailId.value = id
  view.value = 'detail'
  showErrs.value = false
  toastOk(status === '启用' ? `薪资组「${payload.name}」已保存并启用` : `已保存「${payload.name}」草稿（停用状态）`)
  window.scrollTo({ top: 0 })
}
function saveDraft() {
  showErrs.value = true
  const e = step1Errs.value
  if (e.name || e.code) {
    step.value = 0
    return toastWarn('请先填写薪资组名称与唯一编码')
  }
  doSave('停用')
}
function saveGroup() {
  showErrs.value = true
  if (!validateStep1()) {
    step.value = 0
    return toastWarn('请完善基本信息后再保存')
  }
  if (!validateStep2()) {
    step.value = 1
    return toastWarn('请至少选择一个薪资项')
  }
  const bad = validateFormulas()
  if (bad) {
    step.value = 2
    return toastWarn(bad)
  }
  doSave('启用')
}
</script>

<style scoped>
.grp-count { margin-left: auto; align-self: center; font-size: 12px; color: #8c8c8c; }
.grp-detail-act { display: flex; flex-wrap: wrap; gap: 8px; }
.grp-head { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-bottom: 12px; }
.grp-head__title { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; font-size: 15px; }
.grp-tpl-row { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 4px; }
.grp-picker { display: grid; grid-template-columns: 196px minmax(0, 1fr); gap: 14px; align-items: start; }
.grp-cat { border: 1px solid #eef0f3; border-radius: 8px; padding: 6px; background: #fafbfc; }
.grp-cat__i {
  display: flex; align-items: center; justify-content: space-between; width: 100%; padding: 8px 10px;
  border: 0; border-radius: 6px; background: transparent; font-size: 13px; color: #333; cursor: pointer; text-align: left;
}
.grp-cat__i:hover { background: #f2f4f7; }
.grp-cat__i.is-on { background: #e8f0ff; color: #1d5ad6; font-weight: 600; }
.grp-cat__n { font-size: 12px; color: #8c8c8c; }
.grp-cat__i.is-on .grp-cat__n { color: #1d5ad6; }
.grp-plan-meta { font-size: 12px; color: #595959; line-height: 1.8; padding-top: 4px; }
.grp-plan-items { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 2px; }
.grp-formula { width: 100%; min-height: 52px; font-family: Consolas, Menlo, monospace; font-size: 12px; line-height: 1.6; }
.grp-formula-text { color: #595959; font-size: 12px; line-height: 1.7; word-break: break-word; }
@media (max-width: 900px) {
  .grp-picker { grid-template-columns: 1fr; }
}
</style>
