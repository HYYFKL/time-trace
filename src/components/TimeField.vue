<script setup>
import { nextTick, ref, watch } from 'vue'

const props = defineProps({
  modelValue: { type: String, default: '' },
  step: { type: Number, default: 60 },
  label: { type: String, required: true },
  disabled: { type: Boolean, default: false },
})
const emit = defineEmits(['update:modelValue'])

const manualMode = ref(false)
const pickerInput = ref(null)
const hourInput = ref(null)
const minuteInput = ref(null)
const hour = ref('')
const minute = ref('')

function syncParts(value) {
  const [nextHour = '', nextMinute = ''] = (value || '').split(':')
  hour.value = nextHour
  minute.value = nextMinute
}

watch(() => props.modelValue, (value) => {
  if (!manualMode.value) syncParts(value)
}, { immediate: true })
watch(() => props.disabled, (disabled) => {
  if (disabled) manualMode.value = false
})

function validPart(part, value) {
  if (!/^\d{1,2}$/.test(value)) return false
  const number = Number(value)
  return part === 'hour' ? number >= 0 && number <= 23 : number >= 0 && number <= 59
}

function emitManualTime() {
  if (!validPart('hour', hour.value) || !validPart('minute', minute.value)) return
  emit('update:modelValue', `${hour.value.padStart(2, '0')}:${minute.value.padStart(2, '0')}`)
}

function updatePart(part, event) {
  const value = event.target.value.replace(/\D/g, '').slice(0, 2)
  if (part === 'hour') hour.value = value
  else minute.value = value
  event.target.value = value
  emitManualTime()
}

function finishPart(part) {
  const target = part === 'hour' ? hour : minute
  if (validPart(part, target.value)) target.value = target.value.padStart(2, '0')
  emitManualTime()
}

function focusHour() {
  hourInput.value?.focus({ preventScroll: true })
}

async function toggleMode() {
  if (manualMode.value) {
    finishPart('hour')
    finishPart('minute')
    manualMode.value = false
    await nextTick()
    pickerInput.value?.focus({ preventScroll: true })
    return
  }

  syncParts(props.modelValue)
  manualMode.value = true
  await nextTick()
  focusHour()
  window.setTimeout(() => {
    if (document.activeElement !== hourInput.value && document.activeElement !== minuteInput.value) focusHour()
  }, 120)
}

function onHourEnter() {
  finishPart('hour')
  minuteInput.value?.focus()
}

function onMinuteEnter() {
  finishPart('minute')
  minuteInput.value?.blur()
}
</script>

<template>
  <div class="time-control" :class="{ 'is-manual': manualMode }">
    <input
      v-show="!manualMode"
      ref="pickerInput"
      :value="modelValue"
      type="time"
      :step="step"
      :disabled="disabled"
      :aria-label="`${label}时间`"
      required
      @input="emit('update:modelValue', $event.target.value)"
    />
    <div v-show="manualMode" class="manual-time-fields" role="group" :aria-label="`${label}手动输入`">
      <input
        ref="hourInput"
        class="manual-time-input"
        :value="hour"
        type="text"
        inputmode="numeric"
        pattern="[0-9]*"
        maxlength="2"
        placeholder="HH"
        aria-label="小时"
        enterkeyhint="next"
        :disabled="disabled"
        @input="updatePart('hour', $event)"
        @blur="finishPart('hour')"
        @keydown.enter.prevent="onHourEnter"
      />
      <span aria-hidden="true">:</span>
      <input
        ref="minuteInput"
        class="manual-time-input"
        :value="minute"
        type="text"
        inputmode="numeric"
        pattern="[0-9]*"
        maxlength="2"
        placeholder="mm"
        aria-label="分钟"
        enterkeyhint="done"
        :disabled="disabled"
        @input="updatePart('minute', $event)"
        @blur="finishPart('minute')"
        @keydown.enter.prevent="onMinuteEnter"
      />
    </div>
    <button
      type="button"
      class="time-mode-button"
      :aria-label="manualMode ? `${label}切换到滚轮选择` : `${label}切换到手动输入`"
      :title="manualMode ? '滚轮选择' : '手动输入'"
      :disabled="disabled"
      @click="toggleMode"
    >{{ manualMode ? '◷' : '⌨' }}</button>
  </div>
</template>
