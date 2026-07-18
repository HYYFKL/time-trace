<script setup>
import { computed, ref, watch } from 'vue'
import { getCalendarData } from '../utils/statistics'
import { formatMonth, formatTimeDisplay, secondsToChinese } from '../utils/time'

const props = defineProps({
  records: { type: Array, default: () => [] },
  month: { type: String, required: true },
})
const selectedDay = ref(null)
const calendar = computed(() => getCalendarData(props.records, props.month))
watch(() => props.month, () => { selectedDay.value = null })
</script>

<template>
  <section class="card analysis-card calendar-card">
    <div class="section-heading"><div><span class="eyebrow">WORK CALENDAR</span><h2>工作日历</h2></div><span class="day-pill">{{ formatMonth(month) }}</span></div>
    <div class="calendar-weekdays" aria-hidden="true"><span v-for="day in ['日','一','二','三','四','五','六']" :key="day">{{ day }}</span></div>
    <div class="calendar-grid">
      <span v-for="blank in calendar.leadingBlanks" :key="`blank-${blank}`" class="calendar-blank"></span>
      <button v-for="day in calendar.days" :key="day.date" class="calendar-day" :class="[`level-${day.level}`, { selected: selectedDay?.date === day.date }]" :aria-label="`${day.date}${day.record ? `，工作 ${day.hours} 小时` : '，暂无工作记录'}`" @click="selectedDay = day">
        <span>{{ day.day }}</span><i></i>
      </button>
    </div>
    <div class="calendar-legend"><span><i class="level-light"></i>不足8h</span><span><i class="level-medium"></i>8–10h</span><span><i class="level-deep"></i>10h以上</span></div>
    <div v-if="selectedDay" class="day-detail">
      <strong>{{ selectedDay.date }}</strong>
      <dl v-if="selectedDay.record"><div><dt>早打卡</dt><dd>{{ formatTimeDisplay(selectedDay.record.clockIn) }}</dd></div><div><dt>晚打卡</dt><dd>{{ formatTimeDisplay(selectedDay.record.clockOut) }}</dd></div><div><dt>工作</dt><dd>{{ secondsToChinese(Number(selectedDay.record.workSeconds), { roundToMinute: true }) }}</dd></div></dl>
      <p v-else>暂无工作记录</p>
    </div>
  </section>
</template>
