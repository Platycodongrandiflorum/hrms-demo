<template>
  <div>
    <!-- ============ 考评表三步编辑器 ============ -->
    <template v-if="editorOpen">
      <PageHead :title="editorTitle">
        <button type="button" class="ui-btn ui-btn--default" @click="closeEditor">返回列表</button>
        <button type="button" class="ui-btn ui-btn--default" @click="previewEditor">预览绩效表</button>
        <button v-if="!editorReadonly" type="button" class="ui-btn ui-btn--primary" @click="saveFormDraft">保存考评表</button>
      </PageHead>

      <div v-if="editorReadonly" class="ui-alert ui-alert--warning" style="margin-bottom: 12px">
        <span class="ui-alert__icon">!</span>
        <span>该考评表已发起考核，流程进行中：仅可预览与复制，不可修改模板与流程，也不可删除。如需调整，请复制为新考评表后修改。</span>
      </div>

      <div class="pf-editor-steps">
        <button
          v-for="(s, i) in editorSteps"
          :key="s"
          type="button"
          class="pf-editor-step"
          :class="{ 'is-on': editorStep === i + 1, 'is-done': editorStep > i + 1 }"
          @click="goStep(i + 1)"
        >
          <span class="pf-editor-step__idx">{{ i + 1 }}</span>
          <span>{{ s }}</span>
        </button>
      </div>

      <!-- 第一步：基础信息 -->
      <div v-show="editorStep === 1" class="ui-card">
        <div class="pf-card-head"><h3>基础信息</h3><span class="pf-card-head__count">带 * 为必填项</span></div>
        <div class="ui-card__body">
          <div class="pv-form-grid">
            <div class="ui-field">
              <div class="ui-field__label ui-field__label--required">考评表名称</div>
              <input v-model="formDraft.name" class="ui-input" placeholder="如 月度绩效考评表" :disabled="editorReadonly" />
            </div>
            <div class="ui-field">
              <div class="ui-field__label ui-field__label--required">考核周期</div>
              <select v-model="formDraft.cycle" class="ui-select" :disabled="editorReadonly">
                <option>月度</option><option>季度</option><option>半年度</option><option>年度</option><option>试用期</option>
              </select>
            </div>
            <div class="ui-field">
              <div class="ui-field__label ui-field__label--required">考核开始日</div>
              <input v-model="formDraft.start" type="date" class="ui-input" :disabled="editorReadonly" />
            </div>
            <div class="ui-field">
              <div class="ui-field__label ui-field__label--required">考核结束日</div>
              <input v-model="formDraft.end" type="date" class="ui-input" :disabled="editorReadonly" />
            </div>
            <div class="ui-field">
              <div class="ui-field__label ui-field__label--required">满分</div>
              <input v-model.number="formDraft.full" type="number" class="ui-input" :disabled="editorReadonly" />
            </div>
            <div class="ui-field">
              <div class="ui-field__label ui-field__label--required">算分规则</div>
              <select v-model="formDraft.mode" class="ui-select" :disabled="editorReadonly">
                <option>加和</option><option>加权</option>
              </select>
              <div class="pf-row-sub">加和：各指标得分直接相加；加权：按指标权重折算后相加</div>
            </div>
            <div class="ui-field">
              <div class="ui-field__label">状态</div>
              <select v-model="formDraft.status" class="ui-select" :disabled="editorReadonly">
                <option>生效</option><option>草稿</option><option>停用</option>
              </select>
            </div>
            <div class="ui-field">
              <div class="ui-field__label">被考核人数</div>
              <input :value="peopleCount + ' 人'" class="ui-input" disabled />
            </div>
            <div class="ui-field" style="grid-column: 1 / -1">
              <div class="ui-field__label ui-field__label--required">被考核对象</div>
              <div class="pf-radio-row">
                <label><input v-model="formDraft.people.type" type="radio" value="all" :disabled="editorReadonly" @change="onPeopleType" /> 全体员工</label>
                <label><input v-model="formDraft.people.type" type="radio" value="dept" :disabled="editorReadonly" @change="onPeopleType" /> 指定部门</label>
                <label><input v-model="formDraft.people.type" type="radio" value="names" :disabled="editorReadonly" @change="onPeopleType" /> 指定人员</label>
              </div>
            </div>
            <div v-if="formDraft.people.type === 'dept'" class="ui-field" style="grid-column: 1 / -1">
              <div class="ui-field__label">选择部门（可多选）</div>
              <div class="pf-check-grid">
                <label v-for="d in PERF_DEPTS" :key="d" class="pf-check-item" :class="{ 'is-disabled': editorReadonly }">
                  <input v-model="formDraft.people.depts" type="checkbox" :value="d" :disabled="editorReadonly" />
                  <span>{{ d }}</span>
                  <span class="pf-check-item__count">{{ deptCount(d) }} 人</span>
                </label>
              </div>
            </div>
            <div v-if="formDraft.people.type === 'names'" class="ui-field" style="grid-column: 1 / -1">
              <div class="ui-field__label">指定人员</div>
              <input v-model="namesText" class="ui-input" placeholder="多个姓名用顿号或逗号分隔，如：周杰、何静" :disabled="editorReadonly" />
              <div class="pf-row-sub">也可直接在「考评表」列表中选择指定人员名单</div>
            </div>
          </div>
          <div v-if="stepError" class="ui-field__error" style="margin-top: 10px">{{ stepError }}</div>
          <div v-if="peopleTextPreview" class="pf-rule-note" style="margin: 12px 0 0">
            被考核对象：{{ peopleTextPreview }}，合计约 {{ peopleCount }} 人。
          </div>
        </div>
      </div>

      <!-- 第二步：模板设计 -->
      <div v-show="editorStep === 2" class="ui-card">
        <div class="pf-card-head">
          <h3>模板设计</h3>
          <div class="pf-card-head__act">
            <span class="pf-card-head__count">权重合计 <b :style="{ color: totalWeight === 100 ? '#389e0d' : '#cf1322' }">{{ totalWeight }}%</b>（需等于 100%）</span>
            <button v-if="!editorReadonly" type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="addDim">+ 新增维度</button>
          </div>
        </div>
        <div class="ui-card__body">
          <div v-if="!formDraft.dims.length" class="pv-empty-cell" style="padding: 24px">还没有维度，请点击「新增维度」开始配置考核指标</div>
          <div v-for="(d, di) in formDraft.dims" :key="d.uid" class="pf-dim-card">
            <div class="pf-dim-card__head">
              <span class="pf-dim-card__name">维度 {{ di + 1 }}</span>
              <input v-model="d.name" class="ui-input" style="width: 180px" placeholder="维度名称，如 业绩" :disabled="editorReadonly" />
              <span class="pf-card-head__count">小计 {{ dimWeight(d) }}%</span>
              <button v-if="!editorReadonly" type="button" class="ui-btn ui-btn--link" style="margin-left: auto; color: #cf1322" @click="removeDim(di)">删除维度</button>
            </div>
            <div class="pv-table-wrap">
              <table class="ui-table">
                <thead><tr><th style="width: 230px">指标</th><th>考核标准</th><th style="width: 100px">权重（%）</th><th style="width: 70px">操作</th></tr></thead>
                <tbody>
                  <tr v-for="(it, ii) in d.items" :key="it.uid">
                    <td>
                      <select v-model="it.name" class="ui-select" :disabled="editorReadonly" @change="onIndicatorPick(it)">
                        <option value="">请选择指标</option>
                        <option v-for="ind in perf.indicators" :key="ind.id" :value="ind.name">{{ ind.name }}（{{ ind.type }}）</option>
                      </select>
                    </td>
                    <td>
                      <textarea v-model="it.std" class="ui-textarea" rows="2" placeholder="考核标准" :disabled="editorReadonly"></textarea>
                    </td>
                    <td><input v-model.number="it.wt" type="number" min="0" max="100" class="ui-input" :disabled="editorReadonly" /></td>
                    <td>
                      <button v-if="!editorReadonly" type="button" class="ui-btn ui-btn--link" style="color: #cf1322" @click="removeDimItem(d, ii)">移除</button>
                      <span v-else class="pf-muted">—</span>
                    </td>
                  </tr>
                  <tr v-if="!d.items.length"><td colspan="4" class="pv-empty-cell">该维度下暂无指标</td></tr>
                </tbody>
              </table>
            </div>
            <div v-if="!editorReadonly" style="padding: 0 14px 12px">
              <button type="button" class="ui-btn ui-btn--link" @click="addDimItem(d)">+ 添加指标</button>
            </div>
          </div>
          <div v-if="!editorReadonly" class="pf-rule-note" style="margin: 12px 0 0">
            同一考评表内指标不可重复；全部指标权重合计必须等于 100%。修改指标选择时会自动带入指标库中的考核标准与权重。
          </div>
          <div v-if="stepError" class="ui-field__error" style="margin-top: 10px">{{ stepError }}</div>
        </div>
      </div>

      <!-- 第三步：流程设计 -->
      <div v-show="editorStep === 3" class="ui-card">
        <div class="pf-card-head"><h3>流程设计</h3><span class="pf-card-head__count">评分环节至少启用一项</span></div>
        <div class="ui-card__body">
          <div class="pv-form-grid">
            <div class="ui-field">
              <div class="ui-field__label">考评对象</div>
              <input :value="peopleTextPreview" class="ui-input" disabled />
            </div>
            <div class="ui-field">
              <div class="ui-field__label">评分总权重</div>
              <input :value="flowWeightSum + '%'" class="ui-input" disabled />
              <div class="pf-row-sub">启用自评与上级评分时，两者权重合计需为 100%</div>
            </div>
            <div class="ui-field" style="grid-column: 1 / -1">
              <div class="ui-field__label">考核流程</div>
              <div class="pf-flow-box">
                <label class="pf-flow-row">
                  <input v-model="formDraft.flow.selfOn" type="checkbox" :disabled="editorReadonly" />
                  <span class="pf-flow-row__name">员工自评</span>
                  <span class="pf-flow-row__desc">员工本人在线填写各指标自评得分</span>
                  <span class="pf-flow-row__wt">
                    权重
                    <input v-model.number="formDraft.flow.selfWt" type="number" min="0" max="100" class="ui-input" style="width: 78px" :disabled="editorReadonly || !formDraft.flow.selfOn" /> %
                  </span>
                </label>
                <div v-if="formDraft.flow.selfOn" class="pf-flow-note">
                  <input v-model="formDraft.flow.selfNote" class="ui-input" placeholder="自评填写说明（对员工可见）" :disabled="editorReadonly" />
                </div>
                <label class="pf-flow-row">
                  <input v-model="formDraft.flow.supOn" type="checkbox" :disabled="editorReadonly" />
                  <span class="pf-flow-row__name">上级评分</span>
                  <span class="pf-flow-row__desc">由被考核人的直属上级评分并填写评语</span>
                  <span class="pf-flow-row__wt">
                    权重
                    <input v-model.number="formDraft.flow.supWt" type="number" min="0" max="100" class="ui-input" style="width: 78px" :disabled="editorReadonly || !formDraft.flow.supOn" /> %
                  </span>
                </label>
                <label class="pf-flow-row">
                  <input v-model="formDraft.flow.scoreOk" type="checkbox" :disabled="editorReadonly" />
                  <span class="pf-flow-row__name">分数确认</span>
                  <span class="pf-flow-row__desc">员工确认最终得分；不确认可发起分数确认反馈，由发起人处理</span>
                  <span class="pf-flow-row__wt pf-muted">可选</span>
                </label>
              </div>
            </div>
            <div class="ui-field">
              <div class="ui-field__label">目标类型</div>
              <select v-model="formDraft.flow.target" class="ui-select" :disabled="editorReadonly">
                <option>全员</option><option>部门负责人</option><option>指定人员</option>
              </select>
            </div>
          </div>
          <div class="pf-rule-note" style="margin: 12px 0 0">
            流程顺序：发起考核 → 指标确认（超时自动通过） → 员工自评 → 上级评分 → 分数确认 → 归档。评分权重在上一环节全部完成后生效，归档后结果进入绩效档案。
          </div>
          <div v-if="stepError" class="ui-field__error" style="margin-top: 10px">{{ stepError }}</div>
        </div>
      </div>

      <div class="pf-editor-foot">
        <button type="button" class="ui-btn ui-btn--default" @click="closeEditor">取消</button>
        <button v-if="editorStep > 1" type="button" class="ui-btn ui-btn--default" @click="goStep(editorStep - 1)">上一步</button>
        <button v-if="editorStep < 3" type="button" class="ui-btn ui-btn--primary" @click="nextStep">下一步</button>
        <button v-else-if="!editorReadonly" type="button" class="ui-btn ui-btn--primary" @click="saveFormDraft">保存考评表</button>
      </div>
    </template>

    <!-- ============ 列表页 ============ -->
    <template v-else>
      <PageHead title="绩效设置" />

      <div class="page-tabs pf-nav-tabs">
        <button v-for="t in tabs" :key="t.key" type="button" class="page-tab" :class="{ 'is-on': tab === t.key }" @click="tab = t.key">
          {{ t.label }}
        </button>
      </div>

      <!-- 指标库 -->
      <div v-if="tab === 'indicator'" class="ui-card">
        <div class="pf-card-head">
          <h3>指标库（共 {{ perf.indicators.length }} 项，启用 {{ enabledCount }} 项）</h3>
          <div class="pf-card-head__act">
            <input v-model="kw" class="ui-input" style="width: 220px" placeholder="搜索指标名称 / 标准" />
            <button type="button" class="ui-btn ui-btn--primary" @click="openIndicator()">+ 新增指标</button>
          </div>
        </div>
        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead>
              <tr>
                <th>指标名称</th><th>指标分类</th><th>指标类型</th><th>考核标准</th>
                <th>权重</th><th>评分方式</th><th>备注</th><th>状态</th><th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in pageRows" :key="row.id">
                <td class="pv-strong">{{ row.name }}</td>
                <td>{{ catName(row.cat) }}</td>
                <td>{{ row.type }}</td>
                <td class="pf-feedback-text">{{ row.std }}</td>
                <td class="pv-num">{{ row.wt }}%</td>
                <td>{{ row.mode || '数值' }}</td>
                <td>{{ row.note || '—' }}</td>
                <td><UiTag :text="row.status ? '启用' : '停用'" /></td>
                <td>
                  <div class="pv-ops">
                    <button type="button" class="ui-btn ui-btn--link" @click="perf.toggleIndicator(row.id)">{{ row.status ? '停用' : '启用' }}</button>
                    <button type="button" class="ui-btn ui-btn--link" @click="openIndicator(row)">编辑</button>
                    <button type="button" class="ui-btn ui-btn--link" style="color: #cf1322" @click="removeIndicator(row)">删除</button>
                  </div>
                </td>
              </tr>
              <tr v-if="!pageRows.length"><td colspan="9" class="pv-empty-cell">暂无匹配的指标</td></tr>
            </tbody>
          </table>
        </div>
        <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
      </div>

      <!-- 指标类别管理 -->
      <div v-else-if="tab === 'category'" class="ui-card">
        <div class="pf-card-head">
          <h3>指标类别</h3>
          <div class="pf-card-head__act">
            <span class="pf-card-head__count">共 {{ perf.categories.length }} 个类别</span>
            <button type="button" class="ui-btn ui-btn--primary" @click="openCat()">+ 新增类别</button>
          </div>
        </div>
        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead><tr><th style="width: 180px">类别名称</th><th style="width: 110px">关联指标数</th><th>说明</th><th style="width: 150px">操作</th></tr></thead>
            <tbody>
              <tr v-for="c in catPageRows" :key="c.id">
                <td class="pv-strong">{{ c.name }}</td>
                <td>
                  <button type="button" class="ui-btn ui-btn--link pv-num" @click="openLinked(c)">{{ indicatorCount(c.id) }} 项</button>
                </td>
                <td class="pf-muted">{{ c.desc || (indicatorCount(c.id) ? '用于指标分组与考评表配置' : '暂未关联指标') }}</td>
                <td>
                  <div class="pv-ops">
                    <button type="button" class="ui-btn ui-btn--link" @click="openCat(c)">编辑</button>
                    <button type="button" class="ui-btn ui-btn--link" style="color: #cf1322" @click="removeCategory(c)">删除</button>
                  </div>
                </td>
              </tr>
              <tr v-if="!catPageRows.length"><td colspan="4" class="pv-empty-cell">暂无类别</td></tr>
            </tbody>
          </table>
        </div>
        <UiPager v-model:page="catPage" v-model:size="catSize" :total="perf.categories.length" />
      </div>

      <!-- 考评表 -->
      <div v-else class="ui-card">
        <div class="pf-card-head">
          <h3>考评表</h3>
          <div class="pf-card-head__act">
            <input v-model="formKw" class="ui-input" style="width: 200px" placeholder="搜索考评表名称" />
            <button type="button" class="ui-btn ui-btn--primary" @click="openFormEditor()">+ 新增考评表</button>
          </div>
        </div>
        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead><tr><th>考评表名称</th><th>周期类型</th><th>考核时间</th><th>算分规则</th><th>被考核对象</th><th>状态</th><th>操作</th></tr></thead>
            <tbody>
              <tr v-for="f in formRows" :key="f.id">
                <td>
                  <div class="pv-strong">{{ f.name }}</div>
                  <div v-if="isLaunched(f)" class="pf-row-sub" style="color: #ad6800">已发起 · 不可编辑 / 不可删</div>
                </td>
                <td>{{ f.cycle }}</td>
                <td class="pv-num">{{ f.range || (f.start + ' ~ ' + f.end) }}</td>
                <td>{{ f.mode }} · 权重 {{ weightSum(f) }}%</td>
                <td class="pf-feedback-text">{{ peopleText(f) }}</td>
                <td><UiTag :text="f.status" /></td>
                <td>
                  <div class="pv-ops">
                    <button type="button" class="ui-btn ui-btn--link" @click="preview = f">预览</button>
                    <button v-if="!isLaunched(f)" type="button" class="ui-btn ui-btn--link" @click="openFormEditor(f)">编辑</button>
                    <button type="button" class="ui-btn ui-btn--link" @click="copyForm(f)">复制</button>
                    <button v-if="!isLaunched(f)" type="button" class="ui-btn ui-btn--link" style="color: #cf1322" @click="removeForm(f)">删除</button>
                  </div>
                </td>
              </tr>
              <tr v-if="!formRows.length"><td colspan="7" class="pv-empty-cell">暂无匹配的考评表</td></tr>
            </tbody>
          </table>
        </div>
        <UiPager v-model:page="formPage" v-model:size="size" :total="formRows.length" />
      </div>

      <!-- 指标 新增/编辑 -->
      <UiModal v-model="indicatorModal" :title="indicatorForm.id ? '编辑指标' : '新增指标'" size="lg">
        <div class="pv-form-grid">
          <div class="ui-field">
            <div class="ui-field__label ui-field__label--required">指标名称</div>
            <input v-model="indicatorForm.name" class="ui-input" placeholder="请输入指标名称" />
          </div>
          <div class="ui-field">
            <div class="ui-field__label ui-field__label--required">指标分类</div>
            <select v-model="indicatorForm.cat" class="ui-select">
              <option v-for="c in perf.categories" :key="c.id" :value="c.id">{{ c.name }}</option>
            </select>
          </div>
          <div class="ui-field">
            <div class="ui-field__label ui-field__label--required">指标类型</div>
            <select v-model="indicatorForm.type" class="ui-select">
              <option>定量</option><option>定性</option><option>加分项</option><option>减分项</option>
            </select>
          </div>
          <div class="ui-field">
            <div class="ui-field__label ui-field__label--required">权重（%）</div>
            <input v-model.number="indicatorForm.wt" type="number" min="0" max="100" class="ui-input" placeholder="0-100" />
            <div class="pf-row-sub">权重用于计算加权得分，同一考评表内全部指标权重合计应为 100%</div>
          </div>
          <div class="ui-field">
            <div class="ui-field__label">评分方式</div>
            <select v-model="indicatorForm.mode" class="ui-select">
              <option>数值</option><option>等级</option><option>加减分</option>
            </select>
            <div class="pf-row-sub">数值：按实际结果打分；等级：按档位折算；加减分：在总分上增减</div>
          </div>
          <div class="ui-field">
            <div class="ui-field__label">状态</div>
            <select v-model="indicatorForm.status" class="ui-select">
              <option :value="1">启用</option><option :value="0">停用</option>
            </select>
          </div>
          <div class="ui-field" style="grid-column: 1 / -1">
            <div class="ui-field__label ui-field__label--required">考核标准</div>
            <textarea v-model="indicatorForm.std" class="ui-textarea" rows="3" placeholder="请描述达成标准与计分口径"></textarea>
          </div>
          <div class="ui-field">
            <div class="ui-field__label">备注</div>
            <input v-model="indicatorForm.note" class="ui-input" placeholder="选填" />
          </div>
        </div>
        <div v-if="indicatorError" class="ui-field__error" style="margin-top: 8px">{{ indicatorError }}</div>
        <template #footer>
          <button type="button" class="ui-btn ui-btn--default" @click="indicatorModal = false">取消</button>
          <button type="button" class="ui-btn ui-btn--primary" @click="saveIndicator">保存</button>
        </template>
      </UiModal>

      <!-- 类别 新增/编辑 -->
      <UiModal v-model="catModal" :title="catForm.id ? '编辑类别' : '新增类别'">
        <div class="ui-field" style="margin-bottom: 12px">
          <div class="ui-field__label ui-field__label--required">类别名称</div>
          <input v-model="catForm.name" class="ui-input" placeholder="请输入类别名称" />
        </div>
        <div class="ui-field">
          <div class="ui-field__label">类别说明</div>
          <textarea v-model="catForm.desc" class="ui-textarea" rows="2" placeholder="说明该类别下的指标口径（选填）"></textarea>
        </div>
        <div v-if="catError" class="ui-field__error" style="margin-top: 8px">{{ catError }}</div>
        <template #footer>
          <button type="button" class="ui-btn ui-btn--default" @click="catModal = false">取消</button>
          <button type="button" class="ui-btn ui-btn--primary" @click="saveCat">保存</button>
        </template>
      </UiModal>

      <!-- 关联指标查看 -->
      <UiModal v-model="linkedModal" :title="linkedCat ? `「${linkedCat.name}」关联指标` : '关联指标'" size="lg">
        <template v-if="linkedCat">
          <div class="pf-rule-note" style="margin: 0 0 10px">
            {{ linkedCat.desc || '该类别下的指标会出现在考评表指标选择列表中。' }} 共 {{ linkedRows.length }} 项。
          </div>
          <div class="pv-table-wrap">
            <table class="ui-table">
              <thead><tr><th>指标名称</th><th style="width: 80px">类型</th><th style="width: 70px">权重</th><th style="width: 80px">评分方式</th><th style="width: 80px">状态</th></tr></thead>
              <tbody>
                <tr v-for="it in linkedRows" :key="it.id">
                  <td class="pv-strong">{{ it.name }}</td>
                  <td>{{ it.type }}</td>
                  <td class="pv-num">{{ it.wt }}%</td>
                  <td>{{ it.mode || '数值' }}</td>
                  <td><UiTag :text="it.status ? '启用' : '停用'" /></td>
                </tr>
                <tr v-if="!linkedRows.length"><td colspan="5" class="pv-empty-cell">该类别下暂无关联指标</td></tr>
              </tbody>
            </table>
          </div>
        </template>
        <template #footer>
          <button type="button" class="ui-btn ui-btn--primary" @click="linkedCat = null">关闭</button>
        </template>
      </UiModal>

    </template>

    <!-- 考评表预览 -->
    <UiModal v-model="previewModal" :title="preview ? `${preview.name} · 预览` : '考评表'" size="lg">
      <template v-if="preview">
        <div class="pf-detail-grid">
          <div class="ui-desc__item"><span class="ui-desc__label">考核周期</span><span class="ui-desc__value">{{ preview.cycle }}</span></div>
          <div class="ui-desc__item"><span class="ui-desc__label">考核区间</span><span class="ui-desc__value">{{ preview.range || (preview.start + ' ~ ' + preview.end) }}</span></div>
          <div class="ui-desc__item"><span class="ui-desc__label">满分</span><span class="ui-desc__value">{{ preview.full }} 分</span></div>
          <div class="ui-desc__item"><span class="ui-desc__label">算分规则</span><span class="ui-desc__value">{{ preview.mode }}</span></div>
          <div class="ui-desc__item"><span class="ui-desc__label">被考核对象</span><span class="ui-desc__value">{{ peopleText(preview) }}</span></div>
          <div class="ui-desc__item"><span class="ui-desc__label">状态</span><span class="ui-desc__value">{{ preview.status }}{{ isLaunched(preview) ? '（流程中）' : '' }}</span></div>
        </div>
        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead><tr><th style="width: 110px">维度</th><th style="width: 150px">名称</th><th>考核标准</th><th style="width: 70px">权重</th></tr></thead>
            <tbody>
              <template v-for="d in preview.dims" :key="d.name">
                <tr v-for="(it, idx) in d.items" :key="it.name">
                  <td v-if="idx === 0" class="pf-dim" :rowspan="d.items.length">{{ d.name }}</td>
                  <td class="pv-strong">{{ it.name }}</td>
                  <td class="pf-feedback-text">{{ it.std }}</td>
                  <td class="pv-num">{{ it.wt }}%</td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
        <div class="pf-rule-note">
          权重合计：{{ weightSum(preview) }}% · 满分 {{ preview.full }} 分；流程：{{ flowText(preview.flow) }}
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--primary" @click="preview = null">关闭</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { ElMessageBox } from 'element-plus'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { usePerfStore, PERF_DEPTS } from '@/stores/perf'
import { buildEmployees } from '@/data/seed'
import { toastOk, toastWarn } from '@/utils/toast'

