import { defineStore } from 'pinia'
import { recordsDb } from '../db'
import { calculateMonthlyStats, groupRecordsByMonth } from '../utils/statistics'
import { queueDelete } from '../cloud/sync'

export const useRecordsStore = defineStore('records', {
  state: () => ({ records: [], loading: false, initialized: false }),
  getters: {
    sortedRecords: (state) => [...state.records].sort((a, b) => b.date.localeCompare(a.date)),
    monthGroups() { return groupRecordsByMonth(this.sortedRecords) },
    historyMonths() { return Object.keys(this.monthGroups).sort().reverse() },
  },
  actions: {
    async load() {
      this.loading = true
      try { this.records = await recordsDb.getAll(); this.initialized = true } finally { this.loading = false }
    },
    byMonth(month) { return this.sortedRecords.filter((record) => record.date.startsWith(month)) },
    statsFor(month) { return calculateMonthlyStats(this.byMonth(month)) },
    find(date) { return this.records.find((record) => record.id === date) },
    async save(record) {
      await recordsDb.put(record)
      const index = this.records.findIndex((item) => item.id === record.id)
      if (index >= 0) this.records[index] = record
      else this.records.push(record)
    },
    async remove(id) {
      await recordsDb.delete(id)
      queueDelete(id)
      this.records = this.records.filter((record) => record.id !== id)
    },
    async clear() {
      const ids = this.records.map((record) => record.id)
      await recordsDb.clear()
      ids.forEach(queueDelete)
      this.records = []
    },
    async restore(records) { await recordsDb.putMany(records); await this.load() },
  },
})
