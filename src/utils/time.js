import dayjs from 'dayjs'

export function timeToSeconds(time) {
  if (!time || !/^\d{2}:\d{2}(:\d{2})?$/.test(time)) return null
  const [hours, minutes, seconds = 0] = time.split(':').map(Number)
  if (hours > 23 || minutes > 59 || seconds > 59) return null
  return hours * 3600 + minutes * 60 + seconds
}

export function normalizeTime(time, showSeconds = true) {
  if (!time) return ''
  const parts = time.split(':')
  const normalized = `${parts[0]}:${parts[1]}:${parts[2] || '00'}`
  return showSeconds ? normalized : normalized.slice(0, 5)
}

export function formatTimeDisplay(time, showSeconds = false, timeFormat = '24h') {
  const normalized = normalizeTime(time, true)
  if (!normalized) return ''
  if (timeFormat !== '12h') return normalizeTime(normalized, showSeconds)
  const [hour, minute, second] = normalized.split(':').map(Number)
  const period = hour < 12 ? '上午' : '下午'
  const displayHour = hour % 12 || 12
  return `${period} ${String(displayHour).padStart(2, '0')}:${String(minute).padStart(2, '0')}${showSeconds ? `:${String(second).padStart(2, '0')}` : ''}`
}

export function calculateWorkDuration(clockIn, clockOut, breakMinutes = 0, crossDay = false) {
  const start = timeToSeconds(clockIn)
  let end = timeToSeconds(clockOut)
  if (start === null || end === null) return null
  if (crossDay) end += 86400
  return end - start - Number(breakMinutes) * 60
}

export function isPossibleCrossDay(clockIn, clockOut) {
  const start = timeToSeconds(clockIn)
  const end = timeToSeconds(clockOut)
  return start !== null && end !== null && end < start
}

export function secondsToChinese(totalSeconds, options = {}) {
  if (!Number.isFinite(totalSeconds)) return '--'
  const rounded = options.roundToMinute ? Math.round(totalSeconds / 60) * 60 : Math.floor(totalSeconds)
  const safe = Math.max(0, rounded)
  const hours = Math.floor(safe / 3600)
  const minutes = Math.floor((safe % 3600) / 60)
  const seconds = safe % 60
  const parts = []
  if (hours) parts.push(`${hours}小时`)
  if (minutes) parts.push(`${minutes}分钟`)
  if (options.showSeconds && seconds) parts.push(`${seconds}秒`)
  return parts.join('') || (options.showSeconds ? '0秒' : '0分钟')
}

export function secondsToShort(totalSeconds) {
  const safe = Math.max(0, Math.round(totalSeconds / 60) * 60)
  const hours = Math.floor(safe / 3600)
  const minutes = Math.floor((safe % 3600) / 60)
  return `${hours}h${minutes ? `${minutes}m` : ''}`
}

export function breakToChinese(minutes) {
  const value = Math.max(0, Number(minutes) || 0)
  const hours = Math.floor(value / 60)
  const rest = value % 60
  if (hours && rest) return `${hours}小时${rest}分钟`
  if (hours) return `${hours}小时`
  return `${rest}分钟`
}

export const todayString = () => dayjs().format('YYYY-MM-DD')
export const currentMonthString = () => dayjs().format('YYYY-MM')
export const formatDate = (date, pattern = 'M月D日') => dayjs(date).format(pattern)
export const formatMonth = (month) => dayjs(`${month}-01`).format('YYYY年M月')
export const shiftMonth = (month, amount) => dayjs(`${month}-01`).add(amount, 'month').format('YYYY-MM')

export function alignDateToMonth(date, month) {
  if (!/^\d{4}-\d{2}$/.test(month)) return date
  const targetMonth = dayjs(`${month}-01`)
  const originalDay = /^\d{4}-\d{2}-\d{2}$/.test(date) ? Number(date.slice(8, 10)) : 1
  return targetMonth.date(Math.min(Math.max(originalDay, 1), targetMonth.daysInMonth())).format('YYYY-MM-DD')
}

export function formatWeekday(date) {
  return `星期${['日', '一', '二', '三', '四', '五', '六'][dayjs(date).day()]}`
}
