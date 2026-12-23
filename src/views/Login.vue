<template>
  <div class="login-wrap">
    <el-card class="login-card">
      <h2 style="text-align:center;margin-bottom:24px">EBS 管理系统</h2>
      <el-form :model="form" @keyup.enter="login">
        <el-form-item label="账号"><el-input v-model="form.username" placeholder="请输入账号" /></el-form-item>
        <el-form-item label="密码"><el-input v-model="form.password" type="password" placeholder="请输入密码" /></el-form-item>
        <el-button type="primary" style="width:100%" @click="login" :loading="loading">登录</el-button>
      </el-form>
      <p style="text-align:center;color:#999;font-size:12px;margin-top:16px">默认账号 admin / admin123</p>
    </el-card>
  </div>
</template>
<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import api from '../api'
import { homePath } from '../utils/permission'
const router = useRouter()
const form = ref({ username: '', password: '' })
const loading = ref(false)
const login = async () => {
  loading.value = true
  try {
    const res = await api.post('/auth/login', form.value)
    localStorage.setItem('ebs_token', res.access_token)
    localStorage.setItem('ebs_user', JSON.stringify(res.user))
    router.replace(homePath(res.user?.role))
  } catch {
    // 拦截器已提示错误，保持在当前登录页
  } finally { loading.value = false }
}
</script>
<style scoped>
.login-wrap { height:100vh;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#1e3c72,#2a5298); }
.login-card { width:400px;padding:20px; }
</style>
