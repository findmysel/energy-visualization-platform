<template>
  <div class="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black flex items-center justify-center px-4">
    <div class="text-center max-w-lg mx-auto">
      <!-- 404图标 -->
      <div class="relative mb-8">
        <div class="w-32 h-32 bg-gradient-to-r from-red-600 to-yellow-500 rounded-full flex items-center justify-center mx-auto mb-6 animate__animated animate__bounce animate__infinite animate__slow">
          <i class="fas fa-exclamation-triangle text-white text-5xl"></i>
        </div>
        
        <!-- 装饰性元素 -->
        <div class="absolute -top-4 -left-4 w-8 h-8 bg-red-500 rounded-full opacity-20 animate__animated animate__pulse animate__infinite"></div>
        <div class="absolute -bottom-4 -right-4 w-6 h-6 bg-yellow-500 rounded-full opacity-30 animate__animated animate__pulse animate__infinite animate__delay-500"></div>
      </div>

      <!-- 404标题 -->
      <div class="mb-6">
        <h1 class="text-8xl md:text-9xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-yellow-500 mb-4 animate__animated animate__fadeInUp">
          404
        </h1>
        <h2 class="text-2xl md:text-3xl font-semibold text-white mb-4 animate__animated animate__fadeInUp animate__delay-200">
          页面未找到
        </h2>
      </div>

      <!-- 错误描述 -->
      <div class="mb-8 animate__animated animate__fadeInUp animate__delay-300">
        <p class="text-gray-400 text-lg mb-4">
          抱歉，您访问的页面不存在或已被移除
        </p>
        <p class="text-gray-500 text-sm">
          可能的原因：页面链接错误、页面已删除或您没有访问权限
        </p>
      </div>

      <!-- 操作按钮 -->
      <div class="space-y-4 md:space-y-0 md:space-x-4 md:flex md:justify-center animate__animated animate__fadeInUp animate__delay-500">
        <router-link 
          to="/dashboard" 
          class="inline-flex items-center justify-center w-full md:w-auto bg-gradient-to-r from-red-600 to-yellow-500 hover:from-red-700 hover:to-yellow-600 text-white font-semibold px-8 py-3 rounded-lg transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-xl btn-glow"
        >
          <i class="fas fa-home mr-2"></i>
          返回首页
        </router-link>
        
        <button 
          @click="goBack" 
          class="inline-flex items-center justify-center w-full md:w-auto bg-gray-700 hover:bg-gray-600 text-white font-semibold px-8 py-3 rounded-lg transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-xl"
        >
          <i class="fas fa-arrow-left mr-2"></i>
          返回上页
        </button>
      </div>

      <!-- 帮助链接 -->
      <div class="mt-8 pt-8 border-t border-gray-700 animate__animated animate__fadeInUp animate__delay-700">
        <p class="text-gray-500 text-sm mb-4">需要帮助？</p>
        <div class="flex flex-wrap justify-center gap-4 text-sm">
          <router-link 
            to="/dashboard" 
            class="text-gray-400 hover:text-white transition-colors duration-200 hover:underline"
          >
            <i class="fas fa-tachometer-alt mr-1"></i>
            仪表盘
          </router-link>
          <router-link 
            to="/map" 
            class="text-gray-400 hover:text-white transition-colors duration-200 hover:underline"
          >
            <i class="fas fa-map-marked-alt mr-1"></i>
            地图视图
          </router-link>
          <router-link 
            to="/chart" 
            class="text-gray-400 hover:text-white transition-colors duration-200 hover:underline"
          >
            <i class="fas fa-chart-line mr-1"></i>
            图表分析
          </router-link>
        </div>
      </div>

      <!-- 装饰性背景元素 -->
      <div class="fixed inset-0 pointer-events-none overflow-hidden -z-10">
        <div class="absolute top-1/4 left-1/4 w-64 h-64 bg-red-500 rounded-full opacity-5 animate__animated animate__pulse animate__infinite animate__slow"></div>
        <div class="absolute bottom-1/4 right-1/4 w-48 h-48 bg-yellow-500 rounded-full opacity-5 animate__animated animate__pulse animate__infinite animate__slow animate__delay-1000"></div>
        <div class="absolute top-3/4 left-1/2 w-32 h-32 bg-blue-500 rounded-full opacity-5 animate__animated animate__pulse animate__infinite animate__slow animate__delay-2000"></div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'

