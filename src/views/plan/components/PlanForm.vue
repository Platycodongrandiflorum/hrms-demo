<template>
  <div class="plan-form" @input="markDirty" @change="markDirty">
    <!-- 基本信息 -->
    <div class="ui-card plan-form-card">
      <div class="ui-card__head">基本信息</div>
      <div class="ui-card__body">
        <div class="pv-form-grid">
          <div class="ui-field pv-span-2">
            <label class="ui-field__label ui-field__label--required">服务配置名称</label>
            <input
              v-model="form.name"
              class="ui-input"
              :class="{ 'ui-input--error': errors.name }"
              placeholder="如 华宇电子-派遣标准方案（上海）"
              @input="clearError('name')"
            />
            <div class="ui-field__help">全局唯一，账单与员工归属都按它区分</div>
            <div v-if="errors.name" class="ui-field__error">{{ errors.name }}</div>
          </div>
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">关联合同</label>
            <select
              v-model="form.contractNo"
              class="ui-select"
              :class="{ 'ui-input--error': errors.contractNo }"
              @change="onContractChange"
            >
              <option value="">请选择商务合同</option>
              <option v-for="c in contractList" :key="c.no" :value="c.no">{{ c.label }}</option>
            </select>
            <div class="ui-field__help">选择后自动带出客户、业务类型与业务负责人</div>
            <div v-if="errors.contractNo" class="ui-field__error">{{ errors.contractNo }}</div>
          </div>
          <div class="ui-field">
            <label class="ui-field__label">客户</label>
            <input class="ui-input" :value="form.customer" disabled placeholder="由关联合同带出" />
            <div class="ui-field__help">由关联合同带出，不单独维护</div>
          </div>
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">业务类型</label>
            <select v-model="form.bizType" class="ui-select">
              <option v-for="b in BIZ_TYPES" :key="b" :value="b">{{ b }}</option>
            </select>
          </div>
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">业务负责人</label>
            <select v-model="form.owner" class="ui-select">
              <option v-for="o in ownerOptions" :key="o" :value="o">{{ o }}</option>
            </select>
          </div>
        </div>
      </div>
    </div>

    <!-- 计价配置 -->
    <div class="ui-card plan-form-card">
      <div class="ui-card__head">
        <span>计价配置</span>
        <span class="plan-card-hint">一条方案 = 一份价目表：只定价格，不定数量</span>
      </div>
      <div class="ui-card__body">
        <div v-if="!isAssess" class="pv-form-grid">
          <div class="ui-field pv-span-2">
            <label class="ui-field__label ui-field__label--required">计价方式</label>
            <div class="plan-radio-row">
              <label v-for="m in PRICE_MODES" :key="m" class="ui-check">
                <input v-model="form.priceMode" type="radio" name="plan-price-mode" :value="m" :disabled="isTrain" />
                <span class="ui-check__box ui-check__box--radio"></span>
                <span>{{ m }}</span>
              </label>
            </div>
            <div class="ui-field__help">
              单价按人头；比例按基数百分比；综合报价按项目整体报价。人才测评以收费项明细计价，本块自动隐藏
            </div>
          </div>

          <div v-if="form.priceMode === '单价'" class="ui-field">
            <label class="ui-field__label ui-field__label--required">单价</label>
            <input
              v-model.number="form.unitPrice"
              type="number"
              min="0"
              step="0.01"
              class="ui-input"
              :class="{ 'ui-input--error': errors.unitPrice }"
              placeholder="如 120"
              @input="clearError('unitPrice')"
            />
            <div class="ui-field__help">
              灵工按人月（元/人月）：本账期有验收记录的人员去重计数，每人每月计一次，不满月按整月计，多点位不重复计；派遣 /
              外包按人头（元/人）
            </div>
            <div v-if="errors.unitPrice" class="ui-field__error">{{ errors.unitPrice }}</div>
          </div>

          <div v-if="form.priceMode === '综合报价'" class="ui-field">
            <label class="ui-field__label ui-field__label--required">综合报价（元/项目）</label>
            <input
              v-model.number="form.packagePrice"
              type="number"
              min="0"
              step="0.01"
              class="ui-input"
              :class="{ 'ui-input--error': errors.packagePrice }"
              placeholder="如 480000"
              @input="clearError('packagePrice')"
            />
            <div v-if="errors.packagePrice" class="ui-field__error">{{ errors.packagePrice }}</div>
          </div>

          <div v-if="form.priceMode === '比例'" class="ui-field">
            <label class="ui-field__label ui-field__label--required">比例（%）</label>
            <input
              v-model.number="form.ratio"
              type="number"
              min="0"
              max="100"
              step="0.01"
              class="ui-input"
              :class="{ 'ui-input--error': errors.ratio }"
              placeholder="如 3.5"
              @input="clearError('ratio')"
            />
            <div v-if="errors.ratio" class="ui-field__error">{{ errors.ratio }}</div>
          </div>

          <div v-if="form.priceMode === '比例'" class="ui-field">
            <label class="ui-field__label ui-field__label--required">基数口径</label>
            <select
              v-model="form.baseType"
              class="ui-select"
              :class="{ 'ui-input--error': errors.baseType }"
              :disabled="isLm"
              @change="clearError('baseType')"
            >
              <option v-for="b in baseOptions" :key="b" :value="b">{{ b }}</option>
            </select>
            <div class="ui-field__help">灵活用工固定按人员报酬（代收代付金额）计，其他业务线按实际选择</div>
            <div v-if="errors.baseType" class="ui-field__error">{{ errors.baseType }}</div>
          </div>
        </div>

        <div class="pv-form-grid" :style="{ marginTop: isAssess ? 0 : '16px' }">
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">计价周期</label>
            <select v-model="form.cycle" class="ui-select">
              <option v-for="c in CYCLES" :key="c" :value="c">{{ c }}</option>
            </select>
          </div>
          <div v-if="!isRecruit && !isTrain" class="ui-field">
            <label class="ui-field__label">整户费（整户保底）</label>
            <input v-model.number="form.wholeFee" type="number" min="0" step="0.01" class="ui-input" placeholder="如 30000" />
            <div class="ui-field__help">填 0 表示不做整户保底；实际计费低于该金额时按整户费收取</div>
          </div>
          <div v-if="showMonthly" class="ui-field">
            <label class="ui-field__label">月摊方式</label>
            <input class="ui-input" :value="'按项目起止月数均摊，末月收口'" disabled />
            <div class="ui-field__help">综合报价 + 每月：按项目起止月数均摊，末月收口零头；单价与比例固定按月，其余组合不适用</div>
          </div>
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">税费（税点 %）</label>
            <input
              v-model.number="form.taxRate"
              type="number"
              min="0"
              max="100"
              step="0.01"
              class="ui-input"
              :class="{ 'ui-input--error': errors.taxRate }"
              placeholder="如 6"
              @input="clearError('taxRate')"
            />
            <div v-if="errors.taxRate" class="ui-field__error">{{ errors.taxRate }}</div>
          </div>
        </div>

        <div class="pv-form-grid" style="margin-top: 16px">
          <div class="ui-field">
            <label class="ui-field__label">结算账期</label>
            <select
              v-model="form.settleCycle"
              class="ui-select"
              :class="{ 'ui-input--error': errors.settleCycle }"
              @change="clearError('settleCycle')"
            >
              <option v-for="s in settleOptions" :key="s" :value="s">{{ s }}</option>
            </select>
            <div class="ui-field__help">客户收到账单后多久付款，与「收几次钱」无关</div>
            <div v-if="errors.settleCycle" class="ui-field__error">{{ errors.settleCycle }}</div>
          </div>
          <div class="ui-field">
            <label class="ui-field__label">开票主体</label>
            <select v-model="form.invoiceEntity" class="ui-select">
              <option v-for="e in invoiceOptions" :key="e" :value="e">{{ e }}</option>
            </select>
            <div class="ui-field__help">决定由哪个主体向客户开票</div>
          </div>
          <div class="ui-field">
            <label class="ui-field__label">方案版本</label>
            <input v-model="form.version" class="ui-input" placeholder="如 v1.0" />
            <div class="ui-field__help">改价须生成新版本，已立项项目按旧版本快照执行</div>
          </div>
        </div>

        <!-- 招聘 -->
        <template v-if="isRecruit">
          <div class="plan-form-section">招聘计费（金额签约时定死，按节点分批触发）</div>
          <div class="pv-form-grid">
            <div v-if="form.priceMode === '比例'" class="ui-field">
              <label class="ui-field__label">保底金额（元）</label>
              <input v-model.number="form.floor" type="number" min="0" step="0.01" class="ui-input" placeholder="如 60000" />
              <div class="ui-field__help">填 0 表示不设保底；实际计费低于保底时按保底收</div>
            </div>
            <div class="ui-field">
              <label class="ui-field__label">保证期（天）</label>
              <input v-model.number="form.guaranteeDays" type="number" min="0" step="1" class="ui-input" placeholder="如 90" />
              <div class="ui-field__help">「保证期届满」节点的触发日 = 到岗日 + 保证期；期内离职按离职处理方式冲抵</div>
            </div>
          </div>

          <div class="plan-form-section">分期节点（决定「出几次账」，百分比合计须为 100%）</div>
          <div class="plan-editor-wrap">
            <table class="ui-table plan-editor-table">
              <thead>
                <tr>
                  <th style="width: 22%">节点名</th>
                  <th style="width: 14%">百分比</th>
                  <th style="width: 24%">触发规则</th>
                  <th>条件参数</th>
                  <th style="width: 70px">操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(m, i) in form.milestones" :key="i">
                  <td>
                    <input v-model="m.name" class="ui-input" placeholder="如 首批到岗" />
                  </td>
                  <td>
                    <div class="plan-inline-param">
                      <input v-model.number="m.pct" type="number" min="0" max="100" step="1" class="ui-input" />
                      <span class="plan-unit-text">%</span>
                    </div>
                  </td>
                  <td>
                    <select v-model="m.rule" class="ui-select" @change="onMsRule(m)">
                      <option v-for="r in MS_RULES" :key="r.v" :value="r.v">{{ r.t }}</option>
                    </select>
                  </td>
                  <td>
                    <div v-if="m.rule === 'onboardCount'" class="plan-inline-param">
                      <input v-model.number="m.n" type="number" min="1" step="1" class="ui-input plan-param-sm" placeholder="4" />
                      <span class="plan-unit-text">人</span>
                    </div>
                    <div v-else-if="m.rule === 'afterOnboard'" class="plan-inline-param">
                      <input v-model.number="m.offset" type="number" min="1" step="1" class="ui-input plan-param-sm" placeholder="30" />
                      <span class="plan-unit-text">天</span>
                    </div>
                    <input
                      v-else-if="m.rule === 'projectClose'"
                      v-model="m.evidence"
                      class="ui-input plan-evidence"
                      placeholder="结项报告"
                    />
                    <span v-else class="plan-muted-inline">—</span>
                  </td>
                  <td>
                    <button
                      v-if="form.milestones.length > 1"
                      type="button"
                      class="ui-btn ui-btn--text ui-btn--sm"
                      @click="delMs(i)"
                    >
                      删除
                    </button>
                    <span v-else class="plan-muted-inline">—</span>
                  </td>
                </tr>
                <tr v-if="!form.milestones.length">
                  <td colspan="5">
                    <div class="plan-editor-empty plan-editor-empty--center">还没有节点，点下方「添加节点」</div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="plan-ms-foot">
            <div class="plan-ms-summary">
              合计
              <span class="plan-ms-sum" :class="{ 'plan-ms-sum--ok': msSum === 100 }">{{ msSum }}%</span>
              <span class="plan-muted-inline">　具体触发日期由项目侧在达成时计算，方案只定规则</span>
            </div>
            <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="addMs">+ 添加节点</button>
          </div>
          <div class="plan-muted-note">
            条件必须可判定：能用系统数据算的选前四项；要人举证的选「项目结项」并写清凭证名。不可判定的条件（如「客户满意」）不允许配置。
          </div>
        </template>

        <!-- 培训 -->
        <template v-if="isTrain">
          <div class="plan-form-section">培训课程包（班期结课时按「计费人数 × 单价 + 超额人数 × 超额单价」计价）</div>
          <div class="ui-field">
            <label class="ui-field__label">课程包目录</label>
            <textarea
              v-model="form.trainText"
              class="ui-textarea"
              rows="5"
              placeholder="每行一门：代码|课程名|课时|单价|含人数|超额单价|计费方向"
            ></textarea>
            <div class="ui-field__help">
              计费方向填「客户付费 / 含在服务费 / 内部承担」；只有客户付费能出结算单。含人数填 0 表示全部按单价计
            </div>
          </div>
          <div class="plan-muted-note" style="margin-top: -4px">
            示例：T-02|分拣上岗培训|6|400|50|440|客户付费　→　50 人内按 400，第 51 人起按 440
          </div>
        </template>

        <!-- 阶梯优惠 -->
        <div class="plan-form-section">阶梯优惠（按服务人数分档，留空则按基础单价）</div>
        <div class="plan-editor-wrap">
          <table class="ui-table plan-editor-table">
            <thead>
              <tr>
                <th style="width: 26%">人数下限</th>
                <th style="width: 26%">人数上限</th>
                <th style="width: 30%">单价（元/人）</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(t, i) in form.tiers" :key="i">
                <td>
                  <input v-model.number="t.from" type="number" min="1" step="1" class="ui-input" />
                </td>
                <td>
                  <input v-model.number="t.to" type="number" min="1" step="1" class="ui-input" />
                </td>
                <td>
                  <input v-model.number="t.price" type="number" min="0" step="0.01" class="ui-input" />
                </td>
                <td>
                  <button type="button" class="ui-btn ui-btn--link plan-link-danger" @click="delTier(i)">移除</button>
                </td>
              </tr>
              <tr v-if="!form.tiers.length">
                <td colspan="4">
                  <div class="plan-editor-empty">未设置阶梯，按基础单价计价</div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <button type="button" class="ui-btn ui-btn--link plan-add-row" @click="addTier">+ 添加一档</button>

        <!-- 城市价格 -->
        <div class="plan-form-section">城市价格（同一方案在不同城市的单价）</div>
        <div class="plan-editor-wrap">
          <table class="ui-table plan-editor-table">
            <thead>
              <tr>
                <th style="width: 30%">城市</th>
                <th style="width: 50%">该城市单价 / 综合报价（元）</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(c, i) in form.cities" :key="i">
                <td>
                  <select v-model="c.city" class="ui-select">
                    <option v-for="city in CITIES" :key="city" :value="city">{{ city }}</option>
                  </select>
                </td>
                <td>
                  <input
                    v-model.number="c.price"
                    type="number"
                    min="0"
                    step="0.01"
                    class="ui-input"
                    placeholder="该城市单价 / 综合报价"
                  />
                </td>
                <td>
                  <button type="button" class="ui-btn ui-btn--link plan-link-danger" @click="delCity(i)">移除</button>
                </td>
              </tr>
              <tr v-if="!form.cities.length">
                <td colspan="3">
                  <div class="plan-editor-empty">至少需要一条城市价格</div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <button type="button" class="ui-btn ui-btn--link plan-add-row" @click="addCity">+ 添加城市</button>

        <!-- 人才测评 -->
        <template v-if="isAssess">
          <div class="plan-form-section">测评结算条件（写进项目快照，账单按其计算账期）</div>
          <div class="pv-form-grid">
            <div class="ui-field">
              <label class="ui-field__label">计价单位</label>
              <select
                v-model="form.priceUnit"
                class="ui-select"
                :class="{ 'ui-input--error': errors.priceUnit }"
                @change="clearError('priceUnit')"
              >
                <option v-for="u in PRICE_UNITS" :key="u" :value="u">{{ u }}</option>
              </select>
              <div class="ui-field__help">测评按「参评人 × 量表」计费，通常为元/人次</div>
              <div v-if="errors.priceUnit" class="ui-field__error">{{ errors.priceUnit }}</div>
            </div>
            <div class="ui-field">
              <label class="ui-field__label">起订量（人次）</label>
              <input v-model.number="form.minQty" type="number" min="0" step="1" class="ui-input" placeholder="如 100" />
              <div class="ui-field__help">立项时计划人数低于起订量将被拦截</div>
            </div>
          </div>

          <div class="plan-form-section">量表与价目（量采价决定成本，销售价决定应收）</div>
          <div class="plan-editor-wrap">
            <table class="ui-table plan-editor-table">
              <thead>
                <tr>
                  <th style="width: 14%">量表编码</th>
                  <th style="width: 18%">量表名称</th>
                  <th style="width: 12%">供应商</th>
                  <th style="width: 18%">报告级别</th>
                  <th style="width: 12%">量采价</th>
                  <th style="width: 12%">销售价</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(g, i) in form.assessGuide" :key="i">
                  <td>
                    <input v-model="g.code" class="ui-input" placeholder="如 OPQ32r" />
                  </td>
                  <td>
                    <input v-model="g.name" class="ui-input" placeholder="量表名称" />
                  </td>
                  <td>
                    <select v-model="g.vendor" class="ui-select">
                      <option v-for="v in SCALE_VENDORS" :key="v" :value="v">{{ v }}</option>
                    </select>
                  </td>
                  <td>
                    <input v-model="g.level" class="ui-input" placeholder="如 Manager Report" />
                  </td>
                  <td>
                    <input v-model.number="g.vendPrice" type="number" min="0" step="0.01" class="ui-input" />
                  </td>
                  <td>
                    <input v-model.number="g.salePrice" type="number" min="0" step="0.01" class="ui-input" />
                  </td>
                  <td>
                    <button type="button" class="ui-btn ui-btn--link plan-link-danger" @click="delGuide(i)">移除</button>
                  </td>
                </tr>
                <tr v-if="!form.assessGuide.length">
                  <td colspan="7">
                    <div class="plan-editor-empty">未配置量表，项目立项时无法选择测评工具</div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <button type="button" class="ui-btn ui-btn--link plan-add-row" @click="addGuide">+ 添加量表</button>
          <div class="plan-muted-note">
            汇总报告、解读会等非量表收费项在下方「其他收费项」按<b>收费项编码</b>维护；账单按编码取数，不再按名称匹配。
          </div>
        </template>
      </div>
    </div>

    <!-- 其他收费项 -->
    <div class="ui-card plan-form-card">
      <div class="ui-card__head">
        <span>其他收费项</span>
        <span class="plan-card-hint">引用收费项字典，账单按编码取数</span>
      </div>
      <div class="ui-card__body">
        <div class="plan-editor-wrap">
          <table class="ui-table plan-editor-table">
            <thead>
              <tr>
                <th style="width: 24%">收费项编码</th>
                <th style="width: 8%">单位</th>
                <th style="width: 26%">费用名称</th>
                <th style="width: 16%">金额（元）</th>
                <th style="width: 16%">周期</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(x, i) in form.extras" :key="i">
                <td>
                  <select v-model="x.code" class="ui-select" @change="onExtraCodeChange(x)">
                    <option v-for="o in extraOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
                  </select>
                </td>
                <td>{{ chargeItemOf(x.code).unit }}</td>
                <td>
                  <input v-model="x.name" class="ui-input" placeholder="如 汇总报告" />
                </td>
                <td>
                  <input v-model.number="x.amount" type="number" min="0" step="0.01" class="ui-input" />
                </td>
                <td>
                  <select v-model="x.cycle" class="ui-select">
                    <option v-for="c in CYCLES" :key="c" :value="c">{{ c }}</option>
                  </select>
                </td>
                <td>
                  <button type="button" class="ui-btn ui-btn--link plan-link-danger" @click="delExtra(i)">移除</button>
                </td>
              </tr>
              <tr v-if="!form.extras.length">
                <td colspan="6">
                  <div class="plan-editor-empty">未设置其他收费项</div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <button type="button" class="ui-btn ui-btn--link plan-add-row" @click="addExtra">+ 引用收费项</button>
        <div class="plan-muted-note">
          收费项编码决定账单行的取数方式：报告与解读会按「客户确认的交付物」取数，项目管理费按账期取数，不再按名称字符串匹配。
        </div>

        <div v-if="!isAssess" class="pv-form-grid" style="margin-top: 16px">
          <div class="ui-field">
            <label class="ui-field__label">补缴服务费模式</label>
            <div class="plan-radio-row">
              <label v-for="m in MAKEUP_MODES" :key="m" class="ui-check">
                <input v-model="form.makeupMode" type="radio" name="plan-makeup-mode" :value="m" />
                <span class="ui-check__box ui-check__box--radio"></span>
                <span>{{ m }}</span>
              </label>
            </div>
          </div>
          <div class="ui-field">
            <label class="ui-field__label">补缴服务费（元）</label>
            <input v-model.number="form.makeupFee" type="number" min="0" step="0.01" class="ui-input" placeholder="按人 / 按人月计" />
            <div class="ui-field__help">人：每补缴一人收一次；人月：每人每月收一次</div>
          </div>
          <div class="ui-field">
            <label class="ui-field__label">是否有档案服务</label>
            <div class="plan-radio-row">
              <label v-for="opt in ['是', '否']" :key="opt" class="ui-check">
                <input v-model="archiveFlag" type="radio" name="plan-archive" :value="opt" />
                <span class="ui-check__box ui-check__box--radio"></span>
                <span>{{ opt }}</span>
              </label>
            </div>
          </div>
          <div v-if="form.archive" class="ui-field">
            <label class="ui-field__label">档案服务费（元/人/月）</label>
            <input v-model.number="form.archiveFee" type="number" min="0" step="0.01" class="ui-input" placeholder="如 20" />
          </div>
        </div>
      </div>
    </div>

    <div class="plan-form-actions">
      <button type="button" class="ui-btn ui-btn--default" @click="emit('cancel')">取消</button>
      <button type="button" class="ui-btn ui-btn--primary" @click="save">
        {{ mode === 'edit' ? '保存修改' : '保存方案' }}
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, watch } from 'vue'
import { usePlanStore } from '@/stores/plan'
import {
  BIZ_TYPES,
  CITIES,
  CONTRACTS,
  CURRENT_USER,
  CYCLES,
  INVOICE_ENTITIES,
  MAKEUP_MODES,
  MS_RULES,
  OWNERS,
  PRICE_MODES,
  PRICE_UNITS,
  SCALE_VENDORS,
  SETTLE_CYCLES,
  CHARGE_ITEMS,
  chargeItemOf,
  guessChargeCode
} from '@/data/plan'
import {
  msPctSum,
  normalizeMilestones,
  parseTrainItems,
  trainItemsRaw
} from '../helpers'
import { toastErr, toastOk } from '@/utils/toast'

