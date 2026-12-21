<template>
  <div>
    <el-card>
      <template #header>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span>Excel 模板字段配置</span><el-button type="primary" size="small" @click="openDialog()">新增模板</el-button>
        </div>
      </template>
      <el-table :data="list" stripe>
        <el-table-column prop="name" label="模板名称" />
        <el-table-column prop="scene" label="场景" />
        <el-table-column label="字段数"><template #default="{ row }">{{ (row.fields||[]).length }}</template></el-table-column>
        <el-table-column label="操作" width="160">
          <template #default="{ row }">
            <el-button size="small" @click="openDialog(row)">编辑</el-button>
            <el-button size="small" type="danger" @click="remove(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
    <el-dialog v-model="dialog" :title="editId ? '编辑模板' : '新增模板'" width="800px">
      <el-form :model="form" label-width="90px">
        <el-form-item label="模板名称"><el-input v-model="form.name" /></el-form-item>
        <el-form-item label="场景">
          <el-select v-model="form.scene"><el-option label="待接收清单" value="inbound_notice" /><el-option label="客户物料" value="material" /><el-option label="映射" value="mapping" /></el-select>
        </el-form-item>
        <el-form-item label="字段定义">
          <el-table :data="form.fields" size="small">
            <el-table-column label="字段key" width="150"><template #default="{row}"><el-input v-model="row.key" /></template></el-table-column>
            <el-table-column label="显示名" width="130"><template #default="{row}"><el-input v-model="row.label" /></template></el-table-column>
            <el-table-column label="类型" width="120"><template #default="{row}"><el-select v-model="row.type"><el-option label="string" value="string" /><el-option label="number" value="number" /><el-option label="code" value="code" /></el-select></template></el-table-column>
            <el-table-column label="必填" width="70"><template #default="{row}"><el-checkbox v-model="row.required" /></template></el-table-column>
            <el-table-column label="列序号" width="100"><template #default="{row}"><el-input-number v-model="row.column_index" :min="0" size="small" /></template></el-table-column>
            <el-table-column label=""><template #default="{ $index }"><el-button size="small" type="danger" @click="form.fields.splice($index,1)">删</el-button></template></el-table-column>
          </el-table>
          <el-button size="small" style="margin-top:8px" @click="addField">添加字段</el-button>
        </el-form-item>
      </el-form>
      <template #footer><el-button @click="dialog=false">取消</el-button><el-button type="primary" @click="save">确定</el-button></template>
    </el-dialog>
  </div>
</template>
<script setup>
import { ref, onMounted } from 'vue'
import api from '../api'
const list = ref([]), dialog = ref(false), editId = ref(null), form = ref({})
const load = async () => { const r = await api.get('/templates'); list.value = r.data || [] }
const addField = () => form.value.fields.push({ key:'', label:'', type:'string', required:false, column_index: form.value.fields.length })
const openDialog = (row) => { editId.value = row?.id || null; form.value = row ? {...row, fields:[...(row.fields||[])]} : {name:'',scene:'inbound_notice',fields:[]}; dialog.value = true }
const save = async () => {
  if (editId.value) await api.put(`/templates/${editId.value}`, form.value)
  else await api.post('/templates', form.value)
  dialog.value=false; load()
}
const remove = async (row) => { await api.delete(`/templates/${row.id}`); load() }
onMounted(load)
</script>
