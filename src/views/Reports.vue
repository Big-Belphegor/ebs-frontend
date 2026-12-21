<template>
  <div>
    <el-card>
      <template #header>多维统计</template>
      <el-form :inline="true">
        <el-form-item label="统计维度">
          <el-select v-model="dims" multiple style="width:400px">
            <el-option label="项目" value="project" /><el-option label="甲方" value="customer" />
            <el-option label="收货批次" value="batch" /><el-option label="内部物料" value="internal_material" />
            <el-option label="月份" value="month" />
          </el-select>
        </el-form-item>
        <el-form-item label="开始"><el-date-picker v-model="start" type="date" value-format="YYYY-MM-DD" /></el-form-item>
        <el-form-item label="结束"><el-date-picker v-model="end" type="date" value-format="YYYY-MM-DD" /></el-form-item>
        <el-form-item><el-button type="primary" @click="query">查询</el-button></el-form-item>
      </el-form>
      <el-table :data="rows" stripe>
        <el-table-column v-for="d in dims" :key="d" :label="dimLabel(d)">
          <template #default="{row}">{{ dimValue(row, d) }}</template>
        </el-table-column>
        <el-table-column prop="receive_qty" label="收货数量" />
        <el-table-column prop="outbound_qty" label="出库数量" />
      </el-table>
    </el-card>
    <el-card style="margin-top:20px">
      <template #header>批次追溯</template>
      <el-select v-model="traceBatch" filterable placeholder="选择批次" style="width:300px" @change="trace">
        <el-option v-for="b in batches" :key="b.id" :label="b.batch_no" :value="b.id" />
      </el-select>
      <div v-if="traceData" style="margin-top:15px">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="批次号">{{ traceData.batch?.batch_no }}</el-descriptions-item>
          <el-descriptions-item label="数量">{{ traceData.batch?.qty }}</el-descriptions-item>
          <el-descriptions-item label="收货单">{{ traceData.receipt?.receipt_no }}</el-descriptions-item>
          <el-descriptions-item label="质检记录">{{ traceData.inspections?.length || 0 }} 条</el-descriptions-item>
          <el-descriptions-item label="加工工单">{{ traceData.work_orders?.length || 0 }} 个</el-descriptions-item>
          <el-descriptions-item label="出库记录">{{ traceData.outbounds?.length || 0 }} 条</el-descriptions-item>
        </el-descriptions>
      </div>
    </el-card>
  </div>
</template>
<script setup>
import { ref, onMounted, computed } from 'vue'
import api from '../api'
const dims = ref(['project']), start = ref(null), end = ref(null), rows = ref([])
const batches = ref([]), traceBatch = ref(null), traceData = ref(null)
const dimMap = { project:'项目', customer:'甲方', batch:'批次', internal_material:'内部物料', month:'月份' }
const dimLabel = (d) => dimMap[d] || d
const dimValue = (row, d) => {
  const found = Object.keys(row).find(k => k === d)
  return found ? row[found] : '-'
}
const query = async () => {
  const params = { dimensions: dims.value.join(',') }
  if (start.value) params.start = start.value
  if (end.value) params.end = end.value
  const r = await api.get('/reports/multidim', { params })
  rows.value = r.data?.rows || []
}
const trace = async () => { if (!traceBatch.value) return; const r = await api.get(`/reports/batch-trace/${traceBatch.value}`); traceData.value = r.data }
onMounted(async () => { const r = await api.get('/inbound/batches'); batches.value = r.data || [] })
</script>