const props = defineProps({
  mode: { type: String, default: 'new' },
  editId: { type: String, default: '' },
  initial: { type: Object, default: () => ({}) }
})
const emit = defineEmits(['cancel', 'saved', 'dirty'])
const store = usePlanStore()

function clone(v) {
  return JSON.parse(JSON.stringify(v))
}
function num(v) {
  return Number(v) || 0
}
function defaultBase(biz, mode) {
  if (biz === '灵活用工') return '代收代付金额'
  if (biz === '招聘服务') return mode === '比例' ? '入职实际年薪' : '服务人数'
  if (biz === '培训服务') return '服务人数'
  return '社保缴费基数'
}

function normalizeForm(src) {
  const s = src || {}
  const biz = s.bizType || '劳务派遣'
  const mode = s.priceMode || '单价'
  const out = clone(s)
  return Object.assign(out, {
    name: s.name || '',
    contractNo: s.contractNo || '',
    customer: s.customer || '',
    bizType: biz,
    owner: s.owner || CURRENT_USER,
    version: s.version || 'v1.0',
    priceUnit: s.priceUnit || (biz === '人才测评' ? '元/人次' : biz === '灵活用工' ? '元/人月' : '元/人'),
    minQty: num(s.minQty),
    settleCycle: s.settleCycle || '月结 30 天',
    invoiceEntity: s.invoiceEntity || '上海外服',
    priceMode: mode,
    unitPrice: num(s.unitPrice),
    ratio: num(s.ratio),
    baseType: s.baseType || defaultBase(biz, mode),
    packagePrice: num(s.packagePrice),
    cycle: s.cycle || '每月',
    wholeFee: num(s.wholeFee),
    taxRate: s.taxRate === undefined || s.taxRate === null ? 6 : num(s.taxRate),
    floor: num(s.floor),
    guaranteeDays: num(s.guaranteeDays),
    tiers: (s.tiers || []).map((t) => ({ from: num(t.from), to: num(t.to), price: num(t.price) })),
    cities:
      s.cities && s.cities.length
        ? s.cities.map((c) => ({ city: c.city || '上海', price: num(c.price) }))
        : [{ city: '上海', price: 0 }],
    extras: (s.extras || []).map((e) => ({
      ...e,
      code: e.code || guessChargeCode(e.name) || '',
      name: e.name || '',
      amount: num(e.amount),
      cycle: e.cycle || '一次性'
    })),
    assessGuide: (s.assessGuide || []).map((g) => ({
      code: g.code || '',
      name: g.name || '',
      vendor: g.vendor || 'SHL',
      level: g.level || '',
      vendPrice: num(g.vendPrice),
      salePrice: num(g.salePrice),
      includeReport: g.includeReport !== false
    })),
    milestones: normalizeMilestones(s.milestones),
    trainText: trainItemsRaw(s),
    makeupMode: s.makeupMode || '人',
    makeupFee: num(s.makeupFee),
    archive: !!s.archive,
    archiveFee: num(s.archiveFee)
  })
}

