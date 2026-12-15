<template>
  <div v-if="p">
    <SpPageHead :desc="headDesc">
      <template #title>
        <button type="button" class="ui-btn ui-btn--link sp-head-back" @click="emit('back')">← 返回</button>
        <span>{{ p.id }}</span>
        <span class="sp-head-sub">{{ p.vendorName }} · {{ p.month }} · {{ moneySC(net) }}</span>
      </template>
      <button type="button" class="ui-btn ui-btn--default" @click="toastInfo('已打开导入时的原始文件（只读），内容与导入批次 ' + im.no + ' 一致')">查看原始文件</button>
      <button type="button" class="ui-btn ui-btn--default" @click="exportDetail">导出明细</button>
    </SpPageHead>

    <div class="sub-tabs" role="tablist">
      <button type="button" class="sub-tabs__tab" role="tab" :aria-selected="activeTab === 'claim'" @click="switchTab('claim')">
        认领<span v-if="badLines.length" class="sub-tabs__badge">{{ badLines.length }}</span>
      </button>
      <button type="button" class="sub-tabs__tab" role="tab" :aria-selected="activeTab === 'reconcile'" @click="switchTab('reconcile')">
        核对<span v-if="recBad" class="sub-tabs__badge">{{ recBad }}</span>
      </button>
      <button type="button" class="sub-tabs__tab" role="tab" :aria-selected="activeTab === 'pay'" @click="switchTab('pay')">付款</button>
    </div>

    <!-- ======================== 认领页签 ======================== -->
    <template v-if="activeTab === 'claim'">
      <div class="sp-statline">
        <div class="sp-statline__item">
          <span class="sp-statline__k">业务单元</span>
          <span class="sp-statline__v sp-statline__v--primary">{{ st.groups }} 组</span>
          <span class="sp-statline__foot">客户 · 方案 · 项目</span>
        </div>
        <div class="sp-statline__item">
          <span class="sp-statline__k">已认领组</span>
          <span class="sp-statline__v">{{ st.groupDone }}/{{ st.groups }}</span>
          <span class="sp-statline__foot">{{ moneySC(net) }}</span>
        </div>
        <div class="sp-statline__item">
          <span class="sp-statline__k">待处理异常</span>
          <span class="sp-statline__v" :class="{ 'sp-statline__v--danger': badLines.length }">{{ badLines.length }} 行</span>
          <span class="sp-statline__foot">{{ moneySC(badAmt) }}</span>
        </div>
        <div class="sp-statline__item">
          <span class="sp-statline__k">明细总行数</span>
          <span class="sp-statline__v">{{ st.total }}</span>
          <span class="sp-statline__foot">{{ st.nonHead ? st.nonHead + ' 行整笔计价 · ' : '' }}离职 {{ st.leave }} 人不阻断</span>
        </div>
      </div>

      <div class="sp-hint">
        <span class="sp-hint__ico">i</span>
        <span>认领单位是<b>服务方案 + 项目</b>，不是一人一行，也不是出账批次。批次号（bizRef）只做溯源：一个项目里可能有多个批次，它们属于同一组。</span>
        <label class="sp-check-inline sp-hint__extra">
          <input v-model="onlyTodo" type="checkbox" />
          只看有异常的组
        </label>
      </div>

      <div class="sp-card">
        <div class="sp-card__head">
          <span class="sp-card__title">按业务单元认领</span>
          <span class="sp-card__extra">{{ shownGroups.length }} 组 / 共 {{ st.groups }} 组</span>
        </div>
        <div class="sp-table-wrap">
          <table class="ui-table">
            <thead>
              <tr>
                <th>客户</th>
                <th>服务方案</th>
                <th>项目</th>
                <th>来源批次</th>
                <th class="num">行数</th>
                <th class="num">金额</th>
                <th>匹配</th>
                <th>认领状态</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="g in shownGroups" :key="g.key">
                <td>
                  <div class="sp-unit-main">{{ g.key === '__NOBIZ__' ? '未关联客户' : g.customer }}</div>
                  <div class="sp-cell-sub">{{ g.key === '__NOBIZ__' ? '—' : g.accountId }}</div>
                </td>
                <td>
                  <div class="sp-unit-main">{{ g.key === '__NOBIZ__' ? '—' : g.planName }}</div>
                  <div class="sp-unit-path">{{ g.key === '__NOBIZ__' ? '—' : g.svcPlanId }}</div>
                </td>
                <td>
                  <div class="sp-unit-main">{{ g.key === '__NOBIZ__' ? '未匹配业务单元' : g.projectName }}</div>
                  <div class="sp-unit-path">{{ g.key === '__NOBIZ__' ? '—' : g.projectId }}</div>
                </td>
                <td class="cell-nowrap">
                  <span class="sp-origin">{{ g.bizRefs.join(' / ') || '—' }}</span>
                </td>
                <td class="num">{{ g.rows.length }}</td>
                <td class="num sp-num">{{ moneySC(g.amount) }}</td>
                <td>
                  <SpTag v-if="g.bad" :text="g.bad + ' 行待处理'" type="error" />
                  <SpTag v-else :text="g.ok ? '全部可认领' : '—'" type="success" />
                </td>
                <td>
                  <SpTag v-if="groupDone(g)" text="已认领" type="success" />
                  <SpTag v-else-if="g.claimed" text="部分认领" type="warning" />
                  <SpTag v-else text="待认领" />
                </td>
                <td class="cell-nowrap">
                  <span class="sp-ops">
                    <template v-if="groupDone(g)">
                      <button type="button" class="sp-link-btn" @click="unclaimGroup(g)">撤销整组</button>
                    </template>
                    <template v-else-if="g.ok === 0">
                      <span class="sp-muted-danger">{{ g.key === '__NOBIZ__' ? '全部待指定业务单元' : '全部待绑定人员' }}</span>
                    </template>
                    <template v-else-if="g.bad === 0">
                      <button type="button" class="sp-link-btn" @click="claimGroup(g, false)">整组认领 {{ g.rows.length }} 行</button>
                    </template>
                    <template v-else>
                      <button type="button" class="sp-link-btn" @click="claimGroup(g, true)">认领已命中 {{ g.ok }} 行</button>
                    </template>
                    <span style="color: #d9d9d9">|</span>
                    <button type="button" class="sp-link-btn" @click="openGroupLines(g)">明细</button>
                  </span>
                </td>
              </tr>
              <tr v-if="!shownGroups.length">
                <td colspan="9"><div class="pv-empty-cell">没有可显示的组，取消「只看有异常的组」后重试</div></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div v-if="badLines.length" class="sp-card sp-mt">
        <div class="sp-card__head">
          <span class="sp-card__title">待处理异常 · 认不出人 / 归不到组</span>
          <span class="sp-card__extra">
            共 {{ badLines.length }} 行 · {{ moneySC(badAmt) }}
            <button type="button" class="sp-link-btn" @click="toastOk('已导出异常行 ' + badLines.length + ' 行')">导出异常行</button>
          </span>
        </div>
        <div class="sp-table-wrap">
          <table class="ui-table">
            <thead>
              <tr>
                <th>行</th>
                <th>姓名</th>
                <th>证件号（掩码）</th>
                <th>业务单元 / 批次</th>
                <th class="num">金额</th>
                <th>未解决原因</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="l in badLines" :key="l.id">
                <td class="cell-nowrap sp-num">{{ l.seq }}</td>
                <td class="cell-nowrap">
                  <span v-if="l.personName">{{ l.personName }}</span>
                  <span v-else class="sp-money-danger">—</span>
                </td>
                <td class="cell-nowrap"><span class="sp-origin-time" style="margin-left: 0">{{ l.idNo || '—' }}</span></td>
                <td>
                  <div class="sp-unit-main">{{ l.projectId === '__NOBIZ__' ? '未匹配业务单元' : l.projectName }}</div>
                  <div class="sp-unit-path">{{ l.planName }} · {{ l.bizRef || '无批次' }}</div>
                </td>
                <td class="num sp-num">{{ moneySC(l.amount) }}</td>
                <td>
                  <SpTag v-if="store.claimStatusOf(l) === 'held'" text="已挂起" type="warning" />
                  <SpTag v-else :text="l.matchType" type="error" />
                </td>
                <td class="cell-nowrap">
                  <button type="button" class="sp-link-btn" @click="openFix(l)">
                    {{ store.claimStatusOf(l) === 'held' ? '继续处理' : (l.matchType === '查无此人' ? '绑定人员' : '指定业务单元') }}
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <div v-else class="info-banner sp-mt">
        <span class="info-banner__ico">i</span>
        <span><b>本单没有异常行。</b>正常人员明细不在此展示，点「导出明细」获取全量明细后按客户 / 服务方案 / 项目核对。</span>
      </div>
    </template>

    <!-- ======================== 核对页签 ======================== -->
    <template v-else-if="activeTab === 'reconcile'">
      <div class="sp-statline">
        <div class="sp-statline__item">
          <span class="sp-statline__k">一致</span>
          <span class="sp-statline__v">{{ okRows.length }} 行</span>
          <span class="sp-statline__foot">{{ moneySC(okAmt) }} · 不列明细</span>
        </div>
        <div class="sp-statline__item">
          <span class="sp-statline__k">有差异</span>
          <span class="sp-statline__v" :class="{ 'sp-statline__v--danger': unresolvedDiffRows.length }">{{ unresolvedDiffRows.length }} 行</span>
          <span class="sp-statline__foot">{{ moneySC(unresolvedDiffAmt) }}</span>
        </div>
        <div class="sp-statline__item">
          <span class="sp-statline__k">无基准</span>
          <span class="sp-statline__v" :class="{ 'sp-statline__v--warn': unresolvedNoBaseRows.length }">{{ unresolvedNoBaseRows.length }} 行</span>
          <span class="sp-statline__foot">需指定业务批次</span>
        </div>
        <div class="sp-statline__item">
          <span class="sp-statline__k">未认领待核</span>
          <span class="sp-statline__v">{{ waitRows.length }} 行</span>
          <span class="sp-statline__foot">认领后才进核对</span>
        </div>
      </div>

      <div class="sp-hint">
        <span class="sp-hint__ico">i</span>
        <span>核对只回答「这钱对不对」，不回答「这单赚不赚」。差异只调应付，不回写应收；毛利口径放在下方「成本归集与毛利口径」，与差异裁决分开放。</span>
        <span class="sp-hint__extra sp-toolbar-gap">
          <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="toastOk('核对表已导出：含供应商主张、系统应付、差异、结论四列，共 ' + rec.length + ' 行')">导出核对表</button>
          <button v-if="recEditable" type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="openRegisterDiff">登记差异</button>
          <button v-if="recEditable" type="button" class="ui-btn ui-btn--primary ui-btn--sm" @click="openMatch">生成应付确认</button>
        </span>
      </div>

      <div v-if="waitRows.length" class="info-banner info-banner--warning sp-mb">
        <span class="info-banner__ico">!</span>
        <span>本单还有 <b>{{ waitRows.length }}</b> 行尚未认领，认领完成后才会生成系统应付基准并进入核对。</span>
      </div>

      <div v-if="badRows.length" class="sp-card">
        <div class="sp-card__head">
          <span class="sp-card__title">待裁决异常 · 只列不一致的行</span>
          <span class="sp-card__extra">共 {{ badRows.length }} 行 · 未裁决 {{ recBad }} 行</span>
        </div>
        <div class="sp-table-wrap">
          <table class="ui-table">
            <thead>
              <tr>
                <th>行</th>
                <th>人员</th>
                <th>业务单元 / 批次</th>
                <th class="num">供应商主张</th>
                <th class="num">系统应付</th>
                <th class="num">差异</th>
                <th>结论</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in badRows" :key="r.line.id">
                <td class="cell-nowrap sp-num">{{ r.line.seq }}</td>
                <td class="cell-nowrap">
                  <div class="sp-cell-main">{{ personMain(r.line) }}</div>
                  <div class="sp-cell-sub">{{ personSub(r.line) }}</div>
                </td>
                <td>
                  <div class="sp-unit-main">{{ r.line.projectId === '__NOBIZ__' ? '未匹配业务单元' : r.line.projectName }}</div>
                  <div class="sp-unit-path">{{ r.line.planName }} · {{ r.line.bizRef || '无批次' }}</div>
                </td>
                <td class="num sp-num">{{ moneySC(r.line.amount) }}</td>
                <td class="num sp-num">{{ r.sys == null ? '—' : moneySC(r.sys) }}</td>
                <td class="num sp-num">
                  <template v-if="r.diff == null">—</template>
                  <template v-else-if="r.diff === 0"><span class="sp-money-ok">0.00</span></template>
                  <template v-else><span class="sp-money-danger">{{ moneySC(r.diff) }}</span></template>
                </td>
                <td><SpTag :text="kindLabel(r)" /></td>
                <td class="cell-nowrap">
                  <template v-if="r.decision">
                    <span class="sp-muted">{{ decisionLabel(r.decision.way) }}</span>
                  </template>
                  <template v-else-if="r.kind === '差异'">
                    <button type="button" class="sp-link-btn" @click="openDiff([r])">差异裁决</button>
                  </template>
                  <template v-else-if="r.kind === '无基准'">
                    <button type="button" class="sp-link-btn" @click="openNoBase(r)">指定批次</button>
                  </template>
                  <span v-else class="sp-muted">—</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <div v-else class="info-banner">
        <span class="info-banner__ico">i</span>
        <span v-if="okRows.length"><b>本单核对无差异。</b>{{ okRows.length }} 行全部与系统应付基准一致（{{ moneySC(okAmt) }}），不需要逐行确认。</span>
        <span v-else><b>本单尚未生成核对明细。</b>请先完成认领，系统会为已认领行生成应付基准后再核对。</span>
      </div>
    </template>

    <!-- ======================== 付款页签 ======================== -->
    <template v-else>
      <div class="sp-statline">
        <div class="sp-statline__item">
          <span class="sp-statline__k">应付</span>
          <span class="sp-statline__v sp-statline__v--primary">{{ moneySC(paySt.net) }}</span>
        </div>
        <div class="sp-statline__item">
          <span class="sp-statline__k">已付累计</span>
          <span class="sp-statline__v">{{ moneySC(paySt.paid) }}</span>
          <span class="sp-statline__foot">{{ pays.length }} 笔付款</span>
        </div>
        <div class="sp-statline__item">
          <span class="sp-statline__k">待付</span>
          <span class="sp-statline__v" :class="{ 'sp-statline__v--warn': paySt.remain > 0.005 }">{{ moneySC(Math.max(0, paySt.remain)) }}</span>
        </div>
        <div class="sp-statline__item">
          <span class="sp-statline__k">状态</span>
          <span class="sp-statline__v">{{ paySt.state }}</span>
          <span class="sp-statline__foot">到期 {{ p.dueDate || '—' }}</span>
        </div>
      </div>

      <div v-if="blockedMsg" class="info-banner info-banner--warning sp-mb">
        <span class="info-banner__ico">!</span>
        <span>{{ blockedMsg }}</span>
      </div>

      <div class="sp-card">
        <div class="sp-card__head">
          <span class="sp-card__title">本单付款记录</span>
          <span class="sp-card__extra sp-pay-ops">
            <button v-if="p.status === '已核对' && st.done" type="button" class="ui-btn ui-btn--primary ui-btn--sm" @click="doRequestPayment">提付款申请</button>
            <button v-if="p.status === '待付款' && st.done && paySt.remain > 0.005" type="button" class="ui-btn ui-btn--primary ui-btn--sm" @click="openPay">
              {{ paySt.paid > 0 ? '补付' : '付款' }}
            </button>
            <button v-if="p.status === '付款失败'" type="button" class="ui-btn ui-btn--primary ui-btn--sm" @click="doRetry">重试付款</button>
            <button v-if="p.status === '已付款'" type="button" class="ui-btn ui-btn--primary ui-btn--sm" @click="openInvoice">登记发票</button>
            <button v-if="p.status === '已取票'" type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="openRed">申请红冲</button>
            <button v-if="p.status === '待红冲'" type="button" class="ui-btn ui-btn--primary ui-btn--sm" @click="doRedDone">收到红字票</button>
            <button v-if="voidable" type="button" class="ui-btn ui-btn--link sp-link-danger" @click="voidOpen = true">作废账单</button>
            <span v-if="paySt.remain <= 0.005 && st.done" class="sp-muted">已结清</span>
            <span v-else-if="st.done && p.status === '待付款' && acctBlocked" class="sp-muted-danger">账户校验未通过，暂不可付款</span>
            <span v-else-if="st.done && ['待接收', '待核对', '差异中'].indexOf(p.status) >= 0" class="sp-muted">核对通过后可发起付款</span>
          </span>
        </div>
        <div class="sp-table-wrap">
          <table class="ui-table">
            <thead>
              <tr>
                <th>付款单号</th>
                <th class="num">金额</th>
                <th>付款日期</th>
                <th>方式 / 经办</th>
                <th>状态</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="x in pays" :key="x.id">
                <td class="cell-nowrap">{{ x.id }}</td>
                <td class="num sp-num">{{ moneySC(x.amount) }}</td>
                <td>{{ x.payAt }}</td>
                <td>{{ x.way }}<div class="sp-cell-sub">经办 {{ x.operator }}</div></td>
                <td><SpTag :text="x.status" /></td>
              </tr>
              <tr v-if="!pays.length">
                <td colspan="5"><div class="pv-empty-cell">还没有付款，核对通过后可发起付款并生成付款单</div></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>

    <!-- ======================== 成本归集与毛利口径 ======================== -->
    <div class="detail-card sp-mt">
      <div class="detail-card__head">成本归集与毛利口径</div>
      <div class="detail-card__body">
        <div class="sp-muted sp-mb">
          成本性质 <b>{{ p.nature }}</b> ·
          <span v-if="goes" class="ui-tag ui-tag--success">进入项目毛利</span>
          <span v-else class="ui-tag ui-tag--outline">不进毛利（代收代付）</span>
          · 确认时点 <b>{{ timing }}</b>
        </div>
        <div v-if="!goes" class="info-banner sp-mb">
          <span class="info-banner__ico">i</span>
          <span>
            本单为<b>背靠背（代收代付）</b>：客户侧对应账单行同样不计收入，两边同时剔除，因此不进入项目毛利。下方的归集去向仅作<b>业务归属记录</b>，不参与利润计算。
          </span>
        </div>
        <div class="sp-table-wrap">
          <table class="mini-table">
            <thead>
              <tr>
                <th>归集对象</th>
                <th class="num">计费数量</th>
                <th class="num">金额</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="it in costItems" :key="it.key">
                <td>
                  <template v-if="it.groupId">
                    <span class="ui-tag ui-tag--primary">项目组</span> {{ groupOf(it.groupId) ? groupOf(it.groupId).name : it.groupId }}
                    <div class="sp-cell-sub">
                      {{ it.groupId }} · {{ groupMembersOf(it.groupId).length }} 个成员项目 · {{ groupHeadcount(it.groupId) }} 人 → 按人头下钻
                    </div>
                  </template>
                  <template v-else-if="it.projectId">
                    <span class="ui-tag ui-tag--outline">项目</span> {{ projectNameOf(it.projectId) }}
                    <div class="sp-cell-sub">{{ it.projectId }} · 成本直达，无需下钻</div>
                  </template>
                  <template v-else>
                    <span class="sp-money-danger">未匹配业务单元</span>
                    <div class="sp-cell-sub">缺少 projectGroupId / projectId，成本分析时会落异常清单</div>
                  </template>
                </td>
                <td class="num">{{ it.qty }}</td>
                <td class="num">{{ moneySC(it.amount) }}</td>
              </tr>
              <tr v-if="!costItems.length"><td colspan="3" class="sp-muted">无明细行</td></tr>
            </tbody>
          </table>
        </div>

        <template v-if="drill">
          <div class="sp-card-head sp-mt">
            <div>
              <span class="sp-sub-title">组内下钻试算（{{ drill.groupName }}）</span>
              <span class="sp-muted" style="margin-left: 8px">按人头摊，合计恒等于组成本 {{ moneySC(drill.amount) }}</span>
            </div>
          </div>
          <div class="sp-table-wrap">
            <table class="mini-table">
              <thead>
                <tr>
                  <th>成员项目</th>
                  <th class="num">人数</th>
                  <th class="num">占比</th>
                  <th class="num">应承担成本</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="m in drill.members" :key="m.projectId">
                  <td>{{ m.name }}<div class="sp-cell-sub">{{ m.projectId }}</div></td>
                  <td class="num">{{ m.headcount }} 人</td>
                  <td class="num">{{ (m.headcount / drill.total * 100).toFixed(2) }}%</td>
                  <td class="num">{{ moneySC(round2(drill.amount * m.headcount / drill.total)) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>

        <template v-if="p.nature === '预付核销'">
          <div class="sp-card-head sp-mt">
            <div>
              <span class="sp-sub-title">预付核销进度</span>
              <span class="sp-muted" style="margin-left: 8px">付款时记资产，核销才转成本——只有 {{ moneySC(p.costRecognized || 0) }} 进本期毛利</span>
            </div>
          </div>
          <div class="desc-grid desc-grid--3">
            <div class="desc-item"><div class="desc-item__label">预付金额</div><div class="desc-item__value">{{ moneySC(p.prepaid || 0) }}</div></div>
            <div class="desc-item"><div class="desc-item__label">预付日期</div><div class="desc-item__value">{{ p.prepaidAt || '—' }}</div></div>
            <div class="desc-item"><div class="desc-item__label">预付余额</div><div class="desc-item__value">{{ moneySC(p.prepaidBalance == null ? (p.prepaid || 0) : p.prepaidBalance) }}</div></div>
            <div class="desc-item"><div class="desc-item__label">已核销量</div><div class="desc-item__value">{{ p.consumedQty || 0 }} / {{ p.totalQty || 0 }} {{ p.lines && p.lines[0] ? p.lines[0].unit : '' }}</div></div>
            <div class="desc-item"><div class="desc-item__label">已核销金额</div><div class="desc-item__value">{{ moneySC(p.consumedAmount || 0) }}</div></div>
            <div class="desc-item"><div class="desc-item__label">本期确认成本</div><div class="desc-item__value">{{ moneySC(p.costRecognized || 0) }}</div></div>
          </div>
          <div class="ui-progress sp-mt" style="height: 8px">
            <div class="ui-progress__bar" :style="{ width: (prepaidRatio * 100).toFixed(1) + '%' }"></div>
          </div>
          <div class="sp-muted" style="margin-top: 6px">
            核销率 {{ (prepaidRatio * 100).toFixed(1) }}%{{ p.lastConsumeAt ? ' · 最近消耗 ' + p.lastConsumeAt : ' · 尚未消耗' }}
          </div>
        </template>
      </div>
    </div>

    <!-- ======================== 弹窗 ======================== -->
    <!-- 组明细 -->
    <UiModal v-model="linesOpen" :title="linesGroup ? '明细 · ' + linesGroup.projectName : '组明细'" size="2xl">
      <template v-if="linesGroup">
        <div class="sp-muted sp-mb">
          {{ linesGroup.key === '__NOBIZ__' ? '未关联客户' : linesGroup.customer }} · {{ linesGroup.key === '__NOBIZ__' ? '未匹配业务单元' : linesGroup.projectName }} · 共 {{ linesGroup.rows.length }} 行 · {{ moneySC(linesGroup.amount) }}
        </div>
        <div class="sp-table-wrap sp-table-scroll">
          <table class="ui-table">
            <thead>
              <tr><th>行</th><th>姓名</th><th>证件号（掩码）</th><th>业务单元</th><th class="num">金额</th><th>状态</th></tr>
            </thead>
            <tbody>
              <tr v-for="l in linesGroup.rows" :key="l.id">
                <td class="sp-num">{{ l.seq }}</td>
                <td>{{ l.headCount ? (l.personName || '—') : '非人头' }}</td>
                <td>{{ l.headCount ? l.idNo : '—' }}</td>
                <td>{{ l.projectId === '__NOBIZ__' ? '未匹配业务单元' : l.projectName }}<div class="sp-cell-sub">{{ l.planName }} · {{ l.bizRef || '无批次' }}</div></td>
                <td class="num sp-num">{{ moneySC(l.amount) }}</td>
                <td><SpTag :text="lineStatusLabel(l)" /></td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="linesOpen = false">关闭</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="exportDetail">导出本组明细</button>
      </template>
    </UiModal>

    <!-- 异常处理 -->
    <UiModal v-model="fixOpen" :title="fixByPerson ? '绑定人员' : '指定业务单元'" size="lg">
      <template v-if="fixLine">
        <div class="sp-muted sp-mb">{{ fixLine.idNo || '无证件号' }} · {{ moneySC(fixLine.amount) }} · {{ fixLine.matchType }}</div>
        <div class="info-banner sp-mb">
          <span class="info-banner__ico">i</span>
          <span>
            {{ fixByPerson
              ? '账单上有这个人，系统里必须有落点才能进核对：先在人员库按身份证反查，命中即绑定；没命中就按账单信息建档（客户侧外部人员），建完这行的人和归属一起落地。'
              : '这行缺业务批次，归不到客户 / 方案 / 项目。指定当期批次后自动归组，不需要再单独认领。' }}
          </span>
        </div>
        <div class="form-section__grid">
          <div class="ui-field span2">
            <label class="ui-field__label ui-field__label--required">处理方式</label>
            <select v-model="fixForm.way" class="ui-select">
              <option v-for="w in fixWays" :key="w" :value="w">{{ w }}</option>
            </select>
          </div>
          <div v-if="!fixByPerson && fixForm.way.indexOf('指定业务') >= 0" class="ui-field">
            <label class="ui-field__label">指定批次</label>
            <select v-model="fixForm.bizRef" class="ui-select" :class="{ 'ui-input--error': fixError }">
              <option value="">请选择业务批次</option>
              <option v-for="k in bizOptions" :key="k" :value="k">{{ k }}（{{ store.bizUnits[k].customer }}）</option>
            </select>
          </div>
          <div class="ui-field" :class="{ span2: fixByPerson || fixForm.way.indexOf('指定业务') < 0 }">
            <label class="ui-field__label">处理说明</label>
            <input v-model="fixForm.note" class="ui-input" placeholder="给下游看的理由" />
          </div>
        </div>
        <div v-if="fixError" class="sp-form-error">{{ fixError }}</div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="fixOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitFix">确定</button>
      </template>
    </UiModal>

    <!-- 差异裁决 -->
    <UiModal v-model="diffOpen" title="差异裁决" size="lg">
      <div class="form-section">
        <div class="form-section__title">差异明细</div>
        <template v-if="diffRows.length === 1">
          <div class="soft-box">
            <div class="sp-desc-row"><span class="sp-desc-row__k">人员</span><span class="sp-desc-row__v">{{ diffRows[0].line.personName || '非人头' }} · {{ diffRows[0].line.idNo || '—' }}</span></div>
            <div class="sp-desc-row"><span class="sp-desc-row__k">供应商主张</span><span class="sp-desc-row__v">{{ moneySC(diffRows[0].line.amount) }}</span></div>
            <div class="sp-desc-row"><span class="sp-desc-row__k">系统应付</span><span class="sp-desc-row__v">{{ moneySC(diffRows[0].sys) }}</span></div>
            <div class="sp-desc-row"><span class="sp-desc-row__k">差异</span><span class="sp-desc-row__v sp-money-danger">{{ moneySC(diffRows[0].baseDiff) }}</span></div>
          </div>
        </template>
        <div v-else class="soft-box">
          共 <b>{{ diffRows.length }}</b> 行，差异合计 <b class="sp-money-danger">{{ moneySC(diffTotal) }}</b>
        </div>
      </div>
      <div class="form-section">
        <div class="form-section__title">裁决信息</div>
        <div class="form-section__grid">
          <div class="ui-field span2">
            <label class="ui-field__label ui-field__label--required">差异原因</label>
            <select v-model="diffForm.reason" class="ui-select" :class="{ 'ui-input--error': diffError }">
              <option value="">请选择差异原因</option>
              <option v-for="r in DIFF_REASONS" :key="r" :value="r">{{ r }}</option>
            </select>
          </div>
          <div class="ui-field span2">
            <label class="ui-field__label">处理方式</label>
            <div class="sp-radio-row">
              <label class="ui-check"><input v-model="diffForm.way" type="radio" value="accept" /><span class="ui-check__box ui-check__box--radio"></span>调应付至供应商金额</label>
              <label class="ui-check"><input v-model="diffForm.way" type="radio" value="refuse" /><span class="ui-check__box ui-check__box--radio"></span>拒付，维持系统值</label>
              <label class="ui-check"><input v-model="diffForm.way" type="radio" value="next" /><span class="ui-check__box ui-check__box--radio"></span>转下期挂账</label>
            </div>
          </div>
          <div class="ui-field span2">
            <label class="ui-field__label">影响范围（自动计算，不可手改）</label>
            <div class="soft-box">
              <div>调整 <b>{{ p.id }}</b> 应付金额：<b :class="diffAdjust > 0 ? 'sp-money-danger' : diffAdjust < 0 ? 'sp-money-ok' : ''">{{ moneySC(diffAdjust) }}</b></div>
              <div class="soft-box__muted">调整后应付：{{ moneySC(net) }} → <b>{{ moneySC(net + diffAdjust) }}</b></div>
              <div class="soft-box__muted">不回写对客应收（对客金额已锁定）</div>
              <div class="soft-box__muted">差异单生成后会计入本期应付确认，不进对客文件</div>
            </div>
          </div>
        </div>
        <div v-if="diffError" class="sp-form-error">{{ diffError }}</div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="diffOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitDiff">提交并生成差异单</button>
      </template>
    </UiModal>

    <!-- 指定批次 -->
    <UiModal v-model="noBaseOpen" title="指定业务批次" size="lg">
      <template v-if="noBaseRow">
        <div class="soft-box sp-mb">
          <div class="sp-desc-row"><span class="sp-desc-row__k">人员</span><span class="sp-desc-row__v">{{ noBaseRow.line.personName || '非人头' }} · {{ noBaseRow.line.idNo || '—' }}</span></div>
          <div class="sp-desc-row"><span class="sp-desc-row__k">计价项</span><span class="sp-desc-row__v">{{ noBaseRow.line.item }}</span></div>
          <div class="sp-desc-row"><span class="sp-desc-row__k">供应商主张</span><span class="sp-desc-row__v">{{ moneySC(noBaseRow.line.amount) }}</span></div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">业务批次</label>
          <select v-model="noBaseBiz" class="ui-select" :class="{ 'ui-input--error': noBaseError }">
            <option value="">请选择业务批次</option>
            <option v-for="k in bizOptions" :key="k" :value="k">{{ k }}（{{ store.bizUnits[k].customer }} / {{ store.bizUnits[k].projectName }}）</option>
          </select>
          <div v-if="noBaseError" class="sp-form-error">{{ noBaseError }}</div>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="noBaseOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitNoBase">确定</button>
      </template>
    </UiModal>

    <!-- 登记差异 -->
    <UiModal v-model="regDiffOpen" title="登记对账差异" size="lg">
      <div class="sp-muted sp-mb">{{ p.id }} · 当前对账单 {{ moneySC(p.amount) }}</div>
      <div class="form-section__grid">
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">差异金额</label>
          <input v-model="regDiffForm.amount" type="number" step="0.01" class="ui-input" :class="{ 'ui-input--error': regDiffErr.amount }" placeholder="负数表示调减，如 -450" />
          <div v-if="regDiffErr.amount" class="sp-form-error">{{ regDiffErr.amount }}</div>
          <div v-else class="sp-muted" style="margin-top: 4px">只影响应付金额，不影响客户应收</div>
        </div>
        <div class="ui-field span2">
          <label class="ui-field__label ui-field__label--required">差异原因</label>
          <textarea v-model="regDiffForm.reason" class="ui-textarea" rows="3" :class="{ 'ui-input--error': regDiffErr.reason }" placeholder="如 爽约 1 人，供应商按 7 人计费，我方按 6 人确认"></textarea>
          <div v-if="regDiffErr.reason" class="sp-form-error">{{ regDiffErr.reason }}</div>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="regDiffOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitRegisterDiff">保存并挂起</button>
      </template>
    </UiModal>

    <!-- 核对确认 -->
    <UiModal v-model="matchOpen" :title="hasDiff ? '处理对账差异' : '核对通过'" size="lg">
      <div class="form-section">
        <div class="form-section__title">三单匹配结论</div>
        <table class="mini-table">
          <thead>
            <tr><th>核对项</th><th class="num">我方业务事实</th><th class="num">供应商对账单</th><th class="num">差额</th><th>结论</th></tr>
          </thead>
          <tbody>
            <tr>
              <td>应付合计</td>
              <td class="num">{{ moneySC(net) }}</td>
              <td class="num">{{ moneySC(p.amount) }}</td>
              <td class="num">
                <span v-if="p.diff" class="sp-money-danger">{{ moneySC(p.diff) }}</span>
                <span v-else>0</span>
              </td>
              <td><SpTag :text="hasDiff ? '有差异' : '一致'" /></td>
            </tr>
          </tbody>
        </table>
        <div v-if="hasDiff" class="info-banner info-banner--warning sp-mt">
          <span class="info-banner__ico">!</span>
          <span><b>差异原因：</b>{{ p.diffReason || '未登记' }}<br /><b>差异只调应付，不回调客户应收。</b>供应商多计的部分是我方与供应商之间的分歧，不能让客户承担。</span>
        </div>
        <div v-if="recBad" class="info-banner info-banner--warning sp-mt">
          <span class="info-banner__ico">!</span>
          <span>本单还有 <b>{{ recBad }}</b> 行差异尚未裁决，建议先在「核对」页签逐行裁决后再通过。</span>
        </div>
        <div v-if="!sup" class="info-banner info-banner--warning sp-mt">
          <span class="info-banner__ico">!</span>
          <span>该供应商未归档，核对通过后<b>仍不可付款</b>，需先补建档案确定进项票种与账期。</span>
        </div>
        <div v-if="hasDiff" class="info-banner sp-mt">
          <span class="info-banner__ico">i</span>
          <span>差异未与供应商谈定前<b>不可付款</b>，账单停「差异中」；谈定后按净额 {{ moneySC(net) }} 核对通过。</span>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="matchOpen = false">关闭</button>
        <template v-if="hasDiff">
          <button type="button" class="ui-btn ui-btn--default" @click="submitMatch(true)">挂起为差异中</button>
          <button type="button" class="ui-btn ui-btn--primary" @click="submitMatch(false)">差异已谈定，按净额通过</button>
        </template>
        <button v-else type="button" class="ui-btn ui-btn--primary" @click="submitMatch(false)">核对通过</button>
      </template>
    </UiModal>

    <!-- 登记进项发票 -->
    <UiModal v-model="invoiceOpen" title="登记进项发票" size="lg">
      <div class="sp-muted sp-mb">{{ p.id }} · 已付 {{ moneySC(paySt.paid) }}</div>
      <div class="form-section__grid">
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">发票号码</label>
          <input v-model="invoiceForm.invoiceNo" class="ui-input" :class="{ 'ui-input--error': invoiceErr.invoiceNo }" placeholder="增值税发票号码" />
          <div v-if="invoiceErr.invoiceNo" class="sp-form-error">{{ invoiceErr.invoiceNo }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">开票日期</label>
          <input v-model="invoiceForm.invoiceDate" type="date" class="ui-input" />
        </div>
        <div class="ui-field span2">
          <label class="ui-field__label">票种</label>
          <select v-model="invoiceForm.invoiceType" class="ui-select">
            <option v-for="t in INVOICE_TYPES" :key="t" :value="t">{{ t }}</option>
          </select>
        </div>
      </div>
      <div class="info-banner sp-mt">
        <span class="info-banner__ico">i</span>
        <span>进项税按<b>取票月</b>记账，与应付账期分列：应付账期是 {{ p.month }}，取票后进项税计入取票月。普票与收据不可抵扣，请如实选择票种。</span>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="invoiceOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitInvoice">登记</button>
      </template>
    </UiModal>

    <!-- 申请红冲 -->
    <UiModal v-model="redOpen" title="申请红冲" size="lg">
      <div class="sp-muted sp-mb">{{ p.id }} · 已取票 {{ p.invoiceNo || '—' }}</div>
      <div class="ui-field">
        <label class="ui-field__label ui-field__label--required">红冲原因</label>
        <textarea v-model="redForm.reason" class="ui-textarea" rows="3" :class="{ 'ui-input--error': redError }" placeholder="如 供应商开票金额有误 / 服务取消 / 结算纠纷"></textarea>
        <div v-if="redError" class="sp-form-error">{{ redError }}</div>
      </div>
      <div class="info-banner info-banner--warning sp-mt">
        <span class="info-banner__ico">!</span>
        <span><b>已取票的单据不能作废，只能红冲。</b>红冲期间净应付不变——这笔钱已经付出去了，红冲是把成本冲回来，不是把付款撤回来。红字发票由供应商开具，我方不能单方冲账。</span>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="redOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--danger" @click="submitRed">提交红冲申请</button>
      </template>
    </UiModal>

    <!-- 作废确认 -->
    <UiModal v-model="voidOpen" title="作废对账单" size="lg">
      <div class="sp-muted sp-mb">{{ p.id }} · {{ p.vendorName }}</div>
      <div class="info-banner info-banner--warning">
        <span class="info-banner__ico">!</span>
        <span>仅未付款、未取票的对账单可作废。作废后业务侧的成本事件退回待推，需在业务模块改数重推。</span>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="voidOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--danger" @click="submitVoid">确认作废</button>
      </template>
    </UiModal>

    <!-- 未归档提示 -->
    <UiModal v-model="unarchivedOpen" title="无法提付款" size="lg">
      <div class="info-banner info-banner--warning">
        <span class="info-banner__ico">!</span>
        <span>供应商「{{ p.vendorName }}」未归档，进项票种与收款账户都无法确定，<b>不允许进入付款流程</b>。</span>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="unarchivedOpen = false">知道了</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="goArchive">去补档案</button>
      </template>
    </UiModal>

    <!-- 账户不一致阻断 -->
    <UiModal v-model="acctOpen" title="付款已阻断" size="lg">
      <div class="sp-muted sp-mb">{{ p.id }} · 账户校验未通过</div>
      <div class="info-banner info-banner--warning">
        <span class="info-banner__ico">!</span>
        <span>
          <b>账单快照：</b>{{ p.bankName || '—' }} / {{ p.account || '—' }}<br />
          <b>当前档案：</b>{{ sup ? sup.bankName : '—' }} / {{ sup ? sup.account : '—' }}
        </span>
      </div>
      <div class="sp-muted sp-mt">账户变更须先更新开户资料并复核，才能重新发起付款。付到错误账户的钱很难追回。</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="acctOpen = false">关闭</button>
      </template>
    </UiModal>

    <PayModal v-model="payOpen" :bill-id="billId" />
  </div>

  <div v-else>
    <SpPageHead title="账单不存在" desc="该账单可能已被作废或编号有误，请返回列表重新选择。">
      <button type="button" class="ui-btn ui-btn--default" @click="emit('back')">返回列表</button>
    </SpPageHead>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import UiModal from '@/components/ui/UiModal.vue'
import SpPageHead from './SpPageHead.vue'
import SpTag from './SpTag.vue'
import PayModal from './PayModal.vue'
import { useSupplierStore } from '@/stores/supplier'
import { INVOICE_TYPES, DIFF_REASONS, PAY_ACCOUNTS, BIZ_UNITS } from '@/data/supplier'
import { today } from '@/utils/bizFormat'
import { toastOk, toastWarn, toastErr, toastInfo } from '@/utils/toast'
import { moneySC, round2 } from '../shared'

const props = defineProps({
  billId: { type: String, default: '' },
  initialTab: { type: String, default: 'claim' }
})
const emit = defineEmits(['back'])

const store = useSupplierStore()
const router = useRouter()

const activeTab = ref(props.initialTab || 'claim')
watch(() => props.billId, () => {
  activeTab.value = props.initialTab || 'claim'
  onlyTodo.value = false
  closeAllModals()
})
watch(() => props.initialTab, (v) => {
  if (v) activeTab.value = v
})

const p = computed(() => store.payableById(props.billId))
const sup = computed(() => (p.value && p.value.supplierId ? store.supplierById(p.value.supplierId) : null))
const st = computed(() => (p.value ? store.claimStatOf(p.value.id) : { total: 0, amount: 0, groups: 0, groupDone: 0, bad: 0, badAmt: 0, leave: 0, nonHead: 0, done: false }))
const groups = computed(() => (p.value ? store.claimGroupsOf(p.value.id) : []))
const rec = computed(() => (p.value ? store.recRowsOf(p.value.id) : []))
const recBad = computed(() => (p.value ? store.recBadCountOf(p.value.id) : 0))
const net = computed(() => (p.value ? store.payNetOf(p.value) : 0))
const paySt = computed(() => store.payStateOf(props.billId))
const pays = computed(() => store.payOfBill(props.billId))
const im = computed(() => (p.value ? store.importMetaOf(p.value) : { no: '—', file: '—', size: '—', at: '—', by: '—' }))
const fileName = computed(() => (p.value ? store.fileNameOf(p.value) : '—'))
const badLines = computed(() => store.claimLinesOf(props.billId).filter((l) => {
  if (l.matchType === 'matched') return false
  const sc = store.claimStatusOf(l)
  return sc === 'error' || sc === 'held'
}))
const badAmt = computed(() => round2(badLines.value.reduce((a, l) => a + (Number(l.amount) || 0), 0)))

const headDesc = computed(() => {
  if (!p.value) return ''
  const parts = [
    `导入批次 ${im.value.no}`,
    `原始文件 ${fileName.value}`,
    p.value.supplierBillNo ? `供应商单号 ${p.value.supplierBillNo}` : '',
    p.value.statementNo ? `对账单 ${p.value.statementNo}` : '',
    sup.value ? `供应商归档：${sup.value.code}` : '供应商归档：未归档，认领后仍不可付款'
  ]
  return parts.filter(Boolean).join('　')
})

function switchTab(k) {
  activeTab.value = k
}

/* ------------------------------ 认领 ------------------------------ */
const onlyTodo = ref(false)
const shownGroups = computed(() => groups.value.filter((g) => !onlyTodo.value || g.bad > 0))
function groupDone(g) {
  return g.bad === 0 && g.ok > 0 && g.claimed === g.ok
}
function claimGroup(g, onlyMatched) {
  const n = store.claimApplyGroup(props.billId, g.key, onlyMatched)
  if (n) toastOk(`已认领 ${n} 行 · ${g.key === '__NOBIZ__' ? '未匹配批次' : g.projectName}`)
  else toastWarn('该组没有可认领的行')
}
function unclaimGroup(g) {
  const n = store.claimUnclaimGroup(props.billId, g.key)
  toastWarn(`已撤销 ${n} 行认领`)
}

function lineStatusLabel(l) {
  const s = store.claimStatusOf(l)
  if (s === 'claimed') return '已认领'
  if (s === 'held') return '已挂起'
  if (s === 'personal') return '转个人承担'
  if (s === 'error') return l.matchType
  return '已归组'
}

const linesOpen = ref(false)
const linesGroup = ref(null)
function openGroupLines(g) {
  linesGroup.value = g
  linesOpen.value = true
}

const fixOpen = ref(false)
const fixLine = ref(null)
const fixError = ref('')
const fixForm = reactive({ way: '', bizRef: '', note: '' })
const bizOptions = Object.keys(BIZ_UNITS)
const fixByPerson = computed(() => !!fixLine.value && fixLine.value.matchType === '查无此人')
const fixWays = computed(() => fixByPerson.value
  ? ['按身份证反查人员库', '申请外部人员（建档后认领）', '转个人承担（从工资扣）', '挂起待供应商确认']
  : ['指定业务批次（手工匹配）', '转个人承担（从工资扣）', '挂起待供应商确认'])

function openFix(l) {
  fixLine.value = l
  fixError.value = ''
  const ways = l.matchType === '查无此人'
    ? ['按身份证反查人员库', '申请外部人员（建档后认领）', '转个人承担（从工资扣）', '挂起待供应商确认']
    : ['指定业务批次（手工匹配）', '转个人承担（从工资扣）', '挂起待供应商确认']
  fixForm.way = ways[0]
  fixForm.bizRef = ''
  fixForm.note = ''
  fixOpen.value = true
}
function submitFix() {
  if (!fixLine.value) return
  fixError.value = ''
  const way = fixForm.way
  if (!fixByPerson.value && way.indexOf('指定业务') >= 0 && !fixForm.bizRef) {
    fixError.value = '请选择要指定的业务批次'
    return
  }
  const res = store.fixClaimLine(fixLine.value.id, { way, bizRef: fixForm.bizRef, note: fixForm.note })
  if (!res.ok) {
    fixError.value = res.msg
    return
  }
  fixOpen.value = false
  toastOk(`已按「${way}」处理该行`)
}

/* ------------------------------ 核对 ------------------------------ */
const okRows = computed(() => rec.value.filter((r) => r.kind === '一致'))
const okAmt = computed(() => round2(okRows.value.reduce((a, r) => a + r.line.amount, 0)))
const waitRows = computed(() => rec.value.filter((r) => r.kind === '未认领'))
const badRows = computed(() => rec.value.filter((r) => r.kind === '差异' || r.kind === '无基准'))
const unresolvedBadRows = computed(() => badRows.value.filter((r) => !r.resolved))
const unresolvedDiffRows = computed(() => unresolvedBadRows.value.filter((r) => r.kind === '差异'))
const unresolvedNoBaseRows = computed(() => unresolvedBadRows.value.filter((r) => r.kind === '无基准'))
const unresolvedDiffAmt = computed(() => round2(unresolvedDiffRows.value.reduce((a, r) => a + (r.diff || 0), 0)))
const recEditable = computed(() => !!p.value && ['待接收', '待核对', '差异中'].indexOf(p.value.status) >= 0)

function personMain(l) {
  if (!l.headCount) return '非人头'
  return l.personName || '—'
}
function personSub(l) {
  if (!l.headCount) return `按${l.unit || '笔'}计价`
  return `${l.idNo || '—'}${l.personState === '离职' ? ' · 离职' : ''}`
}
function kindLabel(r) {
  return r.kind === '差异' ? '有差异' : r.kind
}
function decisionLabel(way) {
  if (way === 'accept') return '已接受供应商金额'
  if (way === 'refuse') return '已拒付，维持系统值'
  if (way === 'next') return '转下期挂账'
  if (way === 'net') return '按净额谈定通过'
  return '已处理'
}

/* 差异裁决 */
const diffOpen = ref(false)
const diffTargets = ref([])
const diffError = ref('')
const diffForm = reactive({ reason: '', way: 'accept' })
const diffRows = computed(() => rec.value.filter((r) => diffTargets.value.indexOf(r.line.id) >= 0))
const diffTotal = computed(() => round2(diffRows.value.reduce((a, r) => a + (r.baseDiff || 0), 0)))
const diffAdjust = computed(() => (diffForm.way === 'accept' ? round2(-diffTotal.value) : 0))
function openDiff(rows) {
  if (!rows || !rows.length) return
  diffTargets.value = rows.map((r) => r.line.id)
  diffError.value = ''
  diffForm.way = 'accept'
  const first = rows[0]
  const reason = p.value && p.value.diffReason ? p.value.diffReason : ''
  const match = DIFF_REASONS.find((x) => reason.indexOf(x) >= 0 || x.indexOf(reason) >= 0)
  diffForm.reason = match || ''
  diffOpen.value = true
}
function submitDiff() {
  diffError.value = ''
  if (!diffForm.reason) {
    diffError.value = '请选择差异原因'
    return
  }
  const res = store.adjudicateLines(props.billId, diffTargets.value, diffForm.way, diffForm.reason)
  if (!res.ok) {
    diffError.value = res.msg
    return
  }
  diffOpen.value = false
  if (!res.count) {
    toastWarn('所选行已处理，无需重复裁决')
    return
  }
  if (diffForm.way === 'accept') {
    toastOk(`已接受供应商金额：${res.count} 行，应付调整 ${moneySC(-res.adjusted)}，应收保持不变`)
  } else if (diffForm.way === 'refuse') {
    toastOk(`已拒付：${res.count} 行，维持系统应付值`)
  } else {
    toastOk(`${res.count} 行已转下期挂账`)
  }
}

/* 无基准指定批次 */
const noBaseOpen = ref(false)
const noBaseRow = ref(null)
const noBaseBiz = ref('')
const noBaseError = ref('')
function openNoBase(r) {
  noBaseRow.value = r
  noBaseBiz.value = ''
  noBaseError.value = ''
  noBaseOpen.value = true
}
function submitNoBase() {
  noBaseError.value = ''
  if (!noBaseBiz.value) {
    noBaseError.value = '请选择业务批次'
    return
  }
  const res = store.assignLineBiz(noBaseRow.value.line.id, noBaseBiz.value)
  if (!res.ok) {
    noBaseError.value = res.msg
    return
  }
  noBaseOpen.value = false
  toastOk(`已指定业务批次 ${noBaseBiz.value}，该行已归入对应业务单元`)
}

/* 登记差异 */
const regDiffOpen = ref(false)
const regDiffForm = reactive({ amount: '', reason: '' })
const regDiffErr = reactive({ amount: '', reason: '' })
function openRegisterDiff() {
  regDiffErr.amount = ''
  regDiffErr.reason = ''
  regDiffForm.amount = p.value && p.value.diff ? String(p.value.diff) : ''
  regDiffForm.reason = p.value ? p.value.diffReason || '' : ''
  regDiffOpen.value = true
}
function submitRegisterDiff() {
  regDiffErr.amount = ''
  regDiffErr.reason = ''
  const amt = Number(regDiffForm.amount)
  let ok = true
  if (!regDiffForm.amount || !Number.isFinite(amt) || amt === 0) {
    regDiffErr.amount = '请填写非 0 的差异金额'
    ok = false
  }
  if (!regDiffForm.reason.trim()) {
    regDiffErr.reason = '请填写差异原因'
    ok = false
  }
  if (!ok) return
  const res = store.registerDiff(props.billId, amt, regDiffForm.reason)
  if (!res.ok) {
    regDiffErr.amount = res.msg
    return
  }
  regDiffOpen.value = false
  toastOk(`差异 ${moneySC(res.bill.diff)} 已登记，账单挂起待供应商确认`)
}

/* 核对确认 */
const matchOpen = ref(false)
const hasDiff = computed(() => !!p.value && !!p.value.diff)
function openMatch() {
  if (!st.value.done) {
    toastWarn('认领未完成，不能生成应付确认')
    return
  }
  if (!recEditable.value) {
    toastWarn(`${props.billId} 当前为「${p.value ? p.value.status : ''}」，无需再核对`)
    return
  }
  matchOpen.value = true
}
function submitMatch(hold) {
  const res = store.confirmReconcile(props.billId, { hold })
  matchOpen.value = false
  if (!res.ok) {
    toastWarn(res.msg)
    return
  }
  if (hold) {
    toastWarn(`${res.bill.id} 已挂起为差异中，差异未清不可付款`)
  } else {
    toastOk(`${res.bill.id} 核对通过，应付 ${moneySC(net.value)}，可提付款申请`)
    activeTab.value = 'pay'
  }
}

/* ------------------------------ 付款 ------------------------------ */
const blockedMsg = computed(() => {
  if (!p.value) return ''
  if (!st.value.done) return '认领未完成（还有异常行未处理），认领不完成不进付款池。'
  if (p.value.status === '差异中') return '存在未裁决差异，应付金额未锁定，暂不能付款。'
  if (p.value.status === '待核对') return '尚未核对确认，先完成核对。'
  if (p.value.status === '待接收') return '账单尚未接收确认，先完成核对。'
  if (p.value.status === '付款失败') return '最近一笔付款失败，请点击「重试付款」恢复后重新发起。'
  return ''
})
const acctBlocked = computed(() => {
  if (!p.value || !sup.value) return false
  return !!p.value.bankName && (sup.value.bankName !== p.value.bankName || sup.value.account !== p.value.account)
})
const voidable = computed(() => {
  if (!p.value) return false
  return ['待接收', '待核对', '差异中'].indexOf(p.value.status) >= 0 && paySt.value.paid <= 0 && !p.value.invoiceNo
})

const payOpen = ref(false)
const unarchivedOpen = ref(false)
const acctOpen = ref(false)

function doRequestPayment() {
  if (!sup.value) {
    unarchivedOpen.value = true
    return
  }
  const res = store.requestPayment(props.billId)
  if (!res.ok) {
    if (res.reason === 'unarchived') {
      unarchivedOpen.value = true
      return
    }
    toastWarn(res.msg)
    return
  }
  toastOk(`${res.bill.id} 已提付款申请，金额 ${moneySC(net.value)}，到期 ${res.bill.dueDate || '—'}`)
}
function openPay() {
  if (acctBlocked.value) {
    toastErr('收款账户与主数据不一致，已阻断付款')
    acctOpen.value = true
    return
  }
  payOpen.value = true
}
function doRetry() {
  const res = store.retryPayment(props.billId)
  if (!res.ok) {
    toastWarn(res.msg)
    return
  }
  toastOk('已重置为待付款，可重新发起')
}

/* 发票 / 红冲 / 作废 */
const invoiceOpen = ref(false)
const invoiceForm = reactive({ invoiceNo: '', invoiceDate: '', invoiceType: '' })
const invoiceErr = reactive({ invoiceNo: '' })
function taxOf(bill) {
  return round2((bill.lines || []).reduce((s, l) => {
    const r = Number(l.taxRate || 0)
    return r ? s + (Number(l.amount || 0) / (1 + r / 100)) * r / 100 : s
  }, 0))
}
function openInvoice() {
  invoiceErr.invoiceNo = ''
  invoiceForm.invoiceNo = ''
  invoiceForm.invoiceDate = today()
  invoiceForm.invoiceType = (p.value && p.value.invoiceType) || (sup.value ? sup.value.invoice : INVOICE_TYPES[0])
  invoiceOpen.value = true
}
function submitInvoice() {
  invoiceErr.invoiceNo = ''
  if (!invoiceForm.invoiceNo.trim()) {
    invoiceErr.invoiceNo = '请填写发票号码'
    return
  }
  const res = store.registerInvoice(props.billId, { ...invoiceForm })
  if (!res.ok) {
    if (res.field === 'invoiceNo') invoiceErr.invoiceNo = res.msg
    else toastWarn(res.msg)
    return
  }
  invoiceOpen.value = false
  toastOk(`进项发票 ${res.bill.invoiceNo} 已登记，进项税 ${moneySC(taxOf(res.bill))} 计入 ${res.bill.invoiceMonth}`)
}

const redOpen = ref(false)
const redForm = reactive({ reason: '' })
const redError = ref('')
function openRed() {
  redError.value = ''
  redForm.reason = (p.value && p.value.redReason) || ''
  redOpen.value = true
}
function submitRed() {
  redError.value = ''
  if (!redForm.reason.trim()) {
    redError.value = '请填写红冲原因'
    return
  }
  const res = store.applyRed(props.billId, redForm.reason)
  if (!res.ok) {
    toastWarn(res.msg)
    return
  }
  redOpen.value = false
  toastOk(`${res.bill.id} 已转待红冲，需供应商开具红字发票；净应付不变`)
}
function doRedDone() {
  const res = store.confirmRedDone(props.billId)
  if (!res.ok) {
    toastWarn(res.msg)
    return
  }
  toastOk(`${res.bill.id} 已收到红字发票，冲回 ${moneySC(Math.abs(net.value))}，净应付已下降`)
}

const voidOpen = ref(false)
function submitVoid() {
  const res = store.voidBill(props.billId)
  if (!res.ok) {
    toastWarn(res.msg)
    return
  }
  voidOpen.value = false
  toastOk(`${res.bill.id} 已作废，业务侧成本事件退回待推`)
}

function goArchive() {
  unarchivedOpen.value = false
  store.requestNewSupplier(p.value.vendorName)
  router.push('/m/supplier/供应商管理')
}

/* 导出 */
function exportDetail() {
  if (!p.value) return
  toastOk(`已导出 ${p.value.id} 全量明细 ${st.value.total} 行，含账单信息 / 业务单元 / 人员明细`)
}

function closeAllModals() {
  linesOpen.value = false
  fixOpen.value = false
  diffOpen.value = false
  noBaseOpen.value = false
  regDiffOpen.value = false
  matchOpen.value = false
  invoiceOpen.value = false
  redOpen.value = false
  voidOpen.value = false
  unarchivedOpen.value = false
  acctOpen.value = false
  payOpen.value = false
}

/* ------------------------------ 成本归集 ------------------------------ */
const goes = computed(() => !!p.value && (p.value.nature === '独立成本' || p.value.nature === '预付核销'))
const timing = computed(() => {
  if (!p.value) return ''
  if (p.value.nature === '独立成本') return '服务所属期（accrualMonth）'
  if (p.value.nature === '预付核销') return '核销时点（consumedAmount）'
  return '不计入'
})
const costItems = computed(() => {
  if (!p.value) return []
  const agg = {}
  const order = []
  ;(p.value.lines || []).forEach((l) => {
    const key = l.projectGroupId ? 'G|' + l.projectGroupId : (l.projectId ? 'P|' + l.projectId : 'X|')
    if (!agg[key]) {
      agg[key] = { key, groupId: l.projectGroupId || '', projectId: l.projectId || '', amount: 0, qty: 0, rows: 0 }
      order.push(key)
    }
    agg[key].amount = round2(agg[key].amount + (Number(l.amount) || 0))
    agg[key].qty += Math.abs(Number(l.unitCount) || 0)
    agg[key].rows += 1
  })
  return order.map((k) => agg[k])
})
function groupOf(id) {
  return store.projectGroups.find((g) => g.code === id || g.id === id) || null
}
function groupMembersOf(groupId) {
  const g = groupOf(groupId)
  if (!g) return []
  return store.groupMembers.filter((m) => m.groupId === g.id)
}
function groupHeadcount(groupId) {
  return groupMembersOf(groupId).reduce((s, m) => s + m.headcount, 0)
}
function projectNameOf(pid) {
  const pm = store.groupMembers.find((m) => m.projectId === pid)
  return pm ? pm.name : pid
}
const drill = computed(() => {
  if (!goes.value || !p.value) return null
  const it = costItems.value.find((x) => x.groupId)
  if (!it) return null
  const g = groupOf(it.groupId)
  const members = g ? groupMembersOf(it.groupId) : []
  const total = members.reduce((s, m) => s + m.headcount, 0)
  if (!total) return null
  return { groupName: g ? g.name : it.groupId, amount: it.amount, members, total }
})
const prepaidRatio = computed(() => {
  if (!p.value || !p.value.totalQty) return 0
  return (Number(p.value.consumedQty) || 0) / Number(p.value.totalQty)
})
</script>
