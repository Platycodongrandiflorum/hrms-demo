<template>
  <div>
    <template v-if="!detailId">
      <SpPageHead
        title="供应商管理"
        desc="社保、商险、弹性福利、健康服务、人才测评等服务供应商的统一台账。供应商档案是账单的成本侧来源：服务细项决定账单行项目，结算方式与账期决定账单生成节奏。列表按创建时间倒序，禁用后不可再关联新业务，历史数据保留。"
      >
        <button type="button" class="ui-btn ui-btn--primary" @click="openNew">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" style="margin-right: 4px"><path d="M12 5v14M5 12h14" /></svg>
          新增供应商
        </button>
      </SpPageHead>

      <div class="sp-statline">
        <div class="sp-statline__item">
          <span class="sp-statline__k">供应商总数</span>
          <span class="sp-statline__v">{{ store.suppliers.length }}</span>
          <span class="sp-statline__foot">含已禁用</span>
        </div>
        <div class="sp-statline__item">
          <span class="sp-statline__k">启用中</span>
          <span class="sp-statline__v sp-statline__v--primary">{{ enabledCount }}</span>
          <span class="sp-statline__foot">可关联新业务</span>
        </div>
        <div class="sp-statline__item">
          <span class="sp-statline__k">覆盖服务类型</span>
          <span class="sp-statline__v">{{ typeKinds }}</span>
          <span class="sp-statline__foot">共 {{ SUPPLIER_TYPES.length }} 类</span>
        </div>
        <div class="sp-statline__item">
          <span class="sp-statline__k">已禁用</span>
          <span class="sp-statline__v" :class="{ 'sp-statline__v--warn': disabledCount }">{{ disabledCount }}</span>
          <span class="sp-statline__foot">暂停合作</span>
        </div>
      </div>

      <div class="sp-card sp-mb" style="padding: 10px 14px">
        <div class="sp-chip-row" style="margin-bottom: 0">
          <span class="sp-muted" style="margin-right: 4px">服务类型</span>
          <button
            type="button"
            class="ui-tag ui-tag--checkable"
            :class="applied.type ? 'ui-tag--outline' : 'ui-tag--primary'"
            @click="pickType('')"
          >全部 · {{ store.suppliers.length }}</button>
          <button
            v-for="t in SUPPLIER_TYPES"
            :key="t"
            type="button"
            class="ui-tag ui-tag--checkable"
            :class="applied.type === t ? 'ui-tag--primary' : 'ui-tag--outline'"
            @click="pickType(t)"
          >{{ t }} · {{ typeCount(t) }}</button>
        </div>
      </div>

      <div class="sp-card">
        <div class="sp-card__body" style="padding-bottom: 10px">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">名称 / 编码</span>
              <input v-model="draft.kw" class="ui-input pv-filter__ctrl" placeholder="名称、编码或信用代码" @keyup.enter="apply" />
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">服务区域</span>
              <input v-model="draft.area" class="ui-input pv-filter__ctrl pv-filter__ctrl--sm" placeholder="如 上海" @keyup.enter="apply" />
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">类型</span>
              <select v-model="draft.type" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="apply">
                <option value="">全部类型</option>
                <option v-for="t in SUPPLIER_TYPES" :key="t" :value="t">{{ t }}</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">状态</span>
              <select v-model="draft.status" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" style="width: 120px" @change="apply">
                <option value="">全部状态</option>
                <option value="启用">启用</option>
                <option value="禁用">禁用</option>
              </select>
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
          </div>
        </div>

        <div class="sp-card__head">
          <span class="sp-card__title">供应商列表</span>
          <span class="sp-card__extra">共 {{ filtered.length }} 家</span>
        </div>
        <div class="sp-table-wrap">
          <table class="ui-table">
            <thead>
              <tr>
                <th>状态</th>
                <th>供应商</th>
                <th>类型</th>
                <th>服务细项</th>
                <th>服务区域</th>
                <th>结算方式</th>
                <th>联系人</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="s in pageRows" :key="s.id">
                <td class="cell-nowrap"><SpTag :text="s.status" /></td>
                <td>
                  <div class="sp-cell-main sp-strong">{{ s.name }}</div>
                  <div class="sp-cell-sub sp-num">{{ s.code }} · {{ s.creditCode || '—' }}</div>
                </td>
                <td><SpTag :text="s.type" /></td>
                <td>
                  <template v-if="s.items.length">
                    <span v-for="it in s.items.slice(0, 2)" :key="it" class="ui-tag ui-tag--outline" style="margin: 1px 4px 1px 0">{{ it }}</span>
                    <span v-if="s.items.length > 2" class="ui-tag ui-tag--outline">+{{ s.items.length - 2 }}</span>
                  </template>
                  <span v-else class="sp-muted">—</span>
                </td>
                <td class="cell-nowrap">{{ s.area || '—' }}</td>
                <td class="cell-nowrap">
                  <div>{{ s.settle }}</div>
                  <div class="sp-cell-sub">{{ s.creditDays ? '账期 ' + s.creditDays + ' 天' : '无账期' }} · {{ s.billing }}</div>
                </td>
                <td class="cell-nowrap">
                  <div>{{ s.contact || '—' }}</div>
                  <div class="sp-cell-sub sp-num">{{ s.phone || '—' }}</div>
                </td>
                <td class="cell-nowrap">
                  <span class="sp-ops">
                    <button type="button" class="ui-btn ui-btn--link" @click="openDetail(s)">详情</button>
                    <button type="button" class="ui-btn ui-btn--link" @click="openEdit(s)">修改</button>
                    <button v-if="s.status === '启用'" type="button" class="ui-btn ui-btn--link sp-link-danger" @click="askDisable(s)">禁用</button>
                    <button v-else type="button" class="ui-btn ui-btn--link" @click="enableSup(s)">启用</button>
                  </span>
                </td>
              </tr>
              <tr v-if="!pageRows.length">
                <td colspan="8"><div class="pv-empty-cell">没有匹配的供应商，调整服务类型、区域或状态后重试</div></td>
              </tr>
            </tbody>
          </table>
        </div>
        <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
      </div>
    </template>

    <template v-else-if="current">
      <SpPageHead :desc="detailDesc">
        <template #title>
          <span>{{ current.name }}</span>
          <SpTag :text="current.status" class="sp-tag-inline" />
        </template>
        <button type="button" class="ui-btn ui-btn--default" @click="detailId = null">返回列表</button>
        <button type="button" class="ui-btn ui-btn--default" @click="openEdit(current)">修改</button>
        <button v-if="current.status === '启用'" type="button" class="ui-btn ui-btn--danger" @click="askDisable(current)">禁用</button>
        <button v-else type="button" class="ui-btn ui-btn--primary" @click="enableSup(current)">启用</button>
      </SpPageHead>

      <div class="detail-grid">
        <div>
          <div class="detail-card">
            <div class="detail-card__head">基础信息</div>
            <div class="detail-card__body">
              <div class="desc-grid">
                <div class="desc-item"><div class="desc-item__label">供应商编码</div><div class="desc-item__value sp-num">{{ current.code }}</div></div>
                <div class="desc-item"><div class="desc-item__label">供应商类型</div><div class="desc-item__value"><SpTag :text="current.type" /></div></div>
                <div class="desc-item"><div class="desc-item__label">服务区域</div><div class="desc-item__value">{{ current.area || '—' }}</div></div>
                <div class="desc-item"><div class="desc-item__label">统一社会信用代码</div><div class="desc-item__value sp-num">{{ current.creditCode || '—' }}</div></div>
                <div class="desc-item"><div class="desc-item__label">合作起始</div><div class="desc-item__value sp-num">{{ current.coopStart || '—' }}</div></div>
                <div class="desc-item"><div class="desc-item__label">创建时间</div><div class="desc-item__value sp-num">{{ current.createdAt || '—' }}</div></div>
                <div class="desc-item"><div class="desc-item__label">创建人</div><div class="desc-item__value">{{ current.creator || '—' }}</div></div>
                <div class="desc-item"><div class="desc-item__label">状态</div><div class="desc-item__value"><SpTag :text="current.status" /></div></div>
              </div>
            </div>
          </div>

          <div class="detail-card">
            <div class="detail-card__head">服务与结算</div>
            <div class="detail-card__body">
              <div class="desc-item" style="margin-bottom: 12px">
                <div class="desc-item__label">服务细项</div>
                <div class="desc-item__value">
                  <template v-if="current.items && current.items.length">
                    <span v-for="it in current.items" :key="it" class="ui-tag ui-tag--outline" style="margin: 0 6px 6px 0">{{ it }}</span>
                  </template>
                  <span v-else>—</span>
                </div>
              </div>
              <div class="desc-grid">
                <div class="desc-item"><div class="desc-item__label">结算方式</div><div class="desc-item__value">{{ current.settle || '—' }}</div></div>
                <div class="desc-item"><div class="desc-item__label">结算周期</div><div class="desc-item__value">{{ current.cycle || '—' }}</div></div>
                <div class="desc-item"><div class="desc-item__label">账期天数</div><div class="desc-item__value">{{ current.creditDays ? current.creditDays + ' 天' : (current.creditDays === 0 ? '0 天（预付）' : '—') }}</div></div>
                <div class="desc-item"><div class="desc-item__label">计费模式</div><div class="desc-item__value">{{ current.billing || '—' }}</div></div>
                <div class="desc-item"><div class="desc-item__label">开票类型</div><div class="desc-item__value">{{ current.invoice || '—' }}</div></div>
                <div class="desc-item"><div class="desc-item__label">服务类型说明</div><div class="desc-item__value">{{ SUPPLIER_TYPE_DESC[current.type] || '—' }}</div></div>
              </div>
            </div>
          </div>

          <div class="detail-card">
            <div class="detail-card__head">收款账户</div>
            <div class="detail-card__body">
              <div class="desc-grid">
                <div class="desc-item"><div class="desc-item__label">收款户名</div><div class="desc-item__value">{{ current.accountName || current.name }}</div></div>
                <div class="desc-item"><div class="desc-item__label">开户行名</div><div class="desc-item__value">{{ current.bankName || '—' }}</div></div>
                <div class="desc-item"><div class="desc-item__label">开户行号</div><div class="desc-item__value sp-num">{{ current.bankNo || '—' }}</div></div>
                <div class="desc-item"><div class="desc-item__label">收款账号</div><div class="desc-item__value sp-num">{{ current.account || '—' }}</div></div>
              </div>
              <div class="info-banner info-banner--warning" style="margin-top: 12px">
                <span class="info-banner__ico">!</span>
                <span>付款前请核对收款户名与账号；账号变更需重新提交开户资料。账单生成时会把账户快照写入账单，避免中途改账号影响历史对账。</span>
              </div>
            </div>
          </div>

          <div v-if="current.remark" class="detail-card">
            <div class="detail-card__head">备注</div>
            <div class="detail-card__body">
              <div class="sp-cell-main" style="color: rgba(0, 0, 0, 0.65); line-height: 1.7">{{ current.remark }}</div>
            </div>
          </div>
        </div>

        <div>
          <div class="detail-card">
            <div class="detail-card__head">合作状态</div>
            <div class="detail-card__body">
              <div class="status-flow">
                <div class="status-flow__row">
                  <span class="status-flow__dot status-flow__dot--on"></span>
                  <div class="status-flow__body">
                    <div class="status-flow__title">当前：{{ current.status }}</div>
                    <div class="status-flow__desc">
                      {{ current.status === '启用' ? '可关联新业务、新员工参保与新账单。' : '已停止新业务，历史账单与参保数据保留，可随时重新启用。' }}
                    </div>
                  </div>
                </div>
                <div class="status-flow__row">
                  <span class="status-flow__dot"></span>
                  <div class="status-flow__body">
                    <div class="status-flow__title">结算节奏</div>
                    <div class="status-flow__desc">{{ current.cycle }} · {{ current.settle }}{{ current.creditDays ? ' · 账期 ' + current.creditDays + ' 天' : '' }}</div>
                  </div>
                </div>
                <div class="status-flow__row">
                  <span class="status-flow__dot"></span>
                  <div class="status-flow__body">
                    <div class="status-flow__title">同类供应商</div>
                    <div class="status-flow__desc">{{ sameTypeNames.length ? sameTypeNames.join('、') : '暂无同类可比价供应商' }}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="detail-card">
            <div class="detail-card__head">往来账单（应付）</div>
            <div class="detail-card__body">
              <div class="desc-grid">
                <div class="desc-item"><div class="desc-item__label">对账单</div><div class="desc-item__value">{{ myPays.length }} 张</div></div>
                <div class="desc-item"><div class="desc-item__label">净应付</div><div class="desc-item__value sp-num"><b>{{ moneySC(myAgg.total) }}</b></div></div>
                <div class="desc-item"><div class="desc-item__label">已付款</div><div class="desc-item__value sp-num">{{ moneySC(myAgg.paid) }}</div></div>
                <div class="desc-item"><div class="desc-item__label">待付款</div><div class="desc-item__value sp-num">{{ moneySC(myAgg.ready) }}</div></div>
                <div class="desc-item"><div class="desc-item__label">未到票</div><div class="desc-item__value sp-num">{{ moneySC(myAgg.noinv) }}</div></div>
                <div class="desc-item">
                  <div class="desc-item__label">待红冲</div>
                  <div class="desc-item__value sp-num">
                    <span v-if="myAgg.red > 0" class="sp-money-danger">{{ moneySC(myAgg.red) }}</span>
                    <span v-else>—</span>
                  </div>
                </div>
              </div>
              <div v-if="myPays.length" style="margin-top: 12px">
                <div v-for="x in myPays.slice(0, 3)" :key="x.id" class="sp-desc-row" style="padding: 5px 0; border-bottom: 1px solid var(--divider-color, #f0f0f0)">
                  <span>
                    <button type="button" class="sp-link-btn" @click="openBill(x)">{{ x.id }}</button>
                    <span class="sp-muted"> · {{ x.month }}</span>
                  </span>
                  <span class="sp-desc-row__v">
                    {{ moneySC(store.payNetOf(x)) }}
                    <SpTag :text="store.payTagOf(x.id)" class="sp-tag-inline" />
                  </span>
                </div>
              </div>
              <div v-else class="info-banner" style="margin-top: 12px">
                <span class="info-banner__ico">i</span>
                <span>暂无应付往来。供应商开出的对账单在此登记后可核对、付款与取票。</span>
              </div>
              <button type="button" class="ui-btn ui-btn--default ui-btn--block" style="margin-top: 10px" @click="goPayables">查看全部对账单</button>
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- 新增 / 修改供应商 -->
    <UiModal v-model="formOpen" :title="formMode === 'new' ? '新增供应商' : '修改供应商'" size="xl">
      <div class="sp-muted sp-mb">{{ formMode === 'new' ? '按服务类型建档，账单行项目将引用服务细项' : (formId + ' · ' + form.name) }}</div>
      <div class="form-section">
        <div class="form-section__title">基础信息</div>
        <div class="form-section__grid">
          <div class="ui-field span2">
            <label class="ui-field__label ui-field__label--required">供应商名称</label>
            <input v-model="form.name" class="ui-input" :class="{ 'ui-input--error': errors.name }" placeholder="营业执照全称" />
            <div v-if="errors.name" class="sp-form-error">{{ errors.name }}</div>
          </div>
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">供应商类型</label>
            <select v-model="form.type" class="ui-select" @change="onTypeChange">
              <option v-for="t in SUPPLIER_TYPES" :key="t" :value="t">{{ t }}</option>
            </select>
            <div class="sp-muted" style="margin-top: 3px">类型决定可选服务细项，切换类型会清空已选细项并带出默认结算方式</div>
          </div>
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">服务区域</label>
            <input v-model="form.area" class="ui-input" :class="{ 'ui-input--error': errors.area }" placeholder="如 上海、苏州；全国" />
            <div v-if="errors.area" class="sp-form-error">{{ errors.area }}</div>
            <div v-else class="sp-muted" style="margin-top: 3px">可填多个城市，用于按城市匹配代缴与落地服务</div>
          </div>
          <div class="ui-field">
            <label class="ui-field__label">统一社会信用代码</label>
            <input v-model="form.creditCode" class="ui-input" :class="{ 'ui-input--error': errors.creditCode }" placeholder="18 位字母数字" maxlength="18" />
            <div v-if="errors.creditCode" class="sp-form-error">{{ errors.creditCode }}</div>
          </div>
          <div class="ui-field">
            <label class="ui-field__label">合作起始日期</label>
            <input v-model="form.coopStart" type="date" class="ui-input" />
          </div>
        </div>
      </div>

      <div class="form-section">
        <div class="form-section__title">服务与结算</div>
        <div class="form-section__grid">
          <div class="ui-field span2">
            <label class="ui-field__label ui-field__label--required">服务细项</label>
            <div class="sp-check-row" :class="{ 'sp-check-row--error': errors.items }">
              <label v-for="it in typeItems" :key="it" class="ui-check">
                <input v-model="form.items" type="checkbox" :value="it" />
                <span class="ui-check__box"></span>
                <span>{{ it }}</span>
              </label>
              <span v-if="!typeItems.length" class="sp-muted">该类型暂无可选细项</span>
            </div>
            <div v-if="errors.items" class="sp-form-error">{{ errors.items }}</div>
            <div v-else class="sp-muted" style="margin-top: 3px">账单行项目按服务细项归集，是生成收款 / 付款账单的最小子单元</div>
          </div>
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">结算方式</label>
            <select v-model="form.settle" class="ui-select">
              <option v-for="s in SETTLE_METHODS" :key="s" :value="s">{{ s }}</option>
            </select>
          </div>
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">结算周期</label>
            <select v-model="form.cycle" class="ui-select">
              <option v-for="c in SETTLE_CYCLES" :key="c" :value="c">{{ c }}</option>
            </select>
          </div>
          <div class="ui-field">
            <label class="ui-field__label">账期天数</label>
            <input v-model="form.creditDays" type="number" min="0" max="365" class="ui-input" :class="{ 'ui-input--error': errors.creditDays }" placeholder="如 30" />
            <div v-if="errors.creditDays" class="sp-form-error">{{ errors.creditDays }}</div>
            <div v-else class="sp-muted" style="margin-top: 3px">自账单确认日起算；预付填 0</div>
          </div>
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">计费模式</label>
            <select v-model="form.billing" class="ui-select">
              <option v-for="b in BILLING_MODES" :key="b" :value="b">{{ b }}</option>
            </select>
          </div>
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">开票类型</label>
            <select v-model="form.invoice" class="ui-select">
              <option v-for="i in INVOICE_TYPES" :key="i" :value="i">{{ i }}</option>
            </select>
          </div>
        </div>
      </div>

      <div class="form-section">
        <div class="form-section__title">收款账户与开票资料</div>
        <div class="form-section__grid">
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">收款户名</label>
            <input v-model="form.accountName" class="ui-input" :class="{ 'ui-input--error': errors.accountName }" placeholder="与营业执照一致" />
            <div v-if="errors.accountName" class="sp-form-error">{{ errors.accountName }}</div>
          </div>
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">开户行名</label>
            <input v-model="form.bankName" class="ui-input" :class="{ 'ui-input--error': errors.bankName }" placeholder="如 中国银行上海张江支行" />
            <div v-if="errors.bankName" class="sp-form-error">{{ errors.bankName }}</div>
          </div>
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">开户行号</label>
            <input v-model="form.bankNo" class="ui-input" :class="{ 'ui-input--error': errors.bankNo }" placeholder="8-15 位联行号" />
            <div v-if="errors.bankNo" class="sp-form-error">{{ errors.bankNo }}</div>
          </div>
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">收款账号</label>
            <input v-model="form.account" class="ui-input" :class="{ 'ui-input--error': errors.account }" placeholder="对公账户，8-25 位数字" />
            <div v-if="errors.account" class="sp-form-error">{{ errors.account }}</div>
          </div>
          <div class="ui-field span2">
            <label class="ui-field__label">注册 / 办公地址</label>
            <input v-model="form.address" class="ui-input" placeholder="地址" />
          </div>
        </div>
      </div>

      <div class="form-section">
        <div class="form-section__title">联系人</div>
        <div class="form-section__grid">
          <div class="ui-field">
            <label class="ui-field__label">联系人</label>
            <input v-model="form.contact" class="ui-input" placeholder="对接人姓名" />
          </div>
          <div class="ui-field">
            <label class="ui-field__label">联系电话</label>
            <input v-model="form.phone" class="ui-input" :class="{ 'ui-input--error': errors.phone }" placeholder="11 位手机号" maxlength="11" />
            <div v-if="errors.phone" class="sp-form-error">{{ errors.phone }}</div>
          </div>
          <div class="ui-field span2">
            <label class="ui-field__label">备注</label>
            <textarea v-model="form.remark" class="ui-textarea" rows="3" placeholder="合作范围、结算口径、申报截止日等注意事项"></textarea>
          </div>
        </div>
      </div>

      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="formOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="save">{{ formMode === 'new' ? '确认新增' : '保存修改' }}</button>
      </template>
    </UiModal>

    <!-- 禁用确认 -->
    <UiModal v-model="disableOpen" title="禁用供应商">
      <template v-if="disableTarget">
        <div class="sp-muted sp-mb">{{ disableTarget.code }} · {{ disableTarget.name }}</div>
        <div class="info-banner info-banner--warning">
          <span class="info-banner__ico">!</span>
          <span>禁用后该供应商不可再关联新业务与新账单，历史结算、参保台账与账单数据保留；可随时重新启用。</span>
        </div>
        <div class="sp-muted sp-mt">如只是暂停合作，禁用比删除更合适。</div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="disableOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--danger" @click="confirmDisable">确认禁用</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import SpPageHead from '../components/SpPageHead.vue'