const form = reactive(normalizeForm(props.initial))

const isRecruit = computed(() => form.bizType === '招聘服务')
const isTrain = computed(() => form.bizType === '培训服务')
const isAssess = computed(() => form.bizType === '人才测评')
const isLm = computed(() => form.bizType === '灵活用工')
const showMonthly = computed(() => form.priceMode === '综合报价' && form.cycle === '每月' && !isRecruit.value)
const msSum = computed(() => msPctSum(form.milestones))

const ownerOptions = computed(() => {
  const list = [...OWNERS]
  if (form.owner && !list.includes(form.owner)) list.push(form.owner)
  return list
})

const settleOptions = computed(() => {
  const list = [...SETTLE_CYCLES]
  if (form.settleCycle && !list.includes(form.settleCycle)) list.unshift(form.settleCycle)
  return list
})

const invoiceOptions = computed(() => {
  const list = [...INVOICE_ENTITIES]
  if (form.invoiceEntity && !list.includes(form.invoiceEntity)) list.unshift(form.invoiceEntity)
  return list
})

const baseOptions = computed(() => {
  if (isLm.value) return ['代收代付金额']
  if (isRecruit.value) return ['入职实际年薪']
  if (isTrain.value) return ['服务人数']
  return ['社保缴费基数', '工资总额', '服务人数', '代收代付金额', '入职实际年薪']
})

