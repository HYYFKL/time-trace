<script setup>
import { breakToChinese, formatDate, formatTimeDisplay, formatWeekday, secondsToChinese } from '../utils/time'
import { useSettingsStore } from '../stores/settings'

defineProps({ record: { type: Object, required: true } })
defineEmits(['edit', 'delete'])
const settingsStore = useSettingsStore()
</script>

<template>
  <article class="record-card">
    <div class="record-head">
      <div class="record-date"><strong>{{ formatDate(record.date) }}</strong><span>{{ formatWeekday(record.date) }}</span><span v-if="record.crossDay" class="tag">跨天</span></div>
      <strong class="record-work-time">{{ secondsToChinese(record.workSeconds, { showSeconds: settingsStore.settings.showSeconds }) }}</strong>
    </div>
    <dl class="record-details">
      <div><dt>早打卡</dt><dd>{{ formatTimeDisplay(record.clockIn, settingsStore.settings.showSeconds, settingsStore.settings.timeFormat) }}</dd></div>
      <div><dt>晚打卡</dt><dd>{{ formatTimeDisplay(record.clockOut, settingsStore.settings.showSeconds, settingsStore.settings.timeFormat) }}<small v-if="record.crossDay"> 次日</small></dd></div>
      <div><dt>休息</dt><dd>{{ breakToChinese(record.breakMinutes) }}</dd></div>
    </dl>
    <div class="record-footer">
      <p v-if="settingsStore.settings.showRemark" class="record-remark"><span>备注</span>{{ record.remark || '无' }}</p>
      <div class="record-actions"><button class="button button-ghost" @click="$emit('edit', record)">编辑</button><button class="button button-danger-ghost" @click="$emit('delete', record)">删除</button></div>
    </div>
  </article>
</template>
