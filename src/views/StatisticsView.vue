<script setup>
import { onMounted, ref } from 'vue'
import MonthSwitcher from '../components/MonthSwitcher.vue'
import WorkTrendChart from '../components/WorkTrendChart.vue'
import WorkCalendar from '../components/WorkCalendar.vue'
import YearStatistics from '../components/YearStatistics.vue'
import { useRecordsStore } from '../stores/records'
import { currentMonthString } from '../utils/time'

const recordsStore = useRecordsStore()
const selectedMonth = ref(currentMonthString())
const selectedYear = ref(Number(selectedMonth.value.slice(0, 4)))

onMounted(() => { if (!recordsStore.initialized) recordsStore.load() })
</script>

<template>
  <div class="page-stack statistics-view">
    <div class="page-title"><span class="eyebrow">ANALYTICS</span><h2>数据分析</h2><p>从每一天，看见时间的长期轨迹。</p></div>
    <MonthSwitcher v-model="selectedMonth" />
    <WorkTrendChart :records="recordsStore.records" :month="selectedMonth" />
    <WorkCalendar :records="recordsStore.records" :month="selectedMonth" />
    <YearStatistics v-model:year="selectedYear" :records="recordsStore.records" />
  </div>
</template>
