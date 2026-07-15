import dayjs from 'dayjs'

export function downloadBlob(content, filename, type) {
  const blob = content instanceof Blob ? content : new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function exportJsonBackup(records, settings) {
  const payload = { app: 'TimeTrace', version: 1, exportedAt: new Date().toISOString(), records, settings }
  downloadBlob(JSON.stringify(payload, null, 2), `TimeTrace_Backup_${dayjs().format('YYYY-MM-DD')}.json`, 'application/json')
}

export function validateBackup(data) {
  if (!data || data.app !== 'TimeTrace' || !Array.isArray(data.records)) throw new Error('不是有效的时迹备份文件')
  const datePattern = /^\d{4}-\d{2}-\d{2}$/
  const timePattern = /^\d{2}:\d{2}:\d{2}$/
  data.records.forEach((record, index) => {
    const valid = record && datePattern.test(record.date) && record.id === record.date
      && timePattern.test(record.clockIn) && timePattern.test(record.clockOut)
      && Number.isFinite(record.breakMinutes) && record.breakMinutes >= 0
      && Number.isFinite(record.workSeconds) && record.workSeconds >= 0
    if (!valid) throw new Error(`第 ${index + 1} 条记录字段不完整或格式错误`)
  })
  return data
}

export async function readBackupFile(file) {
  try {
    return validateBackup(JSON.parse(await file.text()))
  } catch (error) {
    if (error instanceof SyntaxError) throw new Error('JSON 格式错误，无法解析文件')
    throw error
  }
}
