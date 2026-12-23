<template>
  <div>
    <el-card>
      <template #header>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span>出库管理（按盘）</span><el-button v-if="!readOnly" type="primary" size="small" @click="openCreate">新建出库单</el-button>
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
        <el-table-column label="操作" :width="readOnly ? 100 : 320">
          <template #default="{ row }">
            <el-button size="small" @click="view(row)">明细</el-button>
            <el-button size="small" v-if="!readOnly && row.status==='created'" @click="check(row)">复核</el-button>
            <el-button size="small" type="primary" v-if="!readOnly && row.status==='checked'" @click="ship(row)">发运</el-button>
            <el-button size="small" type="danger" v-if="!readOnly && (row.status==='created'||row.status==='checked')" @click="withdraw(row)">撤回</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="createDialog" title="新建出库单（按盘出库）" width="750px">
      <el-form :model="form" label-width="100px">
        <el-form-item label="项目"><el-select v-model="form.project_id" @change="loadSpools"><el-option v-for="p in projects" :key="p.id" :label="p.name" :value="p.id" /></el-select></el-form-item>
        <el-form-item label="甲方"><el-select v-model="form.customer_id" @change="loadSpools"><el-option v-for="c in customers" :key="c.id" :label="c.name" :value="c.id" /></el-select></el-form-item>
        <el-form-item label="出库类型">
          <el-radio-group v-model="form.type">
            <el-radio value="partial">分批（指定盘）</el-radio>
            <el-radio value="full">全量（该项目+甲方下全部在库盘）</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="出库盘" v-if="form.type==='partial'">
          <el-alert type="info" :closable="false" show-icon style="margin-bottom:8px">
            勾选要出库的盘。出库按整盘进行，不存在一盘仅出库一部分的场景。
          </el-alert>
          <el-table :data="spools" stripe size="small" max-height="300">
            <el-table-column width="55">
              <template #default="{ row }"><el-checkbox v-model="row.checked" /></template>
            </el-table-column>
            <el-table-column prop="spool_no" label="生产批号（盘）" />
            <el-table-column prop="internal_material_name" label="内部物料" show-overflow-tooltip />
            <el-table-column prop="available_qty" label="整盘长度(m)" width="120" />
            <el-table-column prop="location_code" label="库位" width="100" />
            <el-table-column label="加工进度" width="100">
              <template #default="{ row }"><el-tag size="small" :type="progressTagType(row.process_progress)">{{ progressText(row.process_progress) }}</el-tag></template>
            </el-table-column>
          </el-table>
        </el-form-item>
        <el-form-item label="备注"><el-input v-model="form.remark" style="width:300px" /></el-form-item>
      </el-form>
      <template #footer><el-button @click="createDialog=false">取消</el-button><el-button type="primary" @click="submitCreate">确定</el-button></template>
    </el-dialog>

    <el-dialog v-model="detailDialog" title="出库明细（按盘）" width="850px">
      <el-table :data="details" stripe>
        <el-table-column prop="spool_no" label="生产批号（盘）" width="180" />
        <el-table-column label="内部物料" show-overflow-tooltip>
          <template #default="{ row }">{{ row.internal_material_name || ('#'+row.internal_material_id) }}</template>
        </el-table-column>
        <el-table-column label="库位" width="120">
          <template #default="{ row }">{{ row.location_code || ('#'+row.location_id) }}</template>
        </el-table-column>
        <el-table-column prop="qty" label="出库长度(m)" width="130" />
      </el-table>
    </el-dialog>
  </div>
</template>
<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessageBox } from 'element-plus'
import api, { fmtTime } from '../api'
import { isReadOnly } from '../utils/permission'
const readOnly = computed(() => isReadOnly())
const list = ref([]), projects = ref([]), customers = ref([]), spools = ref([])
const projectName = (id) => projects.value.find(p => p.id === id)?.name || (id ? `#${id}` : '—')
const customerName = (id) => customers.value.find(c => c.id === id)?.name || (id ? `#${id}` : '—')
const statusLabel = (s) => ({ created: '已创建', picking: '拣选中', checked: '已复核', shipped: '已发运', withdrawn: '已撤回' }[s] || s)
const statusTagType = (s) => ({ created: 'info', picking: 'info', checked: 'warning', shipped: 'success', withdrawn: 'danger' }[s] || 'info')
const progressText = (p) => ({ unprocessed: '未加工', processing: '加工中', done: '完成加工' }[p] || '—')
const progressTagType = (p) => ({ unprocessed: 'info', processing: 'warning', done: 'success' }[p] || 'info')
const createDialog = ref(false), form = ref({})
const detailDialog = ref(false), details = ref([])
const load = async () => { const r = await api.get('/outbound/orders'); list.value = r.data || [] }
const loadSpools = async () => {
  if (!form.value.project_id || !form.value.customer_id) { spools.value = []; return }
  const r = await api.get('/inventory', { params: { project_id: form.value.project_id, customer_id: form.value.customer_id } })
  spools.value = (r.data || []).filter(s => s.spool_status === 'stored' && Number(s.available_qty) > 0 && Number(s.locked_qty) === 0)
    .map(s => ({ ...s, checked: false }))
}
const openCreate = () => { form.value = { project_id:null, customer_id:null, type:'partial', remark:'' }; spools.value = []; createDialog.value=true }
const submitCreate = async () => {
  const items = form.value.type === 'partial'
    ? spools.value.filter(s => s.checked).map(s => ({ batch_id: s.batch_id }))
    : []
  await api.post('/outbound/orders', { ...form.value, items })
  createDialog.value=false; load()
}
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
  const [p,c] = await Promise.all([api.get('/basic/projects', { params: { status: 1 } }), api.get('/basic/customers')])
  projects.value=p.data||[]; customers.value=c.data||[]; load()
})
</script>
