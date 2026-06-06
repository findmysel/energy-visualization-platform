<template>
  <div class="map-container relative w-full h-full bg-gray-900 rounded-lg overflow-hidden shadow-2xl">
    <!-- 地图加载状态 -->
    <div v-if="loading" class="absolute inset-0 flex items-center justify-center bg-gray-900 bg-opacity-75 z-50">
      <div class="text-center">
        <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-400 mx-auto mb-4"></div>
        <p class="text-white text-lg">正在加载地图数据...</p>
        <p class="text-gray-400 text-sm mt-2">{{ loadingMessage }}</p>
      </div>
    </div>

    <!-- 地图控制面板 -->
    <div class="absolute top-4 left-4 z-40 bg-black bg-opacity-80 rounded-lg p-4 backdrop-blur-sm">
      <div class="flex flex-col space-y-3">
        <!-- 区域选择器 -->
        <div class="flex items-center space-x-2">
          <i class="fas fa-map-marker-alt text-red-500"></i>
          <select 
            v-model="selectedRegion" 
            @change="onRegionChange"
            :disabled="loading"
            class="bg-gray-800 text-white border border-gray-600 rounded px-3 py-1 text-sm focus:outline-none focus:border-yellow-400 disabled:opacity-50"
          >
            <option value="all">全部区域</option>
            <option v-for="region in availableRegions" :key="region" :value="region">
              {{ region }}
            </option>
          </select>
        </div>

        <!-- 能源类型筛选 -->
        <div class="flex items-center space-x-2">
          <i class="fas fa-bolt text-yellow-400"></i>
          <select 
            v-model="selectedEnergyType" 
            @change="onEnergyTypeChange"
            :disabled="loading"
            class="bg-gray-800 text-white border border-gray-600 rounded px-3 py-1 text-sm focus:outline-none focus:border-yellow-400 disabled:opacity-50"
          >
            <option value="all">全部类型</option>
            <option value="电力">电力</option>
            <option value="天然气">天然气</option>
            <option value="煤炭">煤炭</option>
            <option value="石油">石油</option>
          </select>
        </div>

        <!-- 刷新按钮 -->
        <div class="flex items-center space-x-2">
          <button
            @click="refreshMap"
            :disabled="loading"
            class="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white px-3 py-1 rounded text-sm transition-colors duration-200"
          >
            <i class="fas fa-sync-alt" :class="{ 'animate-spin': loading }"></i>
            <span>{{ loading ? '加载中' : '刷新' }}</span>
          </button>
        </div>

        <!-- 数据统计显示 -->
        <div class="mt-4 pt-3 border-t border-gray-600">
          <h4 class="text-white text-sm font-semibold mb-2">数据统计</h4>
          <div class="space-y-1 text-xs text-gray-300">
            <div>总记录数: {{ totalDataCount }}</div>
            <div>活跃区域: {{ availableRegions.length }}</div>
            <div>筛选结果: {{ filteredDataCount }}</div>
          </div>
        </div>

        <!-- 图例 -->
        <div class="mt-4 pt-3 border-t border-gray-600">
          <h4 class="text-white text-sm font-semibold mb-2">消耗量图例</h4>
          <div class="space-y-1">
            <div class="flex items-center space-x-2">
              <div class="w-3 h-3 bg-green-500 rounded-full"></div>
              <span class="text-xs text-gray-300">低 (0-500)</span>
            </div>
            <div class="flex items-center space-x-2">
              <div class="w-3 h-3 bg-yellow-500 rounded-full"></div>
              <span class="text-xs text-gray-300">中 (500-1000)</span>
            </div>
            <div class="flex items-center space-x-2">
              <div class="w-3 h-3 bg-red-500 rounded-full"></div>
              <span class="text-xs text-gray-300">高 (1000+)</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 地图容器 -->
    <div 
      ref="mapContainer" 
      class="w-full h-full"
      :class="{ 'opacity-50': loading }"
    ></div>

    <!-- 数据详情弹窗 -->
    <div 
      v-if="selectedMarkerData && !loading" 
      class="absolute bottom-4 right-4 z-40 bg-black bg-opacity-90 rounded-lg p-4 max-w-sm backdrop-blur-sm animate__animated animate__fadeInUp"
    >
      <div class="flex justify-between items-start mb-3">
        <h3 class="text-white font-bold text-lg">{{ selectedMarkerData.region }}</h3>
        <button 
          @click="closeMarkerDetails"
          class="text-gray-400 hover:text-white transition-colors"
        >
          <i class="fas fa-times"></i>
        </button>
      </div>
      
      <div class="space-y-2">
        <div class="flex justify-between">
          <span class="text-gray-300">能源类型:</span>
          <span class="text-yellow-400 font-semibold">{{ selectedMarkerData.energyType }}</span>
        </div>
        <div class="flex justify-between">
          <span class="text-gray-300">消耗量:</span>
          <span class="text-red-400 font-semibold">{{ formatValue(selectedMarkerData.value) }} {{ selectedMarkerData.unit }}</span>
        </div>
        <div class="flex justify-between">
          <span class="text-gray-300">记录数:</span>
          <span class="text-blue-400 font-semibold">{{ selectedMarkerData.recordCount }}</span>
        </div>
        <div class="flex justify-between">
          <span class="text-gray-300">更新时间:</span>
          <span class="text-gray-400 text-sm">{{ formatTime(selectedMarkerData.timestamp) }}</span>
        </div>
      </div>

      <!-- 详细数据列表 -->
      <div v-if="selectedMarkerData.items && selectedMarkerData.items.length > 0" class="mt-4 pt-3 border-t border-gray-600">
        <h4 class="text-white text-sm font-semibold mb-2">详细数据</h4>
        <div class="max-h-32 overflow-y-auto space-y-1">
          <div 
            v-for="item in selectedMarkerData.items.slice(0, 5)" 
            :key="item.id || Math.random()"
            class="text-xs bg-gray-800 p-2 rounded"
          >
            <div class="flex justify-between">
              <span class="text-gray-300">{{ item.energyType || item.energy_type }}</span>
              <span class="text-yellow-400">{{ formatValue(item.value || item.consumption_value) }} {{ item.unit }}</span>
            </div>
          </div>
          <div v-if="selectedMarkerData.items.length > 5" class="text-xs text-gray-500 text-center">
            ... 还有 {{ selectedMarkerData.items.length - 5 }} 条记录
          </div>
        </div>
      </div>
    </div>

    <!-- 错误提示 -->
    <div 
      v-if="error" 
      class="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-50 bg-red-600 text-white p-6 rounded-lg shadow-lg animate__animated animate__shakeX max-w-md"
    >
      <div class="text-center">
        <i class="fas fa-exclamation-triangle text-3xl mb-3"></i>
        <h3 class="text-lg font-bold mb-2">地图加载失败</h3>
        <p class="text-sm mb-4">{{ error }}</p>
        <div class="flex space-x-2 justify-center">
          <button
            @click="retryMapLoad"
            class="bg-white text-red-600 px-4 py-2 rounded hover:bg-gray-100 transition-colors duration-200"
          >
            <i class="fas fa-redo mr-2"></i>
            重试
          </button>
          <button
            @click="clearError"
            class="bg-red-700 text-white px-4 py-2 rounded hover:bg-red-800 transition-colors duration-200"
          >
            关闭
          </button>
        </div>
      </div>
    </div>

    <!-- 网络状态提示 -->
    <div 
      v-if="networkError"
      class="absolute top-4 right-4 z-50 bg-orange-600 text-white p-3 rounded-lg shadow-lg animate__animated animate__slideInRight"
    >
      <div class="flex items-center space-x-2">
        <i class="fas fa-wifi"></i>
        <span class="text-sm">网络连接异常</span>
      </div>
    </div>

    <!-- 数据为空提示 -->
    <div 
      v-if="!loading && !error && totalDataCount === 0"
      class="absolute inset-0 flex items-center justify-center z-30"
    >
      <div class="text-center">
        <i class="fas fa-database text-6xl text-gray-600 mb-4"></i>
        <h3 class="text-xl text-white font-bold mb-2">暂无数据</h3>
        <p class="text-gray-400 mb-4">没有找到可显示的能源数据</p>
        <button
          @click="refreshMap"
          class="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg transition-colors duration-200"
        >
          <i class="fas fa-sync-alt mr-2"></i>
          重新加载
        </button>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, shallowRef, onMounted, onUnmounted, watch, computed } from 'vue'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import chinaGeoJSON from '../assets/china_geojson.json'

