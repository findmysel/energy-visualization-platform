<template>
  <div class="energy-chart-container bg-gray-900 rounded-lg shadow-2xl overflow-hidden">
    <!-- 图表头部控制面板 -->
    <div class="chart-header bg-black bg-opacity-50 p-4 border-b border-gray-700">
      <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-3 lg:space-y-0">
        <!-- 标题区域 -->
        <div class="flex items-center space-x-3">
          <div class="w-3 h-3 bg-yellow-400 rounded-full animate-pulse"></div>
          <h3 class="text-white font-bold text-lg">{{ title || '能源消耗数据分析' }}</h3>
          <div v-if="loading" class="animate-spin rounded-full h-4 w-4 border-b-2 border-yellow-400"></div>
        </div>

        <!-- 控制按钮组 -->
        <div class="flex flex-wrap items-center space-x-2">
          <!-- 图表类型选择 -->
          <div class="flex items-center space-x-1 bg-gray-800 rounded-lg p-1">
            <button
              v-for="type in chartTypes"
              :key="type.value"
              @click="changeChartType(type.value)"
              :class="[
                'px-3 py-1 text-xs rounded transition-all duration-200',
                currentChartType === type.value
                  ? 'bg-red-600 text-white'
                  : 'text-gray-300 hover:bg-gray-700 hover:text-white'
              ]"
            >
              <i :class="type.icon" class="mr-1"></i>
              {{ type.label }}
            </button>
          </div>

          <!-- 时间范围选择 -->
          <select
            v-model="selectedTimeRange"
            @change="onTimeRangeChange"
            class="bg-gray-800 text-white border border-gray-600 rounded px-3 py-1 text-sm focus:outline-none focus:border-yellow-400"
          >
            <option value="7d">近7天</option>
            <option value="30d">近30天</option>
            <option value="90d">近90天</option>
            <option value="1y">近1年</option>
          </select>

          <!-- 刷新按钮 -->
          <button
            @click="refreshData"
            :disabled="loading"
            class="bg-yellow-600 hover:bg-yellow-700 disabled:bg-gray-600 text-white px-3 py-1 rounded text-sm transition-colors duration-200"
          >
            <i class="fas fa-sync-alt" :class="{ 'animate-spin': loading }"></i>
          </button>

          <!-- 全屏按钮 -->
          <button
            @click="toggleFullscreen"
            class="bg-gray-700 hover:bg-gray-600 text-white px-3 py-1 rounded text-sm transition-colors duration-200"
          >
            <i :class="isFullscreen ? 'fas fa-compress' : 'fas fa-expand'"></i>
          </button>
        </div>
      </div>

      <!-- 数据统计概览 -->
      <div class="mt-4 grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="bg-gray-800 rounded-lg p-3 border border-gray-700">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-gray-400 text-xs">总消耗量</p>
              <p class="text-white font-bold text-lg">{{ formatValue(totalConsumption) }}</p>
            </div>
            <i class="fas fa-bolt text-yellow-400 text-xl"></i>
          </div>
        </div>
        <div class="bg-gray-800 rounded-lg p-3 border border-gray-700">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-gray-400 text-xs">平均值</p>
              <p class="text-white font-bold text-lg">{{ formatValue(averageConsumption) }}</p>
            </div>
            <i class="fas fa-chart-line text-green-400 text-xl"></i>
          </div>
        </div>
        <div class="bg-gray-800 rounded-lg p-3 border border-gray-700">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-gray-400 text-xs">峰值</p>
              <p class="text-white font-bold text-lg">{{ formatValue(peakConsumption) }}</p>
            </div>
            <i class="fas fa-arrow-up text-red-400 text-xl"></i>
          </div>
        </div>
        <div class="bg-gray-800 rounded-lg p-3 border border-gray-700">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-gray-400 text-xs">数据源</p>
              <p class="text-white font-bold text-lg">{{ dataSourceCount }}</p>
            </div>
            <i class="fas fa-database text-blue-400 text-xl"></i>
          </div>
        </div>
      </div>
      
      <!-- 数据来源详情 -->
      <div v-if="dataSourcesSummary.length > 0" class="mt-3 pt-3 border-t border-gray-700">
        <p class="text-gray-400 text-xs mb-2">数据来源分布 (data_sources):</p>
        <div class="flex flex-wrap gap-2">
          <div 
            v-for="source in dataSourcesSummary" 
            :key="source.name" 
            class="flex items-center space-x-1 bg-gray-800 rounded px-2 py-1 border border-gray-600"
          >
            <div :class="['w-2 h-2 rounded-full', getCredibilityColor(source.credibility)]"></div>
            <span class="text-xs text-white">{{ source.name }}</span>
            <span :class="['text-xs font-bold', getCredibilityTextColor(source.credibility)]">{{ source.credibility }}%</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 图表主体区域 -->
    <div class="chart-body relative bg-gradient-to-b from-gray-900 to-gray-800" :style="{ height: chartHeight }">
      <!-- 加载状态 -->
      <div
        v-if="loading"
        class="absolute inset-0 flex items-center justify-center bg-gray-900 bg-opacity-75 z-10 backdrop-blur-sm"
      >
        <div class="text-center">
          <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-400 mx-auto mb-4"></div>
          <p class="text-white">正在渲染图表...</p>
        </div>
      </div>

      <!-- 错误状态 -->
      <div
        v-if="error"
        class="absolute inset-0 flex items-center justify-center bg-gray-900 bg-opacity-75 z-10"
      >
        <div class="text-center p-6 bg-gray-800 rounded-lg border border-red-500 shadow-lg">
          <i class="fas fa-exclamation-triangle text-red-500 text-4xl mb-4"></i>
          <p class="text-white mb-4">{{ error }}</p>
          <button
            @click="retryInit"
            class="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded transition-colors duration-200"
          >
            重试加载
          </button>
        </div>
      </div>

      <!-- ECharts 图表容器 -->
      <div
        ref="chartContainer"
        class="w-full h-full"
        :class="{ 'opacity-50': loading }"
      ></div>

      <!-- 无数据状态 -->
      <div
        v-if="!loading && !error && (!processedChartData || processedChartData.length === 0)"
        class="absolute inset-0 flex items-center justify-center pointer-events-none"
      >
        <div class="text-center">
          <i class="fas fa-chart-bar text-gray-600 text-5xl mb-4"></i>
          <p class="text-gray-400 text-lg">暂无数据</p>
          <p class="text-gray-500 text-sm mt-2">请尝试更改筛选条件或刷新数据</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, shallowRef, onMounted, onUnmounted, watch, computed, nextTick } from 'vue'
