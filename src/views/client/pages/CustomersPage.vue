<template>
  <div>
    <template v-if="!detailId">
      <PageHead title="我的客户">
        <button type="button" class="ui-btn ui-btn--primary" @click="openNew">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14" /></svg>
          创建客户
        </button>
      </PageHead>

      <div class="ui-card" style="margin-bottom: 12px">
        <div class="ui-card__body">
          <div class="pv-sum">
            <div class="pv-sum__item">
              <div class="pv-sum__num">{{ myCustomers.length }}</div>
              <div class="pv-sum__label">我的客户</div>
            </div>
            <div class="pv-sum__item pv-sum__item--ok">
              <div class="pv-sum__num">{{ cooperating }}</div>
              <div class="pv-sum__label">合作中</div>
            </div>
            <div class="pv-sum__item">
              <div class="pv-sum__num">{{ monthNew }}</div>
              <div class="pv-sum__label">本月新增</div>
            </div>
            <div class="pv-sum__item">
              <div class="pv-sum__num">{{ blacklist }}</div>
              <div class="pv-sum__label">黑名单</div>
            </div>
          </div>
        </div>
      </div>

      <div class="ui-card">
        <div class="ui-card__body" style="padding-bottom: 16px">
          <div class="pv-toolbar">
            <div class="pv-filters">
              <div class="pv-filter">
                <span class="pv-filter__label">客户名称</span>
                <input v-model="draft.kw" class="ui-input pv-filter__ctrl" placeholder="名称或信用代码" @keyup.enter="apply" />
              </div>
              <div class="pv-filter">
                <span class="pv-filter__label">状态</span>
                <div class="pv-filter__ctrl">
                  <select v-model="draft.status" class="ui-select" @change="apply">
                    <option value="">全部状态</option>
                    <option value="合作中">合作中</option>
                    <option value="暂停合作">暂停合作</option>
                    <option value="黑名单">黑名单</option>
                  </select>
                </div>
              </div>
              <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
              <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
            </div>
          </div>
        </div>

        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead>
              <tr>
                <th>公司名称 / 信用代码</th>
                <th>城市</th>
                <th>行业</th>
                <th>规模</th>
                <th>联系人 / 电话</th>
                <th>来源 / 说明</th>
                <th>信用</th>
                <th>状态</th>
                <th>创建时间</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="c in pageRows" :key="c.id">
                <td>
                  <div class="pv-cell">
                    <div class="pv-cell__main pv-strong">{{ c.name }}</div>
                    <div class="pv-cell__sub pv-num">{{ c.code }}</div>
                  </div>
                </td>
                <td>{{ c.city }}</td>
                <td>{{ c.industry }}</td>
                <td class="pv-num">{{ c.scale }}</td>
                <td>
                  <div class="pv-cell">
                    <div>{{ c.contact }}</div>
                    <div class="pv-cell__sub pv-num">{{ c.phone }}</div>
                  </div>
                </td>
                <td>
                  <div class="pv-cell">
                    <div>{{ c.source }}</div>
                    <div class="pv-cell__sub">{{ c.sourceNote || '—' }}</div>
                  </div>
                </td>
                <td><span class="ui-tag" :class="c.credit === 'A' ? 'ui-tag--primary' : 'ui-tag--outline'">{{ c.credit }} 类</span></td>
                <td><UiTag :text="c.status" :type="c.status === '合作中' ? 'success' : c.status === '黑名单' ? 'error' : 'default'" /></td>
                <td class="pv-num">{{ c.created }}</td>
                <td>
                  <div class="pv-ops">
                    <button type="button" class="ui-btn ui-btn--link" @click="openDetail(c)">详情</button>
                    <button type="button" class="ui-btn ui-btn--link" @click="openEdit(c)">编辑</button>
                    <button type="button" class="ui-btn ui-btn--link" style="color: var(--palette-error-6)" @click="askRemoveCustomer(c)">删除</button>
                  </div>
                </td>
              </tr>
              <tr v-if="!pageRows.length">
                <td colspan="10"><div class="pv-empty-cell">没有符合条件的客户</div></td>
              </tr>
            </tbody>
          </table>
        </div>
        <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
      </div>
    </template>

    <template v-else>
      <button type="button" class="pv-detail-back" @click="backToList">← 返回客户列表</button>
      <div class="pv-detail-head" style="margin-top: 10px">
        <div>
          <div class="pv-detail-name">
            {{ current.name }}
            <UiTag :text="current.status" :type="current.status === '合作中' ? 'success' : current.status === '黑名单' ? 'error' : 'default'" />
            <span class="ui-tag ui-tag--outline" style="margin-left: 6px">{{ current.credit }} 类</span>
          </div>
          <div class="pv-detail-sub">
            客户编号 {{ current.id }} · 信用代码 {{ current.code }} · {{ current.industry }} · {{ current.scale }} · {{ current.city }} · 客户经理 {{ current.owner }} · 合作始于 {{ String(current.created || '').slice(0, 10) }}
          </div>
        </div>
        <div style="display: flex; gap: 8px">
          <button type="button" class="ui-btn ui-btn--default" @click="backToList">返回列表</button>
          <button type="button" class="ui-btn ui-btn--default" @click="openEdit(current)">编辑</button>
          <button type="button" class="ui-btn ui-btn--primary" @click="openContract">新建合同</button>
        </div>
      </div>

      <div class="ui-card">
        <div class="ui-card__body">
          <div class="pv-sum pv-sum--5">
            <div class="pv-sum__item"><div class="pv-sum__num">{{ detailData.contracts.length }}</div><div class="pv-sum__label">合同数</div></div>
            <div class="pv-sum__item"><div class="pv-sum__num">{{ detailData.plans.length }}</div><div class="pv-sum__label">服务方案</div></div>
            <div class="pv-sum__item"><div class="pv-sum__num">{{ wan(contractAmount) }}</div><div class="pv-sum__label">累计合同金额</div></div>
            <div class="pv-sum__item"><div class="pv-sum__num">{{ wan(monthBill) }}</div><div class="pv-sum__label">本月应收</div></div>
            <div class="pv-sum__item" :class="balance > 0 ? 'pv-sum__item--warn' : ''"><div class="pv-sum__num">{{ wan(balance) }}</div><div class="pv-sum__label">应收余额</div></div>
          </div>
        </div>
        <div class="pv-detail-tabs">
          <div class="ui-tabs">
            <button
              v-for="tab in TABS"
              :key="tab.key"
              type="button"
              class="ui-tabs__tab"
              :aria-selected="detailTab === tab.key ? 'true' : 'false'"
              @click="detailTab = tab.key"
            >
              {{ tab.label }}
              <span v-if="tabCount(tab.key)" class="tab-count">{{ tabCount(tab.key) }}</span>
            </button>
          </div>
        </div>
        <div class="pv-detail-body">
          <div v-if="detailTab === 'overview'" class="pv-section">
            <div class="detail-grid">
              <div class="detail-col">
                <div class="detail-card">
                  <div class="detail-card__title">基本信息</div>
                  <div class="ui-desc">
                    <div class="ui-desc__item"><div class="ui-desc__label">客户编号</div><div class="ui-desc__value pv-num">{{ current.id }}</div></div>
                    <div class="ui-desc__item"><div class="ui-desc__label">统一信用代码</div><div class="ui-desc__value pv-num">{{ current.code }}</div></div>
                    <div class="ui-desc__item"><div class="ui-desc__label">城市</div><div class="ui-desc__value">{{ current.city }}</div></div>
                    <div class="ui-desc__item"><div class="ui-desc__label">行业</div><div class="ui-desc__value">{{ current.industry }}</div></div>
                    <div class="ui-desc__item"><div class="ui-desc__label">规模</div><div class="ui-desc__value pv-num">{{ current.scale }}</div></div>
                    <div class="ui-desc__item"><div class="ui-desc__label">客户经理</div><div class="ui-desc__value">{{ current.owner }}</div></div>
                    <div class="ui-desc__item"><div class="ui-desc__label">合作始于</div><div class="ui-desc__value pv-num">{{ String(current.created || '').slice(0, 10) }}</div></div>
                    <div class="ui-desc__item"><div class="ui-desc__label">来源</div><div class="ui-desc__value">{{ current.source }}<span v-if="current.sourceNote" class="ui-text--tertiary"> · {{ current.sourceNote }}</span></div></div>
                  </div>
                  <div class="detail-card__block">
                    <div class="ui-desc__label">注册地址</div>
                    <div class="detail-card__text">{{ current.address || '—' }}</div>
                  </div>
                  <div class="detail-card__block">
                    <div class="ui-desc__label">备注</div>
                    <div class="detail-card__text">{{ current.remark || '—' }}</div>
                  </div>
                </div>
              </div>
              <div class="detail-col">
                <div class="detail-card">
                  <div class="detail-card__title">开票与结算信息</div>
                  <div class="ui-desc">
                    <div class="ui-desc__item pv-span-2"><div class="ui-desc__label">发票抬头</div><div class="ui-desc__value">{{ current.invoiceTitle || current.name }}</div></div>
                    <div class="ui-desc__item"><div class="ui-desc__label">开户银行</div><div class="ui-desc__value">{{ current.invoiceBank || '—' }}</div></div>
                    <div class="ui-desc__item"><div class="ui-desc__label">银行账号</div><div class="ui-desc__value pv-num">{{ current.invoiceAcct || '—' }}</div></div>
                    <div class="ui-desc__item"><div class="ui-desc__label">信用等级</div><div class="ui-desc__value">{{ current.credit }} 类</div></div>
                    <div class="ui-desc__item"><div class="ui-desc__label">信用账期</div><div class="ui-desc__value pv-num">{{ current.creditDays }} 天</div></div>
                  </div>
                </div>
                <div class="detail-card">
                  <div class="detail-card__title">主联系人</div>
                  <div v-if="primaryContact" class="contact-card">
                    <div class="contact-card__avatar">{{ primaryContact.name.slice(0, 1) }}</div>
                    <div class="contact-card__info">
                      <div class="contact-card__name">
                        {{ primaryContact.name }}
                        <span class="ui-tag ui-tag--primary">主联系人</span>
                        <UiTag :text="primaryContact.status" />
                      </div>
                      <div class="contact-card__meta">{{ primaryContact.title || '—' }} · {{ primaryContact.phone }}</div>
                      <div class="contact-card__meta">{{ primaryContact.email || '未填写邮箱' }}</div>
                    </div>
                  </div>
                  <div v-else class="pv-empty-cell">暂未设置主联系人</div>
                  <div class="contact-card__acts">
                    <button type="button" class="ui-btn ui-btn--link" @click="detailTab = 'contacts'">管理联系人</button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div v-else-if="detailTab === 'contacts'" class="pv-section">
            <div class="section-head">
              <div>
                <div class="pv-section__title" style="margin-bottom: 2px">联系人</div>
                <div class="pv-cell__sub">主联系人用于合同与账单对接，每个客户仅保留一位主联系人；主联系人须为在职状态。</div>
              </div>
              <button type="button" class="ui-btn ui-btn--primary ui-btn--sm" @click="openContact()">新增联系人</button>
            </div>
            <div class="pv-table-wrap">
              <table class="ui-table">
                <thead><tr><th>姓名</th><th>职位</th><th>手机号</th><th>邮箱</th><th>主联系人</th><th>状态</th><th>操作</th></tr></thead>
                <tbody>
                  <tr v-for="ct in detailData.contacts" :key="ct.id">
                    <td class="pv-strong">{{ ct.name }}</td>
                    <td>{{ ct.title || '—' }}</td>
                    <td class="pv-num">{{ ct.phone }}</td>
                    <td>{{ ct.email || '—' }}</td>
                    <td><span v-if="ct.isPrimary" class="ui-tag ui-tag--primary">主联系人</span><span v-else>—</span></td>
                    <td><UiTag :text="ct.status" /></td>
                    <td>
                      <div class="pv-ops">
                        <button type="button" class="ui-btn ui-btn--link" @click="openContact(ct)">编辑</button>
                        <button v-if="!ct.isPrimary && ct.status === '在职'" type="button" class="ui-btn ui-btn--link" @click="setPrimary(ct)">设为主联系人</button>
                        <button type="button" class="ui-btn ui-btn--link" @click="toggleContact(ct)">{{ ct.status === '在职' ? '标记离职' : '恢复在职' }}</button>
                        <button type="button" class="ui-btn ui-btn--link" style="color: var(--palette-error-6)" @click="askRemoveContact(ct)">删除</button>
                      </div>
                    </td>
                  </tr>
                  <tr v-if="!detailData.contacts.length"><td colspan="7"><div class="pv-empty-cell">暂无联系人</div></td></tr>
                </tbody>
              </table>
            </div>
          </div>

          <div v-else-if="detailTab === 'contracts'" class="pv-section">
            <div class="pv-section__title">合同</div>
            <div style="margin-bottom: 12px">
              <button type="button" class="ui-btn ui-btn--primary ui-btn--sm" @click="openContract">新建合同</button>
            </div>
            <div class="pv-table-wrap">
              <table class="ui-table">
                <thead><tr><th>合同编号</th><th>合同名称</th><th>业务线</th><th>有效期</th><th>合同金额</th><th>状态</th></tr></thead>
                <tbody>
                  <tr v-for="ct in detailData.contracts" :key="ct.id">
                    <td class="pv-num">{{ ct.code }}</td>
                    <td>{{ ct.name }}</td>
                    <td>{{ ct.bizLine }}</td>
                    <td class="pv-num">{{ ct.from }} ~ {{ ct.to }}</td>
                    <td class="pv-num">￥{{ money(ct.amount) }}</td>
                    <td><UiTag :text="ct.status" /></td>
                  </tr>
                  <tr v-if="!detailData.contracts.length"><td colspan="6"><div class="pv-empty-cell">暂无合同</div></td></tr>
                </tbody>
              </table>
            </div>
          </div>

          <div v-else-if="detailTab === 'plans'" class="pv-section">
            <div class="pv-section__title">服务方案</div>
            <div style="margin-bottom: 12px">
              <button type="button" class="ui-btn ui-btn--primary ui-btn--sm" @click="openPlan">新建服务方案</button>
            </div>
            <div class="pv-table-wrap">
              <table class="ui-table">
                <thead><tr><th>方案编号</th><th>方案名称</th><th>计价项</th><th>有效期</th><th>状态</th></tr></thead>
                <tbody>
                  <tr v-for="p in detailData.plans" :key="p.id">
                    <td class="pv-num">{{ p.code }}</td>
                    <td>
                      <div class="pv-cell">
                        <div class="pv-cell__main">{{ p.name }}</div>
                        <div class="pv-cell__sub">{{ p.bizLine }} · v{{ p.version }}</div>
                      </div>
                    </td>
                    <td class="pv-num">{{ p.items }} 项</td>
                    <td class="pv-num">{{ p.from }} ~ {{ p.to }}</td>
                    <td><UiTag :text="p.status" /></td>
                  </tr>
                  <tr v-if="!detailData.plans.length"><td colspan="5"><div class="pv-empty-cell">暂无服务方案</div></td></tr>
                </tbody>
              </table>
            </div>
          </div>

          <div v-else class="pv-section">
            <div class="pv-section__title">账单</div>
            <div class="pv-table-wrap">
              <table class="ui-table">
                <thead><tr><th>账单编号</th><th>账期</th><th>业务线</th><th>金额</th><th>状态</th></tr></thead>
                <tbody>
                  <tr v-for="b in detailData.bills" :key="b.id">
                    <td class="pv-num">{{ b.code }}</td>
                    <td class="pv-num">{{ b.month }}</td>
                    <td>{{ b.bizLine }}</td>
                    <td class="pv-num">￥{{ money(b.amount) }}</td>
                    <td><UiTag :text="b.status" /></td>
                  </tr>
                  <tr v-if="!detailData.bills.length"><td colspan="5"><div class="pv-empty-cell">暂无账单</div></td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </template>

    <UiModal v-model="formOpen" :title="formMode === 'new' ? '创建客户' : '编辑客户'" size="lg">
      <div class="info-banner" style="margin-bottom: 12px">统一社会信用代码用于客户查重，保存后不可修改。</div>
      <div class="pv-form-grid">
        <div class="ui-field pv-span-2">
          <label class="ui-field__label ui-field__label--required">公司名称</label>
          <input v-model="form.name" class="ui-input" :class="{ 'ui-input--error': errors.name }" placeholder="营业执照上的企业全称" />
          <div v-if="errors.name" class="ui-field__error">{{ errors.name }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">统一社会信用代码</label>
          <input v-model="form.code" class="ui-input" :class="{ 'ui-input--error': errors.code }" :disabled="formMode === 'edit'" placeholder="18 位字母数字" />
          <div v-if="errors.code" class="ui-field__error">{{ errors.code }}</div>
          <div v-else class="ui-field__help">唯一，用于查重与开票</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">客户简称</label>
          <input v-model="form.shortName" class="ui-input" placeholder="列表与单据中的显示名" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">城市</label>
          <select v-model="form.city" class="ui-select"><option v-for="c in CITIES" :key="c" :value="c">{{ c }}</option></select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">行业</label>
          <select v-model="form.industry" class="ui-select"><option v-for="i in INDUSTRIES" :key="i" :value="i">{{ i }}</option></select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">规模</label>
          <select v-model="form.scale" class="ui-select"><option v-for="sc in SCALES" :key="sc" :value="sc">{{ sc }}</option></select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">联系人</label>
          <input v-model="form.contact" class="ui-input" :class="{ 'ui-input--error': errors.contact }" placeholder="对接人姓名" />
          <div v-if="errors.contact" class="ui-field__error">{{ errors.contact }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">联系电话</label>
          <input v-model="form.phone" class="ui-input" :class="{ 'ui-input--error': errors.phone }" placeholder="11 位手机号" />
          <div v-if="errors.phone" class="ui-field__error">{{ errors.phone }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">来源</label>
          <select v-model="form.source" class="ui-select"><option v-for="src in CUST_SOURCES" :key="src" :value="src">{{ src }}</option></select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">来源说明</label>
          <input v-model="form.sourceNote" class="ui-input" placeholder="如转介绍人、活动名称" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">信用等级</label>
          <select v-model="form.credit" class="ui-select"><option>A</option><option>B</option><option>C</option><option>D</option></select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">状态</label>
          <select v-model="form.status" class="ui-select"><option>合作中</option><option>暂停合作</option><option>黑名单</option></select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">账期（天）</label>
          <input v-model.number="form.creditDays" type="number" class="ui-input" :class="{ 'ui-input--error': errors.creditDays }" placeholder="如 30" />
          <div v-if="errors.creditDays" class="ui-field__error">{{ errors.creditDays }}</div>
          <div v-else class="ui-field__help">用于计算账单到期日与账龄</div>
        </div>
        <div class="ui-field pv-span-2">
          <label class="ui-field__label">注册地址</label>
          <input v-model="form.address" class="ui-input" placeholder="与营业执照一致" />
        </div>
        <div class="ui-field pv-span-2" style="font-weight: 600; margin-top: 4px">开票与结算</div>
        <div class="ui-field pv-span-2">
          <label class="ui-field__label">发票抬头</label>
          <input v-model="form.invoiceTitle" class="ui-input" placeholder="默认同公司名称" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">开户银行</label>
          <input v-model="form.invoiceBank" class="ui-input" placeholder="开户行全称" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">银行账号</label>
          <input v-model="form.invoiceAcct" class="ui-input" placeholder="对公账户" />
        </div>
        <div class="ui-field pv-span-2">
          <label class="ui-field__label">备注</label>
          <textarea v-model="form.remark" class="ui-textarea" rows="3" placeholder="服务范围、结算约定等"></textarea>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="formOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="saveCustomer">{{ formMode === 'new' ? '创建客户' : '保存修改' }}</button>
      </template>
    </UiModal>

    <UiModal v-model="contactOpen" :title="contactId ? '编辑联系人' : '新增联系人'" size="lg">
      <div class="pv-form-grid">
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">姓名</label>
          <input v-model="contactForm.name" class="ui-input" :class="{ 'ui-input--error': contactErrors.name }" placeholder="对接人姓名" />
          <div v-if="contactErrors.name" class="ui-field__error">{{ contactErrors.name }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">职位</label>
          <input v-model="contactForm.title" class="ui-input" placeholder="如：人力资源总监" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">手机号</label>
          <input v-model="contactForm.phone" class="ui-input" :class="{ 'ui-input--error': contactErrors.phone }" placeholder="11 位手机号" />
          <div v-if="contactErrors.phone" class="ui-field__error">{{ contactErrors.phone }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">邮箱</label>
          <input v-model="contactForm.email" class="ui-input" placeholder="name@company.com" />
        </div>
        <div class="ui-field">
          <label class="ui-field__label">是否主联系人</label>
          <select v-model="contactForm.isPrimary" class="ui-select">
            <option :value="true">是</option>
            <option :value="false">否</option>
          </select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">状态</label>
          <select v-model="contactForm.status" class="ui-select">
            <option>在职</option><option>离职</option>
          </select>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="contactOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="saveContact">保存</button>
      </template>
    </UiModal>

    <UiModal v-model="contractOpen" title="新建合同" size="lg">
      <div class="pv-form-grid">
        <div class="ui-field pv-span-2">
          <label class="ui-field__label ui-field__label--required">合同名称</label>
          <input v-model="contractForm.name" class="ui-input" :class="{ 'ui-input--error': contractErrors.name }" placeholder="与合同正文标题一致" />
          <div v-if="contractErrors.name" class="ui-field__error">{{ contractErrors.name }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">业务线</label>
          <select v-model="contractForm.bizLine" class="ui-select">
            <option v-for="b in BIZ_LINES" :key="b" :value="b">{{ b }}</option>
          </select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">合同金额（元）</label>
          <input v-model.number="contractForm.amount" type="number" min="0" class="ui-input" :class="{ 'ui-input--error': contractErrors.amount }" placeholder="含税金额" />
          <div v-if="contractErrors.amount" class="ui-field__error">{{ contractErrors.amount }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">生效日期</label>
          <input v-model="contractForm.from" type="date" class="ui-input" :class="{ 'ui-input--error': contractErrors.from }" />
          <div v-if="contractErrors.from" class="ui-field__error">{{ contractErrors.from }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">到期日期</label>
          <input v-model="contractForm.to" type="date" class="ui-input" :class="{ 'ui-input--error': contractErrors.to }" />
          <div v-if="contractErrors.to" class="ui-field__error">{{ contractErrors.to }}</div>
        </div>
      </div>
      <div class="info-banner" style="margin-top: 12px">合同生效后方可在服务方案与项目中引用；金额为含税总额。</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="contractOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="saveContract">保存</button>
      </template>
    </UiModal>

    <UiModal v-model="planOpen" title="新建服务方案" size="lg">
      <div class="pv-form-grid">
        <div class="ui-field pv-span-2">
          <label class="ui-field__label ui-field__label--required">方案名称</label>
          <input v-model="planForm.name" class="ui-input" :class="{ 'ui-input--error': planErrors.name }" placeholder="如：制造蓝领派遣服务方案" />
          <div v-if="planErrors.name" class="ui-field__error">{{ planErrors.name }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label">业务线</label>
          <select v-model="planForm.bizLine" class="ui-select">
            <option v-for="b in BIZ_LINES" :key="b" :value="b">{{ b }}</option>
          </select>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">计价项数量</label>
          <input v-model.number="planForm.items" type="number" min="1" class="ui-input" :class="{ 'ui-input--error': planErrors.items }" placeholder="至少 1 项" />
          <div v-if="planErrors.items" class="ui-field__error">{{ planErrors.items }}</div>
          <div v-else class="ui-field__help">方案下配置的计费项目条数</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">生效日期</label>
          <input v-model="planForm.from" type="date" class="ui-input" :class="{ 'ui-input--error': planErrors.from }" />
          <div v-if="planErrors.from" class="ui-field__error">{{ planErrors.from }}</div>
        </div>
        <div class="ui-field">
          <label class="ui-field__label ui-field__label--required">失效日期</label>
          <input v-model="planForm.to" type="date" class="ui-input" :class="{ 'ui-input--error': planErrors.to }" />
          <div v-if="planErrors.to" class="ui-field__error">{{ planErrors.to }}</div>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="planOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="savePlan">保存</button>
      </template>
    </UiModal>

    <UiConfirm
      v-model="removeCustomerOpen"
      title="删除客户"
      :text="removeCustomerText"
      extra="删除后该客户下的联系人、合同、服务方案与账单将一并移除，且无法恢复。"
      ok-text="确认删除"
      danger
      @confirm="doRemoveCustomer"
    />

    <UiConfirm
      v-model="removeContactOpen"
      title="删除联系人"
      :text="removeContactText"
      extra="删除主联系人后，系统将自动指定其他在职联系人为新主联系人。"
      ok-text="确认删除"
      danger
      @confirm="doRemoveContact"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiConfirm from '@/components/ui/UiConfirm.vue'
import { useClientStore } from '@/stores/client'
import { BIZ_LINES, CUST_SOURCES, CITIES, INDUSTRIES, SCALES } from '@/data/client'
import { money, now, today, wan } from '@/utils/bizFormat'
import { toastErr, toastOk, toastWarn } from '@/utils/toast'

const store = useClientStore()
const route = useRoute()
const router = useRouter()
const TABS = [
  { key: 'overview', label: '概览' },
  { key: 'contacts', label: '联系人' },
  { key: 'contracts', label: '合同' },
  { key: 'plans', label: '服务方案' },
  { key: 'bills', label: '账单' }
]

const draft = reactive({ kw: '', status: '' })
const applied = reactive({ kw: '', status: '' })
const page = ref(1)
const size = ref(10)
const detailId = ref(null)
const detailTab = ref('overview')

const myCustomers = computed(() => store.customers.filter((c) => c.owner === '李静'))
const cooperating = computed(() => myCustomers.value.filter((c) => c.status === '合作中').length)
const monthNew = computed(() => myCustomers.value.filter((c) => String(c.created).slice(0, 7) === '2026-10').length)
const blacklist = computed(() => myCustomers.value.filter((c) => c.status === '黑名单').length)

const filtered = computed(() =>
  myCustomers.value.slice().sort((a, b) => (a.created < b.created ? 1 : a.created > b.created ? -1 : 0)).filter((c) => {
    if (applied.kw && !c.name.includes(applied.kw) && !String(c.code).includes(applied.kw)) return false
    if (applied.status && c.status !== applied.status) return false
    return true
  })
)
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

function apply() {
  applied.kw = draft.kw.trim()
  applied.status = draft.status
  page.value = 1
}
function reset() {
  draft.kw = ''
  draft.status = ''
  apply()
}

const current = computed(() => store.customerById(detailId.value) || {})
const detailData = computed(() => ({
  contacts: store.contactsOf(detailId.value),
  contracts: store.contractsOf(detailId.value),
  plans: store.plansOf(detailId.value),
  bills: store.billsOf(detailId.value)
}))
const contractAmount = computed(() => detailData.value.contracts.reduce((s, x) => s + Number(x.amount || 0), 0))
const monthBill = computed(() =>
  detailData.value.bills.filter((b) => b.month === '2026-10').reduce((s, x) => s + Number(x.amount || 0), 0)
)
const balance = computed(() =>
  detailData.value.bills.filter((b) => b.status !== '已回款').reduce((s, x) => s + Number(x.amount || 0), 0)
)

function openDetail(c) {
  detailId.value = c.id
  detailTab.value = 'overview'
  if (route.query.id !== c.id) router.replace({ path: route.path })
}
const primaryContact = computed(() => detailData.value.contacts.find((c) => c.isPrimary) || null)
function tabCount(key) {
  if (key === 'contacts') return detailData.value.contacts.length
  if (key === 'contracts') return detailData.value.contracts.length
  if (key === 'plans') return detailData.value.plans.length
  if (key === 'bills') return detailData.value.bills.length
  return 0
}
function syncDetailFromRoute() {
  const id = route.query.id
  if (id && store.customerById(String(id))) {
    detailId.value = String(id)
    detailTab.value = 'overview'
  }
}
onMounted(syncDetailFromRoute)
watch(() => route.query.id, syncDetailFromRoute)
function backToList() {
  detailId.value = null
  if (route.query.id) router.replace({ path: route.path })
}

const removeCustomerOpen = ref(false)
const removeCustomerTarget = ref(null)
const removeCustomerText = computed(() => `确认删除客户「${removeCustomerTarget.value?.name || ''}」吗？`)
function askRemoveCustomer(c) {
  removeCustomerTarget.value = c
  removeCustomerOpen.value = true
}
function doRemoveCustomer() {
  const c = removeCustomerTarget.value
  if (!c) return
  store.removeCustomer(c.id)
  removeCustomerOpen.value = false
  if (detailId.value === c.id) backToList()
  toastOk('客户已删除')
}

const formOpen = ref(false)
const formMode = ref('new')
const formId = ref('')
const form = reactive({})
const errors = reactive({ name: '', code: '', contact: '', phone: '', creditDays: '' })
function blank() {
  return {
    name: '',
    shortName: '',
    code: '',
    city: '上海',
    industry: '互联网',
    scale: '100-499人',
    contact: '',
    phone: '',
    credit: 'B',
    creditDays: 30,
    status: '合作中',
    address: '',
    owner: '李静',
    source: '自主开发',
    sourceNote: '',
    invoiceTitle: '',
    invoiceBank: '',
    invoiceAcct: '',
    remark: ''
  }
}
function openNew() {
  formMode.value = 'new'
  formId.value = ''
  Object.keys(form).forEach((k) => delete form[k])
  Object.assign(form, blank())
  Object.assign(errors, { name: '', code: '', contact: '', phone: '', creditDays: '' })
  formOpen.value = true
}
function openEdit(c) {
  formMode.value = 'edit'
  formId.value = c.id
  Object.keys(form).forEach((k) => delete form[k])
  Object.assign(form, {
    name: c.name,
    shortName: c.shortName,
    code: c.code,
    city: c.city,
    industry: c.industry,
    scale: c.scale,
    contact: c.contact,
    phone: c.phone,
    credit: c.credit,
    creditDays: c.creditDays,
    status: c.status,
    address: c.address,
    owner: c.owner,
    source: c.source,
    sourceNote: c.sourceNote,
    invoiceTitle: c.invoiceTitle,
    invoiceBank: c.invoiceBank,
    invoiceAcct: c.invoiceAcct,
    remark: c.remark
  })
  Object.assign(errors, { name: '', code: '', contact: '', phone: '', creditDays: '' })
  formOpen.value = true
}
function saveCustomer() {
  errors.name = form.name.trim().length < 4 ? '请输入完整企业名称（至少 4 个字）' : ''
  const code = String(form.code || '').trim().toUpperCase()
  errors.code = /^[0-9A-HJ-NPQRTUWXY]{18}$/.test(code) ? '' : '统一社会信用代码为 18 位字母或数字'
  errors.contact = form.contact.trim() ? '' : '请填写联系人'
  errors.phone = /^1[3-9]\d{9}$/.test(String(form.phone || '').trim()) ? '' : '请输入 11 位有效手机号'
  const days = form.creditDays === '' ? 30 : Number(form.creditDays)
  errors.creditDays = days >= 0 && days <= 180 ? '' : '账期填写 0-180 之间的天数'
  if (Object.values(errors).some(Boolean)) { toastWarn('请检查表单中的必填项'); return }
  if (store.customers.some((c) => c.name === form.name.trim() && c.id !== formId.value)) { errors.name = '该企业已在客户列表中'; return }
  if (store.customers.some((c) => c.code === code && c.id !== formId.value)) { errors.code = '该信用代码已被其他客户使用'; return }
  const payload = { ...form, name: form.name.trim(), code, creditDays: days, source: form.source || '自主开发' }
  if (!payload.shortName) payload.shortName = payload.name.replace(/^(.*?)(有限公司|股份有限公司|有限责任公司)$/, '$1').slice(0, 6)
  if (!payload.invoiceTitle) payload.invoiceTitle = payload.name
  if (formMode.value === 'new') {
    store.addCustomer(payload)
    toastOk('客户已创建')
  } else {
    store.updateCustomer(formId.value, payload)
    toastOk('客户已更新')
  }
  formOpen.value = false
}

const contactOpen = ref(false)
const contactId = ref('')
const contactForm = reactive({})
const contactErrors = reactive({ name: '', phone: '' })
function openContact(ct) {
  contactId.value = ct ? ct.id : ''
  Object.assign(contactForm, ct
    ? { name: ct.name, title: ct.title, phone: ct.phone, email: ct.email, isPrimary: ct.isPrimary, status: ct.status }
    : { name: '', title: '', phone: '', email: '', isPrimary: false, status: '在职' })
  contactErrors.name = ''
  contactErrors.phone = ''
  contactOpen.value = true
}
function saveContact() {
  const phone = String(contactForm.phone || '').trim()
  contactErrors.name = contactForm.name.trim() ? '' : '请输入姓名'
  contactErrors.phone = /^1[3-9]\d{9}$/.test(phone) ? '' : '请输入 11 位有效手机号'
  const primaryInvalid = contactForm.isPrimary && contactForm.status !== '在职'
  if (contactForm.isPrimary && contactForm.status !== '在职') contactErrors.phone = '主联系人须为在职状态'
  if (contactErrors.name || contactErrors.phone || primaryInvalid) {
    toastErr('请检查联系人信息')
    return
  }
  if (contactId.value) {
    store.updateContact(contactId.value, { ...contactForm, phone })
    toastOk('联系人已更新')
  } else {
    store.addContact({ ...contactForm, phone, customerId: detailId.value })
    toastOk('联系人已新增')
  }
  contactOpen.value = false
}
function setPrimary(ct) {
  const res = store.setPrimaryContact(ct.id)
  if (!res.ok) {
    toastErr(res.reason || '设置主联系人失败')
    return
  }
  toastOk(`已将「${ct.name}」设为主联系人`)
}
function toggleContact(ct) {
  const res = store.toggleContactStatus(ct.id)
  if (!res.ok) {
    toastErr(res.reason || '操作失败')
    return
  }
  toastOk(ct.status === '在职' ? `「${ct.name}」已恢复在职` : `「${ct.name}」已标记离职`)
}
const removeContactOpen = ref(false)
const removeContactTarget = ref(null)
const removeContactText = computed(() => `确认删除联系人「${removeContactTarget.value?.name || ''}」吗？`)
function askRemoveContact(ct) {
  removeContactTarget.value = ct
  removeContactOpen.value = true
}
function doRemoveContact() {
  const ct = removeContactTarget.value
  if (!ct) return
  const wasPrimary = ct.isPrimary
  store.removeContact(ct.id)
  removeContactOpen.value = false
  toastOk(wasPrimary ? '联系人已删除，已自动指定新主联系人' : '联系人已删除')
}

const contractOpen = ref(false)
const contractForm = reactive({})
const contractErrors = reactive({ name: '', amount: '', from: '', to: '' })
function openContract() {
  Object.assign(contractForm, {
    name: (current.value.shortName || current.value.name || '') + ' 服务合同',
    bizLine: '劳务派遣',
    amount: '',
    from: '2026-11-01',
    to: '2027-10-31'
  })
  Object.assign(contractErrors, { name: '', amount: '', from: '', to: '' })
  contractOpen.value = true
}
function saveContract() {
  contractErrors.name = contractForm.name.trim() ? '' : '请输入合同名称'
  contractErrors.amount = Number(contractForm.amount) > 0 ? '' : '合同金额须大于 0'
  contractErrors.from = contractForm.from ? '' : '请选择生效日期'
  contractErrors.to = contractForm.to ? '' : '请选择到期日期'
  if (!contractErrors.from && !contractErrors.to && contractForm.from >= contractForm.to) {
    contractErrors.to = '到期日期须晚于生效日期'
  }
  if (Object.values(contractErrors).some(Boolean)) {
    toastErr('请检查合同信息')
    return
  }
  store.addContract({
    customerId: detailId.value,
    name: contractForm.name.trim(),
    bizLine: contractForm.bizLine,
    from: contractForm.from,
    to: contractForm.to,
    amount: Number(contractForm.amount),
    status: '履行中'
  })
  toastOk('合同已创建')
  contractOpen.value = false
}

const planOpen = ref(false)
const planForm = reactive({})
const planErrors = reactive({ name: '', items: '', from: '', to: '' })
function openPlan() {
  Object.assign(planForm, {
    name: '',
    bizLine: '劳务派遣',
    items: 1,
    from: '2026-11-01',
    to: '2027-10-31'
  })
  Object.assign(planErrors, { name: '', items: '', from: '', to: '' })
  planOpen.value = true
}
function savePlan() {
  planErrors.name = planForm.name.trim() ? '' : '请输入方案名称'
  planErrors.items = Number.isInteger(Number(planForm.items)) && Number(planForm.items) > 0 ? '' : '计价项数量须为正整数'
  planErrors.from = planForm.from ? '' : '请选择生效日期'
  planErrors.to = planForm.to ? '' : '请选择失效日期'
  if (!planErrors.from && !planErrors.to && planForm.from >= planForm.to) {
    planErrors.to = '失效日期须晚于生效日期'
  }
  if (Object.values(planErrors).some(Boolean)) {
    toastErr('请检查方案信息')
    return
  }
  store.addPlan({
    customerId: detailId.value,
    name: planForm.name.trim(),
    bizLine: planForm.bizLine,
    items: Number(planForm.items),
    from: planForm.from,
    to: planForm.to,
    status: '生效中'
  })
  toastOk('服务方案已创建')
  planOpen.value = false
}
</script>

<style scoped>
.info-banner {
  padding: 8px 12px;
  border-radius: 6px;
  background: var(--palette-primary-1, #e6f4ff);
  color: var(--palette-primary-7, #0958d9);
  font-size: 12px;
  line-height: 1.6;
}
.pv-sum--5 {
  grid-template-columns: repeat(5, minmax(0, 1fr));
}
.tab-count {
  display: inline-block;
  margin-left: 4px;
  padding: 0 5px;
  border-radius: 8px;
  background: var(--fill-color-tertiary, #f0f0f0);
  color: var(--text-color-secondary, #666);
  font-size: 11px;
  line-height: 16px;
}
.detail-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
  gap: 16px;
}
.detail-col {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.detail-card {
  padding: 16px;
  border: 1px solid var(--divider-color, #ebeef5);
  border-radius: 10px;
  background: var(--bg-color, #fff);
}
.detail-card__title {
  margin-bottom: 12px;
  font-size: 14px;
  font-weight: 600;
  color: var(--text-color-primary, #1f2329);
}
.detail-card__block {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px dashed var(--divider-color, #ebeef5);
}
.detail-card__text {
  margin-top: 4px;
  font-size: 13px;
  line-height: 1.6;
  color: var(--text-color-primary, #1f2329);
}
.contact-card {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}
.contact-card__avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: var(--palette-primary-1, #e6f4ff);
  color: var(--palette-primary-6, #1677ff);
  font-size: 16px;
  font-weight: 600;
  flex-shrink: 0;
}
.contact-card__info {
  flex: 1;
  min-width: 0;
}
.contact-card__name {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
  margin-bottom: 4px;
}
.contact-card__meta {
  font-size: 12px;
  color: var(--text-color-secondary, #666);
  line-height: 1.7;
  word-break: break-all;
}
.contact-card__acts {
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px dashed var(--divider-color, #ebeef5);
}
.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}
@media (max-width: 1100px) {
  .pv-sum--5 {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .detail-grid {
    grid-template-columns: 1fr;
  }
}
</style>
