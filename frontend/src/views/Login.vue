<template>
  <div class="login-container min-h-screen bg-gray-900 flex items-center justify-center relative overflow-hidden">
    <!-- 背景装饰 -->
    <div class="absolute inset-0 bg-gradient-to-br from-gray-900 via-black to-gray-800"></div>
    <div 
      class="absolute inset-0 opacity-20 bg-cover bg-center bg-no-repeat"
      style="background-image: url('https://hpi-hub.tos-cn-beijing.volces.com/static/physics/ai-generated-8163255_1280.jpg')"
    ></div>
    
    <!-- 动态粒子效果 -->
    <div class="absolute inset-0">
      <div class="particle particle-1 animate-pulse"></div>
      <div class="particle particle-2 animate-pulse"></div>
      <div class="particle particle-3 animate-pulse"></div>
      <div class="particle particle-4 animate-pulse"></div>
      <div class="particle particle-5 animate-pulse"></div>
    </div>

    <!-- 主要内容区域 -->
    <div class="relative z-10 w-full max-w-md mx-4">
      <!-- Logo和标题 -->
      <div class="text-center mb-8 animate__animated animate__fadeInDown">
        <div class="w-20 h-20 bg-gradient-to-r from-red-600 to-yellow-500 rounded-full flex items-center justify-center mx-auto mb-4 shadow-2xl">
          <i class="fas fa-bolt text-white text-3xl animate-pulse"></i>
        </div>
        <h1 class="text-3xl font-bold text-white mb-2">能源数据可视化平台</h1>
        <p class="text-gray-400 text-sm">实时监控城市能源消耗数据</p>
      </div>

      <!-- 登录/注册表单卡片 -->
      <div class="bg-black bg-opacity-80 backdrop-blur-sm rounded-2xl shadow-2xl border border-gray-700 overflow-hidden animate__animated animate__fadeInUp">
        <!-- 表单头部 -->
        <div class="bg-gradient-to-r from-red-600 to-yellow-500 p-1">
          <div class="bg-black bg-opacity-90 rounded-xl p-6">
            <div class="flex items-center justify-center space-x-1 mb-6">
              <button
                @click="activeTab = 'login'"
                :class="[
                  'flex-1 py-3 px-4 rounded-lg text-sm font-medium transition-all duration-300',
                  activeTab === 'login'
                    ? 'bg-gradient-to-r from-red-600 to-yellow-500 text-white shadow-lg'
                    : 'text-gray-400 hover:text-white hover:bg-gray-800'
                ]"
              >
                <i class="fas fa-sign-in-alt mr-2"></i>
                登录
              </button>
              <button
                @click="activeTab = 'register'"
                :class="[
                  'flex-1 py-3 px-4 rounded-lg text-sm font-medium transition-all duration-300',
                  activeTab === 'register'
                    ? 'bg-gradient-to-r from-red-600 to-yellow-500 text-white shadow-lg'
                    : 'text-gray-400 hover:text-white hover:bg-gray-800'
                ]"
              >
                <i class="fas fa-user-plus mr-2"></i>
                注册
              </button>
            </div>

            <!-- 登录表单 -->
            <form v-if="activeTab === 'login'" @submit.prevent="handleLogin" class="space-y-6">
              <div class="space-y-4">
                <div class="relative">
                  <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <i class="fas fa-user text-gray-400"></i>
                  </div>
                  <input
                    v-model="loginForm.username"
                    type="text"
                    required
                    class="w-full bg-gray-800 text-white border border-gray-600 rounded-lg pl-10 pr-4 py-3 focus:outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-400 focus:ring-opacity-20 transition-all duration-200"
                    placeholder="请输入用户名"
                    :disabled="loading"
                  >
                </div>
                
                <div class="relative">
                  <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <i class="fas fa-lock text-gray-400"></i>
                  </div>
                  <input
                    v-model="loginForm.password"
                    :type="showPassword ? 'text' : 'password'"
                    required
                    class="w-full bg-gray-800 text-white border border-gray-600 rounded-lg pl-10 pr-12 py-3 focus:outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-400 focus:ring-opacity-20 transition-all duration-200"
                    placeholder="请输入密码"
                    :disabled="loading"
                  >
                  <button
                    type="button"
                    @click="showPassword = !showPassword"
                    class="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-white transition-colors duration-200"
                  >
                    <i :class="showPassword ? 'fas fa-eye-slash' : 'fas fa-eye'"></i>
                  </button>
                </div>
              </div>

              <!-- 默认账户提示 -->
              <div class="bg-gray-800 bg-opacity-50 rounded-lg p-3 border border-gray-600">
                <p class="text-gray-300 text-xs mb-2">
                  <i class="fas fa-info-circle text-blue-400 mr-1"></i>
                  默认管理员账户
                </p>
                <div class="flex items-center justify-between text-xs">
                  <span class="text-gray-400">用户名: admin</span>
                  <span class="text-gray-400">密码: 123456</span>
                </div>
              </div>

              <button
                type="submit"
                :disabled="loading || !loginForm.username || !loginForm.password"
                class="w-full bg-gradient-to-r from-red-600 to-yellow-500 hover:from-red-700 hover:to-yellow-600 disabled:from-gray-600 disabled:to-gray-700 text-white font-semibold py-3 px-4 rounded-lg transition-all duration-300 transform hover:scale-105 disabled:scale-100 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
              >
                <i v-if="loading" class="fas fa-spinner animate-spin"></i>
                <i v-else class="fas fa-sign-in-alt"></i>
                <span>{{ loading ? '登录中...' : '立即登录' }}</span>
              </button>
            </form>

            <!-- 注册表单 -->
            <form v-if="activeTab === 'register'" @submit.prevent="handleRegister" class="space-y-6">
              <div class="space-y-4">
                <div class="relative">
                  <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <i class="fas fa-user text-gray-400"></i>
                  </div>
                  <input
                    v-model="registerForm.username"
                    type="text"
                    required
                    minlength="3"
                    maxlength="20"
                    class="w-full bg-gray-800 text-white border border-gray-600 rounded-lg pl-10 pr-4 py-3 focus:outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-400 focus:ring-opacity-20 transition-all duration-200"
                    placeholder="请输入用户名（3-20位）"
                    :disabled="loading"
                  >
                </div>
                
                <div class="relative">
                  <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <i class="fas fa-lock text-gray-400"></i>
                  </div>
                  <input
                    v-model="registerForm.password"
                    :type="showPassword ? 'text' : 'password'"
                    required
                    minlength="6"
                    class="w-full bg-gray-800 text-white border border-gray-600 rounded-lg pl-10 pr-12 py-3 focus:outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-400 focus:ring-opacity-20 transition-all duration-200"
                    placeholder="请输入密码（至少6位）"
                    :disabled="loading"
                  >
                  <button
                    type="button"
                    @click="showPassword = !showPassword"
                    class="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-white transition-colors duration-200"
                  >
                    <i :class="showPassword ? 'fas fa-eye-slash' : 'fas fa-eye'"></i>
                  </button>
                </div>
                
                <div class="relative">
                  <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <i class="fas fa-lock text-gray-400"></i>
                  </div>
                  <input
                    v-model="registerForm.confirmPassword"
                    :type="showPassword ? 'text' : 'password'"
                    required
                    class="w-full bg-gray-800 text-white border border-gray-600 rounded-lg pl-10 pr-4 py-3 focus:outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-400 focus:ring-opacity-20 transition-all duration-200"
                    placeholder="请确认密码"
                    :disabled="loading"
                  >
                </div>
                
                <div class="relative">
                  <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <i class="fas fa-user-tag text-gray-400"></i>
                  </div>
                  <select
                    v-model="registerForm.role"
                    class="w-full bg-gray-800 text-white border border-gray-600 rounded-lg pl-10 pr-4 py-3 focus:outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-400 focus:ring-opacity-20 transition-all duration-200"
                    :disabled="loading"
                  >
                    <option value="user">普通用户</option>
                    <option value="admin">管理员</option>
                  </select>
                </div>
              </div>

              <!-- 密码强度指示器 -->
              <div v-if="registerForm.password" class="space-y-2">
                <div class="flex items-center space-x-2">
                  <span class="text-gray-400 text-xs">密码强度:</span>
                  <div class="flex-1 bg-gray-700 rounded-full h-2">
                    <div 
                      :class="[
                        'h-2 rounded-full transition-all duration-300',
                        passwordStrength.color
                      ]"
                      :style="{ width: passwordStrength.width }"
                    ></div>
                  </div>
                  <span :class="['text-xs', passwordStrength.textColor]">
                    {{ passwordStrength.text }}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                :disabled="loading || !isRegisterFormValid"
                class="w-full bg-gradient-to-r from-green-600 to-blue-500 hover:from-green-700 hover:to-blue-600 disabled:from-gray-600 disabled:to-gray-700 text-white font-semibold py-3 px-4 rounded-lg transition-all duration-300 transform hover:scale-105 disabled:scale-100 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
              >
                <i v-if="loading" class="fas fa-spinner animate-spin"></i>
                <i v-else class="fas fa-user-plus"></i>
                <span>{{ loading ? '注册中...' : '立即注册' }}</span>
              </button>
            </form>
          </div>
        </div>
      </div>

      <!-- 底部信息 -->
      <div class="text-center mt-6 text-gray-400 text-sm animate__animated animate__fadeInUp animate__delay-1s">
        <p>&copy; 2025 能源数据可视化平台. 保留所有权利.</p>
        <p class="mt-1">
          <i class="fas fa-shield-alt mr-1"></i>
          安全 · 可靠 · 高效
        </p>
      </div>
    </div>

    <!-- 错误提示 Toast -->
    <div
      v-if="error"
      class="fixed top-4 right-4 z-50 bg-red-600 text-white p-4 rounded-lg shadow-lg animate__animated animate__slideInRight"
    >
      <div class="flex items-center space-x-3">
        <i class="fas fa-exclamation-circle"></i>
        <span>{{ error }}</span>
        <button @click="error = ''" class="ml-2 text-white hover:text-gray-200 transition-colors duration-200">
          <i class="fas fa-times"></i>
        </button>
      </div>
    </div>

    <!-- 成功提示 Toast -->
    <div
      v-if="successMessage"
      class="fixed top-4 right-4 z-50 bg-green-600 text-white p-4 rounded-lg shadow-lg animate__animated animate__slideInRight"
    >
      <div class="flex items-center space-x-3">
        <i class="fas fa-check-circle"></i>
        <span>{{ successMessage }}</span>
        <button @click="successMessage = ''" class="ml-2 text-white hover:text-gray-200 transition-colors duration-200">
          <i class="fas fa-times"></i>
        </button>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'

