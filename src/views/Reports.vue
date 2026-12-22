<template>
  <div>
    <el-card>
      <template #header>多维统计</template>
      <el-form :inline="true">
        <el-form-item label="统计维度">
          <el-select v-model="dims" multiple style="width:400px">
            <el-option label="项目" value="project" /><el-option label="甲方" value="customer" />
            <el-option label="收货批次" value="batch" /><el-option label="盘（生产批号）" value="spool" />
            <el-option label="内部物料" value="internal_material" />
            <el-option label="月份" value="month" />
          </el-select>
        </el-form-item>
        <el-form-item label="开始"><el-date-picker v-model="start" type="date" value-format="YYYY-MM-DD" /></el-form-item>
        <el-form-item label="结束"><el-date-picker v-model="end" type="date" value-format="YYYY-MM-DD" /></el-form-item>
        <el-form-item><el-button type="primary" @click="query">查询</el-button></el-form-item>
        <el-form-item>
          <el-button type="success" :loading="exporting" :disabled="!rows.length" @click="exportReport">导出Excel</el-button>
        </el-form-item>
      </el-form>
      <el-alert type="info" :closable="false" show-icon style="margin-bottom:12px">
        数量统一按内部物料单位统计（收货量 = 收货数量 × 映射换算系数）；已撤回的出库单不计入出库数量。
      </el-alert>
      <el-table :data="rows" stripe v-loading="loading">
        <el-table-column v-for="d in dims" :key="d" :label="dimLabel(d)">
          <template #default="{row}">{{ dimValue(row, d) }}</template>
        </el-table-column>
        <el-table-column prop="receive_qty" label="收货数量" />
        <el-table-column prop="outbound_qty" label="出库数量" />
        <el-table-column prop="loss_qty" label="损耗数量" />
        <el-table-column label="最早收货时间" width="170">
          <template #default="{ row }">{{ fmtTime(row.first_receive_date) }}</template>
        </el-table-column>
        <el-table-column label="最近收货时间" width="170">
          <template #default="{ row }">{{ fmtTime(row.last_receive_date) }}</template>
        </el-table-column>
      </el-table>
    </el-card>
    <el-card style="margin-top:20px">
      <template #header>盘追溯</template>
      <el-select v-model="traceBatch" filterable placeholder="选择盘（生产批号）" style="width:320px" @change="trace">
        <el-option v-for="b in batches" :key="b.id" :label="(b.spool_no || b.batch_no) + ' / ' + b.batch_no" :value="b.id" />
      </el-select>
      <div v-if="traceData" style="margin-top:15px">
        <el-descriptions :column="3" border>
          <el-descriptions-item label="生产批号（盘）">{{ traceData.batch?.spool_no || '—' }}</el-descriptions-item>
          <el-descriptions-item label="内部批次号">{{ traceData.batch?.batch_no }}</el-descriptions-item>
          <el-descriptions-item label="收货单">{{ traceData.receipt?.receipt_no }}</el-descriptions-item>
          <el-descriptions-item label="到货长度(m)">{{ traceData.batch?.qty }}</el-descriptions-item>
          <el-descriptions-item label="当前长度(m)">{{ traceData.batch?.current_length }}</el-descriptions-item>
          <el-descriptions-item label="状态">{{ traceData.batch?.status }}</el-descriptions-item>
          <el-descriptions-item label="质检记录">{{ traceData.inspections?.length || 0 }} 条</el-descriptions-item>
          <el-descriptions-item label="加工工单">{{ traceData.work_orders?.length || 0 }} 个</el-descriptions-item>
          <el-descriptions-item label="出库记录">{{ traceData.outbounds?.length || 0 }} 条</el-descriptions-item>
        </el-descriptions>
      </div>
    </el-card>
  </div>
</template>
<script setup>
import { ref, onMounted } from 'vue'
import api, { fmtTime } from '../api'
const dims = ref(['project']), start = ref(null), end = ref(null), rows = ref([])
const batches = ref([]), traceBatch = ref(null), traceData = ref(null)
const loading = ref(false), exporting = ref(false)
const dimMap = { project:'项目', customer:'甲方', batch:'批次', spool:'盘（生产批号）', internal_material:'内部物料', month:'月份' }
const dimLabel = (d) => dimMap[d] || d
const dimValue = (row, d) => {
  const found = Object.keys(row).find(k => k === d)
  return found ? row[found] : '-'
}
const buildParams = () => {
  const params = { dimensions: dims.value.join(',') }
  if (start.value) params.start = start.value
  if (end.value) params.end = end.value
  return params
}
const query = async () => {
  loading.value = true
  try {
    const r = await api.get('/reports/multidim', { params: buildParams() })
    rows.value = r.data?.rows || []
  } finally { loading.value = false }
}
const exportReport = async () => {
  exporting.value = true
  try {
    const blob = await api.get('/reports/multidim/export', { params: buildParams(), responseType: 'blob' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `多维统计_${new Date().toISOString().slice(0, 10).replace(/-/g, '')}.xlsx`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  } finally { exporting.value = false }
}
const trace = async () => { if (!traceBatch.value) return; const r = await api.get(`/reports/batch-trace/${traceBatch.value}`); traceData.value = r.data }
onMounted(async () => { const r = await api.get('/inbound/batches'); batches.value = r.data || [] })
</script>
