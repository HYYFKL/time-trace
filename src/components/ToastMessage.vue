<script setup>
import { useUiStore } from '../stores/ui'
const ui = useUiStore()
</script>

<template>
  <Transition name="toast"><div v-if="ui.toast" class="toast" :class="`toast-${ui.toast.type}`" role="status">{{ ui.toast.message }}</div></Transition>
</template>
