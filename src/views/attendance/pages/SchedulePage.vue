<template>
  <div>
    <template v-if="!currentGroup">
      <PageHead title="排班管理" />
      <div class="ui-card">
        <div class="ui-card__body" style="padding-bottom: var(--space-md)">
          <div class="pv-toolbar">
            <div class="pv-filters">
              <div class="pv-filter">
                <span class="pv-filter__label">考勤组名称</span>
                <input v-model="draft.name" class="ui-input pv-filter__ctrl" placeholder="输入名称关键字" @keyup.enter="apply" />
              </div>
              <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
              <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
            </div>
          </div>
        </div>
        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead><tr><th>考勤组名称</th><th>人数</th><th>考勤时间</th><th>本月已排</th><th>操作</th></tr></thead>
            <tbody>
              <tr v-for="g in pageRows" :key="g.id">
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-strong">{{ g.name }}</div>
                    <div class="pv-cell__sub">负责人 {{ g.owner }}</div>
                  </div>
                </td>
                <td class="pv-num">{{ membersOf(g.id).length }} 人</td>
                <td>{{ g.shift }}</td>
                <td class="pv-num">{{ filledOf(g.id) }} / {{ membersOf(g.id).length * 31 }}</td>
                <td><button type="button" class="ui-btn ui-btn--link" @click="openGroup(g)">排班</button></td>
              </tr>
              <tr v-if="!pageRows.length"><td colspan="5"><div class="pv-empty-cell">暂无排班制考勤组，请先在「考勤组管理」中新增类型为排班制的考勤组</div></td></tr>
            </tbody>
          </table>
        </div>
        <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
      </div>
    </template>

    <template v-else>
      <button type="button" class="pv-detail-back" @click="backToList">← 返回排班管理</button>
      <div class="pv-detail-head" style="margin-top: 10px">
        <div>
          <div class="pv-detail-name">{{ currentGroup.name }}</div>
          <div class="pv-detail-sub">{{ members.length }} 人 · {{ currentGroup.owner }} 负责 · {{ monthTitle }}</div>
        </div>
        <div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap">
          <button type="button" class="ui-btn ui-btn--default" @click="openSwapList">调班申请<span v-if="pendingSwaps">（{{ pendingSwaps }}）</span></button>
          <input v-model="month" type="month" class="ui-input" style="width: 140px" @change="onMonthChange" />
          <button type="button" class="ui-btn ui-btn--default" @click="openCycleApply()">周期排班</button>
          <button type="button" class="ui-btn ui-btn--default" @click="openAuto">自动排班</button>
          <button type="button" class="ui-btn ui-btn--default" @click="recalc">重算出勤</button>
          <button type="button" class="ui-btn ui-btn--primary" @click="saveSchedule">保存排班</button>
        </div>
      </div>

      <div class="ui-card" style="margin-bottom: 14px">
        <div class="ui-card__body">
          <div class="set-head">
            <div class="set-head__title">排班基础设置</div>
            <div style="display: flex; gap: 8px">
              <button type="button" class="ui-btn ui-btn--default" @click="openSwapList">调班申请<span v-if="pendingSwaps">（{{ pendingSwaps }}）</span></button>
              <button type="button" class="ui-btn ui-btn--primary" @click="saveSettings">保存设置</button>
            </div>
          </div>
          <div class="set-row">
            <div class="set-row__label">排班方式</div>
            <div class="set-row__main">
              <div class="mode-cards">
                <button type="button" class="mode-card" :class="{ 'is-on': settings.mode === 'manual' }" @click="settings.mode = 'manual'">
                  <b>手动排班</b><span>需提前排班，未排班记「未排班」</span>
                </button>
                <button type="button" class="mode-card" :class="{ 'is-on': settings.mode === 'none' }" @click="settings.mode = 'none'">
                  <b>无需事先排班</b><span>可空排班，未自选 / 未对班记「免排班」</span>
                </button>
              </div>
            </div>
          </div>
          <div class="set-row">
            <div class="set-row__label">打卡班次</div>
            <div class="set-row__main chips">
              <span class="set-chip">休息</span>
              <span v-for="s in activeShiftList" :key="s.code" class="set-chip">{{ s.name }} {{ s.start }}-{{ s.end }}</span>
            </div>
          </div>
          <div class="set-row">
            <div class="set-row__label">排班周期</div>
            <div class="set-row__main chips">
              <span v-if="defaultCycle" class="set-chip">{{ defaultCycle.name }} · {{ defaultCycle.days.length }} 天</span>
              <span v-else class="ui-text--tertiary" style="font-size: 12px">未设置默认周期</span>
              <button type="button" class="ui-btn ui-btn--link" @click="openCycleLib">周期库</button>
              <button type="button" class="ui-btn ui-btn--link" @click="applyDefaultCycle">周期排班</button>
            </div>
          </div>
          <div class="set-row">
            <div class="set-row__label">协助管理</div>
            <div class="set-row__main chips">
              <span class="set-chip">{{ currentGroup.owner }}（负责人）</span>
              <span v-for="n in settings.assistants" :key="n" class="set-chip">{{ n }}</span>
              <button type="button" class="ui-btn ui-btn--link" @click="openAssist">调整</button>
            </div>
          </div>
          <div class="set-row" style="border-bottom: 0">
            <div class="set-row__label">更多设置</div>
            <div class="set-row__main">
              <div class="set-checks">
                <label class="set-check"><input v-model="settings.selfSelect" type="checkbox" :disabled="settings.mode !== 'none'" /> 未排班时，成员自选班次</label>
                <label class="set-check"><input v-model="settings.autoMatch" type="checkbox" :disabled="settings.mode !== 'none'" /> 未排班时，系统自动对班</label>
                <label class="set-check"><input v-model="settings.allowSwap" type="checkbox" /> 成员可发起调班申请</label>
              </div>
              <div v-if="settings.mode === 'none'" class="ui-field__help" style="margin-top: 6px">未排班日期不计缺卡；启用自选或自动对班后，员工选择 / 匹配到班次才会生成应出勤。</div>
            </div>
          </div>
        </div>
      </div>

      <div class="ui-card">
        <div class="ui-card__body" style="padding-bottom: 8px">
          <div class="schedule-legend">
            <span v-for="s in att.shifts" :key="s.code" class="schedule-legend__item">
              <i :style="{ background: shiftColor(s.code) }"></i>{{ s.code }} {{ s.name }}
            </span>
            <span class="schedule-legend__item"><i style="background: #f0f0f0"></i>休</span>
            <span class="schedule-hint">点击单元格切换班次，保存后同步重算出勤记录</span>
          </div>
        </div>
        <div class="pv-table-wrap schedule-scroll">
          <table class="ui-table schedule-table">
            <thead>
              <tr>
                <th class="schedule-name-col">员工</th>
                <th v-for="d in dates" :key="d" class="schedule-day">
                  <div>{{ Number(d.slice(-2)) }}</div>
                  <small>{{ weekdayOf(d) }}</small>
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="emp in members" :key="emp.no">
                <td class="schedule-name-col">
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-strong">{{ emp.name }}</div>
                    <div class="pv-cell__sub">{{ emp.dept }}</div>
                  </div>
                </td>
                <td v-for="d in dates" :key="d" class="schedule-cell" :class="{ 'is-weekend': isWeekend(d) }" @click="pick(emp, d)">
                  <span class="schedule-chip" :style="chipStyle(emp.no, d)">{{ shortCode(emp.no, d) }}</span>
                </td>
              </tr>
              <tr v-if="!members.length"><td :colspan="dates.length + 1"><div class="pv-empty-cell">该考勤组暂无成员，请先在「考勤组管理」中添加成员</div></td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- 选班 -->
      <UiModal v-model="pickOpen" :title="`${pickEmp && pickEmp.name} · ${pickDate}`">
        <div class="pick-grid">
          <button
            v-for="opt in pickOptions"
            :key="opt.code"
            type="button"
            class="pick-item"
            :class="{ 'is-on': draftMap[`${pickEmp.no}|${pickDate}`] === opt.code }"
            @click="choose(opt.code)"
          >
            <span class="pick-item__name">{{ opt.label }}</span>
            <span class="pick-item__meta">{{ opt.meta }}</span>
          </button>
        </div>
        <template #footer>
          <button type="button" class="ui-btn ui-btn--default" @click="pickOpen = false">取消</button>
          <button type="button" class="ui-btn ui-btn--primary" @click="pickOpen = false">确定</button>
        </template>
      </UiModal>

      <!-- 自动排班 -->
      <UiModal v-model="autoOpen" title="自动排班">
        <div class="pv-form-grid">
          <div class="ui-field">
            <span class="ui-field__label">排班周期</span>
            <select v-model="autoMode" class="ui-select">
              <option value="five">做五休二（标准班）</option>
              <option value="dayNight">白夜休轮转（早班 / 夜班）</option>
              <option value="bigSmall">大小周</option>
            </select>
          </div>
          <div class="ui-field">
            <span class="ui-field__label">起始偏移</span>
            <input v-model.number="autoOffset" type="number" class="ui-input" min="0" max="6" />
          </div>
        </div>
        <div class="ui-alert ui-alert--info" style="margin-top: 10px">
          <span class="ui-alert__icon">i</span>
          <div>自动排班会覆盖本月已排班次，保存后按新排班重算出勤记录。</div>
        </div>
        <template #footer>
          <button type="button" class="ui-btn ui-btn--default" @click="autoOpen = false">取消</button>
          <button type="button" class="ui-btn ui-btn--primary" @click="applyAuto">生成排班</button>
        </template>
      </UiModal>

      <!-- 排班周期库 -->
      <UiModal v-model="cycleLibOpen" title="排班周期库" size="lg">
        <div class="ui-alert ui-alert--info" style="margin-bottom: 12px">
          <span class="ui-alert__icon">i</span>
          <span>最多 8 个周期，每个周期 1–31 天；「应用」会从开始日期起按天循环落班，休息日与未排班日期按周期设置。</span>
        </div>
        <div class="pv-table-wrap">
          <table class="ui-table">
            <thead><tr><th>周期名称</th><th>周期长度</th><th>日班次序列</th><th>默认用于</th><th>操作</th></tr></thead>
            <tbody>
              <tr v-for="c in cyclesSorted" :key="c.id">
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-strong">{{ c.name }} <span v-if="currentGroup && currentGroup.defaultCycleId === c.id" class="ui-tag ui-tag--primary" style="margin-left: 4px">默认</span></div>
                    <div class="pv-cell__sub pv-num">周期编码 {{ c.id }}</div>
                  </div>
                </td>
                <td class="pv-num">{{ c.days.length }} 天</td>
                <td>
                  <div class="chips">
                    <span v-for="(code, i) in c.days" :key="i" class="set-chip">{{ shortCycle(code) }}</span>
                  </div>
                </td>
                <td>{{ usedByGroups(c.id) || '—' }}</td>
                <td>
                  <div class="pv-ops">
                    <button type="button" class="ui-btn ui-btn--link" @click="openCycleForm(c)">编辑</button>
                    <button type="button" class="ui-btn ui-btn--link" @click="openCycleApply(c.id)">应用</button>
                    <button type="button" class="ui-btn ui-btn--link" @click="setDefaultCycle(c)">设为默认</button>
                    <button type="button" class="ui-btn ui-btn--link ui-btn--danger" @click="askDeleteCycle(c)">删除</button>
                  </div>
                </td>
              </tr>
              <tr v-if="!att.cycles.length"><td colspan="5"><div class="pv-empty-cell">暂无排班周期，点击右上角「新建周期」创建</div></td></tr>
            </tbody>
          </table>
        </div>
        <template #footer>
          <button type="button" class="ui-btn ui-btn--primary" @click="openCycleForm()">新建周期</button>
          <button type="button" class="ui-btn ui-btn--default" @click="cycleLibOpen = false">关闭</button>
        </template>
      </UiModal>

      <!-- 新建 / 编辑周期 -->
      <UiModal v-model="cycleFormOpen" :title="cycleEditing ? '编辑排班周期' : '新建排班周期'" size="lg">
        <div class="pv-form-grid">
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">周期名称</label>
            <input v-model="cycleForm.name" class="ui-input" placeholder="如：做五休二" />
          </div>
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">周期天数</label>
            <input v-model.number="cycleForm.dayCount" type="number" min="1" max="31" class="ui-input" @change="onDayCountChange" />
            <div class="ui-field__help">1–31 天，修改后天数行会自动刷新</div>
          </div>
        </div>
        <div class="cycle-days">
          <div v-for="(code, i) in cycleForm.days" :key="i" class="cycle-day">
            <span>第 {{ i + 1 }} 天</span>
            <select v-model="cycleForm.days[i]" class="ui-select" style="width: 200px">
              <option v-for="o in cycleShiftOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
            </select>
          </div>
        </div>
        <template #footer>
          <button type="button" class="ui-btn ui-btn--default" @click="cycleFormOpen = false">取消</button>
          <button type="button" class="ui-btn ui-btn--primary" @click="saveCycle">保存</button>
        </template>
      </UiModal>

      <!-- 周期排班 -->
      <UiModal v-model="cycleApplyOpen" title="周期排班" size="lg">
        <div class="ui-alert ui-alert--info" style="margin-bottom: 12px">
          <span class="ui-alert__icon">i</span>
          <span>从开始日期起按所选周期循环生成到本账期最后一天；入职前 / 离职后自动跳过。</span>
        </div>
        <div class="pv-form-grid">
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">排班周期</label>
            <select v-model="cycleApplyForm.cycleId" class="ui-select">
              <option value="">请选择排班周期</option>
              <option v-for="c in att.cycles" :key="c.id" :value="c.id">{{ c.name }}（{{ c.days.length }} 天）</option>
            </select>
          </div>
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">生效开始日期</label>
            <input v-model="cycleApplyForm.from" type="date" class="ui-input" min="2026-10-01" max="2026-12-31" />
            <div class="ui-field__help">开始日期需在当前账期内（{{ dates[0] || '—' }} 至 {{ dates[dates.length - 1] || '—' }}）</div>
          </div>
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">适用人员</label>
            <select v-model="cycleApplyForm.scope" class="ui-select">
              <option value="all">考勤组全部成员（{{ members.length }} 人）</option>
              <option value="pick">指定成员</option>
            </select>
          </div>
          <div v-if="cycleApplyForm.scope === 'pick'" class="ui-field pv-span-2">
            <label class="ui-field__label">勾选需要排班的人员</label>
            <div class="chips" style="padding-top: 4px">
              <label v-for="m in members" :key="m.no" class="set-chip" style="cursor: pointer">
                <input v-model="cycleApplyForm.empNos" type="checkbox" :value="m.no" style="margin-right: 4px" />{{ m.name }}
              </label>
            </div>
          </div>
        </div>
        <template #footer>
          <button type="button" class="ui-btn ui-btn--default" @click="cycleApplyOpen = false">取消</button>
          <button type="button" class="ui-btn ui-btn--primary" @click="submitCycleApply">应用</button>
        </template>
      </UiModal>

      <!-- 调班申请列表 -->
      <UiModal v-model="swapListOpen" title="调班申请" size="lg">
        <div class="pv-filters" style="margin-bottom: 10px">
          <div class="pv-filter">
            <span class="pv-filter__label">状态</span>
            <div class="pv-filter__ctrl">
              <select v-model="swapFilter.status" class="ui-select">
                <option value="">全部状态</option>
                <option v-for="s in SWAP_STATUSES" :key="s" :value="s">{{ s }}</option>
              </select>
            </div>
          </div>
          <div class="pv-filter">
            <span class="pv-filter__label">搜索</span>
            <input v-model="swapFilter.kw" class="ui-input pv-filter__ctrl" placeholder="单号 / 人员 / 原因" />
          </div>
          <button type="button" class="ui-btn ui-btn--soft" @click="resetSwapFilter">重置</button>
        </div>
        <div class="ui-alert ui-alert--info" style="margin-bottom: 12px">
          <span class="ui-alert__icon">i</span>
          <span>调班规则：双方须在同一考勤组；调班日期需为今天（{{ TODAY }}）及以后；审批通过后自动互换班次；删除已通过单会回滚班次。</span>
        </div>
        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead><tr><th>调班单号</th><th>申请人</th><th>调班日期</th><th>调班对象</th><th>还班日期</th><th>状态</th><th>调班原因</th><th>操作</th></tr></thead>
            <tbody>
              <tr v-for="r in swapRows" :key="r.id">
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-num">{{ r.id }}</div>
                    <div class="pv-cell__sub">申请 {{ r.createdAt }}</div>
                  </div>
                </td>
                <td>
                  <div class="pv-cell"><div class="pv-cell__main pv-strong">{{ r.applicantName || r.applicant }}</div><div class="pv-cell__sub pv-num">{{ r.applicant }}</div></div>
                </td>
                <td>
                  <div class="pv-cell"><div class="pv-cell__main pv-num">{{ r.date }}</div><div class="pv-cell__sub">{{ shiftName(r.aShift) }}</div></div>
                </td>
                <td>
                  <div class="pv-cell"><div class="pv-cell__main pv-strong">{{ r.targetName || r.target }}</div><div class="pv-cell__sub pv-num">{{ r.target }}</div></div>
                </td>
                <td>
                  <template v-if="r.backDate">
                    <div class="pv-cell"><div class="pv-cell__main pv-num">{{ r.backDate }}</div><div class="pv-cell__sub">{{ shiftName(r.bShift) }}</div></div>
                  </template>
                  <span v-else class="ui-text--tertiary">—（同日互换）</span>
                </td>
                <td><UiTag :text="r.status" :type="swapStatusType(r.status)" /></td>
                <td>{{ r.reason || '—' }}</td>
                <td>
                  <div class="pv-ops">
                    <button type="button" class="ui-btn ui-btn--link" @click="openSwapDetail(r)">详情</button>
                    <template v-if="r.status === '待对方确认'">
                      <button type="button" class="ui-btn ui-btn--link" @click="confirmSwap(r)">对方确认</button>
                      <button type="button" class="ui-btn ui-btn--link" @click="askSwapAction(r, 'cancel')">撤销</button>
                    </template>
                    <template v-else-if="r.status === '待审批'">
                      <button type="button" class="ui-btn ui-btn--link" @click="approveSwap(r)">通过</button>
                      <button type="button" class="ui-btn ui-btn--link ui-btn--danger" @click="rejectSwap(r)">驳回</button>
                      <button type="button" class="ui-btn ui-btn--link" @click="askSwapAction(r, 'cancel')">撤销</button>
                    </template>
                    <template v-else-if="r.status === '已通过'">
                      <button type="button" class="ui-btn ui-btn--link ui-btn--danger" @click="askSwapAction(r, 'delete')">删除回滚</button>
                    </template>
                  </div>
                </td>
              </tr>
              <tr v-if="!swapRows.length"><td colspan="8"><div class="pv-empty-cell">暂无调班申请，点击右上角「发起调班」创建</div></td></tr>
            </tbody>
          </table>
        </div>
        <template #footer>
          <button type="button" class="ui-btn ui-btn--primary" :disabled="!settings.allowSwap" :title="!settings.allowSwap ? '该考勤组已关闭调班申请' : ''" @click="openNewSwap">发起调班</button>
          <button type="button" class="ui-btn ui-btn--default" @click="swapListOpen = false">关闭</button>
        </template>
      </UiModal>

      <!-- 发起调班 -->
      <UiModal v-model="newSwapOpen" title="发起调班申请" size="lg">
        <div class="ui-alert ui-alert--info" style="margin-bottom: 12px">
          <span class="ui-alert__icon">i</span>
          <span>调班对象须与本人在同一考勤组；还班日期留空表示同一天互换；审批通过后自动互换班次。</span>
        </div>
        <div class="pv-form-grid">
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">申请人</label>
            <select v-model="newSwap.applicant" class="ui-select">
              <option value="">请选择申请人</option>
              <option v-for="m in members" :key="m.no" :value="m.no">{{ m.name }}（{{ m.no }}）</option>
            </select>
          </div>
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">调班对象</label>
            <select v-model="newSwap.target" class="ui-select">
              <option value="">请选择调班对象</option>
              <option v-for="m in swapTargetOptions" :key="m.no" :value="m.no">{{ m.name }}（{{ m.no }}）</option>
            </select>
          </div>
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">调班日期</label>
            <input v-model="newSwap.date" type="date" class="ui-input" :min="TODAY" />
            <div class="ui-field__help">当前班次：{{ shiftName(newSwapShift('a')) }}</div>
          </div>
          <div class="ui-field">
            <label class="ui-field__label">还班日期（选填）</label>
            <input v-model="newSwap.backDate" type="date" class="ui-input" :min="TODAY" />
            <div class="ui-field__help">留空表示同一天互换；填写时对应班次：{{ shiftName(newSwapShift('b')) }}</div>
          </div>
          <div class="ui-field pv-span-2">
            <label class="ui-field__label ui-field__label--required">调班原因</label>
            <textarea v-model="newSwap.reason" class="ui-textarea" rows="3" placeholder="请说明调班原因"></textarea>
          </div>
        </div>
        <template #footer>
          <button type="button" class="ui-btn ui-btn--default" @click="newSwapOpen = false">取消</button>
          <button type="button" class="ui-btn ui-btn--primary" @click="submitNewSwap">提交申请</button>
        </template>
      </UiModal>

      <!-- 调班详情 -->
      <UiModal v-model="swapDetailOpen" :title="`调班申请详情 · ${swapDetail ? swapDetail.id : ''}`" size="lg">
        <template v-if="swapDetail">
          <div class="ui-desc pv-kv pv-kv--4" style="margin-bottom: 14px">
            <div class="ui-desc__item"><div class="ui-desc__label">申请人</div><div class="ui-desc__value">{{ swapDetail.applicantName || swapDetail.applicant }} · {{ swapDetail.applicant }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">调班对象</div><div class="ui-desc__value">{{ swapDetail.targetName || swapDetail.target }} · {{ swapDetail.target }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">调班日期 / 班次</div><div class="ui-desc__value pv-num">{{ swapDetail.date }} · {{ shiftName(swapDetail.aShift) }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">还班日期 / 班次</div><div class="ui-desc__value pv-num">{{ swapDetail.backDate || '同日互换' }} · {{ shiftName(swapDetail.bShift) }}</div></div>
            <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value"><UiTag :text="swapDetail.status" :type="swapStatusType(swapDetail.status)" /></div></div>
            <div class="ui-desc__item" style="grid-column: span 2"><div class="ui-desc__label">调班原因</div><div class="ui-desc__value">{{ swapDetail.reason || '—' }}</div></div>
          </div>
          <div class="pv-section__title">处理记录</div>
          <div class="ui-timeline">
            <div v-for="(l, i) in swapDetail.logs || []" :key="i" class="ui-timeline__item">
              <span class="ui-timeline__time">{{ l.at }}</span>{{ l.text }}
            </div>
          </div>
          <div class="pv-muted-note">审批通过后系统自动互换双方对应日期的班次；删除已通过单会恢复原班次。</div>
        </template>
        <template #footer>
          <button type="button" class="ui-btn ui-btn--default" @click="swapDetailOpen = false">关闭</button>
        </template>
      </UiModal>

      <!-- 协助管理 -->
      <UiModal v-model="assistOpen" title="协助管理人员" size="sm">
        <div class="ui-field__help" style="margin-bottom: 10px">协助管理人员可查看本组排班与出勤，不能修改考勤组规则；负责人固定拥有全部权限。</div>
        <div class="chips" style="flex-direction: column; align-items: flex-start; gap: 8px">
          <label class="set-chip" style="cursor: default">{{ currentGroup.owner }}（负责人）</label>
          <label v-for="u in assistantCandidates" :key="u" class="set-chip" style="cursor: pointer">
            <input v-model="assistantDraft" type="checkbox" :value="u" style="margin-right: 6px" />{{ u }}
          </label>
        </div>
        <template #footer>
          <button type="button" class="ui-btn ui-btn--default" @click="assistOpen = false">取消</button>
          <button type="button" class="ui-btn ui-btn--primary" @click="saveAssist">保存</button>
        </template>
      </UiModal>

      <UiConfirm v-model="cycleDeleteOpen" title="删除排班周期" danger ok-text="确认删除" :text="`确定删除周期「${cycleDeleting && cycleDeleting.name}」吗？`" extra="若该周期被设为考勤组默认周期，删除后将清空默认周期设置。" @confirm="doDeleteCycle" />
      <UiConfirm v-model="swapConfirmOpen" :title="swapConfirmTitle" :text="swapConfirmText" danger :ok-text="swapConfirmOk" @confirm="doSwapAction" />
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { usePeopleStore } from '@/stores/people'
import { useAttendanceStore } from '@/stores/attendance'
import PageHead from '@/components/ui/PageHead.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiConfirm from '@/components/ui/UiConfirm.vue'
import { toastOk, toastWarn, toastErr, toastInfo } from '@/utils/toast'
import { periodDates, weekdayOf, isWeekend, cycleSchedule, groupIdOf, TODAY } from '../data'

const people = usePeopleStore()
const att = useAttendanceStore()
onMounted(() => att.ensureSeeded(people.employees))

const SWAP_STATUSES = ['待对方确认', '待审批', '已通过', '已驳回', '已撤销']
const OWNER_POOL = ['陈静', '周敏', '王芳', '刘洋', '马晓东']
const MONTH_TITLES = { '2026-12': '2026 年 12 月', '2026-11': '2026 年 11 月', '2026-10': '2026 年 10 月' }

const draft = reactive({ name: '' })
const filters = reactive({ name: '' })
const page = ref(1)
const size = ref(10)
const filtered = computed(() => att.groups.filter((g) => g.type === '排班制' && (!filters.name || g.name.includes(filters.name))))
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))
function apply() {
  filters.name = draft.name
  page.value = 1
}
function reset() {
  draft.name = ''
  apply()
}

