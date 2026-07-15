<script setup>
import { reactive } from 'vue'
import { useRecordsStore } from '../stores/records'
import { formatMonth, secondsToChinese } from '../utils/time'
import { exportMonthExcel } from '../utils/excel'
import RecordCard from './RecordCard.vue'

defineProps({ excludedMonth: { type: String, required: true } })
const emit = defineEmits(['edit', 'delete'])
const recordsStore = useRecordsStore()
const expanded = reactive({})
</script>

<template>
  <section class="history-section">
    <div class="section-heading plain"><div><span class="eyebrow">HISTORY</span><h2>历史月份</h2></div></div>
    <div v-if="recordsStore.historyMonths.filter((month) => month !== excludedMonth).length" class="history-list">
      <article v-for="month in recordsStore.historyMonths.filter((item) => item !== excludedMonth)" :key="month" class="card history-card">
        <div class="history-head"><h3>{{ formatMonth(month) }}</h3><span>{{ recordsStore.statsFor(month).workDays }}天</span></div>
        <div class="history-stats"><p><span>累计</span><strong>{{ secondsToChinese(recordsStore.statsFor(month).totalSeconds) }}</strong></p><p><span>平均</span><strong>{{ secondsToChinese(recordsStore.statsFor(month).averageSeconds) }}</strong></p></div>
        <div class="history-actions"><button class="button button-ghost" @click="expanded[month] = !expanded[month]">{{ expanded[month] ? '收起详情' : '查看详情' }}</button><button class="button button-ghost" @click="exportMonthExcel(month, recordsStore.byMonth(month))">导出 Excel</button></div>
        <div v-if="expanded[month]" class="expanded-records"><RecordCard v-for="record in recordsStore.byMonth(month)" :key="record.id" :record="record" @edit="emit('edit', $event)" @delete="emit('delete', $event)" /></div>
      </article>
    </div>
    <div v-else class="empty-state compact"><div class="empty-icon">◷</div><p>历史月份会在这里汇总展示</p></div>
  </section>
</template>
