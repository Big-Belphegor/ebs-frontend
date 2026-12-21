<template>
  <div>
    <el-card>
      <template #header>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span>{{ title }}</span>
          <el-button type="primary" size="small" @click="openDialog()">新增</el-button>
        </div>
      </template>
      <el-table :data="list" stripe v-loading="loading">
        <el-table-column v-for="c in columns" :key="c.prop" :prop="c.prop" :label="c.label" />
        <el-table-column label="操作" width="160">
          <template #default="{ row }">
            <el-button size="small" @click="openDialog(row)">编辑</el-button>
            <el-button size="small" type="danger" @click="remove(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
    <el-dialog v-model="dialog" :title="editId ? '编辑' + title : '新增' + title" width="500px">
      <el-form :model="form" label-width="90px">
        <el-form-item v-for="c in columns" :key="c.prop" :label="c.label">
          <el-input v-model="form[c.prop]" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialog=false">取消</el-button>
        <el-button type="primary" @click="save">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>
<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import api from '../api'
const route = useRoute()
const resource = computed(() => route.meta.resource)
const config = {
  projects: { title: '项目', path: '/basic/projects', columns: [{prop:'name',label:'项目名称'},{prop:'code',label:'项目编码'},{prop:'description',label:'描述'},{prop:'status',label:'状态'}] },
  customers: { title: '甲方', path: '/basic/customers', columns: [{prop:'name',label:'甲方名称'},{prop:'code',label:'编码'},{prop:'contact',label:'联系人'},{prop:'phone',label:'电话'}] },
}
const cfg = computed(() => config[resource.value])
const title = computed(() => cfg.value?.title || '')
const columns = computed(() => cfg.value?.columns || [])
const list = ref([])
const loading = ref(false)
const dialog = ref(false)
const editId = ref(null)
const form = ref({})
const load = async () => { loading.value=true; try { const r = await api.get(cfg.value.path); list.value=r.data||[] } finally { loading.value=false } }
const openDialog = (row) => { editId.value = row?.id || null; form.value = row ? {...row} : {}; dialog.value=true }
const save = async () => {
  const data = { ...form.value }
  if (data.status !== undefined) data.status = Number(data.status) || 1
  if (editId.value) await api.put(`${cfg.value.path}/${editId.value}`, data)
  else await api.post(cfg.value.path, data)
  dialog.value=false; load()
}
const remove = async (row) => { await api.delete(`${cfg.value.path}/${row.id}`); load() }
onMounted(load)
</script>
