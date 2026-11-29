<script setup>
import { useRouter } from 'vue-router'
import { useUserStore } from '../stores/user'

const user = useUserStore()
const router = useRouter()

async function toggleAccount() {
  if (user.isLoggedIn) {
    await user.logout()
    router.replace('/')
  } else router.push('/login')
}
</script>

<template>
  <header class="app-header">
    <img class="brand-mark brand-icon" src="/icon.svg" alt="" aria-hidden="true" />
    <div class="brand-text">
      <div class="brand-line"><h1>时迹</h1><span>TimeTrace</span></div>
      <p>{{ user.isLoggedIn ? `已同步 · ${user.displayName}` : '记录每日打卡，统计工作时长' }}</p>
    </div>
    <button type="button" class="account-chip" @click="toggleAccount">{{ user.isLoggedIn ? '退出' : '登录' }}</button>
  </header>
</template>

<style scoped>
.brand-text { min-width: 0; flex: 1; }
.account-chip { flex: 0 0 auto; padding: 6px 12px; font-size: 12px; color: var(--primary-dark); border: 1px solid #cfe1e3; border-radius: 99px; background: #f7fbfb; }
</style>
