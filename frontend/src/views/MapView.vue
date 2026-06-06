<template>
  <div class="map-view-container min-h-screen bg-gray-900">
    <!-- 页面头部 -->
    <div class="page-header bg-black bg-opacity-50 backdrop-blur-sm border-b border-gray-700 sticky top-0 z-30">
      <div class="container mx-auto px-6 py-4">
        <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between">
          <div class="flex items-center space-x-4 mb-4 lg:mb-0">
            <div class="w-12 h-12 bg-gradient-to-r from-red-600 to-yellow-500 rounded-lg flex items-center justify-center animate__animated animate__pulse">
              <i class="fas fa-map-marked-alt text-white text-xl"></i>
            </div>
            <div>
              <h1 class="text-3xl font-bold text-white">地图视图</h1>
              <p class="text-gray-400 text-sm">实时展示各区域能源消耗数据分布</p>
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
              @click="toggleFullscreen"
              class="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors duration-200 flex items-center space-x-2"
            >
              <i :class="isFullscreen ? 'fas fa-compress' : 'fas fa-expand'"></i>
              <span>{{ isFullscreen ? '退出全屏' : '全屏显示' }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 主要内容区域 -->
    <div class="main-content flex flex-col lg:flex-row h-full">
      <!-- 侧边栏控制面板 -->
      <div class="sidebar w-full lg:w-80 bg-gray-800 border-r border-gray-700 p-6 lg:h-screen lg:overflow-y-auto">
        <!-- 数据概览 -->
        <div class="overview-section mb-6">
          <h3 class="text-white font-semibold text-lg mb-4 flex items-center">
            <i class="fas fa-chart-bar text-yellow-400 mr-2"></i>
            数据概览
          </h3>
          
          <div class="grid grid-cols-2 gap-4">
            <div class="stat-card bg-gray-900 rounded-lg p-4 border border-gray-600">
              <div class="flex items-center justify-between">
                <div>
                  <p class="text-gray-400 text-xs">总消耗量</p>
                  <p class="text-white font-bold text-lg">{{ formatValue(totalConsumption) }}</p>
                </div>
                <i class="fas fa-bolt text-yellow-400"></i>
              </div>
            </div>
            
            <div class="stat-card bg-gray-900 rounded-lg p-4 border border-gray-600">
              <div class="flex items-center justify-between">
                <div>
                  <p class="text-gray-400 text-xs">活跃区域</p>
                  <p class="text-white font-bold text-lg">{{ activeRegions }}</p>
                </div>
                <i class="fas fa-map-marker-alt text-red-400"></i>
              </div>
            </div>
            
            <div class="stat-card bg-gray-900 rounded-lg p-4 border border-gray-600">
              <div class="flex items-center justify-between">
                <div>
                  <p class="text-gray-400 text-xs">平均值</p>
                  <p class="text-white font-bold text-lg">{{ formatValue(averageConsumption) }}</p>
                </div>
                <i class="fas fa-chart-line text-green-400"></i>
              </div>
            </div>
            
            <div class="stat-card bg-gray-900 rounded-lg p-4 border border-gray-600">
              <div class="flex items-center justify-between">
                <div>
                  <p class="text-gray-400 text-xs">峰值</p>
                  <p class="text-white font-bold text-lg">{{ formatValue(peakConsumption) }}</p>
                </div>
                <i class="fas fa-arrow-up text-red-400"></i>
              </div>
            </div>
          </div>
        </div>

        <!-- 数据来源统计（新增：展示data_sources表信息）-->
        <div class="data-sources-section mb-6">
          <h3 class="text-white font-semibold text-lg mb-4 flex items-center">
            <i class="fas fa-database text-blue-400 mr-2"></i>
            数据来源统计
          </h3>
          
          <div class="space-y-3">
            <div
              v-for="source in dataSourceStats"
              :key="source.name"
              class="bg-gray-900 rounded-lg p-3 border border-gray-600"
            >
              <div class="flex items-center justify-between mb-2">
                <span class="text-white font-medium text-sm">{{ source.name }}</span>
                <span
                  :class="[
                    'px-2 py-1 rounded text-xs font-bold',
                    source.credibility >= 90 ? 'bg-green-600 text-white' :
                    source.credibility >= 70 ? 'bg-yellow-600 text-white' :
                    'bg-red-600 text-white'
                  ]"
                >
                  可信度 {{ source.credibility }}%
                </span>
              </div>
              <div class="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span class="text-gray-400">类型:</span>
                  <span class="text-white ml-1">{{ source.type }}</span>
                </div>
                <div>
                  <span class="text-gray-400">格式:</span>
                  <span class="text-white ml-1">{{ source.format }}</span>
                </div>
                <div>
                  <span class="text-gray-400">频率:</span>
                  <span class="text-white ml-1">{{ source.frequency }}</span>
                </div>
                <div>
                  <span class="text-gray-400">记录数:</span>
                  <span class="text-white ml-1">{{ source.count }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 筛选控制 -->
        <div class="filter-section mb-6">
          <h3 class="text-white font-semibold text-lg mb-4 flex items-center">
            <i class="fas fa-filter text-yellow-400 mr-2"></i>
            数据筛选
          </h3>
          
          <div class="space-y-4">
            <!-- 时间范围选择 -->
            <div>
              <label class="block text-gray-300 text-sm font-medium mb-2">时间范围</label>
              <select
                v-model="selectedTimeRange"
                @change="onTimeRangeChange"
                class="w-full bg-gray-700 text-white border border-gray-600 rounded-lg px-3 py-2 focus:outline-none focus:border-yellow-400"
              >
                <option value="7d">近7天</option>
                <option value="30d">近30天</option>
                <option value="90d">近90天</option>
                <option value="1y">近1年</option>
              </select>
            </div>
            
            <!-- 区域选择 -->
            <div>
              <label class="block text-gray-300 text-sm font-medium mb-2">区域筛选</label>
              <select
                v-model="selectedRegion"
                @change="onRegionChange"
                class="w-full bg-gray-700 text-white border border-gray-600 rounded-lg px-3 py-2 focus:outline-none focus:border-yellow-400"
              >
                <option value="all">全部区域</option>
                <option v-for="region in availableRegions" :key="region" :value="region">
                  {{ region }}
                </option>
              </select>
            </div>
            
            <!-- 能源类型选择 -->
            <div>
              <label class="block text-gray-300 text-sm font-medium mb-2">能源类型</label>
              <div class="space-y-2">
                <label v-for="type in energyTypes" :key="type" class="flex items-center">
                  <input
                    type="checkbox"
                    :value="type"
                    v-model="selectedEnergyTypes"
                    @change="onEnergyTypeChange"
                    class="rounded border-gray-600 bg-gray-700 text-yellow-400 focus:ring-yellow-400 mr-2"
                  >
                  <span class="text-gray-300 text-sm">{{ type }}</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        <!-- 区域排行榜 -->
        <div class="ranking-section mb-6">
          <h3 class="text-white font-semibold text-lg mb-4 flex items-center">
            <i class="fas fa-trophy text-yellow-400 mr-2"></i>
            消耗排行
          </h3>
          
          <div class="space-y-3">
            <div
              v-for="(region, index) in topRegions"
              :key="region.name"
              class="flex items-center justify-between bg-gray-900 rounded-lg p-3 border border-gray-600 hover:border-yellow-500 transition-colors duration-200 cursor-pointer"
              @click="focusOnRegion(region.name)"
            >
              <div class="flex items-center space-x-3">
                <div
                  :class="[
                    'w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold',
                    index === 0 ? 'bg-yellow-500 text-black' :
                    index === 1 ? 'bg-gray-400 text-black' :
                    index === 2 ? 'bg-yellow-600 text-white' :
                    'bg-gray-600 text-white'
                  ]"
                >
                  {{ index + 1 }}
                </div>
                <span class="text-white text-sm">{{ region.name }}</span>
              </div>
              <span class="text-gray-300 text-sm">{{ formatValue(region.value) }}</span>
            </div>
          </div>
        </div>

        <!-- AI 分析助手 -->
        <div class="ai-section">
          <h3 class="text-white font-semibold text-lg mb-4 flex items-center">
            <i class="fas fa-robot text-yellow-400 mr-2"></i>
            AI 分析助手
          </h3>
          
          <div class="bg-gray-900 rounded-lg p-4 border border-gray-600">
            <textarea
              v-model="aiQuery"
              placeholder="询问关于能源数据的问题..."
              class="w-full bg-gray-800 text-white border border-gray-600 rounded-lg px-3 py-2 resize-none focus:outline-none focus:border-yellow-400"
              rows="3"
            ></textarea>
            
            <button
              @click="queryAI"
              :disabled="aiLoading || !aiQuery.trim()"
              class="w-full mt-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors duration-200 flex items-center justify-center space-x-2"
            >
              <i v-if="aiLoading" class="fas fa-spinner animate-spin"></i>
              <i v-else class="fas fa-paper-plane"></i>
              <span>{{ aiLoading ? '分析中...' : '发送询问' }}</span>
            </button>
            
            <div v-if="aiResponse" class="mt-4 p-3 bg-gray-800 rounded-lg border border-gray-600">
              <p class="text-gray-300 text-sm">{{ aiResponse }}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- 地图主体区域 -->
      <div class="map-main flex-1 relative" :class="{ 'fixed inset-0 z-50 bg-gray-900': isFullscreen }">
        <!-- 地图组件 -->
        <MapComponent
          :energy-data="processedEnergyData"
          :height="mapHeight"
          :auto-refresh="true"
          :refresh-interval="30000"
          @region-selected="onMapRegionSelected"
          @marker-clicked="onMapMarkerClicked"
          @data-updated="onMapDataUpdated"
        />
        
        <!-- 全屏模式下的控制按钮 -->
        <div v-if="isFullscreen" class="absolute top-4 right-4 z-40">
          <button
            @click="toggleFullscreen"
            class="bg-black bg-opacity-80 text-white p-3 rounded-lg hover:bg-opacity-100 transition-all duration-200"
          >
            <i class="fas fa-times"></i>
          </button>
        </div>
        
        <!-- 地图加载状态 -->
        <div
          v-if="loading"
          class="absolute inset-0 bg-gray-900 bg-opacity-75 flex items-center justify-center z-30"
        >
          <div class="text-center">
            <div class="animate-spin rounded-full h-16 w-16 border-b-2 border-yellow-400 mx-auto mb-4"></div>
            <p class="text-white text-lg">正在加载地图数据...</p>
            <p class="text-gray-400 text-sm mt-2">{{ loadingMessage }}</p>
          </div>
        </div>
        
        <!-- 错误状态 -->
        <div
          v-if="error"
          class="absolute inset-0 bg-gray-900 bg-opacity-75 flex items-center justify-center z-30"
        >
          <div class="text-center max-w-md mx-4">
            <i class="fas fa-exclamation-triangle text-red-500 text-4xl mb-4"></i>
            <p class="text-white text-lg mb-4">{{ error }}</p>
            <button
              @click="refreshData"
              class="bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg transition-colors duration-200"
            >
              重新加载
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Toast 通知 -->
    <div
      v-if="toast.show"
      :class="[
        'fixed top-4 right-4 z-50 px-6 py-4 rounded-lg shadow-lg animate__animated',
        toast.type === 'success' ? 'bg-green-600' : 'bg-red-600',
        toast.show ? 'animate__slideInRight' : 'animate__slideOutRight'
      ]"
    >
      <div class="flex items-center space-x-3">
        <i
          :class="[
            'text-white',
            toast.type === 'success' ? 'fas fa-check-circle' : 'fas fa-exclamation-circle'
          ]"
        ></i>
        <span class="text-white">{{ toast.message }}</span>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, onMounted, onUnmounted, computed, watch } from 'vue'
