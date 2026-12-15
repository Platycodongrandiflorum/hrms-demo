<template>
  <div>
    <PageHead title="考勤组管理">
      <button type="button" class="ui-btn ui-btn--primary" @click="openForm()">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>
        新增考勤组
      </button>
    </PageHead>

    <div class="ui-card">
      <div class="ui-card__body" style="padding-bottom: var(--space-md)">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">考勤组名称</span>
              <input v-model="draft.name" class="ui-input pv-filter__ctrl" placeholder="输入名称关键字" @keyup.enter="apply" />
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">类型</span>
              <div class="pv-filter__ctrl">
                <select v-model="draft.type" class="ui-select" @change="apply">
                  <option value="">全部类型</option><option>固定班制</option><option>排班制</option><option>自由工时</option>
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
          <thead><tr><th>考勤组名称</th><th>人数</th><th>类型</th><th>打卡方式</th><th>考勤时间</th><th>负责人</th><th>操作</th></tr></thead>
          <tbody>
            <tr v-for="g in pageRows" :key="g.id">
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-strong">{{ g.name }}</div>
                  <div class="pv-cell__sub">{{ g.desc }}</div>
                </div>
              </td>
              <td class="pv-num">{{ memberCount(g.id) }} 人</td>
              <td><span class="ui-tag" :class="g.type === '排班制' ? 'ui-tag--primary' : 'ui-tag--outline'">{{ g.type }}</span></td>
              <td>
                <span v-if="g.ways.length" class="ui-tag ui-tag--outline">{{ g.ways[0] }}</span>
                <span v-if="g.ways.length > 1" class="ui-tag ui-tag--outline" style="margin-left: 4px">+{{ g.ways.length - 1 }}</span>
                <span v-if="!g.ways.length" class="ui-text--tertiary">未设置</span>
              </td>
              <td>{{ g.shift }}</td>
              <td>{{ g.owner }}</td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link" @click="openForm(g)">编辑</button>
                  <button type="button" class="ui-btn ui-btn--link" @click="openMembers(g)">成员</button>
                  <button type="button" class="ui-btn ui-btn--link ui-btn--danger" @click="askDelete(g)">删除</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length"><td colspan="7"><div class="pv-empty-cell">没有符合条件的考勤组</div></td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <UiModal v-model="formOpen" :title="editing ? `编辑考勤组 · ${form.name}` : '新增考勤组'" size="lg">
      <div class="form-block">
        <div class="form-block__title">基本信息</div>
        <div class="form-block__hint">考勤组的识别信息与管理范围</div>
        <div class="pv-form-grid">
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">考勤组名称</label>
            <input v-model="form.name" class="ui-input" :class="{ 'ui-input--error': errors.name }" placeholder="请输入考勤组名称" />
            <div v-if="errors.name" class="ui-field__error">{{ errors.name }}</div>
          </div>
          <div class="ui-field">
            <label class="ui-field__label ui-field__label--required">考勤类型</label>
            <select v-if="!editing" v-model="form.type" class="ui-select" @change="onTypeChange">
              <option>固定班制</option><option>排班制</option><option>自由工时</option>
            </select>
            <input v-else class="ui-input" :value="form.type" disabled />
            <div class="ui-field__help">{{ editing ? '考勤组创建后类型不可修改，如需变更需新建考勤组' : '类型决定排班方式与打卡要求' }}</div>
          </div>
          <div class="ui-field">
            <label class="ui-field__label">负责人</label>
            <select v-model="form.owner" class="ui-select">
              <option v-for="u in owners" :key="u" :value="u">{{ u }}</option>
            </select>
            <div class="ui-field__help">负责人可自行排班与导出数据</div>
          </div>
          <div class="ui-field">
            <label class="ui-field__label">考勤组时区</label>
            <select v-model="form.tz" class="ui-select">
              <option>(UTC+08:00) 北京 / 上海</option><option>(UTC+09:00) 东京</option>
            </select>
            <div class="ui-field__help">时区创建后不可更改</div>
          </div>
          <div class="ui-field">
            <label class="ui-field__label">需要打卡人员</label>
            <div class="member-summary">
              <span>已选 <b>{{ form.type === '自由工时' ? 0 : (editing ? memberCount(editing.id) : 0) }}</b> 人</span>
              <button v-if="editing" type="button" class="ui-btn ui-btn--link" @click="openMembers(editing)">查看 / 调整</button>
              <span v-else class="ui-text--tertiary" style="font-size: 12px">保存后调整成员</span>
            </div>
            <div class="ui-field__help">加入新考勤组会自动从原考勤组移除</div>
          </div>
          <div class="ui-field">
            <label class="ui-field__label">无需打卡人员</label>
            <input class="ui-input" :value="form.type === '自由工时' ? (editing ? memberNames(editing.id) || '（暂无成员）' : '（保存后调整）') : '（无）'" disabled />
            <div class="ui-field__help">免打卡人员不参与迟到早退判定</div>
          </div>
          <div class="ui-field" style="grid-column: span 2">
            <label class="ui-field__label">说明</label>
            <input v-model="form.desc" class="ui-input" placeholder="选填，展示在考勤组列表" />
          </div>
        </div>
      </div>

      <div class="form-block">
        <div class="form-block__title">考勤班次</div>
        <div class="form-block__hint">固定班制绑定默认班次；排班制按排班表执行，班次与排班周期在「排班管理」维护</div>
        <div class="pv-form-grid">
          <div class="ui-field">
            <label class="ui-field__label">默认班次</label>
            <select v-model="form.shift" class="ui-select" :disabled="form.type !== '固定班制'">
              <option v-if="form.type === '排班制'">按排班表</option>
              <option v-if="form.type === '自由工时'">不打卡</option>
              <template v-if="form.type === '固定班制'">
                <option v-for="s in fixedShiftOptions" :key="s.code" :value="`${s.name}（${s.start}-${s.end}）`">{{ s.name }}（{{ s.start }}-{{ s.end }}）</option>
              </template>
            </select>
            <div class="ui-field__help">{{ form.type === '排班制' ? '排班制按排班表执行，班次在「排班管理」安排' : form.type === '自由工时' ? '自由工时免打卡，无需绑定班次' : '固定班制绑定默认班次' }}</div>
          </div>
          <div class="ui-field">
            <label class="ui-field__label">每日考勤开始时间</label>
            <input v-model="form.dayStart" type="time" class="ui-input" />
            <div class="ui-field__help">用于界定考勤日与跨天班归属</div>
          </div>
        </div>
      </div>

      <div class="form-block">
        <div class="form-block__title">数据来源与校验方式</div>
        <div class="form-block__hint">来源决定能收到哪些打卡，校验决定这次打卡是否被采信；两者至少各有一项</div>
        <div class="pv-form-grid">
          <div class="ui-field">
            <label class="ui-field__label" :class="{ 'ui-field__label--required': form.type !== '自由工时' }">打卡方式（数据来源）</label>
            <div class="check-row">
              <label v-for="w in wayOptions" :key="w" class="ui-check" style="display: inline-flex; gap: 6px; align-items: center">
                <input v-model="form.ways" type="checkbox" :value="w" :disabled="form.type === '自由工时'" />
                <span>{{ w }}</span>
              </label>
            </div>
            <div class="ui-field__help">同一考勤日内多条打卡按主来源优先取一条，其余挂在该行下作佐证</div>
          </div>
          <div class="ui-field">
            <label class="ui-field__label" :class="{ 'ui-field__label--required': form.type !== '自由工时' }">校验方式</label>
            <div class="check-row">
              <label v-for="v in verifyOptions" :key="v" class="ui-check" style="display: inline-flex; gap: 6px; align-items: center">
                <input v-model="form.verify" type="checkbox" :value="v" :disabled="form.type === '自由工时'" />
                <span>{{ v }}</span>
              </label>
            </div>
            <div class="ui-field__help">定位围栏需填写考勤地点，WiFi 打卡需填写 WiFi 名称</div>
          </div>
          <div class="ui-field">
            <label class="ui-field__label">打卡地点</label>
            <input v-model="form.placeText" class="ui-input" placeholder="多个地点用顿号分隔" />
          </div>
          <div class="ui-field">
            <label class="ui-field__label">指定 WiFi</label>
            <input v-model="form.wifiText" class="ui-input" placeholder="多个 WiFi 用顿号分隔" />
          </div>
        </div>
      </div>

      <div class="form-block">
        <div class="form-block__title">考勤设置</div>
        <div class="form-block__hint">判定阈值与补卡 / 加班 / 假期规则，直接影响考勤统计与薪资扣款</div>
        <div class="pv-form-grid">
          <div class="ui-field">
            <label class="ui-field__label">弹性上下班</label>
            <select v-model="form.flexible" class="ui-select">
              <option value="否">否，固定上下班</option>
              <option value="是">是，上下班各弹性 60 分钟</option>
            </select>
          </div>
          <div class="ui-field">
            <label class="ui-field__label">迟到 / 旷工判定</label>
            <input v-model="form.lateRule" class="ui-input" />
            <div class="ui-field__help">超过阈值记严重迟到或旷工半天</div>
          </div>
          <div class="ui-field">
            <label class="ui-field__label">补卡次数上限</label>
            <input v-model="form.cardLimit" class="ui-input" />
          </div>
          <div class="ui-field">
            <label class="ui-field__label">可补卡类型</label>
            <select v-model="form.cardType" class="ui-select">
              <option>缺卡</option><option>迟到</option><option>早退</option><option>缺卡 + 迟到 + 早退</option>
            </select>
          </div>
          <div class="ui-field" style="grid-column: span 2">
            <label class="ui-field__label">加班规则</label>
            <textarea v-model="form.otRule" class="ui-textarea" rows="2"></textarea>
          </div>
          <div class="ui-field" style="grid-column: span 2">
            <label class="ui-field__label">假期规则</label>
            <textarea v-model="form.annualRule" class="ui-textarea" rows="2"></textarea>
          </div>
          <div class="ui-field" style="grid-column: span 2">
            <label class="ui-field__label">协助管理人员</label>
            <div class="check-row">
              <label v-for="u in owners.filter((x) => x !== form.owner)" :key="u" class="ui-check" style="display: inline-flex; gap: 6px; align-items: center">
                <input v-model="form.assistants" type="checkbox" :value="u" />
                <span>{{ u }}</span>
              </label>
            </div>
            <div class="ui-field__help">协助管理人员可查看本组排班与出勤，但不能修改考勤组规则</div>
          </div>
        </div>
      </div>

      <div class="pv-muted-note">规则保存后对新产生的考勤日生效，历史考勤数据不会重算。</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="formOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submit">保存规则</button>
      </template>
    </UiModal>

    <UiModal v-model="memberOpen" :title="`需要打卡人员 · ${memberGroup ? memberGroup.name : ''}`" size="lg">
      <div class="ui-alert ui-alert--info" style="margin-bottom: 12px">
        <span class="ui-alert__icon">i</span>
        <span>一位员工只能属于一个考勤组；加入本组后会自动从原考勤组移除，并套用新组规则。</span>
      </div>
      <div class="pv-filters" style="margin-bottom: 10px">
        <div class="pv-filter">
          <span class="pv-filter__label">人员</span>
          <input v-model="memberKeyword" class="ui-input pv-filter__ctrl" placeholder="姓名 / 工号 / 部门" />
        </div>
        <div class="pv-filter">
          <span class="pv-filter__label">范围</span>
          <div class="pv-filter__ctrl">
            <select v-model="memberScope" class="ui-select">
              <option value="">全部员工</option><option value="in">本组成员</option><option value="out">非本组成员</option>
            </select>
          </div>
        </div>
        <span class="ui-text--tertiary" style="align-self: flex-end; padding-bottom: 7px; font-size: 12px">本组共 {{ memberGroup ? memberCount(memberGroup.id) : 0 }} 人</span>
      </div>
      <div class="pv-table-wrap">
        <table class="ui-table">
          <thead><tr><th>姓名</th><th>部门</th><th>职位</th><th>员工类型</th><th>当前考勤组</th><th>操作</th></tr></thead>
          <tbody>
            <tr v-for="e in memberRows" :key="e.id">
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-strong">{{ e.name }}</div>
                  <div class="pv-cell__sub pv-num">{{ e.no }}</div>
                </div>
              </td>
              <td>{{ e.dept }}</td>
              <td>{{ e.position }}</td>
              <td>{{ e.empType || e.type || '—' }}</td>
              <td>
                {{ groupNameOf(e) }}
                <span v-if="memberGroup && groupIdOf(e) === memberGroup.id" class="ui-tag ui-tag--primary" style="margin-left: 4px">本组</span>
              </td>
              <td>
                <div class="pv-ops">
                  <button v-if="memberGroup && groupIdOf(e) === memberGroup.id" type="button" class="ui-btn ui-btn--link ui-btn--danger" @click="moveOut(e)">移出本组</button>
                  <button v-else type="button" class="ui-btn ui-btn--link" @click="moveIn(e)">加入本组</button>
                </div>
              </td>
            </tr>
            <tr v-if="!memberRows.length"><td colspan="6"><div class="pv-empty-cell">没有符合条件的人员</div></td></tr>
          </tbody>
        </table>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--primary" @click="memberOpen = false">完成</button>
      </template>
    </UiModal>

    <UiConfirm v-model="deleteOpen" title="删除考勤组" danger ok-text="确认删除" :text="`确定删除考勤组「${deleting && deleting.name}」吗？`" extra="删除后不可恢复；组内员工需先移出，历史出勤数据保留。" @confirm="doDelete" />
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { usePeopleStore } from '@/stores/people'
import { useAttendanceStore } from '@/stores/attendance'
import PageHead from '@/components/ui/PageHead.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import UiConfirm from '@/components/ui/UiConfirm.vue'
import { toastOk, toastWarn, toastErr } from '@/utils/toast'
import { groupIdOf } from '../data'

