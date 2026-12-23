<template>
  <div>
    <el-card v-if="!readOnly">
      <template #header>待接收清单 Excel 导入</template>
      <el-alert type="info" :closable="false" show-icon style="margin-bottom:15px">
        导入字段固定为：<b>物料编码、物料描述、生产批号、数量（米）、预计到货时间</b>。每行数据代表一盘物料，生产批号即该盘的唯一标识，重复的生产批号会被拦截。
      </el-alert>
      <el-form :inline="true" :model="form">
        <el-form-item label="项目"><el-select v-model="form.project_id" style="width:180px"><el-option v-for="p in projects" :key="p.id" :label="p.name" :value="p.id" /></el-select></el-form-item>
        <el-form-item label="甲方"><el-select v-model="form.customer_id" style="width:180px"><el-option v-for="c in customers" :key="c.id" :label="c.name" :value="c.id" /></el-select></el-form-item>
        <el-form-item label="文件"><input type="file" accept=".xlsx,.xls" @change="onFile" /></el-form-item>
        <el-form-item><el-button type="primary" @click="submit" :loading="loading" :disabled="!form.project_id || !form.customer_id">导入</el-button></el-form-item>
      </el-form>
      <el-alert v-if="result" :title="`成功 ${result.success} 行`" :type="result.errors?.length ? 'warning' : 'success'" show-icon style="margin-bottom:10px">
        <div v-for="(e,i) in result.errors" :key="i">{{ e }}</div>
      </el-alert>
    </el-card>
    <el-card style="margin-top:20px">
      <template #header>导入记录</template>
      <el-table :data="records" stripe>
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column prop="file_name" label="文件名" show-overflow-tooltip />
        <el-table-column prop="status" label="状态" width="100" />
        <el-table-column prop="total_rows" label="总行数" width="90" />
        <el-table-column prop="success_rows" label="成功行" width="90" />
        <el-table-column prop="error_log" label="错误日志" show-overflow-tooltip />
        <el-table-column label="创建时间" width="170"><template #default="{ row }">{{ fmtTime(row.created_at) }}</template></el-table-column>
      </el-table>
    </el-card>
  </div>
</template>
<script setup>
import { ref, computed, onMounted } from 'vue'
import api, { fmtTime } from '../api'
import { isReadOnly } from '../utils/permission'
const readOnly = computed(() => isReadOnly())
const projects = ref([]), customers = ref([]), records = ref([])
const form = ref({}), file = ref(null), loading = ref(false), result = ref(null)
const onFile = (e) => { file.value = e.target.files[0] }
const loadRecords = async () => { const r = await api.get('/imports/records'); records.value = r.data || [] }
const submit = async () => {
  if (!file.value) return
  loading.value = true
  try {
    const fd = new FormData()
    fd.append('project_id', form.value.project_id)
    fd.append('customer_id', form.value.customer_id)
    fd.append('file', file.value)
    const r = await api.post('/imports/excel', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
    result.value = r.data
    loadRecords()
  } finally { loading.value = false }
}
onMounted(async () => {
  const [p,c] = await Promise.all([api.get('/basic/projects', { params: { status: 1 } }), api.get('/basic/customers')])
  projects.value=p.data||[]; customers.value=c.data||[]; loadRecords()
})
</script>
