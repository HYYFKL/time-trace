<script setup>
import { computed } from 'vue'
import { getYearStatistics } from '../utils/statistics'
import { formatMonth, secondsToChinese, secondsToShort } from '../utils/time'

const props = defineProps({ records: { type: Array, default: () => [] }, year: { type: Number, required: true } })
const emit = defineEmits(['update:year'])
const statistics = computed(() => getYearStatistics(props.records, props.year))
</script>

<template>
  <section class="analysis-section year-section">
    <div class="section-heading plain"><div><span class="eyebrow">YEARLY INSIGHTS</span><h2>年度分析</h2></div></div>
    <div class="year-switcher" aria-label="年份切换"><button aria-label="上一年" @click="emit('update:year', year - 1)">‹</button><strong>{{ year }}</strong><button aria-label="下一年" @click="emit('update:year', year + 1)">›</button></div>

    <div class="card year-overview">
      <div class="section-heading"><div><h2>{{ year }}年度</h2><p>全年工作概览</p></div><span class="day-pill">{{ statistics.workDays }}天</span></div>
      <div class="overview-grid"><div><span>累计工作</span><strong>{{ secondsToShort(statistics.totalSeconds) }}</strong></div><div><span>平均每天</span><strong>{{ secondsToChinese(statistics.averageSeconds) }}</strong></div></div>
    </div>

    <div class="annual-block">
      <h3>月度统计</h3>
      <div class="month-stat-grid"><article v-for="month in statistics.months" :key="month.month" class="month-stat-card"><strong>{{ formatMonth(month.month) }}</strong><span>{{ month.workDays }}天</span><b>{{ secondsToShort(month.totalSeconds) }}</b></article></div>
    </div>

    <div class="annual-grid">
      <article class="card annual-card"><h3>最长工作日</h3><ol v-if="statistics.longestWorkDays.length" class="ranking-list"><li v-for="item in statistics.longestWorkDays" :key="item.date"><span>{{ item.date }}</span><strong>{{ secondsToChinese(item.workSeconds, { roundToMinute: true }) }}</strong></li></ol><p v-else class="empty-copy">本年度暂无记录</p></article>
      <article class="card annual-card busiest-card"><h3>工作时间最多月份</h3><template v-if="statistics.busiestMonth"><strong>{{ formatMonth(statistics.busiestMonth.month) }}</strong><span>累计 {{ secondsToChinese(statistics.busiestMonth.totalSeconds, { roundToMinute: true }) }}</span></template><p v-else class="empty-copy">本年度暂无记录</p></article>
    </div>
  </section>
</template>
