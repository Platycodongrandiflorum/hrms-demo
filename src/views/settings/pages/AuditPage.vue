<template>
  <div>
    <PageHead title="安全与审计" />

    <div class="st-tabs">
      <button v-for="t in tabs" :key="t.key" type="button" class="st-tab" :class="{ 'is-on': tab === t.key }" @click="tab = t.key">{{ t.label }}</button>
    </div>

    <!-- ================= 数据备份 ================= -->
    <template v-if="tab === 'backup'">
      <div class="st-card">
        <div class="st-card__head">
          <h3>自动备份设置</h3>
          <p>关闭后不再生成自动备份，已有历史记录不受影响</p>
        </div>
        <div class="st-form">
          <div class="ui-field">
            <div class="ui-field__label">启用自动备份</div>
            <label class="st-switch" :title="st.backupRunning ? '备份进行中，暂不可切换' : ''">
              <input v-model="bkForm.enabled" type="checkbox" :disabled="st.backupRunning" />
              <span></span>
            </label>
          </div>
          <div class="ui-field">
            <div class="ui-field__label">备份频率</div>
            <select v-model="bkForm.freq" class="ui-select" :disabled="!bkForm.enabled || st.backupRunning">
              <option>每天</option>
              <option>每周</option>
              <option>每月</option>
            </select>
          </div>
          <div class="ui-field">
            <div class="ui-field__label">执行时间</div>
            <select v-model="bkForm.time" class="ui-select" :disabled="!bkForm.enabled || st.backupRunning">
              <option v-for="t in timeOptions" :key="t" :value="t">{{ t }}</option>
            </select>
            <div class="ui-field__help">服务器时区 GMT+8</div>
          </div>
          <div class="ui-field">
            <div class="ui-field__label">保留备份数量</div>
            <input
              v-model="bkKeepInput"
              type="number"
              min="1"
              max="90"
              step="1"
              class="ui-input"
              :class="{ 'st-input--error': bkKeepErr }"
              :disabled="!bkForm.enabled || st.backupRunning"
              @input="bkKeepErr = false"
            />
            <div v-if="bkKeepErr" class="st-field-err">请输入 1–90 之间的整数</div>
            <div class="ui-field__help">超出后自动清理最早的备份</div>
          </div>
          <div class="ui-field">
            <div class="ui-field__label">备份范围</div>
            <div class="st-backup-scope">全部业务数据（不含附件原文件）</div>
          </div>
        </div>
        <div class="st-form-actions" style="display: flex; gap: 8px">
          <button type="button" class="ui-btn ui-btn--primary" :disabled="st.backupRunning" @click="saveBackup">保存备份设置</button>
          <button type="button" class="ui-btn ui-btn--default" :disabled="st.backupRunning" @click="runBackup">{{ st.backupRunning ? '备份中…' : '立即备份' }}</button>
        </div>
      </div>

      <div class="st-card">
        <div class="st-card__head st-card__head--row">
          <div>
            <h3>备份历史</h3>
            <p>最近一次成功备份：{{ lastSuccess ? lastSuccess.time : '—' }}</p>
          </div>
          <div class="st-card__act">
            <span class="st-head-count">共 <b>{{ displayBackups.length }}</b> 条</span>
            <select v-model="backupType" class="ui-select" style="width: 132px" aria-label="备份类型筛选">
              <option value="">全部类型</option>
              <option value="自动">自动</option>
              <option value="手动">手动</option>
            </select>
          </div>
        </div>
        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table st-table st-table--backup">
            <thead>
              <tr>
                <th style="width: 200px">备份时间</th>
                <th style="width: 86px">类型</th>
                <th style="width: 110px; text-align: right">大小</th>
                <th style="width: 96px">状态</th>
                <th style="width: 120px">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="b in backupRows" :key="b.id" :class="{ 'is-running': b.temp }">
                <td class="pv-num st-nowrap">{{ b.time }}</td>
                <td>{{ b.type }}</td>
                <td class="pv-num" style="text-align: right">{{ b.size }}</td>
                <td><UiTag :text="b.status" :type="b.status === '成功' ? 'success' : b.status === '失败' ? 'error' : 'primary'" /></td>
                <td>
                  <div class="pv-ops">
                    <template v-if="b.temp">
                      <span class="st-backup-running">备份中…</span>
                    </template>
                    <template v-else>
                      <button type="button" class="ui-btn ui-btn--link" @click="downloadBackup(b)">下载</button>
                      <button type="button" class="ui-btn ui-btn--link st-link-danger" @click="removeBackup(b)">删除</button>
                    </template>
                  </div>
                </td>
              </tr>
              <tr v-if="!backupRows.length">
                <td colspan="5" class="pv-empty-cell">
                  <div class="ui-empty">
                    <div class="ui-empty__title">暂无备份记录</div>
                    <button type="button" class="ui-btn ui-btn--primary ui-btn--sm" style="margin-top: 10px" :disabled="st.backupRunning" @click="runBackup">{{ st.backupRunning ? '备份中…' : '立即备份' }}</button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <UiPager v-model:page="backupPage" v-model:size="backupSize" :total="displayBackups.length" />
      </div>

      <div class="st-backup-meta">最近一次成功备份：{{ lastSuccess ? lastSuccess.time : '—' }}　·　下一次自动备份：{{ nextBackupText }}</div>
    </template>

    <!-- ================= 操作日志 ================= -->
    <div v-else-if="tab === 'op'" class="st-card">
      <div class="st-card__head st-card__head--row">
        <div>
          <h3>操作日志</h3>
          <p>记录系统内的增删改、授权与敏感数据访问（查看 / 导出）。日志只读、不可编辑、不可删除，保留 12 个月。导出行为本身也会被记录。</p>
        </div>
        <div class="st-card__act">
          <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="exportOp">导出日志</button>
        </div>
      </div>

      <div class="st-filters st-filters--wrap">
        <label class="st-filter"><span>时间</span>
          <select v-model="opTime" class="ui-select" style="width: 104px">
            <option v-for="o in TIME_OPTIONS" :key="o[0]" :value="o[0]">{{ o[1] }}</option>
          </select>
        </label>
        <label class="st-filter"><span>模块</span>
          <select v-model="opMod" class="ui-select" style="width: 104px">
            <option value="">全部模块</option>
            <option v-for="m in OP_MODULES" :key="m" :value="m">{{ m }}</option>
          </select>
        </label>
        <label class="st-filter"><span>类型</span>
          <select v-model="opType" class="ui-select" style="width: 104px">
            <option value="">全部类型</option>
            <option v-for="t in OP_TYPES" :key="t" :value="t">{{ t }}</option>
          </select>
        </label>
        <label class="st-filter"><span>结果</span>
          <select v-model="opSt" class="ui-select" style="width: 100px">
            <option value="">全部结果</option>
            <option value="成功">成功</option>
            <option value="失败">失败</option>
          </select>
        </label>
        <input v-model="opKw" class="ui-input st-filter-search" placeholder="操作人 / 对象 / IP" />
        <div class="st-filters__acts">
          <button type="button" class="ui-btn ui-btn--primary ui-btn--sm" @click="queryOp">查询</button>
          <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="resetOp">重置</button>
        </div>
      </div>

      <div class="st-chips">
        <span v-if="!opHasFilter" class="st-chips__tip">当前仅按时间范围查询。筛选条件会以标签回显，可逐个移除。</span>
        <template v-else>
          <span v-for="c in opChips" :key="c[0]" class="st-chip">{{ c[1] }}<button type="button" aria-label="移除" @click="clearOpChip(c[0])">✕</button></span>
          <button type="button" class="st-chips__clear" @click="clearOpAll">清空筛选</button>
        </template>
      </div>

      <div class="pv-table-wrap pv-table-wrap--fit">
        <table class="ui-table st-table st-table--op">
          <thead>
            <tr>
              <th style="width: 116px">操作时间</th>
              <th style="width: 76px">操作人</th>
              <th style="width: 96px">账号</th>
              <th style="width: 60px">模块</th>
              <th style="width: 74px">操作</th>
              <th>操作对象</th>
              <th style="width: 66px">结果</th>
              <th style="width: 118px">IP</th>
              <th style="width: 54px"></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="l in opRows" :key="l.id" class="st-row-click" @click="opDetail = l">
              <td class="pv-num st-nowrap" :title="l.t">{{ opTimeText(l.t) }}</td>
              <td>{{ l.user }}</td>
              <td><span class="st-mono">{{ l.acct }}</span></td>
              <td>{{ l.mod }}</td>
              <td><UiTag :text="l.type" :type="l.type === '删除' ? 'error' : ''" /></td>
              <td>
                <div class="st-obj-cell">
                  <span class="st-ellipsis" :title="l.obj">{{ l.obj }}</span>
                  <span v-if="l.sensitive" class="st-sensitive">敏感</span>
                </div>
              </td>
              <td><UiTag :text="l.st" :type="l.st === '成功' ? 'success' : 'error'" /></td>
              <td><span class="st-mono">{{ l.ip }}</span></td>
              <td><button type="button" class="ui-btn ui-btn--link" @click.stop="opDetail = l">详情</button></td>
            </tr>
            <tr v-if="!opRows.length">
              <td colspan="9" class="pv-empty-cell">
                <div class="ui-empty">
                  <div class="ui-empty__title">{{ opHasFilter ? '没有符合条件的日志' : '该时间段内暂无操作记录' }}</div>
                  <div class="ui-empty__desc">{{ opHasFilter ? '换个关键词，或清空筛选条件后再试；日志保留 12 个月，可按更早的时间范围查询。' : '系统内的增删改与敏感数据访问都会记录在这里。' }}</div>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="opPage" v-model:size="opSize" :total="opFiltered.length" />
    </div>

    <!-- ================= 登录日志 ================= -->
    <div v-else class="st-card">
      <div class="st-card__head st-card__head--row">
        <div>
          <h3>登录日志</h3>
          <p>记录每一次登录尝试与登录结果，用于账号安全排查与合规审计。日志只读、保留 12 个月，异常登录会自动打标。</p>
        </div>
        <div class="st-card__act">
          <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="exportLogin">导出日志</button>
        </div>
      </div>

      <div class="st-filters st-filters--wrap">
        <label class="st-filter"><span>时间</span>
          <select v-model="loginTime" class="ui-select" style="width: 104px">
            <option v-for="o in TIME_OPTIONS" :key="o[0]" :value="o[0]">{{ o[1] }}</option>
          </select>
        </label>
        <label class="st-filter"><span>结果</span>
          <select v-model="loginSt" class="ui-select" style="width: 104px">
            <option value="">全部结果</option>
            <option value="成功">成功</option>
            <option value="失败">失败</option>
          </select>
        </label>
        <label class="st-filter"><span>方式</span>
          <select v-model="loginWay" class="ui-select" style="width: 124px">
            <option value="">全部方式</option>
            <option value="密码">密码</option>
            <option value="扫码">扫码</option>
            <option value="短信验证码">短信验证码</option>
            <option value="SSO">SSO</option>
          </select>
        </label>
        <label class="st-filter"><span>风险</span>
          <select v-model="loginRisk" class="ui-select" style="width: 112px">
            <option value="">全部风险</option>
            <option value="risk">仅看风险</option>
            <option value="none">无风险</option>
          </select>
        </label>
        <input v-model="loginKw" class="ui-input st-filter-search" placeholder="账号 / 姓名 / IP" />
        <div class="st-filters__acts">
          <button type="button" class="ui-btn ui-btn--primary ui-btn--sm" @click="queryLogin">查询</button>
          <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="resetLogin">重置</button>
        </div>
      </div>

      <div class="st-chips">
        <span v-if="!loginHasFilter" class="st-chips__tip">当前仅按时间范围查询。筛选条件会以标签回显，可逐个移除。</span>
        <template v-else>
          <span v-for="c in loginChips" :key="c[0]" class="st-chip">{{ c[1] }}<button type="button" aria-label="移除" @click="clearLoginChip(c[0])">✕</button></span>
          <button type="button" class="st-chips__clear" @click="clearLoginAll">清空筛选</button>
        </template>
      </div>

      <div class="pv-table-wrap pv-table-wrap--fit">
        <table class="ui-table st-table st-table--login">
          <thead>
            <tr>
              <th style="width: 106px">登录时间</th>
              <th style="width: 76px">姓名</th>
              <th style="width: 100px">账号</th>
              <th style="width: 64px">结果</th>
              <th style="width: 100px">风险</th>
              <th>失败原因</th>
              <th style="width: 100px">方式</th>
              <th style="width: 118px">IP</th>
              <th style="width: 140px">地点 / 网络</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="l in loginRows" :key="l.id" class="st-row-click" :class="{ 'st-row-risk': !!l.risk }" @click="loginDetail = l">
              <td class="pv-num st-nowrap" :title="l.t">{{ loginTimeText(l.t) }}</td>
              <td>{{ l.name }}</td>
              <td><span class="st-mono">{{ l.acct }}</span></td>
              <td><UiTag :text="l.st" :type="l.st === '成功' ? 'success' : 'error'" /></td>
              <td>
                <UiTag v-if="l.risk" :text="l.risk" :type="riskTone(l.risk)" />
                <span v-else class="st-muted-text">—</span>
              </td>
              <td><span :class="l.st === '失败' ? 'st-reason-err' : 'st-muted-text'" :title="l.reason || ''">{{ l.reason || '—' }}</span></td>
              <td>{{ l.way }}</td>
              <td><span class="st-mono">{{ l.ip }}</span></td>
              <td><span class="st-ellipsis" :title="l.place">{{ l.place }}</span></td>
            </tr>
            <tr v-if="!loginRows.length">
              <td colspan="9" class="pv-empty-cell">
                <div class="ui-empty">
                  <div class="ui-empty__title">{{ loginHasFilter ? '没有符合条件的登录记录' : '该时间段内暂无登录记录' }}</div>
                  <div class="ui-empty__desc">{{ loginHasFilter ? '换个账号或放宽时间范围再试。' : '所有登录尝试都会记录在这里，保留 12 个月。' }}</div>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="loginPage" v-model:size="loginSize" :total="loginFiltered.length" />
    </div>

    <!-- ================= 日志详情抽屉 ================= -->
    <Teleport to="body">
      <template v-if="opDetail">
        <div class="st-drawer-mask" @click="opDetail = null"></div>
        <aside class="st-log-drawer" role="dialog" aria-label="日志详情">
          <div class="st-log-drawer__head">
            <h2>{{ opDetail.type }} · {{ opDetail.obj }}</h2>
            <button type="button" class="st-drawer-close" aria-label="关闭" @click="opDetail = null">✕</button>
          </div>
          <div class="st-log-drawer__body">
            <dl class="st-kv">
              <dt>操作人</dt><dd>{{ opDetail.user }}（{{ opDetail.acct }}）· {{ opDetail.role || '—' }}</dd>
              <dt>所属法人</dt><dd>{{ opDetail.ent || '—' }}</dd>
              <dt>操作时间</dt><dd>{{ String(opDetail.t || '').replace(/-/g, '/') }}</dd>
              <dt>模块 / 类型</dt><dd>{{ opDetail.mod }} / {{ opDetail.type }}</dd>
              <dt>操作对象</dt><dd>{{ opDetail.obj }}</dd>
              <dt>结果</dt><dd>{{ opResultText }}</dd>
              <template v-if="opDetail.affected"><dt>影响条数</dt><dd>{{ opDetail.affected }}</dd></template>
              <dt>IP / 终端</dt><dd>{{ opDetail.ip }} · {{ opDetail.term }}</dd>
              <dt>请求 ID</dt><dd>{{ opDetail.req }}<button type="button" class="st-copy-btn" @click="copyOpReq">复制</button></dd>
            </dl>
            <div class="st-log-note">{{ opDetail.objSub }}</div>
            <div v-if="opDetail.note && opDetail.st !== '失败'" class="st-log-note st-log-note--muted">{{ opDetail.note }}</div>

            <div v-if="opDiff.length" class="st-log-sec">
              <div class="st-log-sec__t">变更对比（{{ opDiffChanged.length }} 项变更）</div>
              <table class="ui-table st-table st-diff-table">
                <thead>
                  <tr>
                    <th style="width: 34%">字段</th>
                    <th style="width: 33%">变更前</th>
                    <th style="width: 33%">变更后</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="d in opDiffChanged" :key="'c-' + d.k">
                    <td>{{ d.k }}</td>
                    <td class="st-diff-before">{{ d.a || '—' }}</td>
                    <td class="st-diff-after">{{ d.b || '—' }}</td>
                  </tr>
                  <tr v-for="d in opDiffSame" :key="'s-' + d.k" class="is-same">
                    <td>{{ d.k }}</td>
                    <td>{{ d.a }}</td>
                    <td>{{ d.b }}</td>
                  </tr>
                </tbody>
              </table>
              <div v-if="opDiffSame.length" class="st-diff-more">另有 {{ opDiffSame.length }} 项未变更（灰色显示）</div>
            </div>

            <div class="st-log-note" style="margin-top: 16px">日志只追加、不可编辑与删除。如需取证，请使用「导出日志」并由审计管理员留存。</div>
          </div>
          <div class="st-log-drawer__foot">
            <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="filterByOpObj">查看该对象的其他记录</button>
            <button type="button" class="ui-btn ui-btn--link" style="margin-left: auto" @click="copyOpReq">复制请求 ID</button>
          </div>
        </aside>
      </template>

      <template v-if="loginDetail">
        <div class="st-drawer-mask" @click="loginDetail = null"></div>
        <aside class="st-log-drawer" role="dialog" aria-label="登录详情">
          <div class="st-log-drawer__head">
            <h2>{{ loginDetail.acct }} · {{ loginDetail.st }}</h2>
            <button type="button" class="st-drawer-close" aria-label="关闭" @click="loginDetail = null">✕</button>
          </div>
          <div class="st-log-drawer__body">
            <div v-if="loginAlert" class="st-log-alert" :class="`st-log-alert--${loginAlert.tone}`">{{ loginAlert.text }}</div>
            <div class="st-log-sec">
              <div class="st-log-sec__t">本次登录</div>
              <dl class="st-kv">
                <dt>账号</dt><dd>{{ loginDetail.acct }}</dd>
                <dt>姓名</dt><dd>{{ loginDetail.name }}</dd>
                <dt>结果</dt><dd>{{ loginDetail.st }}</dd>
                <dt>失败原因</dt><dd>{{ loginDetail.reason || '—' }}</dd>
                <dt>登录方式</dt><dd>{{ loginDetail.way }}</dd>
                <dt>登录时间</dt><dd>{{ String(loginDetail.t || '').replace(/-/g, '/') }}</dd>
                <dt>IP</dt><dd>{{ loginDetail.ip }}</dd>
                <dt>归属地</dt><dd>{{ loginDetail.place }}</dd>
                <dt>设备</dt><dd>{{ loginDetail.dev }}</dd>
                <dt>会话 ID</dt><dd>{{ loginDetail.sess || '—' }}</dd>
                <dt>在线时长</dt><dd>{{ loginDetail.dur || '—' }}</dd>
                <dt>退出方式</dt><dd>{{ loginDetail.out || '—' }}</dd>
              </dl>
            </div>
            <div class="st-log-sec" style="margin-bottom: 0">
              <div class="st-log-sec__t">该账号最近登录轨迹</div>
              <div class="st-timeline">
                <div v-for="x in loginTrack" :key="x.id" class="st-tl" :class="x.st === '成功' ? 'is-good' : 'is-bad'">
                  <div class="st-tl__t">{{ x.t }} · {{ x.ip }} · {{ x.place }}</div>
                  <div class="st-tl__d">{{ x.st }}{{ x.st === '失败' ? `（${x.reason}）` : ` · ${x.way} · ${x.dev}` }}</div>
                </div>
              </div>
            </div>
          </div>
          <div class="st-log-drawer__foot">
            <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="kickSession">强制下线该会话</button>
            <button type="button" class="ui-btn ui-btn--link" style="margin-left: auto" @click="viewLoginUser">查看该用户</button>
          </div>
        </aside>
      </template>
    </Teleport>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { ElMessageBox } from 'element-plus'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import { useSettingsStore } from '@/stores/settings'
