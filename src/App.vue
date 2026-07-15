<script setup>
import { onMounted } from 'vue'
import { RouterView } from 'vue-router'
import AppHeader from './components/AppHeader.vue'
import BottomNav from './components/BottomNav.vue'
import ToastMessage from './components/ToastMessage.vue'
import { useSettingsStore } from './stores/settings'

const settingsStore = useSettingsStore()
onMounted(() => settingsStore.load())
</script>

<template>
  <div class="app-shell">
    <AppHeader />
    <main class="page-content"><RouterView /></main>
    <BottomNav />
    <ToastMessage />
  </div>
</template>
