<template>
  <div>
    <el-card>
      <template #header>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span>库存列表（一盘一行）</span>
          <div>
            <el-select v-model="filter.project_id" placeholder="项目" clearable style="width:150px;margin-right:8px" @change="load"><el-option v-for="p in projects" :key="p.id" :label="p.name" :value="p.id" /></el-select>
            <el-input v-model="filter.spool_no" placeholder="生产批号" clearable style="width:160px;margin-right:8px" @change="load" />
            <el-button v-if="!readOnly" size="small" @click="openLocations">库位管理</el-button>
          </div>
        </div>
      </template>
      <el-table :data="list" stripe>
        <el-table-column prop="spool_no" label="生产批号（盘）" width="180" />
        <el-table-column prop="internal_material_name" label="内部物料" show-overflow-tooltip />
        <el-table-column prop="initial_length" label="到货长度(m)" width="120" />
        <el-table-column prop="current_length" label="当前长度(m)" width="120" />
        <el-table-column prop="available_qty" label="可用(m)" width="100" />
        <el-table-column prop="locked_qty" label="锁定(m)" width="100" />
        <el-table-column prop="location_code" label="库位" width="120" />
        <el-table-column label="状态" width="100">
          <template #default="{ row }"><el-tag size="small" :type="row.spool_status === 'processing' ? 'warning' : 'success'">{{ statusText(row.spool_status) }}</el-tag></template>
        </el-table-column>
        <el-table-column label="加工进度" width="110">
          <template #default="{ row }"><el-tag size="small" :type="progressTagType(row.process_progress)">{{ progressText(row.process_progress) }}</el-tag></template>
        </el-table-column>
        <el-table-column v-if="!readOnly" label="操作" width="160">
          <template #default="{ row }">
            <el-button size="small" @click="openShelve(row)">上架</el-button>
            <el-button size="small" @click="openMove(row)">移库</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="shelveDialog" title="整盘上架" width="450px">
      <el-alert type="info" :closable="false" show-icon style="margin-bottom:12px">
        盘 {{ current?.spool_no }} 整盘移动到目标库位，不支持按数量拆分。
      </el-alert>
      <el-form :model="shelveForm" label-width="90px">
        <el-form-item label="目标库位"><el-select v-model="shelveForm.location_id"><el-option v-for="l in locations" :key="l.id" :label="l.code" :value="l.id" /></el-select></el-form-item>
      </el-form>
      <template #footer><el-button @click="shelveDialog=false">取消</el-button><el-button type="primary" @click="submitShelve">确定</el-button></template>
    </el-dialog>

    <el-dialog v-model="moveDialog" title="整盘移库" width="450px">
      <el-alert type="info" :closable="false" show-icon style="margin-bottom:12px">
        盘 {{ current?.spool_no }} 当前位于 {{ current?.location_code }}。
      </el-alert>
      <el-form :model="moveForm" label-width="90px">
        <el-form-item label="目标库位"><el-select v-model="moveForm.to_location_id"><el-option v-for="l in locations" :key="l.id" :label="l.code" :value="l.id" /></el-select></el-form-item>
      </el-form>
      <template #footer><el-button @click="moveDialog=false">取消</el-button><el-button type="primary" @click="submitMove">确定</el-button></template>
    </el-dialog>

    <el-dialog v-model="locDialog" title="库位管理" width="700px">
      <el-button size="small" type="primary" style="margin-bottom:10px" @click="addLoc">新增库位</el-button>
      <el-table :data="locations" stripe>
        <el-table-column prop="code" label="库位编码" />
        <el-table-column prop="zone" label="区" />
        <el-table-column prop="rack" label="架" />
        <el-table-column prop="level" label="层" />
        <el-table-column prop="position" label="位" />
        <el-table-column label="操作"><template #default="{row}"><el-button size="small" @click="editLoc(row)">编辑</el-button></template></el-table-column>
      </el-table>
      <el-dialog v-model="locEditDialog" title="库位" width="450px" append-to-body>
        <el-form :model="locForm" label-width="80px">
          <el-form-item label="编码"><el-input v-model="locForm.code" /></el-form-item>
          <el-form-item label="区"><el-input v-model="locForm.zone" /></el-form-item>
          <el-form-item label="架"><el-input v-model="locForm.rack" /></el-form-item>
          <el-form-item label="层"><el-input v-model="locForm.level" /></el-form-item>
          <el-form-item label="位"><el-input v-model="locForm.position" /></el-form-item>
        </el-form>
        <template #footer><el-button @click="locEditDialog=false">取消</el-button><el-button type="primary" @click="saveLoc">确定</el-button></template>
      </el-dialog>
    </el-dialog>
  </div>
</template>
<script setup>
import { ref, computed, onMounted } from 'vue'
import api from '../api'
import { isReadOnly } from '../utils/permission'
const readOnly = computed(() => isReadOnly())
const list = ref([]), projects = ref([]), locations = ref([]), filter = ref({})
const statusMap = { stored: '在库', processing: '加工中', shipped: '已出库' }
const statusText = (s) => statusMap[s] || s || '—'
const progressText = (p) => ({ unprocessed: '未加工', processing: '加工中', done: '完成加工' }[p] || '—')
const progressTagType = (p) => ({ unprocessed: 'info', processing: 'warning', done: 'success' }[p] || 'info')
const shelveDialog = ref(false), shelveForm = ref({}), current = ref(null)
const moveDialog = ref(false), moveForm = ref({})
const locDialog = ref(false), locEditDialog = ref(false), locForm = ref({}), locEditId = ref(null)
const load = async () => { const r = await api.get('/inventory', { params: filter.value }); list.value = r.data || [] }
const loadLocs = async () => { const r = await api.get('/inventory/locations'); locations.value = r.data || [] }
const openShelve = (row) => { current.value = row; shelveForm.value = {}; shelveDialog.value = true }
const submitShelve = async () => { await api.post('/inventory/shelve', { batch_id: current.value.batch_id, ...shelveForm.value }); shelveDialog.value=false; load() }
const openMove = (row) => { current.value = row; moveForm.value = {}; moveDialog.value = true }
const submitMove = async () => { await api.post('/inventory/move', { batch_id: current.value.batch_id, ...moveForm.value }); moveDialog.value=false; load() }
const openLocations = () => { locDialog.value = true; loadLocs() }
const addLoc = () => { locEditId.value=null; locForm.value={}; locEditDialog.value=true }
const editLoc = (row) => { locEditId.value=row.id; locForm.value={...row}; locEditDialog.value=true }
const saveLoc = async () => { await api.post('/inventory/locations', locForm.value); locEditDialog.value=false; loadLocs() }
onMounted(async () => { const [p] = await Promise.all([api.get('/basic/projects', { params: { status: 1 } })]); projects.value=p.data||[]; load(); loadLocs() })
</script>