function membersOf(id) {
  return people.employees.filter((e) => groupIdOf(e) === id)
}
function filledOf(id) {
  return membersOf(id).reduce((n, e) => n + dates.value.filter((d) => att.schedules[`${e.no}|${d}`]).length, 0)
}

const currentGroup = ref(null)
const month = ref('2026-12')
const dates = ref(periodDates('2026-12'))
const monthTitle = computed(() => MONTH_TITLES[month.value] || month.value)
const members = computed(() => (currentGroup.value ? membersOf(currentGroup.value.id) : []))
const activeShiftList = computed(() => att.shifts.filter((s) => s.status === '启用' && s.type !== '自由班'))

const draftMap = reactive({})

function loadDraft() {
  Object.keys(draftMap).forEach((k) => delete draftMap[k])
  members.value.forEach((emp) => {
    dates.value.forEach((d) => {
      draftMap[`${emp.no}|${d}`] = att.schedules[`${emp.no}|${d}`] || ''
    })
  })
}
function openGroup(g) {
  currentGroup.value = g
  month.value = '2026-12'
  dates.value = periodDates('2026-12')
  loadDraft()
  loadSettings(g)
}
function backToList() {
  currentGroup.value = null
  settings.mode = 'manual'
}
function onMonthChange() {
  dates.value = periodDates(month.value)
  if (!dates.value.length) {
    dates.value = periodDates('2026-12')
    month.value = '2026-12'
    toastWarn('当前仅支持 2026 年 10–12 月账期排班')
  }
  loadDraft()
}
function shortCode(empNo, d) {
  const v = draftMap[`${empNo}|${d}`]
  if (v === 'REST') return '休'
  if (!v) return '—'
  return v
}
function shiftColor(code) {
  return { S01: '#91caff', S02: '#b7eb8f', S03: '#ffe58f', S04: '#d3adf7', S05: '#ffd6e7', S06: '#ffd8bf', S07: '#e6f4ff' }[code] || '#f0f0f0'
}
function chipStyle(empNo, d) {
  const v = draftMap[`${empNo}|${d}`]
  if (!v) return { color: '#bfbfbf' }
  if (v === 'REST') return { background: '#f5f5f5', color: '#8c8c8c' }
  return { background: shiftColor(v) }
}

