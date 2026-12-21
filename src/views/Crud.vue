<template>
  <div>
    <el-card>
      <template #header>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span>{{ title }}</span>
          <el-button type="primary" size="small" @click="openDialog()">新增</el-button>
        </div>
      </template>
      <el-table :data="list" stripe v-loading="loading">
        <el-table-column v-for="c in columns" :key="c.prop" :prop="c.prop" :label="c.label">
          <template v-if="c.prop==='status'" #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'">{{ row.status === 1 ? '在线' : '下线' }}</el-tag>
          </template>
          <template v-else-if="c.prop==='customer_id'" #default="{ row }">
            {{ customerName(row.customer_id) }}
          </template>
          <template v-else-if="c.prop==='project_ids'" #default="{ row }">
            {{ projectNames(row.project_ids) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="160">
          <template #default="{ row }">
            <el-button size="small" @click="openDialog(row)">编辑</el-button>
            <el-button size="small" type="danger" @click="remove(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="dialog" :title="editId ? '编辑' + title : '新增' + title" width="500px">
      <el-form :model="form" label-width="90px">
        <el-form-item v-for="c in columns" :key="c.prop" :label="c.label">
          <el-select v-if="c.prop==='status'" v-model="form.status" style="width:100%">
            <el-option label="在线" :value="1" />
            <el-option label="下线" :value="0" />
          </el-select>
          <el-select v-else-if="c.prop==='customer_id'" v-model="form.customer_id" clearable filterable placeholder="请选择甲方" style="width:100%">
            <el-option v-for="cu in customers" :key="cu.id" :label="cu.name" :value="cu.id" />
          </el-select>
          <el-select v-else-if="c.prop==='project_ids'" v-model="form.project_ids" multiple disabled placeholder="由项目管理侧关联（只读）" style="width:100%">
            <el-option v-for="p in activeProjects" :key="p.id" :label="p.name" :value="p.id" />
          </el-select>
          <el-input v-else v-model="form[c.prop]" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialog=false">取消</el-button>
        <el-button type="primary" @click="save">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="deleteDialog" title="删除甲方确认" width="460px">
      <p style="margin:0 0 12px;color:#606266;line-height:1.6">
        甲方「<b>{{ pendingDelete?.name }}</b>」存在关联项目，删除将同时删除所有关联项目。请输入甲方名称以确认此项危险操作。
      </p>
      <el-input v-model="deleteConfirmName" placeholder="请输入甲方名称" @keyup.enter="confirmDelete" />
      <template #footer>
        <el-button @click="deleteDialog=false">取消</el-button>
        <el-button type="danger" @click="confirmDelete">确认删除</el-button>
      </template>
    </el-dialog>
  </div>
</template>
<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import api from '../api'
const route = useRoute()
const resource = computed(() => route.meta.resource)
const config = {
  projects: {
    title: '项目', path: '/basic/projects',
    columns: [
      { prop: 'name', label: '项目名称' },
      { prop: 'code', label: '项目编码' },
      { prop: 'customer_id', label: '关联甲方' },
      { prop: 'description', label: '描述' },
      { prop: 'status', label: '状态' },
    ],
  },
  customers: {
    title: '甲方', path: '/basic/customers',
    columns: [
      { prop: 'name', label: '甲方名称' },
      { prop: 'code', label: '编码' },
      { prop: 'contact', label: '联系人' },
      { prop: 'phone', label: '电话' },
      { prop: 'project_ids', label: '关联项目' },
    ],
  },
}
const cfg = computed(() => config[resource.value])
const title = computed(() => cfg.value?.title || '')
const columns = computed(() => cfg.value?.columns || [])
const list = ref([])
const loading = ref(false)
const dialog = ref(false)
const editId = ref(null)
const form = ref({})
const allProjects = ref([])
const customers = ref([])
const deleteDialog = ref(false)
const pendingDelete = ref(null)
const deleteConfirmName = ref('')

// 关联下拉只展示在线项目；项目列表本身仍展示下线项目
const activeProjects = computed(() => allProjects.value.filter(p => p.status === 1))
const customerName = (id) => customers.value.find(c => c.id === id)?.name || (id ? `#${id}` : '—')
const projectNames = (ids) => {
  if (!Array.isArray(ids) || !ids.length) return '—'
  return ids.map(id => allProjects.value.find(p => p.id === id)?.name || `#${id}`).join('、')
}

const loadRefs = async () => {
  const [p, c] = await Promise.all([api.get('/basic/projects'), api.get('/basic/customers')])
  allProjects.value = p.data || []
  customers.value = c.data || []
}
const load = async () => {
  loading.value = true
  try { const r = await api.get(cfg.value.path); list.value = r.data || [] }
  finally { loading.value = false }
}
const openDialog = (row) => {
  editId.value = row?.id || null
  if (row) {
    form.value = { ...row }
  } else {
    form.value = resource.value === 'projects'
      ? { status: 1, customer_id: null }
      : { project_ids: [] }
  }
  dialog.value = true
}
const save = async () => {
  const data = { ...form.value }
  if (resource.value === 'projects') {
    data.status = (data.status === undefined || data.status === null || data.status === '') ? 1 : Number(data.status)
    if (!data.customer_id) data.customer_id = null
  }
  if (editId.value) await api.put(`${cfg.value.path}/${editId.value}`, data)
  else await api.post(cfg.value.path, data)
  dialog.value = false
  await loadRefs()
  await load()
}
const remove = async (row) => {
  try {
    await api.delete(`${cfg.value.path}/${row.id}`)
    await loadRefs(); await load()
  } catch (e) {
    // 409：甲方存在关联项目，需要输入名称二次确认
    if (e?.response?.status === 409) {
      pendingDelete.value = row
      deleteConfirmName.value = ''
      deleteDialog.value = true
    }
  }
}
const confirmDelete = async () => {
  try {
    await api.delete(`${cfg.value.path}/${pendingDelete.value.id}`, {
      params: { confirm_name: deleteConfirmName.value },
    })
    deleteDialog.value = false
    pendingDelete.value = null
    await loadRefs(); await load()
  } catch (e) {
    // 名称不匹配等错误由 api 拦截器提示，保持弹窗打开供重试
  }
}
onMounted(async () => { await loadRefs(); await load() })
</script>