const people = usePeopleStore()
const att = useAttendanceStore()
onMounted(() => att.ensureSeeded(people.employees))

const owners = ['陈静', '周敏', '王芳', '刘洋', '马晓东']
const wayOptions = ['考勤机人脸识别', 'App 人脸识别', 'GPS 定位', 'WiFi 打卡', '免打卡']
const verifyOptions = ['定位围栏', '指定 WiFi', '人脸识别', '指纹识别', '刷卡', '设备绑定']

const draft = reactive({ name: '', type: '' })
const filters = reactive({ name: '', type: '' })
const page = ref(1)
const size = ref(10)

const filtered = computed(() =>
  att.groups.filter((g) => {
    if (filters.name && !g.name.includes(filters.name)) return false
    if (filters.type && g.type !== filters.type) return false
    return true
  })
)
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))
function apply() {
  Object.assign(filters, draft)
  page.value = 1
}
function reset() {
  Object.assign(draft, { name: '', type: '' })
  apply()
}
function memberCount(id) {
  return people.employees.filter((e) => groupIdOf(e) === id).length
}
function memberNames(id) {
  return people.employees.filter((e) => groupIdOf(e) === id).map((e) => e.name).join('、')
}
function groupNameOf(e) {
  const g = att.groups.find((x) => x.id === groupIdOf(e))
  return g ? g.name : '—'
}
function defaultGroupId() {
  return att.groups.length ? att.groups[0].id : 1
}
function fallbackGroupId(excludeId) {
  const g = att.groups.find((x) => x.id !== excludeId)
  return g ? g.id : defaultGroupId()
}

