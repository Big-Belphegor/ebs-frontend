<template>
  <el-container style="height:100vh">
    <el-aside width="220px" style="background:#001529;overflow-y:auto">
      <div class="logo">EBS 管理系统</div>
      <el-menu :default-active="$route.path" router background-color="#001529" text-color="#bfcbd9" active-text-color="#ffd04b"
               :default-openeds="['grp1','grp2','grp3']">
        <el-menu-item v-if="canSeeMenu('dashboard', role)" index="/dashboard"><el-icon><DataLine /></el-icon>首页看板</el-menu-item>
        <el-sub-menu v-if="canSeeMenu('grp1', role)" index="grp1">
          <template #title><el-icon><Setting /></el-icon>基础数据</template>
          <el-menu-item index="/projects">项目管理</el-menu-item>
          <el-menu-item index="/customers">甲方管理</el-menu-item>
          <el-menu-item index="/customer-materials">客户物料</el-menu-item>
          <el-menu-item index="/internal-materials">内部物料</el-menu-item>
          <el-menu-item index="/mappings">映射配置</el-menu-item>
          <el-menu-item index="/routes">工艺路线</el-menu-item>
        </el-sub-menu>
        <el-sub-menu v-if="canSeeMenu('grp2', role)" index="grp2">
          <template #title><el-icon><Box /></el-icon>仓储作业</template>
          <el-menu-item index="/import">清单导入</el-menu-item>
          <el-menu-item index="/notices">待接收清单</el-menu-item>
          <el-menu-item index="/inventory">库存与库位</el-menu-item>
          <el-menu-item index="/work-orders">加工工单</el-menu-item>
          <el-menu-item index="/outbound">出库管理</el-menu-item>
        </el-sub-menu>
        <el-sub-menu v-if="canSeeMenu('grp3', role)" index="grp3">
          <template #title><el-icon><Document /></el-icon>业务与报表</template>
          <el-menu-item index="/quotations">报价管理</el-menu-item>
          <el-menu-item index="/scan-records">待处理扫码</el-menu-item>
          <el-menu-item index="/reports">多维统计</el-menu-item>
          <el-menu-item index="/users">用户权限</el-menu-item>
        </el-sub-menu>
      </el-menu>
    </el-aside>
    <el-container>
      <el-header style="background:#fff;border-bottom:1px solid #e5e5e5;display:flex;align-items:center;justify-content:space-between">
        <span style="font-size:16px;font-weight:600">{{ $route.meta.title || 'EBS' }}</span>
        <div>
          <span style="margin-right:15px;color:#666">{{ user?.real_name || user?.username }}（{{ ROLE_LABELS[user?.role] || user?.role }}）</span>
          <el-button size="small" @click="logout">退出</el-button>
        </div>
      </el-header>
      <el-main style="background:#f0f2f5;padding:20px">
        <router-view :key="$route.fullPath" />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { canSeeMenu, currentRole, ROLE_LABELS } from '../utils/permission'
const route = useRoute()
const router = useRouter()
const user = ref(JSON.parse(localStorage.getItem('ebs_user') || 'null'))
const role = ref(currentRole())
watch(() => route.fullPath, () => { role.value = currentRole(); user.value = JSON.parse(localStorage.getItem('ebs_user') || 'null') })
const logout = () => {
  localStorage.removeItem('ebs_token')
  localStorage.removeItem('ebs_user')
  router.push('/login')
}
</script>

<style scoped>
.logo { height:60px;line-height:60px;text-align:center;color:#ffd04b;font-size:18px;font-weight:bold;border-bottom:1px solid #002140; }
</style>
