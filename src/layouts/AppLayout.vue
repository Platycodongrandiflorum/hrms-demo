<template>
  <div class="app" :class="{ 'is-collapsed': app.collapsed }">
    <aside class="sidebar">
      <div class="brand" @click="goHome">
        <img class="brand__logo" :src="logo" alt="正华中天" />
        <div class="brand__text">正华中天 · 人力资源</div>
      </div>
      <nav class="nav">
        <NavItem v-for="(item, idx) in menuTree" :key="idx" :node="item" :depth="0" />
      </nav>
      <button type="button" class="nav-logout" title="退出登录" @click="confirmLogout">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/></svg>
        <span>退出登录</span>
      </button>
    </aside>

    <div class="main">
      <header class="topbar">
        <button type="button" class="iconbtn" title="收起 / 展开菜单" aria-label="收起或展开菜单" @click="app.toggleCollapse()">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
        </button>
        <div class="crumb">
          <template v-for="(c, idx) in crumbs" :key="idx">
            <span v-if="idx" class="sep">/</span>
            <b v-if="idx === crumbs.length - 1">{{ c }}</b>
            <span v-else>{{ c }}</span>
          </template>
        </div>
        <div class="topbar__right">
          <button type="button" class="bell" title="消息通知" aria-label="消息通知" @click.stop="toggleBell">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>
            <span class="bell__dot">{{ bellTotal }}</span>
          </button>
          <div class="bell-panel" :class="{ 'is-open': bellOpen }" @click.stop>
            <div class="bell-tabs">
              <button
                v-for="tab in bellTabs"
                :key="tab.key"
                type="button"
                class="bell-tab"
                :class="{ 'is-on': bellTab === tab.key }"
                @click="bellTab = tab.key"
              >
                {{ tab.label }}<em>{{ tab.count }}</em>
              </button>
            </div>
            <div class="bell-list">
              <button
                v-for="(item, idx) in bellItems"
                :key="idx"
                type="button"
                class="bell-item"
                @click="openBellItem(item)"
              >
                <span class="bell-item__ico">{{ item.iconText }}</span>
                <span class="bell-item__body">
                  <span class="bell-item__title">{{ item.title }}</span>
                  <span class="bell-item__meta">{{ item.meta }}</span>
                </span>
              </button>
              <div v-if="!bellItems.length" class="bell-empty">暂无消息</div>
            </div>
            <div class="bell-panel__foot" @click="goAllNotifications">查看全部通知 →</div>
          </div>

          <span class="tenant">北京正华中天企业管理有限公司</span>
          <button type="button" class="userbtn" @click.stop="userMenuOpen = !userMenuOpen">
            <span class="avatar">{{ initial }}</span>
            <span class="userbtn__meta">
              <b>{{ auth.name }}</b>
              <span>{{ auth.roleName }}</span>
            </span>
            <span class="userbtn__chev">▾</span>
          </button>
          <div class="usermenu" :class="{ 'is-open': userMenuOpen }" @click.stop>
            <button type="button" @click="openAccount">账号设置</button>
            <button type="button" @click="confirmReset">重置演示数据</button>
            <hr />
            <button type="button" class="is-danger" @click="confirmLogout">退出登录</button>
          </div>
        </div>
      </header>

      <div class="stage">
        <router-view />
      </div>
    </div>
  </div>

  <el-dialog v-model="accountOpen" title="账号设置" width="420px" append-to-body>
    <div class="account-info">
      <div class="account-row"><span>姓名</span><b>{{ auth.name }}</b></div>
      <div class="account-row"><span>角色</span><b>{{ auth.roleName }}</b></div>
      <div class="account-row"><span>所属企业</span><b>北京正华中天企业管理有限公司</b></div>
    </div>
  </el-dialog>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import logo from '@/assets/logo.jpg'
import NavItem from '@/components/ui/NavItem.vue'
import { useAuthStore } from '@/stores/auth'
import { useAppStore } from '@/stores/app'
import { breadcrumbOf, filterMenuForUser, findPage, homeRoute, pagePath } from '@/data/menu'

const auth = useAuthStore()
const app = useAppStore()
const router = useRouter()

const menuTree = computed(() => filterMenuForUser(auth.user))
const initial = computed(() => (auth.name ? auth.name.slice(0, 1) : ''))

