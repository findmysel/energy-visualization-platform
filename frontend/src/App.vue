<template>
  <div id="app" class="min-h-screen bg-gray-900">
    <!-- 全局加载状态 -->
    <div
      v-if="globalLoading"
      class="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 animate__animated animate__fadeIn"
    >
      <div class="text-center">
        <div class="animate-spin rounded-full h-16 w-16 border-b-2 border-yellow-400 mx-auto mb-4"></div>
        <p class="text-white text-lg">系统初始化中...</p>
      </div>
    </div>

    <!-- 导航栏 -->
    <nav
      v-if="showNavigation"
      class="bg-black bg-opacity-90 backdrop-blur-sm border-b border-gray-700 sticky top-0 z-40"
    >
      <div class="container mx-auto px-6">
        <div class="flex items-center justify-between h-16">
          <!-- Logo和标题 -->
          <div class="flex items-center space-x-4">
            <router-link
              to="/dashboard"
              class="flex items-center space-x-3 hover:opacity-80 transition-opacity duration-200"
            >
              <div class="w-10 h-10 bg-gradient-to-r from-red-600 to-yellow-500 rounded-lg flex items-center justify-center">
                <i class="fas fa-bolt text-white text-lg"></i>
              </div>
              <div>
                <h1 class="text-white font-bold text-lg">能源数据平台</h1>
                <p class="text-gray-400 text-xs">Energy Visualization</p>
              </div>
            </router-link>
          </div>

          <!-- 导航菜单 -->
          <div class="hidden md:flex items-center space-x-1">
            <router-link
              v-for="menu in visibleMenus"
              :key="menu.name"
              :to="menu.path"
              :class="[
                'flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200',
                $route.name === menu.name
                  ? 'bg-gradient-to-r from-red-600 to-yellow-500 text-white shadow-lg'
                  : 'text-gray-300 hover:text-white hover:bg-gray-800'
              ]"
            >
              <i :class="menu.icon"></i>
              <span>{{ menu.title }}</span>
            </router-link>
          </div>

          <!-- 用户菜单 -->
          <div class="flex items-center space-x-4">
            <!-- 通知按钮 -->
            <button
              @click="showNotifications = !showNotifications"
              class="relative text-gray-400 hover:text-white transition-colors duration-200"
            >
              <i class="fas fa-bell text-lg"></i>
              <span
                v-if="unreadNotifications > 0"
                class="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center"
              >
                {{ unreadNotifications > 9 ? '9+' : unreadNotifications }}
              </span>
            </button>

            <!-- 用户头像和菜单 -->
            <div class="relative">
              <button
                @click.stop="showUserMenu = !showUserMenu"
                class="flex items-center space-x-3 text-gray-300 hover:text-white transition-colors duration-200"
              >
                <div class="w-8 h-8 bg-gradient-to-r from-red-500 to-yellow-500 rounded-full flex items-center justify-center">
                  <span class="text-white font-semibold text-sm">
                    {{ userInitial }}
                  </span>
                </div>
                <div class="hidden md:block text-left">
                  <p class="text-sm font-medium">{{ currentUser?.username || '用户' }}</p>
                  <p class="text-xs text-gray-400">{{ userRoleText }}</p>
                </div>
                <i class="fas fa-chevron-down text-xs"></i>
              </button>

              <!-- 用户下拉菜单 -->
              <transition
                enter-active-class="animate__animated animate__fadeInDown animate__faster"
                leave-active-class="animate__animated animate__fadeOutUp animate__faster"
              >
                <div
                  v-if="showUserMenu"
                  v-click-outside="() => showUserMenu = false"
                  class="absolute right-0 mt-2 w-56 bg-gray-800 rounded-lg shadow-2xl border border-gray-700 py-2 z-50"
                  style="top: 100%;"
                >
                  <div class="px-4 py-3 border-b border-gray-700">
                    <p class="text-white font-semibold text-sm">{{ currentUser?.username }}</p>
                    <p class="text-gray-400 text-xs mt-0.5">{{ currentUser?.role === 'admin' ? '管理员' : '普通用户' }}</p>
                  </div>
                  
                  <button
                    @click="handleLogout"
                    class="w-full flex items-center space-x-2 px-4 py-2.5 text-red-400 hover:text-red-300 hover:bg-gray-700 transition-colors duration-200"
                  >
                    <i class="fas fa-sign-out-alt w-4"></i>
                    <span class="text-sm">退出登录</span>
                  </button>
                </div>
              </transition>
            </div>

            <!-- 移动端菜单按钮 -->
            <button
              @click="showMobileMenu = !showMobileMenu"
              class="md:hidden text-gray-400 hover:text-white transition-colors duration-200"
            >
              <i :class="showMobileMenu ? 'fas fa-times' : 'fas fa-bars'"></i>
            </button>
          </div>
        </div>

        <!-- 移动端导航菜单 -->
        <div
          v-if="showMobileMenu"
          class="md:hidden border-t border-gray-700 py-4 animate__animated animate__slideInDown animate__faster"
        >
          <div class="space-y-2">
            <router-link
              v-for="menu in visibleMenus"
              :key="menu.name"
              :to="menu.path"
              :class="[
                'flex items-center space-x-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200',
                $route.name === menu.name
                  ? 'bg-gradient-to-r from-red-600 to-yellow-500 text-white'
                  : 'text-gray-300 hover:text-white hover:bg-gray-800'
              ]"
              @click="showMobileMenu = false"
            >
              <i :class="menu.icon"></i>
              <span>{{ menu.title }}</span>
            </router-link>
          </div>
        </div>
      </div>
    </nav>

    <!-- 通知面板 -->
    <div
      v-if="showNotifications"
      v-click-outside="() => showNotifications = false"
      class="fixed top-16 right-4 w-80 bg-gray-800 rounded-lg shadow-lg border border-gray-700 z-50 animate__animated animate__slideInRight animate__faster"
    >
      <div class="p-4 border-b border-gray-700">
        <div class="flex items-center justify-between">
          <h3 class="text-white font-semibold">通知中心</h3>
          <button
            @click="clearAllNotifications"
            class="text-gray-400 hover:text-white text-sm transition-colors duration-200"
          >
            清空全部
          </button>
        </div>
      </div>
      
      <div class="max-h-96 overflow-y-auto">
        <div v-if="notifications.length === 0" class="p-4 text-center text-gray-400">
          暂无通知
        </div>
        <div
          v-for="notification in notifications"
          :key="notification.id"
          class="p-4 border-b border-gray-700 hover:bg-gray-700 transition-colors duration-200"
        >
          <div class="flex items-start space-x-3">
            <i :class="[notification.icon, notification.color]"></i>
            <div class="flex-1">
              <p class="text-white text-sm">{{ notification.title }}</p>
              <p class="text-gray-400 text-xs mt-1">{{ notification.message }}</p>
              <p class="text-gray-500 text-xs mt-1">{{ formatTime(notification.timestamp) }}</p>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 主要内容区域 -->
    <main class="flex-1">
      <router-view v-slot="{ Component, route }">
        <transition
          :name="getTransitionName(route)"
          mode="out-in"
          @before-enter="onBeforeEnter"
          @after-enter="onAfterEnter"
        >
          <component :is="Component" :key="route.fullPath" />
        </transition>
      </router-view>
    </main>

    <!-- 全局错误提示 -->
    <div
      v-if="globalError"
      class="fixed top-4 right-4 z-50 bg-red-600 text-white p-4 rounded-lg shadow-lg animate__animated animate__slideInRight"
    >
      <div class="flex items-center space-x-3">
        <i class="fas fa-exclamation-circle"></i>
        <div class="flex-1">
          <p class="font-semibold">系统错误</p>
          <p class="text-sm">{{ globalError }}</p>
        </div>
        <button
          @click="globalError = ''"
          class="text-white hover:text-gray-200 transition-colors duration-200"
        >
          <i class="fas fa-times"></i>
        </button>
      </div>
    </div>

    <!-- 全局成功提示 -->
    <div
      v-if="globalSuccess"
      class="fixed top-4 right-4 z-50 bg-green-600 text-white p-4 rounded-lg shadow-lg animate__animated animate__slideInRight"
    >
      <div class="flex items-center space-x-3">
        <i class="fas fa-check-circle"></i>
        <div class="flex-1">
          <p class="font-semibold">操作成功</p>
          <p class="text-sm">{{ globalSuccess }}</p>
        </div>
        <button
          @click="globalSuccess = ''"
          class="text-white hover:text-gray-200 transition-colors duration-200"
        >
          <i class="fas fa-times"></i>
        </button>
      </div>
    </div>

    <!-- 网络状态提示 -->
    <div
      v-if="!isOnline"
      class="fixed bottom-4 left-4 z-50 bg-orange-600 text-white p-4 rounded-lg shadow-lg animate__animated animate__slideInLeft"
    >
      <div class="flex items-center space-x-3">
        <i class="fas fa-wifi text-lg"></i>
        <div>
          <p class="font-semibold">网络连接异常</p>
          <p class="text-sm">请检查网络连接</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, onMounted, onUnmounted, computed, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { navigationMenus } from './router/index.js'

