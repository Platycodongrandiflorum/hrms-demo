<template>
  <div>
    <!-- ============================== 场地列表 ============================== -->
    <template v-if="!detailId">
      <div class="pv-page-head">
        <div class="pv-page-head__title">场地档案</div>
        <div class="pv-page-head__act">
          <button type="button" class="ui-btn ui-btn--default" @click="openImport">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M5 19h14"/></svg>
            批量导入
          </button>
          <button type="button" class="ui-btn ui-btn--primary" @click="openAdd">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>
            新增场地
          </button>
        </div>
      </div>

      <div class="statline">
        <div class="statline__item"><span class="statline__k">场地总数</span><span class="statline__v">{{ stats.count }} 个</span></div>
        <div class="statline__item"><span class="statline__k">总面积</span><span class="statline__v">{{ money(stats.area) }} m²</span></div>
        <div class="statline__item"><span class="statline__k">月租金合计</span><span class="statline__v statline__v--primary">{{ moneyC(stats.rent) }}</span></div>
        <div class="statline__item">
          <span class="statline__k">客户提供</span>
          <span class="statline__v">{{ stats.client }} 个</span>
          <span class="statline__foot">不产生租金</span>
        </div>
      </div>

      <div class="ui-card">
        <div class="ui-card__body">
          <div class="pv-toolbar">
            <div class="pv-filters">
              <div class="pv-filter">
                <span class="pv-filter__label">场地 / 地址 / 负责人</span>
                <div class="pv-filter__ctrl" style="width: 200px">
                  <input v-model="draft.kw" class="ui-input" placeholder="输入关键词" @keyup.enter="apply" />
                </div>
              </div>
              <div class="pv-filter">
                <span class="pv-filter__label">城市</span>
                <div class="pv-filter__ctrl" style="width: 130px">
                  <select v-model="draft.city" class="ui-select">
                    <option value="">全部</option>
                    <option v-for="c in cities" :key="c" :value="c">{{ c }}</option>
                  </select>
                </div>
              </div>
              <div class="pv-filter">
                <span class="pv-filter__label">状态</span>
                <div class="pv-filter__ctrl" style="width: 130px">
                  <select v-model="draft.status" class="ui-select">
                    <option value="">全部</option>
                    <option value="使用中">使用中</option>
                    <option value="筹建">筹建</option>
                    <option value="停用">停用</option>
                  </select>
                </div>
              </div>
              <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
              <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
            </div>
          </div>
        </div>

        <div class="table-card" style="margin-top: 0; border: 0; border-radius: 0">
          <div class="table-card__head">
            <div class="table-card__title">场地清单（{{ filtered.length }}）</div>
            <div class="table-card__extra">作废前须确保无费用记录、无关联项目组</div>
          </div>
          <div class="table-wrap">
            <table class="ui-table">
              <thead>
                <tr>
                  <th>场地名称</th>
                  <th>产权类型</th>
                  <th class="cell-num">建筑面积</th>
                  <th class="cell-num">月租金</th>
                  <th class="cell-num">工位占用</th>
                  <th>负责人</th>
                  <th>状态</th>
                  <th class="cell-op">操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="s in pageRows" :key="s.id" :class="{ 'row-muted': s.status === '停用' }">
                  <td>
                    <button type="button" class="ui-btn ui-btn--link cell-strong" style="padding: 0; height: auto" @click="openDetail(s.id)">{{ s.name }}</button>
                    <span class="cell-sub">{{ s.id }} · {{ s.city }}</span>
                  </td>
                  <td><UiTag :text="s.propertyType" /></td>
                  <td class="cell-num">
                    {{ money(s.area) }} m²
                    <span class="cell-sub">可使用 {{ money(s.usageArea) }}</span>
                  </td>
                  <td class="cell-num">
                    <template v-if="s.monthlyRent">
                      {{ moneyC(s.monthlyRent) }}
                      <span class="cell-sub">{{ s.area ? moneyC(round2(s.monthlyRent / s.area)) + '/m²' : '—' }}</span>
                    </template>
                    <template v-else>
                      <span class="cell-empty">—</span>
                      <span class="cell-sub">不产生租金</span>
                    </template>
                  </td>
                  <td class="cell-num">
                    {{ usedOf(s) }} / {{ s.seatCapacity }}
                    <span class="cell-sub">占用 {{ s.seatCapacity ? pct(Math.min(1, usedOf(s) / s.seatCapacity), 0) : '—' }}</span>
                  </td>
                  <td>{{ s.owner }}</td>
                  <td><UiTag :text="s.status" :type="statusType(s.status)" /></td>
                  <td class="cell-op">
                    <div class="row-actions">
                      <button type="button" class="ui-btn ui-btn--link" @click="openDetail(s.id)">详情</button>
                      <span class="row-actions__divider"></span>
                      <button type="button" class="ui-btn ui-btn--link" @click="openEdit(s)">编辑</button>
                      <span class="row-actions__divider"></span>
                      <button
                        v-if="s.status === '停用'"
                        type="button"
                        class="ui-btn ui-btn--link"
                        disabled
                        title="该场地已停用"
                      >作废</button>
                      <button
                        v-else-if="refsOf(s).blocked"
                        type="button"
                        class="ui-btn ui-btn--link"
                        disabled
                        :title="`该场地已有 ${refsOf(s).exp} 条费用记录、${refsOf(s).grp} 个关联组，不能作废。请先处理费用或改为停用`"
                      >作废</button>
                      <button v-else type="button" class="ui-btn ui-btn--link link-danger" @click="askVoid(s)">作废</button>
                    </div>
                  </td>
                </tr>
                <tr v-if="!pageRows.length">
                  <td colspan="8">
                    <div class="empty-block">
                      <div class="empty-block__title">没有符合筛选条件的场地</div>
                      <div class="empty-block__desc">调整关键词、城市或状态后重试</div>
                      <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置筛选</button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <UiPager v-model:page="page" :total="filtered.length" :size="10" />
        </div>
      </div>
    </template>

    <!-- ============================== 场地详情 ============================== -->
    <template v-else>
      <template v-if="detail">
        <div class="pv-page-head">
          <div>
            <button type="button" class="back-link" @click="backToList">‹ 场地档案</button>
            <div class="pv-page-head__title" style="margin-top: 4px">{{ detail.name }}</div>
          </div>
          <div class="pv-page-head__act">
            <button type="button" class="ui-btn ui-btn--default" @click="backToList">返回列表</button>
            <button type="button" class="ui-btn ui-btn--default" @click="openEdit(detail)">编辑</button>
            <button type="button" class="ui-btn ui-btn--primary" @click="goExpenseNew">录费用</button>
          </div>
        </div>

        <div class="table-card" style="margin-top: 0">
          <div class="table-card__head">
            <div class="table-card__title">场地信息</div>
            <div class="table-card__extra">面积与租金是分摊分母，改动会影响后续期间</div>
          </div>
          <div class="detail-body-pad">
            <div class="ui-desc pv-kv--3" style="margin-top: 0">
              <div class="ui-desc__item" style="grid-column: span 3">
                <div class="ui-desc__label">详细地址</div>
                <div class="ui-desc__value">{{ detail.address || '—' }}</div>
              </div>
              <div class="ui-desc__item"><div class="ui-desc__label">场地编号</div><div class="ui-desc__value">{{ detail.id }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">城市</div><div class="ui-desc__value">{{ detail.city }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">产权类型</div><div class="ui-desc__value"><UiTag :text="detail.propertyType" /></div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">建筑面积</div><div class="ui-desc__value">{{ money(detail.area) }} m²</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">可使用面积</div><div class="ui-desc__value">{{ money(detail.usageArea) }} m²</div></div>
              <div class="ui-desc__item">
                <div class="ui-desc__label">月租金</div>
                <div class="ui-desc__value">{{ detail.monthlyRent ? moneyC(detail.monthlyRent) : '—' }}</div>
              </div>
              <div class="ui-desc__item">
                <div class="ui-desc__label">单价</div>
                <div class="ui-desc__value">{{ detail.monthlyRent && detail.area ? moneyC(round2(detail.monthlyRent / detail.area)) + ' / m²' : '—' }}</div>
              </div>
              <div class="ui-desc__item"><div class="ui-desc__label">工位数</div><div class="ui-desc__value">{{ detail.seatCapacity }} 个</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">状态</div><div class="ui-desc__value"><UiTag :text="detail.status" :type="statusType(detail.status)" /></div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">租期</div><div class="ui-desc__value">{{ detail.startDate || '—' }} 至 {{ detail.endDate || '长期' }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">本月费用</div><div class="ui-desc__value cell-strong">{{ moneyC(monthExpTotal) }}</div></div>
              <div class="ui-desc__item"><div class="ui-desc__label">负责人</div><div class="ui-desc__value">{{ detail.owner }}</div></div>
              <div v-if="detail.note" class="ui-desc__item" style="grid-column: span 3">
                <div class="ui-desc__label">备注</div>
                <div class="ui-desc__value">{{ detail.note }}</div>
              </div>
            </div>
          </div>
        </div>

        <div class="detail-grid-2">
          <div class="table-card">
            <div class="table-card__head">
              <div class="table-card__title">服务项目（{{ members.length }}）</div>
              <div class="table-card__extra">按人数分摊时的分母来源</div>
            </div>
            <div class="table-wrap">
              <table class="ui-table ui-table--dense">
                <thead>
                  <tr>
                    <th>项目</th>
                    <th class="cell-num">在场人数</th>
                    <th class="cell-num">工位占比</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="m in members" :key="`${m.groupId}-${m.projectId}`">
                    <td>{{ m.name }}<span class="cell-sub">{{ m.projectId }}</span></td>
                    <td class="cell-num">{{ m.headcount }} 人</td>
                    <td class="cell-num">{{ detail.seatCapacity ? pct(m.headcount / detail.seatCapacity) : '—' }}</td>
                  </tr>
                  <tr v-if="!members.length">
                    <td colspan="3">
                      <div class="empty-block">
                        <div class="empty-block__title">尚未关联项目</div>
                        <div class="empty-block__desc">在业务中心的「项目管理」里把项目挂到该场地对应的组</div>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div class="table-card">
            <div class="table-card__head">
              <div class="table-card__title">费用记录（{{ siteExpenses.length }}）</div>
              <button type="button" class="ui-btn ui-btn--link" style="height: auto; padding: 0; font-size: var(--font-size-xs)" @click="goExpenseBySite">查看全部 ›</button>
            </div>
            <div class="table-wrap">
              <table class="ui-table ui-table--dense">
                <thead>
                  <tr>
                    <th>期间</th>
                    <th>费用类型</th>
                    <th class="cell-num">含税金额</th>
                    <th>发票号</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="e in siteExpenses.slice(0, 8)" :key="e.id">
                    <td>{{ e.month }}</td>
                    <td>{{ catName(e.categoryId) }}</td>
                    <td class="cell-num">{{ moneySC(expTotal(e)) }}</td>
                    <td>{{ e.invoiceNo || '—' }}</td>
                  </tr>
                  <tr v-if="!siteExpenses.length">
                    <td colspan="4">
                      <div class="empty-block">
                        <div class="empty-block__title">还没有费用记录</div>
                        <div class="empty-block__desc">点右上「录费用」新增</div>
                        <button type="button" class="ui-btn ui-btn--primary ui-btn--sm" @click="goExpenseNew">录一笔费用</button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </template>

      <template v-else>
        <div class="pv-page-head">
          <div class="pv-page-head__title">场地不存在</div>
          <div class="pv-page-head__act">
            <button type="button" class="ui-btn ui-btn--default" @click="backToList">返回列表</button>
          </div>
        </div>
        <div class="table-card" style="margin-top: 0">
          <div class="empty-block">
            <div class="empty-block__title">找不到场地 {{ detailId }}</div>
            <div class="empty-block__desc">可能已被作废</div>
            <button type="button" class="ui-btn ui-btn--soft" @click="backToList">返回列表</button>
          </div>
        </div>
      </template>
    </template>

    <!-- 新增 / 编辑场地 -->
    <UiModal v-model="formOpen" :title="formMode === 'edit' ? '编辑场地' : '新增场地'" size="lg">
      <div class="modal-sub" style="margin-top: 0; margin-bottom: 12px">
        {{ formMode === 'edit' ? `${editingId} · ${editingName}` : '面积与租金将作为分摊分母，请按租赁合同填写' }}
      </div>
      <div class="pv-form-grid">
        <div class="ui-field">
          <span class="ui-field__label ui-field__label--required">场地名称</span>
          <input v-model="form.name" class="ui-input" placeholder="如：上海张江交付中心" />
        </div>
        <div class="ui-field">
          <span class="ui-field__label ui-field__label--required">城市</span>
          <select v-model="form.city" class="ui-select">
            <option v-for="c in CITY_OPTIONS" :key="c" :value="c">{{ c }}</option>
          </select>
        </div>
        <div class="ui-field pv-span-2">
          <span class="ui-field__label ui-field__label--required">详细地址</span>
          <input v-model="form.address" class="ui-input" placeholder="区/街道/门牌号/楼层" />
        </div>
        <div class="ui-field">
          <span class="ui-field__label ui-field__label--required">产权类型</span>
          <select v-model="form.propertyType" class="ui-select">
            <option value="租赁">租赁</option>
            <option value="自有">自有</option>
            <option value="客户提供">客户提供</option>
          </select>
          <span class="ui-field__help">客户提供的场地月租金填 0</span>
        </div>
        <div class="ui-field">
          <span class="ui-field__label ui-field__label--required">状态</span>
          <select v-model="form.status" class="ui-select">
            <option value="使用中">使用中</option>
            <option value="筹建">筹建</option>
            <option value="停用">停用</option>
          </select>
        </div>
        <div class="ui-field">
          <span class="ui-field__label ui-field__label--required">建筑面积 (m²)</span>
          <input v-model="form.area" class="ui-input" type="number" min="0" step="0.1" placeholder="0.00" />
          <span class="ui-field__help">按面积分摊的分母，必须大于 0</span>
        </div>
        <div class="ui-field">
          <span class="ui-field__label">可使用面积 (m²)</span>
          <input v-model="form.usageArea" class="ui-input" type="number" min="0" step="0.1" placeholder="0.00" />
          <span class="ui-field__help">不填默认等于建筑面积</span>
        </div>
        <div class="ui-field">
          <span class="ui-field__label">月租金 (元)</span>
          <input v-model="form.monthlyRent" class="ui-input" type="number" min="0" step="0.01" placeholder="0.00" />
          <span class="ui-field__help">客户提供或不产生租金填 0</span>
        </div>
        <div class="ui-field">
          <span class="ui-field__label">工位数 (个)</span>
          <input v-model="form.seatCapacity" class="ui-input" type="number" min="0" step="1" placeholder="0" />
        </div>
        <div class="ui-field">
          <span class="ui-field__label ui-field__label--required">负责人</span>
          <input v-model="form.owner" class="ui-input" placeholder="姓名" />
        </div>
        <div class="ui-field">
          <span class="ui-field__label">租期起</span>
          <input v-model="form.startDate" class="ui-input" type="date" />
        </div>
        <div class="ui-field">
          <span class="ui-field__label">租期止</span>
          <input v-model="form.endDate" class="ui-input" type="date" />
          <span class="ui-field__help">长期留空</span>
        </div>
        <div class="ui-field pv-span-2">
          <span class="ui-field__label">备注</span>
          <textarea v-model="form.note" class="ui-textarea" rows="2" placeholder="用途说明、特殊约定等"></textarea>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="formOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="save">保存</button>
      </template>
    </UiModal>

    <!-- 作废确认 -->
    <UiModal v-model="voidOpen" title="作废场地" size="lg">
      <div class="modal-sub" style="margin-top: 0; margin-bottom: 10px">{{ voidTarget?.id }} · {{ voidTarget?.name }}</div>
      <div class="ui-text">作废后该场地不再参与分摊，历史费用记录保留。</div>
      <div class="impact-box" style="margin-top: 12px">
        <div class="impact-row"><span>场地面积</span><b>{{ money(voidTarget?.area || 0) }} m²</b></div>
        <div class="impact-row"><span>关联费用</span><b>0 条</b></div>
        <div class="impact-row"><span>关联项目组</span><b>0 个</b></div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="voidOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--danger" @click="doVoid">确认作废</button>
      </template>
    </UiModal>

    <!-- 批量导入场地 -->
    <UiModal v-model="importOpen" title="批量导入场地" size="lg">
      <div class="modal-sub" style="margin-top: 0; margin-bottom: 12px">模板 8 列：名称 | 城市 | 地址 | 产权类型 | 面积 | 月租金 | 工位数 | 负责人</div>
      <div class="ui-field">
        <label class="ui-field__label" for="site-imp">粘贴内容（逗号分隔，或从 Excel 复制）</label>
        <textarea id="site-imp" v-model="importText" class="ui-textarea" rows="6"></textarea>
        <div class="ui-field__help">面积必须大于 0；客户提供的场地月租金填 0</div>
      </div>
      <div v-if="importParsed" class="preview-box" style="margin-top: var(--space-md)">
        <div class="preview-box__head">
          校验结果
          <span>可导入 {{ importOkCount }} 行 / 失败 {{ importBadCount }} 行</span>
        </div>
        <div class="preview-grid preview-grid--3">
          <div><span>可导入行数</span><b>{{ importOkCount }}</b></div>
          <div><span>失败行数</span><b :style="importBadCount ? 'color: var(--palette-error-6)' : ''">{{ importBadCount }}</b></div>
          <div class="preview-grid__total"><span>可导入面积</span><b>{{ money(importOkArea) }} m²</b></div>
        </div>
        <div class="table-wrap" style="max-height: 260px; overflow: auto">
          <table class="ui-table ui-table--dense">
            <thead>
              <tr>
                <th style="width: 48px">行号</th>
                <th>场地名称</th>
                <th>城市</th>
                <th>产权类型</th>
                <th class="cell-num">面积</th>
                <th class="cell-num">月租金</th>
                <th>负责人</th>
                <th>校验结果</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in importRows" :key="r.line">
                <td>{{ r.line }}</td>
                <td>{{ r.name || '—' }}</td>
                <td>{{ r.city || '—' }}</td>
                <td>{{ r.propertyType || '—' }}</td>
                <td class="cell-num">{{ r.area != null && !isNaN(r.area) ? money(r.area) : '—' }}</td>
                <td class="cell-num">{{ r.rent != null && !isNaN(r.rent) ? money(r.rent) : '—' }}</td>
                <td>{{ r.owner || '—' }}</td>
                <td>
                  <span v-if="r.err" class="cell-bad">{{ r.err }}</span>
                  <span v-else class="cell-ok">可导入</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="importOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--default" @click="parseImport">校验并预览</button>
        <button type="button" class="ui-btn ui-btn--primary" :disabled="!importOkCount" @click="commitImport">确认导入</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { useBusinessStore } from '@/stores/business'
import { DEFAULT_MONTH, GROUP_MEMBERS, expTotal, catName, membersOf, round2, sumBy } from '@/data/business'
import { money, moneyC, moneySC, pct } from '../format.js'
import { toastOk, toastWarn, toastErr } from '@/utils/toast'

const router = useRouter()
const store = useBusinessStore()

const CITY_OPTIONS = ['上海', '北京', '苏州', '杭州', '南京', '广州', '深圳']
const CITY_SET = new Set(CITY_OPTIONS)
const PROPERTY_TYPES = ['租赁', '自有', '客户提供']

const draft = reactive({ kw: '', city: '', status: '' })
const applied = reactive({ ...draft })
const page = ref(1)

function apply() {
  Object.assign(applied, draft)
  page.value = 1
}
function reset() {
  Object.assign(draft, { kw: '', city: '', status: '' })
  apply()
}

function statusType(status) {
  if (status === '使用中') return 'success'
  if (status === '筹建') return 'warning'
  return ''
}

const sites = computed(() => {
  store.revision
  return store.sites
})

const stats = computed(() => ({
  count: sites.value.length,
  area: round2(sumBy(sites.value, (s) => Number(s.area) || 0)),
  rent: round2(sumBy(sites.value, (s) => Number(s.monthlyRent) || 0)),
  client: sites.value.filter((s) => s.propertyType === '客户提供').length
}))

const cities = computed(() => [...new Set(sites.value.map((s) => s.city))])

const filtered = computed(() => {
  const kw = applied.kw.trim()
  return sites.value.filter((s) => {
    if (applied.city && s.city !== applied.city) return false
    if (applied.status && s.status !== applied.status) return false
    if (kw && !`${s.name}${s.address}${s.id}${s.owner}`.includes(kw)) return false
    return true
  })
})
const pageRows = computed(() => filtered.value.slice((page.value - 1) * 10, page.value * 10))

function usedOf(s) {
  store.revision
  const gs = s.groups || []
  if (!gs.length) return 0
  return round2(sumBy(
    GROUP_MEMBERS.filter((m) => m.month === DEFAULT_MONTH && gs.includes(m.groupId)),
    (m) => Number(m.headcount) || 0
  ))
}

function refsOf(s) {
  store.revision
  const exp = store.expenses.filter((e) => e.siteId === s.id).length
  const grp = (s.groups || []).length
  return { exp, grp, blocked: exp > 0 || grp > 0 }
}

/* ------------------------------ 详情 ------------------------------ */
const detailId = ref('')
const detail = computed(() => {
  store.revision
  return store.sites.find((s) => s.id === detailId.value) || null
})
const siteExpenses = computed(() => {
  store.revision
  if (!detail.value) return []
  return store.expenses.filter((e) => e.siteId === detail.value.id)
})
const monthExpenses = computed(() => siteExpenses.value.filter((e) => e.month === DEFAULT_MONTH))
const monthExpTotal = computed(() => round2(sumBy(monthExpenses.value, expTotal)))
const members = computed(() => {
  store.revision
  if (!detail.value) return []
  let mem = []
  ;(detail.value.groups || []).forEach((g) => { mem = mem.concat(membersOf(g, DEFAULT_MONTH)) })
  return mem
})

function openDetail(id) {
  detailId.value = id
  window.scrollTo(0, 0)
}
function backToList() {
  detailId.value = ''
  window.scrollTo(0, 0)
}
function goExpenseNew() {
  if (!detail.value) return
  router.push({
    name: 'module-page',
    params: { module: 'business_analysis', page: '成本分摊~费用录入' },
    query: { siteId: detail.value.id, create: '1' }
  })
}
function goExpenseBySite() {
  if (!detail.value) return
  router.push({
    name: 'module-page',
    params: { module: 'business_analysis', page: '成本分摊~费用录入' },
    query: { siteId: detail.value.id }
  })
}

/* ------------------------------ 新增 / 编辑 ------------------------------ */
const formOpen = ref(false)
const formMode = ref('add')
const editingId = ref('')
const editingName = ref('')
const form = reactive({
  name: '', city: '上海', address: '', propertyType: '租赁', status: '使用中',
  area: '', usageArea: '', monthlyRent: '', seatCapacity: '', owner: '',
  startDate: '', endDate: '', note: ''
})

function openAdd() {
  formMode.value = 'add'
  editingId.value = ''
  editingName.value = ''
  Object.assign(form, {
    name: '', city: '上海', address: '', propertyType: '租赁', status: '使用中',
    area: '', usageArea: '', monthlyRent: '', seatCapacity: '', owner: '',
    startDate: '', endDate: '', note: ''
  })
  formOpen.value = true
}

function openEdit(s) {
  formMode.value = 'edit'
  editingId.value = s.id
  editingName.value = s.name
  Object.assign(form, {
    name: s.name, city: s.city, address: s.address || '', propertyType: s.propertyType || '租赁',
    status: s.status || '使用中', area: s.area, usageArea: s.usageArea,
    monthlyRent: s.monthlyRent, seatCapacity: s.seatCapacity, owner: s.owner || '',
    startDate: s.startDate || '', endDate: s.endDate || '', note: s.note || ''
  })
  formOpen.value = true
}

function save() {
  const name = form.name.trim()
  const address = form.address.trim()
  const owner = form.owner.trim()
  const area = Number(form.area)
  if (!name) { toastWarn('请填写场地名称'); return }
  if (!address) { toastWarn('请填写详细地址'); return }
  if (!owner) { toastWarn('请填写负责人'); return }
  if (!(area > 0)) { toastWarn('建筑面积必须大于 0'); return }
  const ua = Number(form.usageArea) || area
  if (ua > area) { toastWarn('可使用面积不能大于建筑面积'); return }
  const rent = Number(form.monthlyRent) || 0
  const seats = Number(form.seatCapacity) || 0
  if (rent < 0) { toastWarn('月租金不能小于 0'); return }
  if (seats < 0) { toastWarn('工位数不能小于 0'); return }
  if (form.startDate && form.endDate && form.endDate < form.startDate) {
    toastWarn('租期止不能早于租期起')
    return
  }
  const payload = {
    name, city: form.city, address, propertyType: form.propertyType, status: form.status,
    area, usageArea: ua, monthlyRent: rent, seatCapacity: seats, owner,
    startDate: form.startDate, endDate: form.endDate, note: form.note
  }
  if (formMode.value === 'add') {
    const id = store.addSite(payload)
    toastOk(`已新增场地 ${name}，编号 ${id}`)
  } else {
    store.updateSite(editingId.value, payload)
    toastOk(`已保存场地 ${name}`)
  }
  formOpen.value = false
}

/* ------------------------------ 作废 ------------------------------ */
const voidOpen = ref(false)
const voidTarget = ref(null)

function askVoid(s) {
  const refs = refsOf(s)
  if (refs.blocked) {
    toastErr(`该场地还有 ${refs.exp} 条费用记录、${refs.grp} 个关联组，不能作废`)
    return
  }
  voidTarget.value = s
  voidOpen.value = true
}
function doVoid() {
  const s = voidTarget.value
  if (!s) return
  store.voidSite(s.id)
  voidOpen.value = false
  toastWarn(`已作废场地 ${s.name}`)
}

/* ------------------------------ 批量导入 ------------------------------ */
const IMPORT_SAMPLE = [
  '上海虹桥交付中心,上海,闵行区申长路 88 号 5 层,租赁,960,28800,110,李静',
  '杭州滨江服务站点,杭州,滨江区江南大道 100 号 3 层,自有,540,0,70,陈立'
].join('\n')

const importOpen = ref(false)
const importText = ref(IMPORT_SAMPLE)
const importRows = ref([])
const importParsed = ref(false)

const importOkCount = computed(() => importRows.value.filter((r) => !r.err).length)
const importBadCount = computed(() => importRows.value.filter((r) => r.err).length)
const importOkArea = computed(() => round2(sumBy(importRows.value.filter((r) => !r.err), (r) => r.area)))

function openImport() {
  importText.value = IMPORT_SAMPLE
  importRows.value = []
  importParsed.value = false
  importOpen.value = true
}

function parseImport() {
  const lines = importText.value.split(/\n/).map((l) => l.trim()).filter(Boolean)
  importRows.value = []
  importParsed.value = true
  if (!lines.length) {
    toastErr('没有可导入的数据')
    return
  }
  const seen = {}
  const rows = []
  lines.forEach((line, i) => {
    const c = line.split(/[,\t]/).map((x) => x.trim())
    let err = ''
    if (c.length < 8) err = '列数不足 8 列'
    const name = c[0] || ''
    const city = c[1] || ''
    const address = c[2] || ''
    const propertyType = c[3] || ''
    const area = Number((c[4] || '').replace(/,/g, ''))
    const rent = Number((c[5] || '0').replace(/,/g, ''))
    const seats = Number((c[6] || '0').replace(/,/g, ''))
    const owner = c[7] || ''
    if (!err && !name) err = '场地名称不能为空'
    if (!err && !address) err = '详细地址不能为空'
    if (!err && !CITY_SET.has(city)) err = `城市「${city}」不在可选范围`
    if (!err && !PROPERTY_TYPES.includes(propertyType)) err = '产权类型需为租赁/自有/客户提供'
    if (!err && !(area > 0)) err = '建筑面积必须大于 0'
    if (!err && (!(rent >= 0) || isNaN(rent))) err = '月租金不能小于 0'
    if (!err && (!(seats >= 0) || isNaN(seats))) err = '工位数不能小于 0'
    if (!err && !owner) err = '负责人不能为空'
    if (!err) {
      if (seen[name]) err = `与本批次第 ${seen[name]} 行名称重复`
      const exist = store.sites.find((s) => s.name === name)
      if (!err && exist) err = `场地名称已存在（${exist.id}）`
    }
    if (!err) seen[name] = i + 1
    rows.push({ line: i + 1, name, city, address, propertyType, area, rent, seats, owner, err })
  })
  importRows.value = rows
  const ok = rows.filter((r) => !r.err).length
  const bad = rows.length - ok
  if (bad) toastWarn(`有 ${bad} 行校验失败，可导入行仍可提交`)
  else if (ok) toastOk(`校验通过，共 ${ok} 行可导入`)
  else toastErr('没有可导入的数据')
}

function commitImport() {
  const okRows = importRows.value.filter((r) => !r.err)
  if (!okRows.length) { toastErr('没有可导入的数据'); return }
  okRows.forEach((r) => {
    store.addSite({
      name: r.name, city: r.city, address: r.address, propertyType: r.propertyType,
      status: '使用中', area: r.area, usageArea: r.area, monthlyRent: r.rent,
      seatCapacity: r.seats, owner: r.owner, startDate: '', endDate: '', groups: [], note: ''
    })
  })
  const bad = importRows.value.filter((r) => r.err).length
  toastOk(`已导入 ${okRows.length} 个场地${bad ? `，${bad} 行失败已跳过` : ''}`)
  importOpen.value = false
  importRows.value = []
  importParsed.value = false
  page.value = 1
}
</script>
