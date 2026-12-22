<template>
  <div>
    <el-card>
      <template #header>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span>库存列表</span>
          <div>
            <el-select v-model="filter.project_id" placeholder="项目" clearable style="width:150px;margin-right:8px" @change="load"><el-option v-for="p in projects" :key="p.id" :label="p.name" :value="p.id" /></el-select>
            <el-button size="small" @click="openLocations">库位管理</el-button>
          </div>
        </div>
      </template>
      <el-table :data="list" stripe>
        <el-table-column prop="batch_id" label="批次ID" />
        <el-table-column prop="internal_material_id" label="内部物料名称">
          <template #default="{ row }">{{ internalMaterialName(row.internal_material_id) }}</template>
        </el-table-column>
        <el-table-column prop="location_id" label="库位名称">
          <template #default="{ row }">{{ locationName(row.location_id) }}</template>
        </el-table-column>
        <el-table-column prop="qty" label="在库数量" />
        <el-table-column prop="available_qty" label="可用数量" />
        <el-table-column prop="locked_qty" label="锁定数量" />
        <el-table-column label="创建时间" width="170"><template #default="{ row }">{{ fmtTime(row.created_at) }}</template></el-table-column>
        <el-table-column label="修改时间" width="170"><template #default="{ row }">{{ fmtTime(row.updated_at) }}</template></el-table-column>
        <el-table-column label="操作" width="180">
          <template #default="{ row }">
            <el-button size="small" @click="openShelve(row)">上架</el-button>
            <el-button size="small" @click="openMove(row)">移库</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="shelveDialog" title="上架" width="450px">
      <el-form :model="shelveForm" label-width="90px">
        <el-form-item label="目标库位"><el-select v-model="shelveForm.location_id"><el-option v-for="l in locations" :key="l.id" :label="l.code" :value="l.id" /></el-select></el-form-item>
        <el-form-item label="数量"><el-input-number v-model="shelveForm.qty" :min="0" :precision="3" /></el-form-item>
      </el-form>
      <template #footer><el-button @click="shelveDialog=false">取消</el-button><el-button type="primary" @click="submitShelve">确定</el-button></template>
    </el-dialog>

    <el-dialog v-model="moveDialog" title="移库" width="450px">
      <el-form :model="moveForm" label-width="90px">
        <el-form-item label="目标库位"><el-select v-model="moveForm.to_location_id"><el-option v-for="l in locations" :key="l.id" :label="l.code" :value="l.id" /></el-select></el-form-item>
        <el-form-item label="数量"><el-input-number v-model="moveForm.qty" :min="0" :precision="3" /></el-form-item>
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
import { ref, onMounted } from 'vue'
import api, { fmtTime } from '../api'
const list = ref([]), projects = ref([]), locations = ref([]), ims = ref([]), filter = ref({})
const internalMaterialName = (id) => ims.value.find(m => m.id === id)?.name || (id ? `#${id}` : '—')
const locationName = (id) => locations.value.find(l => l.id === id)?.code || (id ? `#${id}` : '—')
const shelveDialog = ref(false), shelveForm = ref({}), current = ref(null)
const moveDialog = ref(false), moveForm = ref({})
const locDialog = ref(false), locEditDialog = ref(false), locForm = ref({}), locEditId = ref(null)
const load = async () => { const r = await api.get('/inventory', { params: filter.value }); list.value = r.data || [] }
const loadLocs = async () => { const r = await api.get('/inventory/locations'); locations.value = r.data || [] }
const openShelve = (row) => { current.value = row; shelveForm.value = { qty: Number(row.available_qty) }; shelveDialog.value = true }
const submitShelve = async () => { await api.post('/inventory/shelve', { batch_id: current.value.batch_id, ...shelveForm.value }); shelveDialog.value=false; load() }
const openMove = (row) => { current.value = row; moveForm.value = { from_location_id: row.location_id, batch_id: row.batch_id, qty: Number(row.available_qty) }; moveDialog.value = true }
const submitMove = async () => { await api.post('/inventory/move', moveForm.value); moveDialog.value=false; load() }
const openLocations = () => { locDialog.value = true; loadLocs() }
const addLoc = () => { locEditId.value=null; locForm.value={}; locEditDialog.value=true }
const editLoc = (row) => { locEditId.value=row.id; locForm.value={...row}; locEditDialog.value=true }
const saveLoc = async () => { await api.post('/inventory/locations', locForm.value); locEditDialog.value=false; loadLocs() }
onMounted(async () => { const [p,i] = await Promise.all([api.get('/basic/projects'), api.get('/materials/internal')]); projects.value=p.data||[]; ims.value=i.data||[]; load(); loadLocs() })
</script>
