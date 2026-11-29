<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useSettingsStore, DEFAULT_SETTINGS } from '../stores/settings'
import { useRecordsStore } from '../stores/records'
import { useUserStore } from '../stores/user'
import { useUiStore } from '../stores/ui'
import { getLastSyncTime, pushSettings, syncAll } from '../cloud/sync'

const settingsStore = useSettingsStore()
const recordsStore = useRecordsStore()
const user = useUserStore()
const ui = useUiStore()
const router = useRouter()
const form = reactive({ ...DEFAULT_SETTINGS })
const syncing = ref(false)

watch(() => settingsStore.settings, (value) => Object.assign(form, value), { deep: true, immediate: true })
onMounted(() => { if (!settingsStore.loaded) settingsStore.load() })

const lastSync = computed(() => {
  const value = getLastSyncTime()
  return value ? new Date(value).toLocaleString('zh-CN') : '尚未同步'
})

async function save() {
  if (Number(form.defaultBreakMinutes) < 0) return ui.notify('默认休息时长不能小于 0', 'error')
  try {
    await settingsStore.save({ ...form, defaultBreakMinutes: Number(form.defaultBreakMinutes) })
    if (user.isLoggedIn) {
      const result = await pushSettings(settingsStore.settings)
      if (result.error) ui.notify('设置已保存到本机，云端同步失败', 'error')
      else ui.notify('设置已保存并同步到云端')
      return
    }
    ui.notify('设置已保存，新记录将使用这些默认值')
  } catch (error) { console.error(error); ui.notify('设置保存失败', 'error') }
}

async function syncNow() {
  if (!user.isLoggedIn) return router.push('/login')
  syncing.value = true
  try {
    const result = await syncAll()
    if (result.error) ui.notify(`同步未完成：${result.error}`, 'error')
    else {
      await Promise.all([settingsStore.load(), recordsStore.load()])
      ui.notify('同步完成')
    }
  } finally { syncing.value = false }
}

async function logout() {
  await user.logout()
  ui.notify('已退出登录，本地数据仍可使用')
}
</script>

<template>
  <div class="page-stack settings-view">
    <div class="page-title"><span class="eyebrow">PREFERENCES</span><h2>设置</h2><p>让每次打卡更贴合你的习惯。</p></div>
    <section class="card settings-card">
      <div class="section-heading"><div><h2>账号与云同步</h2><p>登录后数据自动保存云端，换设备可继续用</p></div><span class="tag">{{ user.isLoggedIn ? '已登录' : '本机模式' }}</span></div>
      <p class="account-line">{{ user.isLoggedIn ? user.displayName : '未登录 · 数据仅保存在本机' }}</p>
      <p class="account-line">最近同步：{{ lastSync }}</p>
      <div class="login-actions">
        <button v-if="!user.isLoggedIn" type="button" class="button button-primary full-width" @click="router.push('/login')">登录并开启同步</button>
        <template v-else>
          <button type="button" class="button button-primary" :disabled="syncing" @click="syncNow">{{ syncing ? '同步中…' : '立即同步' }}</button>
          <button type="button" class="button button-ghost" @click="logout">退出登录</button>
        </template>
      </div>
    </section>
    <form class="card settings-card" @submit.prevent="save">
      <div class="section-heading"><div><h2>录入默认值</h2><p>仅应用于之后新建的记录</p></div></div>
      <label class="field"><span>默认休息时长 <small>分钟</small></span><input v-model.number="form.defaultBreakMinutes" type="number" min="0" inputmode="numeric" /></label>
      <div class="field-row"><label class="field"><span>默认早打卡</span><input v-model="form.defaultClockIn" type="time" :step="form.showSeconds ? 1 : 60" /></label><label class="field"><span>默认晚打卡</span><input v-model="form.defaultClockOut" type="time" :step="form.showSeconds ? 1 : 60" /></label></div>
      <label class="field"><span>时间显示格式</span><select v-model="form.timeFormat"><option value="24h">24 小时制</option><option value="12h">12 小时制（上午 / 下午）</option></select></label>
      <label class="toggle-row"><span><strong>显示秒钟</strong><small>时间输入与记录精确到秒</small></span><input v-model="form.showSeconds" type="checkbox" role="switch" /></label>
      <label class="toggle-row"><span><strong>显示备注字段</strong><small>在录入表单与记录卡片中展示</small></span><input v-model="form.showRemark" type="checkbox" role="switch" /></label>
      <button type="submit" class="button button-primary full-width">保存设置</button>
    </form>
    <details class="card version-card">
      <summary>
        <img class="about-logo brand-icon" src="/icon.svg" alt="" aria-hidden="true" />
        <span class="version-summary"><strong>版本信息</strong><small>TimeTrace v2.0.0</small></span>
        <span class="version-chevron" aria-hidden="true">›</span>
      </summary>
      <div class="version-content">
        <div class="version-heading"><div><span class="eyebrow">CURRENT VERSION</span><h2>时迹 v2.0.0</h2></div><span class="day-pill">最新版本</span></div>
        <p>从本地记录工具升级为账号云同步应用。</p>
        <ul><li>手机号验证码登录，数据按账号隔离</li><li>记录与设置自动云端同步、换设备可取回</li><li>离线仍可记录，联网后自动补传</li><li>统计页图表预加载，首次打开更快</li></ul>
        <span class="version-note">旧版本数据可通过 JSON 导入迁移</span>
      </div>
    </details>
  </div>
</template>

<style scoped>
.account-line { margin: 4px 0; color: var(--muted); font-size: 13px; }
.login-actions { display: flex; gap: 11px; margin-top: 14px; }
.login-actions .button { flex: 1; }
</style>
