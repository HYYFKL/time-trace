import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import DataView from '../views/DataView.vue'
import SettingsView from '../views/SettingsView.vue'

export default createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/data', name: 'data', component: DataView },
    { path: '/settings', name: 'settings', component: SettingsView },
  ],
  scrollBehavior: () => ({ top: 0 }),
})
