<script setup>
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { useRecordsStore } from '../stores/records'
import { useSettingsStore } from '../stores/settings'
import { useUiStore } from '../stores/ui'
import { calculateWorkDuration, isPossibleCrossDay, normalizeTime, secondsToChinese, todayString } from '../utils/time'

const props = defineProps({ editRecord: { type: Object, default: null } })
const emit = defineEmits(['saved', 'cancel-edit'])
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

const needsCrossDay = computed(() => isPossibleCrossDay(form.clockIn, form.clockOut))
const previewSeconds = computed(() => calculateWorkDuration(form.clockIn, form.clockOut, form.breakMinutes, form.crossDay || needsCrossDay.value))
const previewText = computed(() => {
  if (!form.clockIn || !form.clockOut) return '等待输入时间'
  if (Number(form.breakMinutes) < 0) return '休息时长不能小于 0'
  if (previewSeconds.value < 0) return '工作时长不能小于 0'
  return secondsToChinese(previewSeconds.value, { showSeconds: settingsStore.settings.showSeconds })
})

async function submit() {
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
  const overwritesAnotherRecord = existing && existing.id !== originalId
  const overwritesOnAdd = !props.editRecord && existing
  if ((overwritesAnotherRecord || overwritesOnAdd) && !window.confirm('该日期已经存在记录，是否覆盖原记录？')) return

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
    ui.notify(props.editRecord ? '记录已更新' : existing ? '原记录已覆盖' : '记录已添加')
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
      <div><span class="eyebrow">{{ editRecord ? 'EDIT RECORD' : 'DAILY ENTRY' }}</span><h2>{{ editRecord ? '编辑打卡记录' : '记录今天' }}</h2></div>
      <span v-if="editRecord" class="tag">编辑中</span>
    </div>
    <form @submit.prevent="submit">
      <label class="field field-date"><span>日期</span><input v-model="form.date" type="date" required /></label>
      <div class="field-row">
        <label class="field"><span>早打卡</span><input v-model="form.clockIn" type="time" :step="settingsStore.settings.showSeconds ? 1 : 60" required /></label>
        <label class="field"><span>晚打卡</span><input v-model="form.clockOut" type="time" :step="settingsStore.settings.showSeconds ? 1 : 60" required /></label>
      </div>
      <label class="field"><span>休息时长 <small>分钟</small></span><input v-model.number="form.breakMinutes" type="number" min="0" inputmode="numeric" required /></label>
      <label v-if="settingsStore.settings.showRemark" class="field"><span>备注 <small>选填</small></span><textarea v-model="form.remark" rows="2" maxlength="200" placeholder="今天有什么值得记录？"></textarea></label>
      <div class="duration-preview" :class="{ warning: previewSeconds < 0 }">
        <div><span>预计工作时长</span><small v-if="needsCrossDay">将按跨天计算，保存时需确认</small></div><strong>{{ previewText }}</strong>
      </div>
      <div class="form-actions">
        <button type="submit" class="button button-primary" :disabled="submitting">{{ submitting ? '保存中…' : editRecord ? '保存修改' : '添加记录' }}</button>
        <button v-if="editRecord" type="button" class="button button-ghost" @click="cancel">取消编辑</button>
      </div>
    </form>
  </section>
</template>
