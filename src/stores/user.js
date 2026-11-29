import { defineStore } from 'pinia'
import { cloud } from '../cloud'
import { backupSession, clearSessionBackup } from '../cloud/sessionBackup'

export const useUserStore = defineStore('user', {
  state: () => ({
    user: null,
    ready: false,
    busy: false,
    error: '',
    phone: '',
    verificationId: '',
    isExistingUser: false,
    codeSent: false,
    countdown: 0,
  }),
  getters: {
    isLoggedIn: (state) => Boolean(state.user),
    displayName(state) {
      if (!state.user) return ''
      return state.user.name || state.user.phone || state.user.email || '已登录用户'
    },
  },
  actions: {
    async init() {
      try {
        const { data: session, error } = await cloud.auth.getSession()
        if (!error && session) this.user = session.user || null
        cloud.auth.onAuthStateChange((_event, session) => {
          this.user = session?.user || null
          // 登录后/token 刷新后同步备份，保证桌面图标恢复时拿到最新凭证
          if (session) backupSession()
          else clearSessionBackup()
        })
      } catch (error) {
        this.error = error?.message || '初始化登录状态失败'
      } finally {
        this.ready = true
      }
    },
    setPhone(value) {
      this.phone = value
      this.error = ''
    },
    async sendPhoneCode() {
      this.error = ''
      if (!/^1\d{10}$/.test(this.phone)) {
        this.error = '请输入正确的 11 位手机号'
        return false
      }
      this.busy = true
      try {
        const sent = await cloud.auth.sendOtp({ phone: this.phone })
        if (sent.error) {
          this.error = sent.error.message || '验证码发送失败，请稍后重试'
          return false
        }
        this.verificationId = sent.data.verificationId
        this.isExistingUser = sent.data.isExistingUser
        this.codeSent = true
        this.startCountdown()
        return true
      } catch (error) {
        this.error = error?.message || '验证码发送失败，请稍后重试'
        return false
      } finally {
        this.busy = false
      }
    },
    startCountdown() {
      this.countdown = 60
      const timer = window.setInterval(() => {
        this.countdown -= 1
        if (this.countdown <= 0) window.clearInterval(timer)
      }, 1000)
    },
    async submitPhoneCode(code) {
      this.error = ''
      if (!this.codeSent || !this.verificationId) {
        this.error = '请先获取验证码'
        return false
      }
      this.busy = true
      try {
        const completed = await cloud.auth.verifyOtp({
          phone: this.phone,
          verificationId: this.verificationId,
          isExistingUser: this.isExistingUser,
          token: code,
        })
        if (completed.error) {
          this.error = completed.error.message || '验证码错误，请重试'
          return false
        }
        this.user = completed.data.user || null
        this.codeSent = false
        this.verificationId = ''
        if (this.user) await backupSession()
        return Boolean(this.user)
      } catch (error) {
        this.error = error?.message || '登录失败，请重试'
        return false
      } finally {
        this.busy = false
      }
    },
    async logout() {
      const { error } = await cloud.auth.signOut()
      if (!error) {
        this.user = null
        await clearSessionBackup()
      }
      return !error
    },
    async requireSession() {
      if (this.user) return true
      const { data: session } = await cloud.auth.getSession()
      if (session) {
        this.user = session.user || null
        return true
      }
      return false
    },
  },
})
