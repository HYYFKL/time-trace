<script setup>
import { currentMonthString, formatMonth, shiftMonth } from '../utils/time'
const props = defineProps({ modelValue: { type: String, required: true } })
const emit = defineEmits(['update:modelValue'])
</script>

<template>
  <section class="month-switcher" aria-label="月份切换">
    <button class="icon-button" aria-label="上一个月" @click="emit('update:modelValue', shiftMonth(props.modelValue, -1))">‹</button>
    <label class="month-label">
      <span>{{ formatMonth(props.modelValue) }}</span>
      <input type="month" :value="props.modelValue" aria-label="选择年月" @input="emit('update:modelValue', $event.target.value)" />
    </label>
    <button class="icon-button" aria-label="下一个月" @click="emit('update:modelValue', shiftMonth(props.modelValue, 1))">›</button>
    <button v-if="props.modelValue !== currentMonthString()" class="button button-ghost month-today" @click="emit('update:modelValue', currentMonthString())">回到本月</button>
  </section>
</template>