import MapComponent from '../components/MapComponent.vue'

export default {
  name: 'MapView',
  components: {
    MapComponent
  },
  setup() {
    // 响应式数据
    const rawEnergyData = ref([])
    const loading = ref(false)
    const loadingMessage = ref('')
    const error = ref('')
    const isFullscreen = ref(false)
    
    // 筛选条件
    const selectedTimeRange = ref('30d')
    const selectedRegion = ref('all')
    const selectedEnergyTypes = ref(['电力', '天然气', '煤炭', '石油'])
    
    // AI 助手
    const aiQuery = ref('')
    const aiResponse = ref('')
    const aiLoading = ref(false)
    
    // Toast 通知
    const toast = ref({
      show: false,
      message: '',
      type: 'success'
    })

    // 能源类型配置
    const energyTypes = ['电力', '天然气', '煤炭', '石油']

    // 计算属性
    const mapHeight = computed(() => {
      return isFullscreen.value ? '100vh' : 'calc(100vh - 120px)'
    })

    const availableRegions = computed(() => {
      const regions = new Set()
      rawEnergyData.value.forEach(item => {
        const region = item.region || item.region_name
        if (region && region.trim()) {
          regions.add(region)
        }
      })
      return Array.from(regions).sort()
    })

    // 处理后端数据格式，转换为前端期望的格式（增强数据来源信息）
    const processedEnergyData = computed(() => {
      if (!Array.isArray(rawEnergyData.value)) {
        return []
      }

      return rawEnergyData.value
        .filter(item => {
          // 数据有效性验证
          const region = item.region || item.region_name
          const energyType = item.energy_type || item.energyType
          const value = item.consumption_value || item.value
          
          if (!region || !energyType || (!value && value !== 0)) {
            return false
          }

          // 区域筛选
          const regionMatch = selectedRegion.value === 'all' || region === selectedRegion.value
          
          // 能源类型筛选
          const typeMatch = selectedEnergyTypes.value.includes(energyType)
          
          return regionMatch && typeMatch
        })
        .map(item => ({
          // 统一数据格式（集成data_sources表信息）
          id: item.id,
          region: item.region || item.region_name,
          energyType: item.energy_type || item.energyType,
          value: parseFloat(item.consumption_value || item.value || 0),
          unit: item.unit || 'kWh',
          timestamp: item.timestamp || item.created_at,
          date: item.timestamp ? new Date(item.timestamp).toISOString().split('T')[0] : '',
          formattedValue: parseFloat(item.consumption_value || item.value || 0).toFixed(2),
          // 新增：数据来源信息（来自data_sources表）
          sourceId: item.source_id || null,
          sourceName: item.source_name || '未知来源',
          sourceType: item.source_type || 'unknown',
          credibility: item.credibility || 0,
          dataFormat: item.data_format || 'unknown',
          updateFrequency: item.update_frequency || 'unknown',
          lastUpdate: item.last_update || null,
          // 增强的显示文本（包含数据来源）
          displayText: `${item.region || item.region_name} - ${item.energy_type || item.energyType}: ${parseFloat(item.consumption_value || item.value || 0).toFixed(2)} ${item.unit || 'kWh'}`,
          detailedInfo: `来源: ${item.source_name || '未知'} | 可信度: ${item.credibility || 0}% | 格式: ${item.data_format || '未知'}`
        }))
    })

    const totalConsumption = computed(() => {
      return processedEnergyData.value.reduce((sum, item) => sum + item.value, 0)
    })

    const averageConsumption = computed(() => {
      if (processedEnergyData.value.length === 0) return 0
      return totalConsumption.value / processedEnergyData.value.length
    })

    const peakConsumption = computed(() => {
      if (processedEnergyData.value.length === 0) return 0
      return Math.max(...processedEnergyData.value.map(item => item.value))
    })

    const activeRegions = computed(() => {
      return availableRegions.value.length
    })

    const topRegions = computed(() => {
      const regionStats = {}
      processedEnergyData.value.forEach(item => {
        const region = item.region
        regionStats[region] = (regionStats[region] || 0) + item.value
      })

      return Object.entries(regionStats)
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 5)
    })

    // 数据来源统计（新增：统计data_sources表信息）
    const dataSourceStats = computed(() => {
      const sourceMap = new Map()
      
      processedEnergyData.value.forEach(item => {
        const sourceName = item.sourceName || '未知来源'
        
        if (!sourceMap.has(sourceName)) {
          sourceMap.set(sourceName, {
            name: sourceName,
            type: item.sourceType || 'unknown',
            format: item.dataFormat || 'unknown',
            frequency: item.updateFrequency || 'unknown',
            credibility: item.credibility || 0,
            count: 0
          })
        }
        
        const stats = sourceMap.get(sourceName)
        stats.count++
      })
      
      return Array.from(sourceMap.values())
        .sort((a, b) => b.credibility - a.credibility)
    })

    // API 请求函数
    const apiRequest = async (url, options = {}) => {
      try {
        const token = localStorage.getItem('auth_token')
        if (!token) {
          throw new Error('用户未登录')
        }

        const response = await fetch(url, {
          ...options,
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
            ...options.headers
          }
        })
        
        if (!response.ok) {
          if (response.status === 401) {
            // 令牌过期，跳转到登录页
            localStorage.removeItem('auth_token')
            localStorage.removeItem('user_info')
            window.location.href = '/#/login'
            throw new Error('登录已过期，请重新登录')
          }
          throw new Error(`请求失败: ${response.status}`)
        }

        const data = await response.json()
        return data
      } catch (error) {
        console.error('API请求失败:', error)
        throw error
      }
    }

    // 获取能源数据
    const fetchEnergyData = async () => {
      try {
        loading.value = true
        loadingMessage.value = '正在获取能源数据...'
        error.value = ''
        
        const params = new URLSearchParams({
          timeRange: selectedTimeRange.value
        })
        
        if (selectedRegion.value !== 'all') {
          params.append('region', selectedRegion.value)
        }
        
        console.log('请求参数:', params.toString())
        
        const data = await apiRequest(`/api/data/energy?${params}`)
        
        console.log('API响应数据:', data)
        
        if (data.success && data.data) {
          // 处理不同的数据结构
          let energyList = []
          
          if (data.data.raw && Array.isArray(data.data.raw)) {
            energyList = data.data.raw
          } else if (data.data.chart && Array.isArray(data.data.chart)) {
            energyList = data.data.chart
          } else if (Array.isArray(data.data)) {
            energyList = data.data
          } else {
            console.warn('未知的数据格式:', data.data)
          }
          
          console.log('解析后的能源数据:', energyList)
          
          rawEnergyData.value = energyList
          loadingMessage.value = `成功加载${energyList.length}条数据记录`
          
          setTimeout(() => {
            showToast(`数据加载成功，共${energyList.length}条记录`, 'success')
          }, 500)
        } else {
          throw new Error(data.message || '数据格式错误')
        }
      } catch (err) {
        console.error('获取能源数据失败:', err)
        error.value = err.message || '获取能源数据失败'
        rawEnergyData.value = []
        showToast(error.value, 'error')
      } finally {
        loading.value = false
        loadingMessage.value = ''
      }
    }

    // AI 查询
    const queryAI = async () => {
      try {
        aiLoading.value = true
        aiResponse.value = ''
        
        const context = `当前地图显示了${availableRegions.value.length}个区域的能源数据，总消耗量为${formatValue(totalConsumption.value)}kWh，平均消耗量为${formatValue(averageConsumption.value)}kWh。`
        
        const data = await apiRequest('/api/ai/query', {
          method: 'POST',
          body: JSON.stringify({
            question: aiQuery.value,
            context: context
          })
        })
        
        if (data.success) {
          aiResponse.value = data.response
          showToast('AI分析完成', 'success')
        } else {
          throw new Error('AI分析失败')
        }
      } catch (err) {
        showToast(err.message || 'AI分析失败', 'error')
      } finally {
        aiLoading.value = false
      }
    }

    // 事件处理函数
    const refreshData = () => {
      fetchEnergyData()
    }

    const toggleFullscreen = () => {
      isFullscreen.value = !isFullscreen.value
    }

    const onTimeRangeChange = () => {
      fetchEnergyData()
    }

    const onRegionChange = () => {
      // 筛选条件变化会自动触发计算属性更新
      showToast(`已切换到区域：${selectedRegion.value === 'all' ? '全部区域' : selectedRegion.value}`, 'success')
    }

    const onEnergyTypeChange = () => {
      // 筛选条件变化会自动触发计算属性更新
      showToast(`能源类型筛选已更新`, 'success')
    }

    const onMapRegionSelected = (region) => {
      selectedRegion.value = region
      showToast(`地图选中区域：${region}`, 'success')
    }

    const onMapMarkerClicked = (markerData) => {
      showToast(`选中区域：${markerData.region}`, 'success')
    }

    const onMapDataUpdated = (regionData) => {
      console.log('地图数据已更新:', regionData)
    }

    const focusOnRegion = (regionName) => {
      selectedRegion.value = regionName
      showToast(`聚焦到区域：${regionName}`, 'success')
    }

    const showToast = (message, type = 'success') => {
      toast.value = {
        show: true,
        message,
        type
      }
      
      setTimeout(() => {
        toast.value.show = false
      }, 3000)
    }

    // 工具函数
    const formatValue = (value) => {
      if (!value && value !== 0) return '0'
      const num = parseFloat(value)
      if (isNaN(num)) return '0'
      return num.toLocaleString('zh-CN', {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1
      })
    }

    // 键盘事件处理
    const handleKeydown = (event) => {
      if (event.key === 'Escape' && isFullscreen.value) {
        toggleFullscreen()
      }
    }

    // 监听数据变化
    watch([selectedTimeRange, selectedRegion], () => {
      fetchEnergyData()
    }, { immediate: false })

    // 监听能源类型变化
    watch(selectedEnergyTypes, () => {
      console.log('能源类型筛选变化:', selectedEnergyTypes.value)
    }, { deep: true })

    // 全局错误处理
    const handleGlobalError = (event) => {
      // 忽略 Leaflet 动画同步过程中的非致命错误
      const errorMsg = event.error?.message || event.message || ''
      if (errorMsg.includes('latLngToLayerPoint') || errorMsg.includes('_latLngToNewLayerPoint')) {
        console.warn('忽略地图动画过程中的非致命错误:', errorMsg)
        return
      }
      
      console.error('全局错误:', event.error, event.error?.stack)
      showToast('系统发生错误，请刷新页面重试', 'error')
    }

    const handleUnhandledRejection = (event) => {
      console.error('未处理的Promise拒绝:', event.reason)
      showToast('网络请求失败，请检查网络连接', 'error')
    }

    // 组件挂载
    onMounted(() => {
      console.log('MapView组件挂载')
      document.addEventListener('keydown', handleKeydown)
      window.addEventListener('error', handleGlobalError)
      window.addEventListener('unhandledrejection', handleUnhandledRejection)
      
      // 延迟加载数据，确保组件完全挂载
      setTimeout(() => {
        fetchEnergyData()
      }, 100)
    })

    // 组件卸载
    onUnmounted(() => {
      document.removeEventListener('keydown', handleKeydown)
      window.removeEventListener('error', handleGlobalError)
      window.removeEventListener('unhandledrejection', handleUnhandledRejection)
    })

    return {
      // 数据
      rawEnergyData,
      loading,
      loadingMessage,
      error,
      isFullscreen,
      selectedTimeRange,
      selectedRegion,
      selectedEnergyTypes,
      aiQuery,
      aiResponse,
      aiLoading,
      toast,
      energyTypes,
      
      // 计算属性
      mapHeight,
      availableRegions,
      processedEnergyData,
      totalConsumption,
      averageConsumption,
      peakConsumption,
      activeRegions,
      topRegions,
      dataSourceStats,
      
      // 方法
      refreshData,
      toggleFullscreen,
      onTimeRangeChange,
      onRegionChange,
      onEnergyTypeChange,
      onMapRegionSelected,
      onMapMarkerClicked,
      onMapDataUpdated,
      focusOnRegion,
      queryAI,
      formatValue
    }
  }
}
</script>

<style scoped>
.map-view-container {
  min-height: 100vh;
}

.sidebar {
  background: linear-gradient(135deg, #1f2937 0%, #111827 100%);
}

.stat-card {
  transition: all 0.3s ease;
}

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.3);
}

.page-header {
  background: linear-gradient(135deg, rgba(0,0,0,0.8) 0%, rgba(31,41,55,0.8) 100%);
}

/* 响应式设计 */
@media (max-width: 1024px) {
  .main-content {
    flex-direction: column;
  }
  
  .sidebar {
    width: 100%;
    height: auto;
  }
  
  .map-main {
    height: 60vh;
  }
}

@media (max-width: 768px) {
  .page-header .flex {
    flex-direction: column;
    align-items: stretch;
  }
  
  .overview-section .grid {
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