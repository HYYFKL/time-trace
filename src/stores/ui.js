import { defineStore } from 'pinia'

export const useUiStore = defineStore('ui', {
  state: () => ({ toast: null, timer: null }),
  actions: {
    notify(message, type = 'success') {
      clearTimeout(this.timer)
      this.toast = { message, type }
      this.timer = setTimeout(() => { this.toast = null }, 2800)
    },
  },
})