export default {
  name: 'Login',
  setup() {
    const router = useRouter()
    const route = useRoute()
    
    // 响应式数据
    const activeTab = ref('login')
    const loading = ref(false)
    const error = ref('')
    const successMessage = ref('')
    const showPassword = ref(false)
    const redirectAttempts = ref(0)
    const maxRedirectAttempts = 3
    
    // 表单数据
    const loginForm = ref({
      username: '',
      password: ''
    })
    
    const registerForm = ref({
      username: '',
      password: '',
      confirmPassword: '',
      role: 'user'
    })

    // 计算属性
    const passwordStrength = computed(() => {
      const password = registerForm.value.password
      if (!password) return { width: '0%', color: 'bg-gray-500', text: '', textColor: 'text-gray-400' }
      
      let score = 0
      if (password.length >= 6) score++
      if (password.length >= 8) score++
      if (/[A-Z]/.test(password)) score++
      if (/[a-z]/.test(password)) score++
      if (/[0-9]/.test(password)) score++
      if (/[^A-Za-z0-9]/.test(password)) score++
      
      if (score <= 2) {
        return { width: '33%', color: 'bg-red-500', text: '弱', textColor: 'text-red-400' }
      } else if (score <= 4) {
        return { width: '66%', color: 'bg-yellow-500', text: '中', textColor: 'text-yellow-400' }
      } else {
        return { width: '100%', color: 'bg-green-500', text: '强', textColor: 'text-green-400' }
      }
    })
    
    const isRegisterFormValid = computed(() => {
      return registerForm.value.username.length >= 3 &&
             registerForm.value.password.length >= 6 &&
             registerForm.value.password === registerForm.value.confirmPassword
    })

    // API 请求函数
    const apiRequest = async (url, options = {}) => {
      try {
        const response = await fetch(url, {
          ...options,
          headers: {
            'Content-Type': 'application/json',
            ...options.headers
          }
        })
        
        const data = await response.json()
        
        if (!response.ok) {
          throw new Error(data.error || '请求失败')
        }
        
        return data
      } catch (error) {
        console.error('API请求失败:', error)
        throw error
      }
    }

    // 登录处理
    const handleLogin = async () => {
      try {
        loading.value = true
        error.value = ''
        
        if (!loginForm.value.username || !loginForm.value.password) {
          throw new Error('请填写完整的登录信息')
        }
        
        const data = await apiRequest('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({
            username: loginForm.value.username,
            password: loginForm.value.password
          })
        })
        
        if (data.success && data.token && data.user) {
          // 存储认证信息
          localStorage.setItem('auth_token', data.token)
          localStorage.setItem('user_info', JSON.stringify(data.user))
          
          // 触发自定义事件通知其他组件用户信息已更新
          window.dispatchEvent(new CustomEvent('userInfoChanged', { detail: data.user }))
          
          successMessage.value = '登录成功，正在跳转...'
          
          // 延迟跳转，显示成功消息
          setTimeout(() => {
            const redirectPath = route.query.redirect || '/dashboard'
            safeNavigate(redirectPath)
          }, 1500)
        } else {
          throw new Error('登录响应数据格式错误')
        }
      } catch (err) {
        error.value = err.message || '登录失败，请检查用户名和密码'
        
        // 自动清除错误消息
        setTimeout(() => {
          error.value = ''
        }, 5000)
      } finally {
        loading.value = false
      }
    }

    // 注册处理
    const handleRegister = async () => {
      try {
        loading.value = true
        error.value = ''
        
        if (!isRegisterFormValid.value) {
          throw new Error('请填写完整且有效的注册信息')
        }
        
        if (registerForm.value.password !== registerForm.value.confirmPassword) {
          throw new Error('两次输入的密码不一致')
        }
        
        const data = await apiRequest('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            username: registerForm.value.username,
            password: registerForm.value.password,
            role: registerForm.value.role
          })
        })
        
        if (data.success && data.token && data.user) {
          // 存储认证信息
          localStorage.setItem('auth_token', data.token)
          localStorage.setItem('user_info', JSON.stringify(data.user))
          
          // 触发自定义事件通知其他组件用户信息已更新
          window.dispatchEvent(new CustomEvent('userInfoChanged', { detail: data.user }))
          
          successMessage.value = '注册成功，正在跳转...'
          
          // 延迟跳转，显示成功消息
          setTimeout(() => {
            const redirectPath = route.query.redirect || '/dashboard'
            safeNavigate(redirectPath)
          }, 1500)
        } else {
          throw new Error('注册响应数据格式错误')
        }
      } catch (err) {
        error.value = err.message || '注册失败，请重试'
        
        // 自动清除错误消息
        setTimeout(() => {
          error.value = ''
        }, 5000)
      } finally {
        loading.value = false
      }
    }

    // 安全导航函数（防循环重定向）
    const safeNavigate = (path) => {
      try {
        if (redirectAttempts.value >= maxRedirectAttempts) {
          console.warn('达到最大重定向次数，停止跳转')
          error.value = '页面跳转异常，请手动刷新页面'
          return
        }
        
        redirectAttempts.value++
        
        router.push(path).catch(err => {
          console.error('路由跳转失败:', err)
          if (redirectAttempts.value < maxRedirectAttempts) {
            // 重试跳转到默认页面
            setTimeout(() => {
              router.push('/dashboard').catch(() => {
                window.location.href = '/#/dashboard'
              })
            }, 1000)
          }
        })
      } catch (error) {
        console.error('导航失败:', error)
        error.value = '页面跳转失败，请刷新页面重试'
      }
    }

    // 检查是否已登录
    const checkAuthStatus = () => {
      try {
        const token = localStorage.getItem('auth_token')
        const userInfo = localStorage.getItem('user_info')
        
        if (token && userInfo) {
          // 简单的token过期检查
          try {
            const tokenData = JSON.parse(atob(token.split('.')[1]))
            const currentTime = Date.now() / 1000
            
            if (tokenData.exp && tokenData.exp > currentTime) {
              // Token有效，直接跳转
              const redirectPath = route.query.redirect || '/dashboard'
              safeNavigate(redirectPath)
              return
            }
          } catch (tokenError) {
            console.error('Token解析失败:', tokenError)
          }
          
          // Token无效，清除存储
          localStorage.removeItem('auth_token')
          localStorage.removeItem('user_info')
        }
      } catch (error) {
        console.error('认证状态检查失败:', error)
      }
    }

    // 键盘事件处理
    const handleKeydown = (event) => {
      if (event.key === 'Enter' && !loading.value) {
        if (activeTab.value === 'login') {
          handleLogin()
        } else if (activeTab.value === 'register') {
          handleRegister()
        }
      }
    }

    // 全局错误处理
    const handleGlobalError = (event) => {
      console.error('全局错误:', event.error)
      error.value = '系统发生错误，请刷新页面重试'
    }

    const handleUnhandledRejection = (event) => {
      console.error('未处理的Promise拒绝:', event.reason)
      error.value = '网络请求失败，请检查网络连接'
    }

    // 组件挂载
    onMounted(() => {
      checkAuthStatus()
      document.addEventListener('keydown', handleKeydown)
      window.addEventListener('error', handleGlobalError)
      window.addEventListener('unhandledrejection', handleUnhandledRejection)
    })

    // 组件卸载
    onUnmounted(() => {
      document.removeEventListener('keydown', handleKeydown)
      window.removeEventListener('error', handleGlobalError)
      window.removeEventListener('unhandledrejection', handleUnhandledRejection)
    })

    return {
      activeTab,
      loading,
      error,
      successMessage,
      showPassword,
      loginForm,
      registerForm,
      passwordStrength,
      isRegisterFormValid,
      handleLogin,
      handleRegister
    }
  }
}
</script>

