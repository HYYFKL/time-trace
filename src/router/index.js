import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '../stores/user'
import HomeView from '../views/HomeView.vue'
import DataView from '../views/DataView.vue'
import SettingsView from '../views/SettingsView.vue'

// 统计页含 ECharts，体积较大，提前在空闲时加载可消除首次点击的等待
export const loadStatisticsView = () => import('../views/StatisticsView.vue')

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

// 登录墙：除登录页外，所有页面都需要登录
router.beforeEach((to) => {
  if (to.name === 'login') return true
  const user = useUserStore()
  if (user.isLoggedIn) return true
  return { name: 'login', query: { redirect: to.fullPath } }
})

export default router