/* ---------- 成员管理 ---------- */
const memberOpen = ref(false)
const memberGroup = ref(null)
const memberKeyword = ref('')
const memberScope = ref('')
const memberRows = computed(() => {
  if (!memberGroup.value) return []
  const gid = memberGroup.value.id
  const kw = memberKeyword.value.trim()
  return people.employees
    .filter((e) => {
      if (kw && ![e.name, e.no, e.dept, e.position].some((v) => String(v || '').includes(kw))) return false
      if (memberScope.value === 'in' && groupIdOf(e) !== gid) return false
      if (memberScope.value === 'out' && groupIdOf(e) === gid) return false
      return true
    })
    .slice()
    .sort((a, b) => (groupIdOf(b) === gid ? 1 : 0) - (groupIdOf(a) === gid ? 1 : 0) || a.no.localeCompare(b.no))
})
function openMembers(g) {
  if (!g) return
  memberGroup.value = g
  memberKeyword.value = ''
  memberScope.value = ''
  memberOpen.value = true
}
function moveIn(e) {
  const g = memberGroup.value
  if (!g) return
  const oldId = groupIdOf(e)
  const oldName = groupNameOf(e)
  people.updateEmployee(e.id, { groupId: g.id })
  toastOk(`${e.name} 已加入「${g.name}」${oldId !== g.id ? `，并从「${oldName}」移除` : ''}，将套用新组规则`)
}
function moveOut(e) {
  const g = memberGroup.value
  if (!g) return
  const fid = fallbackGroupId(g.id)
  const fg = att.groups.find((x) => x.id === fid)
  people.updateEmployee(e.id, { groupId: fid })
  toastWarn(`${e.name} 已从「${g.name}」移出，转入「${fg ? fg.name : '默认考勤组'}」`)
}