import SpTag from '../components/SpTag.vue'
import { useSupplierStore } from '@/stores/supplier'
import {
  BILLING_MODES,
  DEFAULT_SETTLE,
  INVOICE_TYPES,
  SERVICE_ITEMS,
  SETTLE_CYCLES,
  SETTLE_METHODS,
  SUPPLIER_TYPES,
  SUPPLIER_TYPE_DESC
} from '@/data/supplier'
import { toastOk, toastWarn, toastErr } from '@/utils/toast'
import { today } from '@/utils/bizFormat'
import { moneySC } from '../shared'

const store = useSupplierStore()
const router = useRouter()

const draft = reactive({ kw: '', type: '', area: '', status: '' })
const applied = reactive({ kw: '', type: '', area: '', status: '' })
const page = ref(1)
const size = ref(10)
const detailId = ref(null)

const enabledCount = computed(() => store.suppliers.filter((s) => s.status === '启用').length)
const disabledCount = computed(() => store.suppliers.length - enabledCount.value)
const typeKinds = computed(() => new Set(store.suppliers.map((s) => s.type)).size)
function typeCount(t) {
  return store.suppliers.filter((s) => s.type === t).length
}

const filtered = computed(() =>
  store.suppliers
    .filter((s) => {
      if (applied.kw) {
        const hay = s.name + s.code + (s.creditCode || '')
        if (hay.indexOf(applied.kw) < 0) return false
      }
      if (applied.type && s.type !== applied.type) return false
      if (applied.area && (s.area || '').indexOf(applied.area) < 0) return false
      if (applied.status && s.status !== applied.status) return false
      return true
    })
    .slice()
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0))
)
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

