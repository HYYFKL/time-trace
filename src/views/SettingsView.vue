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
    <section class="card about-card"><div class="about-logo">时</div><div><h2>时迹 <small>TimeTrace</small></h2><p>轻量、离线、只属于你的个人工时记录工具。</p><span>版本 1.0.0 · 数据保存在本机</span></div></section>
  </div>
</template>
