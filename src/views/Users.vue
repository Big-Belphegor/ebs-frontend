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
        <el-table-column label="角色">
          <template #default="{ row }">{{ roleLabel(row.role) }}</template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'" size="small">{{ row.status === 1 ? '启用' : '停用' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="创建时间" width="170">
          <template #default="{ row }">{{ fmtTime(row.created_at) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="180">
          <template #default="{ row }">
            <el-button size="small" @click="openDialog(row)">编辑</el-button>
            <el-button size="small" type="danger" :disabled="row.role === 'admin'" @click="remove(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
    <el-dialog v-model="dialog" :title="editingId ? '编辑用户' : '新增用户'" width="480px">
      <el-form :model="form" label-width="90px">
        <el-form-item label="账号"><el-input v-model="form.username" /></el-form-item>
        <el-form-item label="密码">
          <el-input v-model="form.password" type="password" :placeholder="editingId ? '留空表示不修改密码' : '请输入密码'" />
        </el-form-item>
        <el-form-item label="姓名"><el-input v-model="form.real_name" /></el-form-item>
        <el-form-item label="角色">
          <el-select v-model="form.role" style="width:100%">
            <el-option v-for="o in ROLE_OPTIONS" :key="o.value" :label="o.label" :value="o.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="form.status" style="width:100%">
            <el-option label="启用" :value="1" /><el-option label="停用" :value="0" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer><el-button @click="dialog=false">取消</el-button><el-button type="primary" @click="save">确定</el-button></template>
    </el-dialog>
  </div>
</template>
<script setup>
import { ref, onMounted } from 'vue'
import { ElMessageBox } from 'element-plus'
import api, { fmtTime } from '../api'
import { ROLE_OPTIONS, ROLE_LABELS } from '../utils/permission'
const list = ref([]), dialog = ref(false), form = ref({}), editingId = ref(null)
const roleLabel = (r) => ROLE_LABELS[r] || r
const load = async () => { const r = await api.get('/auth/users'); list.value = r.data || [] }
const openDialog = (row) => {
  editingId.value = row?.id || null
  form.value = row
    ? { username: row.username, password: '', real_name: row.real_name, role: row.role, status: row.status }
    : { username: '', password: '', real_name: '', role: 'viewer', status: 1 }
  dialog.value = true
}
const save = async () => {
  if (editingId.value) await api.put(`/auth/users/${editingId.value}`, form.value)
  else await api.post('/auth/users', form.value)
  dialog.value = false
  load()
}
const remove = async (row) => {
  try {
    await ElMessageBox.confirm(`确认删除用户「${row.real_name || row.username}」？删除后该账号将无法登录。`, '删除确认', { type: 'warning' })
    await api.delete(`/auth/users/${row.id}`)
    load()
  } catch (e) { /* 用户取消或请求失败，响应拦截器已提示 */ }
}
onMounted(load)
</script>
