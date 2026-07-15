import * as XLSX from 'xlsx'
import { calculateMonthlyStats, groupRecordsByMonth } from './statistics.js'
import { breakToChinese, formatWeekday, secondsToChinese } from './time.js'

function safeSheetName(month, existing = new Set()) {
  let name = `${month.slice(0, 4)}年${month.slice(5)}月`.replace(/[\\/?*\[\]:]/g, '').slice(0, 31)
  let candidate = name || '工作记录'
  let index = 2
  while (existing.has(candidate)) candidate = `${name.slice(0, 28)}_${index++}`
  existing.add(candidate)
  return candidate
}

function monthSheet(records) {
  const rows = records.map((record) => ({
    日期: record.date,
    星期: formatWeekday(record.date),
    早打卡: record.clockIn,
    晚打卡: record.clockOut,
    是否跨天: record.crossDay ? '是' : '否',
    休息时长: breakToChinese(record.breakMinutes),
    工作时长: secondsToChinese(record.workSeconds, { showSeconds: true }),
    工作分钟数: Math.round(record.workSeconds / 60),
    备注: record.remark || '',
  }))
  const stats = calculateMonthlyStats(records)
  rows.push({}, { 日期: '月度汇总' },
    { 日期: '工作天数', 星期: `${stats.workDays}天` },
    { 日期: '累计工作时长', 星期: secondsToChinese(stats.totalSeconds) },
    { 日期: '平均工作时长', 星期: secondsToChinese(stats.averageSeconds) },
    { 日期: '最长工作时长', 星期: secondsToChinese(stats.maxSeconds) },
    { 日期: '最短工作时长', 星期: secondsToChinese(stats.minSeconds) })
  const sheet = XLSX.utils.json_to_sheet(rows)
  sheet['!cols'] = [{ wch: 14 }, { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 10 }, { wch: 14 }, { wch: 18 }, { wch: 14 }, { wch: 28 }]
  return sheet
}

export function createMonthWorkbook(month, records) {
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, monthSheet(records), safeSheetName(month))
  return workbook
}

export function exportMonthExcel(month, records) {
  const workbook = createMonthWorkbook(month, records)
  XLSX.writeFile(workbook, `${month.slice(0, 4)}年${month.slice(5)}月工作时长.xlsx`)
}

export function createAllWorkbook(records) {
  const workbook = XLSX.utils.book_new()
  const groups = groupRecordsByMonth(records)
  const months = Object.keys(groups).sort().reverse()
  const summaryRows = months.map((month) => {
    const stats = calculateMonthlyStats(groups[month])
    return {
      年月: month, 工作天数: stats.workDays,
      累计工作时长: secondsToChinese(stats.totalSeconds),
      平均工作时长: secondsToChinese(stats.averageSeconds),
      最长工作时长: secondsToChinese(stats.maxSeconds),
      最短工作时长: secondsToChinese(stats.minSeconds),
    }
  })
  const summary = XLSX.utils.json_to_sheet(summaryRows.length ? summaryRows : [{ 提示: '暂无工作记录' }])
  summary['!cols'] = Array(6).fill({ wch: 18 })
  XLSX.utils.book_append_sheet(workbook, summary, '全部汇总')
  const names = new Set(['全部汇总'])
  months.forEach((month) => XLSX.utils.book_append_sheet(workbook, monthSheet(groups[month]), safeSheetName(month, names)))
  return workbook
}

export function exportAllExcel(records) {
  const workbook = createAllWorkbook(records)
  XLSX.writeFile(workbook, '工作时长汇总.xlsx')
}
