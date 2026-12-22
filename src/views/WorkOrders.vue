<template>
  <div>
    <el-card>
      <template #header>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span>加工工单</span><el-button type="primary" size="small" @click="openCreate">新建工单</el-button>
        </div>
      </template>
      <el-table :data="list" stripe>
        <el-table-column prop="order_no" label="工单号" />
        <el-table-column prop="internal_material_id" label="内部物料名称">
          <template #default="{ row }">{{ internalMaterialName(row.internal_material_id) }}</template>
        </el-table-column>
        <el-table-column prop="qty" label="投入" />
        <el-table-column prop="output_qty" label="产出" />
        <el-table-column prop="status" label="状态" />
        <el-table-column label="创建时间" width="170"><template #default="{ row }">{{ fmtTime(row.created_at) }}</template></el-table-column>
        <el-table-column label="修改时间" width="170"><template #default="{ row }">{{ fmtTime(row.updated_at) }}</template></el-table-column>
        <el-table-column label="操作" width="220">
          <template #default="{ row }">
            <el-button size="small" @click="view(row)">详情</el-button>
            <el-button size="small" v-if="row.status!=='done'" @click="openFinish(row)">完工</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="createDialog" title="新建工单" width="600px">
      <el-form :model="form" label-width="110px">
        <el-form-item label="项目"><el-select v-model="form.project_id"><el-option v-for="p in projects" :key="p.id" :label="p.name" :value="p.id" /></el-select></el-form-item>
        <el-form-item label="内部物料"><el-select v-model="form.internal_material_id" filterable><el-option v-for="m in ims" :key="m.id" :label="m.code+' '+m.name" :value="m.id" /></el-select></el-form-item>
        <el-form-item label="工艺路线"><el-select v-model="form.process_route_id"><el-option v-for="r in routes" :key="r.id" :label="r.name" :value="r.id" /></el-select></el-form-item>
        <el-form-item label="来源批次">
          <el-select v-model="form.source_batch_ids" multiple filterable><el-option v-for="b in batches" :key="b.id" :label="b.batch_no" :value="b.id" /></el-select>
        </el-form-item>
        <el-form-item label="投入数量"><el-input-number v-model="form.qty" :min="0" :precision="3" /></el-form-item>
      </el-form>
      <template #footer><el-button @click="createDialog=false">取消</el-button><el-button type="primary" @click="submitCreate">确定</el-button></template>
    </el-dialog>

    <el-dialog v-model="detailDialog" title="工单详情" width="800px">
      <el-descriptions :column="2" border style="margin-bottom:15px">
        <el-descriptions-item label="工单号">{{ detail.order_no }}</el-descriptions-item>
        <el-descriptions-item label="状态">{{ detail.status }}</el-descriptions-item>
        <el-descriptions-item label="投入">{{ detail.qty }}</el-descriptions-item>
        <el-descriptions-item label="产出">{{ detail.output_qty }}</el-descriptions-item>
      </el-descriptions>
      <h4>工序记录</h4>
      <el-table :data="detail.steps" stripe size="small">
        <el-table-column prop="seq" label="顺序" /><el-table-column prop="step_name" label="工序" />
        <el-table-column prop="qty_in" label="投入" /><el-table-column prop="qty_out" label="产出" />
      </el-table>
      <div style="margin-top:10px" v-if="detail.status!=='done'">
        <el-button size="small" @click="addStep">添加工序</el-button>
        <el-input v-model="stepForm.step_name" placeholder="工序名称" style="width:160px;margin-left:8px" />
        <el-input-number v-model="stepForm.seq" :min="1" placeholder="顺序" style="width:120px;margin-left:8px" />
        <el-button size="small" @click="submitStep">保存工序</el-button>
      </div>
      <h4 style="margin-top:15px">损耗登记</h4>
      <el-table :data="detail.losses" stripe size="small">
        <el-table-column prop="batch_id" label="批次ID" /><el-table-column prop="qty" label="损耗量" /><el-table-column prop="reason" label="原因" />
      </el-table>
      <div style="margin-top:10px" v-if="detail.status!=='done'">
        <el-select v-model="lossForm.batch_id" placeholder="批次" style="width:200px"><el-option v-for="b in batches" :key="b.id" :label="b.batch_no" :value="b.id" /></el-select>
        <el-input-number v-model="lossForm.qty" :min="0" :precision="3" placeholder="损耗量" style="width:140px;margin-left:8px" />
        <el-input v-model="lossForm.reason" placeholder="原因" style="width:160px;margin-left:8px" />
        <el-button size="small" @click="submitLoss">登记损耗</el-button>
      </div>
    </el-dialog>

    <el-dialog v-model="finishDialog" title="完工" width="450px">
      <el-form :model="finishForm" label-width="90px">
        <el-form-item label="产出数量"><el-input-number v-model="finishForm.output_qty" :min="0" :precision="3" /></el-form-item>
      </el-form>
      <template #footer><el-button @click="finishDialog=false">取消</el-button><el-button type="primary" @click="submitFinish">确定</el-button></template>
    </el-dialog>
  </div>
</template>
<script setup>
import { ref, onMounted } from 'vue'
import api, { fmtTime } from '../api'
const list = ref([]), projects = ref([]), ims = ref([]), routes = ref([]), batches = ref([])
const internalMaterialName = (id) => ims.value.find(m => m.id === id)?.name || (id ? `#${id}` : '—')
const createDialog = ref(false), form = ref({ source_batch_ids:[] })
const detailDialog = ref(false), detail = ref({}), stepForm = ref({}), lossForm = ref({}), current = ref(null)
const finishDialog = ref(false), finishForm = ref({})
const load = async () => { const r = await api.get('/processing/work-orders'); list.value = r.data || [] }
const openCreate = () => { form.value = { project_id:null, internal_material_id:null, process_route_id:null, source_batch_ids:[], qty:1 }; createDialog.value=true }
const submitCreate = async () => { await api.post('/processing/work-orders', form.value); createDialog.value=false; load() }
const view = async (row) => { const r = await api.get(`/processing/work-orders/${row.id}`); detail.value = r.data; current.value = row; detailDialog.value=true }
const addStep = () => { stepForm.value = { step_name:'', seq:(detail.value.steps?.length||0)+1 } }
const submitStep = async () => { await api.post(`/processing/work-orders/${current.value.id}/step`, stepForm.value); view(current.value) }
const submitLoss = async () => { await api.post(`/processing/work-orders/${current.value.id}/loss`, lossForm.value); view(current.value) }
const openFinish = (row) => { current.value=row; finishForm.value={ output_qty:Number(row.qty) }; finishDialog.value=true }
const submitFinish = async () => { await api.post(`/processing/work-orders/${current.value.id}/finish`, finishForm.value); finishDialog.value=false; load() }
onMounted(async () => {
  const [p,i,r,b] = await Promise.all([api.get('/basic/projects', { params: { status: 1 } }), api.get('/materials/internal'), api.get('/materials/routes'), api.get('/inbound/batches')])
  projects.value=p.data||[]; ims.value=i.data||[]; routes.value=r.data||[]; batches.value=b.data||[]; load()
})
</script>
