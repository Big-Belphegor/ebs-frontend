import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import App from './App.vue'
import router from './router'
import api from './api'

const app = createApp(App)
app.use(ElementPlus, { locale: zhCn })
app.use(router)

// 启动时同步当前用户信息，确保角色变更后菜单权限及时生效
async function bootstrap() {
  if (localStorage.getItem('ebs_token')) {
    try {
      const res = await api.get('/auth/me')
      if (res?.data) localStorage.setItem('ebs_user', JSON.stringify(res.data))
    } catch (e) { /* 401 由响应拦截器处理 */ }
  }
  app.mount('#app')
}
bootstrap()
