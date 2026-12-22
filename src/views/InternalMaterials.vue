<template>
  <div>
    <el-card>
      <template #header>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span>内部物料</span><el-button type="primary" size="small" @click="openDialog()">新增</el-button>
        </div>
      </template>
      <el-table :data="list" stripe>
        <el-table-column prop="code" label="内码" />
        <el-table-column prop="name" label="名称" />
        <el-table-column prop="category" label="类别" />
        <el-table-column prop="spec" label="规格" />
        <el-table-column prop="unit" label="单位" />
        <el-table-column prop="price_base" label="报价基准价" />
        <el-table-column label="创建时间" width="170"><template #default="{ row }">{{ fmtTime(row.created_at) }}</template></el-table-column>
        <el-table-column label="修改时间" width="170"><template #default="{ row }">{{ fmtTime(row.updated_at) }}</template></el-table-column>
        <el-table-column label="操作" width="160">
          <template #default="{ row }">
            <el-button size="small" @click="openDialog(row)">编辑</el-button>
            <el-button size="small" type="danger" @click="remove(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
    <el-dialog v-model="dialog" :title="editId ? '编辑' : '新增'" width="500px">
      <el-form :model="form" label-width="110px">
        <el-form-item label="内部编码"><el-input v-model="form.code" /></el-form-item>
        <el-form-item label="名称"><el-input v-model="form.name" /></el-form-item>
        <el-form-item label="类别"><el-input v-model="form.category" /></el-form-item>
        <el-form-item label="规格"><el-input v-model="form.spec" /></el-form-item>
        <el-form-item label="单位"><el-input v-model="form.unit" /></el-form-item>
        <el-form-item label="报价基准价"><el-input-number v-model="form.price_base" :min="0" :precision="2" /></el-form-item>
      </el-form>
      <template #footer><el-button @click="dialog=false">取消</el-button><el-button type="primary" @click="save">确定</el-button></template>
    </el-dialog>
  </div>
</template>
<script setup>
import { ref, onMounted } from 'vue'
import api, { fmtTime } from '../api'
const list = ref([]), dialog = ref(false), editId = ref(null), form = ref({})
const load = async () => { const r = await api.get('/materials/internal'); list.value = r.data || [] }
const openDialog = (row) => { editId.value = row?.id || null; form.value = row ? {...row} : {}; dialog.value = true }
const save = async () => {
  if (editId.value) await api.put(`/materials/internal/${editId.value}`, form.value)
  else await api.post('/materials/internal', form.value)
  dialog.value=false; load()
}
const remove = async (row) => { await api.delete(`/materials/internal/${row.id}`); load() }
onMounted(load)
</script>
