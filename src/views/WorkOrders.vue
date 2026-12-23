<template>
  <div>
    <el-card>
      <template #header>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span>加工工单（原盘加工）</span><el-button v-if="!readOnly" type="primary" size="small" @click="openCreate">新建工单</el-button>
        </div>
      </template>
      <el-table :data="list" stripe>
        <el-table-column prop="order_no" label="工单号" />
        <el-table-column prop="internal_material_id" label="内部物料">
          <template #default="{ row }">{{ internalMaterialName(row.internal_material_id) }}</template>
        </el-table-column>
        <el-table-column prop="qty" label="投入(m)" width="110" />
        <el-table-column prop="output_qty" label="产出(m)" width="110" />
        <el-table-column prop="loss_qty" label="损耗(m)" width="110" />
        <el-table-column prop="status" label="状态" width="100" />
        <el-table-column label="创建时间" width="170"><template #default="{ row }">{{ fmtTime(row.created_at) }}</template></el-table-column>
        <el-table-column label="操作" width="200">
          <template #default="{ row }">
            <el-button size="small" @click="view(row)">详情</el-button>
            <el-button size="small" type="primary" v-if="!readOnly && row.status!=='done'" @click="openFinish(row)">完工</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="createDialog" title="新建工单（按盘投料）" width="750px">
      <el-form :model="form" label-width="110px">
        <el-form-item label="项目"><el-select v-model="form.project_id" @change="loadSpools"><el-option v-for="p in projects" :key="p.id" :label="p.name" :value="p.id" /></el-select></el-form-item>
        <el-form-item label="工艺路线"><el-select v-model="form.process_route_id"><el-option v-for="r in routes" :key="r.id" :label="r.name" :value="r.id" /></el-select></el-form-item>
        <el-form-item label="投入盘">
          <el-alert type="info" :closable="false" show-icon style="margin-bottom:8px">
            勾选要加工的盘，整盘投入（投入长度即该盘全部可用长度）。加工后产出仍在原盘，不产生新盘。
          </el-alert>
          <el-table :data="spools" stripe size="small" max-height="300">
            <el-table-column width="55">
              <template #default="{ row }"><el-checkbox v-model="row.checked" /></template>
            </el-table-column>
            <el-table-column prop="spool_no" label="生产批号（盘）" />
            <el-table-column prop="internal_material_name" label="内部物料" show-overflow-tooltip />
            <el-table-column prop="available_qty" label="整盘长度(m)" width="120" />
            <el-table-column prop="location_code" label="库位" width="100" />
          </el-table>
        </el-form-item>
        <el-form-item label="加工人"><el-input v-model="form.handler" style="width:200px" /></el-form-item>
      </el-form>
      <template #footer><el-button @click="createDialog=false">取消</el-button><el-button type="primary" @click="submitCreate">确定</el-button></template>
    </el-dialog>

    <el-dialog v-model="detailDialog" title="工单详情" width="900px">
      <el-descriptions :column="3" border style="margin-bottom:15px">
        <el-descriptions-item label="工单号">{{ detail.order_no }}</el-descriptions-item>
        <el-descriptions-item label="状态">{{ detail.status }}</el-descriptions-item>
        <el-descriptions-item label="加工人">{{ detail.handler || '—' }}</el-descriptions-item>
        <el-descriptions-item label="投入(m)">{{ detail.qty }}</el-descriptions-item>
        <el-descriptions-item label="产出(m)">{{ detail.output_qty }}</el-descriptions-item>
        <el-descriptions-item label="损耗(m)">{{ detail.loss_qty }}</el-descriptions-item>
      </el-descriptions>
      <h4>投料明细（每行一盘）</h4>
      <el-table :data="detail.spools" stripe size="small">
        <el-table-column prop="spool_no" label="生产批号（盘）" />
        <el-table-column prop="input_length" label="投入(m)" width="110" />
        <el-table-column prop="output_length" label="产出(m)" width="110" />
        <el-table-column prop="loss_length" label="损耗(m)" width="110" />
        <el-table-column prop="reason" label="损耗原因" show-overflow-tooltip />
      </el-table>
      <h4 style="margin-top:15px">工序记录</h4>
      <el-table :data="detail.steps" stripe size="small">
        <el-table-column prop="seq" label="顺序" width="70" /><el-table-column prop="step_name" label="工序" />
        <el-table-column prop="batch_id" label="盘ID" width="90" />
        <el-table-column prop="qty_in" label="投入" width="100" /><el-table-column prop="qty_out" label="产出" width="100" />
      </el-table>
      <div style="margin-top:10px" v-if="!readOnly && detail.status!=='done'">
        <el-button size="small" @click="addStep">添加工序</el-button>
        <el-input v-model="stepForm.step_name" placeholder="工序名称" style="width:160px;margin-left:8px" />
        <el-input-number v-model="stepForm.seq" :min="1" placeholder="顺序" style="width:120px;margin-left:8px" />
        <el-button size="small" @click="submitStep">保存工序</el-button>
      </div>
    </el-dialog>

    <el-dialog v-model="finishDialog" title="完工（产出仍归原盘）" width="750px">
      <el-alert type="info" :closable="false" show-icon style="margin-bottom:12px">
        填写每盘加工后的长度，损耗 = 投入 - 产出 由系统自动计算并核销。
      </el-alert>
      <el-table :data="finishItems" stripe size="small">
        <el-table-column prop="spool_no" label="生产批号（盘）" />
        <el-table-column prop="input_length" label="投入(m)" width="100" />
        <el-table-column label="加工后长度(m)" width="170">
          <template #default="{ row }"><el-input-number v-model="row.output_length" :min="0" :max="Number(row.input_length)" :precision="3" size="small" /></template>
        </el-table-column>
        <el-table-column label="预计损耗(m)" width="120">
          <template #default="{ row }">{{ (Number(row.input_length) - Number(row.output_length || 0)).toFixed(3) }}</template>
        </el-table-column>
        <el-table-column label="损耗原因">
          <template #default="{ row }"><el-input v-model="row.reason" size="small" placeholder="可选" /></template>
        </el-table-column>
      </el-table>
      <template #footer><el-button @click="finishDialog=false">取消</el-button><el-button type="primary" @click="submitFinish">确认完工</el-button></template>
    </el-dialog>
  </div>
