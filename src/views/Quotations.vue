<template>
  <div>
    <el-card>
      <template #header>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span>报价管理</span>
          <div style="display:flex;align-items:center;gap:10px">
            <el-button size="small" type="success" :loading="exporting" @click="exportItems()">导出每行报价明细</el-button>
            <el-select v-model="noticeId" placeholder="选择待接收清单生成报价" style="width:320px" @change="generate">
              <el-option v-for="n in notices" :key="n.id" :label="n.notice_no+' (项目'+n.project_id+')'" :value="n.id" />
            </el-select>
          </div>
        </div>
      </template>
      <el-table :data="list" stripe>
        <el-table-column prop="quote_no" label="报价单号" />
        <el-table-column prop="notice_no" label="清单号" />
        <el-table-column prop="project_name" label="项目名称" />
        <el-table-column prop="customer_name" label="甲方名称" />
        <el-table-column prop="total_amount" label="报价总额" />
        <el-table-column prop="status" label="状态">
          <template #default="{ row }">{{ statusText(row.status) }}</template>
        </el-table-column>
        <el-table-column label="创建时间" width="170">
          <template #default="{ row }">{{ fmtTime(row.created_at) }}</template>
        </el-table-column>
        <el-table-column label="修改时间" width="170">
          <template #default="{ row }">{{ fmtTime(row.updated_at) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="260">
          <template #default="{ row }">
            <el-button size="small" @click="view(row)">明细</el-button>
            <el-button size="small" type="success" v-if="row.status==='draft'" @click="confirm(row)">确认</el-button>
            <el-button size="small" type="warning" v-if="row.status==='draft'" @click="withdraw(row)">撤回报价</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="detailDialog" title="报价单明细" width="960px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
        <span>每行报价明细</span>
        <el-button size="small" type="success" :loading="exporting" @click="exportItems(current?.id)">导出本单明细</el-button>
      </div>
      <el-table :data="items" stripe>
        <el-table-column prop="item_type" label="费用类型" />
        <el-table-column prop="description" label="描述" />
        <el-table-column prop="qty" label="数量" />
        <el-table-column prop="unit_price" label="单价" />
        <el-table-column prop="amount" label="金额" />
        <el-table-column label="创建时间" width="170">
          <template #default="{ row }">{{ fmtTime(row.created_at) }}</template>
        </el-table-column>
        <el-table-column label="修改时间" width="170">
          <template #default="{ row }">{{ fmtTime(row.updated_at) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="100"><template #default="{row}"><el-button size="small" type="danger" v-if="current && current.status==='draft'" @click="removeItem(row)">删</el-button></template></el-table-column>
      </el-table>
      <div style="margin-top:10px;text-align:right;font-size:15px">
        合计金额：<b style="color:#f56c6c">¥ {{ current?.total_amount ?? 0 }}</b>
      </div>
      <div v-if="current && current.status==='draft'" style="margin-top:15px;border-top:1px solid #eee;padding-top:15px">
        <h4>新增费用项（支持自定义扩展类型）</h4>
        <el-form :inline="true" :model="newItem">
          <el-form-item label="类型"><el-input v-model="newItem.item_type" maxlength="50" placeholder="如 storage_fee" /></el-form-item>
          <el-form-item label="描述"><el-input v-model="newItem.description" /></el-form-item>
          <el-form-item label="数量"><el-input-number v-model="newItem.qty" :min="0" :precision="3" /></el-form-item>
          <el-form-item label="单价"><el-input-number v-model="newItem.unit_price" :min="0" :precision="2" /></el-form-item>
          <el-form-item><el-button type="primary" @click="addItem">添加</el-button></el-form-item>
        </el-form>
        <div style="color:#909399;font-size:12px;margin-top:-6px;line-height:1.6">
          费用类型为自定义字段（最长 50 字符），无强制枚举；约定使用小写下划线命名，例如
          process_fee（加工费）、material_fee（物料货款）、storage_fee（仓储费）、receiving_fee（接收费）、outbound_fee（出库费）。
          金额缺省按「数量 × 单价」自动计算，添加/删除后报价总额会自动合计。
        </div>
      </div>
    </el-dialog>
  </div>
</template>
<script setup>
import { ref, onMounted } from 'vue'
import api, { fmtTime } from '../api'
const list = ref([]), notices = ref([]), noticeId = ref(null)
const detailDialog = ref(false), items = ref([]), current = ref(null), exporting = ref(false)
const newItem = ref({ item_type:'', description:'', qty:1, unit_price:0 })
const statusMap = { draft:'待确认', confirmed:'已报交', withdrawn:'撤回报价' }
const statusText = (s) => statusMap[s] || s
const load = async () => { const r = await api.get('/quotations'); list.value = r.data || [] }
const generate = async () => {
  if (!noticeId.value) return
  await api.post(`/quotations/from-notice/${noticeId.value}`)
  noticeId.value = null; load()
}
const view = async (row) => { const r = await api.get(`/quotations/${row.id}`); items.value = r.data.items || []; current.value = row; detailDialog.value = true }
// 明细变更后重新拉取列表与明细，使合计金额与当前单据同步刷新
const refreshDetail = async () => {
  await load()
  const fresh = list.value.find(x => x.id === current.value?.id)
  if (fresh) current.value = fresh
  const r = await api.get(`/quotations/${current.value.id}`)
  items.value = r.data.items || []
}
const confirm = async (row) => { await api.post(`/quotations/${row.id}/confirm`); load() }
const withdraw = async (row) => { await api.post(`/quotations/${row.id}/withdraw`); load() }
const addItem = async () => {
  if (!newItem.value.item_type) return
  await api.post(`/quotations/${current.value.id}/items`, newItem.value)
  newItem.value = { item_type:'', description:'', qty:1, unit_price:0 }
  await refreshDetail()
}
const removeItem = async (row) => { await api.delete(`/quotations/${current.value.id}/items/${row.id}`); await refreshDetail() }
const downloadBlob = async (url, filename) => {
  const blob = await api.get(url, { responseType: 'blob' })
  const objUrl = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = objUrl
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(objUrl)
}
const exportItems = async (qid) => {
  exporting.value = true
  try {
    const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '')
    if (qid) await downloadBlob(`/quotations/${qid}/items/export`, `报价明细_${current.value?.quote_no || qid}_${stamp}.xlsx`)
    else await downloadBlob('/quotations/items/export', `报价明细_${stamp}.xlsx`)
  } finally { exporting.value = false }
}
onMounted(async () => { const r = await api.get('/inbound/notices'); notices.value = r.data || []; load() })
</script>