/* ---------- 表单 ---------- */
const formOpen = ref(false)
const editing = ref(null)
const errors = reactive({ name: '' })
const fixedShiftOptions = computed(() => att.shifts.filter((s) => s.status === '启用' && s.type !== '自由班'))
const blankForm = () => ({
  name: '', type: '固定班制', owner: '陈静', tz: '(UTC+08:00) 北京 / 上海',
  shift: '标准班（09:00-18:00）', dayStart: '00:00',
  ways: ['考勤机人脸识别'], verify: ['人脸识别', '定位围栏'],
  placeText: '总部大厦 A 座（有效半径 300 米）', wifiText: 'HRMS-Office',
  lateRule: '迟到 ≤ 30 分钟记「迟到」；> 30 分钟记「严重迟到」',
  cardLimit: '每自然月 3 次', cardType: '缺卡 + 迟到 + 早退',
  otRule: '工作日延时加班需提前申请；休息日加班按 1:1 折算调休，法定节假日按 3 倍工资计发。',
  annualRule: '按工龄档发放法定年假；当年未休完可结转 5 天，次年 3 月 31 日失效。',
  flexible: '否', assistants: [], desc: ''
})
const form = reactive(blankForm())

function onTypeChange() {
  if (form.type === '自由工时') {
    form.ways = ['免打卡']
    form.verify = []
    form.shift = '不打卡'
  } else if (form.type === '排班制') {
    form.shift = '按排班表'
    if (!form.ways.length || form.ways.includes('免打卡')) form.ways = ['考勤机人脸识别', 'App 人脸识别']
    if (!form.verify.length) form.verify = ['人脸识别', '定位围栏']
  } else {
    const opt = fixedShiftOptions.value[0]
    form.shift = opt ? `${opt.name}（${opt.start}-${opt.end}）` : '标准班（09:00-18:00）'
    if (!form.ways.length || form.ways.includes('免打卡')) form.ways = ['考勤机人脸识别']
    if (!form.verify.length) form.verify = ['人脸识别']
  }
}

