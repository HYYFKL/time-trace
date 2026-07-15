import { secondsToChinese } from './time.js'

export function groupRecordsByMonth(records) {
  return records.reduce((groups, record) => {
    const month = record.date.slice(0, 7)
    ;(groups[month] ||= []).push(record)
    return groups
  }, {})
}

export function calculateMonthlyStats(records = []) {
  const durations = records.map((item) => Number(item.workSeconds)).filter(Number.isFinite)
  const workDays = durations.length
  const totalSeconds = durations.reduce((sum, value) => sum + value, 0)
  return {
    workDays,
    totalSeconds,
    averageSeconds: workDays ? Math.round(totalSeconds / workDays / 60) * 60 : 0,
    maxSeconds: workDays ? Math.max(...durations) : 0,
    minSeconds: workDays ? Math.min(...durations) : 0,
  }
}

export function statDisplay(stats) {
  return {
    workDays: `${stats.workDays}天`,
    total: secondsToChinese(stats.totalSeconds),
    average: secondsToChinese(stats.averageSeconds),
    max: secondsToChinese(stats.maxSeconds),
    min: secondsToChinese(stats.minSeconds),
  }
}