const contractList = computed(() => {
  const list = CONTRACTS.map((c) => ({
    ...c,
    label: `${c.no} · ${c.customer} · ${c.business}（${c.status}）`
  }))
  const no = form.contractNo
  if (no && !list.some((c) => c.no === no)) {
    list.unshift({
      no,
      customer: form.customer,
      business: form.bizType,
      owner: form.owner,
      status: '履约中',
      customerId: form.customerId,
      fallback: true,
      label: `${no} · ${form.customer} · ${form.bizType}（履约中）`
    })
  }
  return list
})

const extraOptions = computed(() => [
  { value: '', label: '其他费用（未匹配字典）' },
  ...CHARGE_ITEMS.filter((c) => c.code !== 'CH-01' && c.code !== 'CH-02').map((c) => ({
    value: c.code,
    label: `${c.code} ${c.name}`
  }))
])

const archiveFlag = computed({
  get() {
    return form.archive ? '是' : '否'
  },
  set(v) {
    form.archive = v === '是'
  }
})

watch(
  () => form.bizType,
  (biz) => {
    if (biz === '培训服务') {
      form.priceMode = '单价'
      form.baseType = '服务人数'
      form.priceUnit = '元/人'
      if (form.cycle === '每月') form.cycle = '按批次'
    } else if (biz === '灵活用工') {
      form.baseType = '代收代付金额'
      form.priceUnit = '元/人月'
    } else if (biz === '招聘服务') {
      form.baseType = form.priceMode === '比例' ? '入职实际年薪' : '服务人数'
      form.priceUnit = '元/人'
    } else if (biz === '人才测评') {
      form.priceMode = '单价'
      form.baseType = '服务人数'
      form.priceUnit = form.priceUnit === '元/人次' ? form.priceUnit : '元/人次'
    } else {
      form.priceUnit = '元/人'
    }
  }
)

