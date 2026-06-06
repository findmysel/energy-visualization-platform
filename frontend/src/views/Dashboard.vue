<template>
  <div class="dashboard-container min-h-screen bg-gray-900 p-6">
    <!-- 页面头部 -->
    <div class="page-header mb-8">
      <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between">
        <div class="flex items-center space-x-4 mb-4 lg:mb-0">
          <div class="w-12 h-12 bg-gradient-to-r from-red-600 to-yellow-500 rounded-lg flex items-center justify-center animate__animated animate__pulse">
            <i class="fas fa-tachometer-alt text-white text-xl"></i>
          </div>
          <div>
            <h1 class="text-3xl font-bold text-white">能源数据仪表盘</h1>
            <p class="text-gray-400 text-sm">实时监控城市能源消耗数据</p>
          </div>
        </div>
        
        <!-- 快速操作按钮 -->
        <div class="flex items-center space-x-3">
          <button
            @click="refreshData"
            :disabled="loading"
            class="bg-yellow-600 hover:bg-yellow-700 disabled:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors duration-200 flex items-center space-x-2"
          >
            <i class="fas fa-sync-alt" :class="{ 'animate-spin': loading }"></i>
            <span>刷新数据</span>
          </button>
          
          <button
            @click="exportReport"
            class="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition-colors duration-200 flex items-center space-x-2"
          >
            <i class="fas fa-download"></i>
            <span>导出报告</span>
          </button>
        </div>
      </div>
    </div>

    <!-- 连接状态指示器 -->
    <div v-if="connectionError" class="mb-6 bg-red-900 border border-red-600 rounded-lg p-4">
      <div class="flex items-center space-x-3">
        <i class="fas fa-exclamation-triangle text-red-400"></i>
        <div>
          <h3 class="text-red-300 font-semibold">数据连接异常</h3>
          <p class="text-red-400 text-sm">{{ connectionError }}</p>
        </div>
        <button
          @click="reconnectData"
          class="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded text-sm transition-colors duration-200"
        >
          重新连接
        </button>
      </div>
    </div>

    <!-- 核心指标卡片 -->
    <div class="metrics-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      <!-- 总消耗量 -->
      <div class="metric-card bg-gray-800 rounded-lg p-6 border border-gray-700 hover:border-red-500 transition-all duration-300 transform hover:scale-105">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-gray-400 text-sm">总消耗量</p>
            <p class="text-white text-2xl font-bold">{{ formatValue(totalConsumption) }}</p>
            <p class="text-green-400 text-xs mt-1">
              <i class="fas fa-arrow-up"></i>
              +{{ growthRate }}% 较上月
            </p>
          </div>
          <div class="w-12 h-12 bg-red-600 rounded-lg flex items-center justify-center">
            <i class="fas fa-bolt text-white text-xl"></i>
          </div>
        </div>
      </div>
      
      <!-- 活跃区域 -->
      <div class="metric-card bg-gray-800 rounded-lg p-6 border border-gray-700 hover:border-yellow-500 transition-all duration-300 transform hover:scale-105">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-gray-400 text-sm">活跃区域</p>
            <p class="text-white text-2xl font-bold">{{ activeRegions }}</p>
            <p class="text-blue-400 text-xs mt-1">
              <i class="fas fa-map-marker-alt"></i>
              覆盖主要城市
            </p>
          </div>
          <div class="w-12 h-12 bg-yellow-600 rounded-lg flex items-center justify-center">
            <i class="fas fa-map-marked-alt text-white text-xl"></i>
          </div>
        </div>
      </div>
      
      <!-- 平均消耗 -->
      <div class="metric-card bg-gray-800 rounded-lg p-6 border border-gray-700 hover:border-green-500 transition-all duration-300 transform hover:scale-105">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-gray-400 text-sm">平均消耗</p>
            <p class="text-white text-2xl font-bold">{{ formatValue(averageConsumption) }}</p>
            <p class="text-yellow-400 text-xs mt-1">
              <i class="fas fa-chart-line"></i>
              每区域平均值
            </p>
          </div>
          <div class="w-12 h-12 bg-green-600 rounded-lg flex items-center justify-center">
            <i class="fas fa-chart-bar text-white text-xl"></i>
          </div>
        </div>
      </div>
      
      <!-- 峰值消耗 -->
      <div class="metric-card bg-gray-800 rounded-lg p-6 border border-gray-700 hover:border-purple-500 transition-all duration-300 transform hover:scale-105">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-gray-400 text-sm">峰值消耗</p>
            <p class="text-white text-2xl font-bold">{{ formatValue(peakConsumption) }}</p>
            <p class="text-red-400 text-xs mt-1">
              <i class="fas fa-arrow-up"></i>
              历史最高值
            </p>
          </div>
          <div class="w-12 h-12 bg-purple-600 rounded-lg flex items-center justify-center">
            <i class="fas fa-fire text-white text-xl"></i>
          </div>
        </div>
      </div>
    </div>

    <!-- 数据统计概览 -->
    <div v-if="dataLoaded" class="mb-6 bg-gray-800 rounded-lg p-4 border border-gray-700">
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-white font-semibold">数据概览</h3>
        <span class="text-gray-400 text-sm">最后更新: {{ lastUpdateTime }}</span>
      </div>
      <div class="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        <div class="text-center">
          <p class="text-gray-400 text-xs">总记录数</p>
          <p class="text-white font-bold">{{ energyData.length }}</p>
        </div>
        <div class="text-center">
          <p class="text-gray-400 text-xs">数据时间范围</p>
          <p class="text-white font-bold">{{ selectedTimeRange }}</p>
        </div>
        <div class="text-center">
          <p class="text-gray-400 text-xs">能源类型</p>
          <p class="text-white font-bold">{{ energyTypeStats.length }}</p>
        </div>
        <div class="text-center">
          <p class="text-gray-400 text-xs">数据来源</p>
          <p class="text-white font-bold">{{ uniqueDataSources }}</p>
        </div>
        <div class="text-center">
          <p class="text-gray-400 text-xs">平均可信度</p>
          <p class="text-white font-bold">{{ averageCredibility }}%</p>
        </div>
        <div class="text-center">
          <p class="text-gray-400 text-xs">响应时间</p>
          <p class="text-white font-bold">{{ apiResponseTime }}ms</p>
        </div>
      </div>
    </div>

    <!-- 主要内容区域 -->
    <div class="main-content grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- 图表区域 -->
      <div class="chart-section lg:col-span-2 space-y-6">
        <!-- 能源消耗趋势图 -->
        <div class="chart-container bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
          <div class="chart-header bg-gray-900 px-6 py-4 border-b border-gray-700">
            <div class="flex items-center justify-between">
              <h3 class="text-white font-semibold flex items-center">
                <i class="fas fa-chart-line text-yellow-400 mr-2"></i>
                能源消耗趋势
              </h3>
              <div class="flex items-center space-x-2">
                <select
                  v-model="selectedTimeRange"
                  @change="onTimeRangeChange"
                  class="bg-gray-700 text-white border border-gray-600 rounded px-3 py-1 text-sm focus:outline-none focus:border-yellow-400"
                >
                  <option value="7d">近7天</option>
                  <option value="30d">近30天</option>
                  <option value="90d">近90天</option>
                </select>
              </div>
            </div>
          </div>
          
          <EnergyChart
            :chart-data="chartData"
            :chart-type="'line'"
            :height="'350px'"
            :auto-refresh="true"
            :refresh-interval="30000"
            @chart-ready="onChartReady"
            @refresh-data="refreshChartData"
          />
        </div>

        <!-- 区域分布图 -->
        <div class="chart-container bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
          <div class="chart-header bg-gray-900 px-6 py-4 border-b border-gray-700">
            <h3 class="text-white font-semibold flex items-center">
              <i class="fas fa-chart-pie text-yellow-400 mr-2"></i>
              区域消耗分布
            </h3>
          </div>
          
          <EnergyChart
            :chart-data="regionData"
            :chart-type="'pie'"
            :height="'300px'"
            @data-point-click="onRegionClick"
          />
        </div>
      </div>

      <!-- 侧边栏 -->
      <div class="sidebar space-y-6">
        <!-- 实时状态 -->
        <div class="status-panel bg-gray-800 rounded-lg border border-gray-700 p-6">
          <h3 class="text-white font-semibold mb-4 flex items-center">
            <i class="fas fa-heartbeat text-red-400 mr-2"></i>
            系统状态
          </h3>
          
          <div class="space-y-3">
            <div class="flex items-center justify-between">
              <span class="text-gray-300 text-sm">数据更新</span>
              <div class="flex items-center space-x-2">
                <div :class="['w-2 h-2 rounded-full', loading ? 'bg-yellow-400 animate-pulse' : 'bg-green-400 animate-pulse']"></div>
                <span :class="[loading ? 'text-yellow-400' : 'text-green-400', 'text-sm']">{{ loading ? '更新中' : '正常' }}</span>
              </div>
            </div>
            
            <div class="flex items-center justify-between">
              <span class="text-gray-300 text-sm">API服务</span>
              <div class="flex items-center space-x-2">
                <div :class="['w-2 h-2 rounded-full', connectionError ? 'bg-red-400' : 'bg-green-400 animate-pulse']"></div>
                <span :class="[connectionError ? 'text-red-400' : 'text-green-400', 'text-sm']">{{ connectionError ? '异常' : '在线' }}</span>
              </div>
            </div>
            
            <div class="flex items-center justify-between">
              <span class="text-gray-300 text-sm">最后更新</span>
              <span class="text-gray-400 text-sm">{{ lastUpdateTime }}</span>
            </div>

            <div class="flex items-center justify-between">
              <span class="text-gray-300 text-sm">数据记录</span>
              <span class="text-gray-400 text-sm">{{ energyData.length }} 条</span>
            </div>
          </div>
        </div>

        <!-- 快速导航 -->
        <div class="quick-nav bg-gray-800 rounded-lg border border-gray-700 p-6">
          <h3 class="text-white font-semibold mb-4 flex items-center">
            <i class="fas fa-compass text-yellow-400 mr-2"></i>
            快速导航
          </h3>
          
          <div class="space-y-2">
            <router-link
              to="/map"
              class="flex items-center space-x-3 p-3 rounded-lg bg-gray-700 hover:bg-gray-600 transition-colors duration-200"
            >
              <i class="fas fa-map-marked-alt text-blue-400"></i>
              <span class="text-white">地图视图</span>
            </router-link>
            
            <router-link
              to="/chart"
              class="flex items-center space-x-3 p-3 rounded-lg bg-gray-700 hover:bg-gray-600 transition-colors duration-200"
            >
              <i class="fas fa-chart-line text-green-400"></i>
              <span class="text-white">图表分析</span>
            </router-link>
            
            <router-link
              v-if="isAdmin"
              to="/users"
              class="flex items-center space-x-3 p-3 rounded-lg bg-gray-700 hover:bg-gray-600 transition-colors duration-200"
            >
              <i class="fas fa-users-cog text-red-400"></i>
              <span class="text-white">用户管理</span>
            </router-link>
          </div>
        </div>

        <!-- AI 分析助手 -->
        <div class="ai-assistant bg-gray-800 rounded-lg border border-gray-700 p-6">
          <h3 class="text-white font-semibold mb-4 flex items-center">
            <i class="fas fa-robot text-purple-400 mr-2"></i>
            AI 分析助手
          </h3>
          
          <div class="space-y-3">
            <textarea
              v-model="aiQuery"
              placeholder="询问关于能源数据的问题..."
              class="w-full bg-gray-700 text-white border border-gray-600 rounded-lg px-3 py-2 resize-none focus:outline-none focus:border-yellow-400"
              rows="3"
            ></textarea>
            
            <button
              @click="queryAI"
              :disabled="aiLoading || !aiQuery.trim()"
              class="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors duration-200 flex items-center justify-center space-x-2"
            >
              <i v-if="aiLoading" class="fas fa-spinner animate-spin"></i>
              <i v-else class="fas fa-paper-plane"></i>
              <span>{{ aiLoading ? '分析中...' : '发送询问' }}</span>
            </button>
            
            <div v-if="aiResponse" class="mt-4 p-3 bg-gray-700 rounded-lg border border-gray-600">
              <p class="text-gray-300 text-sm">{{ aiResponse }}</p>
            </div>
          </div>
        </div>

        <!-- 能源类型统计 -->
        <div class="energy-types bg-gray-800 rounded-lg border border-gray-700 p-6">
          <h3 class="text-white font-semibold mb-4 flex items-center">
            <i class="fas fa-industry text-orange-400 mr-2"></i>
            能源类型分布
          </h3>
          
          <div class="space-y-3">
            <div v-for="type in energyTypeStats" :key="type.name" class="bg-gray-900 rounded-lg p-3">
              <div class="flex items-center justify-between mb-2">
                <div class="flex items-center space-x-2">
                  <div :class="['w-3 h-3 rounded-full', type.color]"></div>
                  <span class="text-gray-300 text-sm">{{ type.name }}</span>
                </div>
                <div class="text-right">
                  <p class="text-white text-sm font-semibold">{{ formatValue(type.value) }}</p>
                  <p class="text-gray-400 text-xs">{{ type.percentage }}%</p>
                </div>
              </div>
              <!-- 数据可信度指示 -->
              <div class="flex items-center justify-between text-xs">
                <span class="text-gray-500">数据可信度</span>
                <span 
                  :class="[
                    'font-semibold',
                    type.avgCredibility >= 90 ? 'text-green-400' :
                    type.avgCredibility >= 70 ? 'text-yellow-400' :
                    'text-red-400'
                  ]"
                >
                  {{ type.avgCredibility }}%
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 加载状态 -->
    <div
      v-if="loading"
      class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 animate__animated animate__fadeIn"
    >
      <div class="bg-gray-800 rounded-lg p-8 text-center">
        <div class="animate-spin rounded-full h-16 w-16 border-b-2 border-yellow-400 mx-auto mb-4"></div>
        <p class="text-white text-lg">正在加载数据...</p>
        <p class="text-gray-400 text-sm mt-2">请稍候，正在从数据库获取数据</p>
      </div>
    </div>

    <!-- 错误提示 -->
    <div
      v-if="error"
      class="fixed top-4 right-4 z-50 bg-red-600 text-white p-4 rounded-lg shadow-lg animate__animated animate__slideInRight"
    >
      <div class="flex items-center space-x-3">
        <i class="fas fa-exclamation-circle"></i>
        <span>{{ error }}</span>
        <button @click="error = ''" class="ml-2 text-white hover:text-gray-200">
          <i class="fas fa-times"></i>
        </button>
      </div>
    </div>

    <!-- 成功提示 -->
    <div
      v-if="successMessage"
      class="fixed top-4 right-4 z-50 bg-green-600 text-white p-4 rounded-lg shadow-lg animate__animated animate__slideInRight"
    >
      <div class="flex items-center space-x-3">
        <i class="fas fa-check-circle"></i>
        <span>{{ successMessage }}</span>
        <button @click="successMessage = ''" class="ml-2 text-white hover:text-gray-200">
          <i class="fas fa-times"></i>
        </button>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, onMounted, onUnmounted, computed, watch, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import EnergyChart from '../components/EnergyChart.vue'

