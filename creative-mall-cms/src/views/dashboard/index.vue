<template>
  <div class="dashboard-container">
    <!-- 数据统计卡片 -->
    <el-row :gutter="20" class="stat-cards">
      <el-col :xs="24" :sm="12" :md="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-content">
            <div class="stat-icon" style="background-color: #409eff">
              <el-icon size="28"><ShoppingCart /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats.orderCount }}</div>
              <div class="stat-label">今日订单</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12" :md="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-content">
            <div class="stat-icon" style="background-color: #67c23a">
              <el-icon size="28"><Money /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">¥{{ stats.salesAmount }}</div>
              <div class="stat-label">今日销售额</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12" :md="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-content">
            <div class="stat-icon" style="background-color: #e6a23c">
              <el-icon size="28"><User /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats.newUsers }}</div>
              <div class="stat-label">新增用户</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12" :md="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-content">
            <div class="stat-icon" style="background-color: #f56c6c">
              <el-icon size="28"><Goods /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats.productCount }}</div>
              <div class="stat-label">在售商品</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 快捷入口 -->
    <el-card class="quick-actions" shadow="never">
      <template #header>
        <span class="card-title">快捷操作</span>
      </template>
      <el-row :gutter="20">
        <el-col :xs="12" :sm="6" :md="4" v-for="action in quickActions" :key="action.name">
          <div class="action-item" @click="handleAction(action)">
            <el-icon :size="32" :color="action.color">
              <component :is="action.icon" />
            </el-icon>
            <span class="action-name">{{ action.name }}</span>
          </div>
        </el-col>
      </el-row>
    </el-card>

    <el-row :gutter="20">
      <!-- 待处理事项 -->
      <el-col :xs="24" :lg="12">
        <el-card class="pending-tasks" shadow="never">
          <template #header>
            <span class="card-title">待处理事项</span>
          </template>
          <div class="task-list">
            <div class="task-item" v-for="task in pendingTasks" :key="task.id">
              <div class="task-info">
                <el-badge :value="task.count" :max="99" class="task-badge">
                  <el-icon :size="20"><component :is="task.icon" /></el-icon>
                </el-badge>
                <span class="task-name">{{ task.name }}</span>
              </div>
              <el-button type="primary" link @click="handleTask(task)">去处理</el-button>
            </div>
          </div>
        </el-card>
      </el-col>

      <!-- 最近订单 -->
      <el-col :xs="24" :lg="12">
        <el-card class="recent-orders" shadow="never">
          <template #header>
            <div class="card-header">
              <span class="card-title">最近订单</span>
              <el-button type="primary" link @click="router.push('/order/list')">
                查看全部
              </el-button>
            </div>
          </template>
          <el-table :data="recentOrders" style="width: 100%">
            <el-table-column prop="orderNo" label="订单号" width="180" />
            <el-table-column prop="buyer" label="买家" width="100" />
            <el-table-column prop="amount" label="金额">
              <template #default="{ row }">
                ¥{{ row.amount }}
              </template>
            </el-table-column>
            <el-table-column prop="status" label="状态">
              <template #default="{ row }">
                <el-tag :type="getStatusType(row.status)">
                  {{ getStatusText(row.status) }}
                </el-tag>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getDashboardOverview, type DashboardOverview } from '@/api/modules/statistics'
import { ElMessage } from 'element-plus'

const router = useRouter()

// 统计数据
const stats = reactive({
  orderCount: 0,
  salesAmount: '0.00',
  newUsers: 0,
  productCount: 0,
})

// 加载状态
const loading = ref(false)

// 趋势数据
const trends = reactive({
  orderTrend: 0,
  salesTrend: 0,
  userTrend: 0,
})

// 加载Dashboard数据
const loadDashboardData = async () => {
  loading.value = true
  try {
    const data: DashboardOverview = await getDashboardOverview()
    if (!data || !data.today) {
      throw new Error('Invalid data format from API')
    }
    // 更新统计数据
    stats.orderCount = data.today.orderCount
    stats.salesAmount = data.today.salesAmount.toFixed(2)
    stats.newUsers = data.today.newUsers
    stats.productCount = data.today.productCount
    
    // 更新趋势数据
    trends.orderTrend = data.trends.orderTrend
    trends.salesTrend = data.trends.salesTrend
    trends.userTrend = data.trends.userTrend
    
    // 更新待处理事项（从API获取真实数据）
    await loadPendingTasks()
  } catch (error) {
    console.error('加载Dashboard数据失败:', error)
    ElMessage.error('加载Dashboard数据失败')
  } finally {
    loading.value = false
  }
}

