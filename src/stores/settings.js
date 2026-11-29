import { defineStore } from 'pinia'
import { settingsDb } from '../db'

export const DEFAULT_SETTINGS = {
  defaultBreakMinutes: 120,
  defaultClockIn: '',
  defaultClockOut: '',
  showSeconds: false,
  timeFormat: '24h',
  showRemark: true,
}

export const useSettingsStore = defineStore('settings', {
  state: () => ({ settings: { ...DEFAULT_SETTINGS }, loaded: false }),
  actions: {
    async load() {
      const saved = await settingsDb.get()
      this.settings = { ...DEFAULT_SETTINGS, ...(saved || {}) }
      this.loaded = true
    },
    async save(value) {
      this.settings = { ...DEFAULT_SETTINGS, ...value, updatedAt: new Date().toISOString() }
      await settingsDb.put(this.settings)
    },
    async restore(value) {
      if (value && typeof value === 'object') await this.save(value)
    },
  },
})