<style scoped>
/* 粒子动画效果 */
.particle {
  position: absolute;
  width: 4px;
  height: 4px;
  background: linear-gradient(45deg, #ef4444, #f59e0b);
  border-radius: 50%;
  opacity: 0.6;
}

.particle-1 {
  top: 20%;
  left: 10%;
  animation: float 6s ease-in-out infinite;
}

.particle-2 {
  top: 60%;
  left: 80%;
  animation: float 8s ease-in-out infinite reverse;
}

.particle-3 {
  top: 80%;
  left: 20%;
  animation: float 7s ease-in-out infinite;
}

.particle-4 {
  top: 30%;
  left: 70%;
  animation: float 9s ease-in-out infinite reverse;
}

.particle-5 {
  top: 50%;
  left: 50%;
  animation: float 5s ease-in-out infinite;
}

@keyframes float {
  0%, 100% {
    transform: translateY(0px) rotate(0deg);
    opacity: 0.6;
  }
  50% {
    transform: translateY(-20px) rotate(180deg);
    opacity: 1;
  }
}

/* 响应式设计 */
@media (max-width: 640px) {
  .login-container {
    padding: 1rem;
  }
  
  .particle {
    display: none;
  }
}

/* 动画效果 */
.animate__animated {
  animation-duration: 0.8s;
}

.animate__delay-1s {
  animation-delay: 1s;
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