/* ---------- 排班基础设置 ---------- */
const settings = reactive({ mode: 'manual', selfSelect: false, autoMatch: false, allowSwap: true, assistants: [], cycle: '' })
const defaultCycle = computed(() => att.cycles.find((c) => c.id === (currentGroup.value && currentGroup.value.defaultCycleId)) || null)
const pendingSwaps = computed(() => att.swaps.filter((r) => ['待对方确认', '待审批'].includes(r.status)).length)

function loadSettings(g) {
  settings.mode = g.scheduleMode || 'manual'
  settings.selfSelect = !!g.selfSelect
  settings.autoMatch = !!g.autoMatch
  settings.allowSwap = g.allowSwap !== false
  settings.assistants = [...(g.assistants || [])]
  settings.cycle = g.defaultCycleId || ''
}
function saveSettings() {
  if (!currentGroup.value) return
  const payload = {
    scheduleMode: settings.mode,
    selfSelect: settings.mode === 'none' ? settings.selfSelect : false,
    autoMatch: settings.mode === 'none' ? settings.autoMatch : false,
    allowSwap: settings.allowSwap,
    assistants: [...settings.assistants],
    defaultCycleId: settings.cycle
  }
  att.updateGroup(currentGroup.value.id, payload)
  currentGroup.value = att.groups.find((g) => g.id === currentGroup.value.id) || currentGroup.value
  toastOk(`已保存「${currentGroup.value.name}」的排班设置`)
}

