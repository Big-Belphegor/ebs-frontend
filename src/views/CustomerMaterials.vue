<template>
  <div>
    <el-card>
      <template #header>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span>客户物料</span>
          <div>
            <el-select v-model="customerId" placeholder="筛选甲方" clearable style="width:180px;margin-right:10px" @change="load">
              <el-option v-for="c in customers" :key="c.id" :label="c.name" :value="c.id" />
            </el-select>
            <el-button type="primary" size="small" @click="openDialog()">新增</el-button>
          </div>
        </div>
      </template>
      <el-table :data="list" stripe>
        <el-table-column prop="code" label="客户物料编码" />
        <el-table-column prop="name" label="名称" />
        <el-table-column prop="spec" label="规格" />
        <el-table-column prop="unit" label="单位" />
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
      <el-form :model="form" label-width="100px">
        <el-form-item label="甲方"><el-select v-model="form.customer_id"><el-option v-for="c in customers" :key="c.id" :label="c.name" :value="c.id" /></el-select></el-form-item>
        <el-form-item label="物料编码"><el-input v-model="form.code" /></el-form-item>
        <el-form-item label="名称"><el-input v-model="form.name" /></el-form-item>
        <el-form-item label="规格"><el-input v-model="form.spec" /></el-form-item>
        <el-form-item label="单位"><el-input v-model="form.unit" /></el-form-item>
      </el-form>
      <template #footer><el-button @click="dialog=false">取消</el-button><el-button type="primary" @click="save">确定</el-button></template>
    </el-dialog>
  </div>
</template>
<script setup>
import { ref, onMounted } from 'vue'
import api, { fmtTime } from '../api'
const list = ref([]), customers = ref([]), customerId = ref(null)
const dialog = ref(false), editId = ref(null), form = ref({})
const load = async () => {
  const params = customerId.value ? { customer_id: customerId.value } : {}
  const r = await api.get('/materials/customer', { params }); list.value = r.data || []
}
const loadCustomers = async () => { const r = await api.get('/basic/customers'); customers.value = r.data || [] }
const openDialog = (row) => { editId.value = row?.id || null; form.value = row ? {...row} : { customer_id: customerId.value || undefined }; dialog.value = true }
const save = async () => {
  if (editId.value) await api.put(`/materials/customer/${editId.value}`, form.value)
  else await api.post('/materials/customer', form.value)
  dialog.value=false; load()
}
const remove = async (row) => { await api.delete(`/materials/customer/${row.id}`); load() }
onMounted(() => { loadCustomers(); load() })
</script>
