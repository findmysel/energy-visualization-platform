import { createApp } from 'vue'
import App from './App.vue'
import router from './router/index.js'
import './index.css'

// 创建Vue应用实例
const app = createApp(App)

// 全局错误处理
app.config.errorHandler = (err, instance, info) => {
  // 忽略 Leaflet 动画同步过程中的非致命错误
  const errorMessage = err.message || '应用发生未知错误'
  if (errorMessage.includes('latLngToLayerPoint') || errorMessage.includes('_latLngToNewLayerPoint')) {
    console.warn('忽略 Vue 捕获的地图动画非致命错误:', errorMessage)
    return
  }

  console.error('Vue全局错误:', err)
  console.error('错误信息:', info)

  // 显示用户友好的错误提示
  showGlobalError(errorMessage)
}

// 全局警告处理
app.config.warnHandler = (msg, instance, trace) => {
  console.warn('Vue警告:', msg)
  console.warn('组件追踪:', trace)
}

// 全局属性和方法
app.config.globalProperties.$formatValue = (value) => {
  if (!value && value !== 0) return '0'
  return parseFloat(value).toLocaleString('zh-CN', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  })
}

app.config.globalProperties.$formatDate = (dateString) => {
  if (!dateString) return ''
  return new Date(dateString).toLocaleDateString('zh-CN')
}

app.config.globalProperties.$formatTime = (dateString) => {
  if (!dateString) return ''
  return new Date(dateString).toLocaleTimeString('zh-CN')
}

// 全局错误提示函数
function showGlobalError(message) {
  // 创建错误提示元素
  const errorDiv = document.createElement('div')
  errorDiv.className = 'fixed top-4 right-4 z-50 bg-red-600 text-white p-4 rounded-lg shadow-lg animate__animated animate__slideInRight'
  errorDiv.innerHTML = `
    <div class="flex items-center space-x-3">
      <i class="fas fa-exclamation-circle"></i>
      <div class="flex-1">
        <p class="font-semibold">系统错误</p>
        <p class="text-sm">${message}</p>
      </div>
      <button onclick="this.parentElement.parentElement.remove()" class="text-white hover:text-gray-200 transition-colors duration-200">
        <i class="fas fa-times"></i>
      </button>
    </div>
  `

  document.body.appendChild(errorDiv)

  // 5秒后自动移除
  setTimeout(() => {
    if (errorDiv.parentNode) {
      errorDiv.remove()
    }
  }, 5000)
}

// 全局未捕获异常处理
window.addEventListener('error', (event) => {
  // 忽略 Leaflet 动画同步过程中的非致命错误
  const errorMsg = event.error?.message || event.message || ''
  if (errorMsg.includes('latLngToLayerPoint') || errorMsg.includes('_latLngToNewLayerPoint')) {
    console.warn('忽略地图动画过程中的非致命错误:', errorMsg)
    return
  }

  console.error('全局JavaScript错误:', event.error)
  showGlobalError('页面发生错误，请刷新页面重试')
})

// 全局未处理的Promise拒绝
window.addEventListener('unhandledrejection', (event) => {
  console.error('未处理的Promise拒绝:', event.reason)
  showGlobalError('网络请求失败，请检查网络连接')
  event.preventDefault()
})

// 检查浏览器兼容性
function checkBrowserCompatibility() {
  const isModernBrowser =
    'fetch' in window &&
    'Promise' in window &&
    'localStorage' in window &&
    'sessionStorage' in window

  if (!isModernBrowser) {
    showGlobalError('您的浏览器版本过低，请升级到最新版本以获得最佳体验')
    return false
  }
  return true
}

// 初始化应用
function initializeApp() {
  try {
    // 检查浏览器兼容性
    if (!checkBrowserCompatibility()) {
      return
    }

    // 使用路由
    app.use(router)

    // 挂载应用到DOM
    app.mount('#app')

    console.log('🚀 能源数据可视化平台启动成功')
    console.log('📊 Vue版本:', app.version)
    console.log('🔧 开发模式:', import.meta.env.DEV)

  } catch (error) {
    console.error('应用初始化失败:', error)
    showGlobalError('应用初始化失败，请刷新页面重试')
  }
}

// 等待DOM加载完成后初始化应用
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeApp)
} else {
  initializeApp()
}

// 导出应用实例供调试使用
if (import.meta.env.DEV) {
  window.__VUE_APP__ = app
}