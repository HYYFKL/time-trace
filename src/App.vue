<script setup>
import { computed, onMounted } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import AppHeader from './components/AppHeader.vue'
import BottomNav from './components/BottomNav.vue'
import ToastMessage from './components/ToastMessage.vue'
import { useSettingsStore } from './stores/settings'
import { useRecordsStore } from './stores/records'
import { useUserStore } from './stores/user'
import { useUiStore } from './stores/ui'
import { syncAll } from './cloud/sync'
import { loadStatisticsView } from './router'

// 统计页含 ECharts（约 500KB），空闲时提前加载，避免首次点击卡几秒
function preloadStatistics() {
  const run = () => loadStatisticsView()
  if (typeof requestIdleCallback === 'function') requestIdleCallback(run, { timeout: 2000 })
  else setTimeout(run, 300)
}

const route = useRoute()
const showShell = computed(() => route.name !== 'login')
const settingsStore = useSettingsStore()
const recordsStore = useRecordsStore()
const userStore = useUserStore()
const ui = useUiStore()

onMounted(async () => {
  preloadStatistics()
  await Promise.all([settingsStore.load(), recordsStore.load()])
  if (!userStore.isLoggedIn) return
  const result = await syncAll()
  if (result.error) ui.notify(`云同步未完成：${result.error}`, 'error')
  else {
    await Promise.all([settingsStore.load(), recordsStore.load()])
    if (result.records || result.settings) ui.notify('已从云端更新数据')
  }
})
</script>

<template>
  <div class="app-shell">
    <AppHeader v-if="showShell" />
    <main class="page-content"><RouterView /></main>
    <BottomNav v-if="showShell" />
    <ToastMessage />
  </div>
</template>
