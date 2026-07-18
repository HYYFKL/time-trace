import test from 'node:test'
import assert from 'node:assert/strict'
import { alignDateToMonth, calculateWorkDuration, secondsToChinese } from '../src/utils/time.js'
import { calculateMonthlyStats, getCalendarData, getMonthlyTrend, getYearStatistics } from '../src/utils/statistics.js'
import { validateBackup } from '../src/utils/backup.js'
import { createAllWorkbook, createMonthWorkbook } from '../src/utils/excel.js'

const sampleRecord = {
  id: '2026-07-01', date: '2026-07-01', clockIn: '09:15:00', clockOut: '21:16:00',
  breakMinutes: 120, workSeconds: 36060, crossDay: false, remark: '测试',
  createdAt: '2026-07-01T00:00:00.000Z', updatedAt: '2026-07-01T00:00:00.000Z',
}

test('09:15 到 21:16 扣除 120 分钟为 10小时1分钟', () => {
  const result = calculateWorkDuration('09:15:00', '21:16:00', 120, false)
  assert.equal(result, 36060)
  assert.equal(secondsToChinese(result), '10小时1分钟')
})

test('18:00 到次日 02:00 扣除 60 分钟为 7小时', () => {
  const result = calculateWorkDuration('18:00:00', '02:00:00', 60, true)
  assert.equal(result, 25200)
  assert.equal(secondsToChinese(result), '7小时')
})

test('切换月份时保留日号，并将无效月底对齐到目标月最后一天', () => {
  assert.equal(alignDateToMonth('2026-07-18', '2026-08'), '2026-08-18')
  assert.equal(alignDateToMonth('2026-01-31', '2026-02'), '2026-02-28')
})

test('月度统计按总秒数计算并将平均值四舍五入到分钟', () => {
  const stats = calculateMonthlyStats([{ workSeconds: 36060 }, { workSeconds: 25200 }, { workSeconds: 37800 }])
  assert.deepEqual(stats, { workDays: 3, totalSeconds: 99060, averageSeconds: 33000, maxSeconds: 37800, minSeconds: 25200 })
})

test('单月与全部月份 Excel 包含明细和汇总工作表', () => {
  const monthly = createMonthWorkbook('2026-07', [sampleRecord])
  assert.deepEqual(monthly.SheetNames, ['2026年07月'])
  assert.equal(monthly.Sheets['2026年07月'].A2.v, '2026-07-01')
  assert.equal(monthly.Sheets['2026年07月'].H2.v, 601)
  const all = createAllWorkbook([sampleRecord])
  assert.deepEqual(all.SheetNames, ['全部汇总', '2026年07月'])
})

test('JSON 备份校验接受完整记录并拒绝缺失字段', () => {
  assert.equal(validateBackup({ app: 'TimeTrace', records: [sampleRecord] }).records.length, 1)
  assert.throws(() => validateBackup({ app: 'TimeTrace', records: [{ id: 'bad' }] }), /字段不完整/)
})

test('月度趋势与日历按真实月份生成并区分工作时长等级', () => {
  const records = [
    sampleRecord,
    { ...sampleRecord, id: '2026-07-02', date: '2026-07-02', workSeconds: 8 * 3600 },
    { ...sampleRecord, id: '2026-07-03', date: '2026-07-03', workSeconds: 10 * 3600 },
  ]
  const trend = getMonthlyTrend(records, '2026-07')
  assert.equal(trend.length, 31)
  assert.equal(trend[0].hours, 10)
  assert.equal(trend[3].hours, null)
  const calendar = getCalendarData(records, '2026-07')
  assert.equal(calendar.leadingBlanks, 3)
  assert.deepEqual(calendar.days.slice(0, 3).map((day) => day.level), ['deep', 'medium', 'deep'])
})

test('年度统计汇总12个月、最长工作日和最忙月份', () => {
  const records = [
    sampleRecord,
    { ...sampleRecord, id: '2026-07-02', date: '2026-07-02', workSeconds: 8 * 3600 },
    { ...sampleRecord, id: '2026-08-01', date: '2026-08-01', workSeconds: 12 * 3600 },
    { ...sampleRecord, id: '2025-12-01', date: '2025-12-01', workSeconds: 20 * 3600 },
  ]
  const statistics = getYearStatistics(records, 2026)
  assert.equal(statistics.months.length, 12)
  assert.equal(statistics.workDays, 3)
  assert.equal(statistics.totalSeconds, 108060)
  assert.equal(statistics.longestWorkDays[0].date, '2026-08-01')
  assert.equal(statistics.busiestMonth.month, '2026-07')
})