const assistOpen = ref(false)
const assistantDraft = ref([])
const assistantCandidates = computed(() => OWNER_POOL.filter((u) => currentGroup.value && u !== currentGroup.value.owner))
function openAssist() {
  assistantDraft.value = [...settings.assistants]
  assistOpen.value = true
}
function saveAssist() {
  settings.assistants = assistantDraft.value.filter((u) => u !== currentGroup.value.owner)
  assistOpen.value = false
  toastOk('协助管理人员已更新，点击「保存设置」后生效')
}

/* ---------- 选班 / 自动排班 ---------- */
const pickOpen = ref(false)
const pickEmp = ref(null)
const pickDate = ref('')
const pickOptions = computed(() => [
  { code: '', label: '不排班', meta: '当日无班次，不计应出勤' },
  { code: 'REST', label: '休息', meta: '休息日' },
  ...att.shifts.filter((s) => s.status === '启用').map((s) => ({ code: s.code, label: `${s.name}（${s.code}）`, meta: s.segs ? `${s.start} — ${s.end}` : '自由班' }))
])
function pick(emp, d) {
  pickEmp.value = emp
  pickDate.value = d
  pickOpen.value = true
}
function choose(code) {
  draftMap[`${pickEmp.value.no}|${pickDate.value}`] = code
  toastOk(`${pickEmp.value.name} ${pickDate.value} 已设为「${code === 'REST' ? '休息' : code || '不排班'}」`, 400)
  pickOpen.value = false
}

