<template>
  <div class="min-h-screen bg-gray-900 p-6">
    <!-- 页面标题 -->
    <div class="mb-8">
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-3xl font-bold text-white mb-2 animate__animated animate__fadeInLeft">
            <i class="fas fa-chart-line text-yellow-400 mr-3"></i>
            图表分析
          </h1>
          <p class="text-gray-400 animate__animated animate__fadeInLeft animate__delay-100">
            深度分析能源消耗数据，洞察趋势变化与数据来源可靠性
          </p>
        </div>
        
        <!-- 操作按钮 -->
        <div class="flex items-center space-x-4 animate__animated animate__fadeInRight">
          <button
            @click="refreshData"
            :disabled="loading"
            class="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors duration-200 btn-glow"
          >
            <i class="fas fa-sync-alt mr-2" :class="{ 'animate-spin': loading }"></i>
            刷新数据
          </button>
          
          <button
            @click="exportChart"
            class="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition-colors duration-200 btn-glow"
          >
            <i class="fas fa-download mr-2"></i>
            导出图表
          </button>
        </div>
      </div>
    </div>

    <!-- 筛选控制面板 -->
    <div class="bg-gray-800 rounded-lg p-6 mb-8 card-shadow animate__animated animate__fadeInUp">
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
        <!-- 地区选择 -->
        <div>
          <label class="block text-gray-300 text-sm font-medium mb-2">选择地区</label>
          <select
            v-model="selectedRegion"
            @change="fetchData"
            class="w-full bg-gray-700 text-white border border-gray-600 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">全部地区</option>
            <option value="北京市">北京市</option>
            <option value="上海市">上海市</option>
            <option value="广东省">广东省</option>
            <option value="浙江省">浙江省</option>
            <option value="江苏省">江苏省</option>
            <option value="四川省">四川省</option>
          </select>
        </div>

        <!-- 能源类型选择 -->
        <div>
          <label class="block text-gray-300 text-sm font-medium mb-2">能源类型</label>
          <select
            v-model="selectedEnergyType"
            @change="fetchData"
            class="w-full bg-gray-700 text-white border border-gray-600 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">全部类型</option>
            <option value="电力">电力</option>
            <option value="天然气">天然气</option>
            <option value="煤炭">煤炭</option>
            <option value="石油">石油</option>
          </select>
        </div>

        <!-- 时间范围选择 -->
        <div>
          <label class="block text-gray-300 text-sm font-medium mb-2">时间范围</label>
          <select
            v-model="selectedTimeRange"
            @change="fetchData"
            class="w-full bg-gray-700 text-white border border-gray-600 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="7d">最近7天</option>
            <option value="30d">最近30天</option>
            <option value="90d">最近90天</option>
          </select>
        </div>

        <!-- 图表类型选择 -->
        <div>
          <label class="block text-gray-300 text-sm font-medium mb-2">图表类型</label>
          <select
            v-model="selectedChartType"
            @change="updateChartType"
            class="w-full bg-gray-700 text-white border border-gray-600 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="line">折线图</option>
            <option value="bar">柱状图</option>
            <option value="pie">饼图</option>
            <option value="area">面积图</option>
          </select>
        </div>
      </div>
    </div>

    <!-- 数据统计卡片 -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
      <div
        v-for="(stat, index) in statisticsData"
        :key="stat.title"
        class="bg-gradient-to-r from-gray-800 to-gray-700 rounded-lg p-6 card-shadow animate__animated animate__fadeInUp"
        :class="`animate__delay-${(index + 1) * 100}`"
      >
        <div class="flex items-center justify-between">
          <div>
            <p class="text-gray-400 text-sm">{{ stat.title }}</p>
            <p class="text-2xl font-bold text-white mt-1">{{ stat.value }}</p>
            <p class="text-xs mt-2" :class="stat.trend >= 0 ? 'text-green-400' : 'text-red-400'">
              <i :class="stat.trend >= 0 ? 'fas fa-arrow-up' : 'fas fa-arrow-down'"></i>
              {{ Math.abs(stat.trend) }}% 较上期
            </p>
          </div>
          <div class="w-12 h-12 rounded-full flex items-center justify-center" :class="stat.bgColor">
            <i :class="stat.icon" class="text-white text-xl"></i>
          </div>
        </div>
      </div>
    </div>

    <!-- 主图表区域 -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
      <!-- 主要趋势图表 -->
      <div class="bg-gray-800 bg-opacity-40 backdrop-blur-md rounded-lg p-6 border border-gray-700 shadow-xl animate__animated animate__fadeInLeft">
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-xl font-semibold text-white">能源消耗趋势</h3>
          <div class="flex items-center space-x-2">
            <button
              @click="showRegionFilter = !showRegionFilter"
              class="bg-gray-700 hover:bg-gray-600 text-white px-3 py-1.5 rounded-lg text-sm transition-colors duration-200 flex items-center space-x-2"
            >
              <i class="fas fa-filter"></i>
              <span>筛选地区 ({{ selectedTrendRegions.length }})</span>
            </button>
          </div>
        </div>
        
        <!-- 地区筛选面板 -->
        <div v-if="showRegionFilter" class="mb-4 bg-gray-900 rounded-lg p-4 border border-gray-600">
          <div class="flex items-center justify-between mb-3">
            <span class="text-gray-300 text-sm font-medium">选择要显示的地区（最多10个）</span>
            <div class="flex items-center space-x-2">
              <button
                @click="selectTopRegions"
                class="text-blue-400 hover:text-blue-300 text-xs transition-colors duration-200"
              >
                Top 10
              </button>
              <span class="text-gray-500">|</span>
              <button
                @click="clearTrendRegions"
                class="text-red-400 hover:text-red-300 text-xs transition-colors duration-200"
              >
                清空
              </button>
            </div>
          </div>
          
          <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 max-h-48 overflow-y-auto">
            <label
              v-for="region in availableRegions"
              :key="region"
              class="flex items-center space-x-2 p-2 rounded hover:bg-gray-800 cursor-pointer transition-colors duration-200"
            >
              <input
                type="checkbox"
                :value="region"
                v-model="selectedTrendRegions"
                :disabled="selectedTrendRegions.length >= 10 && !selectedTrendRegions.includes(region)"
                class="form-checkbox h-4 w-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
              >
              <span class="text-gray-300 text-sm">{{ region }}</span>
            </label>
          </div>
          
          <div v-if="selectedTrendRegions.length >= 10" class="mt-3 text-yellow-400 text-xs flex items-center">
            <i class="fas fa-info-circle mr-2"></i>
            <span>已达到最大选择数量（10个），取消选择后可继续添加</span>
          </div>
        </div>
        
        <div
          ref="mainChart"
          class="w-full h-96 chart-container"
        ></div>
      </div>

      <!-- 地区对比图表 -->
      <div class="bg-gray-800 bg-opacity-40 backdrop-blur-md rounded-lg p-6 border border-gray-700 shadow-xl animate__animated animate__fadeInRight">
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-xl font-semibold text-white">地区消耗排名 (Top 15)</h3>
          <button
            @click="toggleComparisonView"
            class="text-gray-400 hover:text-white transition-colors duration-200"
          >
            <i class="fas fa-sort-amount-down"></i>
          </button>
        </div>
        
        <div
          ref="comparisonChart"
          class="w-full h-96 chart-container"
        ></div>
      </div>
    </div>

    <!-- 预测分析模块 -->
    <div v-if="selectedRegion !== 'all'" class="mb-8">
      <PredictionChart :region="selectedRegion" />
    </div>

    <!-- 详细数据表格 -->
    <div class="bg-gray-800 rounded-lg p-6 card-shadow animate__animated animate__fadeInUp animate__delay-300">
      <div class="flex items-center justify-between mb-4">
        <h3 class="text-xl font-semibold text-white">详细数据（含来源信息）</h3>
        <div class="flex items-center space-x-4">
          <input
            v-model="searchKeyword"
            type="text"
            placeholder="搜索地区或能源..."
            class="bg-gray-700 text-white border border-gray-600 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
          <button
            @click="sortData"
            class="text-gray-400 hover:text-white transition-colors duration-200"
          >
            <i class="fas fa-sort"></i>
          </button>
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead>
            <tr class="border-b border-gray-700">
              <th class="text-left text-gray-300 py-3 px-4">地区</th>
              <th class="text-left text-gray-300 py-3 px-4">能源类型</th>
              <th class="text-left text-gray-300 py-3 px-4">消耗量</th>
              <th class="text-left text-gray-300 py-3 px-4">单位</th>
              <th class="text-left text-gray-300 py-3 px-4">数据来源</th>
              <th class="text-left text-gray-300 py-3 px-4">可信度</th>
              <th class="text-left text-gray-300 py-3 px-4">时间</th>
              <th class="text-left text-gray-300 py-3 px-4">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="item in filteredTableData"
              :key="item.id"
              class="border-b border-gray-700 hover:bg-gray-700 transition-colors duration-200"
            >
              <td class="text-white py-3 px-4">{{ item.region }}</td>
              <td class="text-gray-300 py-3 px-4">{{ item.energy_type }}</td>
              <td class="text-white py-3 px-4 font-semibold">{{ $formatValue(item.consumption_value) }}</td>
              <td class="text-gray-400 py-3 px-4">{{ item.unit }}</td>
              <td class="text-gray-300 py-3 px-4">
                <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-700 border border-gray-600 text-blue-300">
                  <i class="fas fa-database mr-1 text-xs"></i>
                  {{ item.source_name || '未知来源' }}
                </span>
              </td>
              <td class="text-gray-300 py-3 px-4">
                <span :class="getCredibilityClass(item.credibility)">
                  {{ item.credibility || 0 }}%
                </span>
              </td>
              <td class="text-gray-400 py-3 px-4">{{ $formatTime(item.timestamp) }}</td>
              <td class="py-3 px-4">
                <button
                  @click="viewDetails(item)"
                  class="text-blue-400 hover:text-blue-300 transition-colors duration-200"
                >
                  <i class="fas fa-eye"></i>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
        
        <div v-if="filteredTableData.length === 0" class="text-center py-8">
          <i class="fas fa-search text-gray-500 text-4xl mb-4"></i>
          <p class="text-gray-400">暂无匹配的数据</p>
        </div>
      </div>
      
      <!-- 分页控件 -->
      <div v-if="filteredTableData.length > 0" class="mt-6 flex items-center justify-between border-t border-gray-700 pt-4">
        <!-- 左侧：每页数量选择 -->
        <div class="flex items-center space-x-2">
          <span class="text-gray-400 text-sm">每页显示</span>
          <select
            v-model="pageSize"
            @change="changePageSize(pageSize)"
            class="bg-gray-700 text-white border border-gray-600 rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option :value="10">10条</option>
            <option :value="20">20条</option>
            <option :value="50">50条</option>
            <option :value="100">100条</option>
          </select>
          <span class="text-gray-400 text-sm">{{ paginationInfo }}</span>
        </div>
        
        <!-- 右侧：分页按钮 -->
        <div class="flex items-center space-x-2">
          <!-- 上一页 -->
          <button
            @click="prevPage"
            :disabled="currentPage === 1"
            class="px-3 py-1 rounded bg-gray-700 text-white hover:bg-gray-600 disabled:bg-gray-800 disabled:text-gray-500 disabled:cursor-not-allowed transition-colors duration-200"
          >
            <i class="fas fa-chevron-left"></i>
          </button>
          
          <!-- 页码按钮 -->
          <template v-if="totalPages <= 7">
            <!-- 总页数少于7页，全部显示 -->
            <button
              v-for="page in totalPages"
              :key="page"
              @click="goToPage(page)"
              :class="[
                'px-3 py-1 rounded transition-colors duration-200',
                currentPage === page
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-700 text-white hover:bg-gray-600'
              ]"
            >
              {{ page }}
            </button>
          </template>
          <template v-else>
            <!-- 总页数大于7页，显示省略号 -->
            <button
              v-if="currentPage > 1"
              @click="goToPage(1)"
              :class="[
                'px-3 py-1 rounded transition-colors duration-200',
                currentPage === 1
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-700 text-white hover:bg-gray-600'
              ]"
            >
              1
            </button>
            
            <span v-if="currentPage > 3" class="text-gray-400 px-2">...</span>
            
            <button
              v-for="page in getPageNumbers()"
              :key="page"
              @click="goToPage(page)"
              :class="[
                'px-3 py-1 rounded transition-colors duration-200',
                currentPage === page
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-700 text-white hover:bg-gray-600'
              ]"
            >
              {{ page }}
            </button>
            
            <span v-if="currentPage < totalPages - 2" class="text-gray-400 px-2">...</span>
            
            <button
              v-if="currentPage < totalPages"
              @click="goToPage(totalPages)"
              :class="[
                'px-3 py-1 rounded transition-colors duration-200',
                currentPage === totalPages
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-700 text-white hover:bg-gray-600'
              ]"
            >
              {{ totalPages }}
            </button>
          </template>
          
          <!-- 下一页 -->
          <button
            @click="nextPage"
            :disabled="currentPage === totalPages"
            class="px-3 py-1 rounded bg-gray-700 text-white hover:bg-gray-600 disabled:bg-gray-800 disabled:text-gray-500 disabled:cursor-not-allowed transition-colors duration-200"
          >
            <i class="fas fa-chevron-right"></i>
          </button>
        </div>
      </div>
    </div>

    <!-- 加载状态 -->
    <div
      v-if="loading"
      class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
    >
      <div class="bg-gray-800 rounded-lg p-8 text-center">
        <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-400 mx-auto mb-4"></div>
        <p class="text-white">正在加载数据...</p>
      </div>
    </div>

    <!-- 错误提示 -->
    <div
      v-if="error"
      class="fixed top-4 right-4 z-50 bg-red-600 text-white p-4 rounded-lg shadow-lg animate__animated animate__slideInRight"
    >
      <div class="flex items-center space-x-3">
        <i class="fas fa-exclamation-circle"></i>
        <div class="flex-1">
          <p class="font-semibold">加载失败</p>
          <p class="text-sm">{{ error }}</p>
        </div>
        <button
          @click="error = ''"
          class="text-white hover:text-gray-200 transition-colors duration-200"
        >
          <i class="fas fa-times"></i>
        </button>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, shallowRef, onMounted, onUnmounted, computed, watch, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import * as echarts from 'echarts'