watch(
  () => form.priceMode,
  (mode) => {
    if (isRecruit.value) {
      if (mode === '比例') form.baseType = '入职实际年薪'
      else if (mode === '单价') form.baseType = '服务人数'
    } else if (isLm.value) {
      form.baseType = '代收代付金额'
    }
  }
)

function onContractChange() {
  const c = contractList.value.find((x) => x.no === form.contractNo)
  if (c) {
    form.customer = c.customer
    form.bizType = c.business
    form.owner = c.owner
    form.customerId = c.customerId || ''
  }
  clearError('contractNo')
  markDirty()
}

const errors = reactive({
  name: '',
  contractNo: '',
  unitPrice: '',
  ratio: '',
  baseType: '',
  packagePrice: '',
  taxRate: '',
  priceUnit: '',
  settleCycle: ''
})

function clearErrors() {
  Object.keys(errors).forEach((k) => {
    errors[k] = ''
  })
}
function clearError(k) {
  errors[k] = ''
}

let dirtySent = false
function markDirty() {
  if (!dirtySent) {
    dirtySent = true
    emit('dirty')
  }
}

function onMsRule(m) {
  if (m.rule === 'onboardCount' && !(Number(m.n) > 0)) m.n = 1
  if (m.rule === 'afterOnboard' && !(Number(m.offset) > 0)) m.offset = 30
  markDirty()
}
function addMs() {
  if (!form.milestones.length) {
    form.milestones.push({ name: '到岗', pct: 0, rule: 'onboard', n: 0, offset: 0, evidence: '' })
  } else {
    form.milestones.push({
      name: `节点${form.milestones.length + 1}`,
      pct: 0,
      rule: 'afterOnboard',
      n: 0,
      offset: 30,
      evidence: ''
    })
  }
  markDirty()
}
function delMs(i) {
  form.milestones.splice(i, 1)
  markDirty()
}

