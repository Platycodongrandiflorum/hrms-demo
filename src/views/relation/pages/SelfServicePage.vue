<template>
  <div>
    <PageHead title="员工自助服务" />

    <div class="rl-head-card">
      <div class="rl-profile">
        <div class="rl-avatar">陈</div>
        <div>
          <div class="rl-profile__name">
            {{ rl.profile.name }}
            <UiTag :text="rl.profile.status" />
          </div>
          <div class="rl-profile__sub">员工编号 {{ rl.profile.no }} · 部门 {{ rl.profile.dept }} · {{ rl.profile.position }}</div>
        </div>
        <div class="rl-profile__stats">
          <div class="rl-profile__stat"><span>工作年限</span><b>{{ workYears }} 年</b></div>
          <div class="rl-profile__stat"><span>技能</span><b>{{ rl.profile.skills }}</b></div>
        </div>
      </div>
    </div>

    <div class="rl-tabs">
      <button v-for="t in tabs" :key="t.key" type="button" class="rl-tab" :class="{ 'is-on': tab === t.key }" @click="tab = t.key">
        <span v-html="t.icon" style="display: inline-flex"></span>{{ t.label }}
      </button>
    </div>

    <!-- 个人信息 -->
    <template v-if="tab === 'info'">
      <div class="rl-section">
        <div class="rl-section__head">
          <h3>入职信息</h3>
          <div class="rl-section__act">
            <button type="button" class="ui-btn ui-btn--primary" @click="openProfile">+ 填写个人信息</button>
          </div>
        </div>
        <table class="rl-info-table">
          <tbody>
            <tr>
              <th>姓名</th><td>{{ rl.profile.name }}</td>
              <th>性别</th><td>{{ rl.profile.gender }}</td>
            </tr>
            <tr>
              <th>身份证号</th><td>{{ maskIdCard }}</td>
              <th>出生日期</th><td>{{ rl.profile.birthDate }}</td>
            </tr>
            <tr>
              <th>民族</th><td>{{ rl.profile.nation }}</td>
              <th>籍贯</th><td>{{ rl.profile.nativePlace }}</td>
            </tr>
            <tr>
              <th>政治面貌</th><td>{{ rl.profile.politics }}</td>
              <th>婚姻状况</th><td>{{ rl.profile.marriage }}</td>
            </tr>
            <tr>
              <th>学历</th><td>{{ rl.profile.education }}</td>
              <th>专业</th><td>{{ rl.profile.major }}</td>
            </tr>
            <tr>
              <th>毕业院校</th><td>{{ rl.profile.school }}</td>
              <th>联系电话</th><td>{{ rl.profile.phone }}</td>
            </tr>
            <tr>
              <th>紧急联系人</th><td>{{ rl.profile.emergency }}</td>
              <th>家庭住址</th><td>{{ rl.profile.address }}</td>
            </tr>
            <tr>
              <th>银行卡账号</th><td colspan="3">{{ rl.profile.bank }}</td>
            </tr>
          </tbody>
        </table>

        <div class="rl-section__head" style="padding-bottom: 6px"><h3 style="border-left-color: transparent; padding-left: 0; font-size: 13px">证明材料附件</h3></div>
        <div class="rl-files">
          <div v-for="f in rl.attachments" :key="f.id" class="rl-file">
            <span class="rl-file__name">{{ f.name }}</span>
            <span class="ui-tag" :class="f.status === '已上传' ? 'ui-tag--success' : 'ui-tag--warning'">{{ f.status }}</span>
            <div class="rl-file__act">
              <template v-if="f.status === '已上传'">
                <button type="button" class="rl-file__link" @click="toastOk(`${f.name} 已开始下载`)">下载</button>
                <button type="button" class="rl-file__link is-danger" @click="removeAttachment(f)">删除</button>
              </template>
              <button v-else type="button" class="rl-file__link" @click="upload(f)">上传</button>
            </div>
          </div>
        </div>

        <div class="rl-section__head" style="padding-bottom: 6px"><h3 style="border-left-color: transparent; padding-left: 0; font-size: 13px">其他材料附件</h3></div>
        <div class="rl-files">
          <div v-for="f in rl.otherFiles" :key="f.id" class="rl-file">
            <div>
              <div class="rl-file__name">{{ f.name }}</div>
              <div class="rl-file__meta">{{ f.size }} · {{ f.date }}</div>
            </div>
            <div class="rl-file__act">
              <button type="button" class="rl-file__link" @click="toastOk(`${f.name} 已开始下载`)">下载</button>
              <button type="button" class="rl-file__link is-danger" @click="removeOther(f)">删除</button>
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- 薪资查询 -->
    <template v-else-if="tab === 'pay'">
      <div class="rl-section">
        <div class="pv-toolbar" style="padding: 0 0 12px; border: 0">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">发放月份</span>
              <select v-model="payMonth" class="ui-select pv-filter__ctrl" style="width: 140px">
                <option value="">全部月份</option>
                <option v-for="m in payMonths" :key="m" :value="m">{{ m }}</option>
              </select>
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="applyPay">查询</button>
            <span style="font-size: 12px; color: #8c8c8c; margin-left: 8px">薪资明细仅本人可见，请勿向他人透露</span>
          </div>
        </div>
        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead>
              <tr>
                <th>发放月份</th><th>基本工资</th><th>绩效工资</th><th>岗位津贴</th><th>加班工资</th>
                <th>社保(个人)</th><th>公积金(个人)</th><th>个税</th><th>应发合计</th><th>实发工资</th><th>状态</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="p in pagedPayroll" :key="p.month">
                <td class="pv-num pv-strong">{{ p.month }}</td>
                <td class="pv-num">{{ num(p.base) }}</td>
                <td class="pv-num">{{ num(p.perf) }}</td>
                <td class="pv-num">{{ num(p.allow) }}</td>
                <td class="pv-num">{{ p.overtime ? num(p.overtime) : '—' }}</td>
                <td class="pv-num">{{ num(p.social) }}</td>
                <td class="pv-num">{{ num(p.fund) }}</td>
                <td class="pv-num">{{ num(p.tax) }}</td>
                <td class="pv-num">{{ num(p.total) }}</td>
                <td class="pv-num pv-strong">{{ num(p.net) }}</td>
                <td>
                  <span class="ui-tag" :class="p.status === '已发放' ? 'ui-tag--success' : 'ui-tag--outline'">{{ p.status }}</span>
                </td>
              </tr>
              <tr v-if="!pagedPayroll.length"><td colspan="11"><div class="pv-empty-cell">无匹配记录</div></td></tr>
            </tbody>
          </table>
        </div>
        <UiPager v-model:page="payPage" v-model:size="paySize" :total="filteredPayroll.length" />
      </div>
    </template>

    <!-- 考勤打卡 -->
    <template v-else>
      <div class="ui-card" style="padding: 18px 20px; margin-bottom: 14px">
        <div style="display: flex; align-items: center; gap: 16px">
          <div style="width: 44px; height: 44px; border-radius: 50%; background: #eef4ff; color: var(--primary); display: flex; align-items: center; justify-content: center; font-size: 20px">✓</div>
          <div style="flex: 1">
            <div style="font-size: 14px; font-weight: 600; margin-bottom: 2px">今日打卡</div>
            <div class="pv-num" style="font-size: 26px; font-weight: 600; line-height: 1.3">{{ nowText }}</div>
            <div style="font-size: 12px; color: #8c8c8c">当前定位：{{ rl.attendance.location || '北京市 · 朝阳区 · 望京' }}</div>
          </div>
          <div style="display: flex; gap: 8px">
            <button v-if="!rl.attendance.clockIn" type="button" class="ui-btn ui-btn--primary" style="height: 40px; padding: 0 26px" @click="doClockIn">上班打卡</button>
            <button v-else-if="!rl.attendance.clockOut" type="button" class="ui-btn ui-btn--primary" style="height: 40px; padding: 0 26px" @click="doClockOut">下班打卡</button>
            <span v-else class="ui-tag ui-tag--success">今日已完成打卡</span>
          </div>
        </div>
        <div class="ui-alert ui-alert--warning" style="margin-top: 14px">
          <span class="ui-alert__icon">!</span>
          <span>考勤记录跨端统一展示；外勤请在客户现场附近完成打卡并填写说明。</span>
        </div>
      </div>

      <div class="rl-section__head" style="margin-bottom: 10px">
        <h3>考勤记录</h3>
        <div class="rl-section__act"><span style="font-size: 12px; color: #8c8c8c">本月出勤 {{ rl.attendance.summary.attend }} 天 · 迟到 {{ rl.attendance.summary.late }} 次 · 缺卡 {{ rl.attendance.summary.missing }} 次</span></div>
      </div>
      <div class="ui-card" style="padding: 0">
        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead><tr><th>日期</th><th>上班时间</th><th>下班时间</th><th>工作地点</th><th>打卡状态</th><th>备注</th></tr></thead>
            <tbody>
              <tr v-for="r in pagedRecords" :key="r.date">
                <td class="pv-num">{{ r.date }}</td>
                <td class="pv-num">{{ r.on || '—' }}</td>
                <td class="pv-num">{{ r.off || '—' }}</td>
                <td>{{ r.loc }}</td>
                <td><span class="ui-tag" :class="attTag(r.status)">{{ r.status }}</span></td>
                <td>{{ r.note || '—' }}</td>
              </tr>
              <tr v-if="!pagedRecords.length"><td colspan="6"><div class="pv-empty-cell">暂无考勤记录</div></td></tr>
            </tbody>
          </table>
        </div>
        <div style="padding: 0 16px 12px">
          <UiPager v-model:page="attPage" v-model:size="attSize" :total="attRecords.length" />
        </div>
      </div>
    </template>

    <UiModal v-model="profileModal" title="填写 / 修改个人信息" size="lg">
      <div class="rl-form-grid">
        <div class="ui-field"><div class="ui-field__label ui-field__label--required">姓名</div><input v-model="form.name" class="ui-input" /></div>
        <div class="ui-field"><div class="ui-field__label">性别</div><select v-model="form.gender" class="ui-select"><option>男</option><option>女</option></select></div>
        <div class="ui-field"><div class="ui-field__label ui-field__label--required">身份证号</div><input v-model="form.idCard" class="ui-input" placeholder="请输入 18 位身份证号" /></div>
        <div class="ui-field"><div class="ui-field__label">出生日期</div><input v-model="form.birthDate" type="date" class="ui-input" /></div>
        <div class="ui-field"><div class="ui-field__label">民族</div><input v-model="form.nation" class="ui-input" /></div>
        <div class="ui-field"><div class="ui-field__label">籍贯</div><input v-model="form.nativePlace" class="ui-input" /></div>
        <div class="ui-field"><div class="ui-field__label">政治面貌</div><input v-model="form.politics" class="ui-input" /></div>
        <div class="ui-field"><div class="ui-field__label">婚姻状况</div><select v-model="form.marriage" class="ui-select"><option>未婚</option><option>已婚</option><option>其他</option></select></div>
        <div class="ui-field"><div class="ui-field__label">学历</div><select v-model="form.education" class="ui-select"><option>大专</option><option>本科</option><option>硕士</option><option>博士</option></select></div>
        <div class="ui-field"><div class="ui-field__label">专业</div><input v-model="form.major" class="ui-input" /></div>
        <div class="ui-field"><div class="ui-field__label">毕业院校</div><input v-model="form.school" class="ui-input" /></div>
        <div class="ui-field"><div class="ui-field__label ui-field__label--required">联系电话</div><input v-model="form.phone" class="ui-input" /></div>
        <div class="ui-field"><div class="ui-field__label">紧急联系人</div><input v-model="form.emergency" class="ui-input" /></div>
        <div class="ui-field"><div class="ui-field__label ui-field__label--required">银行卡账号</div><input v-model="form.bank" class="ui-input" /></div>
        <div class="ui-field ui-field--full"><div class="ui-field__label">家庭住址</div><input v-model="form.address" class="ui-input" /></div>
        <div class="ui-field ui-field--full"><div class="ui-field__label">技能</div><input v-model="form.skills" class="ui-input" placeholder="用顿号分隔" /></div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="profileModal = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="saveProfile">保存</button>
      </template>
    </UiModal>

    <UiModal v-model="payModal" :title="payDetail ? `${payDetail.month} 工资条` : '工资条'" size="lg">
      <template v-if="payDetail">
        <div class="pv-table-wrap">
          <table class="ui-table">
            <tbody>
              <tr><td style="width: 180px; color: #8c8c8c">基本工资</td><td class="pv-num">{{ num(payDetail.base) }} 元</td></tr>
              <tr><td style="color: #8c8c8c">绩效工资</td><td class="pv-num">{{ num(payDetail.perf) }} 元</td></tr>
              <tr><td style="color: #8c8c8c">岗位津贴</td><td class="pv-num">{{ num(payDetail.allow) }} 元</td></tr>
              <tr><td style="color: #8c8c8c">加班工资</td><td class="pv-num">{{ num(payDetail.overtime) }} 元</td></tr>
              <tr><td style="color: #8c8c8c">应发合计</td><td class="pv-num pv-strong">{{ num(payDetail.total) }} 元</td></tr>
              <tr><td style="color: #8c8c8c">社保（个人）</td><td class="pv-num">-{{ num(payDetail.social) }} 元</td></tr>
              <tr><td style="color: #8c8c8c">公积金（个人）</td><td class="pv-num">-{{ num(payDetail.fund) }} 元</td></tr>
              <tr><td style="color: #8c8c8c">个人所得税</td><td class="pv-num">-{{ num(payDetail.tax) }} 元</td></tr>
              <tr><td style="color: #8c8c8c">实发工资</td><td class="pv-num pv-strong">{{ num(payDetail.net) }} 元</td></tr>
              <tr><td style="color: #8c8c8c">发放日期</td><td class="pv-num">{{ payDetail.payDate }}</td></tr>
            </tbody>
          </table>
        </div>
        <div class="rl-note" style="margin: 10px 0 0">如对工资有疑问，请联系薪酬专员核对，以薪资系统记录为准。</div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--primary" @click="payDetail = null">关闭</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, reactive, ref } from 'vue'
