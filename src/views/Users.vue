<template>
  <div>
    <el-card>
      <template #header>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span>用户权限</span><el-button type="primary" size="small" @click="openDialog()">新增用户</el-button>
        </div>
      </template>
      <el-table :data="list" stripe>
        <el-table-column prop="username" label="账号" />
        <el-table-column prop="real_name" label="姓名" />
        <el-table-column prop="role" label="角色" />
        <el-table-column prop="status" label="状态" />
      </el-table>
    </el-card>
    <el-dialog v-model="dialog" title="新增用户" width="500px">
      <el-form :model="form" label-width="90px">
        <el-form-item label="账号"><el-input v-model="form.username" /></el-form-item>
        <el-form-item label="密码"><el-input v-model="form.password" type="password" /></el-form-item>
        <el-form-item label="姓名"><el-input v-model="form.real_name" /></el-form-item>
        <el-form-item label="角色">
          <el-select v-model="form.role">
            <el-option label="管理员" value="admin" /><el-option label="仓储" value="warehouse" />
            <el-option label="加工" value="processor" /><el-option label="查看" value="viewer" />
          </el-select>
        </el-form-item>
        <el-form-item label="可见项目"><el-select v-model="form.project_ids" multiple><el-option v-for="p in projects" :key="p.id" :label="p.name" :value="p.id" /></el-select></el-form-item>
      </el-form>
      <template #footer><el-button @click="dialog=false">取消</el-button><el-button type="primary" @click="save">确定</el-button></template>
    </el-dialog>
  </div>
</template>
<script setup>
import { ref, onMounted } from 'vue'
import api from '../api'
const list = ref([]), projects = ref([]), dialog = ref(false), form = ref({})
const load = async () => { const r = await api.get('/auth/users'); list.value = r.data || [] }
const openDialog = () => { form.value = { role:'viewer', project_ids:[] }; dialog.value=true }
const save = async () => { await api.post('/auth/users', form.value); dialog.value=false; load() }
onMounted(async () => { const r = await api.get('/basic/projects', { params: { status: 1 } }); projects.value=r.data||[]; load() })
</script>