export default {
  name: 'Dashboard',
  components: {
    EnergyChart
  },
  setup() {
    const router = useRouter()
    
    // 响应式数据
    const loading = ref(false)
    const error = ref('')
    const successMessage = ref('')
    const connectionError = ref('')
    const energyData = ref([])
    const chartData = ref([])
    const regionData = ref([])
    const selectedTimeRange = ref('30d')
    const refreshTimer = ref(null)
    const dataLoaded = ref(false)
    const apiResponseTime = ref(0)
    
    // AI 助手
    const aiQuery = ref('')
    const aiResponse = ref('')
    const aiLoading = ref(false)
    
    // 用户信息
    const currentUser = ref(null)

    // 计算属性
    const totalConsumption = computed(() => {
      if (!energyData.value || energyData.value.length === 0) return 0
      return energyData.value.reduce((sum, item) => {
        const value = parseFloat(item.consumption_value || item.value || 0)
        return sum + value
      }, 0)
    })

    const activeRegions = computed(() => {
      if (!energyData.value || energyData.value.length === 0) return 0
      const regions = new Set()
      energyData.value.forEach(item => {
        if (item.region) {
          regions.add(item.region)
        }
      })
      return regions.size
    })

    const averageConsumption = computed(() => {
      if (!energyData.value || energyData.value.length === 0) return 0
      return totalConsumption.value / energyData.value.length
    })

    const peakConsumption = computed(() => {
      if (!energyData.value || energyData.value.length === 0) return 0
      return Math.max(...energyData.value.map(item => {
        return parseFloat(item.consumption_value || item.value || 0)
      }))
    })

    const growthRate = computed(() => {
      // 模拟增长率计算
      return (Math.random() * 10 + 5).toFixed(1)
    })

    const lastUpdateTime = computed(() => {
      return new Date().toLocaleString('zh-CN')
    })

    const isAdmin = computed(() => {
      return currentUser.value && currentUser.value.role === 'admin'
    })

    const uniqueDataSources = computed(() => {
      if (!energyData.value || energyData.value.length === 0) return 0
      const sources = new Set()
      energyData.value.forEach(item => {
        if (item.source_name) {
          sources.add(item.source_name)
        }
      })
      return sources.size
    })

    const averageCredibility = computed(() => {
      if (!energyData.value || energyData.value.length === 0) return 0
      const total = energyData.value.reduce((sum, item) => {
        return sum + (parseFloat(item.credibility) || 0)
      }, 0)
      return (total / energyData.value.length).toFixed(0)
    })

    const energyTypeStats = computed(() => {
      if (!energyData.value || energyData.value.length === 0) return []
      
      const typeMap = new Map()
      const total = totalConsumption.value
      
      energyData.value.forEach(item => {
        const type = item.energy_type || '未知'
        const value = parseFloat(item.consumption_value || item.value || 0)
        const credibility = item.credibility || 0
        
        if (!typeMap.has(type)) {
          typeMap.set(type, { value: 0, credibilitySum: 0, count: 0 })
        }
        const stats = typeMap.get(type)
        stats.value += value
        stats.credibilitySum += credibility
        stats.count += 1
      })

      const colors = ['bg-red-500', 'bg-yellow-500', 'bg-green-500', 'bg-blue-500', 'bg-purple-500']
      
      return Array.from(typeMap.entries()).map(([name, stats], index) => ({
        name,
        value: stats.value,
        percentage: total > 0 ? ((stats.value / total) * 100).toFixed(1) : 0,
        color: colors[index % colors.length],
        // 平均可信度
        avgCredibility: stats.count > 0 ? (stats.credibilitySum / stats.count).toFixed(0) : 0
      }))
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
      }
    }

    // API 请求函数
    const apiRequest = async (url, options = {}) => {
      const startTime = Date.now()
      try {
        const token = localStorage.getItem('auth_token')
        const response = await fetch(url, {
          ...options,
          headers: {
            'Content-Type': 'application/json',
            'Authorization': token ? `Bearer ${token}` : '',
            ...options.headers
          }
        })
        
        apiResponseTime.value = Date.now() - startTime
        
        if (!response.ok) {
          if (response.status === 401) {
            localStorage.removeItem('auth_token')
            localStorage.removeItem('user_info')
            router.push('/login')
            throw new Error('登录已过期，请重新登录')
          }
          
          const errorData = await response.json().catch(() => ({ error: '请求失败' }))
          throw new Error(errorData.error || `请求失败 (${response.status})`)
        }
        
        const data = await response.json()
        return data
      } catch (error) {
        apiResponseTime.value = Date.now() - startTime
        console.error('API请求失败:', error)
        
        if (error.name === 'TypeError' && error.message.includes('fetch')) {
          connectionError.value = '网络连接失败，请检查网络或服务器状态'
        }
        
        throw error
      }
    }

    // 获取能源数据 - 修复数据获取和处理逻辑
    const fetchEnergyData = async () => {
      try {
        loading.value = true
        error.value = ''
        connectionError.value = ''
        
        console.log('开始获取能源数据...')
        
        const params = new URLSearchParams({
          timeRange: selectedTimeRange.value
        })
        
        const data = await apiRequest(`/api/data/energy?${params}`)
        
        console.log('API返回数据:', data)
        
        if (data && data.success) {
          const rawData = data.data?.raw || []
          
          console.log('原始数据示例:', rawData[0])
          
          if (Array.isArray(rawData) && rawData.length > 0) {
            // 确保数据格式正确并转换数值类型，同时确保数据来源信息被正确捕获
            energyData.value = rawData.map(item => ({
              id: item.id,
              region: item.region || '未知区域',
              timestamp: item.timestamp,
              energy_type: item.energy_type || item.energyType || '电力',
              consumption_value: parseFloat(item.consumption_value || item.value || 0),
              unit: item.unit || 'kWh',
              // 关键修复：从后端获取数据来源信息
              source_name: item.source_name || '未知来源',
              source_type: item.source_type || 'unknown',
              credibility: item.credibility || 0,
              data_format: item.data_format || 'JSON',
              update_frequency: item.update_frequency || 'daily'
            }))
            
            // 处理图表数据 - 确保数据格式符合ECharts要求
            chartData.value = processChartData(energyData.value)
            regionData.value = processRegionData(energyData.value)
            
            dataLoaded.value = true
            successMessage.value = '数据加载成功'
            
            console.log('处理后的数据示例:', energyData.value[0])
            
            // 自动清除成功消息
            setTimeout(() => {
              successMessage.value = ''
            }, 3000)
          } else {
            console.warn('数据为空或格式不正确')
            energyData.value = []
            chartData.value = []
            regionData.value = []
            dataLoaded.value = true
          }
        } else {
          throw new Error(data?.error || '数据格式错误')
        }
      } catch (err) {
        console.error('获取能源数据失败:', err)
        error.value = err.message || '获取能源数据失败'
        connectionError.value = err.message
        
        energyData.value = []
        chartData.value = []
        regionData.value = []
        dataLoaded.value = false
      } finally {
        loading.value = false
      }
    }

    // 重新连接数据
    const reconnectData = async () => {
      connectionError.value = ''
      await fetchEnergyData()
    }

    // 处理图表数据 - 修复数据格式转换，确保传递sourceName
    const processChartData = (rawData) => {
      if (!rawData || rawData.length === 0) return []
      
      return rawData.map(item => ({
        id: item.id,
        region: item.region,
        timestamp: item.timestamp,
        energyType: item.energy_type,
        value: parseFloat(item.consumption_value || 0),
        unit: item.unit || 'kWh',
        date: item.timestamp ? new Date(item.timestamp).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        // 关键修复：透传数据来源信息给 EnergyChart 组件
        sourceName: item.source_name,
        sourceType: item.source_type,
        credibility: item.credibility,
        dataFormat: item.data_format,
        updateFrequency: item.update_frequency
      }))
    }

    // 处理区域数据
    const processRegionData = (rawData) => {
      if (!rawData || rawData.length === 0) return []
      
      const regionMap = new Map()
      
      rawData.forEach(item => {
        const region = item.region
        const value = parseFloat(item.consumption_value || 0)
        // 注意：这里聚合数据时暂时丢失了具体的 source_name，因为是按区域聚合
        // 如果需要在饼图中显示来源，可能需要更复杂的聚合逻辑或tooltip处理
        if (region && !isNaN(value)) {
          regionMap.set(region, (regionMap.get(region) || 0) + value)
        }
      })
      
      return Array.from(regionMap.entries()).map(([region, totalValue]) => ({
        region,
        value: totalValue,
        energyType: '总计',
        unit: 'kWh',
        sourceName: '聚合数据' // 饼图聚合数据暂不显示单一来源
      }))
    }

    // AI 查询
    const queryAI = async () => {
      try {
        aiLoading.value = true
        aiResponse.value = ''
        
        const context = `当前仪表盘显示了${activeRegions.value}个区域的能源数据，总消耗量为${formatValue(totalConsumption.value)}kWh，平均消耗量为${formatValue(averageConsumption.value)}kWh，峰值消耗为${formatValue(peakConsumption.value)}kWh。`
        
        const data = await apiRequest('/api/ai/query', {
          method: 'POST',
          body: JSON.stringify({
            question: aiQuery.value,
            context: context
          })
        })
        
        if (data && data.success) {
          aiResponse.value = data.response
          successMessage.value = 'AI分析完成'
          setTimeout(() => {
            successMessage.value = ''
          }, 3000)
        } else {
          throw new Error(data?.error || 'AI分析失败')
        }
      } catch (err) {
        error.value = err.message || 'AI分析失败'
      } finally {
        aiLoading.value = false
      }
    }

    // 事件处理函数
    const refreshData = () => {
      fetchEnergyData()
    }

    const refreshChartData = () => {
      fetchEnergyData()
    }

    const onTimeRangeChange = () => {
      fetchEnergyData()
    }

    const onChartReady = (chart) => {
      console.log('图表初始化完成:', chart)
    }

    const onRegionClick = (params) => {
      if (params && params.name) {
        router.push({
          path: '/map',
          query: { region: params.name }
        })
      }
    }

    const exportReport = () => {
      try {
        const reportData = {
          timestamp: new Date().toISOString(),
          totalConsumption: totalConsumption.value,
          activeRegions: activeRegions.value,
          averageConsumption: averageConsumption.value,
          peakConsumption: peakConsumption.value,
          energyData: energyData.value,
          energyTypeStats: energyTypeStats.value
        }
        
        const blob = new Blob([JSON.stringify(reportData, null, 2)], {
          type: 'application/json'
        })
        
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = `energy-report-${Date.now()}.json`
        link.click()
        
        URL.revokeObjectURL(url)
        successMessage.value = '报告导出成功'
        setTimeout(() => {
          successMessage.value = ''
        }, 3000)
      } catch (err) {
        error.value = '导出报告失败'
      }
    }

    // 工具函数
    const formatValue = (value) => {
      if (!value && value !== 0) return '0'
      return parseFloat(value).toLocaleString('zh-CN', {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1
      })
    }

    // 设置自动刷新
    const setupAutoRefresh = () => {
      refreshTimer.value = setInterval(() => {
        if (!loading.value) {
          fetchEnergyData()
        }
      }, 60000) // 每分钟刷新一次
    }

    const clearAutoRefresh = () => {
      if (refreshTimer.value) {
        clearInterval(refreshTimer.value)
        refreshTimer.value = null
      }
    }

    // 监听时间范围变化
    watch(selectedTimeRange, () => {
      if (dataLoaded.value) {
        fetchEnergyData()
      }
    })

    // 组件挂载
    onMounted(async () => {
      getCurrentUser()
      await nextTick()
      await fetchEnergyData()
      setupAutoRefresh()
    })

    // 组件卸载
    onUnmounted(() => {
      clearAutoRefresh()
    })

    return {
      // 数据
      loading,
      error,
      successMessage,
      connectionError,
      energyData,
      chartData,
      regionData,
      selectedTimeRange,
      aiQuery,
      aiResponse,
      aiLoading,
      currentUser,
      dataLoaded,
      apiResponseTime,
      
      // 计算属性
      totalConsumption,
      activeRegions,
      averageConsumption,
      peakConsumption,
      growthRate,
      lastUpdateTime,
      isAdmin,
      energyTypeStats,
      uniqueDataSources,
      averageCredibility,
      
      // 方法
      refreshData,
      refreshChartData,
      reconnectData,
      onTimeRangeChange,
      onChartReady,
      onRegionClick,
      exportReport,
      queryAI,
      formatValue
    }
  }
}
</script>

<style scoped>
.dashboard-container {
  min-height: 100vh;
}

.metric-card {
  transition: all 0.3s ease;
  background: linear-gradient(135deg, #1f2937 0%, #111827 100%);
}

.metric-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.4);
}

.chart-container {
  background: linear-gradient(135deg, #1f2937 0%, #111827 100%);
}

.chart-header {
  background: linear-gradient(135deg, #111827 0%, #0f172a 100%);
}

/* 响应式设计 */
@media (max-width: 768px) {
  .metrics-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .main-content {
    grid-template-columns: 1fr;
  }
  
  .page-header .flex {
    flex-direction: column;
    align-items: stretch;
  }
}

@media (max-width: 640px) {
  .metrics-grid {
    grid-template-columns: 1fr;
  }
}

/* 动画效果 */
.animate__animated {
  animation-duration: 0.5s;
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