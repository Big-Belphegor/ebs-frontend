<template>
  <div>
    <el-row :gutter="20">
      <el-col :span="6"><el-card><div class="stat"><div class="num">{{ stats.notices || 0 }}</div><div class="label">待接收清单</div></div></el-card></el-col>
      <el-col :span="6"><el-card><div class="stat"><div class="num">{{ stats.scan || 0 }}</div><div class="label">待处理扫码</div></div></el-card></el-col>
      <el-col :span="6"><el-card><div class="stat"><div class="num">{{ stats.quotes || 0 }}</div><div class="label">草稿报价单</div></div></el-card></el-col>
      <el-col :span="6"><el-card><div class="stat"><div class="num">{{ stats.orders || 0 }}</div><div class="label">待出库单</div></div></el-card></el-col>
    </el-row>
    <el-card style="margin-top:20px">
      <template #header>系统说明</template>
      <p>本系统用于管理甲方来料的接收、分类存放、加工及出库，支持按项目/批次多维统计与报价管理。</p>
      <p style="color:#999;margin-top:8px">请从左侧菜单开始操作：先配置项目、甲方及物料映射，再导入待接收清单。</p>
    </el-card>
  </div>
</template>
<script setup>
import { ref, onMounted } from 'vue'
import api from '../api'
const stats = ref({})
onMounted(async () => {
  try {
    const [n, s, q, o] = await Promise.all([
      api.get('/inbound/notices', { params: { status: 'pending' } }),
      api.get('/scan/records', { params: { status: 'pending' } }),
      api.get('/quotations'),
      api.get('/outbound/orders'),
    ])
    stats.value = {
      notices: (n.data || []).length,
      scan: (s.data || []).length,
      quotes: (q.data || []).filter(x => x.status === 'draft').length,
      orders: (o.data || []).filter(x => x.status !== 'shipped' && x.status !== 'withdrawn').length,
    }
  } catch (e) {}
})
</script>
<style scoped>
.stat { text-align:center;padding:10px; }
.num { font-size:32px;font-weight:bold;color:#409eff; }
.label { color:#666;margin-top:8px; }
</style>