function apply() {
  applied.kw = draft.kw.trim()
  applied.type = draft.type
  applied.area = draft.area.trim()
  applied.status = draft.status
  page.value = 1
}
function reset() {
  draft.kw = ''
  draft.type = ''
  draft.area = ''
  draft.status = ''
  apply()
}
function pickType(t) {
  draft.type = t
  apply()
}

function openDetail(s) {
  detailId.value = s.id
  window.scrollTo(0, 0)
}

const current = computed(() => (detailId.value ? store.supplierById(detailId.value) : null))
const detailDesc = computed(() => {
  if (!current.value) return ''
  const s = current.value
  return `${s.code} · ${s.type} · 服务区域 ${s.area || '—'} · 合作起始 ${s.coopStart || '—'}`
})
const sameTypeNames = computed(() => {
  if (!current.value) return []
  return store.suppliers.filter((x) => x.type === current.value.type && x.id !== current.value.id).map((x) => x.name)
})
const myPays = computed(() => (detailId.value ? store.supplierPayablesOf(detailId.value) : []))
const myAgg = computed(() => (detailId.value ? store.supplierPayAggOf(detailId.value) : { total: 0, paid: 0, ready: 0, noinv: 0, red: 0, count: 0 }))

function openBill(bill) {
  store.requestOpenBill(bill.id, 'claim')
  router.push('/m/supplier/供应商账单')
}
function goPayables() {
  router.push('/m/supplier/供应商账单')
}

