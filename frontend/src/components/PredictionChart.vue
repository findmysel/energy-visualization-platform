<template>
  <div class="prediction-chart-container bg-gray-800 bg-opacity-40 backdrop-blur-md border border-gray-700 rounded-xl p-6 shadow-xl">
    <div class="mb-4 flex items-center justify-between">
      <h3 class="text-xl font-semibold text-white flex items-center">
        <i class="fas fa-chart-line mr-2 text-yellow-400"></i>
        能源消耗预测
      </h3>
      
      <div class="flex items-center space-x-4">
        <!-- 算法选择器 -->
        <select 
          v-model="selectedMethod"
          @change="loadPredictions"
          class="bg-gray-700 text-white text-sm rounded-lg px-3 py-1.5 border border-gray-600 focus:outline-none focus:border-yellow-400"
        >
          <option value="ma">移动平均</option>
          <option value="es">指数平滑</option>
          <option value="lr">线性回归</option>
        </select>
        
        <!-- 周期选择器 -->
        <select 
          v-model="selectedPeriods"
          @change="loadPredictions"
          class="bg-gray-700 text-white text-sm rounded-lg px-3 py-1.5 border border-gray-600 focus:outline-none focus:border-yellow-400"
        >
          <option :value="7">7天预测</option>
          <option :value="14">14天预测</option>
          <option :value="30">30天预测</option>
        </select>
      </div>
    </div>

    <!-- 图表容器 -->
    <div ref="chartRef" class="w-full" style="height: 400px;"></div>

    <!-- 加载状态 -->
    <div v-if="loading" class="flex items-center justify-center py-8">
      <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-400"></div>
    </div>

    <!-- 错误提示 -->
    <div v-if="error" class="text-red-400 text-center py-4">
      <i class="fas fa-exclamation-triangle mr-2"></i>
      {{ error }}
    </div>
  </div>
</template>

<script>
import { ref, shallowRef, onMounted, onUnmounted, watch } from 'vue';
import * as echarts from 'echarts';

export default {
  name: 'PredictionChart',
  props: {
    region: {
      type: String,
      required: true
    }
  },
  setup(props) {
    const chartRef = ref(null);
    const chartInstance = shallowRef(null);
    const loading = ref(false);
    const error = ref('');
    
    const selectedMethod = ref('ma');
    const selectedPeriods = ref(7);
    
    const historicalData = ref([]);
    const predictions = ref([]);

    // Load predictions from API
    const loadPredictions = async () => {
      try {
        loading.value = true;
        error.value = '';
        
        const token = localStorage.getItem('auth_token');
        const encodedRegion = encodeURIComponent(props.region);
        const response = await fetch(
          `/api/predictions/${encodedRegion}?method=${selectedMethod.value}&periods=${selectedPeriods.value}`,
          {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          }
        );
        
        if (!response.ok) {
          throw new Error('获取预测数据失败');
        }
        
        const result = await response.json();
        
        if (result.success) {
          historicalData.value = result.data.historical;
          predictions.value = result.data.predictions;
          renderChart();
        } else {
          error.value = result.error || '数据加载失败';
        }
      } catch (err) {
        console.error('预测数据加载错误:', err);
        error.value = err.message || '网络请求失败';
      } finally {
        loading.value = false;
      }
    };

    // Render chart
    const renderChart = () => {
      if (!chartRef.value || historicalData.value.length === 0) return;
      
      if (!chartInstance.value) {
        chartInstance.value = echarts.init(chartRef.value);
      }
      
      // Prepare data
      const historicalDates = historicalData.value.map(d => 
        new Date(d.timestamp).toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })
      );
      const historicalValues = historicalData.value.map(d => d.value);
      
      const predictionDates = predictions.value.map(d => 
        new Date(d.timestamp).toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })
      );
      const predictionValues = predictions.value.map(d => d.value);
      const predictionLower = predictions.value.map(d => d.lower || d.value);
      const predictionUpper = predictions.value.map(d => d.upper || d.value);
      
      const allDates = [...historicalDates, ...predictionDates];
      
      const option = {
        tooltip: {
          trigger: 'axis',
          backgroundColor: 'rgba(0, 0, 0, 0.8)',
          borderColor: '#444',
          textStyle: { color: '#fff' },
          formatter: (params) => {
            let result = `${params[0].name}<br/>`;
            params.forEach(param => {
              result += `${param.marker} ${param.seriesName}: ${param.value ? param.value.toFixed(2) : '-'}<br/>`;
            });
            return result;
          }
        },
        legend: {
          data: ['历史数据', '预测值', '置信区间'],
          textStyle: { color: '#fff' },
          top: 10
        },
        grid: {
          left: '3%',
          right: '4%',
          bottom: '3%',
          top: '15%',
          containLabel: true
        },
        xAxis: {
          type: 'category',
          data: allDates,
          axisLine: { lineStyle: { color: '#4B5563' } },
          axisLabel: { color: '#9CA3AF' }
        },
        yAxis: {
          type: 'value',
          name: '能耗 (kWh)',
          nameTextStyle: { color: '#9CA3AF' },
          axisLine: { lineStyle: { color: '#4B5563' } },
          axisLabel: { color: '#9CA3AF' },
          splitLine: { lineStyle: { color: '#374151', type: 'dashed' } }
        },
        series: [
          {
            name: '历史数据',
            type: 'line',
            data: [...historicalValues, ...Array(predictionDates.length).fill(null)],
            smooth: true,
            lineStyle: { color: '#3B82F6', width: 2 },
            itemStyle: { color: '#3B82F6' },
            areaStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: 'rgba(59, 130, 246, 0.3)' },
                { offset: 1, color: 'rgba(59, 130, 246, 0.05)' }
              ])
            }
          },
          {
            name: '预测值',
            type: 'line',
            data: [...Array(historicalDates.length).fill(null), ...predictionValues],
            smooth: true,
            lineStyle: { color: '#F59E0B', width: 2, type: 'dashed' },
            itemStyle: { color: '#F59E0B' }
          },
          {
            name: '置信区间',
            type: 'line',
            data: [...Array(historicalDates.length).fill(null), ...predictionUpper],
            smooth: true,
            lineStyle: { opacity: 0 },
            stack: 'confidence',
            symbol: 'none'
          },
          {
            name: '置信区间下限',
            type: 'line',
            data: [...Array(historicalDates.length).fill(null), ...predictionLower.map((v, i) => predictionUpper[i] - v)],
            smooth: true,
            lineStyle: { opacity: 0 },
            areaStyle: { color: 'rgba(245, 158, 11, 0.2)' },
            stack: 'confidence',
            symbol: 'none',
            tooltip: { show: false }
          }
        ]
      };
      
      chartInstance.value.setOption(option);
    };

    // Watch for region changes
    watch(() => props.region, () => {
      loadPredictions();
    });

    // Lifecycle
    onMounted(() => {
      loadPredictions();
      window.addEventListener('resize', () => {
        chartInstance.value?.resize();
      });
    });

    onUnmounted(() => {
      chartInstance.value?.dispose();
    });

    return {
      chartRef,
      loading,
      error,
      selectedMethod,
      selectedPeriods,
      loadPredictions
    };
  }
};
</script>

<style scoped>
.prediction-chart-container {
  transition: all 0.3s ease;
}

.prediction-chart-container:hover {
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3);
}
</style>