function addTier() {
  const last = form.tiers[form.tiers.length - 1]
  form.tiers.push({
    from: last ? (Number(last.to) || 0) + 1 : 1,
    to: last ? (Number(last.to) || 0) + 100 : 100,
    price: last ? last.price : 0
  })
  markDirty()
}
function delTier(i) {
  form.tiers.splice(i, 1)
  markDirty()
}

function addCity() {
  const used = form.cities.map((c) => c.city)
  const next = CITIES.find((c) => !used.includes(c)) || CITIES[0]
  form.cities.push({ city: next, price: Number(form.unitPrice) || 0 })
  markDirty()
}
function delCity(i) {
  if (form.cities.length <= 1) {
    toastErr('至少保留一条城市价格')
    return
  }
  form.cities.splice(i, 1)
  markDirty()
}

function addExtra() {
  form.extras.push({ code: '', name: '', amount: 0, cycle: '一次性' })
  markDirty()
}
function delExtra(i) {
  form.extras.splice(i, 1)
  markDirty()
}
function onExtraCodeChange(x) {
  if (x.code && !String(x.name || '').trim()) {
    x.name = chargeItemOf(x.code).name
  }
  markDirty()
}

function addGuide() {
  form.assessGuide.push({
    code: '',
    name: '',
    vendor: 'SHL',
    level: '',
    vendPrice: 0,
    salePrice: 0,
    includeReport: true
  })
  markDirty()
}
function delGuide(i) {
  form.assessGuide.splice(i, 1)
  markDirty()
}