const perf = usePerfStore()
const tabs = [
  { key: 'indicator', label: '指标库' },
  { key: 'category', label: '指标类别管理' },
  { key: 'form', label: '考评表' }
]
const tab = ref('indicator')
const kw = ref('')
const page = ref(1)
const size = ref(10)
const catPage = ref(1)
const catSize = ref(5)
const formKw = ref('')
const formPage = ref(1)

const employees = buildEmployees()
const deptCounts = computed(() => {
  const map = {}
  employees.forEach((e) => { map[e.dept] = (map[e.dept] || 0) + 1 })
  return map
})
function deptCount(d) {
  return deptCounts.value[d] || 3
}

const enabledCount = computed(() => perf.indicators.filter((x) => x.status).length)
const filtered = computed(() => {
  const k = kw.value.trim()
  return perf.indicators.filter((x) => !k || x.name.includes(k) || x.std.includes(k))
})
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))
const catPageRows = computed(() => perf.categories.slice((catPage.value - 1) * catSize.value, catPage.value * catSize.value))
const formRows = computed(() => {
  const k = formKw.value.trim()
  return perf.forms.filter((f) => !k || f.name.includes(k))
})
watch(kw, () => { page.value = 1 })
watch(formKw, () => { formPage.value = 1 })

function catName(id) {
  return perf.categories.find((c) => c.id === id)?.name || '—'
}
function indicatorCount(id) {
  return perf.indicators.filter((x) => x.cat === id).length
}
function weightSum(f) {
  return (f.dims || []).reduce((s, d) => s + d.items.reduce((a, i) => a + Number(i.wt || 0), 0), 0)
}
function peopleOfForm(f) {
  const p = f.people || { type: 'all', depts: [], names: [] }
  if (p.type === 'all') return employees.length
  if (p.type === 'names') return p.names?.length || 0
  return (p.depts || []).reduce((s, d) => s + deptCount(d), 0)
}
function peopleText(f) {
  if (f.peopleNote) return f.peopleNote
  const p = f.people || {}
  if (p.type === 'all') return '全体员工'
  if (p.type === 'names') return p.names?.length ? `指定人员（${p.names.length} 人）` : '指定人员'
  return p.depts?.length ? p.depts.join('、') : '未选择部门'
}
function flowText(flow) {
  if (!flow) return '—'
  const parts = []
  if (flow.selfOn) parts.push(`员工自评 ${flow.selfWt}%`)
  if (flow.supOn) parts.push(`上级评分 ${flow.supWt}%`)
  if (flow.scoreOk) parts.push('员工分数确认')
  return parts.join(' → ') || '未配置评分环节'
}
const launchedForms = computed(() => new Set(perf.assessments.filter((a) => a.status !== '已归档').map((a) => a.form)))
function isLaunched(f) {
  return launchedForms.value.has(f.name)
}

