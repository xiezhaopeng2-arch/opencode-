<template>
  <div class="dashboard-container">
    <!-- 数据统计卡片 -->
    <el-row :gutter="20" class="stat-cards">
      <el-col :xs="24" :sm="12" :md="6">
        <el-card shadow="hover" class="stat-card clickable" @click="handleCardClick('orders')">
          <div class="stat-content">
            <div class="stat-icon" style="background-color: #409eff">
              <el-icon size="28"><ShoppingCart /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats.orderCount }}</div>
              <div class="stat-label">今日订单</div>
              <div class="stat-trend" :class="getTrendClass(stats.orderTrend)">
                <span v-if="stats.orderTrend > 0">↑ +{{ stats.orderTrend.toFixed(1) }}%</span>
                <span v-else-if="stats.orderTrend < 0">↓ {{ stats.orderTrend.toFixed(1) }}%</span>
                <span v-else>— 0%</span>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12" :md="6">
        <el-card shadow="hover" class="stat-card clickable" @click="handleCardClick('sales')">
          <div class="stat-content">
            <div class="stat-icon" style="background-color: #67c23a">
              <el-icon size="28"><Money /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">¥{{ stats.salesAmount }}</div>
              <div class="stat-label">今日销售额</div>
              <div class="stat-trend" :class="getTrendClass(stats.salesTrend)">
                <span v-if="stats.salesTrend > 0">↑ +{{ stats.salesTrend.toFixed(1) }}%</span>
                <span v-else-if="stats.salesTrend < 0">↓ {{ stats.salesTrend.toFixed(1) }}%</span>
                <span v-else>— 0%</span>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12" :md="6">
        <el-card shadow="hover" class="stat-card clickable">
          <div class="stat-content">
            <div class="stat-icon" style="background-color: #e6a23c">
              <el-icon size="28"><TrendCharts /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats.grossMargin }}%</div>
              <div class="stat-label">今日毛利率</div>
              <div class="stat-trend" :class="getTrendClass(stats.grossMarginTrend)">
                <span v-if="stats.grossMarginTrend > 0">↑ +{{ stats.grossMarginTrend.toFixed(1) }}%</span>
                <span v-else-if="stats.grossMarginTrend < 0">↓ {{ stats.grossMarginTrend.toFixed(1) }}%</span>
                <span v-else>— 0%</span>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12" :md="6">
        <el-card shadow="hover" class="stat-card clickable" @click="handleCardClick('users')">
          <div class="stat-content">
            <div class="stat-icon" style="background-color: #f56c6c">
              <el-icon size="28"><User /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats.newUsers }}</div>
              <div class="stat-label">新增用户</div>
              <div class="stat-trend" :class="getTrendClass(stats.userTrend)">
                <span v-if="stats.userTrend > 0">↑ +{{ stats.userTrend.toFixed(1) }}%</span>
                <span v-else-if="stats.userTrend < 0">↓ {{ stats.userTrend.toFixed(1) }}%</span>
                <span v-else>— 0%</span>
              </div>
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
                ¥{{ row.amount.toFixed(2) }}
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
import { TrendCharts } from '@element-plus/icons-vue'

const router = useRouter()

// 统计数据
const stats = reactive({
  orderCount: 0,
  salesAmount: '0.00',
  newUsers: 0,
  productCount: 0,
  grossMargin: 0,
  grossMarginTrend: 0,
  orderTrend: 0,
  salesTrend: 0,
  userTrend: 0,
})

// 加载状态
const loading = ref(false)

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
    stats.grossMargin = data.today.grossMargin ?? 0

    // 更新趋势数据
    stats.orderTrend = data.trends.orderTrend
    stats.salesTrend = data.trends.salesTrend
    stats.userTrend = data.trends.userTrend
    stats.grossMarginTrend = data.trends.grossMarginTrend ?? 0
    
    // 更新待处理事项
    if (data.pendingTasks) {
      pendingTasks.value[0].count = data.pendingTasks.pendingPay
      pendingTasks.value[1].count = data.pendingTasks.pendingShip
      pendingTasks.value[2].count = data.pendingTasks.refunding
      pendingTasks.value[3].count = data.pendingTasks.lowStock
    }
    
    // 更新最近订单
    if (data.recentOrders) {
      recentOrders.value = data.recentOrders
    }
  } catch (error) {
    console.error('加载Dashboard数据失败:', error)
    ElMessage.error('加载Dashboard数据失败')
  } finally {
    loading.value = false
  }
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
const pendingTasks = ref([
  { id: 1, name: '待付款订单', count: 0, icon: 'Wallet', path: '/order/list?status=1' },
  { id: 2, name: '待发货订单', count: 0, icon: 'Box', path: '/order/list?status=2' },
  { id: 3, name: '待处理退款', count: 0, icon: 'RefreshLeft', path: '/order/list?status=6' },
  { id: 4, name: '库存预警', count: 0, icon: 'Warning', path: '/product/list' },
])

// 最近订单
const recentOrders = ref<Array<{ orderNo: string; buyer: string; amount: number; status: number }>>([])

// 订单状态类型（与订单列表页保持一致）
function getStatusType(status: number): 'primary' | 'success' | 'warning' | 'info' | 'danger' {
  const types: Record<number, 'primary' | 'success' | 'warning' | 'info' | 'danger'> = {
    1: 'warning',
    2: 'primary',
    3: 'info',
    4: 'success',
    5: 'info',
    6: 'warning',
    7: 'info',
  }
  return types[status] || 'info'
}

// 订单状态文本（与订单列表页保持一致）
function getStatusText(status: number) {
  const texts: Record<number, string> = {
    1: '待付款',
    2: '待发货',
    3: '待收货',
    4: '已完成',
    5: '已取消',
    6: '退款中',
    7: '已退款',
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

// 统计卡片点击跳转
function handleCardClick(cardType: string) {
  const routes: Record<string, string> = {
    orders: '/order/list?date=today',
    sales: '/sales/detail',
    users: '/user/list?date=today',
    products: '/product/list?status=on_sale',
  }
  if (routes[cardType]) {
    router.push(routes[cardType])
  }
}

// 趋势颜色
function getTrendClass(value: number): string {
  if (value > 0) return 'trend-up'
  if (value < 0) return 'trend-down'
  return 'trend-flat'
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

    &.clickable {
      cursor: pointer;
      transition: transform 0.2s, box-shadow 0.2s;

      &:hover {
        transform: translateY(-2px);
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
      }
    }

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

      .stat-trend {
        font-size: 12px;
        margin-top: 4px;

        &.trend-up {
          color: #67c23a;
        }

        &.trend-down {
          color: #f56c6c;
        }

        &.trend-flat {
          color: #909399;
        }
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