function validate() {
  clearErrors()
  let ok = true
  const name = String(form.name || '').trim()
  const contractNo = String(form.contractNo || '').trim()
  const biz = form.bizType
  const mode = biz === '培训服务' ? '单价' : form.priceMode

  if (!name) {
    errors.name = '请填写服务配置名称'
    ok = false
  } else if (store.plans.some((p) => p.name === name && p.id !== props.editId)) {
    errors.name = '该名称已存在，服务配置名称需全局唯一'
    ok = false
  }

  const c2 = contractList.value.find((x) => x.no === contractNo)
  if (!contractNo) {
    errors.contractNo = '请选择关联合同'
    ok = false
  } else if (!c2) {
    errors.contractNo = '合同不存在'
    ok = false
  } else if (c2.status === '已终止') {
    errors.contractNo = '已终止的合同不能新建服务方案'
    ok = false
  }

  const assess = biz === '人才测评'
  if (!assess && mode === '单价' && num(form.unitPrice) <= 0) {
    errors.unitPrice = '单价需大于 0'
    ok = false
  }
  if (!assess && mode === '比例') {
    const r = num(form.ratio)
    if (!(r > 0 && r <= 100)) {
      errors.ratio = '比例应在 0-100 之间'
      ok = false
    }
    if (!form.baseType) {
      errors.baseType = '请选择基数口径'
      ok = false
    }
  }
  if (!assess && mode === '综合报价' && num(form.packagePrice) <= 0) {
    errors.packagePrice = '综合报价需大于 0'
    ok = false
  }

  const tax = num(form.taxRate)
  if (!(tax >= 0 && tax <= 100)) {
    errors.taxRate = '税点应在 0-100 之间'
    ok = false
  }

  if (assess) {
    if (!form.priceUnit) {
      errors.priceUnit = '请选择计价单位'
      ok = false
    }
    if (!form.settleCycle) {
      errors.settleCycle = '请选择结算账期'
      ok = false
    }
    const guides = (form.assessGuide || []).filter((g) => String(g.code || '').trim())
    if (!guides.length) {
      toastErr('人才测评方案至少需要配置一个量表')
      ok = false
    }
    const seen = {}
    guides.forEach((g) => {
      const code = String(g.code).trim()
      if (seen[code]) {
        toastErr(`量表编码重复：${code}`)
        ok = false
      }
      seen[code] = true
      if (!(Number(g.salePrice) > 0)) {
        toastErr(`量表 ${code} 的销售价需大于 0`)
        ok = false
      } else if (Number(g.vendPrice) > Number(g.salePrice)) {
        toastErr(`量表 ${code} 的量采价高于销售价，毛利为负`)
        ok = false
      }
    })
  }

  if (biz === '招聘服务') {
    const ms = normalizeMilestones(form.milestones)
    if (!ms.length) {
      toastErr('分期节点不能为空：至少配一个「到岗确认日」节点')
      ok = false
    } else {
      const sum = msPctSum(ms)
      if (sum !== 100) {
        toastErr(`分期节点百分比合计 ${sum}%，必须等于 100%`)
        ok = false
      }
      if (ms[0].rule !== 'onboard' && ms[0].rule !== 'projectStart') {
        toastErr('首个节点必须是「到岗确认日」或「项目启动日」——总得有个起算点')
        ok = false
      }
      const seenName = {}
      let guardCnt = 0
      ms.forEach((m, i) => {
        if (!m.name) {
          toastErr(`第 ${i + 1} 个节点缺少名称`)
          ok = false
        }
        if (seenName[m.name]) {
          toastErr(`节点名重复：${m.name}`)
          ok = false
        }
        seenName[m.name] = true
        if ((Number(m.pct) || 0) <= 0) {
          toastErr(`节点「${m.name}」的百分比必须大于 0`)
          ok = false
        }
        if (m.rule === 'guardEnd') guardCnt += 1
        if (m.rule === 'onboardCount' && !(Number(m.n) > 0)) {
          toastErr(`节点「${m.name}」的人数为空，累计到岗条件无法判定`)
          ok = false
        }
        if (m.rule === 'afterOnboard' && !(Number(m.offset) > 0)) {
          toastErr(`节点「${m.name}」的天数为空，无法判定触发日`)
          ok = false
        }
        if (m.rule === 'projectClose' && !m.evidence) {
          toastErr(`节点「${m.name}」需写明举证凭证（如 结项报告）`)
          ok = false
        }
      })
      if (guardCnt > 1) {
        toastErr('「保证期届满」节点只能配一个')
        ok = false
      }
    }
    if (mode === '综合报价' && form.cycle === '每月') {
      toastErr('招聘的综合报价不能按月均摊，请把计价周期改为「按里程碑」或「一次性」')
      ok = false
    }
  }

  if (biz === '培训服务') {
    const tItems = parseTrainItems(form.trainText)
    if (!tItems.length) {
      toastErr('培训方案至少要配置一门课程包')
      ok = false
    }
    const tSeen = {}
    tItems.forEach((t) => {
      if (tSeen[t.code]) {
        toastErr(`课程代码重复：${t.code}`)
        ok = false
      }
      tSeen[t.code] = true
      if (!['客户付费', '含在服务费', '内部承担'].includes(t.direct)) {
        toastErr(`课程 ${t.code} 的计费方向只能是「客户付费 / 含在服务费 / 内部承担」`)
        ok = false
      }
      if (t.direct === '客户付费' && !(t.price > 0)) {
        toastErr(`客户付费课程 ${t.code} 的单价需大于 0`)
        ok = false
      }
      if (Number(t.include) > 0 && !(Number(t.overPrice) > 0)) {
        toastErr(`课程 ${t.code} 设了含人数，必须填超额单价`)
        ok = false
      }
      if (Number(t.include) > 0 && Number(t.overPrice) < Number(t.price)) {
        toastErr(`课程 ${t.code} 的超额单价低于单价，超出部分会亏`)
        ok = false
      }
    })
    if (mode !== '单价') {
      toastErr('培训方案只能按单价计价')
      ok = false
    }
  }

  if (!form.cities.length) {
    toastErr('至少需要一条城市价格')
    ok = false
  }
  form.cities.forEach((c) => {
    if (!c.city) {
      toastErr('城市价格里存在未选择城市的行')
      ok = false
    }
  })
  form.tiers.forEach((t) => {
    if (Number(t.from) > Number(t.to)) {
      toastErr('阶梯优惠里的人数下限不能大于上限')
      ok = false
    }
  })
  form.extras.forEach((x) => {
    if (!String(x.name || '').trim() && Number(x.amount) > 0) {
      toastErr('独立费用项缺少名称')
      ok = false
    }
  })

  if (!ok) {
    toastErr('表单还有未填写或填写有误的项')
    return null
  }

  const fallback = mode === '综合报价' ? num(form.packagePrice) : mode === '单价' ? num(form.unitPrice) : 0
  form.cities.forEach((c) => {
    if (!(Number(c.price) > 0) && fallback > 0) c.price = fallback
  })

  const payload = {
    name,
    contractNo,
    customer: c2.customer,
    bizType: biz,
    owner: form.owner,
    priceMode: biz === '培训服务' ? '单价' : mode,
    unitPrice: num(form.unitPrice),
    ratio: num(form.ratio),
    baseType:
      biz === '灵活用工'
        ? '代收代付金额'
        : biz === '招聘服务'
          ? '入职实际年薪'
          : biz === '培训服务'
            ? '服务人数'
            : form.baseType || '社保缴费基数',
    packagePrice: num(form.packagePrice),
    cycle: form.cycle,
    wholeFee: num(form.wholeFee),
    floor: biz === '招聘服务' ? num(form.floor) : 0,
    milestones: biz === '招聘服务' ? normalizeMilestones(form.milestones) : [],
    guaranteeDays: biz === '招聘服务' ? num(form.guaranteeDays) : 0,
    trainItems: biz === '培训服务' ? parseTrainItems(form.trainText) : [],
    tiers: form.tiers
      .filter((t) => Number(t.from) > 0 && Number(t.price) >= 0 && Number(t.to) >= Number(t.from))
      .map((t) => ({ from: num(t.from), to: num(t.to), price: num(t.price) })),
    cities: form.cities.map((c) => ({ city: c.city, price: num(c.price) })),
    extras: form.extras
      .filter((x) => String(x.name || '').trim())
      .map((x) => ({
        ...x,
        code: x.code || guessChargeCode(x.name),
        name: String(x.name).trim(),
        amount: num(x.amount),
        cycle: x.cycle || '一次性'
      })),
    makeupMode: form.makeupMode || '人',
    makeupFee: num(form.makeupFee),
    archive: !!form.archive,
    archiveFee: num(form.archiveFee),
    taxRate: tax,
    version: form.version || 'v1.0',
    priceUnit:
      biz === '灵活用工' ? '元/人月' : biz === '人才测评' ? form.priceUnit || '元/人次' : '元/人',
    minQty: num(form.minQty),
    settleCycle: form.settleCycle || '月结 30 天',
    invoiceEntity: form.invoiceEntity || '上海外服',
    assessGuide: (form.assessGuide || [])
      .filter((g) => String(g.code || '').trim())
      .map((g) => ({
        code: String(g.code).trim(),
        name: g.name,
        vendor: g.vendor,
        level: g.level,
        vendPrice: num(g.vendPrice),
        salePrice: num(g.salePrice),
        includeReport: true
      }))
  }

  // 保留表单不直接编辑的方案字段（复制为新方案时一并继承）
  if (Array.isArray(form.lmGuide)) payload.lmGuide = clone(form.lmGuide)
  if (Array.isArray(form.welfarePkgs)) payload.welfarePkgs = clone(form.welfarePkgs)
  if (form.code) payload.code = form.code
  if (form.effective) payload.effective = form.effective
  if (form.welfareRate !== undefined) payload.welfareRate = num(form.welfareRate)
  if (c2.customerId) payload.customerId = c2.customerId
  else if (form.customerId && c2.customer === form.customer) payload.customerId = form.customerId

  return payload
}