// 修复 Leaflet 默认图标在 Vite 中的路径问题
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: new URL('leaflet/dist/images/marker-icon-2x.png', import.meta.url).href,
  iconUrl: new URL('leaflet/dist/images/marker-icon.png', import.meta.url).href,
  shadowUrl: new URL('leaflet/dist/images/marker-shadow.png', import.meta.url).href,
});

export default {
  name: 'MapComponent',
  props: {
    energyData: {
      type: Array,
      default: () => []
    },
    height: {
      type: String,
      default: '500px'
    },
    autoRefresh: {
      type: Boolean,
      default: false
    },
    refreshInterval: {
      type: Number,
      default: 30000
    }
  },
  emits: ['region-selected', 'marker-clicked', 'data-updated'],
  setup(props, { emit }) {
    // 响应式数据
    const mapContainer = ref(null)
    const map = shallowRef(null)
    const markers = shallowRef([])
    const loading = ref(true)
    const loadingMessage = ref('初始化本地地图...')
    const error = ref('')
    const networkError = ref(false)
    const selectedRegion = ref('all')
    const selectedEnergyType = ref('all')
    const selectedMarkerData = ref(null)
    const refreshTimer = ref(null)
    const retryCount = ref(0)
    const mapInitialized = ref(false)
    const isZooming = ref(false)

    // 地图配置
    const mapConfig = {
      center: [39.9042, 116.4074], // 北京坐标
      zoom: 5,
      minZoom: 4,
      maxZoom: 18
    }

    // 区域坐标映射（扩展至全国 34 个地区）
    const regionCoordinates = {
      '新疆维吾尔自治区': [42.148, 84.9023],
      '西藏自治区': [31.6846, 87.8695],
      '内蒙古自治区': [44.0904, 113.9141], // 调整为更靠中心的位置，之前 46.34 偏北
      '青海省': [35.4199, 95.2402],
      '四川省': [30.1904, 101.9199],
      '黑龙江省': [48.7156, 126.1445],
      '甘肃省': [36.0611, 103.8343], // 调整为兰州市坐标，之前的中心点偏西
      '云南省': [25.1807, 101.0652],
      '广西壮族自治区': [23.6426, 107.7813],
      '湖南省': [27.3779, 111.5332],
      '陕西省': [35.7396, 109.5996],
      '广东省': [22.8076, 113.4668],
      '吉林省': [43.5938, 125.7746],
      '河北省': [39.4688, 115.4004],
      '湖北省': [31.1572, 112.2363],
      '贵州省': [26.9385, 106.6113],
      '山东省': [36.4307, 118.7402],
      '江西省': [27.29, 116.0156],
      '河南省': [33.8818, 113.0668],
      '辽宁省': [41.0889, 122.0438],
      '山西省': [37.6611, 112.4121],
      '安徽省': [32.0361, 117.2461],
      '福建省': [25.9277, 118.3008],
      '浙江省': [29.0918, 120.498],
      '江苏省': [32.915, 118.8586],
      '重庆市': [30.1904, 107.7539],
      '宁夏回族自治区': [37.3096, 105.9961],
      '海南省': [19.2041, 109.9512],
      '台湾省': [23.5986, 120.0254],
      '北京市': [40.2539, 116.4551],
      '天津市': [39.4189, 117.4219],
      '上海市': [31.2891, 121.4648],
      '香港特别行政区': [22.3242, 114.1178],
      '澳门特别行政区': [22.1484, 111.5547]
    }

    // 计算属性
    const totalDataCount = computed(() => {
      return Array.isArray(props.energyData) ? props.energyData.length : 0
    })

    const availableRegions = computed(() => {
      const regions = new Set()
      if (Array.isArray(props.energyData)) {
        props.energyData.forEach(item => {
          const region = item.region || item.region_name
          if (region && region.trim()) {
            regions.add(region)
          }
        })
      }
      return Array.from(regions).sort()
    })

    const filteredData = computed(() => {
      if (!Array.isArray(props.energyData)) {
        return []
      }
      
      return props.energyData.filter(item => {
        // 数据有效性检查
        const region = item.region || item.region_name
        const energyType = item.energyType || item.energy_type
        const value = item.value || item.consumption_value
        
        if (!region || !energyType || (value === undefined || value === null)) {
          return false
        }
        
        // 区域筛选
        const regionMatch = selectedRegion.value === 'all' || region === selectedRegion.value
        
        // 能源类型筛选
        const typeMatch = selectedEnergyType.value === 'all' || energyType === selectedEnergyType.value
        
        return regionMatch && typeMatch
      })
    })

    const filteredDataCount = computed(() => {
      return filteredData.value.length
    })

    // 初始化地图
    const initMap = async () => {
      try {
        loading.value = true
        loadingMessage.value = '加载本地地图样式...'
        error.value = ''
        
        if (!mapContainer.value) {
          throw new Error('地图容器未找到')
        }

        // 清理现有地图实例
        if (map.value) {
          try {
            map.value.remove()
          } catch (e) {
            console.warn('清理旧地图实例失败:', e)
          }
          map.value = null
          mapInitialized.value = false
        }

        // 创建地图实例
        map.value = L.map(mapContainer.value, {
          center: mapConfig.center,
          zoom: mapConfig.zoom,
          minZoom: mapConfig.minZoom,
          maxZoom: mapConfig.maxZoom,
          zoomControl: true,
          attributionControl: false,
          preferCanvas: false // 禁用 Canvas 模式以提升 DOM 标记点的同步可靠性
        })

        // 监听缩放状态，防止缩放过程中更新图层导致 Leaflet 崩溃
        map.value.on('zoomstart', () => {
          isZooming.value = true
        })

        map.value.on('zoomend', () => {
          isZooming.value = false
          // 缩放结束后检查是否需要重绘标记
          updateMarkers()
        })

        // 脱机环境下不加载远程瓦片，改用纯背景和 GeoJSON
        // 如果有网络，可以尝试加载瓦片，但为确保“完全脱机运行”，我们默认使用深色背景
        
        // 添加本地 GeoJSON 处理 (此处作为背景层)
        L.geoJSON(chinaGeoJSON, {
          style: (feature) => {
            return {
              color: '#334155', // 边界线颜色
              weight: 1.5,
              fillColor: '#1e293b', // 省份填充色
              fillOpacity: 0.6
            };
          },
          onEachFeature: (feature, layer) => {
            layer.on({
              mouseover: (e) => {
                const layer = e.target;
                layer.setStyle({
                  weight: 2,
                  color: '#64748b',
                  fillOpacity: 0.8
                });
              },
              mouseout: (e) => {
                const layer = e.target;
                layer.setStyle({
                  weight: 1.5,
                  color: '#334155',
                  fillOpacity: 0.6
                });
              }
            });
            if (feature.properties && feature.properties.name) {
              layer.bindTooltip(feature.properties.name, {
                permanent: false,
                direction: 'center',
                className: 'province-label'
              });
            }
          }
        }).addTo(map.value);

        loadingMessage.value = '地图就绪'
        mapInitialized.value = true
        
        setTimeout(() => {
          loading.value = false
          updateMarkers()
        }, 500)

        // 自定义地图样式
        const styleId = 'leaflet-custom-style-offline'
        if (!document.getElementById(styleId)) {
          const style = document.createElement('style')
          style.id = styleId
          style.textContent = `
            .leaflet-container {
              background: #0f172a !important;
              font-family: inherit;
            }
            .leaflet-control-zoom {
              margin-top: 80px !important;
              background: rgba(15, 23, 42, 0.9) !important;
              border: 1px solid #334155 !important;
            }
            .leaflet-control-zoom-in, .leaflet-control-zoom-out {
              background: transparent !important;
              color: #94a3b8 !important;
              border: none !important;
            }
            .leaflet-control-zoom-in:hover, .leaflet-control-zoom-out:hover {
              color: #f8fafc !important;
              background: #1e293b !important;
            }
            .custom-marker {
              filter: drop-shadow(0 0 8px rgba(0,0,0,0.5));
            }
            .custom-tooltip {
              background: transparent !important;
              border: none !important;
              box-shadow: none !important;
            }
          `
          document.head.appendChild(style)
        }

      } catch (err) {
        console.error('地图初始化失败:', err)
        handleMapError(err.message || '地图初始化失败')
      }
    }

    // 处理地图错误
    const handleMapError = (errorMessage) => {
      loading.value = false
      error.value = errorMessage
      mapInitialized.value = false
    }

    // 重试地图加载
    const retryMapLoad = async () => {
      if (retryCount.value >= maxRetries) {
        error.value = `初始化失败，请检查环境或刷新页面`
        return
      }
      
      retryCount.value++
      error.value = ''
      
      // 延迟重试
      await new Promise(resolve => setTimeout(resolve, 500))
      
      try {
        await initMap()
      } catch (err) {
        console.error(`地图重试失败 (${retryCount.value}/${maxRetries}):`, err)
        handleMapError(`重试失败: ${err.message}`)
      }
    }

    // 清除错误
    const clearError = () => {
      error.value = ''
      retryCount.value = 0
    }

    // 刷新地图
    const refreshMap = async () => {
      if (!mapInitialized.value) {
        await initMap()
        return
      }
      
      loading.value = true
      await updateMarkers()
      setTimeout(() => {
        loading.value = false
      }, 300)
    }

    // 更新标记点
    const updateMarkers = async () => {
      // 如果正在缩放或地图未就绪，跳过更新
      if (!map.value || !mapInitialized.value || isZooming.value) {
        return
      }

      try {
        // 清除现有标记
        if (markers.value && markers.value.length > 0) {
          markers.value.forEach(marker => {
            try {
              if (map.value && marker && map.value.hasLayer(marker)) {
                map.value.removeLayer(marker)
              }
            } catch (e) {
              // 忽略动画过程中的非关键错误
              if (!e.message?.includes('_latLngToNewLayerPoint')) {
                console.warn('移除标记失败:', e)
              }
            }
          })
          markers.value = []
        }

        // 按区域聚合数据
        const regionData = {}
        filteredData.value.forEach(item => {
          const region = item.region || item.region_name
          const value = parseFloat(item.value || item.consumption_value || 0)
          const energyType = item.energyType || item.energy_type
          const unit = item.unit || 'kWh'
          
          if (!region) return
          
          if (!regionData[region]) {
            regionData[region] = {
              region,
              totalValue: 0,
              items: [],
              energyTypes: new Set()
            }
          }
          regionData[region].totalValue += value
          regionData[region].items.push({
            ...item,
            value: value,
            energyType: energyType,
            unit: unit
          })
          if (energyType) {
            regionData[region].energyTypes.add(energyType)
          }
        })

        // 创建标记点
        Object.values(regionData).forEach(data => {
          const coordinates = regionCoordinates[data.region]
          if (!coordinates) {
            console.warn(`未找到区域 ${data.region} 的坐标`)
            return
          }

          try {
            // 根据消耗量确定标记颜色和大小
            const { colorClass, sizeClass, bgClass, size } = getMarkerStyle(data.totalValue)

            // 创建自定义图标
            const customIcon = L.divIcon({
              className: 'custom-marker',
              html: `
                <div class="relative flex items-center justify-center">
                  <div class="${sizeClass} ${bgClass} rounded-full border border-white shadow-lg animate-pulse flex items-center justify-center">
                    <div class="w-1.5 h-1.5 ${colorClass} rounded-full"></div>
                  </div>
                  <div class="absolute -top-2 -right-2 min-w-[12px] h-3.5 bg-yellow-400 rounded-full border border-white text-[8px] flex items-center justify-center px-1">
                    <span class="text-black font-bold">${data.items.length}</span>
                  </div>
                </div>
              `,
              iconSize: [size * 4, size * 4],
              iconAnchor: [size * 2, size * 2]
            })

            // 创建标记
            const marker = L.marker(coordinates, { icon: customIcon })
              .addTo(map.value)
              .on('click', () => {
                onMarkerClick(data)
              })

            // 添加工具提示
            const tooltipContent = `
              <div class="bg-slate-900 bg-opacity-95 text-white p-3 rounded-lg border border-slate-700 shadow-2xl backdrop-blur-md">
                <h4 class="font-bold text-yellow-500 mb-1 border-b border-slate-700 pb-1">${data.region}</h4>
                <div class="space-y-1 mt-2">
                  <p class="text-xs flex justify-between gap-4"><span>总消耗:</span> <span class="text-rose-400 font-mono">${formatValue(data.totalValue)} ${data.items[0]?.unit || 'kWh'}</span></p>
                  <p class="text-[10px] text-slate-400">数据记录数: ${data.items.length}</p>
                  <p class="text-[10px] text-slate-400">主要类型: ${Array.from(data.energyTypes).join('/')}</p>
                </div>
              </div>
            `
            
            marker.bindTooltip(tooltipContent, {
              permanent: false,
              direction: 'top',
              className: 'custom-tooltip',
              offset: [0, -10]
            })

            markers.value.push(marker)
          } catch (markerError) {
            console.warn(`创建标记失败 (${data.region}):`, markerError)
          }
        })

        emit('data-updated', regionData)
        
      } catch (err) {
        // 如果是常见的 Leaflet 动画时机错误，记录但不中断系统
        const errorMsg = err.message || ''
        if (errorMsg.includes('latLngToLayerPoint') || errorMsg.includes('_latLngToNewLayerPoint')) {
          console.warn('标记更新时遇到地图动画状态不一致 (已忽略):', errorMsg)
          return
        }
        
        console.error('标记更新失败:', err)
        // 不再抛出错误到全局监听器，而是内部处理
        error.value = '地图标记更新失败，请刷新重试'
      }
    }

    // 获取标记样式
    const getMarkerStyle = (value) => {
      // 整体缩小标点尺寸
      if (value < 500) {
        return { colorClass: 'bg-emerald-400', sizeClass: 'w-3 h-3', bgClass: 'bg-emerald-500', size: 3 }
      } else if (value < 1000) {
        return { colorClass: 'bg-amber-400', sizeClass: 'w-5 h-5', bgClass: 'bg-amber-500', size: 5 }
      } else {
        return { colorClass: 'bg-rose-400', sizeClass: 'w-6 h-6', bgClass: 'bg-rose-500', size: 6 }
      }
    }

    // 标记点击事件
    const onMarkerClick = (data) => {
      selectedMarkerData.value = {
        region: data.region,
        energyType: Array.from(data.energyTypes).join(', '),
        value: data.totalValue,
        unit: data.items[0]?.unit || 'kWh',
        recordCount: data.items.length,
        timestamp: new Date().toISOString(),
        items: data.items
      }
      emit('marker-clicked', selectedMarkerData.value)
    }

    // 关闭标记详情
    const closeMarkerDetails = () => {
      selectedMarkerData.value = null
    }

    // 区域变更事件
    const onRegionChange = () => {
      emit('region-selected', selectedRegion.value)
      
      if (!mapInitialized.value) return
      
      updateMarkers().catch(err => {
        console.error('区域变更更新标记失败:', err)
        handleMapError('数据筛选失败')
      })
      
      // 如果选择了特定区域，移动地图中心
      if (selectedRegion.value !== 'all' && regionCoordinates[selectedRegion.value]) {
        try {
          map.value?.setView(regionCoordinates[selectedRegion.value], 10)
        } catch (err) {
          console.warn('地图视图切换失败:', err)
        }
      } else {
        try {
          map.value?.setView(mapConfig.center, mapConfig.zoom)
        } catch (err) {
          console.warn('地图视图重置失败:', err)
        }
      }
    }

    // 能源类型变更事件
    const onEnergyTypeChange = () => {
      if (!mapInitialized.value) return
      
      updateMarkers().catch(err => {
        console.error('能源类型变更更新标记失败:', err)
        handleMapError('数据筛选失败')
      })
    }

    // 格式化数值
    const formatValue = (value) => {
      if (value === undefined || value === null) return '0'
      const num = parseFloat(value)
      if (isNaN(num)) return '0'
      return num.toLocaleString('zh-CN', {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1
      })
    }

    // 格式化时间
    const formatTime = (timestamp) => {
      if (!timestamp) return ''
      try {
        return new Date(timestamp).toLocaleString('zh-CN')
      } catch (err) {
        return '时间格式错误'
      }
    }

    // 设置自动刷新
    const setupAutoRefresh = () => {
      if (props.autoRefresh && props.refreshInterval > 0) {
        refreshTimer.value = setInterval(() => {
          if (!loading.value && !error.value && mapInitialized.value) {
            updateMarkers().catch(err => {
              console.error('自动刷新失败:', err)
            })
          }
        }, props.refreshInterval)
      }
    }

    // 清除自动刷新
    const clearAutoRefresh = () => {
      if (refreshTimer.value) {
        clearInterval(refreshTimer.value)
        refreshTimer.value = null
      }
    }

    // 监听数据变化
    watch(() => props.energyData, (newData, oldData) => {
      if (!newData && !oldData) return
      
      console.log('数据变化，新数据长度:', newData?.length || 0)
      if (!loading.value && !error.value && mapInitialized.value) {
        updateMarkers().catch(err => {
          console.error('数据变化更新标记失败:', err)
          handleMapError('数据更新失败')
        })
      }
    }, { deep: true, immediate: false })

    // 监听筛选条件变化
    watch([selectedRegion, selectedEnergyType], () => {
      console.log('筛选条件变化:', { region: selectedRegion.value, type: selectedEnergyType.value })
      if (!loading.value && !error.value && mapInitialized.value) {
        updateMarkers().catch(err => {
          console.error('筛选条件变化更新标记失败:', err)
          handleMapError('数据筛选失败')
        })
      }
    })

    // 组件挂载
    onMounted(async () => {
      console.log('MapComponent 挂载，初始数据长度:', props.energyData?.length || 0)
      
      // 延迟初始化，确保DOM完全渲染
      await initMap()
      setupAutoRefresh()
    })

    // 组件卸载
    onUnmounted(() => {
      try {
        clearAutoRefresh()
        
        // 清理标记
        markers.value.forEach(marker => {
          try {
            if (map.value && marker) {
              map.value.removeLayer(marker)
            }
          } catch (e) {
            console.warn('清理标记失败:', e)
          }
        })
        
        // 清理地图实例
        if (map.value) {
          try {
            map.value.remove()
          } catch (e) {
            console.warn('清理地图实例失败:', e)
          }
          map.value = null
        }
        
        // 清理样式
        const style = document.getElementById('leaflet-custom-style')
        if (style) {
          style.remove()
        }
        
        mapInitialized.value = false
      } catch (err) {
        console.error('组件卸载清理失败:', err)
      }
    })

    return {
      mapContainer,
      loading,
      loadingMessage,
      error,
      networkError,
      selectedRegion,
      selectedEnergyType,
      selectedMarkerData,
      availableRegions,
      totalDataCount,
      filteredDataCount,
      onRegionChange,
      onEnergyTypeChange,
      closeMarkerDetails,
      formatValue,
      formatTime,
      retryMapLoad,
      clearError,
      refreshMap
    }
  }
}
</script>

<style scoped>
.map-container {
  min-height: 400px;
}

/* 自定义标记样式 */
:deep(.custom-marker) {
  background: transparent !important;
  border: none !important;
}

/* 省份标签样式 */
:deep(.province-label) {
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
  color: #94a3b8 !important;
  font-size: 10px !important;
  font-weight: bold !important;
  text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.8) !important;
}

/* 地图控件样式 */
:deep(.leaflet-control-container) {
  font-family: inherit;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .map-container .absolute.top-4.left-4 {
    position: relative;
    top: 0;
    left: 0;
    margin-bottom: 1rem;
  }
  
  .map-container .absolute.bottom-4.right-4 {
    position: relative;
    bottom: 0;
    right: 0;
    margin-top: 1rem;
  }
}

/* 动画效果 */
.animate__animated {
  animation-duration: 0.5s;
}
</style>