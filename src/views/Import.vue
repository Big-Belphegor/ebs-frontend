<template>
  <div>
    <el-card>
      <template #header>待接收清单 Excel 导入</template>
      <el-form :inline="true" :model="form">
        <el-form-item label="模板"><el-select v-model="form.template_id" style="width:200px"><el-option v-for="t in templates" :key="t.id" :label="t.name" :value="t.id" /></el-select></el-form-item>
        <el-form-item label="项目"><el-select v-model="form.project_id" style="width:180px"><el-option v-for="p in projects" :key="p.id" :label="p.name" :value="p.id" /></el-select></el-form-item>
        <el-form-item label="甲方"><el-select v-model="form.customer_id" style="width:180px"><el-option v-for="c in customers" :key="c.id" :label="c.name" :value="c.id" /></el-select></el-form-item>
        <el-form-item label="文件"><input type="file" accept=".xlsx,.xls" @change="onFile" /></el-form-item>
        <el-form-item><el-button type="primary" @click="submit" :loading="loading">导入</el-button></el-form-item>
      </el-form>
      <el-alert v-if="result" :title="`成功 ${result.success} 行`" :type="result.errors?.length ? 'warning' : 'success'" show-icon style="margin-bottom:10px">
        <div v-for="(e,i) in result.errors" :key="i">{{ e }}</div>
      </el-alert>
    </el-card>
    <el-card style="margin-top:20px">
      <template #header>导入记录</template>
      <el-table :data="records" stripe>
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column prop="status" label="状态" />
        <el-table-column prop="total_rows" label="总行数" />
        <el-table-column prop="success_rows" label="成功行" />
        <el-table-column prop="error_log" label="错误日志" show-overflow-tooltip />
        <el-table-column label="创建时间" width="170"><template #default="{ row }">{{ fmtTime(row.created_at) }}</template></el-table-column>
        <el-table-column label="修改时间" width="170"><template #default="{ row }">{{ fmtTime(row.updated_at) }}</template></el-table-column>
      </el-table>
    </el-card>
  </div>
</template>
<script setup>
import { ref, onMounted } from 'vue'
import api, { fmtTime } from '../api'
const templates = ref([]), projects = ref([]), customers = ref([]), records = ref([])
const form = ref({}), file = ref(null), loading = ref(false), result = ref(null)
const onFile = (e) => { file.value = e.target.files[0] }
const loadRecords = async () => { const r = await api.get('/templates/records'); records.value = r.data || [] }
const submit = async () => {
  if (!file.value) return
  loading.value = true
  try {
    const fd = new FormData()
    fd.append('template_id', form.value.template_id)
    fd.append('project_id', form.value.project_id)
    fd.append('customer_id', form.value.customer_id)
    fd.append('file', file.value)
    const r = await api.post('/templates/import', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
    result.value = r.data
    loadRecords()
  } finally { loading.value = false }
}
onMounted(async () => {
  const [t,p,c] = await Promise.all([api.get('/templates'), api.get('/basic/projects', { params: { status: 1 } }), api.get('/basic/customers')])
  templates.value=t.data||[]; projects.value=p.data||[]; customers.value=c.data||[]
  loadRecords()
})
</script>
