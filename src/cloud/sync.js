import { cloud } from './index'
import { useUserStore } from '../stores/user'
import { recordsDb, settingsDb } from '../db'
import { DEFAULT_SETTINGS } from '../stores/settings'

export const SYNC_STATE_KEY = 'timetrace-sync-state'
const DELETE_QUEUE_KEY = 'timetrace-delete-queue'

function readDeleteQueue() {
  try {
    const raw = window.localStorage.getItem(DELETE_QUEUE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch { return [] }
}

function writeDeleteQueue(ids) {
  try { window.localStorage.setItem(DELETE_QUEUE_KEY, JSON.stringify(ids)) } catch { /* 忽略 */ }
}

export function queueDelete(id) {
  const ids = readDeleteQueue()
  if (!ids.includes(id)) ids.push(id)
  writeDeleteQueue(ids)
}

export async function flushDeletes() {
  const ids = readDeleteQueue()
  if (!ids.length || !(await ensureSession())) return { pushed: 0, error: null }
  const result = await pushDeletes(ids)
  if (!result.error) writeDeleteQueue([])
  return result
}

function toRow(record) {
  return {
    record_date: record.date,
    clock_in: record.clockIn,
    clock_out: record.clockOut,
    break_minutes: record.breakMinutes,
    work_seconds: record.workSeconds,
    cross_day: Boolean(record.crossDay),
    remark: record.remark || '',
    created_at: record.createdAt || record.date,
    updated_at: record.updatedAt || record.createdAt || record.date,
    deleted: false,
  }
}

function fromRow(row) {
  return {
    id: row.record_date,
    date: row.record_date,
    clockIn: row.clock_in,
    clockOut: row.clock_out,
    breakMinutes: row.break_minutes,
    workSeconds: row.work_seconds,
    crossDay: Boolean(row.cross_day),
    remark: row.remark || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function readLocalSyncTime() {
  try { return window.localStorage.getItem(SYNC_STATE_KEY) || '' } catch { return '' }
}

function writeLocalSyncTime(value) {
  try { window.localStorage.setItem(SYNC_STATE_KEY, value) } catch { /* 隐私模式下忽略 */ }
}

async function ensureSession() {
  const user = useUserStore()
  return user.requireSession()
}

export async function pullRecords() {
  if (!(await ensureSession())) return { applied: 0, error: '请先登录' }
  const { data, error } = await cloud.database.from('records').select('*').is('deleted', false)
  if (error) return { applied: 0, error: error.message || '拉取记录失败' }

  const local = await recordsDb.getAll()
  const localMap = new Map(local.map((r) => [r.id, r]))
  let applied = 0

  for (const row of data || []) {
    const incoming = fromRow(row)
    const existing = localMap.get(incoming.id)
    if (!existing || incoming.updatedAt > existing.updatedAt) {
      await recordsDb.put(incoming)
      applied += 1
    }
  }
  return { applied, error: null }
}

export async function pushRecords() {
  if (!(await ensureSession())) return { pushed: 0, error: '请先登录' }
  const local = await recordsDb.getAll()
  if (local.length === 0) return { pushed: 0, error: null }

  const { data: remoteRows, error: readError } = await cloud.database
    .from('records').select('record_date, updated_at').is('deleted', false)
  if (readError) return { pushed: 0, error: readError.message || '读取云端记录失败' }

  const remoteMap = new Map((remoteRows || []).map((r) => [r.record_date, r.updated_at]))
  const toPush = local.filter((r) => {
    const remoteUpdated = remoteMap.get(r.date)
    return !remoteUpdated || (r.updatedAt || '') > remoteUpdated
  })
  if (toPush.length === 0) return { pushed: 0, error: null }

  const { error } = await cloud.database.from('records').upsert(toPush.map(toRow), { onConflict: 'owner_id,record_date' })
  if (error) return { pushed: 0, error: error.message || '上传记录失败' }
  return { pushed: toPush.length, error: null }
}

export async function pushDeletes(ids) {
  if (!ids.length || !(await ensureSession())) return { pushed: 0, error: null }
  const now = new Date().toISOString()
  const rows = ids.map((id) => ({
    record_date: id,
    clock_in: '00:00:00',
    clock_out: '00:00:00',
    break_minutes: 0,
    work_seconds: 0,
    cross_day: false,
    remark: '',
    created_at: now,
    updated_at: now,
    deleted: true,
  }))
  const { error } = await cloud.database.from('records').upsert(rows, { onConflict: 'owner_id,record_date' })
  if (error) return { pushed: 0, error: error.message || '同步删除失败' }
  return { pushed: rows.length, error: null }
}

export async function pullSettings() {
  if (!(await ensureSession())) return { applied: false, error: '请先登录' }
  const { data, error } = await cloud.database.from('settings').select('data, updated_at').maybeSingle()
  if (error) return { applied: false, error: error.message || '拉取设置失败' }
  if (!data) return { applied: false, error: null }
  const local = await settingsDb.get()
  const localUpdated = local?.updatedAt || ''
  if (data.updated_at > localUpdated) {
    await settingsDb.put({ ...DEFAULT_SETTINGS, ...data.data, updatedAt: data.updated_at })
    return { applied: true, error: null }
  }
  return { applied: false, error: null }
}

export async function pushSettings(settings) {
  if (!(await ensureSession())) return { pushed: false, error: '请先登录' }
  const updatedAt = settings.updatedAt || new Date().toISOString()
  const { data: remote, error: readError } = await cloud.database.from('settings').select('id, updated_at').maybeSingle()
  if (readError) return { pushed: false, error: readError.message || '读取云端设置失败' }
  if (remote && remote.updated_at > updatedAt) return { pushed: false, error: null }

  const payload = { data: { ...settings }, updated_at: updatedAt }
  const { error } = remote
    ? await cloud.database.from('settings').update({ data: payload.data, updated_at: updatedAt }).eq('id', remote.id)
    : await cloud.database.from('settings').insert({ data: payload.data, updated_at: updatedAt })
  if (error) return { pushed: false, error: error.message || '上传设置失败' }
  return { pushed: true, error: null }
}

export async function syncAll() {
  if (!(await ensureSession())) return { ok: false, error: '请先登录后再同步' }
  const results = { records: 0, settings: false, error: null }

  const pulledSettings = await pullSettings()
  if (pulledSettings.error) results.error = pulledSettings.error
  results.settings = pulledSettings.applied

  const pulled = await pullRecords()
  if (pulled.error) results.error = results.error || pulled.error
  results.records += pulled.applied

  const pushed = await pushRecords()
  if (pushed.error) results.error = results.error || pushed.error

  const deleted = await flushDeletes()
  if (deleted.error) results.error = results.error || deleted.error

  if (!results.error) writeLocalSyncTime(new Date().toISOString())
  return { ok: !results.error, ...results }
}

export function getLastSyncTime() {
  return readLocalSyncTime()
}