export default {
  name: 'App',
  setup() {
    const router = useRouter()
    const route = useRoute()
    
    // 响应式数据
    const globalLoading = ref(false)
    const globalError = ref('')
    const globalSuccess = ref('')
    const showNavigation = ref(true)
    const showUserMenu = ref(false)
    const showMobileMenu = ref(false)
    const showNotifications = ref(false)
    const currentUser = ref(null)
    const isOnline = ref(navigator.onLine)
    const notifications = ref([])
    const unreadNotifications = ref(0)

    // 计算属性
    const userInitial = computed(() => {
      return currentUser.value?.username?.charAt(0).toUpperCase() || 'U'
    })

    const userRoleText = computed(() => {
      return currentUser.value?.role === 'admin' ? '管理员' : '普通用户'
    })

    const visibleMenus = computed(() => {
      return navigationMenus.filter(menu => {
        if (menu.requiresAdmin && (!currentUser.value || currentUser.value.role !== 'admin')) {
          return false
        }
        return true
      })
    })

    // 获取当前用户信息
    const getCurrentUser = () => {
      try {
        const userInfo = localStorage.getItem('user_info')
        if (userInfo) {
          currentUser.value = JSON.parse(userInfo)
        }
      } catch (error) {
        console.error('获取用户信息失败:', error)
        globalError.value = '用户信息获取失败'
      }
    }

    // 检查导航栏显示状态
    const checkNavigationVisibility = () => {
      const hideNavRoutes = ['Login']
      showNavigation.value = !hideNavRoutes.includes(route.name)
    }

    // 页面转场动画
    const getTransitionName = (route) => {
      if (route.meta?.transition) {
        return route.meta.transition
      }
      return 'fade'
    }

    const onBeforeEnter = () => {
      globalLoading.value = true
    }

    const onAfterEnter = () => {
      globalLoading.value = false
    }

    // 退出登录
    const handleLogout = () => {
      try {
        localStorage.removeItem('auth_token')
        localStorage.removeItem('user_info')
        currentUser.value = null
        showUserMenu.value = false
        globalSuccess.value = '已安全退出登录'
        
        setTimeout(() => {
          router.push('/login').catch(err => {
            console.error('退出登录跳转失败:', err)
            window.location.href = '/#/login'
          })
        }, 1000)
      } catch (error) {
        console.error('退出登录失败:', error)
        globalError.value = '退出登录失败，请刷新页面重试'
      }
    }

    // 通知管理
    const addNotification = (notification) => {
      const newNotification = {
        id: Date.now(),
        timestamp: new Date(),
        ...notification
      }
      notifications.value.unshift(newNotification)
      unreadNotifications.value++
      
      // 自动清除通知
      setTimeout(() => {
        removeNotification(newNotification.id)
      }, 10000)
    }

    const removeNotification = (id) => {
      const index = notifications.value.findIndex(n => n.id === id)
      if (index > -1) {
        notifications.value.splice(index, 1)
        if (unreadNotifications.value > 0) {
          unreadNotifications.value--
        }
      }
    }

    const clearAllNotifications = () => {
      notifications.value = []
      unreadNotifications.value = 0
      showNotifications.value = false
    }

    // 格式化时间
    const formatTime = (timestamp) => {
      if (!timestamp) return ''
      const now = new Date()
      const time = new Date(timestamp)
      const diff = now - time
      
      if (diff < 60000) return '刚刚'
      if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`
      if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`
      return time.toLocaleDateString('zh-CN')
    }

    // 网络状态监听
    const handleOnline = () => {
      isOnline.value = true
      globalSuccess.value = '网络连接已恢复'
      setTimeout(() => {
        globalSuccess.value = ''
      }, 3000)
    }

    const handleOffline = () => {
      isOnline.value = false
    }

    // 全局错误处理
    const handleGlobalError = (event) => {
      // 忽略 Leaflet 动画同步过程中的非致命错误
      const errorMsg = event.error?.message || event.message || ''
      if (errorMsg.includes('latLngToLayerPoint') || errorMsg.includes('_latLngToNewLayerPoint')) {
        console.warn('忽略地图动画过程中的非致命错误:', errorMsg)
        return
      }

      console.error('全局错误:', event.error, event.error?.stack)
      globalError.value = '系统发生错误，请刷新页面重试'
      
      addNotification({
        title: '系统错误',
        message: errorMsg || '未知错误',
        icon: 'fas fa-exclamation-triangle',
        color: 'text-red-400'
      })
    }

    const handleUnhandledRejection = (event) => {
      console.error('未处理的Promise拒绝:', event.reason)
      globalError.value = '网络请求失败，请检查网络连接'
      
      addNotification({
        title: '网络错误',
        message: '请求失败，请检查网络连接',
        icon: 'fas fa-wifi',
        color: 'text-orange-400'
      })
    }

    // 点击外部关闭菜单指令
    const clickOutsideDirective = {
      beforeMount(el, binding) {
        el.clickOutsideEvent = (event) => {
          if (!(el === event.target || el.contains(event.target))) {
            binding.value()
          }
        }
        document.addEventListener('click', el.clickOutsideEvent)
      },
      unmounted(el) {
        document.removeEventListener('click', el.clickOutsideEvent)
      }
    }

    // 监听路由变化
    watch(route, () => {
      checkNavigationVisibility()
      showUserMenu.value = false
      showMobileMenu.value = false
      showNotifications.value = false
    })

    // 监听用户信息变化
    watch(() => localStorage.getItem('user_info'), () => {
      getCurrentUser()
    })

    // 组件挂载
    onMounted(() => {
      getCurrentUser()
      checkNavigationVisibility()
      
      // 添加事件监听器
      window.addEventListener('error', handleGlobalError)
      window.addEventListener('unhandledrejection', handleUnhandledRejection)
      window.addEventListener('online', handleOnline)
      window.addEventListener('offline', handleOffline)
      window.addEventListener('userInfoChanged', getCurrentUser)
      
      // 添加示例通知
      setTimeout(() => {
        addNotification({
          title: '欢迎使用',
          message: '能源数据可视化平台已就绪',
          icon: 'fas fa-check-circle',
          color: 'text-green-400'
        })
      }, 2000)
    })

    // 组件卸载
    onUnmounted(() => {
      window.removeEventListener('error', handleGlobalError)
      window.removeEventListener('unhandledrejection', handleUnhandledRejection)
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
      window.removeEventListener('userInfoChanged', getCurrentUser)
    })

    return {
      globalLoading,
      globalError,
      globalSuccess,
      showNavigation,
      showUserMenu,
      showMobileMenu,
      showNotifications,
      currentUser,
      isOnline,
      notifications,
      unreadNotifications,
      userInitial,
      userRoleText,
      visibleMenus,
      getTransitionName,
      onBeforeEnter,
      onAfterEnter,
      handleLogout,
      clearAllNotifications,
      formatTime
    }
  },
  directives: {
    clickOutside: {
      beforeMount(el, binding) {
        el.clickOutsideEvent = (event) => {
          if (!(el === event.target || el.contains(event.target))) {
            binding.value()
          }
        }
        document.addEventListener('click', el.clickOutsideEvent)
      },
      unmounted(el) {
        document.removeEventListener('click', el.clickOutsideEvent)
      }
    }
  }
}
</script>

<style scoped>
/* 页面转场动画 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.slide-left-enter-active,
.slide-left-leave-active {
  transition: transform 0.3s ease;
}

.slide-left-enter-from {
  transform: translateX(-100%);
}

.slide-left-leave-to {
  transform: translateX(100%);
}

.slide-right-enter-active,
.slide-right-leave-active {
  transition: transform 0.3s ease;
}

.slide-right-enter-from {
  transform: translateX(100%);
}

.slide-right-leave-to {
  transform: translateX(-100%);
}

/* 响应式设计 */
@media (max-width: 768px) {
  .container {
    padding-left: 1rem;
    padding-right: 1rem;
  }
}

/* 动画效果 */
.animate__animated {
  animation-duration: 0.5s;
}

.animate__faster {
  animation-duration: 0.3s;
}

/* 自定义滚动条 */
::-webkit-scrollbar {
  width: 6px;
}

::-webkit-scrollbar-track {
  background: #374151;
}

::-webkit-scrollbar-thumb {
  background: #6B7280;
  border-radius: 3px;
}

::-webkit-scrollbar-thumb:hover {
  background: #9CA3AF;
}
</style>