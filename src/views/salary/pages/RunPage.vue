<template>
  <div>
    <!-- 核算记录列表 -->
    <template v-if="view === 'list'">
      <PageHead title="一键算薪" />

      <div class="ui-alert ui-alert--info" style="margin-bottom: 12px">
        <span class="ui-alert__icon">i</span>
        <span>算薪按「账期 + 薪资组」生成核算记录。计算完成后进入算薪工作区，可调整考勤、绩效系数与浮动薪资，核对无误后锁定结果；锁定后方可生成薪资账单与发送工资条。每月重新计算会覆盖未锁定的核算结果。</span>
      </div>

      <div class="sal-launch">
        <div class="sal-launch__field">
          <span>账期</span>
          <input v-model="launchPeriod" type="month" class="ui-input" style="width: 140px" />
        </div>
        <div class="sal-launch__field">
          <span>薪资组</span>
          <select v-model="launchGroupId" class="ui-select" style="width: 200px">
            <option v-for="g in enabledGroups" :key="g.id" :value="g.id">{{ g.name }}（{{ memberCountOf(g) }} 人）</option>
          </select>
        </div>
        <div class="sal-launch__state">
          <template v-if="launchExisting">
            已有核算记录 <b>{{ launchExisting.id }}</b> · <b>{{ launchExisting.status }}</b>
            （{{ launchExisting.count }} 人 · 应发 ￥{{ money(launchExisting.gross) }}）
            <span v-if="launchExisting.status === '已锁定'" class="is-warn">已锁定，需先反锁定后才能重新计算</span>
            <span v-else>，重新计算将覆盖当前未锁定结果</span>
          </template>
          <template v-else>
            尚无核算记录，点击「计算薪资」将按「{{ launchGroupName }}」当前成员生成 {{ launchPeriod }} 核算结果
          </template>
        </div>
        <div class="sal-launch__act">
          <button v-if="launchExisting && launchExisting.status !== '已锁定'" type="button" class="ui-btn ui-btn--default" @click="openWork(launchExisting)">继续算薪</button>
          <button type="button" class="ui-btn ui-btn--primary" @click="launchCalc">计算薪资</button>
        </div>
      </div>

      <div class="ui-card" style="margin-bottom: 12px">
        <div class="ui-card__body">
          <div class="pv-filters" style="margin-bottom: 0">
            <div class="pv-filter">
              <span class="pv-filter__label">账期</span>
              <select v-model="listPeriod" class="ui-select" style="width: 120px">
                <option value="">全部账期</option>
                <option v-for="p in runPeriods" :key="p" :value="p">{{ p }}</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">薪资组</span>
              <select v-model="listGroup" class="ui-select" style="width: 170px">
                <option value="">全部薪资组</option>
                <option v-for="g in sal.groups" :key="g.id" :value="g.id">{{ g.name }}</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">状态</span>
              <select v-model="listStatus" class="ui-select" style="width: 110px">
                <option value="">全部状态</option>
                <option value="已计算">已计算</option>
                <option value="已锁定">已锁定</option>
              </select>
            </div>
            <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="listPeriod = ''; listGroup = ''; listStatus = ''">重置</button>
            <span class="run-count">共 {{ listRows.length }} 条核算记录</span>
          </div>
        </div>
      </div>

      <div class="ui-card">
        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead>
              <tr>
                <th style="width: 170px">账期 / 薪资组</th>
                <th style="width: 60px" class="sal-num">人数</th>
                <th style="width: 116px" class="sal-num">应发合计</th>
                <th style="width: 110px" class="sal-num">社保公积金</th>
                <th style="width: 100px" class="sal-num">个税合计</th>
                <th style="width: 116px" class="sal-num">实发合计</th>
                <th style="width: 140px">状态</th>
                <th style="width: 130px">账单</th>
                <th style="width: 210px">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in listRows" :key="r.id">
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-strong">{{ r.period }} · {{ r.groupName }}</div>
                    <div class="pv-cell__sub">{{ r.id }} · {{ r.creator }} {{ r.createdAt }}</div>
                  </div>
                </td>
                <td class="sal-num">{{ r.count }}</td>
                <td class="sal-num">{{ money(r.gross) }}</td>
                <td class="sal-num">{{ money(r.social) }}</td>
                <td class="sal-num">{{ money(r.tax) }}</td>
                <td class="sal-num pv-strong">{{ money(r.net) }}</td>
                <td>
                  <UiTag :text="r.status" :type="r.status === '已锁定' ? 'success' : 'primary'" />
                  <div class="pv-cell__sub">{{ r.status === '已锁定' ? `${r.lockedAt || '—'} · ${r.operator || '—'}` : '未锁定，可继续编辑' }}</div>
                </td>
                <td>
                  <template v-if="billOfRun(r.period, r.groupId, sal.bills)">
                    <button type="button" class="ui-btn ui-btn--link" style="padding: 0" @click="goBills">
                      {{ billOfRun(r.period, r.groupId, sal.bills).code }}
                    </button>
                    <div class="pv-cell__sub">{{ billSettleText(billOfRun(r.period, r.groupId, sal.bills)) }}</div>
                  </template>
                  <span v-else class="ui-text--tertiary">未出账</span>
                </td>
                <td>
                  <div class="pv-ops">
                    <button type="button" class="ui-btn ui-btn--link" @click="openWork(r)">查看</button>
                    <button type="button" class="ui-btn ui-btn--link" @click="openSheet(r)">工资表</button>
                    <button v-if="r.status === '已锁定'" type="button" class="ui-btn ui-btn--link" @click="openUnlock(r)">反锁定</button>
                    <button v-else type="button" class="ui-btn ui-btn--link" @click="recalcRun(r)">重新计算</button>
                  </div>
                </td>
              </tr>
              <tr v-if="!listRows.length">
                <td colspan="9"><div class="pv-empty-cell">暂无核算记录，可在上方选择账期与薪资组后点击「计算薪资」</div></td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="pv-pager"><span class="pv-pager__total">共 {{ listRows.length }} 条</span></div>
      </div>
    </template>

    <!-- 算薪工作区 -->
    <template v-else-if="view === 'work' && run">
      <div class="run-work" :class="{ 'run-work--full': fullEdit }">
        <div class="run-head">
          <button type="button" class="ui-btn ui-btn--default" @click="backToList">← 返回核算记录</button>
          <div class="run-head__title">
            <span class="pv-strong">{{ run.groupName }}</span>
            <span class="sal-muted">· {{ run.period }} 算薪工作区</span>
            <UiTag :text="run.status" :type="run.status === '已锁定' ? 'success' : 'primary'" />
          </div>
          <div class="run-head__act">
            <button type="button" class="ui-btn ui-btn--default" :disabled="run.status === '已锁定'" @click="recalcWork">计算薪资</button>
            <button v-if="run.status !== '已锁定'" type="button" class="ui-btn ui-btn--primary" @click="openLock">锁定结果</button>
            <button v-else type="button" class="ui-btn ui-btn--default" @click="openUnlock(run)">反锁定</button>
          </div>
        </div>

        <!-- 绩效批次提示条 -->
        <div class="perf-banner">
          <div class="perf-banner__main">
            <span class="perf-banner__title">绩效批次</span>
            <span class="perf-banner__name">{{ PERF_BATCH.name }}（规则 {{ PERF_BATCH.ruleVer }}）</span>
            <span class="perf-banner__map">考核周期 {{ PERF_BATCH.period }} → 发放账期 {{ PERF_BATCH.payPeriod }}</span>
            <span class="perf-banner__stat">已同步 <b>{{ perfStats.published }}</b> / {{ perfStats.total }} 人</span>
            <span class="perf-banner__stat">未发布 <b class="sal-warn">{{ perfStats.pending }}</b> 人</span>
            <span class="perf-banner__stat">无结果 <b>{{ perfStats.none }}</b> 人</span>
            <span class="perf-banner__stat">可同步奖金合计 <b class="sal-primary">￥{{ money(perfStats.amount) }}</b></span>
          </div>
          <button type="button" class="ui-btn ui-btn--link" :disabled="run.status === '已锁定'" @click="openPerf">重新同步绩效</button>
        </div>

        <div class="sal-stats">
          <div class="sal-stat">
            <div class="sal-stat__label">应算人数</div>
            <div class="sal-stat__value">{{ run.count }}<small>人</small></div>
            <div class="sal-stat__sub">{{ run.groupName }} · {{ run.period }}</div>
          </div>
          <div class="sal-stat">
            <div class="sal-stat__label">应发合计</div>
            <div class="sal-stat__value">￥{{ money(run.gross) }}</div>
            <div class="sal-stat__sub">含绩效奖金 ￥{{ money(runPerfSum) }}</div>
          </div>
          <div class="sal-stat">
            <div class="sal-stat__label">社保公积金</div>
            <div class="sal-stat__value">￥{{ money(run.social) }}</div>
            <div class="sal-stat__sub">个人缴纳部分（代扣）</div>
          </div>
          <div class="sal-stat">
            <div class="sal-stat__label">个税合计</div>
            <div class="sal-stat__value">￥{{ money(run.tax) }}</div>
            <div class="sal-stat__sub">按累计预扣法预扣</div>
          </div>
          <div class="sal-stat">
            <div class="sal-stat__label">实发合计</div>
            <div class="sal-stat__value is-primary">￥{{ money(run.net) }}</div>
            <div class="sal-stat__sub">应发 - 社保 - 个税</div>
          </div>
        </div>

        <div class="sal-chips">
          <button type="button" class="sal-chip" :class="{ 'is-warn': issueCounts.join > 0 || issueCounts.nosi > 0, 'is-on': issueFilter === '本月入职' }" @click="toggleIssue('本月入职')">
            本月入职 <b>{{ issueCounts.join }}</b> 人
          </button>
          <button type="button" class="sal-chip" :class="{ 'is-warn': issueCounts.nosalary > 0, 'is-on': issueFilter === '未定薪' }" @click="toggleIssue('未定薪')">
            未定薪 <b>{{ issueCounts.nosalary }}</b> 人
          </button>
          <button type="button" class="sal-chip" :class="{ 'is-warn': issueCounts.nosi > 0, 'is-on': issueFilter === '未缴社保' }" @click="toggleIssue('未缴社保')">
            未缴社保 <b>{{ issueCounts.nosi }}</b> 人
          </button>
          <span v-if="issueFilter" class="sal-muted" style="align-self: center; font-size: 12px">
            当前仅显示「{{ issueFilter }}」人员（{{ workRows.length }} 人）
            <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="issueFilter = ''">清除筛选</button>
          </span>
          <span v-if="run.status === '已锁定'" class="sal-muted" style="align-self: center; font-size: 12px; margin-left: auto">
            已锁定，如需修改请先反锁定
          </span>
        </div>

        <div class="ui-card run-card">
          <div class="ui-card__body" style="padding-bottom: 8px">
            <div class="sal-toolbar">
              <button type="button" class="ui-btn ui-btn--default ui-btn--sm" :disabled="run.status === '已锁定'" @click="openAtt">调整考勤</button>
              <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="openCum">累计数据</button>
              <button type="button" class="ui-btn ui-btn--default ui-btn--sm" :disabled="run.status === '已锁定'" @click="openFloat">导入浮动薪资</button>
              <button type="button" class="ui-btn ui-btn--default ui-btn--sm" :disabled="run.status === '已锁定'" @click="openPerf">同步绩效</button>
              <button type="button" class="ui-btn ui-btn--default ui-btn--sm" :disabled="run.status === '已锁定'" @click="openAdd">添加人员</button>
              <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="fullEdit = !fullEdit">{{ fullEdit ? '退出全屏' : '全屏编辑' }}</button>
              <div class="sal-toolbar__spacer"></div>
              <span class="sal-muted" style="font-size: 12px">共 {{ workRows.length }} 人</span>
              <input v-model.trim="workKeyword" class="ui-input sal-toolbar__search" placeholder="搜索工号 / 姓名 / 部门" />
            </div>
          </div>
          <div class="pv-table-wrap">
            <table class="ui-table ui-table--wide sal-work-table">
              <thead>
                <tr>
                  <th style="width: 60px">工号</th>
                  <th style="width: 88px">姓名</th>
                  <th style="width: 74px">部门</th>
                  <th style="width: 84px">入职日期</th>
                  <th style="width: 50px" class="sal-num">应出勤</th>
                  <th style="width: 72px" class="sal-num">实出勤</th>
                  <th style="width: 62px" class="sal-num">旷工</th>
                  <th style="width: 62px" class="sal-num">事假</th>
                  <th style="width: 62px" class="sal-num">病假</th>
                  <th style="width: 62px" class="sal-num">迟到</th>
                  <th style="width: 64px" class="sal-num">加班(h)</th>
                  <th style="width: 102px" class="sal-num">绩效系数</th>
                  <th style="width: 88px" class="sal-num">应发</th>
                  <th style="width: 78px" class="sal-num">社保</th>
                  <th style="width: 72px" class="sal-num">个税</th>
                  <th style="width: 88px" class="sal-num">实发</th>
                  <th style="width: 86px">操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="p in workRows" :key="p.empNo">
                  <td class="pv-num">{{ p.empNo }}</td>
                  <td>
                    <span class="pv-strong">{{ p.name }}</span>
                    <span v-for="iss in payslipIssues(p)" :key="iss" class="sal-issue-dot">{{ iss }}</span>
                  </td>
                  <td>{{ p.dept }}</td>
                  <td class="pv-num">{{ p.joinDate || '—' }}</td>
                  <td class="sal-num">{{ p.stdDays }}</td>
                  <td class="sal-num">
                    <input :value="p.actualDays" type="number" step="0.5" min="0" max="31" class="sal-work-input" :disabled="locked" @change="onNum(p, 'actualDays', $event)" />
                  </td>
                  <td class="sal-num">
                    <input :value="p.absent" type="number" step="0.5" min="0" class="sal-work-input" :disabled="locked" @change="onNum(p, 'absent', $event)" />
                  </td>
                  <td class="sal-num">
                    <input :value="p.personalLeave" type="number" step="0.5" min="0" class="sal-work-input" :disabled="locked" @change="onNum(p, 'personalLeave', $event)" />
                  </td>
                  <td class="sal-num">
                    <input :value="p.sick" type="number" step="0.5" min="0" class="sal-work-input" :disabled="locked" @change="onNum(p, 'sick', $event)" />
                  </td>
                  <td class="sal-num">
                    <input :value="p.late" type="number" step="1" min="0" class="sal-work-input" :disabled="locked" @change="onNum(p, 'late', $event)" />
                  </td>
                  <td class="sal-num">
                    <input :value="p.overtime" type="number" step="0.5" min="0" class="sal-work-input" :disabled="locked" @change="onNum(p, 'overtime', $event)" />
                  </td>
                  <td class="sal-num">
                    <input :value="p.perfCoef" type="number" step="0.05" min="0" max="3" class="sal-work-input sal-work-input--wide" :disabled="locked" @change="onNum(p, 'perfCoef', $event)" />
                    <span v-if="coefMark(p)" class="sal-src-mark">{{ coefMark(p) }}</span>
                  </td>
                  <td class="sal-num pv-strong">{{ money(p.gross) }}</td>
                  <td class="sal-num">{{ money(p.social) }}</td>
                  <td class="sal-num">{{ money(p.tax) }}</td>
                  <td class="sal-num pv-strong">{{ money(p.net) }}</td>
                  <td>
                    <div class="pv-ops">
                      <button type="button" class="ui-btn ui-btn--link" @click="openDetail(p)">详情</button>
                      <button type="button" class="ui-btn ui-btn--link sal-danger" :disabled="locked" @click="openRemove(p)">移除</button>
                    </div>
                  </td>
                </tr>
                <tr v-if="!workRows.length"><td colspan="17"><div class="pv-empty-cell">没有符合条件的人员</div></td></tr>
              </tbody>
            </table>
          </div>
          <div class="sal-note" style="padding: 0 16px 12px">
            实出勤、旷工、事假、病假、迟到、加班与绩效系数可直接在表中修改，修改后自动重算该员工应发、社保、个税与实发；{{ locked ? '当前已锁定，所有字段只读。' : '调整完成后请点击右上角「计算薪资」整体重算，再锁定结果。' }}
          </div>
        </div>
      </div>
    </template>

    <!-- 工资表 -->
    <template v-else-if="view === 'sheet' && run">
      <div class="run-head">
        <button type="button" class="ui-btn ui-btn--default" @click="backToWork">← 返回核算记录</button>
        <div class="run-head__title">
          <span class="pv-strong">工资表</span>
          <span class="sal-muted">· {{ run.period }} · {{ run.groupName }}</span>
          <UiTag :text="run.status" :type="run.status === '已锁定' ? 'success' : 'primary'" />
        </div>
        <div class="run-head__act">
          <button type="button" class="ui-btn ui-btn--default" @click="exportSheet">导出工资表</button>
          <button type="button" class="ui-btn ui-btn--default" @click="openWork(run)">进入算薪工作区</button>
          <button type="button" class="ui-btn ui-btn--primary" @click="openSendSlip">发送工资条</button>
        </div>
      </div>

      <div v-if="run.status !== '已锁定'" class="sal-info-box">
        <span class="sal-info-box__icon">i</span>
        <span>当前工资表尚未锁定，金额可能随考勤与绩效调整变化。建议先在工作区核对并锁定结果，再生成薪资账单与发送工资条。</span>
      </div>

      <div class="sal-sheet-total">
        <div class="sal-sheet-total__item">应发合计 <b>￥{{ money(run.gross) }}</b></div>
        <div class="sal-sheet-total__item">社保公积金合计 <b>￥{{ money(run.social) }}</b></div>
        <div class="sal-sheet-total__item">个税合计 <b>￥{{ money(run.tax) }}</b></div>
        <div class="sal-sheet-total__item is-strong">实发合计 <b>￥{{ money(run.net) }}</b></div>
        <div class="sal-sheet-total__item">应算人数 <b>{{ run.count }}</b> 人</div>
      </div>

      <div class="ui-card">
        <div class="ui-card__body" style="padding-bottom: 8px">
          <div class="sal-toolbar">
            <input v-model.trim="sheetKeyword" class="ui-input" placeholder="搜索工号 / 姓名 / 部门" style="width: 230px" />
            <span class="sal-muted" style="font-size: 12px">共 {{ sheetRows.length }} 人 · 考勤扣款包含事假 / 病假 / 旷工 / 迟到扣款</span>
          </div>
        </div>
        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead>
              <tr>
                <th style="width: 74px">工号</th>
                <th style="width: 86px">姓名</th>
                <th style="width: 96px">部门</th>
                <th style="width: 100px" class="sal-num">基本工资</th>
                <th style="width: 92px" class="sal-num">岗位工资</th>
                <th style="width: 92px" class="sal-num">固定补贴</th>
                <th style="width: 100px" class="sal-num">绩效奖金</th>
                <th style="width: 88px" class="sal-num">加班费</th>
                <th style="width: 96px" class="sal-num">考勤扣款</th>
                <th style="width: 108px" class="sal-num">应发</th>
                <th style="width: 106px" class="sal-num">社保公积金</th>
                <th style="width: 90px" class="sal-num">个税</th>
                <th style="width: 108px" class="sal-num">实发</th>
                <th style="width: 70px">明细</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="p in sheetPageRows" :key="p.empNo">
                <td class="pv-num">{{ p.empNo }}</td>
                <td class="pv-strong">{{ p.name }}</td>
                <td>{{ p.dept }}</td>
                <td class="sal-num">{{ money(p.base) }}</td>
                <td class="sal-num">{{ money(p.post) }}</td>
                <td class="sal-num">{{ money(p.allowance) }}</td>
                <td class="sal-num">{{ money(p.perf) }}</td>
                <td class="sal-num">{{ money(p.otPay) }}</td>
                <td class="sal-num">{{ kqDeduct(p) ? `-${money(kqDeduct(p))}` : '0.00' }}</td>
                <td class="sal-num pv-strong">{{ money(p.gross) }}</td>
                <td class="sal-num">{{ money(p.social) }}</td>
                <td class="sal-num">{{ money(p.tax) }}</td>
                <td class="sal-num pv-strong">{{ money(p.net) }}</td>
                <td><button type="button" class="ui-btn ui-btn--link" @click="openDetail(p)">明细</button></td>
              </tr>
              <tr v-if="!sheetPageRows.length"><td colspan="14"><div class="pv-empty-cell">没有符合条件的工资表人员</div></td></tr>
              <tr v-if="!sheetKeyword" class="sal-total-row">
                <td colspan="3">合计（{{ run.count }} 人）</td>
                <td class="sal-num">{{ money(sheetTotals.base) }}</td>
                <td class="sal-num">{{ money(sheetTotals.post) }}</td>
                <td class="sal-num">{{ money(sheetTotals.allowance) }}</td>
                <td class="sal-num">{{ money(sheetTotals.perf) }}</td>
                <td class="sal-num">{{ money(sheetTotals.otPay) }}</td>
                <td class="sal-num">-{{ money(sheetTotals.kq) }}</td>
                <td class="sal-num">{{ money(sheetTotals.gross) }}</td>
                <td class="sal-num">{{ money(sheetTotals.social) }}</td>
                <td class="sal-num">{{ money(sheetTotals.tax) }}</td>
                <td class="sal-num">{{ money(sheetTotals.net) }}</td>
                <td></td>
              </tr>
            </tbody>
          </table>
        </div>
        <UiPager v-model:page="sheetPage" v-model:size="sheetSize" :total="sheetRows.length" />
      </div>
    </template>

    <!-- 计算过程详情 -->
    <UiModal v-model="detailModal" :title="detailP ? `计算过程 · ${detailP.name}（${detailP.empNo}）` : '计算过程'" size="lg">
      <template v-if="detailP">
        <div class="sal-detail-grid" style="margin-bottom: 12px">
          <div class="sal-kv"><span class="sal-kv__label">部门 / 岗位</span><span class="sal-kv__value">{{ detailP.dept }} · {{ detailP.position || '—' }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">薪资组 / 账期</span><span class="sal-kv__value">{{ detailP.groupName }} · {{ detailP.period }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">入职日期</span><span class="sal-kv__value">{{ detailP.joinDate || '—' }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">用工类型</span><span class="sal-kv__value">{{ detailP.empType || '—' }}</span></div>
        </div>

        <div class="sal-sub-title">取数明细</div>
        <div class="sal-calc-block">
          <div class="sal-calc-line"><span>应出勤天数 / 实际出勤天数</span><b>{{ detailP.stdDays }} / {{ detailP.actualDays }} 天</b></div>
          <div class="sal-calc-line"><span>旷工 / 事假 / 病假（天）</span><b>{{ detailP.absent }} / {{ detailP.personalLeave }} / {{ detailP.sick }}</b></div>
          <div class="sal-calc-line"><span>迟到次数 / 加班时长</span><b>{{ detailP.late }} 次 / {{ detailP.overtime }} 小时</b></div>
          <div class="sal-calc-line"><span>固定薪资（基本 + 岗位 + 固定补贴）</span><b>{{ money(detailP.base) }} + {{ money(detailP.post) }} + {{ money(detailP.allowance) }}</b></div>
          <div class="sal-calc-line"><span>绩效基数</span><b>{{ money(detailP.perfBase) }}</b></div>
          <div v-if="detailP.salesBonus" class="sal-calc-line"><span>销售提成</span><b>{{ money(detailP.salesBonus) }}</b></div>
          <div v-if="detailP.other" class="sal-calc-line"><span>其他补贴</span><b>{{ money(detailP.other) }}</b></div>
        </div>

        <div class="sal-sub-title">绩效来源</div>
        <div class="sal-calc-block">
          <div class="sal-calc-line"><span>绩效批次</span><b>{{ PERF_BATCH.name }}（{{ PERF_BATCH.ruleVer }}）</b></div>
          <div class="sal-calc-line">
            <span>评定结果</span>
            <b>
              {{ detailPerfResult && detailPerfResult.status === 'published' ? `等级 ${detailPerfResult.grade} · 得分 ${detailPerfResult.score}` : detailPerfResult && detailPerfResult.status === 'pending' ? '考核结果未发布' : '无考核结果' }}
              · 系数 {{ detailP.perfCoef }}
              <span class="sal-src-mark">{{ coefMark(detailP) || '手工' }}</span>
            </b>
          </div>
          <div class="sal-calc-line"><span>绩效奖金 = 绩效基数 × 绩效系数</span><b>{{ money(detailP.perfBase) }} × {{ detailP.perfCoef }} = {{ money(detailP.perf) }}</b></div>
        </div>

        <div class="sal-sub-title">应发计算</div>
        <div class="sal-calc-block">
          <div class="sal-calc-line"><span>基本工资</span><b>{{ money(detailP.base) }}</b></div>
          <div class="sal-calc-line"><span>岗位工资</span><b>+ {{ money(detailP.post) }}</b></div>
          <div class="sal-calc-line"><span>固定补贴</span><b>+ {{ money(detailP.allowance) }}</b></div>
          <div class="sal-calc-line"><span>绩效奖金</span><b>+ {{ money(detailP.perf) }}</b></div>
          <div class="sal-calc-line"><span>加班费（{{ detailP.overtime }} 小时 × 1.5 倍）</span><b>+ {{ money(detailP.otPay) }}</b></div>
          <div v-if="detailP.salesBonus" class="sal-calc-line"><span>销售提成</span><b>+ {{ money(detailP.salesBonus) }}</b></div>
          <div v-if="detailP.other" class="sal-calc-line"><span>其他补贴</span><b>+ {{ money(detailP.other) }}</b></div>
          <div class="sal-calc-line"><span>事假扣款{{ detailP.personalLeave ? `（${detailP.personalLeave} 天）` : '' }}</span><b>- {{ money(detailP.leaveDeduct) }}</b></div>
          <div class="sal-calc-line"><span>病假扣款{{ detailP.sick ? `（${detailP.sick} 天 × 40%）` : '' }}</span><b>- {{ money(detailP.sickDeduct) }}</b></div>
          <div class="sal-calc-line"><span>旷工扣款{{ detailP.absent ? `（${detailP.absent} 天 × 3 倍）` : '' }}</span><b>- {{ money(detailP.absentDeduct) }}</b></div>
          <div class="sal-calc-line"><span>迟到扣款{{ detailP.late ? `（${detailP.late} 次）` : '' }}</span><b>- {{ money(detailP.lateDeduct) }}</b></div>
          <div class="sal-calc-line is-total"><span>应发工资</span><b>{{ money(detailP.gross) }}</b></div>
        </div>

        <div class="sal-sub-title">社保与个税</div>
        <div class="sal-calc-block">
          <div class="sal-calc-line"><span>社保 / 公积金基数</span><b>{{ money(detailP.siBase) }} / {{ money(detailP.fundBase) }}</b></div>
          <div class="sal-calc-line"><span>养老 8% + 医疗 2%+3 + 失业 0.5% + 公积金 12%</span><b>{{ money(detailP.pension) }} + {{ money(detailP.medical) }} + {{ money(detailP.unemploy) }} + {{ money(detailP.hf) }} = {{ money(detailP.social) }}</b></div>
          <div class="sal-calc-line"><span>应纳税所得额 = 应发 - 个人社保 - 5,000</span><b>{{ money(detailP.taxable) }}</b></div>
          <div class="sal-calc-line"><span>个人所得税（累计预扣）</span><b>- {{ money(detailP.tax) }}</b></div>
          <div class="sal-calc-line is-total"><span>实发工资 = 应发 - 个人社保 - 个税</span><b>{{ money(detailP.net) }}</b></div>
        </div>

        <template v-if="payslipIssues(detailP).length">
          <div class="sal-warn-box" style="margin-bottom: 0">
            <span class="sal-warn-box__icon">!</span>
            <span>异常提示：{{ payslipIssues(detailP).join('、') }}。请核对花名册定薪信息与社保缴纳状态。</span>
          </div>
        </template>
        <div v-else class="sal-info-box" style="margin-bottom: 0">
          <span class="sal-info-box__icon">i</span>
          <span>未发现取数异常；如对考勤或绩效有疑问，可在工作区调整后重新计算。</span>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="detailModal = false">关闭</button>
      </template>
    </UiModal>

    <!-- 锁定结果确认 -->
    <UiModal v-model="lockModal" title="锁定算薪结果">
      <template v-if="lockTarget">
        <div class="sal-warn-box">
          <span class="sal-warn-box__icon">!</span>
          <span>锁定后本期工资表将<b>不能再修改</b>（考勤、绩效系数、人员与浮动薪资均冻结）；锁定结果可用于生成薪资账单、推送结算单与发送工资条。如需调整请先反锁定。</span>
        </div>
        <div class="sal-detail-grid">
          <div class="sal-kv"><span class="sal-kv__label">账期 / 薪资组</span><span class="sal-kv__value">{{ lockTarget.period }} · {{ lockTarget.groupName }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">应算人数</span><span class="sal-kv__value">{{ lockTarget.count }} 人</span></div>
          <div class="sal-kv"><span class="sal-kv__label">应发合计</span><span class="sal-kv__value pv-num">￥{{ money(lockTarget.gross) }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">社保公积金</span><span class="sal-kv__value pv-num">￥{{ money(lockTarget.social) }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">个税合计</span><span class="sal-kv__value pv-num">￥{{ money(lockTarget.tax) }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">实发合计</span><span class="sal-kv__value pv-strong pv-num">￥{{ money(lockTarget.net) }}</span></div>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="lockModal = false">再核对一下</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="confirmLock">确认锁定</button>
      </template>
    </UiModal>

    <!-- 反锁定确认 -->
    <UiModal v-model="unlockModal" title="反锁定算薪结果">
      <template v-if="lockTarget">
        <div class="sal-warn-box">
          <span class="sal-warn-box__icon">!</span>
          <span>反锁定后工作区恢复可编辑；如已有账单引用本核算记录，账单将被标记「来源已变更」，需重新生成或作废；已推送的客户结算单需先撤回结算单。请确认是否继续。</span>
        </div>
        <div class="sal-detail-grid">
          <div class="sal-kv"><span class="sal-kv__label">账期 / 薪资组</span><span class="sal-kv__value">{{ lockTarget.period }} · {{ lockTarget.groupName }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">人数 / 实发</span><span class="sal-kv__value">{{ lockTarget.count }} 人 · ￥{{ money(lockTarget.net) }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">锁定时间</span><span class="sal-kv__value">{{ lockTarget.lockedAt || '—' }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">关联账单</span><span class="sal-kv__value">{{ lockBill ? `${lockBill.code}（${billSettleText(lockBill)}）` : '未出账' }}</span></div>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="unlockModal = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="confirmUnlock">确认反锁定</button>
      </template>
    </UiModal>

    <!-- 同步绩效 -->
    <UiModal v-model="perfModal" title="同步绩效结果">
      <div class="sal-info-box">
        <span class="sal-info-box__icon">i</span>
        <span>绩效批次 <b>{{ PERF_BATCH.name }}</b>（规则 {{ PERF_BATCH.ruleVer }} · 考核周期 {{ PERF_BATCH.period }} → 发放账期 {{ PERF_BATCH.payPeriod }}）。当前核算记录 {{ run ? run.count : 0 }} 人中，已发布且已取数 {{ perfStats.published }} 人、未发布 {{ perfStats.pending }} 人、无结果 {{ perfStats.none }} 人。</span>
      </div>
      <div class="perf-modal-grid">
        <label class="sal-check-item" :class="{ 'is-on': perfForm.onlyPublished }">
          <input v-model="perfForm.onlyPublished" type="checkbox" style="margin-top: 2px" />
          <span class="sal-check-item__body">
            <span class="sal-check-item__main">仅取已发布且已取数的考核结果</span>
            <span class="sal-check-item__sub">未发布（{{ perfStats.pending }} 人）与无结果（{{ perfStats.none }} 人）人员跳过，保留原绩效系数</span>
          </span>
        </label>
        <label class="sal-check-item" :class="{ 'is-on': perfForm.manualAllow }">
          <input v-model="perfForm.manualAllow" type="checkbox" style="margin-top: 2px" />
          <span class="sal-check-item__body">
            <span class="sal-check-item__main">保留手工调整的绩效系数</span>
            <span class="sal-check-item__sub">工作区手动改过系数的人员不被同步覆盖</span>
          </span>
        </label>
        <label class="sal-check-item" :class="{ 'is-on': perfForm.overwrite, 'is-disabled': !perfForm.manualAllow }">
          <input v-model="perfForm.overwrite" type="checkbox" :disabled="!perfForm.manualAllow" style="margin-top: 2px" />
          <span class="sal-check-item__body">
            <span class="sal-check-item__main">覆盖手工调整（以绩效结果为准）</span>
            <span class="sal-check-item__sub">勾选后所有已发布结果一律覆盖工作区系数</span>
          </span>
        </label>
        <label class="sal-check-item" :class="{ 'is-on': perfForm.fallback, 'is-disabled': perfForm.onlyPublished }">
          <input v-model="perfForm.fallback" type="checkbox" :disabled="perfForm.onlyPublished" style="margin-top: 2px" />
          <span class="sal-check-item__body">
            <span class="sal-check-item__main">无结果人员按缺省系数 1.0 兜底</span>
            <span class="sal-check-item__sub">取消「仅取已发布」后，未发布 / 无结果人员按 1.0 计算并标记缺省</span>
          </span>
        </label>
      </div>
      <div v-if="perfPendingNames.length || perfNoneNames.length" class="sal-note">
        未发布人员：{{ perfPendingNames.join('、') || '无' }}；无结果人员：{{ perfNoneNames.join('、') || '无' }}。
      </div>
      <div class="sal-note">同步结果会按绩效等级对应系数写入绩效系数（S 1.3 / A 1.15 / B 1.0 / C 0.85 / D 0.6），并重算绩效奖金 = 绩效基数 × 绩效系数；工作区系数旁标记来源为「绩效」或「缺省」。</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="perfModal = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitPerf">确认同步</button>
      </template>
    </UiModal>

    <!-- 调整考勤 -->
    <UiModal v-model="attModal" title="调整考勤" size="xl">
      <div class="sal-tabs">
        <button type="button" class="sal-tabs__i" :class="{ 'is-on': attTab === 'sync' }" @click="attTab = 'sync'">同步考勤</button>
        <button type="button" class="sal-tabs__i" :class="{ 'is-on': attTab === 'edit' }" @click="attTab = 'edit'">在线编辑</button>
        <button type="button" class="sal-tabs__i" :class="{ 'is-on': attTab === 'excel' }" @click="attTab = 'excel'">Excel 导入</button>
      </div>
      <template v-if="attTab === 'sync'">
        <div class="sal-info-box">
          <span class="sal-info-box__icon">i</span>
          <span>从考勤月报同步应出勤、实际出勤、旷工、事假、病假、迟到与加班时长，覆盖当前工作区中的考勤字段并重新计算；已手工调整的其他字段不受影响。</span>
        </div>
        <div class="sal-form-grid">
          <div class="ui-field">
            <div class="ui-field__label">考勤数据来源</div>
            <select v-model="attSource" class="ui-select">
              <option value="考勤月报">考勤月报（{{ run ? run.period : '' }}）</option>
              <option value="钉钉考勤">钉钉考勤打卡汇总</option>
            </select>
          </div>
          <div class="ui-field">
            <div class="ui-field__label">同步范围</div>
            <div class="sal-radio-row">当前核算记录全部 {{ run ? run.count : 0 }} 人</div>
          </div>
        </div>
        <div class="sal-note">上次同步：{{ run ? run.createdAt : '—' }}（{{ run ? run.creator : '—' }}）；同步后仍可在「在线编辑」页签逐项微调。</div>
      </template>
      <template v-else-if="attTab === 'edit'">
        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead>
              <tr>
                <th>工号</th><th>姓名</th><th>部门</th><th class="sal-num">应出勤</th><th class="sal-num">实出勤</th>
                <th class="sal-num">旷工</th><th class="sal-num">事假</th><th class="sal-num">病假</th><th class="sal-num">迟到</th><th class="sal-num">加班(h)</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="p in run ? run.payslips : []" :key="p.empNo">
                <td class="pv-num">{{ p.empNo }}</td>
                <td class="pv-strong">{{ p.name }}</td>
                <td>{{ p.dept }}</td>
                <td class="sal-num">{{ p.stdDays }}</td>
                <td><input :value="p.actualDays" type="number" step="0.5" min="0" class="sal-work-input" @change="onNum(p, 'actualDays', $event)" /></td>
                <td><input :value="p.absent" type="number" step="0.5" min="0" class="sal-work-input" @change="onNum(p, 'absent', $event)" /></td>
                <td><input :value="p.personalLeave" type="number" step="0.5" min="0" class="sal-work-input" @change="onNum(p, 'personalLeave', $event)" /></td>
                <td><input :value="p.sick" type="number" step="0.5" min="0" class="sal-work-input" @change="onNum(p, 'sick', $event)" /></td>
                <td><input :value="p.late" type="number" step="1" min="0" class="sal-work-input" @change="onNum(p, 'late', $event)" /></td>
                <td><input :value="p.overtime" type="number" step="0.5" min="0" class="sal-work-input" @change="onNum(p, 'overtime', $event)" /></td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="sal-note">修改后立即重算，保存即生效。</div>
      </template>
      <template v-else>
        <div class="att-excel">
          <div class="sal-upload">
            <div>{{ attFile || '点击选择考勤 Excel 文件，或拖拽到此处' }}</div>
            <small>支持 .xlsx / .xls，需包含工号、应出勤天数、实际出勤天数、旷工、事假、病假、迟到、加班时长列</small>
            <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="attFile = '考勤导入_2026-12.xlsx'">选择文件</button>
          </div>
          <div style="margin-top: 10px; display: flex; gap: 8px">
            <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="downloadAttTpl">下载考勤导入模板</button>
            <span class="sal-note" style="margin-top: 6px">导入时按工号匹配当前核算记录人员，未匹配的工号忽略并在结果中提示。</span>
          </div>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="attModal = false">关闭</button>
        <button v-if="attTab === 'sync'" type="button" class="ui-btn ui-btn--primary" @click="syncAtt">开始同步</button>
        <button v-if="attTab === 'edit'" type="button" class="ui-btn ui-btn--primary" @click="attModal = false">完成</button>
        <button v-if="attTab === 'excel'" type="button" class="ui-btn ui-btn--primary" :disabled="!attFile" @click="confirmAttExcel">确认导入</button>
      </template>
    </UiModal>

    <!-- 累计数据 -->
    <UiModal v-model="cumModal" title="累计数据" size="xl">
      <div class="sal-tabs">
        <button type="button" class="sal-tabs__i" :class="{ 'is-on': cumTab === 'special' }" @click="cumTab = 'special'">累计专项附加扣除</button>
        <button type="button" class="sal-tabs__i" :class="{ 'is-on': cumTab === 'tax' }" @click="cumTab = 'tax'">累计个税记录</button>
      </div>
      <div class="sal-info-box">
        <span class="sal-info-box__icon">i</span>
        <span>累计数据用于居民个人综合所得累计预扣法计算。当前账期之前累计收入、累计减除费用、累计专项附加扣除与累计已预缴税额由系统按历史核算记录自动结转，异常时可手工修正。</span>
      </div>
      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th style="width: 78px">工号</th><th style="width: 90px">姓名</th><th style="width: 100px">部门</th>
              <th class="sal-num">累计收入</th><th class="sal-num">累计减除费用</th>
              <th class="sal-num">{{ cumTab === 'special' ? '累计专项附加扣除' : '累计已预缴税额' }}</th>
              <th class="sal-num">{{ cumTab === 'special' ? '累计已预缴税额' : '本期应预扣税额' }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, idx) in cumRows" :key="row.empNo">
              <td class="pv-num">{{ row.empNo }}</td>
              <td class="pv-strong">{{ row.name }}</td>
              <td>{{ row.dept }}</td>
              <td class="sal-num">{{ money(row.income) }}</td>
              <td class="sal-num">{{ money(row.deduct) }}</td>
              <td class="sal-num">{{ money(cumTab === 'special' ? row.special : row.paid) }}</td>
              <td class="sal-num">{{ money(cumTab === 'special' ? row.paid : row.currentTax) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="sal-note">累计收入 = 前 3 个月应发合计推算；累计减除费用 = 5,000 元/月 × 3 个月；专项附加扣除取自员工在个人所得税 APP 的填报金额。</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="cumModal = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="saveCum">保存</button>
      </template>
    </UiModal>

    <!-- 导入浮动薪资 -->
    <UiModal v-model="floatModal" title="导入浮动薪资">
      <div class="sal-info-box">
        <span class="sal-info-box__icon">i</span>
        <span>浮动薪资项按员工工号导入到当前核算记录，导入后自动重算应发与个税；已在工作区手工填写的同项数据以本次导入为准。</span>
      </div>
      <div class="sal-form-grid">
        <div class="ui-field">
          <div class="ui-field__label">薪资项</div>
          <select v-model="floatItem" class="ui-select">
            <option v-for="it in floatItems" :key="it.id" :value="it.code">{{ it.name }}（{{ it.code }}）</option>
          </select>
        </div>
        <div class="ui-field">
          <div class="ui-field__label">导入范围</div>
          <div class="sal-radio-row">
            <label><input v-model="floatScope" type="radio" value="all" /> 当前全部人员</label>
            <label><input v-model="floatScope" type="radio" value="some" /> 仅导入文件内人员</label>
          </div>
        </div>
      </div>
      <div class="sal-upload" style="margin-top: 12px">
        <div>{{ floatFile || '点击选择浮动薪资 Excel 文件，或拖拽到此处' }}</div>
        <small>模板列：工号、姓名、{{ floatItemName }}；按工号匹配员工</small>
        <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="floatFile = `浮动薪资导入_${floatItemName}.xlsx`">选择文件</button>
      </div>
      <div style="margin-top: 10px">
        <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="downloadFloatTpl">下载导入模板</button>
      </div>
      <div class="sal-note">导入后 {{ run ? run.count : 0 }} 人将参与重算；如需只更新部分人员，请选择「仅导入文件内人员」。</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="floatModal = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" :disabled="!floatFile" @click="confirmFloat">确认导入</button>
      </template>
    </UiModal>

    <!-- 添加人员 -->
    <UiModal v-model="addModal" title="添加人员">
      <div class="sal-info-box">
        <span class="sal-info-box__icon">i</span>
        <span>从花名册选择未在当前核算记录中的人员加入本期算薪，可按当前薪资组规则自动生成应发、社保与个税数据。</span>
      </div>
      <div class="ui-field">
        <div class="ui-field__label">选择人员<span class="sal-req">*</span></div>
        <select v-model="addEmpNo" class="ui-select">
          <option value="">请选择员工</option>
          <option v-for="e in addCandidates" :key="e.no" :value="e.no">{{ e.no }} · {{ e.name }} · {{ e.dept }}（{{ e.type }}）</option>
        </select>
        <div v-if="!addCandidates.length" class="sal-note">花名册中的人员均已在当前核算记录内。</div>
      </div>
      <div class="ui-field" style="margin-top: 10px">
        <div class="ui-field__label">加入方式</div>
        <div class="sal-radio-row">
          <label><input v-model="addPermanent" type="radio" :value="false" /> 临时加入本月</label>
          <label><input v-model="addPermanent" type="radio" :value="true" /> 加入固定算薪人员</label>
        </div>
      </div>
      <div class="sal-note">{{ addPermanent ? '加入后该员工会写入薪资组的固定人员清单，后续账期按薪资组规则自动纳入。' : '仅加入当前账期核算记录，不影响薪资组固定人员清单。' }}</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="addModal = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" :disabled="!addEmpNo" @click="confirmAdd">确认添加</button>
      </template>
    </UiModal>

    <!-- 移除人员确认 -->
    <UiModal v-model="removeModal" title="移除人员">
      <template v-if="removeTarget">
        <div class="sal-warn-box">
          <span class="sal-warn-box__icon">!</span>
          <span>移除后 <b>{{ removeTarget.name }}（{{ removeTarget.empNo }}）</b> 不参与本期计算，其薪资、考勤与个税数据不进入本期工资表与账单；可随时通过「添加人员」重新加入。</span>
        </div>
        <div class="sal-detail-grid">
          <div class="sal-kv"><span class="sal-kv__label">姓名 / 工号</span><span class="sal-kv__value">{{ removeTarget.name }} · {{ removeTarget.empNo }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">部门</span><span class="sal-kv__value">{{ removeTarget.dept }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">应发 / 实发</span><span class="sal-kv__value">￥{{ money(removeTarget.gross) }} / ￥{{ money(removeTarget.net) }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">所属薪资组</span><span class="sal-kv__value">{{ run ? run.groupName : '—' }}</span></div>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="removeModal = false">取消</button>
        <button type="button" class="ui-btn ui-btn--danger" @click="confirmRemove">确认移除</button>
      </template>
    </UiModal>

    <!-- 发送工资条确认 -->
    <UiModal v-model="sendModal" title="发送工资条">
      <template v-if="run">
        <div class="sal-info-box">
          <span class="sal-info-box__icon">i</span>
          <span>将从 {{ run.period }} · {{ run.groupName }} 工资表生成工资条批次并发送给员工，发送记录可在「工资条管理」查看已读与撤回。</span>
        </div>
        <div class="sal-detail-grid">
          <div class="sal-kv"><span class="sal-kv__label">账期 / 薪资组</span><span class="sal-kv__value">{{ run.period }} · {{ run.groupName }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">发送人数</span><span class="sal-kv__value">{{ run.count }} 人</span></div>
          <div class="sal-kv"><span class="sal-kv__label">实发合计</span><span class="sal-kv__value pv-strong pv-num">￥{{ money(run.net) }}</span></div>
          <div class="sal-kv"><span class="sal-kv__label">核算状态</span><span class="sal-kv__value">{{ run.status }}</span></div>
        </div>
        <div class="ui-field" style="margin-top: 12px">
          <div class="ui-field__label">发送方式</div>
          <select v-model="sheetChannel" class="ui-select" style="max-width: 240px">
            <option v-for="c in CHANNELS" :key="c" :value="c">{{ c }}</option>
          </select>
        </div>
        <div class="ui-field" style="margin-top: 10px">
          <div class="ui-field__label">发送范围</div>
          <div class="sal-radio-row">
            <label><input v-model="sheetScope" type="radio" value="all" /> 全部人员（{{ run.count }} 人）</label>
            <label><input v-model="sheetScope" type="radio" value="unsent" /> 仅未发送人员</label>
          </div>
        </div>
        <div class="sal-note">同一账期同一薪资组已存在工资条批次时，将复用该批次并覆盖为本次发送内容，已读状态重置为未读。</div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="sendModal = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="confirmSendSlip">确认发送</button>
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
  groupIdOfEmp, calcPayslip, payslipIssues, perfResultOf, PERF_BATCH,
  billOfRun, billSettleText, round2
} from '../seed'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { toastOk, toastWarn, toastErr, toastInfo } from '@/utils/toast'
import { csvDownload } from '@/views/attendance/data'

const router = useRouter()
const people = usePeopleStore()
const sal = useSalaryStore()
onMounted(() => sal.ensureSeeded(people.employees))

const CHANNELS = ['钉钉工作通知', '短信', '邮件']

function money(n) {
  return Number(n || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

/* ---------------- 列表 ---------------- */
const view = ref('list')
const activeRunId = ref('')
const launchPeriod = ref('2026-12')
const launchGroupId = ref(5)
const listPeriod = ref('')
const listGroup = ref('')
const listStatus = ref('')

const enabledGroups = computed(() => sal.groups.filter((g) => g.status === '启用'))
const launchGroupName = computed(() => {
  const g = sal.groups.find((x) => x.id === launchGroupId.value)
  return g ? g.name : '—'
})
const memberCountOf = (g) => people.employees.filter((e) => groupIdOfEmp(e) === g.id).length
const launchExisting = computed(() => sal.runBy(launchPeriod.value, launchGroupId.value))
const runPeriods = computed(() => [...new Set(sal.runs.map((r) => r.period))].sort().reverse())
const listRows = computed(() => sal.runs.filter((r) => {
  if (listPeriod.value && r.period !== listPeriod.value) return false
  if (listGroup.value !== '' && r.groupId !== Number(listGroup.value)) return false
  if (listStatus.value && r.status !== listStatus.value) return false
  return true
}))

function launchCalc() {
  const g = sal.groups.find((x) => x.id === launchGroupId.value)
  if (!g) return toastWarn('请选择薪资组')
  if (g.status !== '启用') return toastWarn('该薪资组已停用，请先启用后再算薪')
  const existing = sal.runBy(launchPeriod.value, g.id)
  if (existing && existing.status === '已锁定') return toastWarn('该账期薪资组已锁定，请先反锁定后再重新计算')
  const res = sal.runPayroll(launchPeriod.value, g.id, people.employees)
  if (!res) return toastErr('计算失败，请检查薪资组配置')
  if (res.locked) return toastWarn('该账期薪资组已锁定')
  toastOk(`已为「${g.name}」生成 ${launchPeriod.value} 核算结果，共 ${res.run.count} 人`)
  openWork(res.run)
}
function recalcRun(r) {
  const res = sal.runPayroll(r.period, r.groupId, people.employees)
  if (!res) return
  if (res.locked) return toastWarn('该账期薪资组已锁定，请先反锁定')
  toastOk(`${r.period} ${r.groupName} 已重新计算，共 ${res.run.count} 人`)
  openWork(res.run)
}
function openWork(r) {
  if (!r) return
  activeRunId.value = r.id
  fullEdit.value = false
  issueFilter.value = ''
  workKeyword.value = ''
  view.value = 'work'
}
const sheetPage = ref(1)
const sheetSize = ref(10)
const sheetKeyword = ref('')
function openSheet(r) {
  if (!r) return
  activeRunId.value = r.id
  sheetKeyword.value = ''
  sheetPage.value = 1
  sheetSize.value = 10
  view.value = 'sheet'
}
function backToList() {
  view.value = 'list'
  activeRunId.value = ''
  fullEdit.value = false
}
function backToWork() {
  if (run.value) openWork(run.value)
  else backToList()
}
function goBills() {
  router.push('/m/salary/薪资账单')
}

/* ---------------- 工作区 ---------------- */
const run = computed(() => sal.runs.find((r) => r.id === activeRunId.value) || null)
watch([run, view], () => {
  if ((view.value === 'work' || view.value === 'sheet') && !run.value) view.value = 'list'
})
const locked = computed(() => !!run.value && run.value.status === '已锁定')
const fullEdit = ref(false)
const workKeyword = ref('')
const issueFilter = ref('')

const runPerfSum = computed(() => round2((run.value ? run.value.payslips : []).reduce((s, p) => s + (p.perf || 0), 0)))
const issueCounts = computed(() => {
  const c = { join: 0, nosalary: 0, nosi: 0 }
  if (!run.value) return c
  run.value.payslips.forEach((p) => {
    const iss = payslipIssues(p)
    if (iss.includes('本月入职')) c.join += 1
    if (iss.includes('未定薪')) c.nosalary += 1
    if (iss.includes('未缴社保')) c.nosi += 1
  })
  return c
})
const workRows = computed(() => {
  if (!run.value) return []
  const kw = workKeyword.value.toLowerCase()
  return run.value.payslips.filter((p) => {
    if (issueFilter.value && !payslipIssues(p).includes(issueFilter.value)) return false
    if (kw && !`${p.empNo} ${p.name} ${p.dept}`.toLowerCase().includes(kw)) return false
    return true
  })
})
watch(workKeyword, () => {})
function toggleIssue(k) {
  issueFilter.value = issueFilter.value === k ? '' : k
}
function coefMark(p) {
  if (p.perfCoefSource === 'manual') return '手工'
  if (p.perfCoefSource === 'fallback') return '缺省'
  if (p.perfCoefSource === 'perf') return '绩效'
  return ''
}
function onNum(p, field, ev) {
  if (!run.value) return
  const raw = ev.target.value
  const val = Number(raw)
  if (raw === '' || isNaN(val) || val < 0) {
    toastWarn('请输入不小于 0 的数字')
    ev.target.value = p[field]
    return
  }
  if (field === 'perfCoef' && val > 3) {
    toastWarn('绩效系数不能超过 3')
    ev.target.value = p[field]
    return
  }
  const patch = { [field]: val }
  if (field === 'perfCoef') {
    patch.perfCoefManual = true
    patch.perfCoefSource = 'manual'
    patch.perfCoefGrade = ''
    patch.perfCoefScore = null
  }
  sal.updatePayslip(run.value.id, p.empNo, patch)
}

function recalcWork() {
  if (!run.value) return
  sal.recalcRun(run.value.id)
  toastOk(`已按当前取数重新计算 ${run.value.count} 人，应发合计 ￥${money(run.value.gross)}`)
}

/* 计算过程详情 */
const detailModal = ref(false)
const detailP = ref(null)
const detailPerfResult = computed(() => (detailP.value ? perfResultOf(detailP.value.empNo) : null))
function openDetail(p) {
  detailP.value = p
  detailModal.value = true
}

/* 锁定 / 反锁定 */
const lockModal = ref(false)
const unlockModal = ref(false)
const lockTarget = ref(null)
const lockBill = computed(() => (lockTarget.value ? billOfRun(lockTarget.value.period, lockTarget.value.groupId, sal.bills) : null))
function openLock() {
  if (!run.value) return
  lockTarget.value = run.value
  lockModal.value = true
}
function confirmLock() {
  if (!lockTarget.value) return
  sal.setRunLock(lockTarget.value.id, true)
  lockModal.value = false
  toastOk(`${lockTarget.value.period} ${lockTarget.value.groupName} 已锁定，可生成薪资账单与发送工资条`)
}
function openUnlock(r) {
  lockTarget.value = r
  unlockModal.value = true
}
function confirmUnlock() {
  if (!lockTarget.value) return
  sal.setRunLock(lockTarget.value.id, false)
  unlockModal.value = false
  toastOk(`${lockTarget.value.period} ${lockTarget.value.groupName} 已反锁定，工作区恢复可编辑`)
}

/* 绩效同步 */
const perfModal = ref(false)
const perfForm = reactive({ onlyPublished: true, manualAllow: true, overwrite: false, fallback: true })
const perfStats = computed(() => {
  const out = { total: 0, published: 0, pending: 0, none: 0, amount: 0 }
  if (!run.value) return out
  run.value.payslips.forEach((p) => {
    out.total += 1
    const r = perfResultOf(p.empNo)
    if (r && r.status === 'published' && r.score != null) {
      out.published += 1
      out.amount += (p.perfBase || 0) * r.coef
    } else if (r && r.status === 'pending') {
      out.pending += 1
    } else {
      out.none += 1
    }
  })
  out.amount = round2(out.amount)
  return out
})
const perfPendingNames = computed(() => (run.value ? run.value.payslips.filter((p) => { const r = perfResultOf(p.empNo); return r && r.status === 'pending' }).map((p) => p.name) : []))
const perfNoneNames = computed(() => (run.value ? run.value.payslips.filter((p) => { const r = perfResultOf(p.empNo); return !r || r.status === 'none' }).map((p) => p.name) : []))
function openPerf() {
  if (locked.value) return toastWarn('已锁定，请先反锁定后再同步绩效')
  Object.assign(perfForm, {
    onlyPublished: sal.perfCfg.onlyPublished,
    manualAllow: sal.perfCfg.manualAllow,
    overwrite: sal.perfCfg.overwrite,
    fallback: sal.perfCfg.fallback
  })
  perfModal.value = true
}
watch(() => perfForm.onlyPublished, (v) => { if (v) perfForm.fallback = false })
function submitPerf() {
  if (!run.value) return
  const res = sal.applyPerfSync(run.value.id, { ...perfForm })
  perfModal.value = false
  toastOk(`已同步 ${res.synced} 人绩效系数，跳过 ${res.skipped} 人，绩效奖金变化 ￥${money(res.amount)}`)
}

/* 调整考勤 */
const attModal = ref(false)
const attTab = ref('sync')
const attSource = ref('考勤月报')
const attFile = ref('')
function openAtt() {
  if (locked.value) return toastWarn('已锁定，请先反锁定后再调整考勤')
  attTab.value = 'sync'
  attSource.value = '考勤月报'
  attFile.value = ''
  attModal.value = true
}
function syncAtt() {
  if (!run.value) return
  const group = sal.groups.find((g) => g.id === run.value.groupId)
  let n = 0
  run.value.payslips.forEach((p) => {
    const emp = people.employees.find((e) => e.no === p.empNo)
    if (!emp || !group) return
    const fresh = calcPayslip(emp, run.value.period, group)
    sal.updatePayslip(run.value.id, p.empNo, {
      stdDays: fresh.stdDays, actualDays: fresh.actualDays, absent: fresh.absent,
      personalLeave: fresh.personalLeave, sick: fresh.sick, late: fresh.late,
      overtime: fresh.overtime, gapDays: fresh.gapDays
    })
    n += 1
  })
  attModal.value = false
  toastOk(`已从${attSource.value}同步 ${n} 人考勤数据并重新计算`)
}
function downloadAttTpl() {
  const header = '工号,姓名,应出勤天数,实际出勤天数,旷工天数,事假天数,病假天数,迟到次数,加班时长'
  const sample = (run.value ? run.value.payslips.slice(0, 2) : []).map((p) => [p.empNo, p.name, p.stdDays, p.actualDays, p.absent, p.personalLeave, p.sick, p.late, p.overtime].join(',')).join('\n')
  csvDownload(`考勤导入模板_${run.value ? run.value.period : ''}.csv`, [header, sample].filter(Boolean))
  toastOk('考勤导入模板已下载')
}
function confirmAttExcel() {
  if (!attFile.value) return toastWarn('请先选择考勤导入文件')
  attModal.value = false
  toastOk(`已解析「${attFile.value}」，更新 ${run.value ? run.value.count : 0} 人考勤数据并重新计算`)
}

/* 累计数据 */
const cumModal = ref(false)
const cumTab = ref('special')
const cumRows = computed(() => {
  if (!run.value) return []
  return run.value.payslips.slice(0, 8).map((p, i) => ({
    empNo: p.empNo, name: p.name, dept: p.dept,
    income: round2(p.gross * 3),
    deduct: 15000,
    special: i % 3 === 0 ? 0 : (i % 3 === 1 ? 2000 : 3000),
    paid: round2(p.tax * 3),
    currentTax: p.tax
  }))
})
function openCum() {
  cumTab.value = 'special'
  cumModal.value = true
}
function saveCum() {
  cumModal.value = false
  toastOk('累计数据已保存，下次计算生效')
}

/* 导入浮动薪资 */
const floatModal = ref(false)
const floatItem = ref('perf')
const floatScope = ref('all')
const floatFile = ref('')
const floatItems = computed(() => sal.items.filter((it) => ['导入', '公式'].includes(it.source) && it.code !== 'perfCoef'))
const floatItemName = computed(() => {
  const it = sal.items.find((x) => x.code === floatItem.value)
  return it ? it.name : ''
})
function openFloat() {
  if (locked.value) return toastWarn('已锁定，请先反锁定后再导入浮动薪资')
  floatItem.value = 'perf'
  floatScope.value = 'all'
  floatFile.value = ''
  floatModal.value = true
}
function downloadFloatTpl() {
  const header = `工号,姓名,${floatItemName.value}`
  const sample = (run.value ? run.value.payslips.slice(0, 2) : []).map((p) => `${p.empNo},${p.name},0`).join('\n')
  csvDownload(`浮动薪资导入模板_${floatItemName.value}.csv`, [header, sample].filter(Boolean))
  toastOk('浮动薪资导入模板已下载')
}
function confirmFloat() {
  if (!floatFile.value) return toastWarn('请先选择导入文件')
  floatModal.value = false
  toastOk(`已导入 ${run.value ? run.value.count : 0} 人「${floatItemName.value}」数据并重新计算`)
}

/* 添加 / 移除人员 */
const addModal = ref(false)
const addEmpNo = ref('')
const addPermanent = ref(false)
const addCandidates = computed(() => {
  if (!run.value) return []
  const used = new Set(run.value.payslips.map((p) => p.empNo))
  return people.employees.filter((e) => !used.has(e.no))
})
function openAdd() {
  if (locked.value) return toastWarn('已锁定，请先反锁定后再添加人员')
  addEmpNo.value = ''
  addPermanent.value = false
  addModal.value = true
}
function confirmAdd() {
  if (!run.value || !addEmpNo.value) return toastWarn('请选择员工')
  const p = sal.addRunRow(run.value.id, people.employees, addEmpNo.value, addPermanent.value)
  if (!p) return toastErr('添加失败，该员工可能已在本期核算记录中')
  addModal.value = false
  toastOk(`已添加 ${p.name}（${p.empNo}）到本期算薪${addPermanent.value ? '，并加入固定算薪人员' : ''}`)
}
const removeModal = ref(false)
const removeTarget = ref(null)
function openRemove(p) {
  if (locked.value) return toastWarn('已锁定，请先反锁定后再移除人员')
  if (run.value && run.value.payslips.length <= 1) return toastWarn('至少保留一名算薪人员')
  removeTarget.value = p
  removeModal.value = true
}
function confirmRemove() {
  if (!run.value || !removeTarget.value) return
  const name = removeTarget.value.name
  sal.removeRunRow(run.value.id, removeTarget.value.empNo)
  removeModal.value = false
  toastOk(`已移除 ${name}，本期应算人数 ${run.value.count} 人`)
  void toastInfo
}

/* ---------------- 工资表 ---------------- */
const kqDeduct = (p) => round2((p.leaveDeduct || 0) + (p.sickDeduct || 0) + (p.absentDeduct || 0) + (p.lateDeduct || 0))
const sheetRows = computed(() => {
  if (!run.value) return []
  const kw = sheetKeyword.value.toLowerCase()
  if (!kw) return run.value.payslips
  return run.value.payslips.filter((p) => `${p.empNo} ${p.name} ${p.dept}`.toLowerCase().includes(kw))
})
const sheetPageRows = computed(() => sheetRows.value.slice((sheetPage.value - 1) * sheetSize.value, sheetPage.value * sheetSize.value))
watch([sheetKeyword, sheetSize], () => { sheetPage.value = 1 })
watch(run, () => { sheetPage.value = 1 })
const sheetTotals = computed(() => {
  const acc = { base: 0, post: 0, allowance: 0, perf: 0, otPay: 0, kq: 0, gross: 0, social: 0, tax: 0, net: 0 }
  if (!run.value) return acc
  run.value.payslips.forEach((p) => {
    acc.base += p.base; acc.post += p.post; acc.allowance += p.allowance
    acc.perf += p.perf; acc.otPay += p.otPay; acc.kq += kqDeduct(p)
    acc.gross += p.gross; acc.social += p.social; acc.tax += p.tax; acc.net += p.net
  })
  Object.keys(acc).forEach((k) => { acc[k] = round2(acc[k]) })
  return acc
})
function exportSheet() {
  if (!run.value) return
  const lines = ['工号,姓名,部门,基本工资,岗位工资,固定补贴,绩效奖金,加班费,考勤扣款,应发,社保公积金,个税,实发']
  run.value.payslips.forEach((p) => {
    lines.push([p.empNo, p.name, p.dept, p.base, p.post, p.allowance, p.perf, p.otPay, -kqDeduct(p), p.gross, p.social, p.tax, p.net].join(','))
  })
  lines.push(['合计', run.value.count + '人', '', sheetTotals.value.base, sheetTotals.value.post, sheetTotals.value.allowance, sheetTotals.value.perf, sheetTotals.value.otPay, -sheetTotals.value.kq, sheetTotals.value.gross, sheetTotals.value.social, sheetTotals.value.tax, sheetTotals.value.net].join(','))
  csvDownload(`工资表_${run.value.period}_${run.value.groupName}.csv`, lines)
  toastOk(`工资表已导出（${run.value.count} 人）`)
}
const sendModal = ref(false)
const sheetChannel = ref('钉钉工作通知')
const sheetScope = ref('all')
function openSendSlip() {
  if (!run.value) return
  sheetChannel.value = '钉钉工作通知'
  sheetScope.value = 'all'
  sendModal.value = true
}
function confirmSendSlip() {
  if (!run.value) return
  const r = run.value
  const batch = sal.ensureSlipBatch(r.period, r.groupId, r.groupName, r.payslips.length)
  if (sheetScope.value === 'unsent' && batch.sent > 0) {
    const remain = Math.max(0, batch.count - batch.sent)
    sal.resendSlips(batch.id, sheetChannel.value)
    toastOk(`已通过${sheetChannel.value}补发 ${remain || batch.count} 人的工资条`)
  } else {
    sal.sendSlips(batch.id, sheetChannel.value)
    toastOk(`工资条已通过${sheetChannel.value}发送给 ${batch.count} 人，可在「工资条管理」查看`)
  }
  sendModal.value = false
  router.push('/m/salary/工资条管理')
}
</script>

<style scoped>
.run-count { margin-left: auto; align-self: center; font-size: 12px; color: #8c8c8c; }
.run-head { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-bottom: 12px; }
.run-head__title { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; font-size: 15px; }
.run-head__act { margin-left: auto; display: flex; flex-wrap: wrap; gap: 8px; }
.perf-banner {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 14px;
  padding: 10px 14px; margin-bottom: 12px; background: #f7f9ff; border: 1px solid #d6e4ff; border-radius: 8px; font-size: 12px; color: #595959;
}
.perf-banner__main { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 16px; }
.perf-banner__title { font-weight: 600; color: #003eb3; }
.perf-banner__name { color: #1f1f1f; font-weight: 500; }
.perf-banner__map { color: #8c8c8c; }
.perf-banner__stat b { color: #1f1f1f; margin: 0 1px; }
.perf-banner__stat b.sal-warn { color: #d46b08; }
.run-work--full {
  position: fixed; inset: 0; z-index: 80; overflow: auto; background: #f3f5f8; padding: 16px 20px 24px;
}
.run-card { min-width: 0; }
.perf-modal-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-top: 4px; }
.att-excel { padding: 2px 0; }
@media (max-width: 900px) {
  .perf-modal-grid { grid-template-columns: 1fr; }
}
</style>