const autoOpen = ref(false)
const autoMode = ref('five')
const autoOffset = ref(0)
function openAuto() {
  autoOpen.value = true
}
function applyAuto() {
  const map = cycleSchedule(members.value, autoMode.value, Number(autoOffset.value || 0))
  Object.assign(draftMap, map)
  autoOpen.value = false
  toastOk('已生成排班草稿，保存后生效')
}
function saveSchedule() {
  att.saveSchedule({ ...draftMap })
  toastOk('排班已保存，出勤记录已按新排班重算')
}
function recalc() {
  toastOk(`已重算 ${members.value.length} 人本月出勤记录`)
}

/* ---------- 排班周期库 ---------- */
const cycleLibOpen = ref(false)
const cyclesSorted = computed(() => {
  const def = currentGroup.value ? currentGroup.value.defaultCycleId : ''
  return att.cycles.slice().sort((a, b) => (b.id === def ? 1 : 0) - (a.id === def ? 1 : 0))
})
function shortCycle(code) {
  if (code === 'REST') return '休'
  const s = att.shifts.find((x) => x.code === code)
  return s ? s.name.replace('班', '') : code
}
function usedByGroups(id) {
  return att.groups.filter((g) => g.defaultCycleId === id).map((g) => g.name).join('、')
}
function openCycleLib() {
  cycleLibOpen.value = true
}
const cycleShiftOptions = computed(() => att.shifts.filter((s) => s.status === '启用').map((s) => ({ value: s.code, label: s.name })).concat([{ value: 'REST', label: '休息' }]))