/* ------------------------------ 表单 ------------------------------ */
const formOpen = ref(false)
const formMode = ref('new')
const formId = ref('')
const form = reactive({ items: [] })
const errors = reactive({
  name: '', area: '', items: '', creditDays: '', accountName: '', bankName: '', bankNo: '', account: '', phone: '', creditCode: ''
})
const typeItems = computed(() => SERVICE_ITEMS[form.type] || [])

function blank() {
  return {
    name: '',
    type: '社保供应商',
    creditCode: '',
    items: [],
    area: '',
    address: '',
    settle: DEFAULT_SETTLE['社保供应商'] || '月结（账期）',
    cycle: '自然月',
    creditDays: 30,
    billing: '按人头',
    invoice: '增值税专用发票（6%）',
    contact: '',
    phone: '',
    accountName: '',
    bankName: '',
    bankNo: '',
    account: '',
    coopStart: today(),
    remark: ''
  }
}
function clearErrors() {
  Object.keys(errors).forEach((k) => { errors[k] = '' })
}
function openNew() {
  formMode.value = 'new'
  formId.value = ''
  Object.keys(form).forEach((k) => delete form[k])
  Object.assign(form, blank())
  clearErrors()
  formOpen.value = true
}
function openEdit(s) {
  formMode.value = 'edit'
  formId.value = s.id
  Object.keys(form).forEach((k) => delete form[k])
  const b = blank()
  Object.assign(form, {
    name: s.name,
    type: s.type,
    creditCode: s.creditCode || '',
    items: [...(s.items || [])],
    area: s.area || '',
    address: s.address || '',
    settle: s.settle || b.settle,
    cycle: s.cycle || b.cycle,
    creditDays: s.creditDays == null ? '' : s.creditDays,
    billing: s.billing || b.billing,
    invoice: s.invoice || b.invoice,
    contact: s.contact || '',
    phone: s.phone || '',
    accountName: s.accountName || '',
    bankName: s.bankName || '',
    bankNo: s.bankNo || '',
    account: s.account || '',
    coopStart: s.coopStart || b.coopStart,
    remark: s.remark || ''
  })
  clearErrors()
  formOpen.value = true
}
function onTypeChange() {
  form.items = []
  if (DEFAULT_SETTLE[form.type]) form.settle = DEFAULT_SETTLE[form.type]
  errors.items = ''
}