function openForm(g) {
  editing.value = g || null
  errors.name = ''
  if (g) {
    Object.assign(form, {
      name: g.name, type: g.type, owner: g.owner, tz: g.tz || '(UTC+08:00) 北京 / 上海',
      shift: g.shift, dayStart: g.dayStart || '00:00',
      ways: [...(g.ways || [])], verify: [...(g.verify || ['人脸识别'])],
      placeText: (g.places || []).join('、'), wifiText: (g.wifi || []).join('、'),
      lateRule: g.lateRule, cardLimit: g.cardLimit,
      cardType: (g.cardTypes || []).length > 1 ? '缺卡 + 迟到 + 早退' : (g.cardTypes && g.cardTypes[0]) || '缺卡',
      otRule: g.otRule || blankForm().otRule,
      annualRule: g.annualRule || blankForm().annualRule,
      flexible: g.flexible || '否', assistants: [...(g.assistants || [])], desc: g.desc
    })
  } else {
    Object.assign(form, blankForm())
  }
  formOpen.value = true
}

function submit() {
  errors.name = form.name.trim() ? '' : '请输入考勤组名称'
  if (errors.name) return
  if (att.groups.some((g) => g.name === form.name.trim() && (!editing.value || editing.value.id !== g.id))) {
    errors.name = '考勤组名称已存在'
    toastErr('考勤组名称已存在，请更换名称')
    return
  }
  const isFree = form.type === '自由工时'
  if (!isFree) {
    if (!form.ways.length) return toastErr('请至少选择一种打卡方式（数据来源）')
    if (!form.verify.length) return toastErr('请至少选择一种校验方式')
    if (form.ways.includes('GPS 定位') && !form.placeText.trim()) return toastErr('已启用 GPS 定位，请至少填写一个打卡地点')
    if (form.ways.includes('WiFi 打卡') && !form.wifiText.trim()) return toastErr('已启用 WiFi 打卡，请至少填写一个 WiFi 名称')
  }
  const payload = {
    name: form.name.trim(),
    type: form.type,
    shift: form.shift,
    owner: form.owner,
    tz: form.tz,
    dayStart: form.dayStart || '00:00',
    ways: isFree ? ['免打卡'] : [...form.ways],
    verify: isFree ? [] : [...form.verify],
    places: form.placeText.split(/[、,，]/).map((x) => x.trim()).filter(Boolean),
    wifi: form.wifiText.split(/[、,，]/).map((x) => x.trim()).filter(Boolean),
    lateRule: form.lateRule,
    cardLimit: form.cardLimit,
    cardTypes: form.cardType === '缺卡 + 迟到 + 早退' ? ['缺卡', '迟到', '早退'] : [form.cardType],
    otRule: form.otRule,
    annualRule: form.annualRule,
    flexible: form.flexible,
    assistants: [...form.assistants],
    desc: form.desc,
    needPunch: !isFree,
    scheduleMode: form.type === '排班制' ? 'cycle' : 'manual'
  }
  if (editing.value) {
    att.updateGroup(editing.value.id, payload)
    toastOk(`考勤组「${payload.name}」规则已保存`)
  } else {
    att.addGroup({ ...payload, selfSelect: false, autoMatch: false, allowSwap: true, defaultCycleId: '' })
    toastOk(`已创建考勤组：${payload.name}`)
  }
  formOpen.value = false
}

