<script setup>
import { onMounted, reactive, watch } from 'vue'
import { useSettingsStore, DEFAULT_SETTINGS } from '../stores/settings'
import { useUiStore } from '../stores/ui'

const settingsStore = useSettingsStore()
const ui = useUiStore()
const form = reactive({ ...DEFAULT_SETTINGS })

watch(() => settingsStore.settings, (value) => Object.assign(form, value), { deep: true, immediate: true })
onMounted(() => { if (!settingsStore.loaded) settingsStore.load() })

async function save() {
  if (Number(form.defaultBreakMinutes) < 0) return ui.notify('默认休息时长不能小于 0', 'error')
  try {
    await settingsStore.save({ ...form, defaultBreakMinutes: Number(form.defaultBreakMinutes) })
    ui.notify('设置已保存，新记录将使用这些默认值')
  } catch (error) { console.error(error); ui.notify('设置保存失败', 'error') }
}
</script>

<template>
  <div class="page-stack settings-view">
    <div class="page-title"><span class="eyebrow">PREFERENCES</span><h2>设置</h2><p>让每次打卡更贴合你的习惯。</p></div>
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
        <span class="version-summary"><strong>版本信息</strong><small>TimeTrace v1.2.0</small></span>
        <span class="version-chevron" aria-hidden="true">›</span>
      </summary>
      <div class="version-content">
        <div class="version-heading"><div><span class="eyebrow">CURRENT VERSION</span><h2>时迹 v1.2.0</h2></div><span class="day-pill">最新版本</span></div>
        <p>从记录工具升级为时间分析工具。</p>
        <ul><li>月度工作时长趋势图</li><li>工作日历与时长等级</li><li>年度统计、月度对比与 TOP5</li></ul>
        <span class="version-note">数据保存在本机 · 旧数据无需迁移</span>
      </div>
    </details>
  </div>
</template>
