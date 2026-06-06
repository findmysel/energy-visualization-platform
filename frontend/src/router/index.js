import { createRouter, createWebHashHistory } from 'vue-router'

// 导入视图组件
import Login from '../views/Login.vue'
import Dashboard from '../views/Dashboard.vue'
import MapView from '../views/MapView.vue'
import UserManagement from '../views/UserManagement.vue'

// 路由配置
const routes = [
  {
    path: '/',
    redirect: '/dashboard'
  },
  {
    path: '/login',
    name: 'Login',
    component: Login,
    meta: {
      title: '登录 - 能源数据可视化平台',
      requiresAuth: false,
      hideNavigation: true
    }
  },
  {
    path: '/dashboard',
    name: 'Dashboard',
    component: Dashboard,
    meta: {
      title: '仪表盘 - 能源数据可视化平台',
      requiresAuth: true,
      icon: 'fas fa-tachometer-alt'
    }
  },
  {
    path: '/map',
    name: 'MapView',
    component: MapView,
    meta: {
      title: '地图视图 - 能源数据可视化平台',
      requiresAuth: true,
      icon: 'fas fa-map-marked-alt'
    }
  },
  {
    path: '/users',
    name: 'UserManagement',
    component: UserManagement,
    meta: {
      title: '用户管理 - 能源数据可视化平台',
      requiresAuth: true,
      requiresAdmin: true,
      icon: 'fas fa-users-cog'
    }
  },
  {
    path: '/chart',
    name: 'ChartAnalysis',
    component: () => import('../views/ChartAnalysis.vue').catch(() => {
      console.error('ChartAnalysis组件加载失败，使用默认组件')
      return {
        template: `
          <div class="min-h-screen bg-gray-900 flex items-center justify-center">
            <div class="text-center">
              <div class="w-20 h-20 bg-red-600 rounded-full flex items-center justify-center mx-auto mb-6">
                <i class="fas fa-chart-line text-white text-3xl"></i>
              </div>
              <h1 class="text-2xl font-bold text-white mb-4">图表分析</h1>
              <p class="text-gray-400 mb-6">组件正在开发中，敬请期待...</p>
              <router-link to="/dashboard" class="bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg transition-colors duration-200">
                返回仪表盘
              </router-link>
            </div>
          </div>
        `
      }
    }),
    meta: {
      title: '图表分析 - 能源数据可视化平台',
      requiresAuth: true,
      icon: 'fas fa-chart-line'
    }
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('../views/NotFound.vue').catch(() => {
      console.error('NotFound组件加载失败，使用默认404页面')
      return {
        template: `
          <div class="min-h-screen bg-gray-900 flex items-center justify-center">
            <div class="text-center max-w-md mx-4">
              <div class="w-20 h-20 bg-red-600 rounded-full flex items-center justify-center mx-auto mb-6 animate__animated animate__bounce">
                <i class="fas fa-exclamation-triangle text-white text-3xl"></i>
              </div>
              <h1 class="text-6xl font-bold text-white mb-4">404</h1>
              <h2 class="text-2xl font-semibold text-gray-300 mb-4">页面未找到</h2>
              <p class="text-gray-400 mb-8">抱歉，您访问的页面不存在或已被移除。</p>
              <div class="space-y-4">
                <router-link 
                  to="/dashboard" 
                  class="inline-block bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg transition-colors duration-200 mr-4"
                >
                  <i class="fas fa-home mr-2"></i>
                  返回首页
                </router-link>
                <button 
                  @click="$router.go(-1)" 
                  class="inline-block bg-gray-600 hover:bg-gray-700 text-white px-6 py-3 rounded-lg transition-colors duration-200"
                >
                  <i class="fas fa-arrow-left mr-2"></i>
                  返回上页
                </button>
              </div>
            </div>
          </div>
        `
      }
    }),
    meta: {
      title: '页面未找到 - 能源数据可视化平台',
      requiresAuth: false
    }
  }
]

// 创建路由实例
const router = createRouter({
  history: createWebHashHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition
    } else {
      return { top: 0 }
    }
  }
})

