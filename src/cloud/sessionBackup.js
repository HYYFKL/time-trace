import { openDB } from 'idb'
import { publicConfig } from './config'

// SDK 把登录态存在 localStorage 的这个 key 下
const SESSION_KEY = `workbuddy-cloud.session.${publicConfig.publishableKey}`

// 部分手机浏览器把「桌面图标」当作独立环境，每次打开都会清空 localStorage，
// 但 IndexedDB 相对持久。登录成功后把 session 备份到 IndexedDB，
// 启动时若 localStorage 为空则恢复，避免桌面图标每次都要重新登录。
const dbPromise = openDB('time-trace-auth-db', 1, {
  upgrade(db) {
    if (!db.objectStoreNames.contains('session')) db.createObjectStore('session')
  },
})

/** 把当前 SDK 登录态备份到 IndexedDB */
export async function backupSession() {
  try {
    const value = localStorage.getItem(SESSION_KEY)
    if (!value) return
    const db = await dbPromise
    await db.put('session', value, 'backup')
  } catch (error) {
    console.warn('备份登录态失败', error)
  }
}

/** localStorage 为空时，从 IndexedDB 恢复登录态。返回是否恢复成功 */
export async function restoreSession() {
  try {
    if (localStorage.getItem(SESSION_KEY)) return false
    const db = await dbPromise
    const value = await db.get('session', 'backup')
    if (!value) return false
    localStorage.setItem(SESSION_KEY, value)
    return true
  } catch (error) {
    console.warn('恢复登录态失败', error)
    return false
  }
}

/** 退出登录时清除备份 */
export async function clearSessionBackup() {
  try {
    const db = await dbPromise
    await db.delete('session', 'backup')
  } catch (error) {
    console.warn('清除登录态备份失败', error)
  }
}
