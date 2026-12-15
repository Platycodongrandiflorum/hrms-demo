<template>
  <div>
    <PageHead title="社保档案">
      <button type="button" class="ui-btn ui-btn--default" @click="exportArchives">导出档案</button>
      <button type="button" class="ui-btn ui-btn--default" @click="openRaise">批量基数调整</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="openCreate">+ 新增社保档案</button>
    </PageHead>

    <div v-if="sal.archiveStats.unlinked" class="ui-alert ui-alert--warning" style="margin-bottom: 12px">
      有 <b>{{ sal.archiveStats.unlinked }}</b> 名应缴人员尚未建立社保档案。未建档人员不会生成社保台账，薪资核算时社保个人为 0。
    </div>

    <div class="ui-card" style="margin-bottom: 12px">
      <div class="ui-card__body">
        <div class="arch-stats">
          <span>名册总人数 <b>{{ sal.archiveStats.total }}</b> 全部在册员工</span>
          <span>在保 <b>{{ sal.archiveStats.active }}</b> 已建档且当期在缴</span>
          <span>待参保 <b class="is-warn">{{ sal.archiveStats.pending }}</b> 应缴但尚未建档</span>
          <span>停保 <b>{{ sal.archiveStats.stopped }}</b> 已减员或超过最后缴纳月</span>
          <span>不适用 <b>{{ sal.archiveStats.na }}</b> 劳务派遣 / 实习生 / 返聘</span>
        </div>
      </div>
    </div>

    <div class="ui-card">
      <div class="ui-card__body" style="padding-bottom: 0">
        <div class="arch-title"><span style="font-weight: 600">档案明细</span><span class="ui-text--tertiary">共 {{ sal.archiveStats.total }} 人 · 已建档 {{ linkedCount }} 人</span></div>
        <div class="pv-filters" style="padding-bottom: 8px">
          <div class="pv-filter" style="width: 120px"><span class="pv-filter__label">参保状态</span><div class="pv-filter__ctrl"><select v-model="draft.status" class="ui-select"><option value="">全部状态</option><option>在保</option><option>待参保</option><option>停保</option><option>未参保</option><option>不适用</option></select></div></div>
          <div class="pv-filter" style="width: 115px"><span class="pv-filter__label">缴纳城市</span><div class="pv-filter__ctrl"><select v-model="draft.city" class="ui-select"><option value="">全部城市</option><option v-for="c in cities" :key="c" :value="c">{{ c }}</option></select></div></div>
          <div class="pv-filter" style="width: 120px"><span class="pv-filter__label">部门</span><div class="pv-filter__ctrl"><select v-model="draft.dept" class="ui-select"><option value="">全部部门</option><option v-for="d in depts" :key="d" :value="d">{{ d }}</option></select></div></div>
          <div class="pv-filter" style="width: 185px"><span class="pv-filter__label">社保方案</span><div class="pv-filter__ctrl"><select v-model="draft.planId" class="ui-select"><option value="">全部方案</option><option v-for="p in sal.plans" :key="p.id" :value="p.id">{{ p.name }}</option></select></div></div>
          <div class="pv-filter" style="width: 120px"><span class="pv-filter__label">用工形式</span><div class="pv-filter__ctrl"><select v-model="draft.type" class="ui-select"><option value="">全部形式</option><option v-for="t in types" :key="t" :value="t">{{ t }}</option></select></div></div>
          <div class="pv-filter" style="width: 170px"><span class="pv-filter__label">关键词</span><input v-model="draft.keyword" class="ui-input pv-filter__ctrl" placeholder="姓名 / 工号 / 部门" @keyup.enter="apply" /></div>
          <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
          <button type="button" class="ui-btn ui-btn--link" @click="reset">重置</button>
        </div>
      </div>

      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead><tr><th>员工</th><th>部门 / 职位</th><th>用工形式</th><th>社保方案</th><th>缴纳组织</th><th>申报基数</th><th>参保期间</th><th>参保状态</th><th>操作</th></tr></thead>
          <tbody>
            <tr v-for="a in pageRows" :key="a.empNo">
              <td><div class="pv-cell"><div class="pv-cell__main pv-strong">{{ a.name }}</div><div class="pv-cell__sub pv-num">{{ a.empNo }}</div></div></td>
              <td><div class="pv-cell"><div class="pv-cell__main">{{ a.dept }}</div><div class="pv-cell__sub">{{ a.position }}</div></div></td>
              <td><div class="pv-cell"><div class="pv-cell__main">{{ a.type }}</div><div class="pv-cell__sub" :class="{ 'is-muted': !a.planId }">{{ a.planId ? '纳入缴纳' : '不纳入缴纳' }}</div></div></td>
              <td>
                <div v-if="a.planId" class="pv-cell"><div class="pv-cell__main">{{ a.planName }}</div><div class="pv-cell__sub">{{ a.city }}市 · {{ cityDistrict(a.planId) }}</div></div>
                <span v-else class="ui-text--tertiary">未关联方案</span>
              </td>
              <td>{{ a.org }}</td>
              <td><div class="pv-cell"><div class="pv-cell__main pv-num">{{ a.base ? money(a.base) : '—' }}</div><div class="pv-cell__sub">{{ a.lastYearAvg ? `上年月均 ${money(a.lastYearAvg)}` : '无上年数据' }}</div></div></td>
              <td><div class="pv-cell"><div class="pv-cell__main pv-num" style="font-size: 12px">{{ a.startMonth || '—' }} 起</div><div class="pv-cell__sub">{{ a.endMonth ? `至 ${a.endMonth}` : '持续缴纳' }}</div></div></td>
              <td><span class="ui-tag" :class="statusClass(a.status)">{{ a.status }}</span></td>
              <td>
                <div class="pv-ops" v-if="a.status !== '不适用'">
                  <template v-if="a.planId">
                    <button type="button" class="ui-btn ui-btn--link" @click="openDetail(a)">详情</button>
                    <button type="button" class="ui-btn ui-btn--link" @click="openEdit(a)">编辑</button>
                    <button type="button" class="ui-btn ui-btn--link" @click="openChange(a)">发起变更</button>
                    <button v-if="a.status !== '停保'" type="button" class="ui-btn ui-btn--link" @click="askStop(a)">发起减员</button>
                    <button type="button" class="ui-btn ui-btn--link ui-btn--danger" @click="askUnlink(a)">解除关联</button>
                  </template>
                  <button v-else type="button" class="ui-btn ui-btn--link" @click="openCreate(a)">新增档案</button>
                </div>
                <span v-else class="ui-text--tertiary" style="font-size: 12px">无需参保</span>
              </td>
            </tr>
            <tr v-if="!pageRows.length"><td colspan="9"><div class="pv-empty-cell">没有符合条件的社保档案</div></td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <!-- 档案详情 -->
    <UiModal v-model="detailOpen" :title="`社保档案 · ${current?.name || ''}`" size="lg">
      <template v-if="current">
        <div class="arch-block-title"><span>① 基本信息</span><span class="ui-tag" :class="statusClass(current.status)">{{ current.status }}</span></div>
        <div class="ui-desc pv-kv pv-kv--3">
          <div class="ui-desc__item"><div class="ui-desc__label">姓名 / 工号</div><div class="ui-desc__value">{{ current.name }} · <span class="pv-num">{{ current.empNo }}</span></div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">部门 / 职位</div><div class="ui-desc__value">{{ current.dept }} · {{ current.position }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">用工形式</div><div class="ui-desc__value">{{ current.type }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">社保方案</div><div class="ui-desc__value">{{ current.planName || '未关联' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">缴纳组织</div><div class="ui-desc__value">{{ current.org }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">参保城市</div><div class="ui-desc__value">{{ current.city }}市</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">起始缴纳月</div><div class="ui-desc__value pv-num">{{ current.startMonth || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">最后缴纳月</div><div class="ui-desc__value pv-num">{{ current.endMonth || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">社保账号</div><div class="ui-desc__value pv-num">{{ current.account || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">申报基数</div><div class="ui-desc__value pv-num">{{ money(current.base) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">上年月均</div><div class="ui-desc__value pv-num">{{ money(current.lastYearAvg) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">入职日期</div><div class="ui-desc__value">{{ current.joinDate }}</div></div>
          <div class="ui-desc__item" style="grid-column: span 3"><div class="ui-desc__label">备注</div><div class="ui-desc__value">{{ current.note || '—' }}</div></div>
        </div>
        <div class="arch-block-title" style="margin-top: 16px"><span>② 参保金额试算</span><span class="ui-text--tertiary" style="font-size: 12px">按方案现行参数与申报基数核定</span></div>
        <div v-if="current.planId">
          <table class="ui-table">
            <thead><tr><th>险种</th><th>核定基数</th><th>个人比例</th><th>个人金额</th><th>企业比例</th><th>企业金额</th></tr></thead>
            <tbody>
              <tr v-for="r in calcRowsOf(current)" :key="r.ins">
                <td>{{ r.ins }}</td>
                <td class="pv-num">{{ money(r.base) }}</td>
                <td class="pv-num">{{ pct(r.pRate) }}</td>
                <td class="pv-num">{{ money(r.person) }}</td>
                <td class="pv-num">{{ pct(r.cRate) }}</td>
                <td class="pv-num">{{ money(r.company) }}</td>
              </tr>
              <tr class="arch-sum-row">
                <td colspan="3">合计</td>
                <td class="pv-num">{{ money(calcSum(current).person) }}</td>
                <td></td>
                <td class="pv-num">{{ money(calcSum(current).company) }}</td>
              </tr>
            </tbody>
          </table>
          <div class="arch-note">个人月缴合计 <b>￥{{ money(calcSum(current).person) }}</b>，企业月缴合计 <b>￥{{ money(calcSum(current).company) }}</b>，合计 <b>￥{{ money(calcSum(current).person + calcSum(current).company) }}</b>。</div>
        </div>
        <div v-else class="ui-alert ui-alert--info">未关联社保方案，不做参保金额试算。</div>
      </template>
      <template #footer><button type="button" class="ui-btn ui-btn--primary" @click="detailOpen = false">关闭</button></template>
    </UiModal>

    <!-- 编辑档案 -->
    <UiModal v-model="editOpen" title="编辑社保档案" size="lg">
      <div class="pv-form-grid" v-if="current">
        <div class="ui-field"><label class="ui-field__label">社保方案</label>
          <select v-model="editForm.planId" class="ui-select" @change="onEditPlanChange"><option v-for="p in sal.plans" :key="p.id" :value="p.id">{{ p.name }}</option></select>
        </div>
        <div class="ui-field"><label class="ui-field__label">缴纳组织</label><select v-model="editForm.org" class="ui-select"><option v-for="o in orgs" :key="o">{{ o }}</option></select></div>
        <div class="ui-field"><label class="ui-field__label">申报基数</label><input v-model.number="editForm.base" type="number" class="ui-input" /></div>
        <div class="ui-field"><label class="ui-field__label">参保状态</label><select v-model="editForm.status" class="ui-select"><option>在保</option><option>待参保</option><option>停保</option><option>未参保</option></select></div>
        <div class="ui-field"><label class="ui-field__label">起始缴纳月</label><input v-model="editForm.startMonth" type="month" class="ui-input" /></div>
        <div class="ui-field"><label class="ui-field__label">最后缴纳月</label><input v-model="editForm.endMonth" type="month" class="ui-input" :disabled="editForm.status !== '停保'" /></div>
        <div class="ui-field"><label class="ui-field__label">社保账号</label><input v-model="editForm.account" class="ui-input" placeholder="如 SB3100001234" /></div>
        <div class="ui-field"><label class="ui-field__label">上年月均</label><input v-model.number="editForm.lastYearAvg" type="number" class="ui-input" /></div>
        <div class="ui-field" style="grid-column: span 2"><label class="ui-field__label">备注</label><input v-model="editForm.note" class="ui-input" placeholder="如 特殊缴纳约定、补缴说明" /></div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="editOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitEdit">保存</button>
      </template>
    </UiModal>

    <!-- 新增档案 -->
    <UiModal v-model="createOpen" title="新增社保档案" size="lg">
      <div class="pv-form-grid">
        <div class="ui-field" style="grid-column: span 2"><label class="ui-field__label ui-field__label--required">员工</label>
          <select v-model="createForm.empNo" class="ui-select" @change="onCreateEmpChange">
            <option value="">请选择员工</option>
            <option v-for="a in unlinkedArchives" :key="a.empNo" :value="a.empNo">{{ a.name }} · {{ a.empNo }} · {{ a.dept }}</option>
          </select>
        </div>
        <div class="ui-field" style="grid-column: span 2"><label class="ui-field__label ui-field__label--required">社保方案</label>
          <select v-model="createForm.planId" class="ui-select" @change="onCreatePlanChange"><option v-for="p in sal.plans.filter((x) => x.status === '启用')" :key="p.id" :value="p.id">{{ p.name }}（{{ p.city }}）</option></select>
        </div>
        <div class="ui-field"><label class="ui-field__label">缴纳组织</label><select v-model="createForm.org" class="ui-select"><option v-for="o in orgs" :key="o">{{ o }}</option></select></div>
        <div class="ui-field"><label class="ui-field__label ui-field__label--required">申报基数</label><input v-model.number="createForm.base" type="number" class="ui-input" /></div>
        <div class="ui-field"><label class="ui-field__label ui-field__label--required">起始缴纳月</label><input v-model="createForm.startMonth" type="month" class="ui-input" /></div>
        <div class="ui-field"><label class="ui-field__label">最后缴纳月</label><input v-model="createForm.endMonth" type="month" class="ui-input" /></div>
        <div class="ui-field"><label class="ui-field__label">社保账号</label><input v-model="createForm.account" class="ui-input" placeholder="留空自动生成" /></div>
        <div class="ui-field"><label class="ui-field__label">上年月均</label><input v-model.number="createForm.lastYearAvg" type="number" class="ui-input" /></div>
        <div class="ui-field" style="grid-column: span 2"><label class="ui-field__label">备注</label><input v-model="createForm.note" class="ui-input" placeholder="如 新入职补建档说明" /></div>
      </div>
      <div class="arch-calc-box">
        <div class="arch-calc-head">参保金额试算 <span class="ui-text--tertiary">按「{{ planName(createForm.planId) }}」现行参数</span></div>
        <table v-if="createForm.base > 0" class="ui-table">
          <thead><tr><th>险种</th><th>核定基数</th><th>个人</th><th>企业</th></tr></thead>
          <tbody>
            <tr v-for="r in calcRowsOf({ planId: createForm.planId, base: createForm.base })" :key="r.ins">
              <td>{{ r.ins }}</td><td class="pv-num">{{ money(r.base) }}</td><td class="pv-num">{{ money(r.person) }}</td><td class="pv-num">{{ money(r.company) }}</td>
            </tr>
            <tr class="arch-sum-row"><td>合计</td><td></td><td class="pv-num">{{ money(calcSum({ planId: createForm.planId, base: createForm.base }).person) }}</td><td class="pv-num">{{ money(calcSum({ planId: createForm.planId, base: createForm.base }).company) }}</td></tr>
          </tbody>
        </table>
        <div v-else class="ui-text--tertiary" style="font-size: 12px">选择员工或填写申报基数后显示试算结果。</div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="createOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitCreate">保存</button>
      </template>
    </UiModal>

    <!-- 发起变更 -->
    <UiModal v-model="changeOpen" title="发起增减员 / 变更" size="lg">
      <div class="pv-form-grid" v-if="current">
        <div class="ui-field"><label class="ui-field__label">员工</label><input class="ui-input" :value="`${current.name} · ${current.empNo}`" disabled /></div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">业务类型</label>
          <div class="arch-radio-row">
            <label><input v-model="changeForm.type" type="radio" value="增员" @change="onChangeType" /> 增员</label>
            <label><input v-model="changeForm.type" type="radio" value="减员" @change="onChangeType" /> 减员</label>
            <label><input v-model="changeForm.type" type="radio" value="变更" @change="onChangeType" /> 变更</label>
          </div>
        </div>
        <div v-if="changeForm.type === '变更'" class="ui-field">
          <label class="ui-field__label ui-field__label--required">变更子类型</label>
          <select v-model="changeForm.subtype" class="ui-select"><option>基数调整</option><option>方案调整</option><option>城市变更</option><option>户籍变更</option><option>缴纳组织变更</option></select>
        </div>
        <div class="ui-field" v-if="changeForm.type !== '减员'">
          <label class="ui-field__label">社保方案</label>
          <select v-model="changeForm.planId" class="ui-select" @change="onChangePlan"><option v-for="p in sal.plans.filter((x) => x.status === '启用')" :key="p.id" :value="p.id">{{ p.name }}</option></select>
        </div>
        <div class="ui-field"><label class="ui-field__label">缴纳组织</label><select v-model="changeForm.org" class="ui-select"><option v-for="o in orgs" :key="o">{{ o }}</option></select></div>
        <div class="ui-field" v-if="changeForm.type !== '减员'"><label class="ui-field__label">申报基数</label><input v-model.number="changeForm.base" type="number" class="ui-input" /></div>
        <div class="ui-field"><label class="ui-field__label">{{ changeForm.type === '减员' ? '最后缴纳月' : '生效月份' }}</label><input v-model="changeForm.month" type="month" class="ui-input" /></div>
        <div class="ui-field"><label class="ui-field__label">来源</label><select v-model="changeForm.source" class="ui-select"><option>手工新增</option><option>入职</option><option>离职</option><option>调薪</option><option>跨城市参保</option><option>年度调基</option></select></div>
        <div class="ui-field" style="grid-column: span 2"><label class="ui-field__label">变更说明</label><input v-model="changeForm.remark" class="ui-input" placeholder="说明变更原因及影响" /></div>
      </div>
      <div v-if="current" class="arch-preview">
        <div class="arch-preview__title">变更预览</div>
        <div class="arch-preview__line">{{ changePreview }}</div>
        <div class="arch-preview__sub">提交后进入「增减员清单」待确认，可由增减员清单确认或推迟；确认前不改变档案与台账。</div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="changeOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitChange">提交变更</button>
      </template>
    </UiModal>

    <!-- 批量基数调整向导 -->
    <UiModal v-model="raiseOpen" title="批量基数调整" size="lg">
      <div class="guide-steps">
        <div v-for="s in 3" :key="s" class="guide-step" :class="{ 'is-on': raise.step === s, 'is-done': raise.step > s }">
          <span class="guide-step__idx">{{ s }}</span>
          <span>{{ ['选择人员', '核定基数', '确认生成'][s - 1] }}</span>
        </div>
      </div>

      <template v-if="raise.step === 1">
        <div class="raise-toolbar">
          <span class="ui-text--tertiary" style="font-size: 12px">默认展示当前筛选结果中已建档且未停保的人员，可手工勾选。</span>
          <label class="raise-check"><input type="checkbox" :checked="allRaiseChecked" @change="toggleAllRaise" /> 全选可调人员</label>
        </div>
        <div class="pv-table-wrap" style="max-height: 330px; overflow-y: auto; border: 1px solid var(--divider-color); border-radius: 6px">
          <table class="ui-table">
            <thead><tr><th style="width: 44px">调</th><th>员工</th><th>社保方案</th><th>当前申报基数</th><th>上年月均</th><th>参保状态</th></tr></thead>
            <tbody>
              <tr v-for="r in raiseRows" :key="r.empNo">
                <td><input v-model="r.picked" type="checkbox" /></td>
                <td><div class="pv-cell"><div class="pv-cell__main">{{ r.name }}</div><div class="pv-cell__sub pv-num">{{ r.empNo }} · {{ r.dept }}</div></div></td>
                <td>{{ r.planName }}</td>
                <td class="pv-num">{{ money(r.oldBase) }}</td>
                <td class="pv-num">{{ money(r.lastYearAvg) }}</td>
                <td><span class="ui-tag ui-tag--success">{{ r.status }}</span></td>
              </tr>
              <tr v-if="!raiseRows.length"><td colspan="6"><div class="pv-empty-cell">当前筛选结果中没有可调基人员</div></td></tr>
            </tbody>
          </table>
        </div>
      </template>

      <template v-else-if="raise.step === 2">
        <div class="raise-params">
          <div class="ui-field"><label class="ui-field__label">调基年度</label><input v-model.number="raise.year" type="number" class="ui-input" /></div>
          <div class="ui-field"><label class="ui-field__label">生效月份</label><input v-model="raise.effectiveMonth" type="month" class="ui-input" /></div>
          <div class="ui-field"><label class="ui-field__label">补差截止</label><input v-model="raise.endMonth" type="month" class="ui-input" /></div>
          <div class="ui-field"><label class="ui-field__label">月均取值</label>
            <select v-model="raise.avgMode" class="ui-select"><option value="last">按档案上年月均</option><option value="last12">按近 12 个月工资月均</option></select>
          </div>
          <div class="ui-field"><label class="ui-field__label">调整原因</label>
            <select v-model="raise.reason" class="ui-select"><option>年度调基</option><option>调薪</option><option>晋升</option><option>其他</option></select>
          </div>
        </div>
        <div class="raise-ops">
          <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="scopeOpen = true">查看薪资项口径</button>
          <span class="ui-text--tertiary" style="font-size: 12px">月均按自然年度应发工资口径计算，不含报销、一次性补贴。核定基数 = 月均工资并按方案上下限封顶保底。</span>
        </div>
        <div class="pv-table-wrap" style="max-height: 300px; overflow-y: auto; border: 1px solid var(--divider-color); border-radius: 6px">
          <table class="ui-table" style="min-width: 880px">
            <thead><tr><th>员工</th><th>方案</th><th>当前基数</th><th>参考月均</th><th>手工调整月均</th><th>核定基数</th><th>基数差</th></tr></thead>
            <tbody>
              <tr v-for="r in raisePickedRows" :key="r.empNo">
                <td><div class="pv-cell"><div class="pv-cell__main">{{ r.name }}</div><div class="pv-cell__sub pv-num">{{ r.empNo }}</div></div></td>
                <td>{{ r.planName }}</td>
                <td class="pv-num">{{ money(r.oldBase) }}</td>
                <td class="pv-num">{{ money(r.refWage) }}</td>
                <td><input v-model.number="r.manualAvg" type="number" class="ui-input" style="width: 100px" :placeholder="String(r.refWage)" /></td>
                <td class="pv-num pv-strong">{{ money(r.newBase) }}</td>
                <td class="pv-num" :class="{ 'is-add': r.newBase > r.oldBase, 'is-sub': r.newBase < r.oldBase }">{{ signed(r.newBase - r.oldBase) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="raise-sum">
          <span>已选 <b>{{ raisePickedRows.length }}</b> 人</span>
          <span>基线上调 <b>{{ raiseUpCount }}</b> 人</span>
          <span>基线下调 <b>{{ raiseDownCount }}</b> 人</span>
          <span>涉及补差 <b>{{ raise.effectiveMonth }} ~ {{ raise.endMonth }}</b></span>
        </div>
      </template>

      <template v-else>
        <div style="font-size: 13px; line-height: 1.8">将生成 <b>{{ raiseChanged.length }}</b> 条「基数调整」变更记录（生效月 {{ raise.effectiveMonth }}），进入「增减员清单」待确认。确认前不改变档案与台账金额。</div>
        <div class="raise-sum">
          <span>人员 <b>{{ raiseChanged.length }}</b> 人</span>
          <span>基数差合计 <b>{{ signed(raiseChanged.reduce((n, r) => n + (r.newBase - r.oldBase), 0)) }}</b></span>
          <span>调整原因 <b>{{ raise.reason }}</b></span>
          <span>补差期 <b>{{ raise.effectiveMonth }} ~ {{ raise.endMonth }}</b></span>
        </div>
        <div class="pv-table-wrap" style="max-height: 240px; overflow-y: auto; margin-top: 10px; border: 1px solid var(--divider-color); border-radius: 6px">
          <table class="ui-table">
            <thead><tr><th>员工</th><th>方案</th><th>当前基数</th><th>核定基数</th><th>原核定基数（试算）</th></tr></thead>
            <tbody>
              <tr v-for="r in raiseChanged" :key="r.empNo">
                <td>{{ r.name }} <span class="pv-cell__sub pv-num">{{ r.empNo }}</span></td>
                <td>{{ r.planName }}</td>
                <td class="pv-num">{{ money(r.oldBase) }}</td>
                <td class="pv-num pv-strong">{{ money(r.newBase) }}</td>
                <td class="pv-num">{{ money(r.cappedOld) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>

      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="raiseOpen = false">{{ raise.step === 3 ? '取消' : '关闭' }}</button>
        <button v-if="raise.step > 1" type="button" class="ui-btn ui-btn--default" @click="raise.step -= 1">上一步</button>
        <button v-if="raise.step < 3" type="button" class="ui-btn ui-btn--primary" @click="raiseNext">{{ raise.step === 1 ? '下一步 · 核定基数' : '下一步 · 确认生成' }}</button>
        <button v-else type="button" class="ui-btn ui-btn--primary" :disabled="!raiseChanged.length" @click="submitRaise">生成 {{ raiseChanged.length }} 条调基变更</button>
      </template>
    </UiModal>

    <!-- 薪资项口径 -->
    <UiModal v-model="scopeOpen" title="薪资项口径" size="lg">
      <div class="ui-text--tertiary" style="font-size: 13px; line-height: 1.8; margin-bottom: 8px">上年度月平均工资按以下工资项口径计算，用于核定社保申报基数。以下项目计入应发工资；报销、福利费、一次性补偿不计入。</div>
      <table class="ui-table">
        <thead><tr><th>薪资项</th><th>口径</th><th>说明</th></tr></thead>
        <tbody>
          <tr v-for="it in wageScope" :key="it.name"><td class="pv-strong">{{ it.name }}</td><td><span class="ui-tag" :class="it.in ? 'ui-tag--success' : 'ui-tag--outline'">{{ it.in ? '计入' : '不计入' }}</span></td><td>{{ it.note }}</td></tr>
        </tbody>
      </table>
      <template #footer><button type="button" class="ui-btn ui-btn--primary" @click="scopeOpen = false">我知道了</button></template>
    </UiModal>

    <UiConfirm v-model="confirmOpen" :title="confirmTitle" :text="confirmText" :ok-text="confirmOkText" danger @confirm="confirmAction" />
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { usePeopleStore } from '@/stores/people'
import { useSocialStore } from '@/stores/social'
import PageHead from '@/components/ui/PageHead.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiConfirm from '@/components/ui/UiConfirm.vue'
import { toastOk, toastWarn } from '@/utils/toast'
import { csvDownload } from '@/views/attendance/data'
import { SOCIAL_CITIES, ORGS, planPolicy, CITY_POLICY_BASE } from '@/views/social/seed'

const people = usePeopleStore()
const sal = useSocialStore()
onMounted(() => sal.ensureSeeded(people.employees))

const cities = SOCIAL_CITIES
const orgs = ORGS
const types = ['正式员工', '岗位外包', '劳务派遣', '实习生', '兼职', '临时工', '返聘', '其他']
const depts = computed(() => [...new Set(sal.archives.map((a) => a.dept))])
const linkedCount = computed(() => sal.archives.filter((a) => a.planId).length)
const unlinkedArchives = computed(() => sal.archives.filter((a) => !a.planId && a.status !== '不适用'))

const draft = reactive({ status: '', city: '', dept: '', planId: '', type: '', keyword: '' })
const filters = reactive({ status: '', city: '', dept: '', planId: '', type: '', keyword: '' })
const page = ref(1)
const size = ref(10)
const filtered = computed(() => sal.archives.filter((a) => {
  if (filters.status && a.status !== filters.status) return false
  if (filters.city && a.city !== filters.city) return false
  if (filters.dept && a.dept !== filters.dept) return false
  if (filters.planId && a.planId !== Number(filters.planId)) return false
  if (filters.type && a.type !== filters.type) return false
  if (filters.keyword) {
    const k = filters.keyword.toLowerCase()
    if (!`${a.name}${a.empNo}${a.dept}`.toLowerCase().includes(k)) return false
  }
  return true
}))
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))
function apply() { Object.assign(filters, draft); page.value = 1 }
function reset() { Object.assign(draft, { status: '', city: '', dept: '', planId: '', type: '', keyword: '' }); apply() }

function money(n) { return Number(n || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }
function pct(n) { return `${(Number(n || 0) * 100).toFixed(2).replace(/\.?0+$/, '')}%` }
function signed(n) { const v = Number(n || 0); return v > 0 ? `+${Math.round(v)}` : `${Math.round(v)}` }
function cityDistrict(planId) {
  const p = sal.plans.find((x) => x.id === planId)
  return p ? p.district : '—'
}
function planName(id) { return sal.plans.find((p) => p.id === id)?.name || '—' }
function statusClass(s) {
  if (s === '在保') return 'ui-tag--success'
  if (s === '待参保') return 'ui-tag--warning'
  if (s === '停保') return 'ui-tag--outline'
  if (s === '未参保') return 'ui-tag--error'
  return 'ui-tag--outline'
}
function exportArchives() {
  const lines = ['姓名,工号,部门,职位,用工形式,社保方案,缴纳组织,申报基数,起始缴纳月,最后缴纳月,社保账号,参保状态']
  filtered.value.forEach((a) => lines.push([a.name, a.empNo, a.dept, a.position, a.type, a.planName || '未关联', a.org, a.base, a.startMonth || '', a.endMonth || '', a.account || '', a.status].join(',')))
  csvDownload('社保档案.csv', lines)
  toastOk(`已导出 ${filtered.value.length} 条档案`)
}

// 参保金额试算
function calcRowsOf(archive) {
  const plan = sal.plans.find((p) => p.id === archive.planId)
  if (!plan) return []
  const base = Number(archive.base) || 0
  const rows = planPolicy(plan)
  return rows.map((r) => {
    const min = r.pMin || r.cMin || 0
    const max = r.pMax || r.cMax || 0
    const b = max ? Math.min(Math.max(base, min), max) : Math.max(base, min)
    const person = Math.round(b * (r.pRate || 0) * 100) / 100
    const company = Math.round(b * (r.cRate || 0) * 100) / 100
    return { ins: r.ins, base: b, pRate: r.pRate || 0, cRate: r.cRate || 0, person, company }
  })
}
function calcSum(archive) {
  const rows = calcRowsOf(archive)
  return {
    person: Math.round(rows.reduce((n, r) => n + r.person, 0) * 100) / 100,
    company: Math.round(rows.reduce((n, r) => n + r.company, 0) * 100) / 100
  }
}

// 详情 / 编辑
const detailOpen = ref(false)
const editOpen = ref(false)
const changeOpen = ref(false)
const createOpen = ref(false)
const current = ref(null)
const editForm = reactive({ planId: null, base: 0, org: '', status: '', startMonth: '', endMonth: '', account: '', note: '', lastYearAvg: 0 })
const createForm = reactive({ empNo: '', planId: 3, org: orgs[0], base: 0, startMonth: '2026-12', endMonth: '', account: '', lastYearAvg: 0, note: '' })
function openDetail(a) { current.value = a; detailOpen.value = true }
function openEdit(a) {
  current.value = a
  Object.assign(editForm, {
    planId: a.planId, base: a.base, org: a.org, status: a.status,
    startMonth: a.startMonth || '', endMonth: a.endMonth || '', account: a.account || '',
    note: a.note || '', lastYearAvg: a.lastYearAvg || 0
  })
  editOpen.value = true
}
function onEditPlanChange() {
  const p = sal.plans.find((x) => x.id === editForm.planId)
  if (p) editForm.org = orgs.includes(p.city === '上海' ? '上海分公司' : '北京分公司') ? (p.city === '上海' ? '上海分公司' : '北京分公司') : editForm.org
}
function submitEdit() {
  const p = sal.plans.find((x) => x.id === editForm.planId)
  sal.updateArchive(current.value.empNo, {
    planId: editForm.planId, planName: p ? p.name : current.value.planName,
    city: p ? p.city : current.value.city,
    base: editForm.base, org: editForm.org, status: editForm.status,
    startMonth: editForm.startMonth, endMonth: editForm.status === '停保' ? editForm.endMonth : '',
    account: editForm.account, note: editForm.note, lastYearAvg: editForm.lastYearAvg
  })
  toastOk('社保档案已更新')
  editOpen.value = false
}

// 发起变更
const changeForm = reactive({ type: '变更', subtype: '基数调整', planId: null, org: '', base: 0, month: '2026-12', source: '手工新增', remark: '' })
function openChange(a) {
  current.value = a
  Object.assign(changeForm, {
    type: '变更', subtype: '基数调整', planId: a.planId, org: a.org, base: Math.round((a.base || 0) * 1.05),
    month: '2026-12', source: '手工新增', remark: ''
  })
  changeOpen.value = true
}
function onChangeType() {
  if (changeForm.type === '减员') {
    changeForm.subtype = '减员'
    changeForm.source = '离职'
    changeForm.month = '2026-12'
  } else if (changeForm.type === '增员') {
    changeForm.subtype = '增员'
    changeForm.source = '入职'
  } else {
    changeForm.subtype = '基数调整'
    changeForm.source = '手工新增'
  }
}
function onChangePlan() {
  const p = sal.plans.find((x) => x.id === changeForm.planId)
  if (p) {
    changeForm.org = p.city === '上海' ? '上海分公司' : p.city === '深圳' ? '深圳分公司' : '北京分公司'
    if (changeForm.subtype === '方案调整' || changeForm.subtype === '城市变更') {
      changeForm.remark = changeForm.remark || `转入「${p.name}」（${p.city}市）`
    }
  }
}
const changePreview = computed(() => {
  const a = current.value
  if (!a) return ''
  if (changeForm.type === '减员') return `${a.name}（${a.empNo}）于 ${changeForm.month} 减员停缴，${changeForm.month} 为最后缴纳月。`
  if (changeForm.type === '增员') return `${a.name}（${a.empNo}）自 ${changeForm.month} 起按「${planName(changeForm.planId)}」增员参保，申报基数 ${money(changeForm.base)}。`
  if (changeForm.subtype === '基数调整') return `${a.name}（${a.empNo}）申报基数由 ${money(a.base)} 调整为 ${money(changeForm.base)}，自 ${changeForm.month} 生效。`
  if (changeForm.subtype === '方案调整' || changeForm.subtype === '城市变更') return `${a.name}（${a.empNo}）自 ${changeForm.month} 起由「${a.planName}」调整为「${planName(changeForm.planId)}」。`
  if (changeForm.subtype === '缴纳组织变更') return `${a.name}（${a.empNo}）缴纳组织由「${a.org}」调整为「${changeForm.org}」，自 ${changeForm.month} 生效。`
  return `${a.name}（${a.empNo}）发起「${changeForm.subtype}」，自 ${changeForm.month} 生效。`
})
function submitChange() {
  const a = current.value
  if (changeForm.type !== '减员' && !changeForm.base && changeForm.subtype === '基数调整') { toastWarn('请输入新申报基数'); return }
  const p = sal.plans.find((x) => x.id === changeForm.planId)
  let content = ''
  if (changeForm.type === '减员') content = `${a.planName} → 停缴（${changeForm.month} 为最后缴纳月）`
  else if (changeForm.type === '增员') content = `未参保 → ${p ? p.name : planName(changeForm.planId)}`
  else if (changeForm.subtype === '基数调整') content = `基数调整 ${money(a.base)} → ${money(changeForm.base)}`
  else if (changeForm.subtype === '方案调整' || changeForm.subtype === '城市变更') content = `方案调整 ${a.planName} → ${p ? p.name : planName(changeForm.planId)}`
  else content = `${changeForm.subtype}：${changeForm.remark || '手工发起'}`
  const row = sal.addChange({
    empNo: a.empNo, name: a.name, dept: a.dept,
    type: changeForm.type, subtype: changeForm.type === '变更' ? changeForm.subtype : changeForm.type,
    content, city: a.city, district: p ? p.district : cityDistrict(a.planId),
    from: changeForm.subtype === '基数调整' ? a.base : a.planName, to: changeForm.subtype === '基数调整' ? changeForm.base : (p ? p.name : '停缴'),
    base: changeForm.base, planId: changeForm.planId, planName: p ? p.name : a.planName,
    org: changeForm.org, archiveNo: a.account || `W${a.empNo.slice(-3)}`,
    startMonth: changeForm.month, source: changeForm.source, sourceDate: '2026-12-14', status: '待确认', remark: changeForm.remark
  })
  toastOk(`已提交变更 ${row.id}，待增减员清单确认`)
  changeOpen.value = false
}

// 新增档案
function openCreate(a) {
  Object.assign(createForm, { empNo: a ? a.empNo : '', planId: 3, org: orgs[0], base: a ? a.base || 0 : 0, startMonth: '2026-12', endMonth: '', account: '', lastYearAvg: 0, note: '' })
  createOpen.value = true
}
function onCreateEmpChange() {
  const a = sal.archives.find((x) => x.empNo === createForm.empNo)
  if (a) {
    createForm.base = a.base || 0
    createForm.lastYearAvg = a.lastYearAvg || 0
    createForm.org = a.org && orgs.includes(a.org) ? a.org : orgs[0]
  }
}
function onCreatePlanChange() {
  const p = sal.plans.find((x) => x.id === createForm.planId)
  if (p) createForm.org = p.city === '上海' ? '上海分公司' : p.city === '深圳' ? '深圳分公司' : '北京分公司'
}
function submitCreate() {
  if (!createForm.empNo) { toastWarn('请选择员工'); return }
  if (!createForm.base) { toastWarn('请输入申报基数'); return }
  const a = sal.archives.find((x) => x.empNo === createForm.empNo)
  const p = sal.plans.find((x) => x.id === createForm.planId)
  sal.linkArchive(createForm.empNo, createForm.planId, {
    org: createForm.org, base: createForm.base, startMonth: createForm.startMonth,
    endMonth: createForm.endMonth, account: createForm.account, note: createForm.note
  })
  if (a) {
    a.lastYearAvg = createForm.lastYearAvg || a.lastYearAvg
    if (createForm.endMonth) { a.endMonth = createForm.endMonth; a.status = '停保' }
    if (a.statusText === '在职') a.status = a.status === '停保' ? '停保' : '在保'
  }
  toastOk(`已为 ${a?.name || ''} 建立社保档案（${p?.name || ''}）`)
  createOpen.value = false
}

// 减员 / 解除关联
const confirmOpen = ref(false)
const confirmTitle = ref('')
const confirmText = ref('')
const confirmOkText = ref('确认')
let confirmAction = () => {}
function askStop(a) {
  confirmTitle.value = '发起减员'
  confirmText.value = `确认为 ${a.name}（${a.empNo}）生成减员变更？变更进入增减员清单，确认后档案标记为停保，${'2026-12'} 为最后缴纳月。`
  confirmOkText.value = '提交减员'
  confirmAction = () => {
    sal.addChange({
      empNo: a.empNo, name: a.name, dept: a.dept, type: '减员', subtype: '减员',
      content: `${a.planName} → 停缴（2026-12 为最后缴纳月）`, city: a.city, district: cityDistrict(a.planId),
      from: a.planName, to: '停缴', base: a.base, planId: a.planId, planName: a.planName,
      org: a.org, archiveNo: a.account || `W${a.empNo.slice(-3)}`, startMonth: '2026-12',
      source: '离职', sourceDate: '2026-12-14', status: '待确认', remark: '由社保档案发起减员'
    })
    toastOk(`已为 ${a.name} 提交减员变更，待增减员清单确认`)
    confirmOpen.value = false
  }
  confirmOpen.value = true
}
function askUnlink(a) {
  confirmTitle.value = '解除关联'
  confirmText.value = `确认解除 ${a.name} 与「${a.planName}」的关联？解除后社保个人将按 0 计算。`
  confirmOkText.value = '解除关联'
  confirmAction = () => {
    sal.unlinkArchive(a.empNo)
    toastOk('已解除社保方案关联')
    confirmOpen.value = false
  }
  confirmOpen.value = true
}

// 批量基数调整
const raiseOpen = ref(false)
const scopeOpen = ref(false)
const raise = reactive({ step: 1, year: 2027, effectiveMonth: '2027-07', endMonth: '2027-10', avgMode: 'last', reason: '年度调基' })
const raiseRows = reactive([])
const wageScope = [
  { name: '基本工资', in: true, note: '岗位工资、固定工资' },
  { name: '绩效工资', in: true, note: '月度 / 季度绩效实际发放额' },
  { name: '岗位津贴', in: true, note: '交通、通讯、餐补等固定津贴' },
  { name: '加班工资', in: true, note: '按实际发放额计入' },
  { name: '年终奖', in: true, note: '按发放当月计入应发工资' },
  { name: '报销款', in: false, note: '费用报销，不属于工资' },
  { name: '一次性经济补偿', in: false, note: '解除劳动关系补偿不计入' }
]
function cityLimits(plan) {
  const c = CITY_POLICY_BASE[plan?.city]
  if (c) return c.sb
  return [0, 999999]
}
function openRaise() {
  const list = filtered.value.filter((a) => a.planId && a.status !== '停保' && a.status !== '不适用')
  raiseRows.splice(0, raiseRows.length)
  list.forEach((a) => {
    const plan = sal.plans.find((p) => p.id === a.planId)
    raiseRows.push({
      empNo: a.empNo, name: a.name, dept: a.dept, planId: a.planId, planName: a.planName,
      status: a.status, oldBase: Number(a.base) || 0, lastYearAvg: Number(a.lastYearAvg) || 0,
      avgWage: raise.avgMode === 'last12' ? Math.round((Number(a.lastYearAvg) || Number(a.base) || 0) * 1.02) : (Number(a.lastYearAvg) || Number(a.base) || 0),
      manualAvg: null, picked: true, city: plan?.city || a.city
    })
  })
  raise.step = 1
  raise.year = 2027
  raise.effectiveMonth = '2027-07'
  raise.endMonth = '2027-10'
  raise.avgMode = 'last'
  raise.reason = '年度调基'
  raiseOpen.value = true
}
const allRaiseChecked = computed(() => raiseRows.length > 0 && raiseRows.every((r) => r.picked))
function toggleAllRaise(e) { raiseRows.forEach((r) => { r.picked = e.target.checked }) }
const raisePickedRows = computed(() => raiseRows.filter((r) => r.picked).map((r) => {
  const plan = sal.plans.find((p) => p.id === r.planId)
  const lim = cityLimits(plan)
  const lastAvg = Number(r.lastYearAvg) || Number(r.oldBase)
  const refWage = raise.avgMode === 'last12' ? Math.round(lastAvg * 1.02) : lastAvg
  const baseAvg = r.manualAvg !== null && r.manualAvg !== '' ? Number(r.manualAvg) : refWage
  const newBase = Math.round(Math.min(Math.max(baseAvg, lim[0]), lim[1]))
  const cappedOld = Math.round(Math.min(Math.max(r.oldBase, lim[0]), lim[1]))
  return { ...r, refWage, avgWage: refWage, newBase, cappedOld }
}))
const raiseUpCount = computed(() => raisePickedRows.value.filter((r) => r.newBase > r.oldBase).length)
const raiseDownCount = computed(() => raisePickedRows.value.filter((r) => r.newBase < r.oldBase).length)
const raiseChanged = computed(() => raisePickedRows.value.filter((r) => r.newBase !== r.cappedOld))
function raiseNext() {
  if (raise.step === 1) {
    if (!raiseRows.some((r) => r.picked)) { toastWarn('请至少选择一名员工'); return }
    raise.step = 2
  } else if (raise.step === 2) {
    if (!raise.effectiveMonth) { toastWarn('请选择生效月份'); return }
    raise.step = 3
  }
}
function submitRaise() {
  if (!raiseChanged.value.length) { toastWarn('没有基数发生变化的人员'); return }
  const existing = new Set(sal.changes.filter((c) => c.status === '待确认' && (c.subtype === '基数调整' || String(c.content).includes('基数调整'))).map((c) => c.empNo))
  let count = 0
  raiseChanged.value.forEach((r) => {
    if (existing.has(r.empNo)) return
    const a = sal.archives.find((x) => x.empNo === r.empNo)
    sal.addChange({
      empNo: r.empNo, name: r.name, dept: r.dept, type: '变更', subtype: '基数调整',
      content: `基数调整 ${money(r.oldBase)} → ${money(r.newBase)}`,
      from: r.oldBase, to: r.newBase, base: r.newBase, city: a?.city || r.city, district: cityDistrict(r.planId),
      planId: r.planId, planName: r.planName, org: a?.org || '', archiveNo: a?.account || `W${r.empNo.slice(-3)}`,
      startMonth: raise.effectiveMonth, source: raise.reason, sourceDate: '2026-12-14', status: '待确认',
      remark: `${raise.year} 年度批量调基，补差期 ${raise.effectiveMonth} ~ ${raise.endMonth}`
    })
    existing.add(r.empNo)
    count += 1
  })
  toastOk(count ? `已生成 ${count} 条调基变更，待增减员清单确认` : '所选人员均已有待确认的调基变更')
  raiseOpen.value = false
}
</script>

<style scoped>
.arch-stats { display: flex; gap: 26px; flex-wrap: wrap; font-size: 13px; color: #595959; }
.arch-stats b { color: #1f1f1f; margin: 0 2px; }
.arch-stats b.is-warn { color: #d46b08; }
.arch-title { display: flex; justify-content: space-between; align-items: baseline; padding: 4px 0 10px; }
.arch-title .ui-text--tertiary { font-size: 12px; }
.is-muted { color: #bfbfbf; }
.pv-filter__ctrl { width: 100% !important; }
.pv-table-wrap .ui-table--wide { min-width: 0; }
.ui-btn--link.ui-btn--danger { background: transparent; border-color: transparent; color: #ff4d4f; padding: 0; }
.ui-btn--link.ui-btn--danger:hover { background: transparent; color: #ff7875; }
.arch-block-title { display: flex; align-items: center; justify-content: space-between; font-weight: 600; font-size: 13px; padding: 4px 0 10px; border-bottom: 1px solid #f0f0f0; margin-bottom: 10px; }
.arch-sum-row td { background: #fafafa; font-weight: 600; }
.arch-note { font-size: 12px; color: #8c8c8c; margin-top: 8px; }
.arch-note b { color: #1f1f1f; }
.arch-calc-box { margin-top: 14px; padding: 10px 12px; background: #fafafa; border: 1px solid #f0f0f0; border-radius: 6px; }
.arch-calc-head { font-size: 13px; font-weight: 600; margin-bottom: 6px; }
.arch-calc-head span { font-weight: 400; margin-left: 6px; font-size: 12px; }
.arch-radio-row { display: flex; gap: 14px; align-items: center; height: 32px; font-size: 13px; }
.arch-radio-row label { display: flex; align-items: center; gap: 4px; cursor: pointer; }
.arch-preview { margin-top: 12px; padding: 10px 12px; background: #f5f8ff; border: 1px solid #d6e4ff; border-radius: 6px; }
.arch-preview__title { font-size: 12px; font-weight: 600; color: #003eb3; margin-bottom: 4px; }
.arch-preview__line { font-size: 13px; color: #1f1f1f; }
.arch-preview__sub { font-size: 12px; color: #8c8c8c; margin-top: 4px; }
.guide-steps { display: flex; gap: 8px; margin-bottom: 14px; flex-wrap: wrap; }
.guide-step { display: flex; align-items: center; gap: 6px; padding: 5px 10px; border-radius: 14px; background: #f5f5f5; color: #8c8c8c; font-size: 12px; }
.guide-step__idx { width: 18px; height: 18px; border-radius: 50%; display: grid; place-items: center; background: #d9d9d9; color: #fff; font-size: 11px; }
.guide-step.is-on { background: #eef4ff; color: #003eb3; }
.guide-step.is-on .guide-step__idx { background: #003eb3; }
.guide-step.is-done { color: #389e0d; }
.guide-step.is-done .guide-step__idx { background: #52c41a; }
.raise-toolbar { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
.raise-check { display: flex; align-items: center; gap: 4px; font-size: 13px; cursor: pointer; }
.raise-params { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10px; }
.raise-ops { display: flex; align-items: center; gap: 10px; margin: 12px 0 8px; flex-wrap: wrap; }
.raise-sum { display: flex; gap: 18px; flex-wrap: wrap; padding: 10px 12px; margin-top: 10px; background: #fafafa; border-radius: 6px; font-size: 12px; color: #595959; }
.raise-sum b { color: #1f1f1f; }
.is-add { color: #cf1322; }
.is-sub { color: #389e0d; }
</style>
