<template>
  <div>
    <el-card>
      <template #header>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span>工艺路线</span><el-button type="primary" size="small" @click="openDialog()">新增</el-button>
        </div>
      </template>
      <el-table :data="list" stripe>
        <el-table-column prop="name" label="路线名称" />
        <el-table-column prop="category" label="适用类别" />
        <el-table-column label="工序">
          <template #default="{ row }">{{ (row.steps||[]).map(s=>s.name).join(' → ') }}</template>
        </el-table-column>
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
    <el-dialog v-model="dialog" :title="editId ? '编辑' : '新增'" width="600px">
      <el-form :model="form" label-width="100px">
        <el-form-item label="路线名称"><el-input v-model="form.name" /></el-form-item>
        <el-form-item label="适用类别"><el-input v-model="form.category" /></el-form-item>
        <el-form-item label="工序">
          <div v-for="(s,i) in form.steps" :key="i" style="display:flex;gap:8px;margin-bottom:8px">
            <el-input v-model="s.name" placeholder="工序名称" style="width:200px" />
            <el-input-number v-model="s.seq" :min="1" placeholder="顺序" />
            <el-button @click="form.steps.splice(i,1)">删除</el-button>
          </div>
          <el-button size="small" @click="form.steps.push({name:'',seq:form.steps.length+1})">添加工序</el-button>
        </el-form-item>
      </el-form>
      <template #footer><el-button @click="dialog=false">取消</el-button><el-button type="primary" @click="save">确定</el-button></template>
    </el-dialog>
  </div>
</template>
<script setup>
import { ref, onMounted } from 'vue'
import api, { fmtTime } from '../api'
const list = ref([]), dialog = ref(false), editId = ref(null), form = ref({})
const load = async () => { const r = await api.get('/materials/routes'); list.value = r.data || [] }
const openDialog = (row) => { editId.value = row?.id || null; form.value = row ? {...row, steps:[...(row.steps||[])]} : {name:'',category:'',steps:[]}; dialog.value = true }
const save = async () => {
  if (editId.value) await api.put(`/materials/routes/${editId.value}`, form.value)
  else await api.post('/materials/routes', form.value)
  dialog.value=false; load()
}
const remove = async (row) => { await api.delete(`/materials/routes/${row.id}`); load() }
onMounted(load)
</script>