// 获取用户认证状态
const getAuthState = () => {
  try {
    const token = localStorage.getItem('auth_token')
    const user = localStorage.getItem('user_info')
    
    if (!token || !user) {
      return { isAuthenticated: false, user: null }
    }

    // 简单的token过期检查
    try {
      const tokenData = JSON.parse(atob(token.split('.')[1]))
      const currentTime = Date.now() / 1000
      
      if (tokenData.exp && tokenData.exp < currentTime) {
        localStorage.removeItem('auth_token')
        localStorage.removeItem('user_info')
        return { isAuthenticated: false, user: null }
      }
    } catch (tokenError) {
      console.warn('Token解析失败，可能是非JWT格式:', tokenError)
      // 如果token不是JWT格式，仍然认为用户已登录
    }

    return {
      isAuthenticated: true,
      user: JSON.parse(user)
    }
  } catch (error) {
    console.error('认证状态检查失败:', error)
    localStorage.removeItem('auth_token')
    localStorage.removeItem('user_info')
    return { isAuthenticated: false, user: null }
  }
}

// 防循环重定向记录
const redirectHistory = new Map()
const MAX_REDIRECT_COUNT = 3
const REDIRECT_TIMEOUT = 5000

// 清理过期的重定向记录
const cleanupRedirectHistory = () => {
  const now = Date.now()
  for (const [key, data] of redirectHistory.entries()) {
    if (now - data.timestamp > REDIRECT_TIMEOUT) {
      redirectHistory.delete(key)
    }
  }
}

// 路由守卫
router.beforeEach((to, from, next) => {
  try {
    // 清理过期的重定向记录
    cleanupRedirectHistory()

    // 防循环重定向机制
    const redirectKey = `${from.path}->${to.path}`
    const now = Date.now()
    
    if (redirectHistory.has(redirectKey)) {
      const redirectData = redirectHistory.get(redirectKey)
      if (now - redirectData.timestamp < REDIRECT_TIMEOUT) {
        redirectData.count++
        if (redirectData.count >= MAX_REDIRECT_COUNT) {
          console.warn('检测到路由循环重定向，停止跳转:', redirectKey)
          redirectHistory.delete(redirectKey)
          next(false)
          return
        }
      } else {
        // 重置计数
        redirectHistory.set(redirectKey, { count: 1, timestamp: now })
      }
    } else {
      redirectHistory.set(redirectKey, { count: 1, timestamp: now })
    }

    // 设置页面标题
    if (to.meta.title) {
      document.title = to.meta.title
    }

    // 获取认证状态
    const { isAuthenticated, user } = getAuthState()

    // 如果路由需要认证但用户未登录
    if (to.meta.requiresAuth && !isAuthenticated) {
      if (to.path !== '/login') {
        next({
          path: '/login',
          query: { redirect: to.fullPath }
        })
        return
      }
    }

    // 如果用户已登录但访问登录页
    if (to.path === '/login' && isAuthenticated) {
      const redirectPath = to.query.redirect || '/dashboard'
      // 防止重定向到登录页本身
      if (redirectPath === '/login') {
        next('/dashboard')
      } else {
        next(redirectPath)
      }
      return
    }

    // 检查管理员权限
    if (to.meta.requiresAdmin && (!user || user.role !== 'admin')) {
      next({
        path: '/dashboard',
        query: { error: 'insufficient_permissions' }
      })
      return
    }

    // 根路径重定向
    if (to.path === '/') {
      if (isAuthenticated) {
        next('/dashboard')
      } else {
        next('/login')
      }
      return
    }

    next()
  } catch (error) {
    console.error('路由守卫执行失败:', error)
    // 安全回退
    if (to.path !== '/login') {
      next('/login')
    } else {
      next()
    }
  }
})