const cycleFormOpen = ref(false)
const cycleEditing = ref(null)
const cycleForm = reactive({ name: '', dayCount: 7, days: [] })
function openCycleForm(c) {
  cycleEditing.value = c || null
  if (c) {
    cycleForm.name = c.name
    cycleForm.dayCount = c.days.length
    cycleForm.days = [...c.days]
  } else {
    cycleForm.name = ''
    cycleForm.dayCount = 7
    cycleForm.days = ['S01', 'S01', 'S01', 'S01', 'S01', 'REST', 'REST']
  }
  cycleFormOpen.value = true
}
function onDayCountChange() {
  let n = Math.round(Number(cycleForm.dayCount) || 7)
  n = Math.max(1, Math.min(31, n))
  cycleForm.dayCount = n
  const cur = cycleForm.days.slice(0, n)
  while (cur.length < n) cur.push('S01')
  cycleForm.days = cur
}
function saveCycle() {
  if (!cycleForm.name.trim()) return toastErr('请填写周期名称')
  const n = Number(cycleForm.dayCount)
  if (!(n >= 1 && n <= 31)) return toastErr('周期天数需在 1–31 之间')
  if (!cycleEditing.value && att.cycles.length >= 8) return toastErr('排班周期最多 8 个')
  const days = cycleForm.days.slice(0, n)
  if (cycleEditing.value) {
    att.updateCycle(cycleEditing.value.id, { name: cycleForm.name.trim(), days })
    toastOk('排班周期已保存')
  } else {
    const rec = att.addCycle({ name: cycleForm.name.trim(), days })
    toastOk(`已新建排班周期：${rec.name}`)
  }
  cycleFormOpen.value = false
}
const cycleDeleteOpen = ref(false)
const cycleDeleting = ref(null)
function askDeleteCycle(c) {
  cycleDeleting.value = c
  cycleDeleteOpen.value = true
}
function doDeleteCycle() {
  if (!cycleDeleting.value) return
  const name = cycleDeleting.value.name
  if (settings.cycle === cycleDeleting.value.id) settings.cycle = ''
  att.removeCycle(cycleDeleting.value.id)
  toastOk(`已删除排班周期：${name}`)
}
function setDefaultCycle(c) {
  if (!currentGroup.value) return
  att.setDefaultCycle(currentGroup.value.id, c.id)
  settings.cycle = c.id
  toastOk(`已将「${c.name}」设为默认周期`)
}