function save() {
  const payload = validate()
  if (!payload) return
  if (props.mode === 'edit') {
    store.updatePlan(props.editId, payload)
    toastOk('服务方案已保存')
    emit('saved', props.editId)
  } else {
    const id = store.addPlan(payload)
    toastOk('服务方案已创建，可参与本月账单计算')
    emit('saved', id)
  }
}
</script>

<style scoped>
.plan-form {
  padding-bottom: 8px;
}
.plan-form-card {
  margin-bottom: 16px;
}
.plan-card-hint {
  font-size: 12px;
  font-weight: 400;
  color: var(--muted-foreground);
}
.plan-radio-row {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  align-items: center;
  min-height: 32px;
  padding-top: 4px;
}
.plan-form-section {
  margin: 18px 0 8px;
  font-size: 12px;
  color: var(--muted-foreground);
}
.plan-editor-wrap {
  width: 100%;
  overflow-x: auto;
  border: 1px solid var(--card-border);
  border-radius: var(--radius-lg);
}
.plan-editor-table th {
  height: 40px;
  padding: 0 8px;
  white-space: nowrap;
}
.plan-editor-table td {
  height: auto;
  padding: 8px;
  vertical-align: middle;
}
.plan-editor-table .ui-input,
.plan-editor-table .ui-select {
  width: 100%;
  height: 32px;
  min-width: 0;
}
.plan-editor-empty {
  padding: 2px 0;
  font-size: 12px;
  color: var(--muted-foreground);
}
.plan-editor-empty--center {
  text-align: center;
}
.plan-inline-param {
  display: flex;
  align-items: center;
  gap: 6px;
}
.plan-inline-param .ui-input {
  flex: 1;
  min-width: 60px;
}
.plan-param-sm {
  flex: none !important;
  width: 84px;
}
.plan-evidence {
  max-width: 220px;
}
.plan-unit-text {
  font-size: 12px;
  color: var(--muted-foreground);
  white-space: nowrap;
}
.plan-muted-inline {
  font-size: 12px;
  color: var(--muted-foreground);
}
.plan-muted-note {
  margin-top: 8px;
  font-size: 12px;
  color: var(--muted-foreground);
  line-height: 1.7;
}
.plan-add-row {
  margin-top: 8px;
  padding-left: 0 !important;
  padding-right: 0 !important;
}
.plan-link-danger {
  color: var(--destructive) !important;
}
.plan-ms-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-top: 8px;
}
.plan-ms-summary {
  font-size: 12px;
}
.plan-ms-sum {
  font-weight: 600;
  color: var(--palette-error-6);
}
.plan-ms-sum--ok {
  color: var(--palette-success-7);
}
.plan-form-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 16px;
}
</style>
