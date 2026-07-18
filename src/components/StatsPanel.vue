<script setup>
import { computed } from 'vue'
import { statDisplay } from '../utils/statistics'
import { secondsToShort } from '../utils/time'
const props = defineProps({ stats: { type: Object, required: true } })
const display = computed(() => statDisplay(props.stats))
const shortDisplay = computed(() => ({
  total: secondsToShort(props.stats.totalSeconds),
  max: secondsToShort(props.stats.maxSeconds),
  min: secondsToShort(props.stats.minSeconds),
}))
</script>

<template>
  <section class="card stats-card">
    <div class="section-heading"><div><span class="eyebrow">MONTHLY SUMMARY</span><h2>月度统计</h2></div><span class="day-pill">{{ display.workDays }}</span></div>
    <div v-if="stats.workDays" class="stats-grid">
      <div class="stat-primary"><span>平均时长</span><strong>{{ display.average }}</strong></div>
      <div><span>累计工作时长</span><strong>{{ shortDisplay.total }}</strong></div>
      <div><span>最长时长</span><strong>{{ shortDisplay.max }}</strong></div>
      <div><span>最短时长</span><strong>{{ shortDisplay.min }}</strong></div>
    </div>
    <div v-else class="empty-inline">这个月还没有记录，添加第一条打卡吧。</div>
  </section>
</template>