// 路由后置守卫
router.afterEach((to, from) => {
  try {
    // 清理错误状态
    if (to.query.error) {
      const query = { ...to.query }
      delete query.error
      
      setTimeout(() => {
        router.replace({
          path: to.path,
          query: Object.keys(query).length > 0 ? query : undefined
        }).catch(err => {
          console.warn('清理错误状态失败:', err)
        })
      }, 3000)
    }

    // 页面加载完成后的处理
    setTimeout(() => {
      // 添加页面切换动画类
      const app = document.getElementById('app')
      if (app) {
        app.classList.add('animate__animated', 'animate__fadeIn')
        setTimeout(() => {
          app.classList.remove('animate__animated', 'animate__fadeIn')
        }, 500)
      }
    }, 100)
  } catch (error) {
    console.error('路由后置守卫执行失败:', error)
  }
})

// 路由错误处理
router.onError((error) => {
  console.error('路由错误:', error)
  
  // 尝试恢复到安全页面
  const { isAuthenticated } = getAuthState()
  const fallbackPath = isAuthenticated ? '/dashboard' : '/login'
  
  router.push(fallbackPath).catch(err => {
    console.error('路由恢复失败:', err)
    // 强制刷新页面作为最后手段
    try {
      window.location.href = window.location.origin + '/#' + fallbackPath
    } catch (locationError) {
      console.error('页面跳转失败:', locationError)
      window.location.reload()
    }
  })
})

// 导出路由实例和工具函数
export default router

// 导出导航菜单配置
export const navigationMenus = [
  {
    name: 'Dashboard',
    path: '/dashboard',
    icon: 'fas fa-tachometer-alt',
    title: '仪表盘',
    requiresAuth: true
  },
  {
    name: 'MapView',
    path: '/map',
    icon: 'fas fa-map-marked-alt',
    title: '地图视图',
    requiresAuth: true
  },
  {
    name: 'ChartAnalysis',
    path: '/chart',
    icon: 'fas fa-chart-line',
    title: '图表分析',
    requiresAuth: true
  },
  {
    name: 'UserManagement',
    path: '/users',
    icon: 'fas fa-users-cog',
    title: '用户管理',
    requiresAuth: true,
    requiresAdmin: true
  }
]

// 导出路由工具函数
export const routerUtils = {
  // 检查当前用户是否有权限访问指定路由
  hasPermission(routeName) {
    const route = routes.find(r => r.name === routeName)
    if (!route) return false

    const { isAuthenticated, user } = getAuthState()
    
    if (route.meta.requiresAuth && !isAuthenticated) {
      return false
    }
    
    if (route.meta.requiresAdmin && (!user || user.role !== 'admin')) {
      return false
    }
    
    return true
  },

  // 安全导航函数
  safeNavigate(path, options = {}) {
    try {
      const { replace = false, query = {} } = options
      const method = replace ? 'replace' : 'push'
      
      return router[method]({
        path,
        query: Object.keys(query).length > 0 ? query : undefined
      }).catch(err => {
        console.error('导航失败:', err)
        // 如果导航失败，尝试使用window.location
        if (replace) {
          window.location.replace(`/#${path}`)
        } else {
          window.location.href = `/#${path}`
        }
        return Promise.reject(err)
      })
    } catch (error) {
      console.error('导航失败:', error)
      return Promise.reject(error)
    }
  },

  // 获取面包屑导航
  getBreadcrumbs(currentRoute) {
    const breadcrumbs = []
    const pathArray = currentRoute.path.split('/').filter(Boolean)
    
    let currentPath = ''
    pathArray.forEach(segment => {
      currentPath += `/${segment}`
      const route = routes.find(r => r.path === currentPath)
      if (route && route.meta.title) {
        breadcrumbs.push({
          name: route.name,
          path: currentPath,
          title: route.meta.title.split(' - ')[0]
        })
      }
    })
    
    return breadcrumbs
  },

  // 检查路由是否存在
  routeExists(path) {
    return routes.some(route => route.path === path)
  },

  // 获取当前用户可访问的菜单
  getAccessibleMenus() {
    const { isAuthenticated, user } = getAuthState()
    
    return navigationMenus.filter(menu => {
      if (menu.requiresAuth && !isAuthenticated) {
        return false
      }
      if (menu.requiresAdmin && (!user || user.role !== 'admin')) {
        return false
      }
      return true
    })
  }
}