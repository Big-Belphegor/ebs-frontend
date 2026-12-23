import { createRouter, createWebHistory } from 'vue-router'
import Layout from '../layout/index.vue'
import { canAccess, currentRole, homePath, VALID_ROLES } from '../utils/permission'

const routes = [
  { path: '/login', name: 'Login', component: () => import('../views/Login.vue') },
  {
    path: '/', component: Layout, redirect: '/dashboard',
    children: [
      { path: 'dashboard', name: 'Dashboard', component: () => import('../views/Dashboard.vue'), meta: { title: '首页看板' } },
      { path: 'projects', name: 'Projects', component: () => import('../views/Crud.vue'), meta: { title: '项目管理', resource: 'projects' } },
      { path: 'customers', name: 'Customers', component: () => import('../views/Crud.vue'), meta: { title: '甲方管理', resource: 'customers' } },
      { path: 'customer-materials', name: 'CustomerMaterials', component: () => import('../views/CustomerMaterials.vue'), meta: { title: '客户物料' } },
      { path: 'internal-materials', name: 'InternalMaterials', component: () => import('../views/InternalMaterials.vue'), meta: { title: '内部物料' } },
      { path: 'mappings', name: 'Mappings', component: () => import('../views/Mappings.vue'), meta: { title: '映射配置' } },
      { path: 'routes', name: 'Routes', component: () => import('../views/Routes.vue'), meta: { title: '工艺路线' } },
      { path: 'import', name: 'Import', component: () => import('../views/Import.vue'), meta: { title: '待接收清单导入' } },
      { path: 'notices', name: 'Notices', component: () => import('../views/Notices.vue'), meta: { title: '待接收清单' } },
      { path: 'inventory', name: 'Inventory', component: () => import('../views/Inventory.vue'), meta: { title: '库存与库位' } },
      { path: 'work-orders', name: 'WorkOrders', component: () => import('../views/WorkOrders.vue'), meta: { title: '加工工单' } },
      { path: 'outbound', name: 'Outbound', component: () => import('../views/Outbound.vue'), meta: { title: '出库管理' } },
      { path: 'quotations', name: 'Quotations', component: () => import('../views/Quotations.vue'), meta: { title: '报价管理' } },
      { path: 'scan-records', name: 'ScanRecords', component: () => import('../views/ScanRecords.vue'), meta: { title: '待处理扫码' } },
      { path: 'reports', name: 'Reports', component: () => import('../views/Reports.vue'), meta: { title: '多维统计' } },
      { path: 'users', name: 'Users', component: () => import('../views/Users.vue'), meta: { title: '用户权限' } },
    ]
  },
]

const router = createRouter({ history: createWebHistory(), routes })

router.beforeEach((to, from, next) => {
  const token = localStorage.getItem('ebs_token')
  const role = currentRole()
  if (to.path === '/login') {
    if (token && VALID_ROLES.includes(role)) return next(homePath(role))
    return next()
  }
  if (!token) return next('/login')
  if (!VALID_ROLES.includes(role)) {
    localStorage.removeItem('ebs_token')
    localStorage.removeItem('ebs_user')
    return next('/login')
  }
  const path = to.path.replace(/^\//, '')
  if (!canAccess(path, role)) return next(homePath(role))
  next()
})

export default router
