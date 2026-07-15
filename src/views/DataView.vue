<script setup>
import { computed, onMounted, ref } from 'vue'
import MonthSwitcher from '../components/MonthSwitcher.vue'
import { useRecordsStore } from '../stores/records'
import { useSettingsStore } from '../stores/settings'
import { useUiStore } from '../stores/ui'
import { currentMonthString } from '../utils/time'
import { exportAllExcel, exportMonthExcel } from '../utils/excel'
import { exportJsonBackup, readBackupFile } from '../utils/backup'

const recordsStore = useRecordsStore()
const settingsStore = useSettingsStore()
const ui = useUiStore()
const selectedMonth = ref(currentMonthString())
const fileInput = ref(null)
const monthRecords = computed(() => recordsStore.byMonth(selectedMonth.value))

onMounted(async () => {
  if (!recordsStore.initialized) await recordsStore.load()
  if (!settingsStore.loaded) await settingsStore.load()
})

function exportMonth() {
  if (!monthRecords.value.length) return ui.notify('当前月份没有可导出的记录', 'error')
  exportMonthExcel(selectedMonth.value, monthRecords.value)
  ui.notify('当月 Excel 已生成')
}

function exportAll() {
  if (!recordsStore.records.length) return ui.notify('暂无可导出的记录', 'error')
  exportAllExcel(recordsStore.sortedRecords)
  ui.notify('全部月份 Excel 已生成')
}

async function importBackup(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) return
  try {
    const backup = await readBackupFile(file)
    if (!window.confirm(`将恢复 ${backup.records.length} 条记录，重复日期会覆盖现有数据。是否继续？`)) return
    await recordsStore.restore(backup.records)
    await settingsStore.restore(backup.settings)
    ui.notify(`恢复成功，共导入 ${backup.records.length} 条记录`)
  } catch (error) { console.error(error); ui.notify(`恢复失败：${error.message}`, 'error') }
}

async function clearAll() {
  if (!recordsStore.records.length) return ui.notify('当前没有数据需要清空', 'error')
  const first = window.confirm('即将清空全部工作记录。建议先导出 JSON 备份，是否继续？')
  if (!first) return
  if (!window.confirm('最后确认：清空后无法撤销，确定删除全部数据吗？')) return
  try { await recordsStore.clear(); ui.notify('全部工作记录已清空') } catch (error) { console.error(error); ui.notify('清空失败，请稍后重试', 'error') }
}
</script>

<template>
  <div class="page-stack data-view">
    <div class="page-title"><span class="eyebrow">DATA CENTER</span><h2>数据管理</h2><p>导出报表、备份或恢复你的本地数据。</p></div>
    <section class="card manage-card">
      <div class="section-heading"><div><h2>Excel 报表</h2><p>适合统计、归档或进一步分析</p></div></div>
      <MonthSwitcher v-model="selectedMonth" />
      <div class="action-list">
        <button class="action-row" @click="exportMonth"><span class="action-icon">月</span><span><strong>导出当前月</strong><small>{{ selectedMonth }} · {{ monthRecords.length }} 条记录</small></span><b>›</b></button>
        <button class="action-row" @click="exportAll"><span class="action-icon">全</span><span><strong>导出全部月份</strong><small>每月一个工作表，并含全部汇总</small></span><b>›</b></button>
      </div>
    </section>
    <section class="card manage-card">
      <div class="section-heading"><div><h2>备份与恢复</h2><p>建议定期保存 JSON 备份</p></div></div>
      <div class="action-list">
        <button class="action-row" @click="exportJsonBackup(recordsStore.sortedRecords, settingsStore.settings)"><span class="action-icon">↓</span><span><strong>导出 JSON 备份</strong><small>包含全部记录与设置</small></span><b>›</b></button>
        <button class="action-row" @click="fileInput.click()"><span class="action-icon">↑</span><span><strong>从 JSON 恢复</strong><small>重复日期将覆盖原记录</small></span><b>›</b></button>
        <input ref="fileInput" class="visually-hidden" type="file" accept="application/json,.json" @change="importBackup" />
      </div>
    </section>
    <section class="card danger-zone"><h2>危险操作</h2><p>清空后无法撤销，请确认已经完成备份。</p><button class="button button-danger" @click="clearAll">清空全部工作记录</button></section>
    <aside class="info-note"><strong>数据只保存在当前设备</strong><p>清除浏览器数据、卸载浏览器或更换设备可能造成数据丢失，请定期导出 JSON 备份。</p></aside>
  </div>
</template>
