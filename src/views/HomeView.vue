<script setup>
import { computed, onMounted, ref } from 'vue'
import MonthSwitcher from '../components/MonthSwitcher.vue'
import RecordForm from '../components/RecordForm.vue'
import StatsPanel from '../components/StatsPanel.vue'
import RecordCard from '../components/RecordCard.vue'
import HistoryMonths from '../components/HistoryMonths.vue'
import { useRecordsStore } from '../stores/records'
import { useUiStore } from '../stores/ui'
import { currentMonthString } from '../utils/time'

const recordsStore = useRecordsStore()
const ui = useUiStore()
const selectedMonth = ref(currentMonthString())
const editingRecord = ref(null)
const monthRecords = computed(() => recordsStore.byMonth(selectedMonth.value))
const monthStats = computed(() => recordsStore.statsFor(selectedMonth.value))

onMounted(() => recordsStore.load())

function editRecord(record) {
  editingRecord.value = record
  selectedMonth.value = record.date.slice(0, 7)
}

async function deleteRecord(record) {
  if (!window.confirm(`确定删除 ${record.date} 的工作记录吗？此操作无法撤销。`)) return
  try {
    await recordsStore.remove(record.id)
    if (editingRecord.value?.id === record.id) editingRecord.value = null
    ui.notify('记录已删除')
  } catch (error) { console.error(error); ui.notify('删除失败，请稍后重试', 'error') }
}

function onSaved(record) { editingRecord.value = null; selectedMonth.value = record.date.slice(0, 7) }
</script>

<template>
  <div class="home-view page-stack">
    <MonthSwitcher v-model="selectedMonth" />
    <RecordForm v-model:selected-month="selectedMonth" :edit-record="editingRecord" @saved="onSaved" @cancel-edit="editingRecord = null" />
    <StatsPanel :stats="monthStats" />
    <section class="records-section">
      <div class="section-heading plain"><div><span class="eyebrow">DETAILS</span><h2>本月记录</h2></div><span class="muted-count">{{ monthRecords.length }} 条</span></div>
      <div v-if="recordsStore.loading" class="empty-state"><div class="loading-dot"></div><p>正在读取本地记录…</p></div>
      <div v-else-if="monthRecords.length" class="record-list"><RecordCard v-for="record in monthRecords" :key="record.id" :record="record" @edit="editRecord" @delete="deleteRecord" /></div>
      <div v-else class="empty-state"><div class="empty-icon">＋</div><h3>还没有打卡记录</h3><p>填写上方时间，开始留下这个月的第一条时迹。</p></div>
    </section>
    <HistoryMonths :excluded-month="selectedMonth" @edit="editRecord" @delete="deleteRecord" />
  </div>
</template>
