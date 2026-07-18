<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as echarts from 'echarts/core'
import { LineChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import { getMonthlyTrend } from '../utils/statistics'
import { formatDate, formatTimeDisplay, secondsToChinese } from '../utils/time'

echarts.use([LineChart, GridComponent, TooltipComponent, CanvasRenderer])

const props = defineProps({
  records: { type: Array, default: () => [] },
  month: { type: String, required: true },
})
const chartElement = ref(null)
const selectedRecord = ref(null)
const trend = computed(() => getMonthlyTrend(props.records, props.month))
let chart
let resizeObserver

function renderChart() {
  if (!chartElement.value) return
  chart ||= echarts.init(chartElement.value)
  chart.setOption({
    animationDuration: 350,
    grid: { top: 18, right: 10, bottom: 30, left: 40 },
    tooltip: {
      trigger: 'axis',
      formatter(params) {
        const point = trend.value[params[0]?.dataIndex]
        return point?.record ? `${point.date}<br/>${point.hours.toFixed(1)} 小时` : `${point?.date || ''}<br/>暂无记录`
      },
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: trend.value.map((item) => item.day),
      axisLine: { lineStyle: { color: '#cddcdf' } },
      axisTick: { show: false },
      axisLabel: { color: '#6d8390', fontSize: 10, interval: trend.value.length > 28 ? 4 : 3 },
    },
    yAxis: {
      type: 'value',
      min: 0,
      name: '小时',
      nameTextStyle: { color: '#8ca0a9', fontSize: 10, padding: [0, 0, 0, -26] },
      axisLabel: { color: '#6d8390', fontSize: 10 },
      splitLine: { lineStyle: { color: '#edf3f4' } },
    },
    series: [{
      type: 'line',
      data: trend.value.map((item) => item.hours),
      connectNulls: false,
      symbol: 'circle',
      symbolSize: 7,
      lineStyle: { width: 3, color: '#07869a' },
      itemStyle: { color: '#07869a', borderColor: '#fff', borderWidth: 2 },
      areaStyle: { color: 'rgba(7, 134, 154, .10)' },
    }],
  }, true)
  chart.off('click')
  chart.on('click', ({ dataIndex }) => { selectedRecord.value = trend.value[dataIndex]?.record || null })
}

onMounted(async () => {
  await nextTick()
  renderChart()
  resizeObserver = new ResizeObserver(() => chart?.resize())
  resizeObserver.observe(chartElement.value)
})
watch([trend, () => props.month], () => { selectedRecord.value = null; renderChart() })
onBeforeUnmount(() => { resizeObserver?.disconnect(); chart?.dispose() })
</script>

<template>
  <section class="card analysis-card trend-card">
    <div class="section-heading"><div><span class="eyebrow">MONTHLY TREND</span><h2>工作时长趋势</h2></div></div>
    <div ref="chartElement" class="trend-chart" role="img" :aria-label="`${month} 每日工作时长折线图`"></div>
    <div v-if="selectedRecord" class="day-detail">
      <strong>{{ formatDate(selectedRecord.date, 'YYYY年M月D日') }}</strong>
      <dl><div><dt>早打卡</dt><dd>{{ formatTimeDisplay(selectedRecord.clockIn) }}</dd></div><div><dt>晚打卡</dt><dd>{{ formatTimeDisplay(selectedRecord.clockOut) }}</dd></div><div><dt>工作时长</dt><dd>{{ secondsToChinese(Number(selectedRecord.workSeconds), { roundToMinute: true }) }}</dd></div></dl>
    </div>
    <p v-else class="analysis-hint">点击有记录的日期查看详情</p>
  </section>
</template>
