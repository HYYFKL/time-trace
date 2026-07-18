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

function validSeconds(record) {
  const seconds = Number(record?.workSeconds)
  return Number.isFinite(seconds) && seconds >= 0 ? seconds : 0
}

function daysInMonth(month) {
  const [year, monthNumber] = month.split('-').map(Number)
  return new Date(year, monthNumber, 0).getDate()
}

export function getMonthlyTrend(records = [], month) {
  if (!/^\d{4}-\d{2}$/.test(month || '')) return []
  const recordMap = new Map(
    records.filter((record) => record.date?.startsWith(`${month}-`)).map((record) => [record.date, record]),
  )
  return Array.from({ length: daysInMonth(month) }, (_, index) => {
    const day = index + 1
    const date = `${month}-${String(day).padStart(2, '0')}`
    const record = recordMap.get(date) || null
    const workSeconds = record ? validSeconds(record) : 0
    return {
      day,
      date,
      record,
      workSeconds,
      hours: record ? Number((workSeconds / 3600).toFixed(1)) : null,
    }
  })
}

export function getCalendarData(records = [], month) {
  if (!/^\d{4}-\d{2}$/.test(month || '')) return { leadingBlanks: 0, days: [] }
  const trend = getMonthlyTrend(records, month)
  const [year, monthNumber] = month.split('-').map(Number)
  return {
    leadingBlanks: new Date(year, monthNumber - 1, 1).getDay(),
    days: trend.map((day) => ({
      ...day,
      level: !day.record ? 'none' : day.workSeconds < 8 * 3600 ? 'light' : day.workSeconds < 10 * 3600 ? 'medium' : 'deep',
    })),
  }
}

export function getMonthlyStatistics(records = [], year) {
  const yearText = String(year)
  const months = Array.from({ length: 12 }, (_, index) => `${yearText}-${String(index + 1).padStart(2, '0')}`)
  const totals = new Map(months.map((month) => [month, { workDays: 0, totalSeconds: 0 }]))
  for (const record of records) {
    const month = record.date?.slice(0, 7)
    if (!totals.has(month)) continue
    const value = totals.get(month)
    value.workDays += 1
    value.totalSeconds += validSeconds(record)
  }
  return months.map((month) => ({ month, ...totals.get(month) }))
}

export function getLongestWorkDays(records = [], year, limit = 5) {
  const prefix = `${year}-`
  return records
    .filter((record) => record.date?.startsWith(prefix))
    .map((record) => ({ date: record.date, workSeconds: validSeconds(record), record }))
    .sort((a, b) => b.workSeconds - a.workSeconds || a.date.localeCompare(b.date))
    .slice(0, limit)
}

export function getYearStatistics(records = [], year) {
  const yearRecords = records.filter((record) => record.date?.startsWith(`${year}-`))
  const months = getMonthlyStatistics(yearRecords, year)
  const totalSeconds = months.reduce((sum, month) => sum + month.totalSeconds, 0)
  const workDays = yearRecords.length
  const busiestMonth = months.reduce(
    (busiest, month) => month.totalSeconds > (busiest?.totalSeconds || 0) ? month : busiest,
    null,
  )
  return {
    year: Number(year),
    workDays,
    totalSeconds,
    averageSeconds: workDays ? Math.round(totalSeconds / workDays / 60) * 60 : 0,
    months,
    longestWorkDays: getLongestWorkDays(yearRecords, year),
    busiestMonth: busiestMonth?.totalSeconds ? busiestMonth : null,
  }
}
