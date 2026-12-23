// 角色与菜单权限定义（与后端 app/auth.py 保持一致）
export const ROLE_ADMIN = 'admin'
export const ROLE_WAREHOUSE = 'warehouse'
export const ROLE_VIEWER = 'viewer'
export const VALID_ROLES = [ROLE_ADMIN, ROLE_WAREHOUSE, ROLE_VIEWER]

export const ROLE_OPTIONS = [
  { label: '管理员', value: ROLE_ADMIN },
  { label: '仓储', value: ROLE_WAREHOUSE },
  { label: '查看', value: ROLE_VIEWER },
]

export const ROLE_LABELS = {
  [ROLE_ADMIN]: '管理员',
  [ROLE_WAREHOUSE]: '仓储',
  [ROLE_VIEWER]: '查看',
}

// 菜单分组与路由的对应关系
export const MENU_GROUPS = {
  dashboard: ['dashboard'],
  grp1: ['projects', 'customers', 'customer-materials', 'internal-materials', 'mappings', 'routes'],
  grp2: ['import', 'notices', 'inventory', 'work-orders', 'outbound'],
  grp3: ['quotations', 'scan-records', 'reports', 'users'],
}

// 管理员：全部菜单；仓储：仅仓储作业；查看：首页看板 + 仓储作业（只读）
export const ROLE_MENUS = {
  [ROLE_ADMIN]: ['dashboard', 'grp1', 'grp2', 'grp3'],
  [ROLE_WAREHOUSE]: ['grp2'],
  [ROLE_VIEWER]: ['dashboard', 'grp2'],
}

export const HOME_BY_ROLE = {
  [ROLE_ADMIN]: '/dashboard',
  [ROLE_WAREHOUSE]: '/notices',
  [ROLE_VIEWER]: '/dashboard',
}

export function currentRole() {
  const user = JSON.parse(localStorage.getItem('ebs_user') || 'null')
  return user?.role || ''
}

export function canSeeMenu(group, role = currentRole()) {
  return (ROLE_MENUS[role] || []).includes(group)
}

export function allowedPaths(role = currentRole()) {
  return (ROLE_MENUS[role] || []).flatMap(g => MENU_GROUPS[g] || [])
}

export function canAccess(path, role = currentRole()) {
  if (role === ROLE_ADMIN) return true
  return allowedPaths(role).includes(path)
}

export function isReadOnly(role = currentRole()) {
  return role === ROLE_VIEWER
}

export function homePath(role = currentRole()) {
  return HOME_BY_ROLE[role] || '/dashboard'
}
