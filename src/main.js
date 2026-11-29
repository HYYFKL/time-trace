import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import { useUserStore } from './stores/user'
import './style.css'
import 'virtual:pwa-register'

async function bootstrap() {
  const app = createApp(App)
  const pinia = createPinia()
  app.use(pinia)
  // 登录态与 OAuth 回调先处理完，再挂载应用，避免守卫在初始化完成前误判
  await useUserStore(pinia).init()
  app.use(router).mount('#app')
}

bootstrap()