import * as echarts from 'echarts'

export default {
  name: 'EnergyChart',
  props: {
    title: { type: String, default: '' },
    chartData: { type: Array, default: () => [] },
    chartType: { type: String, default: 'line' },
    height: { type: String, default: '400px' },
    autoRefresh: { type: Boolean, default: false },
    refreshInterval: { type: Number, default: 30000 },
    theme: { type: String, default: 'dark' }
  },
  emits: ['chart-ready', 'data-point-click', 'time-range-change', 'chart-type-change', 'refresh-data'],
  setup(props, { emit }) {
    const chartContainer = ref(null)
    const chartInstance = shallowRef(null)
    const loading = ref(false)
    const error = ref('')
    const currentChartType = ref(props.chartType)
    const selectedTimeRange = ref('30d')
    const isFullscreen = ref(false)
    const refreshTimer = ref(null)
    const processedChartData = ref([])
    
    // 图表类型配置
    const chartTypes = [
      { value: 'line', label: '折线图', icon: 'fas fa-chart-line' },
      { value: 'bar', label: '柱状图', icon: 'fas fa-chart-bar' },
      { value: 'pie', label: '饼图', icon: 'fas fa-chart-pie' },
      { value: 'scatter', label: '散点图', icon: 'fas fa-braille' }
    ]

    // 统计计算
    const chartHeight = computed(() => isFullscreen.value ? '70vh' : props.height)
    
    const totalConsumption = computed(() => {
      return processedChartData.value.reduce((sum, item) => sum + (parseFloat(item.value) || 0), 0)
    })
    
    const averageConsumption = computed(() => {
      const len = processedChartData.value.length
      return len > 0 ? totalConsumption.value / len : 0
    })
    
    const peakConsumption = computed(() => {
      if (processedChartData.value.length === 0) return 0
      return Math.max(...processedChartData.value.map(item => parseFloat(item.value) || 0))
    })

    const dataSourceCount = computed(() => {
      const sources = new Set(processedChartData.value.map(item => item.sourceName))
      return sources.size
    })

    const dataSourcesSummary = computed(() => {
      const summary = new Map()
      processedChartData.value.forEach(item => {
        const name = item.sourceName || '未知来源'
        if (!summary.has(name)) {
          summary.set(name, {
            name,
            credibility: item.credibility || 0,
            count: 0
          })
        }
        summary.get(name).count++
      })
      return Array.from(summary.values()).sort((a, b) => b.credibility - a.credibility)
    })

    // 辅助：获取前N名和其它项
    const getTopNData = (data, n = 10) => {
      if (!data || data.length === 0) return []
      
      // 按区域汇总总值
      const totals = new Map()
      data.forEach(item => {
        totals.set(item.name, (totals.get(item.name) || 0) + item.value)
      })
      
      // 排序区域
      const sortedRegions = Array.from(totals.entries())
        .sort((a, b) => b[1] - a[1])
        .map(entry => entry[0])
      
      const topRegions = new Set(sortedRegions.slice(0, n))
      
      // 过滤数据：仅保留前N名地区的数据点
      return data.filter(item => topRegions.has(item.name))
    }

    // 核心：处理数据，确保数据来源字段被保留
    const processData = (rawData) => {
      if (!Array.isArray(rawData)) return []
      
      return rawData.map(item => {
        // 兼容不同的字段名
        const value = parseFloat(item.consumption_value || item.value || 0)
        return {
          name: item.region || item.name || '未知区域',
          value: isNaN(value) ? 0 : value,
          // 确保 source_name 正确映射到 sourceName
          sourceName: item.source_name || item.sourceName || '未知来源',
          credibility: parseInt(item.credibility || 0),
          energyType: item.energy_type || item.energyType || '未知类型',
          unit: item.unit || 'kWh',
          timestamp: item.timestamp || new Date().toISOString()
        }
      })
    }

    // 检查并加载 ECharts
    const initECharts = async () => {
      loading.value = true
      error.value = ''

      try {
        if (chartInstance.value) {
          chartInstance.value.dispose()
        }

        if (!chartContainer.value) {
          throw new Error('图表容器 DOM 未找到')
        }

        chartInstance.value = echarts.init(chartContainer.value, props.theme)
        
        // 绑定点击事件
        chartInstance.value.on('click', (params) => {
          emit('data-point-click', params)
        })

        // 监听窗口大小变化
        window.addEventListener('resize', handleResize)
        
        // 渲染图表
        renderChart()
        
        emit('chart-ready', chartInstance.value)
      } catch (err) {
        console.error('图表初始化失败:', err)
        error.value = err.message
      } finally {
        loading.value = false
      }
    }

    // 渲染图表配置
    const renderChart = () => {
      if (!chartInstance.value) return

      const options = generateOptions()
      chartInstance.value.setOption(options, true) // true 表示不合并，完全重置
    }

    // 生成 ECharts 配置
    const generateOptions = () => {
      const data = processedChartData.value
      
      // 通用配置
      const baseOption = {
        backgroundColor: 'transparent',
        tooltip: {
          trigger: 'axis',
          backgroundColor: 'rgba(17, 24, 39, 0.9)',
          borderColor: '#4B5563',
          borderWidth: 1,
          padding: [10, 15],
          textStyle: { color: '#F3F4F6', fontSize: 13 },
          extraCssText: 'box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5); backdrop-filter: blur(4px);',
          axisPointer: {
            type: 'shadow',
            shadowStyle: { color: 'rgba(255, 255, 255, 0.05)' }
          },
          formatter: (params) => {
            const items = Array.isArray(params) ? params : [params]
            if (items.length === 0) return ''
            
            // 构建 Tooltip 内容，显示数据来源
            const title = items[0].name
            let content = `<div class="font-bold border-b border-gray-600 pb-1 mb-2 text-yellow-400">${title}</div>`
            
            items.forEach(item => {
              // 从数据项中获取自定义属性
              const dataItem = item.data || {}
              const sourceInfo = dataItem.sourceName 
                ? `<br/><span class="text-xs text-gray-400">来源: ${dataItem.sourceName} (可信度:${dataItem.credibility}%)</span>`
                : ''
              
              content += `
                <div class="mb-2">
                  <div class="flex items-center justify-between">
                    <span class="mr-4">${item.marker} ${item.seriesName}</span>
                    <span class="font-mono font-bold">${formatValue(item.value)}</span>
                  </div>
                  ${sourceInfo}
                </div>
              `
            })
            return content
          }
        },
        legend: {
          textStyle: { color: '#9CA3AF' },
          bottom: 10,
          type: 'scroll',
          pageIconColor: '#F59E0B',
          pageTextStyle: { color: '#9CA3AF' }
        },
        dataZoom: [
          {
            type: 'inside',
            start: 0,
            end: 100
          },
          {
            start: 0,
            end: 100,
            height: 20,
            bottom: 45,
            borderColor: 'transparent',
            backgroundColor: 'rgba(75, 85, 99, 0.2)',
            fillerColor: 'rgba(245, 158, 11, 0.2)',
            handleStyle: { color: '#F59E0B' },
            textStyle: { color: '#9CA3AF' }
          }
        ],
        grid: {
          left: '3%',
          right: '4%',
          bottom: '10%',
          top: '10%',
          containLabel: true
        }
      }

      // 根据图表类型生成特定配置
      if (currentChartType.value === 'pie') {
        const pieBaseOption = { ...baseOption }
        delete pieBaseOption.dataZoom // 饼图不支持 dataZoom，必须移除以避免 cartesian2d 报错
        
        return {
          ...pieBaseOption,
          tooltip: { ...baseOption.tooltip, trigger: 'item' },
          series: [{
            name: '能源消耗',
            type: 'pie',
            radius: ['40%', '70%'],
            center: ['50%', '50%'],
            itemStyle: {
              borderRadius: 5,
              borderColor: '#111827',
              borderWidth: 2
            },
            data: data.map(item => ({
              name: item.name,
              value: item.value,
              // 透传数据源信息到数据项
              sourceName: item.sourceName,
              credibility: item.credibility,
              unit: item.unit
            }))
          }]
        }
      }

      // 柱状图/折线图数据处理
      // 按区域分组
      const categories = [...new Set(data.map(d => d.name))]
      const seriesData = categories.map(category => {
        const item = data.find(d => d.name === category)
        return item ? {
          value: item.value,
          sourceName: item.sourceName,
          credibility: item.credibility,
          unit: item.unit
        } : null
      })

      return {
        ...baseOption,
        xAxis: {
          type: 'category',
          data: categories,
          axisLine: { lineStyle: { color: '#4B5563' } },
          axisLabel: { color: '#9CA3AF', rotate: 45 }
        },
        yAxis: {
          type: 'value',
          axisLine: { lineStyle: { color: '#4B5563' } },
          axisLabel: { color: '#9CA3AF' },
          splitLine: { lineStyle: { color: '#374151' } }
        },
        series: [{
          name: '消耗量',
          type: currentChartType.value === 'scatter' ? 'scatter' : currentChartType.value,
          data: seriesData,
          smooth: true,
          symbolSize: 8,
          lineStyle: {
            width: 3,
            color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
              { offset: 0, color: '#EF4444' },
              { offset: 1, color: '#F59E0B' }
            ])
          },
          itemStyle: {
            color: '#F59E0B',
            borderColor: '#F3F4F6',
            borderWidth: 1
          },
          areaStyle: (currentChartType.value === 'line' || currentChartType.value === 'scatter') ? {
            opacity: 0.2,
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(239, 68, 68, 0.3)' },
              { offset: 1, color: 'rgba(245, 158, 11, 0)' }
            ])
          } : undefined
        }]
      }
    }

    const handleResize = () => {
      chartInstance.value?.resize()
    }

    const retryInit = () => {
      initECharts()
    }

    const changeChartType = (type) => {
      currentChartType.value = type
      emit('chart-type-change', type)
      renderChart()
    }

    const onTimeRangeChange = () => {
      emit('time-range-change', selectedTimeRange.value)
    }

    const refreshData = () => {
      emit('refresh-data')
    }

    const toggleFullscreen = () => {
      isFullscreen.value = !isFullscreen.value
      nextTick(() => handleResize())
    }

    // 辅助样式函数
    const getCredibilityColor = (score) => {
      if (score >= 90) return 'bg-green-500'
      if (score >= 70) return 'bg-yellow-500'
      return 'bg-red-500'
    }
    
    const getCredibilityTextColor = (score) => {
      if (score >= 90) return 'text-green-400'
      if (score >= 70) return 'text-yellow-400'
      return 'text-red-400'
    }

    const formatValue = (val) => {
      return val.toLocaleString('zh-CN', { maximumFractionDigits: 1 })
    }

    // 监听数据变化
    watch(() => props.chartData, (newVal) => {
      if (newVal) {
        // 对于折线图，应用前N名过滤
        const fullData = processData(newVal)
        if (currentChartType.value === 'line' || currentChartType.value === 'scatter') {
          processedChartData.value = getTopNData(fullData, 10)
        } else {
          processedChartData.value = fullData
        }
        if (chartInstance.value) {
          renderChart()
        } else {
          // 如果图表尚未初始化，尝试初始化
          nextTick(initECharts)
        }
      }
    }, { immediate: true, deep: true })

    onMounted(() => {
      nextTick(() => {
        initECharts()
        if (props.autoRefresh) {
          refreshTimer.value = setInterval(refreshData, props.refreshInterval)
        }
      })
    })

    onUnmounted(() => {
      if (refreshTimer.value) clearInterval(refreshTimer.value)
      window.removeEventListener('resize', handleResize)
      chartInstance.value?.dispose()
    })

    return {
      chartContainer,
      loading,
      error,
      currentChartType,
      selectedTimeRange,
      isFullscreen,
      chartTypes,
      chartHeight,
      totalConsumption,
      averageConsumption,
      peakConsumption,
      dataSourceCount,
      dataSourcesSummary,
      processedChartData,
      changeChartType,
      onTimeRangeChange,
      refreshData,
      toggleFullscreen,
      retryInit,
      formatValue,
      getCredibilityColor,
      getCredibilityTextColor
    }
  }
}
</script>

<style scoped>
.energy-chart-container {
  transition: all 0.3s ease;
}
.chart-body {
  position: relative;
  width: 100%;
}
</style>