/* ---------------- 指标 ---------------- */
const indicatorModal = ref(false)
const indicatorError = ref('')
const indicatorForm = reactive({ id: '', name: '', cat: 'c1', type: '定量', mode: '数值', wt: 10, std: '', note: '', status: 1 })

function openIndicator(row) {
  indicatorError.value = ''
  Object.assign(indicatorForm, row
    ? { ...row, mode: row.mode || '数值' }
    : { id: '', name: '', cat: perf.categories[0].id, type: '定量', mode: '数值', wt: 10, std: '', note: '', status: 1 })
  indicatorModal.value = true
}
function indicatorRefs(name) {
  return [...new Set(perf.forms.filter((f) => (f.dims || []).some((d) => d.items.some((it) => it.name === name))).map((f) => f.name))]
}
function saveIndicator() {
  indicatorError.value = ''
  if (!indicatorForm.name.trim()) return (indicatorError.value = '请填写指标名称')
  if (!indicatorForm.std.trim()) return (indicatorError.value = '请填写考核标准')
  const wt = Number(indicatorForm.wt)
  if (Number.isNaN(wt) || wt < 0 || wt > 100) return (indicatorError.value = '权重需为 0-100 之间的数字')
  const dup = perf.indicators.find((x) => x.name === indicatorForm.name.trim() && x.id !== indicatorForm.id)
  if (dup) return (indicatorError.value = '指标名称已存在，请更换名称')
  perf.saveIndicator({ ...indicatorForm, name: indicatorForm.name.trim(), wt })
  indicatorModal.value = false
  toastOk('指标已保存')
}
async function removeIndicator(row) {
  const refs = indicatorRefs(row.name)
  if (refs.length) {
    await ElMessageBox.alert(
      `指标「${row.name}」已被 ${refs.length} 张考评表引用（${refs.join('、')}）。删除后将无法在考评表中继续选用，历史考评表与档案中的指标快照仍会保留。`,
      '删除指标',
      { confirmButtonText: '我知道了', type: 'warning' }
    ).catch(() => {})
  }
  try {
    await ElMessageBox.confirm(
      refs.length ? `确认删除指标「${row.name}」吗？` : `确定删除指标「${row.name}」吗？删除后不可恢复。`,
      '删除指标',
      { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' }
    )
    perf.removeIndicator(row.id)
    toastOk('指标已删除')
  } catch { /* cancelled */ }
}

/* ---------------- 类别 ---------------- */
const catModal = ref(false)
const catError = ref('')
const catForm = reactive({ id: '', name: '', desc: '' })
function openCat(c) {
  catError.value = ''
  Object.assign(catForm, c ? { id: c.id, name: c.name, desc: c.desc || '' } : { id: '', name: '', desc: '' })
  catModal.value = true
}
function saveCat() {
  catError.value = ''
  const name = catForm.name.trim()
  if (!name) return (catError.value = '请输入类别名称')
  if (perf.categories.some((c) => c.name === name && c.id !== catForm.id)) return (catError.value = '类别名称已存在')
  if (catForm.id) {
    perf.updateCategory(catForm.id, { name, desc: catForm.desc.trim() })
    toastOk('类别已更新')
  } else {
    perf.addCategory(name, catForm.desc.trim())
    toastOk('类别已新增')
  }
  catModal.value = false
}
async function removeCategory(c) {
  const n = indicatorCount(c.id)
  if (c.builtin) {
    await ElMessageBox.alert(`「${c.name}」为系统内置类别，用于指标分类与考评表口径，不能删除。`, '无法删除', { confirmButtonText: '我知道了', type: 'warning' }).catch(() => {})
    return
  }
  if (n) {
    await ElMessageBox.alert(
      `「${c.name}」已关联 ${n} 项指标，不能直接删除。请先将这些指标调整到其他类别后再删除。`,
      '无法删除',
      { confirmButtonText: '我知道了', type: 'warning' }
    ).catch(() => {})
    return
  }
  try {
    await ElMessageBox.confirm(`确定删除类别「${c.name}」吗？删除后不可恢复。`, '删除类别', { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' })
    perf.removeCategory(c.id)
    toastOk('类别已删除')
  } catch { /* cancelled */ }
}

const linkedCat = ref(null)
const linkedModal = computed({ get: () => !!linkedCat.value, set: (v) => { if (!v) linkedCat.value = null } })
const linkedRows = computed(() => (linkedCat.value ? perf.indicators.filter((x) => x.cat === linkedCat.value.id) : []))
function openLinked(c) {
  linkedCat.value = c
}

/* ---------------- 考评表编辑器 ---------------- */
const editorSteps = ['基础信息', '模板设计', '流程设计']
const editorOpen = ref(false)
const editorStep = ref(1)
const editorReadonly = ref(false)
const stepError = ref('')
const editingId = ref('')
const namesText = ref('')
let uidSeed = 1
const newUid = () => 'u' + (uidSeed++)

const formDraft = reactive(blankForm())
function blankForm() {
  return {
    id: '', name: '', cycle: '月度', start: '2026-12-01', end: '2026-12-31', full: 100, mode: '加权', status: '草稿',
    allIndWt: 100,
    people: { type: 'dept', depts: [], names: [] },
    flow: { target: '全员', selfOn: true, selfWt: 20, selfNote: '自评由员工本人填写，作为上级评分参考', supOn: true, supWt: 80, scoreOk: true },
    dims: []
  }
}
function normalizeDraft(f) {
  return {
    ...blankForm(),
    ...JSON.parse(JSON.stringify(f)),
    people: { type: f.people?.type || 'dept', depts: [...(f.people?.depts || [])], names: [...(f.people?.names || [])] },
    flow: { ...blankForm().flow, ...(f.flow || {}) },
    dims: (f.dims || []).map((d) => ({ uid: newUid(), name: d.name, items: (d.items || []).map((it) => ({ uid: newUid(), name: it.name, std: it.std || '', wt: Number(it.wt) || 0 })) }))
  }
}
const editorTitle = computed(() => (editingId.value ? `考评表编辑 · ${formDraft.name}` : `新建考评表 · ${formDraft.name || '未命名'}`))
const peopleCount = computed(() => peopleOfForm(formDraft))
const peopleTextPreview = computed(() => {
  const p = formDraft.people
  if (p.type === 'all') return `全体员工（${employees.length} 人）`
  if (p.type === 'names') return p.names.length ? `指定人员：${p.names.join('、')}` : '指定人员（未填写）'
  return p.depts.length ? `指定部门：${p.depts.join('、')}` : '指定部门（未选择）'
})
const totalWeight = computed(() => weightSum(formDraft))
const flowWeightSum = computed(() => (formDraft.flow.selfOn ? Number(formDraft.flow.selfWt) || 0 : 0) + (formDraft.flow.supOn ? Number(formDraft.flow.supWt) || 0 : 0))
function dimWeight(d) {
  return d.items.reduce((s, it) => s + Number(it.wt || 0), 0)
}

function openFormEditor(f) {
  stepError.value = ''
  editingId.value = f?.id || ''
  editorReadonly.value = f ? isLaunched(f) : false
  const draft = f ? normalizeDraft(f) : blankForm()
  Object.keys(formDraft).forEach((k) => delete formDraft[k])
  Object.assign(formDraft, draft)
  if (!f) {
    formDraft.dims = [
      { uid: newUid(), name: '业绩', items: [{ uid: newUid(), name: '销售目标达成率', std: '实际销售额较上一周期同比提升≥20%计满分；每低5%减1分。', wt: 60 }] },
      { uid: newUid(), name: '能力', items: [{ uid: newUid(), name: '岗位专业能力', std: '业务场景评审：独立完成并输出解决方案为5分。', wt: 40 }] }
    ]
  }
  namesText.value = formDraft.people.names.join('、')
  editorStep.value = 1
  editorOpen.value = true
}
function closeEditor() {
  editorOpen.value = false
  stepError.value = ''
}
function onPeopleType() {
  if (formDraft.people.type !== 'names') formDraft.people.names = []
  if (formDraft.people.type !== 'dept') formDraft.people.depts = []
}
function goStep(n) {
  stepError.value = ''
  editorStep.value = n
}
function validateStep1() {
  const name = (formDraft.name || '').trim()
  if (!name) return '请填写考评表名称'
  if (perf.forms.some((f) => f.name === name && f.id !== editingId.value)) return '考评表名称已存在，请更换名称'
  if (!formDraft.start || !formDraft.end) return '请选择考核开始日与结束日'
  if (formDraft.start > formDraft.end) return '考核开始日不能晚于结束日'
  if (!formDraft.full || Number(formDraft.full) <= 0) return '满分需大于 0'
  if (formDraft.people.type === 'dept' && !formDraft.people.depts.length) return '请至少选择一个被考核部门'
  if (formDraft.people.type === 'names') {
    const names = namesText.value.split(/[、,，\s]+/).filter(Boolean)
    if (!names.length) return '请填写指定人员名单'
    formDraft.people.names = names
  }
  return ''
}
function validateStep2() {
  if (!formDraft.dims.length) return '请至少配置一个考核维度'
  const names = new Set()
  for (const d of formDraft.dims) {
    if (!(d.name || '').trim()) return '请填写维度名称'
    if (!d.items.length) return `维度「${d.name}」下至少需要一个指标`
    for (const it of d.items) {
      if (!it.name) return `维度「${d.name}」存在未选择指标的条目`
      if (names.has(it.name)) return `指标「${it.name}」重复，同一考评表内不可重复配置`
      names.add(it.name)
      if (!it.std.trim()) return `指标「${it.name}」缺少考核标准`
      if (Number(it.wt) <= 0) return `指标「${it.name}」权重大于 0`
    }
  }
  if (totalWeight.value !== 100) return `指标权重合计为 ${totalWeight.value}%，需调整为 100%`
  return ''
}
function validateStep3() {
  if (!formDraft.flow.selfOn && !formDraft.flow.supOn) return '自评与上级评分至少启用一项'
  if (formDraft.flow.selfOn && formDraft.flow.supOn && flowWeightSum.value !== 100) return `自评与上级评分权重合计为 ${flowWeightSum.value}%，需等于 100%`
  return ''
}
function nextStep() {
  stepError.value = ''
  if (editorStep.value === 1) {
    const err = validateStep1()
    if (err) return (stepError.value = err)
  } else if (editorStep.value === 2) {
    const err = validateStep2()
    if (err) return (stepError.value = err)
  }
  editorStep.value = Math.min(3, editorStep.value + 1)
}
function addDim() {
  formDraft.dims.push({ uid: newUid(), name: '', items: [] })
}
function removeDim(di) {
  formDraft.dims.splice(di, 1)
}
function addDimItem(d) {
  const used = new Set(formDraft.dims.flatMap((x) => x.items.map((i) => i.name)))
  const ind = perf.indicators.find((x) => !used.has(x.name))
  d.items.push({ uid: newUid(), name: ind?.name || '', std: ind?.std || '', wt: 0 })
}
function removeDimItem(d, ii) {
  d.items.splice(ii, 1)
}
function onIndicatorPick(it) {
  const ind = perf.indicators.find((x) => x.name === it.name)
  if (ind) {
    if (!it.std) it.std = ind.std
    if (!it.wt) it.wt = ind.wt
  }
}

function saveFormDraft() {
  stepError.value = ''
  let err = validateStep1()
  if (err) { editorStep.value = 1; return (stepError.value = err) }
  err = validateStep2()
  if (err) { editorStep.value = 2; return (stepError.value = err) }
  err = validateStep3()
  if (err) { editorStep.value = 3; return (stepError.value = err) }
  const payload = {
    id: editingId.value || undefined,
    name: formDraft.name.trim(),
    cycle: formDraft.cycle,
    start: formDraft.start,
    end: formDraft.end,
    range: `${formDraft.start} ~ ${formDraft.end}`,
    full: Number(formDraft.full),
    mode: formDraft.mode,
    status: formDraft.status || '草稿',
    allIndWt: 100,
    people: {
      type: formDraft.people.type,
      depts: formDraft.people.type === 'dept' ? [...formDraft.people.depts] : [],
      names: formDraft.people.type === 'names' ? [...formDraft.people.names] : []
    },
    peopleCount: peopleCount.value,
    peopleNote: peopleTextPreview.value.replace(/^指定部门：|^指定人员：/, ''),
    flow: { ...formDraft.flow, selfWt: Number(formDraft.flow.selfWt) || 0, supWt: Number(formDraft.flow.supWt) || 0 },
    dims: formDraft.dims.map((d) => ({
      name: d.name.trim(),
      items: d.items.map((it) => ({ name: it.name, std: it.std.trim(), wt: Number(it.wt) || 0 }))
    }))
  }
  perf.saveForm(payload)
  editorOpen.value = false
  toastOk(editingId.value ? '考评表已保存' : '考评表已创建')
}

function copyForm(f) {
  const d = normalizeDraft(f)
  const baseName = f.name.replace(/（副本\d*）$/, '')
  let name = `${baseName}（副本）`
  let n = 2
  while (perf.forms.some((x) => x.name === name)) name = `${baseName}（副本${n++}）`
  perf.saveForm({
    name, cycle: d.cycle, start: d.start, end: d.end, range: d.range, full: d.full, mode: d.mode, status: '草稿',
    allIndWt: 100, people: { ...d.people, depts: [...d.people.depts], names: [...d.people.names] },
    peopleCount: peopleOfForm(d), peopleNote: peopleText(d).replace(/^指定部门：|^指定人员：/, ''),
    flow: { ...d.flow },
    dims: d.dims.map((x) => ({ name: x.name, items: x.items.map((it) => ({ name: it.name, std: it.std, wt: it.wt })) }))
  })
  toastOk(`已复制为「${name}」，可继续编辑`)
}

async function removeForm(f) {
  if (isLaunched(f)) return toastWarn('该考评表已发起考核，流程进行中，不可删除')
  const used = perf.assessments.some((a) => a.form === f.name) || perf.archives.some((a) => a.form === f.name)
  try {
    await ElMessageBox.confirm(
      used ? `考评表「${f.name}」存在历史考核记录，删除后历史记录与档案仍保留快照，但不可再发起新考核。确认删除？` : `确定删除考评表「${f.name}」吗？`,
      '删除考评表',
      { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' }
    )
    perf.removeForm(f.id)
    toastOk('考评表已删除')
  } catch { /* cancelled */ }
}

const preview = ref(null)
const previewModal = computed({ get: () => !!preview.value, set: (v) => { if (!v) preview.value = null } })
function previewEditor() {
  preview.value = JSON.parse(JSON.stringify(formDraft))
}
</script>

<style scoped>
.pf-editor-steps { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 12px; }
.pf-editor-step {
  display: inline-flex; align-items: center; gap: 8px; padding: 8px 14px; border: 1px solid #e5e7eb; border-radius: 6px;
  background: #fff; color: #595959; font-size: 13px; cursor: pointer;
}
.pf-editor-step__idx {
  width: 20px; height: 20px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center;
  background: #f0f2f5; color: #8c8c8c; font-size: 12px;
}
.pf-editor-step.is-on { border-color: #003eb3; color: #003eb3; font-weight: 600; background: #f5f8ff; }
.pf-editor-step.is-on .pf-editor-step__idx { background: #003eb3; color: #fff; }
.pf-editor-step.is-done .pf-editor-step__idx { background: #e8f0fa; color: #003eb3; }
.pf-editor-foot { display: flex; justify-content: flex-end; gap: 8px; padding: 14px 0 6px; }
.pf-dim-card { border: 1px solid #f0f0f0; border-radius: 8px; margin-bottom: 12px; overflow: hidden; }
.pf-dim-card__head { display: flex; align-items: center; gap: 10px; padding: 10px 14px; background: #fafafa; border-bottom: 1px solid #f0f0f0; flex-wrap: wrap; }
.pf-dim-card__name { font-size: 13px; font-weight: 600; color: #1f1f1f; }
.pf-radio-row { display: flex; gap: 18px; flex-wrap: wrap; font-size: 13px; color: #1f1f1f; padding: 4px 0; }
.pf-radio-row label { display: inline-flex; align-items: center; gap: 6px; cursor: pointer; }
.pf-check-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 8px; }
.pf-check-item {
  display: flex; align-items: center; gap: 6px; padding: 7px 10px; border: 1px solid #e5e7eb; border-radius: 6px;
  font-size: 13px; color: #1f1f1f; cursor: pointer; background: #fff;
}
.pf-check-item.is-disabled { opacity: 0.7; cursor: not-allowed; }
.pf-check-item__count { margin-left: auto; font-size: 12px; color: #8c8c8c; }
.pf-flow-box { border: 1px solid #f0f0f0; border-radius: 8px; overflow: hidden; }
.pf-flow-row { display: flex; align-items: center; gap: 10px; padding: 12px 14px; border-bottom: 1px solid #f5f5f5; font-size: 13px; cursor: pointer; }
.pf-flow-row__name { font-weight: 600; color: #1f1f1f; min-width: 80px; }
.pf-flow-row__desc { color: #8c8c8c; flex: 1; }
.pf-flow-row__wt { display: inline-flex; align-items: center; gap: 6px; color: #595959; white-space: nowrap; }
.pf-flow-note { padding: 8px 14px 10px 38px; background: #fafafa; border-bottom: 1px solid #f5f5f5; }
</style>
