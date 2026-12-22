<template>
  <div>
    <el-card>
      <template #header>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span>待接收清单</span>
          <div>
            <el-select v-model="statusFilter" placeholder="状态筛选" clearable style="width:150px;margin-right:10px" @change="load">
              <el-option label="待接收" value="pending" /><el-option label="已收货" value="received" />
            </el-select>
            <el-button type="primary" size="small" @click="openCreate">手工建单</el-button>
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
        <el-table-column prop="expected_date" label="预计到货" />
        <el-table-column prop="status" label="状态" />
        <el-table-column label="创建时间" width="170"><template #default="{ row }">{{ fmtTime(row.created_at) }}</template></el-table-column>
        <el-table-column label="修改时间" width="170"><template #default="{ row }">{{ fmtTime(row.updated_at) }}</template></el-table-column>
        <el-table-column label="操作" width="200">
          <template #default="{ row }">
            <el-button size="small" @click="view(row)">明细</el-button>
            <el-button size="small" type="primary" v-if="row.status!=='received'" @click="openReceive(row)">收货</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="detailDialog" title="清单明细" width="800px">
      <el-table :data="detailItems" stripe>
        <el-table-column prop="raw_code" label="客户物料编码" />
        <el-table-column prop="customer_material_id" label="客户物料ID" />
        <el-table-column prop="qty" label="数量" />
        <el-table-column prop="unit" label="单位" />
        <el-table-column prop="status" label="匹配状态" />
      </el-table>
    </el-dialog>

    <el-dialog v-model="receiveDialog" title="收货录入" width="800px">
      <el-table :data="receiveItems" stripe>
        <el-table-column prop="raw_code" label="客户物料编码" />
        <el-table-column prop="qty" label="清单数量" />
        <el-table-column label="实收数量">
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

    <el-dialog v-model="createDialog" title="手工建单" width="700px">
      <el-form :model="createForm" label-width="100px">
        <el-form-item label="项目"><el-select v-model="createForm.project_id"><el-option v-for="p in projects" :key="p.id" :label="p.name" :value="p.id" /></el-select></el-form-item>
        <el-form-item label="甲方"><el-select v-model="createForm.customer_id"><el-option v-for="c in customers" :key="c.id" :label="c.name" :value="c.id" /></el-select></el-form-item>
        <el-form-item label="明细">
          <div v-for="(it,i) in createForm.items" :key="i" style="display:flex;gap:8px;margin-bottom:8px">
            <el-select v-model="it.customer_material_id" filterable placeholder="客户物料" style="width:250px"><el-option v-for="m in cms" :key="m.id" :label="m.code+' '+m.name" :value="m.id" /></el-select>
            <el-input-number v-model="it.qty" :min="0" :precision="3" placeholder="数量" />
            <el-button @click="createForm.items.splice(i,1)">删</el-button>
          </div>
          <el-button size="small" @click="createForm.items.push({customer_material_id:null,qty:1})">添加明细</el-button>
        </el-form-item>
      </el-form>
      <template #footer><el-button @click="createDialog=false">取消</el-button><el-button type="primary" @click="submitCreate">确定</el-button></template>
    </el-dialog>
  </div>
</template>
<script setup>
import { ref, onMounted } from 'vue'
import api, { fmtTime } from '../api'
const list = ref([]), statusFilter = ref(null), detailDialog = ref(false), detailItems = ref([])
const receiveDialog = ref(false), receiveItems = ref([]), receiveForm = ref({}), currentNotice = ref(null)
const createDialog = ref(false), createForm = ref({items:[]}), projects = ref([]), customers = ref([]), cms = ref([])
const projectName = (id) => projects.value.find(p => p.id === id)?.name || (id ? `#${id}` : '—')
const customerName = (id) => customers.value.find(c => c.id === id)?.name || (id ? `#${id}` : '—')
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
const openCreate = () => { createForm.value = { project_id:null, customer_id:null, items:[] }; createDialog.value = true }
const submitCreate = async () => { await api.post('/inbound/notices', createForm.value); createDialog.value=false; load() }
onMounted(async () => {
  const [p,c,m] = await Promise.all([api.get('/basic/projects', { params: { status: 1 } }), api.get('/basic/customers'), api.get('/materials/customer')])
  projects.value=p.data||[]; customers.value=c.data||[]; cms.value=m.data||[]; load()
})
</script>
