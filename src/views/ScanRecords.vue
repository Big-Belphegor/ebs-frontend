<template>
  <div>
    <el-card>
      <template #header>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span>待处理扫码记录（兜底）</span>
          <el-select v-model="statusFilter" placeholder="状态" clearable style="width:150px" @change="load">
            <el-option label="待处理" value="pending" /><el-option label="已处理" value="resolved" />
          </el-select>
        </div>
      </template>
      <el-table :data="list" stripe>
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column prop="raw_code" label="原始码值" />
        <el-table-column prop="scene" label="场景" />
        <el-table-column prop="note" label="备注" />
        <el-table-column prop="status" label="状态" />
        <el-table-column label="操作" width="120">
          <template #default="{ row }"><el-button size="small" v-if="row.status==='pending'" @click="openResolve(row)">处理</el-button></template>
        </el-table-column>
      </el-table>
    </el-card>
    <el-dialog v-model="resolveDialog" title="关联物料（兜底）" width="550px">
      <el-form :model="form" label-width="110px">
        <el-form-item label="客户物料"><el-select v-model="form.customer_material_id" filterable><el-option v-for="m in cms" :key="m.id" :label="m.code+' '+m.name" :value="m.id" /></el-select></el-form-item>
        <el-form-item label="内部物料"><el-select v-model="form.internal_material_id" filterable><el-option v-for="m in ims" :key="m.id" :label="m.code+' '+m.name" :value="m.id" /></el-select></el-form-item>
        <el-form-item label="项目"><el-select v-model="form.project_id"><el-option v-for="p in projects" :key="p.id" :label="p.name" :value="p.id" /></el-select></el-form-item>
        <el-form-item label="换算系数"><el-input-number v-model="form.coefficient" :min="0" :precision="4" /></el-form-item>
      </el-form>
      <template #footer><el-button @click="resolveDialog=false">取消</el-button><el-button type="primary" @click="submitResolve">确定</el-button></template>
    </el-dialog>
  </div>
</template>
<script setup>
import { ref, onMounted } from 'vue'
import api from '../api'
const list = ref([]), statusFilter = ref('pending'), cms = ref([]), ims = ref([]), projects = ref([])
const resolveDialog = ref(false), form = ref({}), current = ref(null)
const load = async () => { const r = await api.get('/scan/records', { params: statusFilter.value ? {status:statusFilter.value} : {} }); list.value = r.data || [] }
const openResolve = (row) => { current.value=row; form.value={ customer_material_id:null, internal_material_id:null, project_id:null, coefficient:1 }; resolveDialog.value=true }
const submitResolve = async () => { await api.post(`/scan/records/${current.value.id}/resolve`, form.value); resolveDialog.value=false; load() }
onMounted(async () => {
  const [c,i,p] = await Promise.all([api.get('/materials/customer'), api.get('/materials/internal'), api.get('/basic/projects', { params: { status: 1 } })])
  cms.value=c.data||[]; ims.value=i.data||[]; projects.value=p.data||[]; load()
})
</script>
