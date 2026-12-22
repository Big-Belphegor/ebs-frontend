<template>
  <div>
    <el-card>
      <template #header>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span>出库管理</span><el-button type="primary" size="small" @click="openCreate">新建出库单</el-button>
        </div>
      </template>
      <el-table :data="list" stripe>
        <el-table-column prop="outbound_no" label="出库单号" />
        <el-table-column prop="project_id" label="项目名称">
          <template #default="{ row }">{{ projectName(row.project_id) }}</template>
        </el-table-column>
        <el-table-column prop="customer_id" label="甲方名称">
          <template #default="{ row }">{{ customerName(row.customer_id) }}</template>
        </el-table-column>
        <el-table-column prop="type" label="类型"><template #default="{row}">{{ row.type==='full'?'全量':'分批' }}</template></el-table-column>
        <el-table-column prop="status" label="状态">
          <template #default="{ row }"><el-tag :type="statusTagType(row.status)" size="small">{{ statusLabel(row.status) }}</el-tag></template>
        </el-table-column>
        <el-table-column label="创建时间" width="170">
          <template #default="{ row }">{{ fmtTime(row.created_at) }}</template>
        </el-table-column>
        <el-table-column label="修改时间" width="170">
          <template #default="{ row }">{{ fmtTime(row.updated_at) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="320">
          <template #default="{ row }">
            <el-button size="small" @click="view(row)">明细</el-button>
            <el-button size="small" v-if="row.status==='created'" @click="check(row)">复核</el-button>
            <el-button size="small" type="primary" v-if="row.status==='checked'" @click="ship(row)">发运</el-button>
            <el-button size="small" type="danger" v-if="row.status==='created'||row.status==='checked'" @click="withdraw(row)">撤回</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="createDialog" title="新建出库单（自动跨批次混拣）" width="650px">
      <el-form :model="form" label-width="100px">
        <el-form-item label="项目"><el-select v-model="form.project_id"><el-option v-for="p in projects" :key="p.id" :label="p.name" :value="p.id" /></el-select></el-form-item>
        <el-form-item label="甲方"><el-select v-model="form.customer_id"><el-option v-for="c in customers" :key="c.id" :label="c.name" :value="c.id" /></el-select></el-form-item>
        <el-form-item label="出库类型"><el-select v-model="form.type"><el-option label="分批" value="partial" /><el-option label="全量" value="full" /></el-select></el-form-item>
        <el-form-item label="出库明细">
          <div v-for="(it,i) in form.items" :key="i" style="display:flex;gap:8px;margin-bottom:8px">
            <el-select v-model="it.internal_material_id" filterable placeholder="内部物料" style="width:260px"><el-option v-for="m in ims" :key="m.id" :label="m.code+' '+m.name" :value="m.id" /></el-select>
            <el-input-number v-model="it.qty" :min="0" :precision="3" placeholder="数量" />
            <el-button @click="form.items.splice(i,1)">删</el-button>
          </div>
          <el-button size="small" @click="form.items.push({internal_material_id:null,qty:1})">添加明细</el-button>
        </el-form-item>
      </el-form>
      <template #footer><el-button @click="createDialog=false">取消</el-button><el-button type="primary" @click="submitCreate">确定（自动分配批次）</el-button></template>
    </el-dialog>

    <el-dialog v-model="detailDialog" title="出库明细（批次来源）" width="800px">
      <el-table :data="details" stripe>
        <el-table-column prop="batch_id" label="来源批次ID" />
        <el-table-column label="内部物料名称">
          <template #default="{ row }">{{ row.internal_material_name || ('#'+row.internal_material_id) }}</template>
        </el-table-column>
        <el-table-column label="库位Code">
          <template #default="{ row }">{{ row.location_code || ('#'+row.location_id) }}</template>
        </el-table-column>
        <el-table-column prop="qty" label="出库数量" />
      </el-table>
    </el-dialog>
  </div>
</template>
<script setup>
import { ref, onMounted } from 'vue'
import { ElMessageBox } from 'element-plus'
import api, { fmtTime } from '../api'
const list = ref([]), projects = ref([]), customers = ref([]), ims = ref([])
const projectName = (id) => projects.value.find(p => p.id === id)?.name || (id ? `#${id}` : '—')
const customerName = (id) => customers.value.find(c => c.id === id)?.name || (id ? `#${id}` : '—')
const statusLabel = (s) => ({ created: '已创建', picking: '拣选中', checked: '已复核', shipped: '已发运', withdrawn: '已撤回' }[s] || s)
const statusTagType = (s) => ({ created: 'info', picking: 'info', checked: 'warning', shipped: 'success', withdrawn: 'danger' }[s] || 'info')
const createDialog = ref(false), form = ref({ items:[] })
const detailDialog = ref(false), details = ref([])
const load = async () => { const r = await api.get('/outbound/orders'); list.value = r.data || [] }
const openCreate = () => { form.value = { project_id:null, customer_id:null, type:'partial', items:[] }; createDialog.value=true }
const submitCreate = async () => { await api.post('/outbound/orders', form.value); createDialog.value=false; load() }
const view = async (row) => { const r = await api.get(`/outbound/orders/${row.id}`); details.value = r.data.details || []; detailDialog.value=true }
const check = async (row) => { await api.post(`/outbound/orders/${row.id}/check`); load() }
const ship = async (row) => { await api.post(`/outbound/orders/${row.id}/ship`); load() }
const withdraw = async (row) => {
  try {
    await ElMessageBox.confirm(`确认撤回出库单 ${row.outbound_no}？撤回后占用库存将回补，单据保留并标记为"已撤回"。`, '撤回确认', { type: 'warning' })
    await api.post(`/outbound/orders/${row.id}/withdraw`)
    load()
  } catch (e) { /* 用户取消或请求失败，响应拦截器已提示 */ }
}
onMounted(async () => {
  const [p,c,i] = await Promise.all([api.get('/basic/projects', { params: { status: 1 } }), api.get('/basic/customers'), api.get('/materials/internal')])
  projects.value=p.data||[]; customers.value=c.data||[]; ims.value=i.data||[]; load()
})
</script>
