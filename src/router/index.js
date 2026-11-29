import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '../stores/user'
import HomeView from '../views/HomeView.vue'
import DataView from '../views/DataView.vue'
import SettingsView from '../views/SettingsView.vue'

// 统计页含 ECharts，体积较大，提前在空闲时加载可消除首次点击的等待
export const loadStatisticsView = () => import('../views/StatisticsView.vue')

// 平台要求首次访问带 sharecode 写入会话 Cookie，之后 30 天内的请求才放行。
// 首次从完整链接进入时把 sharecode 记下来，后续页面跳转/刷新都带上，
// 避免 Cookie 失效后刷新子路由时弹出「链接不完整」。
const SHARECODE_KEY = 'timetrace-sharecode'
function captureSharecode() {
  try {
    const fromUrl = new URLSearchParams(window.location.search).get('sharecode')
    if (fromUrl) {
      sessionStorage.setItem(SHARECODE_KEY, fromUrl)
      return fromUrl
    }
    return sessionStorage.getItem(SHARECODE_KEY) || ''
  } catch {
    return new URLSearchParams(window.location.search).get('sharecode') || ''
  }
}
const sharecode = captureSharecode()

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/statistics', name: 'statistics', component: loadStatisticsView },
    { path: '/data', name: 'data', component: DataView },
    { path: '/settings', name: 'settings', component: SettingsView },
    { path: '/login', name: 'login', component: () => import('../views/LoginView.vue') },
  ],
  scrollBehavior: () => ({ top: 0 }),
})

// 每个导航都带上 sharecode，保证刷新页面时链接依然完整
router.beforeEach((to) => {
  if (sharecode && to.query.sharecode !== sharecode) {
    return { path: to.path, query: { ...to.query, sharecode } }
  }
  if (to.name === 'login') return true
  const user = useUserStore()
  if (user.isLoggedIn) return true
  return { name: 'login', query: { redirect: to.fullPath, sharecode } }
})

export default router