const cycleApplyOpen = ref(false)
const cycleApplyForm = reactive({ cycleId: '', from: '', scope: 'all', empNos: [] })
function openCycleApply(cycleId) {
  if (!att.cycles.length) return toastWarn('暂无排班周期，请先在「周期库」中新建周期')
  cycleApplyForm.cycleId = cycleId || (currentGroup.value && currentGroup.value.defaultCycleId) || (att.cycles[0] && att.cycles[0].id) || ''
  cycleApplyForm.from = dates.value[0] || TODAY
  cycleApplyForm.scope = 'all'
  cycleApplyForm.empNos = members.value.map((m) => m.no)
  cycleApplyOpen.value = true
  cycleLibOpen.value = false
}
function applyDefaultCycle() {
  if (!currentGroup.value || !currentGroup.value.defaultCycleId) {
    toastWarn('未设置默认周期，请在「周期库」中先设为默认或直接应用周期')
    return
  }
  openCycleApply(currentGroup.value.defaultCycleId)
}
function submitCycleApply() {
  if (!cycleApplyForm.cycleId) return toastErr('请选择排班周期')
  if (!cycleApplyForm.from) return toastErr('请选择生效开始日期')
  const first = dates.value[0]
  const last = dates.value[dates.value.length - 1]
  if (!first || cycleApplyForm.from < first || cycleApplyForm.from > last) {
    return toastErr(`开始日期需在本账期内（${first || '—'} 至 ${last || '—'}）`)
  }
  const use = cycleApplyForm.scope === 'pick' ? cycleApplyForm.empNos : members.value.map((m) => m.no)
  if (!use.length) return toastErr('请至少勾选一名人员')
  const res = att.applyCycleToSchedules(currentGroup.value.id, cycleApplyForm.cycleId, cycleApplyForm.from, use, dates.value)
  loadDraft()
  cycleApplyOpen.value = false
  const c = att.cycles.find((x) => x.id === cycleApplyForm.cycleId)
  toastOk(`已为 ${res.people} 人生成 ${res.count} 条排班（自 ${cycleApplyForm.from} 起，按「${c ? c.name : ''}」），保存排班后生效`)
}

/* ---------- 调班申请 ---------- */
const swapListOpen = ref(false)
const swapFilter = reactive({ status: '', kw: '' })
const swapRows = computed(() => {
  const kw = swapFilter.kw.trim().toLowerCase()
  return att.swaps
    .filter((r) => {
      if (swapFilter.status && r.status !== swapFilter.status) return false
      if (kw) {
        const txt = `${r.id} ${r.applicantName || ''} ${r.targetName || ''} ${r.reason || ''}`.toLowerCase()
        if (!txt.includes(kw)) return false
      }
      return true
    })
    .slice()
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
})
function resetSwapFilter() {
  swapFilter.status = ''
  swapFilter.kw = ''
}
function openSwapList() {
  swapListOpen.value = true
}
function shiftName(code) {
  if (!code) return '未排班'
  if (code === 'REST') return '休息'
  const s = att.shifts.find((x) => x.code === code)
  return s ? s.name : code
}
function swapStatusType(s) {
  if (s === '已通过') return 'success'
  if (s === '已驳回') return 'error'
  if (['待对方确认', '待审批'].includes(s)) return 'warning'
  return 'default'
}
const swapDetailOpen = ref(false)
const swapDetail = ref(null)
function openSwapDetail(r) {
  swapDetail.value = att.swaps.find((x) => x.id === r.id) || r
  swapDetailOpen.value = true
}
function confirmSwap(r) {
  const res = att.confirmSwap(r.id)
  if (res) toastOk(`已确认调班申请 ${res.id}，等待排班负责人审批`)
}
function approveSwap(r) {
  const res = att.approveSwap(r.id)
  if (res) {
    loadDraft()
    toastOk(`已通过调班申请 ${res.id}，双方班次已互换`)
  }
}
function rejectSwap(r) {
  const res = att.rejectSwap(r.id)
  if (res) toastWarn(`已驳回调班申请 ${res.id}`)
}

const newSwapOpen = ref(false)
const newSwap = reactive({ applicant: '', target: '', date: TODAY, backDate: '', reason: '' })
const swapTargetOptions = computed(() => members.value.filter((m) => m.no !== newSwap.applicant))
function newSwapShift(which) {
  const no = which === 'a' ? newSwap.applicant : newSwap.target
  if (!no) return ''
  const date = which === 'a' ? newSwap.date : (newSwap.backDate || newSwap.date)
  if (!date) return ''
  return draftMap[`${no}|${date}`] || att.schedules[`${no}|${date}`] || ''
}
function openNewSwap() {
  if (!currentGroup.value) return
  if (currentGroup.value.allowSwap === false) return toastWarn('该考勤组已关闭调班申请')
  Object.assign(newSwap, {
    applicant: members.value[0] ? members.value[0].no : '',
    target: '', date: TODAY, backDate: '', reason: ''
  })
  newSwapOpen.value = true
}
function submitNewSwap() {
  const emp = members.value.find((m) => m.no === newSwap.applicant)
  const tgt = members.value.find((m) => m.no === newSwap.target)
  if (!emp) return toastErr('请选择申请人')
  if (!tgt) return toastErr('请选择调班对象')
  if (tgt.no === emp.no) return toastErr('调班对象不能是申请人本人')
  if (!newSwap.date) return toastErr('请选择调班日期')
  if (newSwap.date < TODAY) return toastErr(`调班日期需为今天（${TODAY}）及以后`)
  if (newSwap.backDate) {
    if (newSwap.backDate < TODAY) return toastErr(`还班日期需为今天（${TODAY}）及以后`)
    if (newSwap.backDate === newSwap.date) return toastErr('还班日期不能与调班日期相同')
  }
  if (!newSwap.reason.trim()) return toastErr('请填写调班原因')
  const aShift = newSwapShift('a')
  const bShift = newSwapShift('b')
  const rec = att.addSwap({
    applicant: emp.no, applicantName: emp.name,
    target: tgt.no, targetName: tgt.name,
    date: newSwap.date, backDate: newSwap.backDate,
    aShift, bShift, reason: newSwap.reason.trim()
  })
  newSwapOpen.value = false
  toastOk(`已提交调班申请 ${rec.id}，等待${tgt.name}确认`)
}

