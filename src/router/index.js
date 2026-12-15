import { createRouter, createWebHashHistory } from 'vue-router'
import AppLayout from '@/layouts/AppLayout.vue'
import LoginView from '@/views/auth/LoginView.vue'
import ModuleHost from '@/views/ModuleHost.vue'
import { useAuthStore } from '@/stores/auth'
import { canAccess, findPage, firstAccessibleRoute, homeRoute } from '@/data/menu'

const routes = [
  { path: '/login', name: 'login', component: LoginView },
  {
    path: '/',
    component: AppLayout,
    children: [
      {
        path: '',
        name: 'home',
        redirect: () => homeRoute(useAuthStore().user)
      },
      {
        path: 'm/:module/:page',
        name: 'module-page',
        component: ModuleHost,
        meta: { modulePage: true }
      }
    ]
  },
  { path: '/:pathMatch(.*)*', redirect: '/' }
]

const router = createRouter({
  history: createWebHashHistory(),
  routes
})

router.beforeEach((to) => {
  const auth = useAuthStore()
  auth.restore()

  if (to.name === 'login') {
    if (auth.isLoggedIn) return homeRoute(auth.user)
    return true
  }

  if (!auth.isLoggedIn) {
    auth.logout()
    return { name: 'login', query: to.fullPath !== '/' ? { redirect: to.fullPath } : {} }
  }

  if (to.name === 'module-page') {
    const { module, page } = to.params
    if (!findPage(module, page)) return firstAccessibleRoute(auth.user)
    if (!canAccess(auth.user, module, page)) return firstAccessibleRoute(auth.user)
  }

  return true
})

export default router