const deleteOpen = ref(false)
const deleting = ref(null)
function askDelete(g) {
  if (memberCount(g.id) > 0) {
    toastWarn(`「${g.name}」仍有 ${memberCount(g.id)} 名成员，请先移出成员后再删除`)
    return
  }
  deleting.value = g
  deleteOpen.value = true
}
function doDelete() {
  if (!deleting.value) return
  att.removeGroup(deleting.value.id)
  toastOk(`已删除考勤组：${deleting.value.name}`)
}
</script>

<style scoped>
.form-block { padding: 12px 0 4px; border-bottom: 1px solid #f0f0f0; margin-bottom: 10px; }
.form-block__title { font-size: 13px; font-weight: 600; color: #1f1f1f; margin-bottom: 2px; }
.form-block__hint { font-size: 12px; color: #8c8c8c; margin-bottom: 10px; }
.check-row { display: flex; flex-wrap: wrap; gap: 8px 16px; padding: 6px 0; }
.member-summary { display: flex; align-items: center; justify-content: space-between; border: 1px solid #e5e7eb; border-radius: 6px; padding: 7px 10px; min-height: 34px; font-size: 13px; }
.ui-btn--link.ui-btn--danger { background: transparent; border-color: transparent; color: #ff4d4f; padding: 0; }
.ui-btn--link.ui-btn--danger:hover { background: transparent; color: #ff7875; }
</style>