const crumbs = computed(() => {
  if (router.currentRoute.value.name !== 'module-page') return []
  const { module, page } = router.currentRoute.value.params
  const trail = breadcrumbOf(module, page)
  if (trail.length) return trail
  const found = findPage(module, page)
  return found ? [found.title] : []
})

const userMenuOpen = ref(false)
const bellOpen = ref(false)
const bellTab = ref('todo')
const accountOpen = ref(false)

const bellData = {
  todo: computed(() =>
    auth.isAdmin
      ? [
          { title: '你有 3 条假勤审批待处理', meta: '审批处理 · 10 分钟前', iconText: '审', module: 'approval', page: '审批处理~假勤审批' },
          { title: '考勤补卡申请待审批', meta: '考勤管理 · 32 分钟前', iconText: '勤', module: 'attendance', page: '出勤记录' },
          { title: '员工入职材料待审核', meta: '员工管理 · 1 小时前', iconText: '员', module: 'employee', page: '员工异动' }
        ]
      : [
          { title: '你的补卡申请已通过', meta: '审批管理 · 10 分钟前', iconText: '审', module: 'approval', page: '我的申请' },
          { title: '本月工资条已生成', meta: '薪资管理 · 1 小时前', iconText: '薪', module: 'salary', page: '工资条管理' }
        ]
  ),
  notice: computed(() =>
    auth.isAdmin
      ? [
          { title: '薪资账单已生成，请核对', meta: '薪资管理 · 今天 09:20', iconText: '薪', module: 'salary', page: '薪资账单' },
          { title: '社保增减员截止提醒', meta: '社保管理 · 今天 08:45', iconText: '保', module: 'social', page: '增减员清单' }
        ]
      : [
          { title: '本月工资条已生成', meta: '薪资管理 · 今天 09:20', iconText: '薪', module: 'salary', page: '工资条管理' },
          { title: '你有一门必修课程待学习', meta: '学习管理 · 今天 08:45', iconText: '学', module: 'learn', page: '我的学习' }
        ]
  ),
  announce: computed(() => [
    { title: '关于 2026 年春节放假安排的通知', meta: '电子公告 · 昨天', iconText: '告', module: 'relation', page: '电子公告~公告查询' }
  ])
}

const bellTabs = computed(() => [
  { key: 'todo', label: '待处理', count: bellData.todo.value.length },
  { key: 'notice', label: '通知', count: bellData.notice.value.length },
  { key: 'announce', label: '公告', count: bellData.announce.value.length }
])

const bellItems = computed(() => bellData[bellTab.value].value)
const bellTotal = computed(() => bellTabs.value.reduce((sum, t) => sum + t.count, 0))

function closePanels() {
  userMenuOpen.value = false
  bellOpen.value = false
}

function toggleBell() {
  bellOpen.value = !bellOpen.value
  userMenuOpen.value = false
}

function goHome() {
  router.push(homeRoute(auth.user))
}

function openAccount() {
  userMenuOpen.value = false
  accountOpen.value = true
}

function openBellItem(item) {
  closePanels()
  router.push(pagePath(item.module, item.page))
}

function goAllNotifications() {
  closePanels()
  router.push(pagePath('notifyall', '通知中心'))
}

async function confirmLogout() {
  closePanels()
  try {
    await ElMessageBox.confirm('确定要退出登录吗？退出后需重新输入账号密码登录。', '退出登录', {
      confirmButtonText: '确认退出',
      cancelButtonText: '取消',
      type: 'warning'
    })
    auth.logout()
    router.replace({ name: 'login' })
  } catch {
    /* cancelled */
  }
}

async function confirmReset() {
  closePanels()
  try {
    await ElMessageBox.confirm('将清除所有演示数据并恢复初始状态，是否继续？', '重置演示数据', {
      confirmButtonText: '确认重置',
      cancelButtonText: '取消',
      type: 'warning'
    })
    ElMessage.success('演示数据已重置')
    setTimeout(() => app.resetDemo(), 300)
  } catch {
    /* cancelled */
  }
}

onMounted(() => {
  document.addEventListener('click', closePanels)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', closePanels)
})
</script>

<style scoped>
.brand {
  cursor: pointer;
}

.account-info {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.account-row {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 13px;
  color: #595959;
}

.account-row span {
  width: 76px;
  color: #8c8c8c;
}

.account-row b {
  color: #1f1f1f;
  font-weight: 500;
}
</style>
