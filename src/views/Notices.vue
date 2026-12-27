<template>
  <div>
    <el-card>
      <template #header>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span>待接收清单</span>
          <div>
            <el-select v-model="statusFilter" placeholder="状态筛选" clearable style="width:150px;margin-right:10px" @change="load">
              <el-option label="待接收" value="pending" /><el-option label="部分收货" value="partial" /><el-option label="已收货" value="received" />
            </el-select>
            <el-button v-if="!readOnly" type="primary" size="small" @click="openCreate">手工建单</el-button>
          </div>
        </div>
      </template>
      <el-table :data="list" stripe>
        <el-table-column prop="notice_no" label="清单号" />
        <el-table-column prop="project_id" label="项目名称">
          <template #default="{ row }">{{ projectName(row.project_id) }}</template>
        </el-table-column>
        <el-table-column prop="customer_id" label="甲方名称">
          <template #default="{ row }">{{ customerName(row.customer_id) }}</template>
        </el-table-column>
        <el-table-column prop="expected_date" label="预计到货" width="130">
          <template #header>
            <el-tooltip content="货物预计到达时间" placement="top">
              <span style="display:inline-flex;align-items:center;gap:4px;cursor:help">
                预计到货<el-icon><QuestionFilled /></el-icon>
              </span>
            </el-tooltip>
          </template>
          <template #default="{ row }">{{ row.expected_date || '—' }}</template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="110">
          <template #default="{ row }">
            <el-tag :type="statusTagType(row.status)" size="small">{{ statusText(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="创建时间" width="170"><template #default="{ row }">{{ fmtTime(row.created_at) }}</template></el-table-column>
        <el-table-column label="到货时间" width="170"><template #default="{ row }">{{ fmtTime(row.receive_date) }}</template></el-table-column>
        <el-table-column label="操作" width="270">
          <template #default="{ row }">
            <el-button size="small" @click="view(row)">明细</el-button>
            <el-button size="small" type="primary" v-if="!readOnly && !row.receive_date" @click="openReceive(row)">收货</el-button>
            <el-button size="small" type="danger" v-if="!readOnly && !row.receive_date" @click="cancel(row)">撤单</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="detailDialog" title="清单明细（每行一盘）" width="1100px">
      <el-table :data="detailItems" stripe>
        <el-table-column prop="spool_no" label="生产批号（盘）" width="180" />
        <el-table-column prop="raw_code" label="物料编码" />
        <el-table-column prop="material_desc" label="物料描述" show-overflow-tooltip />
        <el-table-column prop="qty" label="长度(米)" width="110" />
        <el-table-column prop="unit" label="单位" width="70" />
        <el-table-column label="预计到货" width="180"><template #default="{ row }">{{ fmtExpected(row.expected_date) }}</template></el-table-column>
        <el-table-column prop="item_no" label="明细标识" width="200" />
        <el-table-column label="匹配状态" width="100">
          <template #default="{ row }">{{ matchText(row.status) }}</template>
        </el-table-column>
      </el-table>
    </el-dialog>

    <el-dialog v-model="receiveDialog" title="收货录入（每行一盘）" width="1000px">
      <el-table :data="receiveItems" stripe>
        <el-table-column prop="spool_no" label="生产批号（盘）" width="180" />
        <el-table-column prop="raw_code" label="物料编码" />
        <el-table-column prop="qty" label="清单长度(米)" width="130" />
        <el-table-column label="实收长度(米)" width="180">
          <template #default="{ row }"><el-input-number v-model="row.actual_qty" :min="0" :precision="3" size="small" /></template>
        </el-table-column>
      </el-table>
      <div style="margin-top:15px">
        <el-form :inline="true" :model="receiveForm">
          <el-form-item label="收货人"><el-input v-model="receiveForm.handler" /></el-form-item>
        </el-form>
      </div>
      <template #footer><el-button @click="receiveDialog=false">取消</el-button><el-button type="primary" @click="submitReceive">确认收货</el-button></template>
    </el-dialog>

    <el-dialog v-model="createDialog" title="手工建单" width="900px">
      <el-form :model="createForm" label-width="100px">
        <el-form-item label="项目"><el-select v-model="createForm.project_id"><el-option v-for="p in projects" :key="p.id" :label="p.name" :value="p.id" /></el-select></el-form-item>
        <el-form-item label="甲方"><el-select v-model="createForm.customer_id"><el-option v-for="c in customers" :key="c.id" :label="c.name" :value="c.id" /></el-select></el-form-item>
        <el-form-item label="明细">
          <div v-for="(it,i) in createForm.items" :key="i" style="display:flex;gap:8px;margin-bottom:8px">
            <el-select v-model="it.customer_material_id" filterable placeholder="客户物料" style="width:220px"><el-option v-for="m in cms" :key="m.id" :label="m.code+' '+m.name" :value="m.id" /></el-select>
            <el-input v-model="it.spool_no" placeholder="生产批号（盘）" style="width:170px" />
            <el-date-picker v-model="it.expected_date" type="datetime" placeholder="预计到货" value-format="YYYY-MM-DD HH:mm:ss" format="YYYY/MM/DD HH:mm:ss" style="width:210px" />
            <el-input-number v-model="it.qty" :min="0" :precision="3" placeholder="长度(米)" />
            <el-button @click="createForm.items.splice(i,1)">删</el-button>
          </div>
          <el-button size="small" @click="createForm.items.push({customer_material_id:null, spool_no:'', qty:1, expected_date:null})">添加明细</el-button>
        </el-form-item>
      </el-form>
      <template #footer><el-button @click="createDialog=false">取消</el-button><el-button type="primary" @click="submitCreate">确定</el-button></template>
    </el-dialog>
  </div>
</template>
<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessageBox } from 'element-plus'
import { QuestionFilled } from '@element-plus/icons-vue'
import api, { fmtTime } from '../api'
import { isReadOnly } from '../utils/permission'
const readOnly = computed(() => isReadOnly())
const list = ref([]), statusFilter = ref(null), detailDialog = ref(false), detailItems = ref([])
const receiveDialog = ref(false), receiveItems = ref([]), receiveForm = ref({}), currentNotice = ref(null)
const createDialog = ref(false), createForm = ref({items:[]}), projects = ref([]), customers = ref([]), cms = ref([])
const projectName = (id) => projects.value.find(p => p.id === id)?.name || (id ? `#${id}` : '—')
const customerName = (id) => customers.value.find(c => c.id === id)?.name || (id ? `#${id}` : '—')
const statusMap = { pending: '待接收', partial: '部分收货', received: '已收货' }
const statusText = (s) => statusMap[s] || s
const statusTagType = (s) => ({ pending: 'info', partial: 'warning', received: 'success' }[s] || 'info')
const matchMap = { pending: '待匹配', matched: '已匹配' }
const matchText = (s) => matchMap[s] || s
// 明细预计到货展示为 2026/12/22 11:16:00
const fmtExpected = (v) => (v ? String(v).replace('T', ' ').slice(0, 19).replace(/-/g, '/') : '—')
const load = async () => {
  const params = statusFilter.value ? { status: statusFilter.value } : {}
  const r = await api.get('/inbound/notices', { params }); list.value = r.data || []
}
const view = async (row) => { const r = await api.get(`/inbound/notices/${row.id}`); detailItems.value = r.data.items || []; detailDialog.value = true }
const openReceive = async (row) => {
  const r = await api.get(`/inbound/notices/${row.id}`)
  currentNotice.value = row
  receiveItems.value = (r.data.items || []).map(it => ({ ...it, actual_qty: Number(it.qty) }))
  receiveForm.value = { handler: '' }
  receiveDialog.value = true
}
const submitReceive = async () => {
  const items = receiveItems.value.map(it => ({ notice_item_id: it.id, qty: it.actual_qty }))
  await api.post(`/inbound/notices/${currentNotice.value.id}/receive`, { items, ...receiveForm.value })
  receiveDialog.value = false; load()
}
const cancel = async (row) => {
  try {
    await ElMessageBox.confirm(
      `确认撤单清单 ${row.notice_no}？该清单及明细将被物理删除，删除后可重新导入相同生产批号。`,
      '撤单确认', { type: 'warning' }
    )
  } catch { return }
  await api.post(`/inbound/notices/${row.id}/cancel`)
  load()
}
const openCreate = () => { createForm.value = { project_id:null, customer_id:null, items:[] }; createDialog.value = true }
const submitCreate = async () => { await api.post('/inbound/notices', createForm.value); createDialog.value=false; load() }
onMounted(async () => {
  const [p,c,m] = await Promise.all([api.get('/basic/projects', { params: { status: 1 } }), api.get('/basic/customers'), api.get('/materials/customer')])
  projects.value=p.data||[]; customers.value=c.data||[]; cms.value=m.data||[]; load()
})
</script>
