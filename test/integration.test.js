import 'fake-indexeddb/auto'
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import * as XLSX from 'xlsx'
import { validateBackup } from '../src/utils/backup.js'
import { createAllWorkbook, createMonthWorkbook } from '../src/utils/excel.js'

const { recordsDb, settingsDb } = await import('../src/db/index.js')

const recordA = {
  id: '2026-07-01', date: '2026-07-01', clockIn: '09:15:00', clockOut: '21:16:00',
  breakMinutes: 120, workSeconds: 36060, crossDay: false, remark: '正常班',
  createdAt: '2026-07-01T00:00:00.000Z', updatedAt: '2026-07-01T12:00:00.000Z',
}

const recordB = {
  id: '2026-06-30', date: '2026-06-30', clockIn: '18:00:00', clockOut: '02:00:00',
  breakMinutes: 60, workSeconds: 25200, crossDay: true, remark: '跨天班',
  createdAt: '2026-06-30T00:00:00.000Z', updatedAt: '2026-06-30T12:00:00.000Z',
}

test('IndexedDB 封装实际完成新增、读取、覆盖和清空', async () => {
  await recordsDb.clear()
  await recordsDb.put(recordA)
  assert.deepEqual(await recordsDb.get(recordA.id), recordA)
  assert.equal((await recordsDb.getAll()).length, 1)

  // 用第二个数据库连接读取，模拟页面刷新后重新连接 IndexedDB。
  const secondConnection = await new Promise((resolve, reject) => {
    const request = indexedDB.open('time-trace-db', 1)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
  const persistedRecord = await new Promise((resolve, reject) => {
    const request = secondConnection.transaction('records').objectStore('records').get(recordA.id)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
  secondConnection.close()
  assert.equal(persistedRecord.workSeconds, 36060)

  const overwritten = { ...recordA, remark: '已覆盖', workSeconds: 36600 }
  await recordsDb.put(overwritten)
  assert.equal((await recordsDb.getAll()).length, 1)
  assert.equal((await recordsDb.get(recordA.id)).remark, '已覆盖')

  await recordsDb.clear()
  assert.deepEqual(await recordsDb.getAll(), [])
})

test('JSON 备份经过序列化、校验后可覆盖式恢复到 IndexedDB', async () => {
  await recordsDb.clear()
  const json = JSON.stringify({ app: 'TimeTrace', version: 1, records: [recordA, recordB] })
  await recordsDb.put(recordA)
  await recordsDb.put(recordB)
  await recordsDb.clear()
  assert.equal((await recordsDb.getAll()).length, 0)

  const restored = validateBackup(JSON.parse(json))
  await recordsDb.putMany(restored.records)

  const records = await recordsDb.getAll()
  assert.equal(records.length, 2)
  assert.equal((await recordsDb.get(recordA.id)).remark, '正常班')
  assert.equal((await recordsDb.get(recordB.id)).crossDay, true)

  await recordsDb.putMany([{ ...recordA, remark: '恢复时覆盖' }])
  assert.equal((await recordsDb.get(recordA.id)).remark, '恢复时覆盖')

  await settingsDb.put({ defaultBreakMinutes: 90, showSeconds: true })
  const settings = await settingsDb.get()
  assert.equal(settings.defaultBreakMinutes, 90)
  assert.equal(settings.showSeconds, true)
})

test('Excel 文件实际写入磁盘后可重新读取明细与汇总', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'timetrace-xlsx-'))
  try {
    const monthPath = join(directory, '2026年07月工作时长.xlsx')
    XLSX.writeFile(createMonthWorkbook('2026-07', [recordA]), monthPath)
    const monthBook = XLSX.read(await readFile(monthPath), { type: 'buffer' })
    assert.deepEqual(monthBook.SheetNames, ['2026年07月'])
    const monthRows = XLSX.utils.sheet_to_json(monthBook.Sheets['2026年07月'], { header: 1 })
    assert.deepEqual(monthRows[0].slice(0, 9), ['日期', '星期', '早打卡', '晚打卡', '是否跨天', '休息时长', '工作时长', '工作分钟数', '备注'])
    assert.equal(monthRows[1][0], '2026-07-01')
    assert.equal(monthRows[1][7], 601)
    assert.ok(monthRows.flat().includes('月度汇总'))

    const allPath = join(directory, '工作时长汇总.xlsx')
    XLSX.writeFile(createAllWorkbook([recordA, recordB]), allPath)
    const allBook = XLSX.read(await readFile(allPath), { type: 'buffer' })
    assert.deepEqual(allBook.SheetNames, ['全部汇总', '2026年07月', '2026年06月'])
    const summaryRows = XLSX.utils.sheet_to_json(allBook.Sheets['全部汇总'])
    assert.equal(summaryRows.length, 2)
    assert.equal(summaryRows[0].工作天数, 1)
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})