const swapConfirmOpen = ref(false)
const swapAction = ref('')
const swapTarget = ref(null)
const swapConfirmTitle = computed(() => {
  if (swapAction.value === 'cancel') return '撤销调班申请'
  return '删除已通过调班单'
})
const swapConfirmText = computed(() => {
  if (!swapTarget.value) return ''
  if (swapAction.value === 'cancel') return `确认撤销调班申请「${swapTarget.value.id}」？撤销后不再进入审批。`
  return `确认删除调班单「${swapTarget.value.id}」？删除后将回滚已互换的班次。`
})
const swapConfirmOk = computed(() => (swapAction.value === 'cancel' ? '撤销' : '删除并回滚'))
function askSwapAction(r, action) {
  swapTarget.value = r
  swapAction.value = action
  swapConfirmOpen.value = true
}
function doSwapAction() {
  const r = swapTarget.value
  if (!r) return
  if (swapAction.value === 'cancel') {
    const res = att.cancelSwap(r.id)
    if (res) toastOk(`已撤销调班申请 ${res.id}`)
  } else if (swapAction.value === 'delete') {
    const res = att.deleteSwap(r.id)
    if (res) {
      loadDraft()
      toastOk(`已删除调班单 ${res.id}，班次已回滚`)
    }
  }
}
</script>

<style scoped>
.set-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 2px; }
.set-head__title { font-weight: 600; font-size: 13px; }
.set-row { display: grid; grid-template-columns: 112px 1fr; gap: 14px; padding: 10px 0; border-bottom: 1px solid #f0f0f0; align-items: start; }
.set-row__label { font-size: 12px; color: #8c8c8c; padding-top: 4px; }
.set-row__main { min-width: 0; }
.mode-cards { display: flex; gap: 8px; flex-wrap: wrap; }
.mode-card { display: inline-flex; align-items: baseline; gap: 6px; padding: 6px 12px; border: 1px solid #e5e7eb; border-radius: 6px; background: #fff; cursor: pointer; text-align: left; }
.mode-card b { font-size: 12px; color: #1f1f1f; }
.mode-card span { font-size: 12px; color: #8c8c8c; }
.mode-card.is-on { border-color: var(--primary, #1677ff); background: #eef4ff; }
.chips { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.set-chip { display: inline-flex; align-items: center; padding: 2px 8px; border-radius: 4px; background: #f5f5f5; font-size: 12px; color: #595959; }
.set-checks { display: flex; flex-wrap: wrap; gap: 8px 18px; }
.set-check { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; cursor: pointer; }
.cycle-days { display: flex; flex-direction: column; gap: 6px; margin-top: 12px; max-height: 320px; overflow-y: auto; padding-right: 4px; }
.cycle-day { display: flex; align-items: center; gap: 10px; font-size: 12px; color: #8c8c8c; }
.cycle-day > span { width: 56px; }
.schedule-scroll { overflow-x: auto; }
.schedule-table { min-width: 1080px; table-layout: fixed; }
.schedule-name-col { width: 130px; min-width: 130px; position: sticky; left: 0; background: #fff; z-index: 2; }
.schedule-day { min-width: 30px; text-align: center; padding: 8px 1px; font-weight: 500; }
.schedule-day small { color: #8c8c8c; font-weight: 400; font-size: 10px; }
.schedule-cell { text-align: center; padding: 5px 1px; cursor: pointer; }
.schedule-cell.is-weekend { background: #fafafa; }
.schedule-cell:hover { background: #eef4ff; }
.schedule-chip { display: inline-block; min-width: 24px; padding: 1px 2px; border-radius: 4px; font-size: 10px; }
.schedule-legend { display: flex; flex-wrap: wrap; gap: 14px; align-items: center; font-size: 12px; color: #595959; }
.schedule-legend__item { display: inline-flex; align-items: center; gap: 5px; }
.schedule-legend__item i { width: 12px; height: 12px; border-radius: 3px; display: inline-block; }
.schedule-hint { margin-left: auto; color: #8c8c8c; }
.pick-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
.pick-item { text-align: left; border: 1px solid #e8e8e8; border-radius: 8px; padding: 10px 12px; background: #fff; cursor: pointer; }
.pick-item:hover { border-color: #91caff; }
.pick-item.is-on { border-color: #003eb3; background: #eef4ff; }
.pick-item__name { display: block; font-size: 13px; color: #1f1f1f; }
.pick-item__meta { display: block; font-size: 12px; color: #8c8c8c; margin-top: 2px; }
.ui-btn--link.ui-btn--danger { background: transparent; border-color: transparent; color: #ff4d4f; padding: 0; }
.ui-btn--link.ui-btn--danger:hover { background: transparent; color: #ff7875; }
</style>
