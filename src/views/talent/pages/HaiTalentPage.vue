<template>
  <div>
    <PageHead title="海量人才">
      <span class="ui-tag" :class="store.haiEnt ? 'ui-tag--success' : 'ui-tag--outline'">{{ store.haiEnt ? '已开通' : '未开通' }}</span>
      <button type="button" class="ui-btn ui-btn--default" @click="toggleEnt">
        {{ store.haiEnt ? '企业已开通 · 点击模拟关闭' : '企业未开通 · 点击模拟开通' }}
      </button>
    </PageHead>

    <div v-if="!store.haiEnt" class="ui-alert ui-alert--warning gate">
      <span class="ui-alert__icon">!</span>
      <span>当前企业未开通「海量人才」，仅展示人才概要；联系方式、当前公司与岗位、工作经历已隐藏。</span>
      <button type="button" class="ui-btn ui-btn--link" @click="openEntInfo">了解开通</button>
    </div>

    <div class="ui-card">
      <div class="ui-card__body" style="padding-bottom: var(--space-md)">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">搜索</span>
              <input v-model="draft.kw" class="ui-input pv-filter__ctrl" placeholder="姓名 / 公司 / 部门 / 岗位" @keyup.enter="apply" />
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">学历</span>
              <div class="pv-filter__ctrl">
                <select v-model="draft.edu" class="ui-select" @change="apply">
                  <option value="">全部学历</option>
                  <option v-for="e in TALENT_EDUCATIONS" :key="e" :value="e">{{ e }}</option>
                </select>
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">工作年限</span>
              <div class="pv-filter__ctrl">
                <select v-model="draft.years" class="ui-select" @change="apply">
                  <option value="">全部工作年限</option>
                  <option v-for="y in TALENT_YEARS" :key="y" :value="y">{{ y }}</option>
                </select>
              </div>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">工作地点</span>
              <div class="pv-filter__ctrl">
                <select v-model="draft.loc" class="ui-select" @change="apply">
                  <option value="">全部工作地点</option>
                  <option v-for="l in HAI_LOCATIONS" :key="l" :value="l">{{ l }}</option>
                </select>
              </div>
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="resetFilters">重置</button>
          </div>
        </div>
      </div>

      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>姓名</th>
              <th>学历</th>
              <th>工作年限</th>
              <th>当前公司</th>
              <th>当前岗位</th>
              <th>最近工作经历</th>
              <th>联系方式</th>
              <th>状态</th>
              <th style="width: 90px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="t in pageRows" :key="t.id">
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-strong">{{ t.name }}</div>
                  <div class="pv-cell__sub">{{ t.gender }} · {{ age(t.birthDate) }} 岁 · {{ t.workLocation }}</div>
                </div>
              </td>
              <td>{{ t.education }}</td>
              <td class="pv-num">{{ years(t) }} 年</td>
              <td><span :class="{ 'hai-mask': !store.haiEnt }">{{ store.haiEnt ? t.company : '****' }}</span></td>
              <td><span :class="{ 'hai-mask': !store.haiEnt }">{{ store.haiEnt ? `${t.dept} · ${t.position}` : '****' }}</span></td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main"><span :class="{ 'hai-mask': !store.haiEnt }">{{ store.haiEnt ? t.experiences[0].company : '****' }}</span></div>
                  <div class="pv-cell__sub">
                    <span :class="{ 'hai-mask': !store.haiEnt }">{{ store.haiEnt ? `${t.experiences[0].dept} · ${t.experiences[0].position}` : '****' }}</span>
                    · {{ t.experiences[0].from }} ~ {{ t.experiences[0].to }}
                  </div>
                </div>
              </td>
              <td><div class="pv-cell"><div class="pv-cell__main pv-num">{{ store.haiEnt ? t.mobile : maskMobile(t.mobile) }}</div><div class="pv-cell__sub">{{ store.haiEnt ? t.email : maskEmail(t.email) }}</div></div></td>
              <td><UiTag :text="t.status" /></td>
              <td><button type="button" class="ui-btn ui-btn--link" @click="openDetail(t)">查看详情</button></td>
            </tr>
            <tr v-if="!pageRows.length">
              <td colspan="9"><div class="pv-empty-cell">没有匹配的人才，请调整筛选条件</div></td>
            </tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <UiModal v-model="detailVisible" title="海量人才详情" size="lg">
      <template v-if="current">
        <div class="ui-alert ui-alert--warning" v-if="!store.haiEnt">
          <span class="ui-alert__icon">!</span>
          <span>企业未开通海量人才，联系方式、当前公司与岗位、工作经历已隐藏。</span>
        </div>
        <div class="detail-title" style="margin-top: 8px">
          {{ current.name }}
          <span class="muted detail-sub">{{ age(current.birthDate) }} 岁 · {{ current.gender }} · {{ current.workLocation }}</span>
          <UiTag :text="current.status" style="margin-left: auto" />
        </div>
        <div class="ui-desc" style="margin-top: 16px">
          <div class="ui-desc__item"><div class="ui-desc__label">最高学历</div><div class="ui-desc__value">{{ current.education }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">毕业院校</div><div class="ui-desc__value">{{ current.school || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">专业</div><div class="ui-desc__value">{{ current.major || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">工作年限</div><div class="ui-desc__value">{{ years(current) }} 年（{{ current.experiences.length }} 段经历）</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">工作地点</div><div class="ui-desc__value">{{ current.workLocation }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">员工状态</div><div class="ui-desc__value"><UiTag :text="current.status" /></div></div>
        </div>
        <div class="sec-title">
          联系方式
          <span v-if="!store.haiEnt" class="ui-tag ui-tag--outline">未开通</span>
        </div>
        <div class="ui-desc">
          <div class="ui-desc__item"><div class="ui-desc__label">手机号</div><div class="ui-desc__value pv-num">{{ store.haiEnt ? current.mobile : maskMobile(current.mobile) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">邮箱</div><div class="ui-desc__value">{{ store.haiEnt ? current.email : maskEmail(current.email) }}</div></div>
        </div>
        <div class="sec-title">当前任职</div>
        <div class="ui-desc">
          <div class="ui-desc__item"><div class="ui-desc__label">公司</div><div class="ui-desc__value"><span :class="{ 'hai-mask': !store.haiEnt }">{{ store.haiEnt ? current.company : '****' }}</span></div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">部门 / 职位</div><div class="ui-desc__value"><span :class="{ 'hai-mask': !store.haiEnt }">{{ store.haiEnt ? `${current.dept} · ${current.position}` : '****' }}</span></div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">入职日期</div><div class="ui-desc__value pv-num">{{ current.hireDate }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">离职日期</div><div class="ui-desc__value pv-num">{{ current.leaveDate || '—' }}</div></div>
        </div>
        <div class="sec-title">工作经历</div>
        <div v-for="(e, i) in current.experiences" :key="i" class="exp-row">
          <div>
            <div class="exp-main"><span :class="{ 'hai-mask': !store.haiEnt }">{{ store.haiEnt ? e.company : '****' }}</span></div>
            <div class="pv-cell__sub"><span :class="{ 'hai-mask': !store.haiEnt }">{{ store.haiEnt ? `${e.dept} · ${e.position}` : '****' }}</span></div>
          </div>
          <div class="exp-time">
            {{ e.from }} ~ {{ e.to }}
            <span class="ui-tag ui-tag--outline">{{ e.change }}</span>
          </div>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" v-if="!store.haiEnt" @click="openEntInfo">了解开通</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="detailVisible = false">关闭</button>
      </template>
    </UiModal>
    <UiModal v-model="entInfoVisible" title="开通「海量人才」">
      <div class="ent-info">
        海量人才汇总全平台注册企业员工档案与异动记录，是招聘获客的公共人才池。开通后可查看：<br />
        · 完整手机号与邮箱，可直接联系候选人；<br />
        · 历史在职公司与历史岗位（含调岗、主体变更记录）；<br />
        · 按学历、工作年限、工作地点精确筛选并导出结果。<br /><br />
        未开通时仍可浏览姓名、年龄、学历、院校、工作年限等概要信息。
      </div>
      <div class="ui-alert ui-alert--warning" style="margin-top: 14px">
        <span>点击页面右上角开关即可开通，无需联系管理员。</span>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--primary" @click="entInfoVisible = false">我知道了</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import PageHead from '@/components/ui/PageHead.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiTag from '@/components/ui/UiTag.vue'
import { toastOk, toastInfo } from '@/utils/toast'
import { useTalentStore, TALENT_EDUCATIONS, TALENT_YEARS, HAI_LOCATIONS } from '@/stores/talent'

const store = useTalentStore()

const draft = reactive({ kw: '', edu: '', years: '', loc: '' })
const applied = reactive({ kw: '', edu: '', years: '', loc: '' })
const page = ref(1)
const size = ref(10)

const filtered = computed(() =>
  store.haiTalents.filter((t) => {
    if (applied.edu && t.education !== applied.edu) return false
    if (applied.loc && t.workLocation !== applied.loc) return false
    if (applied.years) {
      const y = years(t)
      const map = { '1年内': [0, 1], '1-3年': [1, 3], '3-5年': [3, 5], '5-10年': [5, 10], '10年以上': [10, 99] }
      const [a, b] = map[applied.years]
      if (y < a || y >= b) return false
    }
    if (applied.kw) {
      const kw = applied.kw.toLowerCase()
      const hay = [t.name, t.company, t.dept, t.position, t.school, t.major].join(' ').toLowerCase()
      if (!hay.includes(kw)) return false
    }
    return true
  })
)

const pageRows = computed(() => {
  const start = (page.value - 1) * size.value
  return filtered.value.slice(start, start + size.value)
})

watch([filtered, size], () => {
  const pages = Math.max(1, Math.ceil(filtered.value.length / size.value))
  if (page.value > pages) page.value = pages
})

function apply() {
  Object.assign(applied, draft)
  page.value = 1
}

function resetFilters() {
  Object.assign(draft, { kw: '', edu: '', years: '', loc: '' })
  apply()
}

function age(birth) {
  if (!birth) return '—'
  const y = new Date('2026-12-14').getFullYear() - Number(birth.slice(0, 4))
  return Math.max(20, y)
}

function years(t) {
  if (!t.hireDate) return 0
  const start = new Date(t.hireDate + 'T00:00:00')
  const end = t.leaveDate ? new Date(t.leaveDate + 'T00:00:00') : new Date('2026-12-14T00:00:00')
  return Math.max(0, Math.floor((end - start) / (365.25 * 24 * 3600 * 1000)))
}

function maskMobile(m) {
  return m ? m.slice(0, 3) + '****' + m.slice(7) : '—'
}

function maskEmail(e) {
  if (!e) return '—'
  const [n, d] = e.split('@')
  return `${n.slice(0, 2)}****@${d}`
}

const detailVisible = ref(false)
const current = ref(null)

function openDetail(t) {
  current.value = t
  detailVisible.value = true
}

const entInfoVisible = ref(false)
function openEntInfo() {
  entInfoVisible.value = true
}
function toggleEnt() {
  store.toggleHai()
  toastOk(store.haiEnt ? '已开通海量人才，完整信息已解锁' : '已关闭开通状态，敏感信息已隐藏')
}
</script>

<style scoped>
.ent-info {
  font-size: 13px;
  line-height: 1.9;
  color: rgba(0, 0, 0, 0.72);
}
.gate {
  margin-bottom: 12px;
}
.detail-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 600;
}
.detail-sub {
  font-size: 12px;
  font-weight: 400;
}
.sec-title {
  margin: 18px 0 8px;
  font-size: 13px;
  font-weight: 600;
  color: rgba(0, 0, 0, 0.85);
}
.hai-mask {
  display: inline-block;
  min-width: 52px;
  padding: 0 6px;
  border-radius: 4px;
  background: rgba(0, 0, 0, 0.06);
  color: rgba(0, 0, 0, 0.45);
  letter-spacing: 2px;
  text-align: center;
}
.exp-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px;
  border: 1px solid var(--divider-color);
  border-radius: 6px;
  margin-bottom: 8px;
}
.exp-main {
  font-size: 13px;
  font-weight: 500;
  margin-bottom: 3px;
}
.exp-time {
  font-size: 12px;
  color: rgba(0, 0, 0, 0.45);
  white-space: nowrap;
}
</style>
