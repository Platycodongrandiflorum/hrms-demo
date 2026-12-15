<template>
  <div>
    <template v-if="!detailId">
      <PageHead title="花名册">
        <button type="button" class="ui-btn ui-btn--default" @click="openImport">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4M7 9l5-5 5 5M4 20h16"/></svg>
          导入花名册
        </button>
        <button type="button" class="ui-btn ui-btn--default" @click="openBatch">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v13M4 14l3 3 3-3"/><path d="M17 20V7M14 10l3-3 3 3"/></svg>
          批量异动
        </button>
        <button type="button" class="ui-btn ui-btn--primary" @click="openAdd">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>
          添加员工
        </button>
      </PageHead>

      <div class="ui-card">
        <div class="ui-card__body" style="padding-bottom: var(--space-md)">
          <div class="pv-toolbar">
            <div class="pv-filters">
              <div class="pv-filter">
                <span class="pv-filter__label">姓名</span>
                <input v-model="draft.name" class="ui-input pv-filter__ctrl" placeholder="请输入姓名，支持模糊搜索" @keyup.enter="applyFilters" />
              </div>
              <div class="pv-filter">
                <span class="pv-filter__label">身份证号</span>
                <input v-model="draft.idCard" class="ui-input pv-filter__ctrl" placeholder="请输入身份证号" @keyup.enter="applyFilters" />
              </div>
              <div class="pv-filter">
                <span class="pv-filter__label">用工主体</span>
                <div class="pv-filter__ctrl">
                  <select v-model="draft.entity" class="ui-select" @change="applyFilters">
                    <option value="">全部主体</option>
                    <option v-for="en in EMPLOY_ENTITIES" :key="en" :value="en">{{ en }}</option>
                  </select>
                </div>
              </div>
              <div class="pv-filter">
                <span class="pv-filter__label">所在项目</span>
                <div class="pv-filter__ctrl" style="width: 250px">
                  <select v-model="draft.project" class="ui-select" @change="applyFilters">
                    <option value="">全部项目</option>
                    <option v-for="p in people.plans" :key="p.id" :value="p.id">{{ p.name }}</option>
                  </select>
                </div>
              </div>
              <button type="button" class="ui-btn ui-btn--primary" @click="applyFilters">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
                查询
              </button>
              <button type="button" class="ui-btn ui-btn--soft" @click="resetFilters">重置</button>
            </div>
          </div>
        </div>

        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead>
              <tr>
                <th class="pv-checkcol">
                  <label class="ui-check">
                    <input type="checkbox" :checked="allChecked" @change="togglePage" />
                    <span class="ui-check__box" :class="{ 'ui-check__box--indet': !allChecked && someChecked }">
                      <svg v-if="allChecked" viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg>
                    </span>
                  </label>
                </th>
                <th>工号</th>
                <th>姓名</th>
                <th>性别</th>
                <th>部门</th>
                <th>职位</th>
                <th>用工主体 / 所在项目</th>
                <th>员工类型</th>
                <th>入职日期</th>
                <th>员工状态</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="emp in pageRows" :key="emp.id">
                <td class="pv-checkcol">
                  <label class="ui-check">
                    <input type="checkbox" :checked="selectedIds.includes(emp.id)" @change="toggleOne(emp.id)" />
                    <span class="ui-check__box">
                      <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg>
                    </span>
                  </label>
                </td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-num">{{ emp.no }}</div>
                    <div class="pv-cell__sub pv-num">创建 {{ emp.createdAt }}</div>
                  </div>
                </td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-strong">{{ emp.name }}</div>
                    <div class="pv-cell__sub pv-num">{{ maskIdCard(emp.idCard) }}</div>
                  </div>
                </td>
                <td>{{ emp.gender }}</td>
                <td>{{ emp.dept }}</td>
                <td>{{ emp.position }}</td>
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main">
                      <span class="ui-tag" :class="emp.employEntity === '客户' ? 'ui-tag--primary' : 'ui-tag--outline'">{{ emp.employEntity || '本公司' }}</span>
                    </div>
                    <div class="pv-cell__sub pv-ellipsis" :title="planLabel(emp)">
                      {{ emp.projectId ? planName(emp.projectId) : '—' }}
                    </div>
                  </div>
                </td>
                <td><span class="ui-tag ui-tag--outline">{{ empType(emp) }}</span></td>
                <td class="pv-num">{{ emp.hireDate }}</td>
                <td><UiTag :text="emp.status" /></td>
                <td>
                  <div class="pv-ops">
                    <button type="button" class="ui-btn ui-btn--link" @click="openEdit(emp)">编辑</button>
                    <button type="button" class="ui-btn ui-btn--link" @click="openDetail(emp)">详情</button>
                    <button
                      type="button"
                      class="ui-btn ui-btn--link"
                      :disabled="emp.status !== '离职'"
                      :title="emp.status !== '离职' ? `「${emp.status}」员工不可删除，请先在「员工异动」办理离职` : ''"
                      @click="askRemove(emp)"
                    >
                      删除
                    </button>
                  </div>
                </td>
              </tr>
              <tr v-if="!pageRows.length">
                <td colspan="11">
                  <div class="pv-empty-cell">没有匹配的员工，可调整姓名、身份证号、用工主体或所在项目后重新查询</div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
      </div>

      <div v-if="selectedIds.length" class="pv-bulkbar">
        <div class="pv-bulkbar__count">
          已选 <b>{{ selectedIds.length }}</b> 人
          <span v-if="selectedIds.length > pageSelectedCount" style="font-size: 12px; color: rgba(255, 255, 255, 0.6)">（含其他页 {{ selectedIds.length - pageSelectedCount }} 人）</span>
        </div>
        <div class="pv-bulkbar__acts">
          <button type="button" class="ui-btn ui-btn--default" @click="openBatch">批量异动</button>
          <button type="button" class="ui-btn ui-btn--default" @click="exportSelected">批量导出</button>
          <button type="button" class="ui-btn ui-btn--link" @click="clearSelection">清空选择</button>
        </div>
      </div>
    </template>

    <template v-else>
      <button type="button" class="pv-detail-back" @click="detailId = null">← 返回花名册</button>
      <div class="pv-detail-head" style="margin-top: 10px">
        <div style="display: flex; align-items: center; gap: 12px; min-width: 0">
          <span class="ui-avatar ui-avatar--lg">{{ (current.name || '').slice(0, 1) }}</span>
          <div style="min-width: 0">
            <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap">
              <span class="pv-detail-name">{{ current.name }}</span>
              <UiTag :text="current.status" />
              <span class="ui-tag ui-tag--outline">{{ empType(current) }}</span>
            </div>
            <div class="pv-detail-sub pv-num">{{ current.no }} · {{ current.dept }} · {{ current.position }} · 入职 {{ current.hireDate }}</div>
          </div>
        </div>
        <div style="display: flex; gap: 8px">
          <button type="button" class="ui-btn ui-btn--default" @click="openEdit(current)">编辑档案</button>
          <button type="button" class="ui-btn ui-btn--primary" @click="goChanges(current)">发起异动</button>
        </div>
      </div>

      <div v-if="isClientDetail" class="ui-card pv-hero pv-hero--client">
        <div class="pv-hero__inner">
          <div class="pv-hero__main">
            <div class="pv-hero__eyebrow">目前所在客户</div>
            <div class="pv-hero__name">{{ currentPlan.customer }}</div>
            <div class="pv-hero__meta">
              <span class="pv-num">客户编号 {{ currentPlan.customerId }}</span>
              <span class="pv-hero__dot"></span>
              <span class="pv-num">合同 {{ currentPlan.contractNo }}</span>
              <span class="ui-tag ui-tag--outline">{{ currentPlan.biz }}</span>
              <span class="ui-tag ui-tag--success">合作中</span>
            </div>
          </div>
          <div class="pv-hero__cols">
            <div class="pv-hero__cell">
              <div class="pv-hero__label">服务方案</div>
              <div class="pv-hero__value">{{ currentPlan.name }}<span class="pv-hero__sub">方案编号 {{ currentPlan.id }} · {{ currentPlan.biz }}</span></div>
            </div>
            <div class="pv-hero__cell">
              <div class="pv-hero__label">业务负责人</div>
              <div class="pv-hero__value">{{ currentPlan.owner }}<span class="pv-hero__sub">合同履约与商务对接</span></div>
            </div>
            <div class="pv-hero__cell">
              <div class="pv-hero__label">计费口径</div>
              <div class="pv-hero__value">{{ currentPlan.fee }}<span class="pv-hero__sub">按方案约定结算</span></div>
            </div>
            <div class="pv-hero__cell">
              <div class="pv-hero__label">参保城市</div>
              <div class="pv-hero__value">{{ currentPlan.city }}<span class="pv-hero__sub">按方案属地口径申报</span></div>
            </div>
          </div>
        </div>
        <div class="pv-hero__foot">
          <span>派驻用工：劳动关系与社保公积金在本公司，人员费用按该服务方案向客户结算；退场或更换项目请在「员工异动」中办理。</span>
        </div>
      </div>
      <div v-else class="ui-card pv-hero pv-hero--self">
        <div class="pv-hero__inner">
          <div class="pv-hero__main">
            <div class="pv-hero__eyebrow">用工主体</div>
            <div class="pv-hero__name">本公司自有员工</div>
            <div class="pv-hero__meta"><span>劳动关系、社保公积金与工资发放均在本公司</span></div>
          </div>
          <div class="pv-hero__cols">
            <div class="pv-hero__cell"><div class="pv-hero__label">归属部门</div><div class="pv-hero__value">{{ current.dept || '—' }}</div></div>
            <div class="pv-hero__cell"><div class="pv-hero__label">人事负责人</div><div class="pv-hero__value">{{ current.hrOwner || current.owner || '—' }}</div></div>
            <div class="pv-hero__cell"><div class="pv-hero__label">工作地点</div><div class="pv-hero__value">{{ current.workLocation || current.location || '—' }}</div></div>
            <div class="pv-hero__cell"><div class="pv-hero__label">用工形式</div><div class="pv-hero__value">{{ current.employForm || '—' }}</div></div>
          </div>
        </div>
        <div class="pv-hero__foot">
          <span>该员工未派驻客户项目，客户记录为空。如需派驻，可在「编辑档案」中把用工主体改为「客户」并选择所在项目（服务方案）。</span>
        </div>
      </div>

      <div class="ui-card">
        <div class="pv-detail-tabs">
          <div class="ui-tabs">
            <button
              v-for="tab in DETAIL_TABS"
              :key="tab.key"
              type="button"
              class="ui-tabs__tab"
              role="tab"
              :aria-selected="detailTab === tab.key ? 'true' : 'false'"
              @click="detailTab = tab.key"
            >
              {{ tab.label }}
            </button>
          </div>
        </div>
        <div class="pv-detail-body">
          <!-- 基本信息 -->
          <div v-if="detailTab === 'basic'" class="pv-section">
            <div class="pv-section__title">个人基本信息</div>
            <div class="ui-desc">
              <div class="ui-desc__item"><div class="ui-desc__label">姓名</div><div class="ui-desc__value">{{ current.name || '—' }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">性别</div><div class="ui-desc__value">{{ current.gender || '—' }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">身份证号</div><div class="ui-desc__value pv-num">{{ maskIdCard(current.idCard) }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">出生日期</div><div class="ui-desc__value pv-num">{{ current.birthDate || '—' }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">民族</div><div class="ui-desc__value">{{ current.nation || '—' }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">政治面貌</div><div class="ui-desc__value">{{ current.politics || '—' }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">籍贯</div><div class="ui-desc__value">{{ current.native || '—' }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">户籍地址</div><div class="ui-desc__value">{{ current.household || '—' }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">现居住地址</div><div class="ui-desc__value">{{ current.address || '—' }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">婚姻状况</div><div class="ui-desc__value">{{ current.maritalStatus || '—' }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">身高</div><div class="ui-desc__value">{{ current.height ? current.height + ' cm' : '—' }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">手机号</div><div class="ui-desc__value pv-num">{{ current.phone || '—' }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">邮箱</div><div class="ui-desc__value">{{ current.email || '—' }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">学历</div><div class="ui-desc__value">{{ current.education || '—' }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">毕业院校</div><div class="ui-desc__value">{{ current.school || '—' }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">专业</div><div class="ui-desc__value">{{ current.major || '—' }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">毕业时间</div><div class="ui-desc__value pv-num">{{ current.graduateDate || '—' }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">紧急联系人</div><div class="ui-desc__value">{{ [current.emergency, current.emergencyPhone].filter(Boolean).join('　') || '—' }}</div></div>
            </div>

            <div class="pv-section__title" style="margin-top: 20px">入职信息</div>
            <div class="ui-desc">
              <div class="ui-desc__item">
                <div class="ui-desc__label">用工主体</div>
                <div class="ui-desc__value"><span class="ui-tag" :class="current.employEntity === '客户' ? 'ui-tag--primary' : 'ui-tag--outline'">{{ current.employEntity || '本公司' }}</span></div>
              </div>
              <div class="ui-desc__item"><div class="ui-desc__label">所在项目</div><div class="ui-desc__value">{{ currentPlan ? currentPlan.name : '—' }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">客户名称</div><div class="ui-desc__value">{{ currentPlan ? currentPlan.customer : '—' }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">部门</div><div class="ui-desc__value">{{ current.dept || '—' }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">职位</div><div class="ui-desc__value">{{ current.position || '—' }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">员工类型</div><div class="ui-desc__value">{{ empType(current) }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">用工形式</div><div class="ui-desc__value">{{ current.employForm || '—' }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">入职日期</div><div class="ui-desc__value pv-num">{{ current.hireDate || '—' }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">员工状态</div><div class="ui-desc__value"><UiTag :text="current.status || '—'" /></div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">工作地点</div><div class="ui-desc__value">{{ current.workLocation || current.location || '—' }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">人事负责人</div><div class="ui-desc__value">{{ current.hrOwner || current.owner || '—' }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">试用期</div><div class="ui-desc__value pv-num">{{ current.trialStart || '—' }} ~ {{ current.trialEnd || '—' }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">备注</div><div class="ui-desc__value">{{ current.remark || '—' }}</div></div>
            </div>

            <div class="pv-section__title" style="margin-top: 20px">薪酬信息</div>
            <div class="ui-desc">
              <div class="ui-desc__item"><div class="ui-desc__label">基本薪资</div><div class="ui-desc__value pv-num">{{ fmtNum(current.salary) }} 元 / 月</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">社保缴纳基数</div><div class="ui-desc__value pv-num">{{ current.socialBase ? fmtNum(current.socialBase) : '—' }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">开户行</div><div class="ui-desc__value">{{ current.bankName || current.bank || '—' }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">银行卡号</div><div class="ui-desc__value pv-num">{{ current.bankAccount || '—' }}</div></div>
            </div>

            <div class="pv-section__title" style="margin-top: 20px">证明材料</div>
            <div class="pv-section__hint">身份证、学位证、毕业证、体检报告、离职证明、银行卡及其他材料；可由人事代传，员工也可在自助服务上传</div>
            <div class="pv-table-wrap">
              <table class="ui-table">
                <thead><tr><th>材料类型</th><th>文件</th><th>大小</th><th>上传时间</th><th>操作</th></tr></thead>
                <tbody>
                  <tr v-for="(m, i) in currentMaterials" :key="i">
                    <td>{{ m.type }}</td>
                    <td>
                      <span v-if="m.file">{{ m.file }}</span>
                      <span v-else class="ui-text--tertiary">未上传</span>
                    </td>
                    <td class="pv-num">{{ m.size || '—' }}</td>
                    <td class="pv-num">{{ m.time || '—' }}</td>
                    <td>
                      <div class="pv-ops">
                        <template v-if="m.file">
                          <button type="button" class="ui-btn ui-btn--link" @click="downloadPlaceholder(m.file)">下载</button>
                          <button type="button" class="ui-btn ui-btn--link" style="color: var(--destructive)" @click="openMaterialUpload(m.type)">替换</button>
                        </template>
                        <button v-else type="button" class="ui-btn ui-btn--link" @click="openMaterialUpload(m.type)">上传</button>
                      </div>
                    </td>
                  </tr>
                  <tr v-if="!currentMaterials.length">
                    <td colspan="5">
                      <div class="pv-empty-cell">
                        <div class="ui-empty">
                          <div class="ui-empty__title">暂无材料记录</div>
                          <button type="button" class="ui-btn ui-btn--default" @click="openMaterialUpload('其他材料')">上传材料</button>
                        </div>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div class="pv-muted-note">
              已上传 <b>{{ uploadedCurrent }}</b> / {{ currentMaterials.length }} 项<template v-if="currentMaterials.length">，<template v-if="missingMaterials.length">必传材料还缺：<b style="color: var(--palette-error-6)">{{ missingMaterials.join('、') }}</b></template><template v-else>必传材料已齐备</template></template>。点击「下载」会下载一份说明文件，正式归档后以真实材料为准。
            </div>

            <template v-if="current.status === '离职'">
              <div class="pv-section__title" style="margin-top: 20px">离职信息</div>
              <div class="ui-desc">
                <div class="ui-desc__item"><div class="ui-desc__label">离职日期</div><div class="ui-desc__value pv-num">{{ current.leaveDate || '—' }}</div></div>
                <div class="ui-desc__item"><div class="ui-desc__label">离职原因</div><div class="ui-desc__value">{{ current.leaveReason || '—' }}</div></div>
              </div>
            </template>
          </div>

          <!-- 劳动合同 -->
          <div v-if="detailTab === 'contract'" class="pv-section">
            <div v-if="showContractAlert" class="ui-alert ui-alert--warning" style="margin-bottom: 14px">
              <span class="ui-alert__icon">!</span>
              <span>当前合同将在 <b class="pv-num">{{ contractLeft }}</b> 天后到期（{{ latestTerm.end }}），请在「合同管理」发起续签。</span>
            </div>
            <div class="pv-section__title">当前合同</div>
            <div class="pv-section__hint">合同的新增、审核、签署与归档在「合同管理」完成，此处只读展示摘要</div>
            <div class="ui-desc">
              <div class="ui-desc__item"><div class="ui-desc__label">合同编号</div><div class="ui-desc__value pv-num">{{ current.contractNo || '—' }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">合同类型</div><div class="ui-desc__value">{{ current.contractType || '—' }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">合同主体</div><div class="ui-desc__value">{{ current.contractEntity || '北京正华中天企业管理有限公司' }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">合同开始</div><div class="ui-desc__value pv-num">{{ latestTerm.start || '—' }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">合同到期</div><div class="ui-desc__value pv-num">{{ contractOpenEnded ? '无固定期限' : (latestTerm.end || '—') }}</div></div>
              <div class="ui-desc__item">
                <div class="ui-desc__label">合同状态</div>
                <div class="ui-desc__value"><span class="ui-tag" :class="contractStatusClass">{{ contractStatusText }}</span></div>
              </div>
              <div class="ui-desc__item">
                <div class="ui-desc__label">剩余期限</div>
                <div class="ui-desc__value pv-num">{{ contractOpenEnded ? '—' : (contractLeft < 0 ? `已过期 ${Math.abs(contractLeft)} 天` : `${contractLeft} 天`) }}</div>
              </div>
              <div class="ui-desc__item"><div class="ui-desc__label">合同期限</div><div class="ui-desc__value">{{ contractOpenEnded ? '无固定期限' : `3 年一签，共 ${contractTermsList.length} 期` }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">签约方式</div><div class="ui-desc__value">电子签（员工自助签署）</div></div>
            </div>

            <div class="pv-section__title" style="margin-top: 20px">合同期记录</div>
            <div class="pv-section__hint">共 {{ contractTermsList.length }} 期，最近一期显示在前</div>
            <div class="pv-table-wrap">
              <table class="ui-table">
                <thead><tr><th>合同期</th><th>起止日期</th><th>期限</th><th>状态</th><th>说明</th></tr></thead>
                <tbody>
                  <tr v-for="(t, i) in contractTermsDesc" :key="i">
                    <td class="pv-num">第 {{ contractTermsDesc.length - i }} 期</td>
                    <td class="pv-num">{{ t.start }} ~ {{ contractOpenEnded && i === 0 ? '无固定期限' : t.end }}</td>
                    <td class="pv-num">{{ contractOpenEnded && i === 0 ? '—' : termLength(t.start, t.end) }}</td>
                    <td><span class="ui-tag" :class="termTagClass(t, i)">{{ termStatus(t, i) }}</span></td>
                    <td>{{ i === 0 ? '当前合同' : '已续签' }}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div class="pv-section__title" style="margin-top: 20px">合同附件</div>
            <div class="pv-section__hint">签署完成后由系统自动回传归档</div>
            <div class="pv-table-wrap">
              <table class="ui-table">
                <thead><tr><th>附件类型</th><th>文件</th><th>大小</th><th>归档时间</th><th>操作</th></tr></thead>
                <tbody>
                  <tr v-for="(f, i) in contractFiles" :key="i">
                    <td>{{ f.type }}</td>
                    <td>{{ f.file }}</td>
                    <td class="pv-num">{{ f.size }}</td>
                    <td class="pv-num">{{ f.date }}</td>
                    <td><div class="pv-ops"><button type="button" class="ui-btn ui-btn--link" @click="downloadPlaceholder(f.file)">下载</button></div></td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div class="pv-muted-note">点击「下载」会下载一份说明文件，正式归档后以已签署的合同原件为准。</div>
          </div>

          <!-- 社保公积金 -->
          <div v-if="detailTab === 'social'" class="pv-section">
            <div class="pv-section__title">参保方案</div>
            <div class="pv-section__hint">客户用工取服务方案属地城市，自有员工按工作地点参保（地点非城市时按北京口径）；明细由「社保管理」每月申报生成</div>
            <div class="ui-desc pv-kv pv-kv--4">
              <div class="ui-desc__item"><div class="ui-desc__label">参保城市</div><div class="ui-desc__value">{{ socialCity }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">缴纳主体</div><div class="ui-desc__value">本公司（人力资源服务商代缴）</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">社保基数</div><div class="ui-desc__value pv-num">{{ fmtNum(socialBase) }} 元</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">公积金基数</div><div class="ui-desc__value pv-num">{{ fmtNum(socialBase) }} 元</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">起缴月份</div><div class="ui-desc__value pv-num">{{ socialStartMonth }}</div></div>
              <div class="ui-desc__item">
                <div class="ui-desc__label">参保状态</div>
                <div class="ui-desc__value"><span class="ui-tag" :class="socialStopped ? 'ui-tag--outline' : 'ui-tag--success'">{{ socialStopped ? '已停保' : '正常参保' }}</span></div>
              </div>
              <div class="ui-desc__item"><div class="ui-desc__label">社保户类型</div><div class="ui-desc__value">企业户 · 五险</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">公积金比例</div><div class="ui-desc__value">单位 7% / 个人 7%</div></div>
            </div>

            <div class="pv-section__title" style="margin-top: 20px">缴纳明细</div>
            <div class="pv-section__hint">近 4 个月的申报与实缴情况（企业部分 + 个人部分）</div>
            <div class="pv-table-wrap">
              <table class="ui-table">
                <thead><tr><th>缴费月份</th><th>缴费基数</th><th>社保（企业）</th><th>社保（个人）</th><th>公积金（企业）</th><th>公积金（个人）</th><th>合计</th><th>状态</th></tr></thead>
                <tbody>
                  <tr v-for="r in socialRows" :key="r.mon">
                    <td class="pv-num">{{ r.mon }}</td>
                    <td class="pv-num">{{ fmtNum(r.base) }}</td>
                    <td class="pv-num">{{ fmtNum(r.sC) }}</td>
                    <td class="pv-num">{{ fmtNum(r.sP) }}</td>
                    <td class="pv-num">{{ fmtNum(r.fC) }}</td>
                    <td class="pv-num">{{ fmtNum(r.fP) }}</td>
                    <td class="pv-num pv-strong">{{ fmtNum(r.total) }}</td>
                    <td><UiTag :text="r.state" :type="r.state === '已缴' ? 'success' : r.state === '待申报' ? 'warning' : 'default'" /></td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div class="pv-muted-note">金额按当前缴费比例估算，正式申报结果以社保管理台账为准；个人部分从工资中代扣。</div>
          </div>

          <!-- 客户记录 -->
          <div v-if="detailTab === 'customer'" class="pv-section">
            <template v-if="customerHistory.length">
              <div class="pv-section__title">客户履历</div>
              <div class="pv-section__hint">共服务 {{ customerHistory.length }} 家客户，当前在场 {{ onSiteCount }} 个；费用按对应服务方案的合同归集</div>
              <div class="pv-table-wrap">
                <table class="ui-table ui-table--wide">
                  <thead><tr><th>客户名称</th><th>服务方案</th><th>业务负责人</th><th>进场日期</th><th>退场日期</th><th>状态</th><th>费用归属合同</th></tr></thead>
                  <tbody>
                    <tr v-for="(r, i) in customerHistory" :key="i">
                      <td>
                        <div class="pv-cell">
                          <div class="pv-cell__main pv-strong">{{ r.plan.customer }}</div>
                          <div class="pv-cell__sub pv-num">{{ r.plan.customerId }}</div>
                        </div>
                      </td>
                      <td>
                        <div class="pv-cell">
                          <div class="pv-cell__main">{{ r.plan.name }}</div>
                          <div class="pv-cell__sub pv-num">{{ r.plan.id }} · {{ r.plan.biz }}</div>
                        </div>
                      </td>
                      <td>{{ r.plan.owner }}</td>
                      <td class="pv-num">{{ r.inDate }}</td>
                      <td class="pv-num">{{ r.outDate || '—' }}</td>
                      <td><UiTag :text="r.status" :type="r.status === '在场中' ? 'success' : 'default'" /></td>
                      <td class="pv-num">{{ r.plan.contractNo }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div class="pv-muted-note">客户记录来自派驻 / 退场的异动流水；同一员工可在不同客户项目间流转，服务方案变更请在「员工异动」中办理。</div>
            </template>
            <template v-else>
              <div class="ui-empty">
                <div class="ui-empty__title">暂无客户记录</div>
                <div class="ui-text--tertiary" style="font-size: 12px">该员工为本公司自有员工，未派驻客户项目</div>
                <button type="button" class="ui-btn ui-btn--default" @click="openEdit(current)">编辑档案 · 设为客户用工</button>
              </div>
            </template>
          </div>
        </div>
      </div>
    </template>

    <!-- 添加 / 编辑员工 -->
    <UiModal v-model="formOpen" :title="formMode === 'add' ? '添加员工' : `编辑员工 · ${form.name}`" size="lg">
      <div class="pv-form-grid pv-form-grid--1" style="gap: 4px">
        <div class="form-block">
          <div class="pv-section__title">个人基本信息</div>
          <div class="pv-section__hint">身份信息与联系方式用于唯一性校验与后续社保、合同业务</div>
          <div class="pv-form-grid">
            <div class="ui-field">
              <label class="ui-field__label ui-field__label--required">工号</label>
              <input class="ui-input" :value="formNo" disabled />
              <div class="ui-field__help">系统自动生成，不可修改</div>
            </div>
            <div class="ui-field">
              <label class="ui-field__label">建档时间</label>
              <input class="ui-input" :value="formMode === 'add' ? '' : formCreateTime" disabled placeholder="保存时自动生成" />
              <div class="ui-field__help">系统自动记录</div>
            </div>
            <div class="ui-field">
              <label class="ui-field__label ui-field__label--required">姓名</label>
              <input v-model="form.name" class="ui-input" :class="{ 'ui-input--error': formErrors.name }" placeholder="请输入姓名" @input="formErrors.name = ''" />
              <div v-if="formErrors.name" class="ui-field__error">{{ formErrors.name }}</div>
            </div>
            <div class="ui-field">
              <label class="ui-field__label ui-field__label--required">性别</label>
              <select v-model="form.gender" class="ui-select">
                <option value="男">男</option>
                <option value="女">女</option>
              </select>
            </div>
            <div class="ui-field">
              <label class="ui-field__label ui-field__label--required">身份证号</label>
              <input v-model="form.idCard" class="ui-input" :class="{ 'ui-input--error': formErrors.idCard }" maxlength="18" placeholder="18 位身份证号" @input="formErrors.idCard = ''" />
              <div v-if="formErrors.idCard" class="ui-field__error">{{ formErrors.idCard }}</div>
            </div>
            <div class="ui-field">
              <label class="ui-field__label ui-field__label--required">手机号</label>
              <input v-model="form.phone" class="ui-input" :class="{ 'ui-input--error': formErrors.phone }" placeholder="11 位手机号" @input="formErrors.phone = ''" />
              <div v-if="formErrors.phone" class="ui-field__error">{{ formErrors.phone }}</div>
              <div v-else class="ui-field__help">保存时自动脱敏展示</div>
            </div>
            <div class="ui-field">
              <label class="ui-field__label">邮箱</label>
              <input v-model="form.email" class="ui-input" placeholder="选填" />
            </div>
            <div class="ui-field">
              <label class="ui-field__label">出生日期</label>
              <input v-model="form.birthDate" type="date" class="ui-input" />
            </div>
            <div class="ui-field">
              <label class="ui-field__label">民族</label>
              <select v-model="form.nation" class="ui-select">
                <option v-for="n in NATION_OPTIONS" :key="n" :value="n">{{ n }}</option>
              </select>
            </div>
            <div class="ui-field">
              <label class="ui-field__label">政治面貌</label>
              <select v-model="form.politics" class="ui-select">
                <option v-for="p in POLITICS_OPTIONS" :key="p" :value="p">{{ p }}</option>
              </select>
            </div>
            <div class="ui-field">
              <label class="ui-field__label">籍贯</label>
              <input v-model="form.native" class="ui-input" />
            </div>
            <div class="ui-field">
              <label class="ui-field__label">户籍地址</label>
              <input v-model="form.household" class="ui-input" />
            </div>
            <div class="ui-field">
              <label class="ui-field__label">现居住地址</label>
              <input v-model="form.address" class="ui-input" placeholder="选填" />
            </div>
            <div class="ui-field">
              <label class="ui-field__label">婚姻状况</label>
              <select v-model="form.maritalStatus" class="ui-select">
                <option>未婚</option><option>已婚</option><option>离异</option>
              </select>
            </div>
            <div class="ui-field">
              <label class="ui-field__label">身高</label>
              <input v-model="form.height" class="ui-input" :class="{ 'ui-input--error': formErrors.height }" placeholder="单位：cm" />
              <div v-if="formErrors.height" class="ui-field__error">{{ formErrors.height }}</div>
            </div>
            <div class="ui-field">
              <label class="ui-field__label">学历</label>
              <select v-model="form.education" class="ui-select">
                <option v-for="ed in EDUCATION_OPTIONS" :key="ed" :value="ed">{{ ed }}</option>
              </select>
            </div>
            <div class="ui-field">
              <label class="ui-field__label">毕业院校</label>
              <input v-model="form.school" class="ui-input" />
            </div>
            <div class="ui-field">
              <label class="ui-field__label">专业</label>
              <input v-model="form.major" class="ui-input" />
            </div>
            <div class="ui-field">
              <label class="ui-field__label">毕业时间</label>
              <input v-model="form.graduateDate" type="date" class="ui-input" />
            </div>
            <div class="ui-field">
              <label class="ui-field__label">紧急联系人</label>
              <input v-model="form.emergency" class="ui-input" />
            </div>
            <div class="ui-field">
              <label class="ui-field__label">紧急联系人电话</label>
              <input v-model="form.emergencyPhone" class="ui-input" :class="{ 'ui-input--error': formErrors.emergencyPhone }" placeholder="选填" />
              <div v-if="formErrors.emergencyPhone" class="ui-field__error">{{ formErrors.emergencyPhone }}</div>
            </div>
          </div>
        </div>

        <div class="form-block">
          <div class="pv-section__title">入职信息</div>
          <div class="pv-section__hint">用工主体决定劳动关系与费用结算归属：派到客户项目的先选「客户」，再从服务方案里选择所在项目</div>
          <div class="pv-form-grid">
            <div class="ui-field">
              <label class="ui-field__label ui-field__label--required">用工主体</label>
              <select v-model="form.employEntity" class="ui-select" @change="onEntityChange">
                <option v-for="en in EMPLOY_ENTITIES" :key="en" :value="en">{{ en }}</option>
              </select>
              <div class="ui-field__help">本公司＝自有员工；客户＝派驻到客户项目的用工</div>
            </div>
            <div v-if="form.employEntity === '客户'" class="ui-field">
              <label class="ui-field__label ui-field__label--required">所在项目</label>
              <select v-model="form.projectId" class="ui-select" :class="{ 'ui-input--error': formErrors.projectId }" @change="formErrors.projectId = ''">
                <option value="">请选择项目（服务方案）</option>
                <option v-for="p in planOptions" :key="p.id" :value="p.id">{{ p.name }}</option>
              </select>
              <div v-if="formErrors.projectId" class="ui-field__error">{{ formErrors.projectId }}</div>
            </div>
            <div v-else class="ui-field">
              <label class="ui-field__label">所在项目</label>
              <input class="ui-input" value="本公司无需选择" disabled />
            </div>
            <div v-if="form.employEntity === '客户'" class="ui-field">
              <label class="ui-field__label">客户名称</label>
              <input class="ui-input" :value="formPlanCustomer" disabled />
            </div>
            <div class="ui-field">
              <label class="ui-field__label ui-field__label--required">拟入职部门</label>
              <select v-model="form.dept" class="ui-select" :class="{ 'ui-input--error': formErrors.dept }" @change="formErrors.dept = ''">
                <option value="">请选择部门</option>
                <option v-for="d in deptOptions" :key="d" :value="d">{{ d }}</option>
              </select>
              <div v-if="formErrors.dept" class="ui-field__error">{{ formErrors.dept }}</div>
            </div>
            <div class="ui-field">
              <label class="ui-field__label ui-field__label--required">职位</label>
              <select v-model="form.position" class="ui-select" :class="{ 'ui-input--error': formErrors.position }" @change="formErrors.position = ''">
                <option value="">请选择职位</option>
                <option v-for="p in positionOptions" :key="p" :value="p">{{ p }}</option>
              </select>
              <div v-if="formErrors.position" class="ui-field__error">{{ formErrors.position }}</div>
            </div>
            <div class="ui-field">
              <label class="ui-field__label ui-field__label--required">员工类型</label>
              <select v-model="form.empType" class="ui-select">
                <option v-for="t in EMP_TYPES" :key="t" :value="t">{{ t }}</option>
              </select>
            </div>
            <div class="ui-field">
              <label class="ui-field__label ui-field__label--required">用工形式</label>
              <select v-model="form.employForm" class="ui-select">
                <option v-for="f in EMPLOY_FORMS" :key="f" :value="f">{{ f }}</option>
              </select>
            </div>
            <div class="ui-field">
              <label class="ui-field__label ui-field__label--required">入职日期</label>
              <input v-model="form.hireDate" type="date" class="ui-input" :class="{ 'ui-input--error': formErrors.hireDate }" @input="formErrors.hireDate = ''" />
              <div v-if="formErrors.hireDate" class="ui-field__error">{{ formErrors.hireDate }}</div>
            </div>
            <div class="ui-field">
              <label class="ui-field__label ui-field__label--required">员工状态</label>
              <select v-model="form.status" class="ui-select">
                <option v-for="s in EMP_STATUS" :key="s" :value="s">{{ s }}</option>
              </select>
              <div class="ui-field__help">花名册只放已入职的人；还没入职请走「待入职」流程</div>
            </div>
            <div class="ui-field">
              <label class="ui-field__label">工作地点</label>
              <select v-model="form.workLocation" class="ui-select">
                <option v-for="l in WORK_LOCATIONS" :key="l" :value="l">{{ l }}</option>
              </select>
            </div>
            <div class="ui-field">
              <label class="ui-field__label">人事负责人</label>
              <select v-model="form.hrOwner" class="ui-select">
                <option v-for="o in HR_OWNERS" :key="o" :value="o">{{ o }}</option>
              </select>
            </div>
            <div class="ui-field">
              <label class="ui-field__label">试用期开始</label>
              <input v-model="form.trialStart" type="date" class="ui-input" />
            </div>
            <div class="ui-field">
              <label class="ui-field__label">试用期结束</label>
              <input v-model="form.trialEnd" type="date" class="ui-input" :class="{ 'ui-input--error': formErrors.trialEnd }" />
              <div v-if="formErrors.trialEnd" class="ui-field__error">{{ formErrors.trialEnd }}</div>
            </div>
          </div>
        </div>

        <div class="form-block">
          <div class="pv-section__title">薪酬信息</div>
          <div class="pv-form-grid">
            <div class="ui-field">
              <label class="ui-field__label ui-field__label--required">基本薪资</label>
              <input v-model="form.salary" type="number" min="0" class="ui-input" :class="{ 'ui-input--error': formErrors.salary }" placeholder="单位：元 / 月" @input="formErrors.salary = ''" />
              <div v-if="formErrors.salary" class="ui-field__error">{{ formErrors.salary }}</div>
            </div>
            <div class="ui-field">
              <label class="ui-field__label">社保缴纳基数</label>
              <input v-model="form.socialBase" type="number" min="0" class="ui-input" placeholder="选填，单位：元 / 月" />
            </div>
            <div class="ui-field">
              <label class="ui-field__label">开户行</label>
              <input v-model="form.bankName" class="ui-input" placeholder="选填" />
            </div>
            <div class="ui-field">
              <label class="ui-field__label">银行卡号</label>
              <input v-model="form.bankAccount" class="ui-input pv-num" placeholder="选填" />
            </div>
            <div class="ui-field" style="grid-column: span 2">
              <label class="ui-field__label">备注</label>
              <input v-model="form.remark" class="ui-input" placeholder="选填" />
            </div>
          </div>
        </div>

        <div class="form-block">
          <div class="pv-section__title">劳动合同信息</div>
          <div class="pv-section__hint">合同的审核、签署、盖章与归档在「合同管理」完成，此处维护档案上的合同摘要</div>
          <div class="pv-form-grid">
            <div class="ui-field">
              <label class="ui-field__label">合同编号</label>
              <input v-model="form.contractNo" class="ui-input" placeholder="如 HT-2026-1001" />
            </div>
            <div class="ui-field">
              <label class="ui-field__label">合同类型</label>
              <select v-model="form.contractType" class="ui-select">
                <option v-for="c in CONTRACT_TYPES" :key="c" :value="c">{{ c }}</option>
              </select>
            </div>
            <div class="ui-field">
              <label class="ui-field__label">合同主体</label>
              <input v-model="form.contractEntity" class="ui-input" />
            </div>
            <div class="ui-field">
              <label class="ui-field__label">合同状态</label>
              <select v-model="form.contractStatus" class="ui-select">
                <option v-for="c in CONTRACT_STATUS" :key="c" :value="c">{{ c }}</option>
              </select>
            </div>
            <div class="ui-field">
              <label class="ui-field__label">合同开始</label>
              <input v-model="form.contractStart" type="date" class="ui-input" />
            </div>
            <div class="ui-field">
              <label class="ui-field__label">合同到期</label>
              <input v-model="form.contractEnd" type="date" class="ui-input" :class="{ 'ui-input--error': formErrors.contractEnd }" />
              <div v-if="formErrors.contractEnd" class="ui-field__error">{{ formErrors.contractEnd }}</div>
            </div>
          </div>
        </div>

        <div v-if="form.status === '离职'" class="form-block">
          <div class="pv-section__title">离职信息</div>
          <div class="pv-section__hint">仅当员工状态为「离职」时填写</div>
          <div class="pv-form-grid">
            <div class="ui-field">
              <label class="ui-field__label ui-field__label--required">离职日期</label>
              <input v-model="form.leaveDate" type="date" class="ui-input" :class="{ 'ui-input--error': formErrors.leaveDate }" @input="formErrors.leaveDate = ''" />
              <div v-if="formErrors.leaveDate" class="ui-field__error">{{ formErrors.leaveDate }}</div>
            </div>
            <div class="ui-field">
              <label class="ui-field__label">离职原因</label>
              <input v-model="form.leaveReason" class="ui-input" placeholder="如 个人原因主动离职" />
            </div>
          </div>
        </div>

        <div class="form-block">
          <div class="pv-section__title">证明材料</div>
          <div class="pv-section__hint">身份证、学位证、毕业证、体检报告、离职证明、银行卡及其他材料，保存员工时一并写入档案</div>
          <div class="pv-table-wrap">
            <table class="ui-table">
              <thead><tr><th>材料类型</th><th>文件</th><th>大小</th><th>上传时间</th><th>操作</th></tr></thead>
              <tbody>
                <tr v-for="(m, i) in draftMaterials" :key="i">
                  <td>{{ m.type }}</td>
                  <td>
                    <span v-if="m.file">{{ m.file }}</span>
                    <span v-else class="ui-text--tertiary">未上传</span>
                  </td>
                  <td class="pv-num">{{ m.size || '—' }}</td>
                  <td class="pv-num">{{ m.time || '—' }}</td>
                  <td>
                    <div class="pv-ops">
                      <template v-if="m.file">
                        <button type="button" class="ui-btn ui-btn--link" @click="downloadPlaceholder(m.file)">下载</button>
                        <button type="button" class="ui-btn ui-btn--link" :style="m.type === '其他材料' ? '' : 'color: var(--destructive)'" @click="uploadFormMaterial(i)">{{ m.type === '其他材料' ? '再传一份' : '替换' }}</button>
                      </template>
                      <button v-else type="button" class="ui-btn ui-btn--link" @click="uploadFormMaterial(i)">上传</button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="pv-muted-note">已上传 <b>{{ uploadedDraft }}</b> / {{ draftMaterials.length }} 项。点击上传会生成一条附件记录；点击下载得到说明文件。</div>
        </div>

        <div class="ui-alert ui-alert--info">
          <span class="ui-alert__icon">i</span>
          <span>本表单覆盖员工详情里展示的全部档案字段；工号与建档时间由系统生成，合同摘要与证明材料保存后可在员工详情中查看。</span>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="formOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitForm">{{ formMode === 'add' ? '保存并建档' : '保存修改' }}</button>
      </template>
    </UiModal>

    <!-- 上传证明材料（详情页） -->
    <UiModal v-model="materialOpen" :title="`上传证明材料 · ${current.name || ''}`">
      <div class="pv-form-grid pv-form-grid--1">
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">材料类型</label>
          <select v-model="materialForm.type" class="ui-select">
            <option v-for="m in MATERIAL_TYPES" :key="m.key" :value="m.key">{{ m.key }}</option>
          </select>
          <div class="ui-field__help">选「其他材料」可上传职称证书、资格证书等</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">文件</label>
          <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap">
            <button type="button" class="ui-btn ui-btn--default" @click="pickMaterialFile">选择文件</button>
            <span v-if="materialForm.picked" class="ui-tag ui-tag--success">已选择</span>
            <span v-if="materialForm.picked">{{ materialForm.file }} · {{ materialForm.size }}</span>
          </div>
          <div class="ui-field__help" style="margin-top: 4px">支持 jpg / png / pdf，单个不超过 10 MB</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">备注</label>
          <input v-model="materialForm.memo" class="ui-input" placeholder="选填，如「2026 年中级职称证书」" />
        </div>
      </div>
      <div class="ui-alert ui-alert--info" style="margin-top: 12px">
        <span class="ui-alert__icon">i</span>
        <span>确认后写入一条附件记录。同一类型重复上传会覆盖原文件，「其他材料」可累加多份。</span>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="materialOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitMaterial">确认上传</button>
      </template>
    </UiModal>

    <!-- 批量异动 -->
    <UiModal v-model="batchOpen" title="批量异动" size="lg">
      <div class="pv-form-grid pv-form-grid--1">
        <div class="ui-alert ui-alert--info">
          <span class="ui-alert__icon">i</span>
          <span>已选择 {{ selectedIds.length }} 名员工，提交后生成 {{ selectedIds.length }} 条异动记录并进入审批。审批通过后于生效日期同步花名册。</span>
        </div>
        <div class="pv-form-grid">
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">异动类型</label>
            <select v-model="batch.type" class="ui-select">
              <option v-for="t in CHANGE_TYPES" :key="t" :value="t">{{ t }}</option>
            </select>
          </div>
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">生效日期</label>
            <input v-model="batch.effective" type="date" class="ui-input" />
          </div>
          <template v-if="batch.type === '调薪'">
            <div class="ui-field">
              <label class="ui-field__label">调整后月薪（元）</label>
              <input v-model="batch.afterSalary" type="number" min="0" class="ui-input" placeholder="不填则按当前月薪上调 10% 计算" />
            </div>
          </template>
          <template v-else-if="batch.type === '调岗'">
            <div class="ui-field">
              <label class="ui-field__label ui-field__label--required">新部门</label>
              <select v-model="batch.newDept" class="ui-select">
                <option value="">请选择部门</option>
                <option v-for="d in deptNames" :key="d" :value="d">{{ d }}</option>
              </select>
            </div>
            <div class="ui-field">
              <label class="ui-field__label ui-field__label--required">新职位</label>
              <select v-model="batch.newPosition" class="ui-select">
                <option value="">请选择职位</option>
                <option v-for="p in POSITIONS" :key="p" :value="p">{{ p }}</option>
              </select>
            </div>
          </template>
          <template v-else-if="batch.type === '主体变更'">
            <div class="ui-field">
              <label class="ui-field__label ui-field__label--required">变更后用工主体</label>
              <select v-model="batch.newEntity" class="ui-select">
                <option v-for="en in EMPLOY_ENTITIES" :key="en" :value="en">{{ en }}</option>
              </select>
            </div>
            <div class="ui-field">
              <label class="ui-field__label" :class="{ 'ui-field__label--required': batch.newEntity === '客户' }">变更后项目</label>
              <select v-model="batch.newPlanId" class="ui-select" :disabled="batch.newEntity !== '客户'">
                <option value="">{{ batch.newEntity === '客户' ? '请选择服务方案' : '不指定（本公司用工）' }}</option>
                <option v-for="p in activePlans" :key="p.id" :value="p.id">{{ p.name }}</option>
              </select>
            </div>
          </template>
          <template v-else-if="batch.type === '项目变更'">
            <div class="ui-field">
              <label class="ui-field__label ui-field__label--required">新项目</label>
              <select v-model="batch.newPlanId" class="ui-select">
                <option value="">请选择服务方案</option>
                <option v-for="p in activePlans" :key="p.id" :value="p.id">{{ p.name }}</option>
              </select>
            </div>
          </template>
          <template v-else-if="batch.type === '离职'">
            <div class="ui-field">
              <label class="ui-field__label ui-field__label--required">离职类型</label>
              <select v-model="batch.leaveType" class="ui-select">
                <option v-for="lt in LEAVE_TYPES" :key="lt" :value="lt">{{ lt }}</option>
              </select>
            </div>
            <div class="ui-field">
              <label class="ui-field__label">交接状态</label>
              <select v-model="batch.handover" class="ui-select">
                <option>待安排交接</option><option>交接中</option><option>已完成交接</option>
              </select>
            </div>
          </template>
          <div v-else class="ui-field">
            <label class="ui-field__label">变更内容</label>
            <input class="ui-input" value="试用期 → 正式在职" disabled />
          </div>
          <div class="ui-field" style="grid-column: span 2">
            <label class="ui-field__label ui-field__label--required">异动原因</label>
            <textarea v-model="batch.reason" class="ui-textarea" rows="3" placeholder="请说明异动原因"></textarea>
          </div>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="batchOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitBatch">提交异动</button>
      </template>
    </UiModal>

    <!-- 导入花名册 -->
    <UiModal v-model="importOpen" title="导入花名册" size="lg">
      <div class="ui-alert ui-alert--info" style="margin-bottom: 14px">
        <span class="ui-alert__icon">i</span>
        <span>导入为批量补录：按身份证号去重，已存在的档案会被跳过并计入失败明细。导入成功后每人会生成一条入职记录。</span>
      </div>
      <div class="ui-steps" style="margin-bottom: 18px">
        <div class="ui-steps__item" :class="importStep >= 1 ? 'ui-steps__item--done' : ''">
          <span class="ui-steps__idx">1</span><span>下载模板</span>
        </div>
        <div class="ui-steps__line"></div>
        <div class="ui-steps__item" :class="importStep === 2 ? 'ui-steps__item--active' : importStep > 2 ? 'ui-steps__item--done' : ''">
          <span class="ui-steps__idx">2</span><span>上传文件</span>
        </div>
        <div class="ui-steps__line"></div>
        <div class="ui-steps__item" :class="importStep === 3 ? 'ui-steps__item--active' : ''">
          <span class="ui-steps__idx">3</span><span>校验并导入</span>
        </div>
      </div>

      <div class="form-block" style="padding-top: 0">
        <div class="pv-section__title">第一步 · 下载模板</div>
        <button type="button" class="ui-btn ui-btn--default" @click="downloadImportTemplate">下载花名册导入模板.csv</button>
        <div class="ui-field__help" style="margin-top: 6px">必填列：姓名、性别、身份证号、部门、职位、员工类型、入职日期、基本薪资；选填列：手机号、用工形式、用工主体（本公司 / 客户）、所在项目（服务方案名称）</div>
      </div>

      <div class="form-block">
        <div class="pv-section__title">第二步 · 上传文件</div>
        <template v-if="!importFileName">
          <button type="button" class="ui-btn ui-btn--default" @click="pickImportFile">选择文件</button>
          <div class="ui-field__help" style="margin-top: 6px">支持 .xlsx / .xls / .csv，单次不超过 2000 行</div>
        </template>
        <template v-else>
          <div class="ui-flex-between" style="margin-bottom: 8px">
            <span><span class="ui-tag ui-tag--success">已选择</span> {{ importFileName }} · {{ importAnalysis.total }} 行</span>
            <button type="button" class="ui-btn ui-btn--text" @click="pickImportFile">重新选择</button>
          </div>
          <div class="ui-field">
            <label class="ui-field__label">文件内容（可按模板列顺序直接修改或粘贴 CSV 行）</label>
            <textarea v-model="importText" class="ui-textarea pv-num" rows="7" :disabled="importDone"></textarea>
          </div>
        </template>
      </div>

      <div class="form-block" style="border-bottom: 0">
        <div class="pv-section__title">第三步 · 校验结果</div>
        <div class="pv-section__hint">校验失败的行不会写入，可修正后重新导入</div>
        <template v-if="importDone">
          <div class="ui-flex-between" style="padding: 4px 0"><span>导入成功</span><span class="pv-strong">{{ importOutcome.ok }} 条</span></div>
          <div class="ui-flex-between" style="padding: 4px 0; color: var(--palette-error-6)"><span>导入失败</span><span class="pv-strong">{{ importOutcome.failed.length }} 条</span></div>
          <div v-if="importOutcome.failed.length" class="ui-alert ui-alert--error" style="margin-top: 8px">
            <span class="ui-alert__icon">!</span>
            <span>{{ importOutcome.failed.map((x) => `第 ${x.rowNo} 行：${x.reason}`).join('；') }}</span>
          </div>
        </template>
        <template v-else-if="importFileName">
          <div class="ui-flex-between" style="padding: 4px 0"><span>校验通过</span><span class="pv-strong">{{ importAnalysis.okRows.length }} 条</span></div>
          <div class="ui-flex-between" style="padding: 4px 0; color: var(--palette-error-6)"><span>校验失败</span><span class="pv-strong">{{ importAnalysis.failRows.length }} 条</span></div>
          <div v-if="importAnalysis.failRows.length" class="ui-alert ui-alert--error" style="margin-top: 8px">
            <span class="ui-alert__icon">!</span>
            <span>{{ importAnalysis.failRows.map((x) => `第 ${x.rowNo} 行：${x.reason}`).join('；') }}</span>
          </div>
          <div class="pv-table-wrap" style="margin-top: 10px">
            <table class="ui-table">
              <thead><tr><th>行号</th><th>姓名</th><th>部门</th><th>职位</th><th>入职日期</th><th>校验结果</th></tr></thead>
              <tbody>
                <tr v-for="r in importAnalysis.rows" :key="r.rowNo">
                  <td class="pv-num">{{ r.rowNo }}</td>
                  <td>{{ r.name || '—' }}</td>
                  <td>{{ r.dept || '—' }}</td>
                  <td>{{ r.position || '—' }}</td>
                  <td class="pv-num">{{ r.hireDate || '—' }}</td>
                  <td>
                    <span class="ui-tag" :class="r.ok ? 'ui-tag--success' : 'ui-tag--error'">{{ r.ok ? '通过' : r.reason }}</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>
        <div v-else class="ui-text--tertiary">尚未导入，请先选择文件</div>
      </div>

      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="closeImport">{{ importDone ? '关闭' : '取消' }}</button>
        <button type="button" class="ui-btn ui-btn--primary" :disabled="!importFileName" @click="importDone ? closeImport() : runImport()">
          {{ importDone ? '完成' : '开始导入' }}
        </button>
      </template>
    </UiModal>

    <UiConfirm
      v-model="delOpen"
      :title="`删除员工 · ${delTarget ? delTarget.name : ''}`"
      :text="delTarget ? `将删除 ${delTarget.name}（${delTarget.no}）的档案记录，删除后不可恢复。` : ''"
      extra="删除会同时移除其异动记录关联。若员工只是离职，建议保留档案并将员工状态标记为「离职」。"
      danger
      ok-text="确认删除"
      @confirm="confirmRemove"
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
import { usePeopleStore } from '@/stores/people'
import { useAuthStore } from '@/stores/auth'
import { useSettingsStore } from '@/stores/settings'
import { employeeInScope } from '@/utils/perm'
import {
  DEPARTMENTS,
  POSITIONS,
  EMP_STATUS,
  EMP_TYPES,
  HR_OWNERS,
  WORK_LOCATIONS,
  EMPLOY_ENTITIES,
  EMPLOY_FORMS,
  CONTRACT_TYPES,
  CONTRACT_STATUS,
  MATERIAL_TYPES
} from '@/data/seed'
import { toastOk, toastWarn, toastErr } from '@/utils/toast'
import { pagePath } from '@/data/menu'

const people = usePeopleStore()
const router = useRouter()
const auth = useAuthStore()
const settings = useSettingsStore()

const DETAIL_TABS = [
  { key: 'basic', label: '基本信息' },
  { key: 'contract', label: '劳动合同' },
  { key: 'social', label: '社保公积金' },
  { key: 'customer', label: '客户记录' }
]
const CHANGE_TYPES = ['转正', '调岗', '调薪', '主体变更', '项目变更', '离职']
const LEAVE_TYPES = ['主动离职', '协商解除', '合同到期不续', '试用期不合格']
const NATION_OPTIONS = ['汉族', '回族', '满族', '蒙古族', '其他']
const POLITICS_OPTIONS = ['群众', '共青团员', '中共党员', '民主党派']
const EDUCATION_OPTIONS = ['高中及以下', '大专', '本科', '硕士', '博士']
const ID_RE = /^\d{17}[\dXx]$/
const PHONE_RE = /^1[3-9]\d{9}$/
const MASK_PHONE_RE = /^1\d{2}\*{4}\d{3,4}$/

const deptNames = computed(() => [...new Set([...DEPARTMENTS.map((d) => d.name), ...people.employees.map((e) => e.dept)].filter(Boolean))])
const activePlans = computed(() => people.plans.filter((p) => p.status === '启用'))

function pad2(n) {
  return String(n).padStart(2, '0')
}
function fmtDate(d) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}
function todayText() {
  return fmtDate(new Date())
}
function nowText() {
  const d = new Date()
  return `${fmtDate(d)} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`
}
function parseDate(s) {
  const p = String(s || '').slice(0, 10).split('-').map(Number)
  return new Date(p[0] || 2026, (p[1] || 1) - 1, p[2] || 1)
}
function addDays(s, n) {
  const d = parseDate(s)
  d.setDate(d.getDate() + n)
  return fmtDate(d)
}
function addMonths(s, n) {
  const d = parseDate(s)
  d.setMonth(d.getMonth() + n)
  return fmtDate(d)
}
function shiftYears(s, n) {
  const d = parseDate(s)
  d.setFullYear(d.getFullYear() + n)
  return fmtDate(d)
}
function daysBetween(a, b) {
  return Math.round((parseDate(b).getTime() - parseDate(a).getTime()) / 86400000)
}
function fmtNum(n) {
  return Number(n || 0).toLocaleString('zh-CN', { maximumFractionDigits: 0 })
}
function isDateStr(s) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''))
}
function maskIdCard(id) {
  if (!id) return '—'
  if (String(id).includes('*')) return id
  return String(id).slice(0, 6) + '********' + String(id).slice(-4)
}
function isValidPhone(v) {
  return PHONE_RE.test(v) || MASK_PHONE_RE.test(v)
}
function maskPhone(v) {
  if (PHONE_RE.test(v)) return `${v.slice(0, 3)}****${v.slice(-4)}`
  return v
}
function empType(e) {
  return e.empType || e.type || '—'
}
function idCardTaken(idCard, exceptId) {
  return (
    people.employees.some((e) => e.idCard === idCard && e.id !== exceptId) ||
    people.onboarding.some((o) => o.idCard === idCard)
  )
}

/* ---------- 列表 ---------- */
const draft = reactive({ name: '', idCard: '', entity: '', project: '' })
const applied = reactive({ name: '', idCard: '', entity: '', project: '' })
const page = ref(1)
const size = ref(10)
const selectedIds = ref([])
const detailId = ref(null)
const detailTab = ref('basic')

const filtered = computed(() => {
  const user = auth.user
  const list = people.employees.filter((e) => {
    if (user && user.uid && !user.isSuper && user.dataScopes && !employeeInScope(settings, user, e)) return false
    if (applied.name && !e.name.includes(applied.name)) return false
    if (applied.idCard && !String(e.idCard || '').includes(applied.idCard)) return false
    if (applied.entity && (e.employEntity || '本公司') !== applied.entity) return false
    if (applied.project && e.projectId !== applied.project) return false
    return true
  })
  return list.slice().sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')) || b.id - a.id)
})
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))
const allChecked = computed(() => pageRows.value.length > 0 && pageRows.value.every((e) => selectedIds.value.includes(e.id)))
const someChecked = computed(() => pageRows.value.some((e) => selectedIds.value.includes(e.id)))
const pageSelectedCount = computed(() => pageRows.value.filter((e) => selectedIds.value.includes(e.id)).length)

function applyFilters() {
  Object.assign(applied, draft)
  page.value = 1
}
function resetFilters() {
  Object.assign(draft, { name: '', idCard: '', entity: '', project: '' })
  applyFilters()
}
function togglePage(e) {
  const ids = pageRows.value.map((x) => x.id)
  if (e.target.checked) {
    selectedIds.value = Array.from(new Set([...selectedIds.value, ...ids]))
  } else {
    selectedIds.value = selectedIds.value.filter((id) => !ids.includes(id))
  }
}
function toggleOne(id) {
  selectedIds.value = selectedIds.value.includes(id)
    ? selectedIds.value.filter((x) => x !== id)
    : [...selectedIds.value, id]
}
function clearSelection() {
  selectedIds.value = []
}
function planName(id) {
  const p = people.planById(id)
  return p ? p.name : ''
}
function planLabel(emp) {
  const p = people.planById(emp.projectId)
  return p ? `${p.name}（${p.customer} · ${p.id}）` : ''
}
function openDetail(emp) {
  detailId.value = emp.id
  detailTab.value = 'basic'
}
function goChanges(emp) {
  router.push({ path: pagePath('employee', '员工异动'), query: { empId: emp.id } })
}
function exportSelected() {
  const list = selectedIds.value.map((id) => people.employeeById(id)).filter(Boolean)
  if (!list.length) return toastWarn('请先勾选员工')
  const rows = [['工号', '姓名', '性别', '身份证号', '部门', '职位', '用工主体', '所在项目', '员工类型', '入职日期', '员工状态', '手机号']]
  list.forEach((e) => {
    rows.push([e.no, e.name, e.gender, maskIdCard(e.idCard), e.dept, e.position, e.employEntity || '本公司', planName(e.projectId), empType(e), e.hireDate, e.status, e.phone])
  })
  downloadCsv('花名册_已选员工.csv', rows)
  toastOk(`已导出 ${list.length} 名员工`)
}

/* ---------- 详情 ---------- */
const current = computed(() => people.employeeById(detailId.value) || {})
const currentPlan = computed(() => (current.value.projectId ? people.planById(current.value.projectId) : null))
const isClientDetail = computed(() => current.value.employEntity === '客户' && !!currentPlan.value)
const currentMaterials = computed(() => current.value.materials || [])
const uploadedCurrent = computed(() => currentMaterials.value.filter((m) => m.file).length)
const missingMaterials = computed(() => {
  const list = currentMaterials.value
  return MATERIAL_TYPES.filter((m) => m.required && !list.some((x) => x.type === m.key && x.file)).map((m) => m.key)
})

function contractTerms(e) {
  const hire = isDateStr(e.hireDate) ? e.hireDate : ''
  const hasStart = isDateStr(e.contractStart)
  const hasEnd = isDateStr(e.contractEnd)
  if (!hire && !hasStart) return []
  const start = hasStart ? e.contractStart : hire
  const end = hasEnd ? e.contractEnd : addDays(shiftYears(start, 3), -1)
  const terms = [{ start, end }]
  let guard = 0
  while (guard++ < 10) {
    if (!hire) break
    const prevEnd = addDays(terms[0].start, -1)
    if (daysBetween(hire, prevEnd) < 30) break
    let prevStart = addMonths(prevEnd, -36)
    if (daysBetween(hire, prevStart) < 0) prevStart = hire
    terms.unshift({ start: prevStart, end: prevEnd })
    if (prevStart === hire) break
  }
  if (e.status === '离职' && isDateStr(e.leaveDate)) terms[terms.length - 1].end = e.leaveDate
  return terms
}
function termLength(a, b) {
  const d = daysBetween(a, b) + 1
  if (d <= 0) return '—'
  return d >= 365 ? `${Math.round((d / 365) * 10) / 10} 年` : `${d} 天`
}
const contractTermsList = computed(() => contractTerms(current.value))
const contractTermsDesc = computed(() => contractTermsList.value.slice().reverse())
const latestTerm = computed(() => contractTermsList.value[contractTermsList.value.length - 1] || { start: current.value.hireDate || '—', end: current.value.contractEnd || '—' })
const contractOpenEnded = computed(() => String(current.value.contractType || '').includes('无固定期限'))
const contractLeft = computed(() => (isDateStr(latestTerm.value.end) ? daysBetween(todayText(), latestTerm.value.end) : 0))
const showContractAlert = computed(() => !contractOpenEnded.value && current.value.status !== '离职' && contractLeft.value >= 0 && contractLeft.value <= 90)
const contractStatusText = computed(() => {
  if (current.value.status === '离职') return '已终止'
  if (!contractOpenEnded.value && contractLeft.value < 0) return '已到期'
  if (showContractAlert.value) return '即将到期'
  return '生效中'
})
const contractStatusClass = computed(() => {
  if (contractStatusText.value === '已终止') return 'ui-tag--outline'
  if (contractStatusText.value === '生效中') return 'ui-tag--success'
  return 'ui-tag--warning'
})
function termStatus(t, i) {
  if (current.value.status === '离职' && i === 0) return '已终止'
  if (daysBetween(todayText(), t.end) < 0) return '已到期'
  return '生效中'
}
function termTagClass(t, i) {
  const s = termStatus(t, i)
  if (s === '生效中') return 'ui-tag--success'
  if (s === '已到期') return 'ui-tag--warning'
  return 'ui-tag--outline'
}
const contractFiles = computed(() => {
  const e = current.value
  const startYear = String(latestTerm.value.start || e.hireDate || '2026').slice(0, 4)
  const date = e.contractStart || e.hireDate || '—'
  return [
    { type: '劳动合同扫描件', file: `劳动合同_${e.name}_${startYear}.pdf`, size: '2.4 MB', date },
    { type: '保密与竞业限制协议', file: `保密协议_${e.name}.pdf`, size: '860 KB', date },
    { type: '岗位说明书（客户确认版）', file: `岗位说明书_${e.name}.pdf`, size: '420 KB', date: addDays(date, 3) }
  ]
})

const socialBase = computed(() => {
  const e = current.value
  const n = Number(String(e.socialBase || '').replace(/[^\d.]/g, ''))
  if (n) return n
  const s = Number(String(e.salary || 0).replace(/[^\d.]/g, ''))
  return Math.round(s * 0.6) || 8000
})
const socialCity = computed(() => {
  if (currentPlan.value && currentPlan.value.city) return currentPlan.value.city
  const wl = current.value.workLocation || current.value.location
  return ['北京', '上海', '深圳', '杭州', '成都'].includes(wl) ? wl : '北京'
})
const socialStartMonth = computed(() => String(current.value.hireDate || '').slice(0, 7) || '—')
const socialStopped = computed(() => current.value.status === '离职')
const socialRows = computed(() => {
  const base = socialBase.value
  const sC = Math.round(base * 0.262)
  const sP = Math.round(base * 0.105)
  const fC = Math.round(base * 0.07)
  const fP = Math.round(base * 0.07)
  const now = new Date()
  const rows = []
  for (let i = 0; i < 4; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const mon = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`
    const state = socialStopped.value ? '已停保' : i === 0 ? '待申报' : '已缴'
    rows.push({ mon, base, sC, sP, fC, fP, total: sC + sP + fC + fP, state })
  }
  return rows
})

const customerHistory = computed(() => {
  const e = current.value
  if (!e.projectId) return []
  const cur = people.planById(e.projectId)
  if (!cur) return []
  const list = [{ plan: cur, inDate: e.hireDate || '—', outDate: '', status: '在场中' }]
  if (Number(e.id) % 3 !== 1) {
    const others = people.plans.filter((p) => p.id !== cur.id && p.status === '启用')
    const prev = others[(Number(e.id) * 5) % others.length]
    if (prev && isDateStr(e.hireDate)) {
      const outD = addDays(e.hireDate, -1)
      list.push({ plan: prev, inDate: addMonths(outD, -18), outDate: outD, status: '已退场' })
    }
  }
  return list
})
const onSiteCount = computed(() => customerHistory.value.filter((r) => r.status === '在场中').length)

/* ---------- 证明材料上传（详情页） ---------- */
function defaultMaterials() {
  return MATERIAL_TYPES.map((m) => ({ type: m.key, file: '', size: '', time: '' }))
}
function materialFileName(type, owner) {
  return `${type}_${owner || '员工'}_${todayText().slice(0, 4)}.pdf`
}
function downloadText(filename, content) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}
function downloadCsv(filename, rows) {
  const content = '﻿' + rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
  downloadText(filename, content)
}
function downloadPlaceholder(name) {
  if (!name) return
  const text = `附件下载占位文件\n原始附件：${name}\n说明：本文件为附件下载的占位说明，正式归档后以系统内真实材料或已签署的合同原件为准。\n导出时间：${nowText()}\n`
  downloadText(`${name}.txt`, text)
  toastOk(`已下载：${name}.txt`)
}
const materialOpen = ref(false)
const materialForm = reactive({ type: '其他材料', file: '', size: '', time: '', memo: '', picked: false })
function openMaterialUpload(type) {
  Object.assign(materialForm, { type: type || '其他材料', file: '', size: '', time: '', memo: '', picked: false })
  materialOpen.value = true
}
function pickMaterialFile() {
  materialForm.file = materialFileName(materialForm.type, current.value.name)
  materialForm.size = '742 KB'
  materialForm.time = nowText()
  materialForm.picked = true
}
function submitMaterial() {
  if (!materialForm.picked || !materialForm.file) return toastWarn('请先选择文件')
  const entry = { type: materialForm.type, file: materialForm.file, size: materialForm.size, time: materialForm.time }
  const list = currentMaterials.value.length ? currentMaterials.value.map((m) => ({ ...m })) : defaultMaterials()
  const idx = list.findIndex((m) => m.type === entry.type)
  if (entry.type === '其他材料') {
    const emptyIdx = list.findIndex((m) => m.type === '其他材料' && !m.file)
    if (emptyIdx >= 0) list[emptyIdx] = entry
    else list.push(entry)
  } else if (idx >= 0) {
    list[idx] = entry
  } else {
    list.push(entry)
  }
  people.updateEmployee(current.value.id, { materials: list })
  materialOpen.value = false
  toastOk(`已上传：${entry.file}`)
}

/* ---------- 添加 / 编辑员工 ---------- */
function blankForm() {
  return {
    name: '', gender: '男', idCard: '', phone: '', email: '', birthDate: '',
    nation: '汉族', politics: '群众', native: '', household: '', address: '',
    maritalStatus: '未婚', height: '', education: '本科', school: '', major: '', graduateDate: '',
    emergency: '', emergencyPhone: '',
    employEntity: '本公司', projectId: '', dept: '', position: '', empType: '正式员工', employForm: '全日制',
    hireDate: '', status: '在职', workLocation: '北京', hrOwner: '王芳', trialStart: '', trialEnd: '',
    salary: '', socialBase: '', bankName: '', bankAccount: '', remark: '',
    contractNo: '', contractType: '固定期限劳动合同', contractEntity: '北京正华中天企业管理有限公司',
    contractStatus: '未签', contractStart: '', contractEnd: '',
    leaveDate: '', leaveReason: ''
  }
}
const formOpen = ref(false)
const formMode = ref('add')
const editingId = ref(null)
const formErrors = reactive({})
const form = reactive(blankForm())
const draftMaterials = ref(defaultMaterials())

const editingTarget = computed(() => (editingId.value ? people.employeeById(editingId.value) : null))
const formNo = computed(() => (formMode.value === 'add' ? people.nextEmpNo() : editingTarget.value?.no || ''))
const formCreateTime = computed(() => (formMode.value === 'add' ? '' : editingTarget.value?.createdAt || ''))
const formPlanCustomer = computed(() => {
  const p = people.planById(form.projectId)
  return p ? p.customer : '—'
})
const planOptions = computed(() => people.plans.filter((p) => p.status !== '停用' || p.id === form.projectId))
const deptOptions = computed(() => [...new Set([...DEPARTMENTS.map((d) => d.name), form.dept].filter(Boolean))])
const positionOptions = computed(() => [...new Set([...POSITIONS, form.position].filter(Boolean))])
const uploadedDraft = computed(() => draftMaterials.value.filter((m) => m.file).length)

function clearErrors() {
  Object.keys(formErrors).forEach((k) => delete formErrors[k])
}
function openAdd() {
  Object.assign(form, blankForm())
  clearErrors()
  formMode.value = 'add'
  editingId.value = null
  draftMaterials.value = defaultMaterials()
  formOpen.value = true
}
function openEdit(emp) {
  if (!emp) return
  Object.assign(form, blankForm())
  Object.keys(form).forEach((k) => {
    if (emp[k] !== undefined && emp[k] !== null) form[k] = emp[k]
  })
  form.empType = emp.empType || emp.type || '正式员工'
  form.hrOwner = emp.hrOwner || emp.owner || '王芳'
  form.workLocation = emp.workLocation || emp.location || '北京'
  form.contractEntity = emp.contractEntity || '北京正华中天企业管理有限公司'
  if (form.employEntity !== '客户') form.projectId = ''
  clearErrors()
  formMode.value = 'edit'
  editingId.value = emp.id
  draftMaterials.value = (emp.materials && emp.materials.length ? emp.materials : defaultMaterials()).map((m) => ({ ...m }))
  formOpen.value = true
}
function onEntityChange() {
  if (form.employEntity !== '客户') {
    form.projectId = ''
    formErrors.projectId = ''
  }
}
function uploadFormMaterial(index) {
  const row = draftMaterials.value[index]
  if (!row) return
  const entry = { type: row.type, file: materialFileName(row.type, form.name || '员工'), size: '742 KB', time: nowText() }
  if (row.type === '其他材料') {
    draftMaterials.value.push(entry)
  } else {
    draftMaterials.value.splice(index, 1, entry)
  }
  toastOk(`已添加材料：${entry.file}`)
}
function submitForm() {
  clearErrors()
  const errs = {}
  const name = (form.name || '').trim()
  const idCard = (form.idCard || '').trim().toUpperCase()
  const phoneRaw = (form.phone || '').trim()
  const emergencyPhone = (form.emergencyPhone || '').trim()
  const salaryNum = Number(form.salary)
  if (!name) errs.name = '请输入姓名'
  if (!idCard) errs.idCard = '请输入身份证号'
  else if (!ID_RE.test(idCard)) errs.idCard = '身份证号应为 18 位（末位可为 X）'
  else if (idCardTaken(idCard, formMode.value === 'edit' ? editingId.value : -1)) errs.idCard = '该身份证号已存在档案或在待入职流程中，不可重复建档'
  if (!phoneRaw) errs.phone = '请输入手机号'
  else if (!isValidPhone(phoneRaw)) errs.phone = '手机号格式不正确'
  if (emergencyPhone && !isValidPhone(emergencyPhone)) errs.emergencyPhone = '紧急联系人电话格式不正确'
  if (!form.dept) errs.dept = '请选择部门'
  if (!form.position) errs.position = '请选择职位'
  if (!form.hireDate) errs.hireDate = '请选择入职日期'
  if (form.salary === '' || Number.isNaN(salaryNum) || salaryNum <= 0) errs.salary = '请输入大于 0 的基本薪资'
  if (form.height !== '' && form.height !== null && form.height !== undefined) {
    const h = Number(form.height)
    if (!(h >= 100 && h <= 250)) errs.height = '身高请填写 100 ~ 250 之间的数字'
  }
  if (form.employEntity === '客户' && !form.projectId) errs.projectId = '用工主体为「客户」时必须选择所在项目（服务方案）'
  if (form.status === '离职' && !form.leaveDate) errs.leaveDate = '员工状态为「离职」时必须填写离职日期'
  if (form.trialStart && form.trialEnd && form.trialStart > form.trialEnd) errs.trialEnd = '试用期结束日期不能早于开始日期'
  if (form.contractStart && form.contractEnd && form.contractStart >= form.contractEnd) errs.contractEnd = '合同到期日期必须晚于合同开始日期'

  const keys = Object.keys(errs)
  if (keys.length) {
    Object.assign(formErrors, errs)
    toastErr(errs[keys[0]])
    return
  }

  const safePhone = maskPhone(phoneRaw)
  const payload = {
    ...form,
    name,
    idCard,
    phone: safePhone,
    emergencyPhone: emergencyPhone ? maskPhone(emergencyPhone) : '',
    emergencyContact: [form.emergency, emergencyPhone ? maskPhone(emergencyPhone) : ''].filter(Boolean).join(' '),
    salary: salaryNum,
    socialBase: form.socialBase === '' ? '' : Number(form.socialBase),
    height: form.height === '' ? '' : Number(form.height),
    projectId: form.employEntity === '客户' ? form.projectId : '',
    bank: form.bankName || '',
    materials: draftMaterials.value.map((m) => ({ ...m }))
  }
  if (formMode.value === 'add') {
    const rec = people.addEmployee(payload)
    formOpen.value = false
    page.value = 1
    toastOk(`已添加员工 ${rec.name}（${rec.no}），并生成入职记录`)
  } else {
    people.updateEmployee(editingId.value, { ...payload, updatedAt: nowText() })
    formOpen.value = false
    toastOk(`已保存 ${name} 的档案修改`)
  }
}

/* ---------- 删除 ---------- */
const delOpen = ref(false)
const delTarget = ref(null)
function askRemove(emp) {
  if (emp.status !== '离职') return
  delTarget.value = emp
  delOpen.value = true
}
function confirmRemove() {
  const emp = delTarget.value
  if (!emp) return
  people.removeEmployee(emp.id)
  selectedIds.value = selectedIds.value.filter((id) => id !== emp.id)
  if (detailId.value === emp.id) detailId.value = null
  delOpen.value = false
  delTarget.value = null
  toastOk(`已删除员工 ${emp.name}`)
}

/* ---------- 批量异动 ---------- */
const batchOpen = ref(false)
const initialBatch = () => ({
  type: '调薪', effective: '', reason: '', afterSalary: '', newDept: '', newPosition: '',
  newEntity: '本公司', newPlanId: '', leaveType: '主动离职', handover: '待安排交接'
})
const batch = reactive(initialBatch())
function openBatch() {
  if (!selectedIds.value.length) {
    toastWarn('请先在花名册勾选员工')
    return
  }
  Object.assign(batch, initialBatch())
  batch.effective = todayText()
  batchOpen.value = true
}
function submitBatch() {
  const list = selectedIds.value.map((id) => people.employeeById(id)).filter(Boolean)
  if (!list.length) return toastWarn('请先选择员工')
  if (!batch.effective) return toastWarn('请选择生效日期')
  if (!batch.reason.trim()) return toastWarn('请填写异动原因')
  if (batch.type === '调岗' && (!batch.newDept || !batch.newPosition)) return toastWarn('请选择新部门和新职位')
  if (batch.type === '主体变更' && batch.newEntity === '客户' && !batch.newPlanId) return toastWarn('客户用工必须选择所在项目')
  if (batch.type === '项目变更' && !batch.newPlanId) return toastWarn('请选择新项目')
  const batchCode = `BB-${todayText().replace(/-/g, '')}-${String(people.changes.length + 1).padStart(2, '0')}`
  let seq = 0
  list.forEach((emp) => {
    seq++
    let before = '—'
    let after = '—'
    const extra = {}
    if (batch.type === '转正') {
      before = emp.status || '试用期'
      after = '正式在职'
    } else if (batch.type === '调薪') {
      const base = Number(emp.salary) || 0
      const afterNum = Number(batch.afterSalary) > 0 ? Number(batch.afterSalary) : Math.round(base * 1.1)
      before = `${fmtNum(base)} 元`
      after = `${fmtNum(afterNum)} 元`
      extra.salaryAfter = afterNum
    } else if (batch.type === '调岗') {
      before = `${emp.dept} · ${emp.position}`
      after = `${batch.newDept} · ${batch.newPosition}`
      extra.newDept = batch.newDept
      extra.newPosition = batch.newPosition
    } else if (batch.type === '主体变更') {
      const planTxt = emp.projectId ? planName(emp.projectId) : '—'
      before = `${emp.employEntity || '本公司'} · ${planTxt}`
      after = `${batch.newEntity} · ${batch.newEntity === '客户' ? planName(batch.newPlanId) : '—'}`
      extra.newEntity = batch.newEntity
      extra.newPlanId = batch.newEntity === '客户' ? batch.newPlanId : ''
    } else if (batch.type === '项目变更') {
      before = emp.projectId ? planName(emp.projectId) : '—'
      after = planName(batch.newPlanId)
      extra.newPlanId = batch.newPlanId
    } else if (batch.type === '离职') {
      before = emp.status
      after = '离职'
      extra.leaveType = batch.leaveType
      extra.handover = batch.handover
    }
    people.addChange({
      type: batch.type,
      name: emp.name,
      empNo: emp.no,
      dept: emp.dept,
      position: emp.position,
      empType: empType(emp),
      before,
      after,
      effectDate: batch.effective,
      applicant: '王芳',
      status: '审批中',
      reason: batch.reason.trim(),
      batchCode,
      batchSeq: seq,
      ...extra
    })
  })
  toastOk(`已提交 ${list.length} 条异动申请`)
  batchOpen.value = false
  selectedIds.value = []
}

/* ---------- 导入花名册 ---------- */
const IMPORT_SAMPLE = [
  '沈知远,男,310104199803021234,138****9001,后端组,后端工程师,正式员工,全日制,2026-03-02,21000,本公司,',
  '陈嘉宁,女,310104199511111130,138****9002,前端组,前端工程师,正式员工,全日制,2026-03-02,24000,本公司,',
  '韦一鸣,男,310104199905111234,138****9003,测试组,测试工程师,岗位外包,全日制,2026-05-11,15000,本公司,',
  '杜若,女,310104199706151234,138****9004,,市场专员,实习生,实习,2026-06-15,6000,本公司,',
  '柏松,男,310104199707201234,138****9005,销售二组,销售代表,正式员工,全日制,2026-07-20,13000,客户,华宇电子-派遣标准方案（上海）',
  '金雨桐,女,310104199908241234,138****9006,财务部,会计,正式员工,全日制,2026-08-24,16000,本公司,'
].join('\n')
const importOpen = ref(false)
const importStep = ref(1)
const importText = ref('')
const importFileName = ref('')
const importDone = ref(false)
const importOutcome = reactive({ ok: 0, failed: [] })
const deptNameSet = new Set(DEPARTMENTS.map((d) => d.name))

function parseImport(text) {
  const rawLines = String(text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  const lines = rawLines.length && rawLines[0].includes('姓名') ? rawLines.slice(1) : rawLines
  const seen = new Set()
  const rows = lines.map((line, idx) => {
    const cols = line.split(/[,，]/).map((c) => c.trim())
    const [name, gender, idCardRaw, phoneRaw, dept, position, empTypeV, employFormV, hireDate, salaryRaw, employEntityRaw, projectName] = cols
    const reasons = []
    const idCard = (idCardRaw || '').toUpperCase()
    if (!name) reasons.push('姓名为空')
    if (!gender || !['男', '女'].includes(gender)) reasons.push('性别不正确')
    if (!idCard) reasons.push('身份证号为空')
    else if (!ID_RE.test(idCard)) reasons.push('身份证号格式不正确')
    else if (idCardTaken(idCard, -1)) reasons.push('身份证号已存在档案')
    else if (seen.has(idCard)) reasons.push('本次导入中身份证号重复')
    if (idCard) seen.add(idCard)
    const phone = phoneRaw || ''
    if (phone && !isValidPhone(phone)) reasons.push('手机号格式不正确')
    if (!dept) reasons.push('部门为空')
    else if (!deptNameSet.has(dept)) reasons.push('部门不在组织范围内')
    if (!position) reasons.push('职位为空')
    if (!empTypeV) reasons.push('员工类型为空')
    if (!employFormV) reasons.push('用工形式为空')
    if (!isDateStr(hireDate)) reasons.push('入职日期格式不正确')
    const sal = Number(salaryRaw)
    if (!salaryRaw || !(sal > 0)) reasons.push('基本薪资不正确')
    const employEntity = employEntityRaw || '本公司'
    let projectId = ''
    if (!EMPLOY_ENTITIES.includes(employEntity)) reasons.push('用工主体不正确')
    if (employEntity === '客户') {
      const plan = people.plans.find((p) => p.name === projectName)
      if (!plan) reasons.push('所在项目不存在')
      else projectId = plan.id
    }
    return {
      rowNo: idx + 2,
      name: name || '',
      gender: gender || '男',
      idCard,
      phone: phone ? maskPhone(phone) : '',
      dept: dept || '',
      position: position || '',
      empType: empTypeV || '正式员工',
      employForm: employFormV || '全日制',
      hireDate: hireDate || '',
      salary: sal || 0,
      employEntity,
      projectId,
      ok: reasons.length === 0,
      reason: reasons[0] || ''
    }
  })
  return {
    total: rows.length,
    rows,
    okRows: rows.filter((r) => r.ok),
    failRows: rows.filter((r) => !r.ok)
  }
}
const importAnalysis = computed(() => parseImport(importText.value))

function openImport() {
  importStep.value = 1
  importText.value = ''
  importFileName.value = ''
  importDone.value = false
  importOutcome.ok = 0
  importOutcome.failed = []
  importOpen.value = true
}
function closeImport() {
  importOpen.value = false
  importStep.value = 1
}
function downloadImportTemplate() {
  downloadCsv('花名册导入模板.csv', [['姓名', '性别', '身份证号', '手机号', '部门', '职位', '员工类型', '用工形式', '入职日期', '基本薪资', '用工主体', '所在项目']])
  toastOk('模板已下载：花名册导入模板.csv')
}
function pickImportFile() {
  importFileName.value = '花名册_2026Q4.csv'
  importText.value = IMPORT_SAMPLE
  importStep.value = 2
  importDone.value = false
  importOutcome.ok = 0
  importOutcome.failed = []
}
function runImport() {
  if (!importFileName.value) return toastWarn('请先选择导入文件')
  const analysis = importAnalysis.value
  if (!analysis.total) {
    importStep.value = 3
    return toastErr('文件中没有可读取的数据行')
  }
  importStep.value = 3
  let ok = 0
  const failed = []
  analysis.rows.forEach((row) => {
    if (!row.ok) {
      failed.push({ rowNo: row.rowNo, reason: row.reason })
      return
    }
    if (people.employees.some((e) => e.idCard === row.idCard)) {
      failed.push({ rowNo: row.rowNo, reason: '身份证号已存在档案' })
      return
    }
    const seq = String(people.employees.length + 1).padStart(2, '0')
    const suffix = String(1000 + row.rowNo).slice(-4)
    people.addEmployee({
      name: row.name,
      gender: row.gender,
      idCard: row.idCard,
      phone: row.phone,
      email: `user${seq}@example.com`,
      birthDate: '',
      nation: '汉族',
      politics: '群众',
      native: '',
      household: '',
      address: '',
      maritalStatus: '未婚',
      height: '',
      education: '本科',
      school: '',
      major: '',
      graduateDate: '',
      emergency: '家属',
      emergencyPhone: '139****0000',
      emergencyContact: '家属 139****0000',
      employEntity: row.employEntity,
      projectId: row.projectId,
      dept: row.dept,
      position: row.position,
      empType: row.empType,
      employForm: row.employForm,
      hireDate: row.hireDate,
      status: '在职',
      workLocation: '北京',
      hrOwner: '王芳',
      trialStart: row.hireDate,
      trialEnd: `${row.hireDate.slice(0, 4)}-12-31`,
      salary: row.salary,
      socialBase: Math.round(row.salary * 0.6),
      bankName: '中国工商银行北京分行',
      bankAccount: `6222 ${suffix} ${suffix}`,
      remark: '批量导入',
      contractNo: '',
      contractType: '固定期限劳动合同',
      contractEntity: '北京正华中天企业管理有限公司',
      contractStatus: '未签',
      contractStart: '',
      contractEnd: '',
      leaveDate: '',
      leaveReason: '',
      source: '批量导入',
      materials: defaultMaterials()
    })
    ok++
  })
  importOutcome.ok = ok
  importOutcome.failed = failed
  importDone.value = true
  page.value = 1
  if (ok) toastOk(`导入完成：成功 ${ok} 条，失败 ${failed.length} 条`)
  else toastErr('没有可导入的有效数据，请修正后重新导入')
}
</script>

<style scoped>
.form-block {
  padding: var(--space-md) 0;
  border-bottom: 1px solid var(--divider-color);
}
.form-block:last-of-type {
  border-bottom: 0;
}
.form-block .pv-section__title {
  margin-bottom: 6px;
}
.form-block .pv-section__hint {
  margin-bottom: 12px;
}
</style>