import { toastOk, toastErr, toastInfo } from '@/utils/toast'

const st = useSettingsStore()
const tabs = [
  { key: 'backup', label: '数据备份' },
  { key: 'op', label: '操作日志' },
  { key: 'login', label: '登录日志' }
]
const tab = ref('backup')

/* ---------------- 通用 ---------------- */
function pad(n) {
  return String(n).padStart(2, '0')
}
function nowDateTime() {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}
function dateShift(dateStr, days) {
  const d = new Date(dateStr + 'T00:00:00')
  d.setDate(d.getDate() + days)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
const TIME_OPTIONS = [
  ['7', '近 7 天'],
  ['today', '今天'],
  ['30', '近 30 天'],
  ['90', '近 90 天']
]
const TIME_SHORT = { today: '今天', 7: '近 7 天', 30: '近 30 天', 90: '近 90 天' }
function passTime(t, range, anchor) {
  const day = String(t || '').slice(0, 10)
  if (!day) return false
  if (range === 'today') return !!anchor && day === anchor
  if (range === '7') return !!anchor && day >= dateShift(anchor, -6)
  if (range === '30') return !!anchor && day >= dateShift(anchor, -29)
  if (range === '90') return !!anchor && day >= dateShift(anchor, -89)
  return true
}

/* ---------------- 数据备份 ---------------- */
const bkForm = reactive({
  enabled: st.backupSettings.enabled !== false,
  freq: st.backupSettings.freq || '每天',
  time: st.backupSettings.time || '02:00'
})
const bkKeepInput = ref(String(st.backupSettings.keep || 30))
const bkKeepErr = ref(false)
const timeOptions = Array.from({ length: 24 }, (_, i) => `${pad(i)}:00`)

const backupType = ref('')
const backupPage = ref(1)
const backupSize = ref(10)
const runningTime = ref('')

const lastSuccess = computed(() => st.backups.find((b) => b.status === '成功') || null)
const displayBackups = computed(() => {
  const base = st.backups.filter((b) => !backupType.value || b.type === backupType.value)
  if (st.backupRunning) {
    const prev = st.backups[0] ? parseInt(String(st.backups[0].size), 10) : 244
    const temp = {
      id: '__running__',
      time: runningTime.value || nowDateTime(),
      type: '手动',
      size: `${(Number.isFinite(prev) ? prev : 244) + 1} MB`,
      status: '进行中',
      temp: true
    }
    return [temp, ...base]
  }
  return base
})
const backupRows = computed(() => displayBackups.value.slice((backupPage.value - 1) * backupSize.value, backupPage.value * backupSize.value))
watch(backupType, () => { backupPage.value = 1 })
watch(backupSize, () => { backupPage.value = 1 })
watch(() => displayBackups.value.length, (len) => {
  const max = Math.max(1, Math.ceil(len / backupSize.value))
  if (backupPage.value > max) backupPage.value = max
})

const nextBackupText = computed(() => {
  if (!bkForm.enabled) return '自动备份已关闭'
  const d = new Date()
  if (bkForm.freq === '每周') d.setDate(d.getDate() + 7)
  else if (bkForm.freq === '每月') d.setMonth(d.getMonth() + 1, 1)
  else d.setDate(d.getDate() + 1)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${bkForm.time}`
})

function saveBackup() {
  if (st.backupRunning) return
  const raw = String(bkKeepInput.value ?? '').trim()
  const n = Number(raw)
  const ok = raw !== '' && Number.isFinite(n) && n >= 1 && n <= 90 && Math.trunc(n) === n
  bkKeepErr.value = !ok
  if (!ok) {
    toastErr('请输入 1–90 之间的整数')
    return
  }
  const saved = st.saveBackupSettings({
    enabled: bkForm.enabled,
    freq: bkForm.freq,
    time: bkForm.time,
    keep: n
  })
  if (!saved) {
    bkKeepErr.value = true
    toastErr('请输入 1–90 之间的整数')
    return
  }
  bkKeepInput.value = String(n)
  backupPage.value = 1
  toastOk('备份设置已保存')
}

async function runBackup() {
  if (st.backupRunning) return
  backupType.value = ''
  backupPage.value = 1
  runningTime.value = nowDateTime()
  const rec = await st.startBackup()
  if (rec) toastOk(`备份完成，共 ${parseFloat(rec.size)}MB`)
}

function downloadBackup(b) {
  const name = `hrms-backup-${String(b.time).slice(0, 10).replace(/-/g, '')}-${String(b.time).slice(11, 16).replace(':', '')}.zip`
  toastOk(`备份文件开始下载：${name}`)
}

async function removeBackup(b) {
  try {
    await ElMessageBox.confirm(`确定删除 ${b.time} 的备份吗？删除后不可恢复。`, '删除备份', {
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      type: 'warning'
    })
    st.removeBackup(b.id)
    toastOk('备份已删除')
  } catch { /* cancelled */ }
}

/* ---------------- 操作日志 ---------------- */
const OP_MODULES = ['薪酬', '员工', '合同', '审批', '社保', '绩效', '权限', '系统', '招聘', '登录']
const OP_TYPES = ['查看', '新增', '修改', '删除', '导出', '导入', '授权', '审批', '登录']

const opTime = ref('7')
const opMod = ref('')
const opType = ref('')
const opSt = ref('')
const opKw = ref('')
const opPage = ref(1)
const opSize = ref(20)
const opDetail = ref(null)

const opLatest = computed(() => {
  let latest = ''
  st.opLogs.forEach((l) => {
    const d = String(l.t || '').slice(0, 10)
    if (d && d > latest) latest = d
  })
  return latest
})
const opFiltered = computed(() => {
  const anchor = opLatest.value
  const k = opKw.value.trim().toLowerCase()
  return st.opLogs.filter((l) => {
    if (opMod.value && l.mod !== opMod.value) return false
    if (opType.value && l.type !== opType.value) return false
    if (opSt.value && l.st !== opSt.value) return false
    if (!passTime(l.t, opTime.value, anchor)) return false
    if (k) {
      const hay = `${l.user}${l.acct}${l.obj}${l.ip}${l.mod}${l.objSub || ''}`.toLowerCase()
      if (!hay.includes(k)) return false
    }
    return true
  })
})
const opRows = computed(() => opFiltered.value.slice((opPage.value - 1) * opSize.value, opPage.value * opSize.value))
const opHasFilter = computed(() => !!(opMod.value || opType.value || opSt.value || opKw.value.trim()))
const opChips = computed(() => {
  const arr = [['time', `时间：${TIME_SHORT[opTime.value] || opTime.value}`]]
  if (opMod.value) arr.push(['mod', `模块：${opMod.value}`])
  if (opType.value) arr.push(['type', `操作：${opType.value}`])
  if (opSt.value) arr.push(['result', `结果：${opSt.value}`])
  if (opKw.value.trim()) arr.push(['kw', `关键词：${opKw.value.trim()}`])
  return arr
})
watch([opTime, opMod, opType, opSt, opKw], () => { opPage.value = 1 })
watch(opSize, () => { opPage.value = 1 })
watch(() => opFiltered.value.length, (len) => {
  const max = Math.max(1, Math.ceil(len / opSize.value))
  if (opPage.value > max) opPage.value = max
})

function queryOp() {
  opPage.value = 1
  toastOk(`已按当前条件查询，共 ${opFiltered.value.length} 条`)
}
function clearOpChip(k) {
  if (k === 'time') opTime.value = '90'
  else if (k === 'mod') opMod.value = ''
  else if (k === 'type') opType.value = ''
  else if (k === 'result') opSt.value = ''
  else if (k === 'kw') opKw.value = ''
  opPage.value = 1
}
function clearOpAll() {
  opTime.value = '7'
  opMod.value = ''
  opType.value = ''
  opSt.value = ''
  opKw.value = ''
  opPage.value = 1
}
function resetOp() {
  clearOpAll()
}
function exportOp() {
  toastOk(`已生成导出任务（${opFiltered.value.length} 条），该导出行为已记入操作日志`)
}
function opTimeText(t) {
  return String(t || '').slice(5, 19)
}

const opDiff = computed(() => {
  const l = opDetail.value
  if (!l || !Array.isArray(l.diff)) return []
  return l.diff.map((d) => {
    if (Array.isArray(d)) {
      const a = d[1] === undefined || d[1] === null ? '—' : String(d[1])
      const b = d[2] === undefined || d[2] === null ? '—' : String(d[2])
      return { k: String(d[0]), a, b, same: a === b }
    }
    const a = d.a === undefined || d.a === null ? '—' : String(d.a)
    const b = d.b === undefined || d.b === null ? '—' : String(d.b)
    return { k: String(d.k), a, b, same: d.same !== undefined ? !!d.same : a === b }
  })
})
const opDiffChanged = computed(() => opDiff.value.filter((d) => !d.same))
const opDiffSame = computed(() => opDiff.value.filter((d) => d.same))
const opResultText = computed(() => {
  const l = opDetail.value
  if (!l) return ''
  return l.st === '失败' && l.note ? `${l.st}：${l.note}` : l.st
})
function copyOpReq() {
  const req = opDetail.value ? opDetail.value.req : ''
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(req).catch(() => {})
  }
  toastOk(`已复制请求 ID：${req}`)
}
function filterByOpObj() {
  if (!opDetail.value) return
  const obj = opDetail.value.obj
  opDetail.value = null
  opKw.value = obj
  opPage.value = 1
  toastOk(`已按该对象过滤：${obj}`)
}

/* ---------------- 登录日志 ---------------- */
const RISK_TONE = { 疑似撞库: 'error', 异地登录: 'warning', 账号未回收: 'error', 疑似代理: 'error' }

const loginTime = ref('7')
const loginSt = ref('')
const loginWay = ref('')
const loginRisk = ref('')
const loginKw = ref('')
const loginPage = ref(1)
const loginSize = ref(20)
const loginDetail = ref(null)

const loginLatest = computed(() => {
  let latest = ''
  st.loginLogs.forEach((l) => {
    const d = String(l.t || '').slice(0, 10)
    if (d && d > latest) latest = d
  })
  return latest
})
const loginFiltered = computed(() => {
  const anchor = loginLatest.value
  const k = loginKw.value.trim().toLowerCase()
  return st.loginLogs.filter((l) => {
    if (loginSt.value && l.st !== loginSt.value) return false
    if (loginWay.value) {
      const way = String(l.way || '')
      if (loginWay.value === 'SSO') {
        if (!way.startsWith('SSO')) return false
      } else if (way !== loginWay.value) return false
    }
    if (loginRisk.value === 'risk' && !l.risk) return false
    if (loginRisk.value === 'none' && l.risk) return false
    if (!passTime(l.t, loginTime.value, anchor)) return false
    if (k) {
      const hay = `${l.name}${l.acct}${l.ip}${l.place}`.toLowerCase()
      if (!hay.includes(k)) return false
    }
    return true
  })
})
const loginRows = computed(() => loginFiltered.value.slice((loginPage.value - 1) * loginSize.value, loginPage.value * loginSize.value))
const loginHasFilter = computed(() => !!(loginSt.value || loginWay.value || loginRisk.value || loginKw.value.trim()))
const loginChips = computed(() => {
  const arr = [['time', `时间：${TIME_SHORT[loginTime.value] || loginTime.value}`]]
  if (loginSt.value) arr.push(['result', `结果：${loginSt.value}`])
  if (loginWay.value) arr.push(['way', `方式：${loginWay.value}`])
  if (loginRisk.value) arr.push(['risk', loginRisk.value === 'risk' ? '仅看风险' : '仅看无风险'])
  if (loginKw.value.trim()) arr.push(['kw', `关键词：${loginKw.value.trim()}`])
  return arr
})
watch([loginTime, loginSt, loginWay, loginRisk, loginKw], () => { loginPage.value = 1 })
watch(loginSize, () => { loginPage.value = 1 })
watch(() => loginFiltered.value.length, (len) => {
  const max = Math.max(1, Math.ceil(len / loginSize.value))
  if (loginPage.value > max) loginPage.value = max
})

function riskTone(r) {
  return RISK_TONE[r] || 'error'
}
function loginTimeText(t) {
  return String(t || '').slice(5, 16)
}
function queryLogin() {
  loginPage.value = 1
  toastOk(`已按当前条件查询，共 ${loginFiltered.value.length} 条`)
}
function clearLoginChip(k) {
  if (k === 'time') loginTime.value = '90'
  else if (k === 'result') loginSt.value = ''
  else if (k === 'way') loginWay.value = ''
  else if (k === 'risk') loginRisk.value = ''
  else if (k === 'kw') loginKw.value = ''
  loginPage.value = 1
}
function clearLoginAll() {
  loginTime.value = '7'
  loginSt.value = ''
  loginWay.value = ''
  loginRisk.value = ''
  loginKw.value = ''
  loginPage.value = 1
}
function resetLogin() {
  clearLoginAll()
}
function exportLogin() {
  toastOk(`已生成导出任务（${loginFiltered.value.length} 条），该导出行为已记入操作日志`)
}

const loginAlert = computed(() => {
  const r = loginDetail.value
  if (!r) return null
  const map = {
    疑似撞库: ['danger', '同一账号在 5 分钟内连续失败 3 次以上，疑似撞库。建议在「用户管理」中临时锁定并通知本人核实。'],
    异地登录: ['warn', '本次登录地点 / 设备与常用环境不同。如非本人操作，建议立即修改密码并强制下线该会话。'],
    账号未回收: ['danger', '该账号已停用但仍发生登录尝试，说明账号未及时回收。请在「用户管理」中确认离职流程是否完成。'],
    疑似代理: ['danger', '同一境外 IP 在短时间内尝试多个账号，疑似自动化探测。建议加入 IP 黑名单并开启登录验证码。']
  }
  if (r.risk && map[r.risk]) return { tone: map[r.risk][0], text: map[r.risk][1] }
  if (r.st === '成功') return { tone: 'info', text: '本次登录未命中任何风险规则。' }
  return { tone: 'info', text: '本次登录失败，未命中风险规则。' }
})
const loginTrack = computed(() => {
  if (!loginDetail.value) return []
  return st.loginLogs.filter((x) => x.acct === loginDetail.value.acct).slice(0, 5)
})
function kickSession() {
  toastOk('已下发强制下线指令，该会话将在一分钟内失效')
}
function viewLoginUser() {
  if (!loginDetail.value) return
  toastInfo(`正在打开用户管理：${loginDetail.value.name}（${loginDetail.value.acct}）`)
}

function onKeydown(e) {
  if (e.key !== 'Escape') return
  if (opDetail.value) opDetail.value = null
  else if (loginDetail.value) loginDetail.value = null
}
onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>
