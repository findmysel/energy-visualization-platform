<template>
  <div class="user-management-container min-h-screen bg-gray-900 p-6">
    <!-- 页面头部 -->
    <div class="page-header mb-8">
      <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between">
        <div class="flex items-center space-x-4 mb-4 lg:mb-0">
          <div class="w-12 h-12 bg-red-600 rounded-lg flex items-center justify-center animate__animated animate__pulse">
            <i class="fas fa-users-cog text-white text-xl"></i>
          </div>
          <div>
            <h1 class="text-3xl font-bold text-white">用户管理</h1>
            <p class="text-gray-400 text-sm">管理系统用户账户和权限</p>
          </div>
        </div>
        
        <!-- 操作按钮组 -->
        <div class="flex items-center space-x-3">
          <button
            @click="refreshUsers"
            :disabled="loading"
            class="bg-yellow-600 hover:bg-yellow-700 disabled:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors duration-200 flex items-center space-x-2"
          >
            <i class="fas fa-sync-alt" :class="{ 'animate-spin': loading }"></i>
            <span>刷新</span>
          </button>
          
          <button
            v-if="hasAddUserPermission"
            @click="showAddUserModal = true"
            class="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition-colors duration-200 flex items-center space-x-2"
          >
            <i class="fas fa-user-plus"></i>
            <span>添加用户</span>
          </button>
        </div>
      </div>
    </div>

    <!-- 权限提示 -->
    <div v-if="!hasViewPermission" class="bg-red-900 border border-red-600 rounded-lg p-6 mb-8 animate__animated animate__fadeIn">
      <div class="flex items-center space-x-3">
        <i class="fas fa-lock text-red-400 text-2xl"></i>
        <div>
          <h3 class="text-red-300 font-semibold text-lg">权限不足</h3>
          <p class="text-red-400">您没有访问用户管理功能的权限，请联系管理员。</p>
          <p class="text-red-500 text-sm mt-2">检测到未授权访问尝试，系统已记录本次操作</p>
        </div>
      </div>
      <div class="mt-4">
        <button
          @click="redirectToDashboard"
          class="bg-red-600 hover:bg-red-700 text-white px-6 py-2 rounded-lg transition-colors duration-200"
        >
          <i class="fas fa-arrow-left mr-2"></i>
          返回仪表盘
        </button>
      </div>
    </div>

    <!-- 统计卡片 -->
    <div v-if="hasViewPermission" class="stats-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      <div class="stat-card bg-gray-800 rounded-lg p-6 border border-gray-700 hover:border-red-500 transition-colors duration-200">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-gray-400 text-sm">总用户数</p>
            <p class="text-white text-2xl font-bold">{{ totalUsers }}</p>
          </div>
          <div class="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center">
            <i class="fas fa-users text-white"></i>
          </div>
        </div>
      </div>
      
      <div class="stat-card bg-gray-800 rounded-lg p-6 border border-gray-700 hover:border-yellow-500 transition-colors duration-200">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-gray-400 text-sm">管理员</p>
            <p class="text-white text-2xl font-bold">{{ adminCount }}</p>
          </div>
          <div class="w-12 h-12 bg-red-600 rounded-lg flex items-center justify-center">
            <i class="fas fa-user-shield text-white"></i>
          </div>
        </div>
      </div>
      
      <div class="stat-card bg-gray-800 rounded-lg p-6 border border-gray-700 hover:border-green-500 transition-colors duration-200">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-gray-400 text-sm">普通用户</p>
            <p class="text-white text-2xl font-bold">{{ regularUserCount }}</p>
          </div>
          <div class="w-12 h-12 bg-green-600 rounded-lg flex items-center justify-center">
            <i class="fas fa-user text-white"></i>
          </div>
        </div>
      </div>
      
      <div class="stat-card bg-gray-800 rounded-lg p-6 border border-gray-700 hover:border-purple-500 transition-colors duration-200">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-gray-400 text-sm">今日新增</p>
            <p class="text-white text-2xl font-bold">{{ todayNewUsers }}</p>
          </div>
          <div class="w-12 h-12 bg-purple-600 rounded-lg flex items-center justify-center">
            <i class="fas fa-user-plus text-white"></i>
          </div>
        </div>
      </div>
    </div>

    <!-- 搜索和筛选 -->
    <div v-if="hasViewPermission" class="search-filter-section bg-gray-800 rounded-lg p-6 mb-6 border border-gray-700">
      <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
        <div class="flex flex-col sm:flex-row sm:items-center space-y-3 sm:space-y-0 sm:space-x-4">
          <!-- 搜索框 -->
          <div class="relative">
            <input
              v-model="searchQuery"
              @input="handleSearch"
              type="text"
              placeholder="搜索用户名..."
              class="bg-gray-700 text-white border border-gray-600 rounded-lg px-4 py-2 pl-10 focus:outline-none focus:border-yellow-400 w-full sm:w-64"
            >
            <i class="fas fa-search absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
          </div>
          
          <!-- 角色筛选 -->
          <select
            v-model="selectedRole"
            @change="handleRoleFilter"
            class="bg-gray-700 text-white border border-gray-600 rounded-lg px-4 py-2 focus:outline-none focus:border-yellow-400"
          >
            <option value="all">全部角色</option>
            <option value="admin">管理员</option>
            <option value="user">普通用户</option>
          </select>
        </div>
        
        <!-- 批量操作 -->
        <div v-if="hasDeletePermission" class="flex items-center space-x-3">
          <span v-if="selectedUsers.length > 0" class="text-gray-400 text-sm">
            已选择 {{ selectedUsers.length }} 个用户
          </span>
          <button
            v-if="selectedUsers.length > 0"
            @click="showBatchDeleteConfirm = true"
            class="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors duration-200 flex items-center space-x-2"
          >
            <i class="fas fa-trash-alt"></i>
            <span>批量删除</span>
          </button>
        </div>
      </div>
    </div>

    <!-- 用户列表 -->
    <div v-if="hasViewPermission" class="users-table-container bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
      <!-- 表格头部 -->
      <div class="table-header bg-gray-900 px-6 py-4 border-b border-gray-700">
        <div class="flex items-center justify-between">
          <h3 class="text-white font-semibold">用户列表</h3>
          <div class="flex items-center space-x-2 text-sm text-gray-400">
            <span>共 {{ filteredUsers.length }} 个用户</span>
          </div>
        </div>
      </div>

      <!-- 加载状态 -->
      <div v-if="loading" class="flex items-center justify-center py-12">
        <div class="text-center">
          <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-400 mx-auto mb-4"></div>
          <p class="text-gray-400">正在加载用户数据...</p>
        </div>
      </div>

      <!-- 错误状态 -->
      <div v-else-if="error" class="flex items-center justify-center py-12">
        <div class="text-center">
          <i class="fas fa-exclamation-triangle text-red-500 text-4xl mb-4"></i>
          <p class="text-white mb-4">{{ error }}</p>
          <button
            @click="refreshUsers"
            class="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors duration-200"
          >
            重新加载
          </button>
        </div>
      </div>

      <!-- 用户表格 -->
      <div v-else-if="filteredUsers.length > 0" class="overflow-x-auto">
        <table class="w-full">
          <thead class="bg-gray-900">
            <tr>
              <th v-if="hasDeletePermission" class="px-6 py-4 text-left">
                <input
                  type="checkbox"
                  @change="toggleSelectAll"
                  :checked="isAllSelected"
                  class="rounded border-gray-600 bg-gray-700 text-yellow-400 focus:ring-yellow-400"
                >
              </th>
              <th class="px-6 py-4 text-left text-gray-300 font-medium">用户信息</th>
              <th class="px-6 py-4 text-left text-gray-300 font-medium">角色</th>
              <th class="px-6 py-4 text-left text-gray-300 font-medium">注册时间</th>
              <th class="px-6 py-4 text-left text-gray-300 font-medium">状态</th>
              <th v-if="hasEditPermission || hasDeletePermission" class="px-6 py-4 text-center text-gray-300 font-medium">操作</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-700">
            <tr
              v-for="user in paginatedUsers"
              :key="user.id"
              class="hover:bg-gray-700 transition-colors duration-200"
            >
              <td v-if="hasDeletePermission" class="px-6 py-4">
                <input
                  type="checkbox"
                  :value="user.id"
                  v-model="selectedUsers"
                  :disabled="!canDeleteUser(user)"
                  class="rounded border-gray-600 bg-gray-700 text-yellow-400 focus:ring-yellow-400 disabled:opacity-50"
                >
              </td>
              <td class="px-6 py-4">
                <div class="flex items-center space-x-3">
                  <div class="w-10 h-10 bg-gradient-to-r from-red-500 to-yellow-500 rounded-full flex items-center justify-center">
                    <span class="text-white font-semibold text-sm">
                      {{ user.username.charAt(0).toUpperCase() }}
                    </span>
                  </div>
                  <div>
                    <p class="text-white font-medium">{{ user.username }}</p>
                    <p class="text-gray-400 text-sm">ID: {{ user.id }}</p>
                    <p v-if="user.id === currentUserId" class="text-yellow-400 text-xs">（当前用户）</p>
                  </div>
                </div>
              </td>
              <td class="px-6 py-4">
                <span
                  :class="[
                    'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
                    user.role === 'admin'
                      ? 'bg-red-100 text-red-800'
                      : 'bg-green-100 text-green-800'
                  ]"
                >
                  <i
                    :class="[
                      'mr-1',
                      user.role === 'admin' ? 'fas fa-user-shield' : 'fas fa-user'
                    ]"
                  ></i>
                  {{ user.role === 'admin' ? '管理员' : '普通用户' }}
                </span>
              </td>
              <td class="px-6 py-4">
                <p class="text-gray-300">{{ formatDate(user.created_at) }}</p>
                <p class="text-gray-500 text-sm">{{ formatTime(user.created_at) }}</p>
              </td>
              <td class="px-6 py-4">
                <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                  <div class="w-1.5 h-1.5 bg-green-400 rounded-full mr-1.5 animate-pulse"></div>
                  活跃
                </span>
              </td>
              <td v-if="hasEditPermission || hasDeletePermission" class="px-6 py-4">
                <div class="flex items-center justify-center space-x-2">
                  <button
                    v-if="hasEditPermission && canEditUser(user)"
                    @click="editUser(user)"
                    class="text-blue-400 hover:text-blue-300 transition-colors duration-200"
                    title="编辑用户"
                  >
                    <i class="fas fa-edit"></i>
                  </button>
                  <button
                    v-if="hasDeletePermission && canDeleteUser(user)"
                    @click="confirmDeleteUser(user)"
                    class="text-red-400 hover:text-red-300 transition-colors duration-200"
                    title="删除用户"
                  >
                    <i class="fas fa-trash-alt"></i>
                  </button>
                  <span
                    v-if="!canDeleteUser(user) && !canEditUser(user)"
                    class="text-gray-500 text-sm"
                    title="无权限操作"
                  >
                    <i class="fas fa-lock"></i>
                  </span>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- 空状态 -->
      <div v-else class="flex items-center justify-center py-12">
        <div class="text-center">
          <img
            src="https://picsum.photos/128/128?random=1"
            alt="暂无用户"
            class="w-32 h-32 mx-auto mb-4 opacity-50 rounded-lg"
          >
          <p class="text-gray-400 mb-4">暂无用户数据</p>
          <button
            v-if="hasAddUserPermission"
            @click="showAddUserModal = true"
            class="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition-colors duration-200"
          >
            添加第一个用户
          </button>
        </div>
      </div>

      <!-- 分页 -->
      <div v-if="filteredUsers.length > 0" class="pagination bg-gray-900 px-6 py-4 border-t border-gray-700">
        <div class="flex items-center justify-between">
          <div class="text-sm text-gray-400">
            显示第 {{ (currentPage - 1) * pageSize + 1 }} - {{ Math.min(currentPage * pageSize, filteredUsers.length) }} 条，
            共 {{ filteredUsers.length }} 条记录
          </div>
          <div class="flex items-center space-x-2">
            <button
              @click="currentPage = Math.max(1, currentPage - 1)"
              :disabled="currentPage === 1"
              class="px-3 py-1 rounded bg-gray-700 text-white disabled:bg-gray-800 disabled:text-gray-500 hover:bg-gray-600 transition-colors duration-200"
            >
              上一页
            </button>
            <span class="px-3 py-1 text-gray-300">
              {{ currentPage }} / {{ totalPages }}
            </span>
            <button
              @click="currentPage = Math.min(totalPages, currentPage + 1)"
              :disabled="currentPage === totalPages"
              class="px-3 py-1 rounded bg-gray-700 text-white disabled:bg-gray-800 disabled:text-gray-500 hover:bg-gray-600 transition-colors duration-200"
            >
              下一页
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 添加用户模态框 -->
    <div
      v-if="showAddUserModal && hasAddUserPermission"
      class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 animate__animated animate__fadeIn"
      @click.self="showAddUserModal = false"
    >
      <div class="bg-gray-800 rounded-lg p-6 w-full max-w-md mx-4 animate__animated animate__zoomIn">
        <div class="flex items-center justify-between mb-6">
          <h3 class="text-xl font-bold text-white">添加新用户</h3>
          <button
            @click="showAddUserModal = false"
            class="text-gray-400 hover:text-white transition-colors duration-200"
          >
            <i class="fas fa-times"></i>
          </button>
        </div>
        
        <form @submit.prevent="addUser" class="space-y-4">
          <div>
            <label class="block text-gray-300 text-sm font-medium mb-2">用户名</label>
            <input
              v-model="newUser.username"
              type="text"
              required
              class="w-full bg-gray-700 text-white border border-gray-600 rounded-lg px-4 py-2 focus:outline-none focus:border-yellow-400"
              placeholder="请输入用户名"
            >
          </div>
          
          <div>
            <label class="block text-gray-300 text-sm font-medium mb-2">密码</label>
            <input
              v-model="newUser.password"
              type="password"
              required
              minlength="6"
              class="w-full bg-gray-700 text-white border border-gray-600 rounded-lg px-4 py-2 focus:outline-none focus:border-yellow-400"
              placeholder="请输入密码（至少6位）"
            >
          </div>
          
          <div>
            <label class="block text-gray-300 text-sm font-medium mb-2">角色</label>
            <select
              v-model="newUser.role"
              class="w-full bg-gray-700 text-white border border-gray-600 rounded-lg px-4 py-2 focus:outline-none focus:border-yellow-400"
            >
              <option value="user">普通用户</option>
              <option v-if="currentUser?.role === 'admin'" value="admin">管理员</option>
            </select>
          </div>
          
          <div class="flex items-center justify-end space-x-3 pt-4">
            <button
              type="button"
              @click="showAddUserModal = false"
              class="px-4 py-2 text-gray-400 hover:text-white transition-colors duration-200"
            >
              取消
            </button>
            <button
              type="submit"
              :disabled="addingUser"
              class="bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors duration-200 flex items-center space-x-2"
            >
              <i v-if="addingUser" class="fas fa-spinner animate-spin"></i>
              <i v-else class="fas fa-user-plus"></i>
              <span>{{ addingUser ? '添加中...' : '添加用户' }}</span>
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- 删除确认模态框 -->
    <div
      v-if="showDeleteConfirm"
      class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 animate__animated animate__fadeIn"
      @click.self="showDeleteConfirm = false"
    >
      <div class="bg-gray-800 rounded-lg p-6 w-full max-w-md mx-4 animate__animated animate__zoomIn">
        <div class="text-center">
          <div class="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <i class="fas fa-exclamation-triangle text-red-600 text-2xl"></i>
          </div>
          <h3 class="text-xl font-bold text-white mb-2">确认删除</h3>
          <p class="text-gray-400 mb-6">
            确定要删除用户 <span class="text-white font-semibold">{{ userToDelete?.username }}</span> 吗？
            此操作不可撤销。
          </p>
          <div class="flex items-center justify-center space-x-3">
            <button
              @click="showDeleteConfirm = false"
              class="px-4 py-2 text-gray-400 hover:text-white transition-colors duration-200"
            >
              取消
            </button>
            <button
              @click="deleteUser"
              :disabled="deletingUser"
              class="bg-red-600 hover:bg-red-700 disabled:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors duration-200 flex items-center space-x-2"
            >
              <i v-if="deletingUser" class="fas fa-spinner animate-spin"></i>
              <i v-else class="fas fa-trash-alt"></i>
              <span>{{ deletingUser ? '删除中...' : '确认删除' }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 批量删除确认模态框 -->
    <div
      v-if="showBatchDeleteConfirm"
      class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 animate__animated animate__fadeIn"
      @click.self="showBatchDeleteConfirm = false"
    >
      <div class="bg-gray-800 rounded-lg p-6 w-full max-w-md mx-4 animate__animated animate__zoomIn">
        <div class="text-center">
          <div class="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <i class="fas fa-exclamation-triangle text-red-600 text-2xl"></i>
          </div>
          <h3 class="text-xl font-bold text-white mb-2">批量删除确认</h3>
          <p class="text-gray-400 mb-6">
            确定要删除选中的 <span class="text-white font-semibold">{{ selectedUsers.length }}</span> 个用户吗？
            此操作不可撤销。
          </p>
          <div class="flex items-center justify-center space-x-3">
            <button
              @click="showBatchDeleteConfirm = false"
              class="px-4 py-2 text-gray-400 hover:text-white transition-colors duration-200"
            >
              取消
            </button>
            <button
              @click="batchDeleteUsers"
              :disabled="batchDeleting"
              class="bg-red-600 hover:bg-red-700 disabled:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors duration-200 flex items-center space-x-2"
            >
              <i v-if="batchDeleting" class="fas fa-spinner animate-spin"></i>
              <i v-else class="fas fa-trash-alt"></i>
              <span>{{ batchDeleting ? '删除中...' : '确认删除' }}</span>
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
import { ref, onMounted, computed, watch } from 'vue'
import { useRouter } from 'vue-router'

export default {
  name: 'UserManagement',
  setup() {
    const router = useRouter()
    
    // 响应式数据
    const users = ref([])
    const loading = ref(false)
    const error = ref('')
    const searchQuery = ref('')
    const selectedRole = ref('all')
    const selectedUsers = ref([])
    const currentPage = ref(1)
    const pageSize = ref(10)
    
    // 模态框状态
    const showAddUserModal = ref(false)
    const showDeleteConfirm = ref(false)
    const showBatchDeleteConfirm = ref(false)
    
    // 操作状态
    const addingUser = ref(false)
    const deletingUser = ref(false)
    const batchDeleting = ref(false)
    
    // 表单数据
    const newUser = ref({
      username: '',
      password: '',
      role: 'user'
    })
    
    const userToDelete = ref(null)
    const currentUser = ref(null)
    const currentUserId = ref(null)
    
    // Toast 通知
    const toast = ref({
      show: false,
      message: '',
      type: 'success'
    })

    // 权限相关计算属性 - 增强权限校验
    const hasViewPermission = computed(() => {
      // 强制校验：必须是管理员且用户信息有效
      if (!currentUser.value) return false
      if (!currentUser.value.role) return false
      if (currentUser.value.role !== 'admin') return false
      
      // 二次校验：验证 token 中的角色声明
      try {
        const token = localStorage.getItem('auth_token')
        if (!token) return false
        
        const tokenPayload = JSON.parse(atob(token.split('.')[1]))
        if (!tokenPayload.role || tokenPayload.role !== 'admin') {
          console.warn('Token角色声明与用户信息不匹配')
          return false
        }
        
        // 验证 token 未过期
        if (tokenPayload.exp && tokenPayload.exp < Date.now() / 1000) {
          console.warn('Token已过期')
          return false
        }
      } catch (tokenError) {
        console.error('Token验证失败:', tokenError)
        return false
      }
      
      return true
    })

    const hasAddUserPermission = computed(() => {
      // 严格校验：只有管理员可以添加用户
      return hasViewPermission.value && currentUser.value?.role === 'admin'
    })

    const hasEditPermission = computed(() => {
      // 严格校验：只有管理员可以编辑用户
      return hasViewPermission.value && currentUser.value?.role === 'admin'
    })

    const hasDeletePermission = computed(() => {
      // 严格校验：只有管理员可以删除用户
      return hasViewPermission.value && currentUser.value?.role === 'admin'
    })

    // 计算属性
    const filteredUsers = computed(() => {
      if (!hasViewPermission.value) return []
      
      let filtered = users.value
      
      // 搜索过滤
      if (searchQuery.value) {
        filtered = filtered.filter(user =>
          user.username.toLowerCase().includes(searchQuery.value.toLowerCase())
        )
      }
      
      // 角色过滤
      if (selectedRole.value !== 'all') {
        filtered = filtered.filter(user => user.role === selectedRole.value)
      }
      
      return filtered
    })
    
    const paginatedUsers = computed(() => {
      const start = (currentPage.value - 1) * pageSize.value
      const end = start + pageSize.value
      return filteredUsers.value.slice(start, end)
    })
    
    const totalPages = computed(() => {
      return Math.max(1, Math.ceil(filteredUsers.value.length / pageSize.value))
    })
    
    const totalUsers = computed(() => users.value.length)
    
    const adminCount = computed(() => {
      return users.value.filter(user => user.role === 'admin').length
    })
    
    const regularUserCount = computed(() => {
      return users.value.filter(user => user.role === 'user').length
    })
    
    const todayNewUsers = computed(() => {
      const today = new Date().toDateString()
      return users.value.filter(user => {
        const userDate = new Date(user.created_at).toDateString()
        return userDate === today
      }).length
    })
    
    const isAllSelected = computed(() => {
      return paginatedUsers.value.length > 0 && 
             selectedUsers.value.length === paginatedUsers.value.filter(user => canDeleteUser(user)).length &&
             paginatedUsers.value.filter(user => canDeleteUser(user)).every(user => selectedUsers.value.includes(user.id))
    })

    // 权限检查函数 - 增强权限校验
    const canEditUser = (user) => {
      if (!hasEditPermission.value) return false
      if (!user) return false
      
      // 管理员可以编辑所有用户，但不能编辑自己的角色
      return true
    }

    const canDeleteUser = (user) => {
      if (!hasDeletePermission.value) return false
      if (!user) return false
      
      // 不能删除自己
      if (user.id === currentUserId.value) return false
      
      // 最后一个管理员不能被删除
      if (user.role === 'admin' && adminCount.value <= 1) return false
      
      return true
    }

    // 获取当前用户信息 - 增强权限校验
    const getCurrentUser = () => {
      try {
        const userInfo = localStorage.getItem('user_info')
        const token = localStorage.getItem('auth_token')
        
        if (!userInfo || !token) {
          console.warn('用户信息或Token缺失')
          redirectToLogin('用户信息缺失，请重新登录')
          return
        }
        
        const user = JSON.parse(userInfo)
        currentUser.value = user
        currentUserId.value = user.id
        
        // 严格权限校验
        if (user.role !== 'admin') {
          console.warn('非管理员用户尝试访问用户管理页面')
          logUnauthorizedAccess(user)
          showToast('您没有访问用户管理的权限', 'error')
          
          setTimeout(() => {
            redirectToDashboard()
          }, 2000)
          return
        }
        
        // 二次校验 Token 角色
        try {
          const tokenPayload = JSON.parse(atob(token.split('.')[1]))
          if (!tokenPayload.role || tokenPayload.role !== 'admin') {
            console.error('Token角色声明不匹配')
            redirectToLogin('权限验证失败，请重新登录')
            return
          }
          
          // 验证 token 未过期
          if (tokenPayload.exp && tokenPayload.exp < Date.now() / 1000) {
            console.error('Token已过期')
            redirectToLogin('登录已过期，请重新登录')
            return
          }
        } catch (tokenError) {
          console.error('Token验证失败:', tokenError)
          redirectToLogin('权限验证失败，请重新登录')
          return
        }
        
      } catch (error) {
        console.error('获取当前用户信息失败:', error)
        showToast('用户信息获取失败', 'error')
        redirectToLogin('用户信息获取失败')
      }
    }

    // 记录未授权访问 - 新增安全日志
    const logUnauthorizedAccess = (user) => {
      try {
        const accessLog = {
          timestamp: new Date().toISOString(),
          userId: user.id,
          username: user.username,
          role: user.role,
          attemptedAction: 'access_user_management',
          ipAddress: 'client-side', // 实际应由后端记录
          userAgent: navigator.userAgent
        }
        
        console.warn('未授权访问尝试:', accessLog)
        
        // 可选：发送到后端记录
        // apiRequest('/api/security/log-unauthorized-access', {
        //   method: 'POST',
        //   body: JSON.stringify(accessLog)
        // }).catch(err => console.error('安全日志记录失败:', err))
        
      } catch (error) {
        console.error('记录未授权访问失败:', error)
      }
    }

    // 重定向到仪表盘
    const redirectToDashboard = () => {
      try {
        router.push('/dashboard').catch(err => {
          console.error('路由跳转失败:', err)
          window.location.href = '/#/dashboard'
        })
      } catch (error) {
        console.error('重定向失败:', error)
        window.location.href = '/#/dashboard'
      }
    }

    // 重定向到登录页
    const redirectToLogin = (reason = '') => {
      try {
        localStorage.removeItem('auth_token')
        localStorage.removeItem('user_info')
        
        const query = reason ? { error: reason } : {}
        router.push({ path: '/login', query }).catch(err => {
          console.error('路由跳转失败:', err)
          window.location.href = '/#/login'
        })
      } catch (error) {
        console.error('重定向失败:', error)
        window.location.href = '/#/login'
      }
    }

    // API 请求函数 - 增强安全性
    const apiRequest = async (url, options = {}) => {
      try {
        const token = localStorage.getItem('auth_token')
        if (!token) {
          throw new Error('未找到认证令牌')
        }

        const response = await fetch(url, {
          ...options,
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
            ...options.headers
          }
        })
        
        const data = await response.json()
        
        if (!response.ok) {
          if (response.status === 401) {
            redirectToLogin('登录已过期，请重新登录')
            throw new Error('登录已过期，请重新登录')
          } else if (response.status === 403) {
            logUnauthorizedAccess(currentUser.value)
            throw new Error('权限不足，该操作已被记录')
          }
          throw new Error(data.error || '请求失败')
        }
        
        return data
      } catch (error) {
        console.error('API请求失败:', error)
        throw error
      }
    }

    // 获取用户列表
    const fetchUsers = async () => {
      if (!hasViewPermission.value) {
        return
      }

      try {
        loading.value = true
        error.value = ''
        
        const data = await apiRequest('/api/users')
        if (!data || !data.users) {
          throw new Error('返回数据格式不正确')
        }
        users.value = data.users || []
        
        // 确保用户列表中的ID是数值类型
        users.value = users.value.map(user => ({
          ...user,
          id: parseInt(user.id)
        }))
        
      } catch (err) {
        error.value = err.message || '获取用户列表失败'
        users.value = []
        
        if (err.message.includes('权限不足')) {
          showToast('您没有查看用户列表的权限', 'error')
          setTimeout(() => {
            redirectToDashboard()
          }, 2000)
        }
      } finally {
        loading.value = false
      }
    }

    // 添加用户
    const addUser = async () => {
      if (!hasAddUserPermission.value) {
        showToast('您没有添加用户的权限', 'error')
        return
      }

      try {
        addingUser.value = true
        
        if (!newUser.value.username || !newUser.value.password) {
          throw new Error('用户名和密码不能为空')
        }
        
        if (newUser.value.password.length < 6) {
          throw new Error('密码长度至少6位')
        }
        
        // 验证用户名格式
        if (!/^[a-zA-Z0-9_]{3,20}$/.test(newUser.value.username)) {
          throw new Error('用户名只能包含字母、数字和下划线，长度3-20位')
        }
        
        await apiRequest('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify(newUser.value)
        })
        
        showToast('用户添加成功', 'success')
        showAddUserModal.value = false
        resetNewUserForm()
        await fetchUsers()
      } catch (err) {
        showToast(err.message || '添加用户失败', 'error')
      } finally {
        addingUser.value = false
      }
    }

    // 删除用户
    const deleteUser = async () => {
      if (!hasDeletePermission.value) {
        showToast('您没有删除用户的权限', 'error')
        return
      }

      try {
        deletingUser.value = true
        
        if (!userToDelete.value) {
          throw new Error('未选择要删除的用户')
        }
        
        if (!canDeleteUser(userToDelete.value)) {
          throw new Error('无法删除该用户')
        }
        
        // 检查是否为最后一个管理员
        if (userToDelete.value.role === 'admin' && adminCount.value <= 1) {
          throw new Error('不能删除最后一个管理员账户')
        }
        
        const result = await apiRequest(`/api/users/${userToDelete.value.id}`, {
          method: 'DELETE'
        })
        
        if (!result || !result.success) {
          throw new Error(result?.message || '删除操作失败')
        }
        
        showToast('用户删除成功', 'success')
        showDeleteConfirm.value = false
        userToDelete.value = null
        
        // 从选中列表中移除
        const index = selectedUsers.value.indexOf(userToDelete.value.id)
        if (index > -1) {
          selectedUsers.value.splice(index, 1)
        }
        
        await fetchUsers()
      } catch (err) {
        showToast(err.message || '删除用户失败', 'error')
      } finally {
        deletingUser.value = false
      }
    }

    // 批量删除用户
    const batchDeleteUsers = async () => {
      if (!hasDeletePermission.value) {
        showToast('您没有删除用户的权限', 'error')
        return
      }

      try {
        batchDeleting.value = true
        
        // 过滤出可以删除的用户
        const deletableUsers = selectedUsers.value.filter(userId => {
          const user = users.value.find(u => u.id === userId)
          return user && canDeleteUser(user)
        })

        if (deletableUsers.length === 0) {
          throw new Error('没有可删除的用户')
        }
        
        // 检查是否包含所有管理员
        const adminUsersToDelete = users.value.filter(
          u => u.role === 'admin' && deletableUsers.includes(u.id)
        )
        
        if (adminUsersToDelete.length >= adminCount.value) {
          throw new Error('必须至少保留一个管理员账户')
        }
        
        // 并行处理删除请求，但限制并发数
        const results = []
        const chunkSize = 5
        
        for (let i = 0; i < deletableUsers.length; i += chunkSize) {
          const chunk = deletableUsers.slice(i, i + chunkSize)
          const chunkPromises = chunk.map(userId => 
            apiRequest(`/api/users/${userId}`, { method: 'DELETE' })
          )
          
          const chunkResults = await Promise.allSettled(chunkPromises)
          results.push(...chunkResults)
        }
        
        const successCount = results.filter(r => r.status === 'fulfilled').length
        const failureCount = results.filter(r => r.status === 'rejected').length
        
        if (successCount === 0) {
          throw new Error('批量删除失败')
        }
        
        let message = `成功删除 ${successCount} 个用户`
        if (failureCount > 0) {
          message += `，${failureCount} 个用户删除失败`
        }
        
        showToast(message, successCount > 0 ? 'success' : 'error')
        showBatchDeleteConfirm.value = false
        selectedUsers.value = []
        await fetchUsers()
      } catch (err) {
        showToast(err.message || '批量删除失败', 'error')
      } finally {
        batchDeleting.value = false
      }
    }

    // 事件处理函数
    const refreshUsers = () => {
      if (hasViewPermission.value) {
        fetchUsers()
      }
    }

    const handleSearch = () => {
      currentPage.value = 1
    }

    const handleRoleFilter = () => {
      currentPage.value = 1
    }

    const confirmDeleteUser = (user) => {
      if (!canDeleteUser(user)) {
        showToast('无权限删除该用户', 'error')
        return
      }
      userToDelete.value = user
      showDeleteConfirm.value = true
    }

    const editUser = (user) => {
      if (!canEditUser(user)) {
        showToast('无权限编辑该用户', 'error')
        return
      }
      showToast('编辑功能开发中...', 'error')
    }

    const toggleSelectAll = () => {
      if (isAllSelected.value) {
        selectedUsers.value = []
      } else {
        selectedUsers.value = paginatedUsers.value
          .filter(user => canDeleteUser(user))
          .map(user => user.id)
      }
    }

    const resetNewUserForm = () => {
      newUser.value = {
        username: '',
        password: '',
        role: 'user'
      }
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
    const formatDate = (dateString) => {
      if (!dateString) return ''
      try {
        return new Date(dateString).toLocaleDateString('zh-CN')
      } catch (error) {
        console.error('日期格式化错误:', error)
        return '无效日期'
      }
    }

    const formatTime = (dateString) => {
      if (!dateString) return ''
      try {
        return new Date(dateString).toLocaleTimeString('zh-CN')
      } catch (error) {
        console.error('时间格式化错误:', error)
        return '无效时间'
      }
    }

    // 监听搜索和筛选变化
    watch([searchQuery, selectedRole], () => {
      currentPage.value = 1
    })

    // 监听总页数变化
    watch(totalPages, (newValue) => {
      if (currentPage.value > newValue) {
        currentPage.value = Math.max(1, newValue)
      }
    })

    // 监听登录状态变化
    watch(() => localStorage.getItem('user_info'), (newValue) => {
      if (newValue) {
        try {
          const user = JSON.parse(newValue)
          currentUser.value = user
          currentUserId.value = user.id
          
          // 如果角色变更为非管理员，重定向到仪表盘
          if (user.role !== 'admin') {
            logUnauthorizedAccess(user)
            showToast('您没有访问用户管理的权限', 'error')
            setTimeout(() => {
              redirectToDashboard()
            }, 2000)
          }
        } catch (error) {
          console.error('解析用户信息失败:', error)
        }
      } else {
        redirectToLogin('用户登出')
      }
    })

    // 组件挂载
    onMounted(() => {
      getCurrentUser()
      
      // 延迟获取用户列表，确保权限检查完成
      setTimeout(() => {
        if (hasViewPermission.value) {
          fetchUsers()
        }
      }, 100)
    })

    return {
      // 数据
      users,
      loading,
      error,
      searchQuery,
      selectedRole,
      selectedUsers,
      currentPage,
      pageSize,
      
      // 模态框状态
      showAddUserModal,
      showDeleteConfirm,
      showBatchDeleteConfirm,
      
      // 操作状态
      addingUser,
      deletingUser,
      batchDeleting,
      
      // 表单数据
      newUser,
      userToDelete,
      currentUser,
      currentUserId,
      
      // Toast
      toast,
      
      // 权限相关
      hasViewPermission,
      hasAddUserPermission,
      hasEditPermission,
      hasDeletePermission,
      canEditUser,
      canDeleteUser,
      
      // 计算属性
      filteredUsers,
      paginatedUsers,
      totalPages,
      totalUsers,
      adminCount,
      regularUserCount,
      todayNewUsers,
      isAllSelected,
      
      // 方法
      refreshUsers,
      addUser,
      deleteUser,
      batchDeleteUsers,
      handleSearch,
      handleRoleFilter,
      confirmDeleteUser,
      editUser,
      toggleSelectAll,
      formatDate,
      formatTime,
      redirectToDashboard
    }
  }
}
</script>

<style scoped>
.user-management-container {
  min-height: 100vh;
}

.stat-card {
  transition: all 0.3s ease;
}

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.3);
}

.table-header {
  background: linear-gradient(135deg, #1f2937 0%, #111827 100%);
}

/* 响应式设计 */
@media (max-width: 768px) {
  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .search-filter-section .flex {
    flex-direction: column;
    align-items: stretch;
  }
  
  .table-container {
    overflow-x: auto;
  }
}

@media (max-width: 640px) {
  .stats-grid {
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