function save() {
  clearErrors()
  const name = String(form.name || '').trim()
  const area = String(form.area || '').trim()
  const items = Array.isArray(form.items) ? form.items : []
  const daysRaw = form.creditDays
  const days = Number(daysRaw)
  const accName = String(form.accountName || '').trim()
  const bank = String(form.bankName || '').trim()
  const bankNo = String(form.bankNo || '').trim()
  const account = String(form.account || '').trim()
  const phone = String(form.phone || '').trim()
  const credit = String(form.creditCode || '').trim()
  let ok = true

  if (!name) {
    errors.name = '请填写供应商名称'
    ok = false
  } else if (store.suppliers.some((s) => s.name === name && s.id !== formId.value)) {
    errors.name = '该供应商已存在，请勿重复建档'
    ok = false
  }
  if (!area) {
    errors.area = '请填写服务区域'
    ok = false
  }
  if (!items.length) {
    errors.items = '至少勾选一个服务细项，账单行项目按此归集'
    ok = false
  }
  if (daysRaw === '' || daysRaw == null || Number.isNaN(days) || days < 0 || days > 365) {
    errors.creditDays = '账期天数应为 0-365 的数字'
    ok = false
  }
  if (!accName) {
    errors.accountName = '请填写收款户名'
    ok = false
  }
  if (!bank) {
    errors.bankName = '请填写开户行名'
    ok = false
  }
  if (!bankNo) {
    errors.bankNo = '请填写开户行号'
    ok = false
  } else if (!/^\d{8,15}$/.test(bankNo)) {
    errors.bankNo = '开户行号应为 8-15 位数字'
    ok = false
  }
  if (!account) {
    errors.account = '请填写收款账号'
    ok = false
  } else if (!/^\d{8,25}$/.test(account)) {
    errors.account = '收款账号应为 8-25 位数字'
    ok = false
  }
  if (phone && !/^1\d{10}$/.test(phone)) {
    errors.phone = '请输入 11 位手机号'
    ok = false
  }
  if (credit && !/^[0-9A-Z]{18}$/.test(credit)) {
    errors.creditCode = '统一社会信用代码为 18 位字母或数字'
    ok = false
  }
  if (!ok) {
    toastErr('请检查表单中标红的字段')
    return
  }

  const payload = {
    name,
    type: form.type,
    area,
    items,
    creditCode: credit,
    coopStart: form.coopStart || '',
    settle: form.settle,
    cycle: form.cycle,
    creditDays: days,
    billing: form.billing,
    invoice: form.invoice,
    bankName: bank,
    bankNo,
    account,
    accountName: accName,
    contact: String(form.contact || '').trim(),
    phone,
    address: String(form.address || '').trim(),
    remark: String(form.remark || '').trim()
  }
  if (formMode.value === 'new') {
    const sup = store.addSupplier(payload)
    formOpen.value = false
    toastOk(`供应商已建档：${sup.name}（${sup.code}）`)
  } else {
    store.updateSupplier(formId.value, payload)
    formOpen.value = false
    toastOk('供应商信息已更新')
  }
}

/* ------------------------------ 启用 / 禁用 ------------------------------ */
const disableOpen = ref(false)
const disableTarget = ref(null)
function askDisable(s) {
  disableTarget.value = s
  disableOpen.value = true
}
function confirmDisable() {
  if (!disableTarget.value) return
  const s = store.setSupplierStatus(disableTarget.value.id, '禁用')
  disableOpen.value = false
  if (s) toastWarn(`供应商「${s.name}」已禁用`)
}
function enableSup(s) {
  store.setSupplierStatus(s.id, '启用')
  toastOk(`供应商「${s.name}」已启用`)
}

onMounted(() => {
  const pid = store.consumePendingSupplier()
  if (pid && store.supplierById(pid)) detailId.value = pid
  const newName = store.consumePendingSupplierName()
  if (newName) {
    openNew()
    form.name = newName
  }
})
</script>