export default {
  name: 'NotFound',
  setup() {
    const router = useRouter()
    const canGoBack = ref(false)

    // 检查是否可以返回上一页
    const checkCanGoBack = () => {
      canGoBack.value = window.history.length > 1
    }

    // 返回上一页
    const goBack = () => {
      try {
        if (canGoBack.value) {
          router.go(-1)
        } else {
          // 如果没有历史记录，跳转到首页
          router.push('/dashboard').catch(err => {
            console.error('导航失败:', err)
            window.location.href = '/#/dashboard'
          })
        }
      } catch (error) {
        console.error('返回上页失败:', error)
        // 安全回退到首页
        router.push('/dashboard').catch(() => {
          window.location.href = '/#/dashboard'
        })
      }
    }

    // 自动跳转倒计时（可选功能）
    const startAutoRedirect = () => {
      let countdown = 10
      const timer = setInterval(() => {
        countdown--
        if (countdown <= 0) {
          clearInterval(timer)
          router.push('/dashboard').catch(err => {
            console.error('自动跳转失败:', err)
            window.location.href = '/#/dashboard'
          })
        }
      }, 1000)

      // 如果用户有任何交互，取消自动跳转
      const cancelAutoRedirect = () => {
        clearInterval(timer)
        document.removeEventListener('click', cancelAutoRedirect)
        document.removeEventListener('keydown', cancelAutoRedirect)
        document.removeEventListener('scroll', cancelAutoRedirect)
      }

      document.addEventListener('click', cancelAutoRedirect)
      document.addEventListener('keydown', cancelAutoRedirect)
      document.addEventListener('scroll', cancelAutoRedirect)
    }

    // 页面加载完成后的处理
    onMounted(() => {
      checkCanGoBack()
      
      // 设置页面标题
      document.title = '页面未找到 - 能源数据可视化平台'
      
      // 记录404错误（用于分析）
      try {
        const errorInfo = {
          path: router.currentRoute.value.fullPath,
          timestamp: new Date().toISOString(),
          userAgent: navigator.userAgent,
          referrer: document.referrer
        }
        console.warn('404页面访问:', errorInfo)
        
        // 可以发送到后端进行错误统计
        // fetch('/api/logs/404', {
        //   method: 'POST',
        //   headers: { 'Content-Type': 'application/json' },
        //   body: JSON.stringify(errorInfo)
        // }).catch(() => {})
      } catch (error) {
        console.error('404错误记录失败:', error)
      }

      // 可选：启动自动跳转（注释掉以禁用）
      // startAutoRedirect()
    })

    return {
      goBack,
      canGoBack
    }
  }
}
</script>

<style scoped>
/* 按钮发光效果 */
.btn-glow {
  position: relative;
  overflow: hidden;
}

.btn-glow::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
  transition: left 0.5s;
}

.btn-glow:hover::before {
  left: 100%;
}

/* 渐变文字效果 */
.bg-clip-text {
  -webkit-background-clip: text;
  background-clip: text;
}

/* 响应式设计 */
@media (max-width: 640px) {
  .text-8xl {
    font-size: 4rem;
  }
  
  .text-9xl {
    font-size: 5rem;
  }
}

/* 自定义动画延迟 */
.animate__delay-200 {
  animation-delay: 0.2s;
}

.animate__delay-300 {
  animation-delay: 0.3s;
}

.animate__delay-500 {
  animation-delay: 0.5s;
}

.animate__delay-700 {
  animation-delay: 0.7s;
}

.animate__delay-1000 {
  animation-delay: 1s;
}

.animate__delay-2000 {
  animation-delay: 2s;
}

.animate__slow {
  animation-duration: 2s;
}

/* 确保背景装饰元素不影响交互 */
.pointer-events-none {
  pointer-events: none;
}

/* 平滑过渡效果 */
* {
  transition: all 0.3s ease;
}

/* 防止文字选择 */
.select-none {
  -webkit-user-select: none;
  -moz-user-select: none;
  -ms-user-select: none;
  user-select: none;
}
</style>