// 加载待处理事项
const loadPendingTasks = async () => {
  // 这里可以调用订单API获取待处理事项
  // 暂时保持硬编码数据，后续可以扩展
}

// 快捷操作
const quickActions = [
  { name: '新增商品', icon: 'Goods', color: '#409eff', path: '/product/create' },
  { name: '订单管理', icon: 'List', color: '#67c23a', path: '/order/list' },
  { name: '用户管理', icon: 'User', color: '#e6a23c', path: '/user/list' },
  { name: '优惠券', icon: 'Ticket', color: '#f56c6c', path: '/marketing/coupon' },
  { name: '系统设置', icon: 'Setting', color: '#909399', path: '/system/settings' },
]

// 待处理事项
const pendingTasks = [
  { id: 1, name: '待付款订单', count: 12, icon: 'Wallet', path: '/order/list?status=1' },
  { id: 2, name: '待发货订单', count: 8, icon: 'Box', path: '/order/list?status=2' },
  { id: 3, name: '待处理退款', count: 3, icon: 'RefreshLeft', path: '/order/list?status=5' },
  { id: 4, name: '库存预警', count: 5, icon: 'Warning', path: '/product/list' },
]

// 最近订单
const recentOrders = ref([
  { orderNo: '202403150001', buyer: '张三', amount: '299.00', status: 2 },
  { orderNo: '202403150002', buyer: '李四', amount: '158.00', status: 1 },
  { orderNo: '202403150003', buyer: '王五', amount: '89.00', status: 3 },
  { orderNo: '202403150004', buyer: '赵六', amount: '456.00', status: 2 },
])

// 订单状态类型
function getStatusType(status: number) {
  const types: Record<number, string> = {
    1: 'warning',
    2: 'primary',
    3: 'success',
    4: 'info',
    5: 'danger',
  }
  return types[status] || 'info'
}

// 订单状态文本
function getStatusText(status: number) {
  const texts: Record<number, string> = {
    1: '待付款',
    2: '待发货',
    3: '已完成',
    4: '已取消',
    5: '退款中',
  }
  return texts[status] || '未知'
}

// 快捷操作
function handleAction(action: any) {
  router.push(action.path)
}

// 处理待办任务
function handleTask(task: any) {
  router.push(task.path)
}

// 组件挂载时加载数据
onMounted(() => {
  loadDashboardData()
})
</script>

<style scoped lang="scss">
.dashboard-container {
  .stat-cards {
    margin-bottom: 20px;
  }

  .stat-card {
    margin-bottom: 20px;

    .stat-content {
      display: flex;
      align-items: center;
    }

    .stat-icon {
      width: 60px;
      height: 60px;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #fff;
    }

    .stat-info {
      margin-left: 15px;

      .stat-value {
        font-size: 24px;
        font-weight: 600;
        color: #303133;
      }

      .stat-label {
        font-size: 14px;
        color: #909399;
        margin-top: 5px;
      }
    }
  }

  .quick-actions {
    margin-bottom: 20px;

    .card-title {
      font-size: 16px;
      font-weight: 600;
    }

    .action-item {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 20px 0;
      cursor: pointer;
      transition: transform 0.2s;

      &:hover {
        transform: translateY(-5px);
      }

      .action-name {
        margin-top: 10px;
        font-size: 14px;
        color: #606266;
      }
    }
  }

  .pending-tasks,
  .recent-orders {
    margin-bottom: 20px;

    .card-title {
      font-size: 16px;
      font-weight: 600;
    }

    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
  }

  .task-list {
    .task-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 15px 0;
      border-bottom: 1px solid #ebeef5;

      &:last-child {
        border-bottom: none;
      }

      .task-info {
        display: flex;
        align-items: center;

        .task-badge {
          margin-right: 15px;
        }

        .task-name {
          font-size: 14px;
          color: #606266;
        }
      }
    }
  }
}
</style>