import { ElMessageBox } from 'element-plus'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { useRelationStore } from '@/stores/relation'
import { toastOk, toastWarn } from '@/utils/toast'

const rl = useRelationStore()
const tabs = [
  { key: 'info', label: '个人信息', icon: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="8" r="3.6"/><path d="M5 20c0-3.4 3.1-5.4 7-5.4s7 2 7 5.4"/></svg>' },
  { key: 'pay', label: '薪资查询', icon: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/></svg>' },
  { key: 'att', label: '考勤打卡', icon: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="8.4"/><path d="M12 7.5V12l3 2"/></svg>' }
]
const tab = ref('info')

const workYears = computed(() => {
  const start = new Date(rl.profile.hireDate)
  const now = new Date('2026-12-14')
  return Math.max(0, now.getFullYear() - start.getFullYear() - (now < new Date(now.getFullYear(), start.getMonth(), start.getDate()) ? 1 : 0))
})
const maskIdCard = computed(() => (rl.profile.idCard || '').replace(/^(\d{6})\d{8}(\d{4})$/, '$1********$2'))

/* ---------- 薪资查询 ---------- */
function num(v) {
  const n = Number(v ?? 0)
  return Number.isFinite(n) ? n.toLocaleString('zh-CN') : '0'
}
const payMonth = ref('')
const appliedPayMonth = ref('')
const payMonths = computed(() => rl.payroll.map((p) => p.month))
const filteredPayroll = computed(() =>
  rl.payroll
    .filter((p) => !appliedPayMonth.value || p.month === appliedPayMonth.value)
    .map((p) => ({
      ...p,
      base: p.base ?? p.gross ?? 0,
      perf: p.perf ?? 0,
      allow: p.allow ?? 0,
      overtime: p.overtime ?? 0,
      fund: p.fund ?? 0,
      total: p.total ?? p.gross ?? 0,
      social: p.social ?? 0,
      tax: p.tax ?? 0,
      net: p.net ?? 0,
      payDate: p.payDate || '—'
    }))
)
const payPage = ref(1)
const paySize = ref(10)
const pagedPayroll = computed(() => filteredPayroll.value.slice((payPage.value - 1) * paySize.value, payPage.value * paySize.value))
function applyPay() {
  appliedPayMonth.value = payMonth.value
  payPage.value = 1
}
const payDetail = ref(null)
const payModal = computed({ get: () => !!payDetail.value, set: (v) => { if (!v) payDetail.value = null } })

/* ---------- 个人信息 ---------- */
const profileModal = ref(false)
const form = reactive({})
function openProfile() {
  Object.assign(form, { ...rl.profile })
  profileModal.value = true
}
function saveProfile() {
  const required = [
    ['name', '姓名'],
    ['idCard', '身份证号'],
    ['phone', '联系电话'],
    ['bank', '银行卡账号']
  ]
  for (const [k, label] of required) {
    if (!String(form[k] || '').trim()) {
      toastWarn(`请填写必填项：${label}`)
      return
    }
  }
  rl.saveProfile({ ...form })
  profileModal.value = false
  toastOk('个人信息已保存')
}

async function removeAttachment(f) {
  try {
    await ElMessageBox.confirm(`确定删除附件「${f.name}」吗？`, '删除附件', { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' })
    rl.attachments = rl.attachments.filter((x) => x.id !== f.id)
    toastOk('附件已删除')
  } catch { /* cancelled */ }
}
function upload(f) {
  rl.uploadAttachment(f.id)
  toastOk(`${f.name} 上传成功`)
}
async function removeOther(f) {
  try {
    await ElMessageBox.confirm(`确定删除附件「${f.name}」吗？`, '删除附件', { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' })
    rl.otherFiles = rl.otherFiles.filter((x) => x.id !== f.id)
    toastOk('附件已删除')
  } catch { /* cancelled */ }
}

/* ---------- 考勤打卡 ---------- */
function fmtNow() {
  const d = new Date()
  return [d.getHours(), d.getMinutes(), d.getSeconds()].map((n) => String(n).padStart(2, '0')).join(':')
}
const nowText = ref(fmtNow())
const timer = setInterval(() => { nowText.value = fmtNow() }, 1000)
onBeforeUnmount(() => clearInterval(timer))

const attPage = ref(1)
const attSize = ref(10)
const attRecords = computed(() => rl.attendance.records || [])
const pagedRecords = computed(() => attRecords.value.slice((attPage.value - 1) * attSize.value, attPage.value * attSize.value))
function attTag(status) {
  const map = { 正常: 'ui-tag--success', 迟到: 'ui-tag--warning', 外勤: 'ui-tag--outline', 早退: 'ui-tag--error' }
  return map[status] || 'ui-tag--outline'
}
function doClockIn() {
  rl.clockIn()
  toastOk(`上班打卡成功：${rl.attendance.clockIn}`)
}
function doClockOut() {
  rl.clockOut()
  toastOk(`下班打卡成功：${rl.attendance.clockOut}`)
}
</script>

