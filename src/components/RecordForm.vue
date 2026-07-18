<script setup>
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { useRecordsStore } from '../stores/records'
import { useSettingsStore } from '../stores/settings'
import { useUiStore } from '../stores/ui'
import { alignDateToMonth, calculateWorkDuration, isPossibleCrossDay, normalizeTime, secondsToChinese, todayString } from '../utils/time'
import TimeField from './TimeField.vue'

const props = defineProps({
  editRecord: { type: Object, default: null },
  selectedMonth: { type: String, required: true },
})
const emit = defineEmits(['saved', 'cancel-edit', 'update:selectedMonth'])
const recordsStore = useRecordsStore()
const settingsStore = useSettingsStore()
const ui = useUiStore()
const formElement = ref(null)
const submitting = ref(false)
const form = reactive({ date: todayString(), clockIn: '', clockOut: '', breakMinutes: 120, remark: '', crossDay: false })

function applyDefaults(keepDate = false) {
  const settings = settingsStore.settings
  if (!keepDate) form.date = todayString()
  form.clockIn = settings.defaultClockIn || ''
  form.clockOut = settings.defaultClockOut || ''
  form.breakMinutes = settings.defaultBreakMinutes
  form.remark = ''
  form.crossDay = false
}

watch(() => settingsStore.loaded, (loaded) => { if (loaded && !props.editRecord) applyDefaults(true) }, { immediate: true })
watch(() => props.editRecord, async (record) => {
  if (record) {
    Object.assign(form, { ...record, clockIn: normalizeTime(record.clockIn, settingsStore.settings.showSeconds), clockOut: normalizeTime(record.clockOut, settingsStore.settings.showSeconds) })
    await nextTick(); formElement.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  } else applyDefaults(true)
}, { immediate: true })
watch(() => props.selectedMonth, (month) => {
  if (!props.editRecord && form.date.slice(0, 7) !== month) form.date = alignDateToMonth(form.date, month)
}, { immediate: true })
watch(() => form.date, (date) => {
  if (/^\d{4}-\d{2}-\d{2}$/.test(date) && date.slice(0, 7) !== props.selectedMonth) emit('update:selectedMonth', date.slice(0, 7))
})

const needsCrossDay = computed(() => isPossibleCrossDay(form.clockIn, form.clockOut))
const previewSeconds = computed(() => calculateWorkDuration(form.clockIn, form.clockOut, form.breakMinutes, form.crossDay || needsCrossDay.value))
const previewText = computed(() => {
  if (!form.clockIn || !form.clockOut) return '等待输入时间'
  if (Number(form.breakMinutes) < 0) return '休息时长不能小于 0'
  if (previewSeconds.value < 0) return '工作时长不能小于 0'
  return secondsToChinese(previewSeconds.value, { showSeconds: settingsStore.settings.showSeconds })
})
const existingRecord = computed(() => recordsStore.find(form.date))
const dateConflict = computed(() => Boolean(existingRecord.value && existingRecord.value.id !== props.editRecord?.id))
const dateConflictMessage = computed(() => form.date === todayString()
  ? '今天已添加，请编辑已有记录或删除后重新添加'
  : '该日期已添加，请编辑已有记录或删除后重新添加')

async function submit() {
  if (recordsStore.loading || !recordsStore.initialized) return ui.notify('记录正在加载，请稍后再试', 'error')
  if (dateConflict.value) return ui.notify(dateConflictMessage.value, 'error')
  if (!form.clockIn) return ui.notify('请填写早打卡时间', 'error')
  if (!form.clockOut) return ui.notify('请填写晚打卡时间', 'error')
  if (Number(form.breakMinutes) < 0) return ui.notify('休息时间不能小于 0', 'error')

  let crossDay = false
  if (needsCrossDay.value) {
    if (!window.confirm('晚打卡时间早于早打卡时间，是否视为第二天时间？')) return
    crossDay = true
  }
  const workSeconds = calculateWorkDuration(form.clockIn, form.clockOut, form.breakMinutes, crossDay)
  if (workSeconds < 0) return ui.notify('扣除休息时间后，工作时长不能小于 0', 'error')

  const originalId = props.editRecord?.id
  const existing = recordsStore.find(form.date)
  if (existing && existing.id !== originalId) return ui.notify(dateConflictMessage.value, 'error')

  submitting.value = true
  try {
    const now = new Date().toISOString()
    const record = {
      id: form.date, date: form.date,
      clockIn: normalizeTime(form.clockIn, true), clockOut: normalizeTime(form.clockOut, true),
      breakMinutes: Number(form.breakMinutes), workSeconds, crossDay,
      remark: settingsStore.settings.showRemark ? form.remark.trim() : '',
      createdAt: existing?.createdAt || props.editRecord?.createdAt || now, updatedAt: now,
    }
    if (originalId && originalId !== record.id) await recordsStore.remove(originalId)
    await recordsStore.save(record)
    ui.notify(props.editRecord ? '记录已更新' : '记录已添加')
    emit('saved', record)
    applyDefaults(true)
  } catch (error) {
    console.error(error); ui.notify('保存失败，请稍后重试', 'error')
  } finally { submitting.value = false }
}

function cancel() { applyDefaults(true); emit('cancel-edit') }
</script>

<template>
  <section ref="formElement" class="card entry-card">
    <div class="section-heading">
      <div class="entry-title"><h2>{{ editRecord ? '编辑打卡记录' : '记录今天' }}</h2><span class="eyebrow">{{ editRecord ? 'EDIT RECORD' : 'DAILY ENTRY' }}</span></div>
      <span v-if="editRecord" class="tag">编辑中</span>
    </div>
    <form :class="{ 'entry-form-locked': dateConflict }" @submit.prevent="submit">
      <label class="field field-inline field-date"><span>日期</span><input v-model="form.date" type="date" required /></label>
      <div class="field-row">
        <div class="field field-inline field-time"><span>早打卡</span><TimeField v-model="form.clockIn" label="早打卡" :step="settingsStore.settings.showSeconds ? 1 : 60" :disabled="dateConflict" /></div>
        <div class="field field-inline field-time"><span>晚打卡</span><TimeField v-model="form.clockOut" label="晚打卡" :step="settingsStore.settings.showSeconds ? 1 : 60" :disabled="dateConflict" /></div>
      </div>
      <label v-if="settingsStore.settings.showRemark" class="field field-inline field-remark"><span>备注</span><textarea v-model="form.remark" rows="1" maxlength="200" placeholder="请输入备注" :disabled="dateConflict"></textarea></label>
      <p v-if="dateConflict" class="duplicate-notice" role="status">{{ dateConflictMessage }}</p>
      <div class="duration-preview" :class="{ warning: previewSeconds < 0 }">
        <div><span>预计工作时长</span><small v-if="needsCrossDay">将按跨天计算，保存时需确认</small></div><strong>{{ previewText }}</strong>
      </div>
      <div class="form-actions">
        <button type="submit" class="button button-primary" :disabled="submitting || dateConflict || recordsStore.loading">{{ dateConflict ? (form.date === todayString() ? '今天已添加' : '该日期已添加') : submitting ? '保存中…' : editRecord ? '保存修改' : '添加记录' }}</button>
        <button v-if="editRecord" type="button" class="button button-ghost" @click="cancel">取消编辑</button>
      </div>
    </form>
  </section>
</template>
