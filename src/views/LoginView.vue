<script setup>
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '../stores/user'
import { useUiStore } from '../stores/ui'
import { syncAll } from '../cloud/sync'

const user = useUserStore()
const ui = useUiStore()
const router = useRouter()
const route = useRoute()
const code = ref('')

watch(() => user.error, (value) => { if (value) ui.notify(value, 'error') })

async function submitCode() {
  if (!code.value) return
  const ok = await user.submitPhoneCode(code.value)
  if (!ok) return
  const result = await syncAll()
  if (result.error) ui.notify(`已登录，同步未完成：${result.error}`, 'error')
  else ui.notify('登录成功，数据已同步')
  const redirect = typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/') && !route.query.redirect.startsWith('//')
    ? route.query.redirect
    : '/'
  router.replace(redirect)
}

async function sendCode() {
  const ok = await user.sendPhoneCode()
  if (ok) ui.notify('验证码已发送')
}
</script>

<template>
  <div class="page-stack login-view">
    <div class="page-title"><span class="eyebrow">ACCOUNT</span><h2>登录时迹</h2><p>本站点仅供账号本人使用，登录后记录自动保存到云端，换设备也能继续使用。</p></div>
    <form class="card settings-card" @submit.prevent="submitCode">
      <div class="section-heading"><div><h2>手机号登录 / 注册</h2><p>输入手机号获取验证码，新用户验证后自动注册</p></div></div>
      <label class="field"><span>手机号</span><input v-model.trim="user.phone" type="tel" inputmode="numeric" maxlength="11" placeholder="请输入 11 位手机号" @input="user.setPhone($event.target.value)" /></label>
      <label class="field"><span>验证码</span><input v-model.trim="code" type="text" inputmode="numeric" maxlength="6" placeholder="请输入验证码" /></label>
      <p v-if="user.error" class="login-error" role="alert">{{ user.error }}</p>
      <div class="login-actions">
        <button type="button" class="button button-ghost" :disabled="user.busy || user.countdown > 0" @click="sendCode">
          {{ user.countdown > 0 ? `${user.countdown} 秒后重发` : user.codeSent ? '重新发送' : '获取验证码' }}
        </button>
        <button type="submit" class="button button-primary" :disabled="user.busy || !user.codeSent">登录</button>
      </div>
    </form>
    <p class="login-note">登录状态会长期保持，日常打开无需重复验证；仅换设备、清除浏览器数据或长期未使用时需重新登录一次。验证码短信约 0.05 元/条，按实际发送计费。</p>
  </div>
</template>

<style scoped>
.login-actions { display: flex; gap: 11px; }
.login-actions .button { flex: 1; }
.login-error { color: var(--danger); font-size: 13px; margin: 0 0 12px; }
.login-note { padding: 0 6px; color: var(--muted); font-size: 12px; line-height: 1.6; }
</style>