</template>
<script setup>
import { ref, computed, onMounted } from 'vue'
import api, { fmtTime } from '../api'
import { isReadOnly } from '../utils/permission'
const readOnly = computed(() => isReadOnly())
const list = ref([]), projects = ref([]), ims = ref([]), routes = ref([]), spools = ref([])
const internalMaterialName = (id) => ims.value.find(m => m.id === id)?.name || (id ? `#${id}` : '—')
const createDialog = ref(false), form = ref({})
const detailDialog = ref(false), detail = ref({}), stepForm = ref({}), current = ref(null)
const finishDialog = ref(false), finishItems = ref([])
const load = async () => { const r = await api.get('/processing/work-orders'); list.value = r.data || [] }
const loadSpools = async () => {
  if (!form.value.project_id) { spools.value = []; return }
  const r = await api.get('/inventory', { params: { project_id: form.value.project_id } })
  spools.value = (r.data || []).filter(s => s.spool_status === 'stored' && Number(s.available_qty) > 0 && Number(s.locked_qty) === 0)
    .map(s => ({ ...s, checked: false }))
}
const openCreate = () => { form.value = { project_id:null, process_route_id:null, handler:'' }; spools.value = []; createDialog.value=true }
const submitCreate = async () => {
  const items = spools.value.filter(s => s.checked).map(s => ({ batch_id: s.batch_id }))
  await api.post('/processing/work-orders', { project_id: form.value.project_id, process_route_id: form.value.process_route_id, handler: form.value.handler, items })
  createDialog.value=false; load()
}
const view = async (row) => { const r = await api.get(`/processing/work-orders/${row.id}`); detail.value = r.data; current.value = row; detailDialog.value=true }
const addStep = () => { stepForm.value = { step_name:'', seq:(detail.value.steps?.length||0)+1 } }
const submitStep = async () => { await api.post(`/processing/work-orders/${current.value.id}/step`, stepForm.value); view(current.value) }
const openFinish = async (row) => {
  current.value = row
  const r = await api.get(`/processing/work-orders/${row.id}`)
  finishItems.value = (r.data.spools || []).map(s => ({ batch_id: s.batch_id, spool_no: s.spool_no, input_length: Number(s.input_length), output_length: Number(s.input_length), reason: '' }))
  finishDialog.value = true
}
const submitFinish = async () => {
  await api.post(`/processing/work-orders/${current.value.id}/finish`, { items: finishItems.value })
  finishDialog.value=false; load()
}
onMounted(async () => {
  const [p,i,r] = await Promise.all([api.get('/basic/projects', { params: { status: 1 } }), api.get('/materials/internal'), api.get('/materials/routes')])
  projects.value=p.data||[]; ims.value=i.data||[]; routes.value=r.data||[]; load()
})
</script>
