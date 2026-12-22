<template>
  <div>
    <el-card>
      <template #header>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span>物料映射（客户物料 → 内部物料）</span><el-button type="primary" size="small" @click="openDialog()">新增映射</el-button>
        </div>
      </template>
      <el-table :data="list" stripe>
        <el-table-column prop="customer_material_id" label="客户物料名称">
          <template #default="{ row }">{{ customerMaterialName(row.customer_material_id) }}</template>
        </el-table-column>
        <el-table-column prop="internal_material_id" label="内部物料名称">
          <template #default="{ row }">{{ internalMaterialName(row.internal_material_id) }}</template>
        </el-table-column>
        <el-table-column prop="coefficient" label="换算系数" />
        <el-table-column prop="mapping_type" label="映射类型" />
        <el-table-column prop="group_key" label="分组键(多对一)" />
        <el-table-column label="创建时间" width="170"><template #default="{ row }">{{ fmtTime(row.created_at) }}</template></el-table-column>
        <el-table-column label="修改时间" width="170"><template #default="{ row }">{{ fmtTime(row.updated_at) }}</template></el-table-column>
        <el-table-column label="操作" width="100">
          <template #default="{ row }"><el-button size="small" type="danger" @click="remove(row)">删除</el-button></template>
        </el-table-column>
      </el-table>
    </el-card>
    <el-dialog v-model="dialog" title="新增映射" width="550px">
      <el-form :model="form" label-width="120px">
        <el-form-item label="客户物料"><el-select v-model="form.customer_material_id" filterable><el-option v-for="m in cms" :key="m.id" :label="m.code+' '+m.name" :value="m.id" /></el-select></el-form-item>
        <el-form-item label="内部物料"><el-select v-model="form.internal_material_id" filterable><el-option v-for="m in ims" :key="m.id" :label="m.code+' '+m.name" :value="m.id" /></el-select></el-form-item>
        <el-form-item label="换算系数"><el-input-number v-model="form.coefficient" :min="0" :precision="4" :step="0.1" /></el-form-item>
        <el-form-item label="映射类型"><el-select v-model="form.mapping_type"><el-option label="一对一" value="one2one" /><el-option label="多对一" value="many2one" /></el-select></el-form-item>
        <el-form-item label="分组键"><el-input v-model="form.group_key" placeholder="多对一时必填" /></el-form-item>
      </el-form>
      <template #footer><el-button @click="dialog=false">取消</el-button><el-button type="primary" @click="save">确定</el-button></template>
    </el-dialog>
  </div>
</template>
<script setup>
import { ref, onMounted } from 'vue'
import api, { fmtTime } from '../api'
const list = ref([]), cms = ref([]), ims = ref([]), dialog = ref(false), form = ref({})
const customerMaterialName = (id) => cms.value.find(m => m.id === id)?.name || (id ? `#${id}` : '—')
const internalMaterialName = (id) => ims.value.find(m => m.id === id)?.name || (id ? `#${id}` : '—')
const load = async () => { const r = await api.get('/materials/mappings'); list.value = r.data || [] }
const openDialog = () => { form.value = { mapping_type:'one2one', coefficient:1 }; dialog.value = true }
const save = async () => { await api.post('/materials/mappings', form.value); dialog.value=false; load() }
const remove = async (row) => { await api.delete(`/materials/mappings/${row.id}`); load() }
onMounted(async () => {
  const [a,b] = await Promise.all([api.get('/materials/customer'), api.get('/materials/internal')])
  cms.value=a.data||[]; ims.value=b.data||[]; load()
})
</script>
