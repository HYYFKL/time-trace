import test from 'node:test'
import assert from 'node:assert/strict'
import { calculateWorkDuration, secondsToChinese } from '../src/utils/time.js'
import { calculateMonthlyStats } from '../src/utils/statistics.js'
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