import WarningBadge from '../components/WarningBadge.vue'
import PredictionChart from '../components/PredictionChart.vue'

export default {
  name: 'ChartAnalysis',
  components: {
    WarningBadge,
    PredictionChart
  },
  setup() {
    const router = useRouter()
    
    // 响应式数据
    const loading = ref(false)
    const error = ref('')
    const selectedRegion = ref('all')
    const selectedEnergyType = ref('all')
    const selectedTimeRange = ref('30d')
    const selectedChartType = ref('line')
    const searchKeyword = ref('')
    const rawData = ref([])
    const tableData = ref([])
    const statisticsData = ref([])
    const mainChart = ref(null)
    const comparisonChart = ref(null)
    const mainChartInstance = shallowRef(null)
    const comparisonChartInstance = shallowRef(null)
    
    // 分页相关
    const currentPage = ref(1)
    const pageSize = ref(20)
    
    // 趋势图地区筛选
    const showRegionFilter = ref(false)
    const selectedTrendRegions = ref([])
    const availableRegions = ref([])

    // 计算属性
    const filteredData = computed(() => {
      if (!searchKeyword.value) return tableData.value
      
      return tableData.value.filter(item => 
        (item.region && item.region.toLowerCase().includes(searchKeyword.value.toLowerCase())) ||
        (item.energy_type && item.energy_type.toLowerCase().includes(searchKeyword.value.toLowerCase())) ||
        (item.source_name && item.source_name.toLowerCase().includes(searchKeyword.value.toLowerCase()))
      )
    })
    
    const totalPages = computed(() => {
      return Math.ceil(filteredData.value.length / pageSize.value)
    })
    
    const filteredTableData = computed(() => {
      const start = (currentPage.value - 1) * pageSize.value
      const end = start + pageSize.value
      return filteredData.value.slice(start, end)
    })
    
    const paginationInfo = computed(() => {
      const start = (currentPage.value - 1) * pageSize.value + 1
      const end = Math.min(currentPage.value * pageSize.value, filteredData.value.length)
      return `显示 ${start}-${end} / 共 ${filteredData.value.length} 条`
    })

    // 获取可信度样式类
    const getCredibilityClass = (credibility) => {
      const val = parseFloat(credibility || 0)
      if (val >= 90) return 'text-green-400 font-bold'
      if (val >= 70) return 'text-yellow-400 font-bold'
      return 'text-red-400 font-bold'
    }

    // 获取认证token
    const getAuthToken = () => {
      return localStorage.getItem('auth_token')
    }

    // API请求函数
    const fetchData = async () => {
      loading.value = true
      error.value = ''
      
      try {
        const token = getAuthToken()
        if (!token) {
          router.push('/login')
          return
        }

        const params = new URLSearchParams({
          region: selectedRegion.value,
          timeRange: selectedTimeRange.value,
          energyType: selectedEnergyType.value
        })

        const response = await fetch(`/api/data/energy?${params}`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        })

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`)
        }

        const result = await response.json()
        
        if (result.success) {
          // 确保数据源字段正确映射
          const data = result.data.raw || []
          rawData.value = data
          tableData.value = data
          
          updateStatistics(result.data)
          await nextTick()
          updateCharts()
        } else {
          throw new Error(result.error || '数据获取失败')
        }
      } catch (err) {
        console.error('获取数据失败:', err)
        error.value = err.message || '网络请求失败'
        
        // 开发环境下使用模拟数据作为回退，方便演示
        if (import.meta.env.MODE === 'development') {
          loadMockData()
        }
      } finally {
        loading.value = false
      }
    }

    // 加载模拟数据
    const loadMockData = () => {
      const mockData = [
        { id: 1, region: '北京市', energy_type: '电力', consumption_value: 1250.5, unit: 'kWh', timestamp: new Date().toISOString(), source_name: '国家电网', credibility: 98 },
        { id: 2, region: '上海市', energy_type: '电力', consumption_value: 1180.3, unit: 'kWh', timestamp: new Date().toISOString(), source_name: '华东电网', credibility: 95 },
        { id: 3, region: '广东省', energy_type: '电力', consumption_value: 980.75, unit: 'kWh', timestamp: new Date().toISOString(), source_name: '南方电网', credibility: 96 },
        { id: 4, region: '四川省', energy_type: '电力', consumption_value: 1050.2, unit: 'kWh', timestamp: new Date().toISOString(), source_name: '南方电网', credibility: 97 },
        { id: 5, region: '北京市', energy_type: '天然气', consumption_value: 450.8, unit: 'm³', timestamp: new Date().toISOString(), source_name: '北京燃气', credibility: 92 },
        { id: 6, region: '上海市', energy_type: '天然气', consumption_value: 420.6, unit: 'm³', timestamp: new Date().toISOString(), source_name: '上海燃气', credibility: 90 }
      ]
      
      rawData.value = mockData
      tableData.value = mockData
      updateStatistics({ raw: mockData })
      updateCharts()
    }

    // 更新统计数据
    const updateStatistics = (data) => {
      const raw = data.raw || []
      const totalConsumption = raw.reduce((sum, item) => sum + parseFloat(item.consumption_value || 0), 0)
      const regionCount = new Set(raw.map(item => item.region)).size
      const energyTypeCount = new Set(raw.map(item => item.energy_type)).size
      const avgConsumption = raw.length > 0 ? totalConsumption / raw.length : 0
      
      // 更新可用地区列表
      availableRegions.value = [...new Set(raw.map(item => item.region))].sort()
      
      // 如果还没有选择地区，默认选择Top 10
      if (selectedTrendRegions.value.length === 0 && availableRegions.value.length > 0) {
        selectTopRegions()
      }

      statisticsData.value = [
        {
          title: '总消耗量',
          value: totalConsumption.toLocaleString('zh-CN', { maximumFractionDigits: 1 }),
          trend: 12.5,
          icon: 'fas fa-bolt',
          bgColor: 'bg-blue-500'
        },
        {
          title: '覆盖地区',
          value: regionCount.toString(),
          trend: 8.3,
          icon: 'fas fa-map-marker-alt',
          bgColor: 'bg-green-500'
        },
        {
          title: '能源类型',
          value: energyTypeCount.toString(),
          trend: -2.1,
          icon: 'fas fa-fire',
          bgColor: 'bg-orange-500'
        },
        {
          title: '平均消耗',
          value: avgConsumption.toLocaleString('zh-CN', { maximumFractionDigits: 1 }),
          trend: 15.7,
          icon: 'fas fa-chart-bar',
          bgColor: 'bg-purple-500'
        }
      ]
    }
    
    // 选择Top 10地区
    const selectTopRegions = () => {
      const regions = [...new Set(rawData.value.map(item => item.region))]
      const regionTotals = regions.map(region => {
        const total = rawData.value
          .filter(item => item.region === region)
          .reduce((sum, item) => sum + parseFloat(item.consumption_value), 0)
        return { name: region, total }
      }).sort((a, b) => b.total - a.total)
      
      selectedTrendRegions.value = regionTotals.slice(0, 10).map(r => r.name)
    }
    
    // 清空地区选择
    const clearTrendRegions = () => {
      selectedTrendRegions.value = []
    }

    // 初始化图表
    const initCharts = () => {
      // 初始化主图表
      if (mainChart.value && !mainChartInstance.value) {
        mainChartInstance.value = echarts.init(mainChart.value)
      }

      // 初始化对比图表
      if (comparisonChart.value && !comparisonChartInstance.value) {
        comparisonChartInstance.value = echarts.init(comparisonChart.value)
      }

      // 响应式调整
      window.addEventListener('resize', handleResize)
    }
    
    const handleResize = () => {
       mainChartInstance.value?.resize()
       comparisonChartInstance.value?.resize()
    }

    // 更新图表
    const updateCharts = () => {
      if (!mainChartInstance.value || !comparisonChartInstance.value) {
        initCharts()
        // 如果初始化后仍然为空（例如ECharts未加载），则退出
        if (!mainChartInstance.value || !comparisonChartInstance.value) return
      }

      updateMainChart()
      updateComparisonChart()
    }

    // 更新主图表
    const updateMainChart = () => {
      if (!mainChartInstance.value || !rawData.value.length) return

      // 使用用户选择的地区，如果没有选择则使用Top 10
      let displayRegions = selectedTrendRegions.value.length > 0 
        ? selectedTrendRegions.value 
        : []
      
      // 如果没有选择任何地区，使用Top 10
      if (displayRegions.length === 0) {
        const regions = [...new Set(rawData.value.map(item => item.region))]
        const regionTotals = regions.map(region => {
          const total = rawData.value
            .filter(item => item.region === region)
            .reduce((sum, item) => sum + parseFloat(item.consumption_value), 0)
          return { name: region, total }
        }).sort((a, b) => b.total - a.total)
        
        displayRegions = regionTotals.slice(0, 10).map(r => r.name)
      }

      // 如果是饼图，使用不同的配置
      if (selectedChartType.value === 'pie') {
        const regionTotals = displayRegions.map(region => {
          const total = rawData.value
            .filter(item => item.region === region)
            .reduce((sum, item) => sum + parseFloat(item.consumption_value), 0)
          return { name: region, total }
        }).sort((a, b) => b.total - a.total)
        
        const pieData = regionTotals.map(r => ({
          name: r.name,
          value: r.total
        }))

        const option = {
          backgroundColor: 'transparent',
          title: {
            text: `能源消耗分布（${displayRegions.length}个地区）`,
            textStyle: { color: '#ffffff', fontSize: 16 },
            left: 'center',
            top: 10
          },
          tooltip: {
            trigger: 'item',
            backgroundColor: 'rgba(55, 65, 81, 0.95)',
            borderColor: '#6B7280',
            textStyle: { color: '#ffffff', fontSize: 14 },
            formatter: function(params) {
              return `
                <div class="font-bold mb-2">${params.name}</div>
                <div class="flex items-center justify-between">
                  <span>消耗量: </span>
                  <span class="font-bold ml-3">${params.value.toLocaleString('zh-CN', { maximumFractionDigits: 1 })}</span>
                </div>
                <div class="flex items-center justify-between mt-1">
                  <span>占比: </span>
                  <span class="font-bold ml-3 text-yellow-400">${params.percent}%</span>
                </div>
              `
            }
          },
          legend: {
            orient: 'vertical',
            right: '5%',
            top: 'middle',
            textStyle: { 
              color: '#ffffff',
              fontSize: 13
            },
            formatter: function(name) {
              const item = pieData.find(d => d.name === name)
              if (item) {
                return `${name}: ${item.value.toLocaleString('zh-CN', { maximumFractionDigits: 0 })}`
              }
              return name
            }
          },
          series: [{
            name: '能源消耗',
            type: 'pie',
            radius: ['40%', '70%'],
            center: ['40%', '55%'],
            avoidLabelOverlap: true,
            itemStyle: {
              borderRadius: 8,
              borderColor: '#1F2937',
              borderWidth: 2
            },
            label: {
              show: true,
              position: 'outside',
              color: '#ffffff',
              fontSize: 12,
              formatter: function(params) {
                return `${params.name}\n${params.percent}%`
              }
            },
            emphasis: {
              label: {
                show: true,
                fontSize: 14,
                fontWeight: 'bold'
              },
              itemStyle: {
                shadowBlur: 10,
                shadowOffsetX: 0,
                shadowColor: 'rgba(0, 0, 0, 0.5)'
              }
            },
            labelLine: {
              show: true,
              length: 15,
              length2: 10,
              lineStyle: {
                color: '#6B7280'
              }
            },
            data: pieData
          }]
        }

        mainChartInstance.value.setOption(option, true)
        return
      }

      // 折线图、柱状图、面积图的配置
      const series = displayRegions.map(region => {
        const regionData = rawData.value
          .filter(item => item.region === region)
          .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
        
        return {
          name: region,
          type: selectedChartType.value === 'area' ? 'line' : selectedChartType.value,
          data: regionData.map(item => parseFloat(item.consumption_value)),
          smooth: true,
          areaStyle: selectedChartType.value === 'area' ? { opacity: 0.3 } : null,
          // 在数据项中包含来源信息供tooltip使用
          customData: regionData.map(item => ({
            source: item.source_name || '未知',
            credibility: item.credibility || 0
          }))
        }
      })
      
      // 生成X轴时间标签（使用第一个选中地区的时间）
      const firstRegionData = rawData.value
          .filter(item => item.region === displayRegions[0])
          .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
      const timeLabels = firstRegionData.map(item => {
          const d = new Date(item.timestamp)
          return `${d.getMonth()+1}-${d.getDate()} ${d.getHours()}:00`
      })

      const option = {
        backgroundColor: 'transparent',
        title: {
          text: `能源消耗趋势分析（${displayRegions.length}个地区）`,
          textStyle: { color: '#ffffff', fontSize: 16 }
        },
        tooltip: {
          trigger: 'axis',
          backgroundColor: 'rgba(55, 65, 81, 0.9)',
          borderColor: '#6B7280',
          textStyle: { color: '#ffffff' },
          formatter: function(params) {
             let result = `<div class="font-bold mb-1">${params[0].axisValue}</div>`
             params.forEach(param => {
               // 尝试获取自定义数据
               const customInfo = mainChartInstance.value.getOption().series[param.seriesIndex].customData[param.dataIndex]
               const sourceText = customInfo ? `<br/><span class="text-xs text-gray-400">来源: ${customInfo.source} (信度:${customInfo.credibility}%)</span>` : ''
               
               result += `
                <div class="flex flex-col mb-1">
                  <div class="flex items-center justify-between">
                    <span>${param.marker} ${param.seriesName}: </span>
                    <span class="font-bold ml-2">${param.value}</span>
                  </div>
                  ${sourceText}
                </div>`
             })
             return result
          }
        },
        legend: {
          data: displayRegions,
          textStyle: { color: '#9CA3AF' },
          top: 30,
          type: 'scroll'
        },
        dataZoom: [
          { type: 'inside', start: 0, end: 100 },
          { 
            type: 'slider', 
            start: 0, 
            end: 100,
            bottom: 0,
            borderColor: 'transparent',
            backgroundColor: 'rgba(75, 85, 99, 0.2)',
            fillerColor: 'rgba(59, 130, 246, 0.2)',
            handleStyle: { color: '#3B82F6' },
            textStyle: { color: '#9CA3AF' }
          }
        ],
        grid: {
          left: '3%',
          right: '4%',
          bottom: '12%',
          top: '18%',
          containLabel: true
        },
        xAxis: {
          type: 'category',
          boundaryGap: false,
          data: timeLabels.length > 0 ? timeLabels : rawData.value.map((_, i) => i),
          axisLine: { lineStyle: { color: '#6B7280' } },
          axisLabel: { color: '#9CA3AF', fontSize: 10 }
        },
        yAxis: {
          type: 'value',
          axisLine: { lineStyle: { color: '#6B7280' } },
          axisLabel: { color: '#9CA3AF' },
          splitLine: { lineStyle: { color: '#374151', type: 'dashed' } }
        },
        series: series.map(s => ({
          ...s,
          symbolSize: 6,
          lineStyle: { width: 3 },
          areaStyle: {
            opacity: 0.1,
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(59, 130, 246, 0.3)' },
              { offset: 1, color: 'rgba(59, 130, 246, 0)' }
            ])
          }
        }))
      }

      mainChartInstance.value.setOption(option, true)
    }

    // 更新对比图表
    const updateComparisonChart = () => {
      if (!comparisonChartInstance.value || !rawData.value.length) return

      const regionStats = {}
      rawData.value.forEach(item => {
        if (!regionStats[item.region]) {
          regionStats[item.region] = 0
        }
        regionStats[item.region] += parseFloat(item.consumption_value)
      })

      // 改进：将饼图改为排名柱状图，更适合 34 个地区
      const data = Object.entries(regionStats)
        .sort((a, b) => a[1] - b[1]) // 从小到大排，因为柱状图从下往上画
        .slice(-15) // 取 Top 15

      const names = data.map(d => d[0])
      const values = data.map(d => d[1])

      const option = {
        backgroundColor: 'transparent',
        tooltip: {
          trigger: 'axis',
          axisPointer: { type: 'shadow' },
          backgroundColor: 'rgba(55, 65, 81, 0.9)',
          textStyle: { color: '#ffffff' }
        },
        grid: {
          left: '5%',
          right: '10%',
          bottom: '5%',
          top: '5%',
          containLabel: true
        },
        xAxis: {
          type: 'value',
          axisLine: { show: false },
          axisLabel: { color: '#9CA3AF' },
          splitLine: { lineStyle: { color: '#374151', type: 'dashed' } }
        },
        yAxis: {
          type: 'category',
          data: names,
          axisLine: { lineStyle: { color: '#6B7280' } },
          axisLabel: { color: '#ffffff', fontSize: 11 }
        },
        series: [{
          name: '消耗总量',
          type: 'bar',
          data: values,
          itemStyle: {
            borderRadius: [0, 4, 4, 0],
            color: new echarts.graphic.LinearGradient(1, 0, 0, 0, [
              { offset: 0, color: '#3B82F6' },
              { offset: 1, color: '#60A5FA' }
            ])
          },
          label: {
            show: true,
            position: 'right',
            color: '#9CA3AF',
            fontSize: 10
          }
        }]
      }

      comparisonChartInstance.value.setOption(option, true)
    }

    // 更新图表类型
    const updateChartType = () => {
      updateMainChart()
    }

    // 切换对比视图
    const toggleComparisonView = () => {
      updateComparisonChart()
    }

    // 刷新数据
    const refreshData = () => {
      fetchData()
    }

    // 导出图表
    const exportChart = () => {
      if (mainChartInstance.value) {
        const url = mainChartInstance.value.getDataURL({
          pixelRatio: 2,
          backgroundColor: '#1F2937'
        })
        
        const link = document.createElement('a')
        link.download = `能源消耗图表_${new Date().toLocaleDateString()}.png`
        link.href = url
        link.click()
      }
    }

    // 排序数据
    const sortData = () => {
      tableData.value.sort((a, b) => b.consumption_value - a.consumption_value)
      currentPage.value = 1 // 排序后回到第一页
    }
    
    // 分页控制
    const goToPage = (page) => {
      if (page >= 1 && page <= totalPages.value) {
        currentPage.value = page
      }
    }
    
    const prevPage = () => {
      if (currentPage.value > 1) {
        currentPage.value--
      }
    }
    
    const nextPage = () => {
      if (currentPage.value < totalPages.value) {
        currentPage.value++
      }
    }
    
    const changePageSize = (size) => {
      pageSize.value = size
      currentPage.value = 1 // 改变每页数量后回到第一页
    }
    
    // 获取要显示的页码数组（用于省略号显示）
    const getPageNumbers = () => {
      const pages = []
      const start = Math.max(2, currentPage.value - 1)
      const end = Math.min(totalPages.value - 1, currentPage.value + 1)
      
      for (let i = start; i <= end; i++) {
        pages.push(i)
      }
      
      return pages
    }

    // 查看详情
    const viewDetails = (item) => {
      alert(`详细信息:\n地区: ${item.region}\n类型: ${item.energy_type}\n消耗量: ${item.consumption_value} ${item.unit}\n数据来源: ${item.source_name || '未知'}\n可信度: ${item.credibility || 0}%`)
    }
    
    // 监听搜索关键词变化，重置到第一页
    watch(searchKeyword, () => {
      currentPage.value = 1
    })

    // 监听筛选条件变化
    watch([selectedRegion, selectedEnergyType, selectedTimeRange], () => {
      fetchData()
    })
    
    // 监听趋势图地区选择变化
    watch(selectedTrendRegions, () => {
      if (mainChartInstance.value && rawData.value.length > 0) {
        updateMainChart()
      }
    })

    // 组件挂载
    onMounted(async () => {
      await nextTick()
      initCharts()
      fetchData()
    })

    // 组件卸载
    onUnmounted(() => {
      mainChartInstance.value?.dispose()
      comparisonChartInstance.value?.dispose()
      window.removeEventListener('resize', handleResize)
    })

    return {
      loading,
      error,
      selectedRegion,
      selectedEnergyType,
      selectedTimeRange,
      selectedChartType,
      searchKeyword,
      tableData,
      statisticsData,
      mainChart,
      comparisonChart,
      filteredTableData,
      currentPage,
      pageSize,
      totalPages,
      paginationInfo,
      // 趋势图筛选相关
      showRegionFilter,
      selectedTrendRegions,
      availableRegions,
      selectTopRegions,
      clearTrendRegions,
      // 方法
      refreshData,
      exportChart,
      updateChartType,
      toggleComparisonView,
      sortData,
      viewDetails,
      getCredibilityClass,
      goToPage,
      prevPage,
      nextPage,
      changePageSize,
      getPageNumbers
    }
  }
}
</script>

<style scoped>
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

.card-shadow {
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.3);
  transition: all 0.3s ease;
}

.card-shadow:hover {
  transform: translateY(-2px);
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.4);
}

.chart-container {
  border-radius: 8px;
  overflow: hidden; /* 防止图表溢出 */
}

@media (max-width: 768px) {
  .grid {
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
  height: 6px;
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