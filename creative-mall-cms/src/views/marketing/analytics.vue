<template>
  <div class="page-container">
    <!-- 营销概览卡片 -->
    <el-row :gutter="20" class="overview-cards">
      <el-col :span="6">
        <el-card shadow="hover">
          <div class="card-content">
            <div class="card-title">今日订单</div>
            <div class="card-value">{{ overview.today.orders }}</div>
            <div class="card-growth" :class="overview.growth.orders >= 0 ? 'positive' : 'negative'">
              {{ overview.growth.orders >= 0 ? '+' : '' }}{{ overview.growth.orders }}%
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover">
          <div class="card-content">
            <div class="card-title">今日用户</div>
            <div class="card-value">{{ overview.today.users }}</div>
            <div class="card-growth" :class="overview.growth.users >= 0 ? 'positive' : 'negative'">
              {{ overview.growth.users >= 0 ? '+' : '' }}{{ overview.growth.users }}%
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover">
          <div class="card-content">
            <div class="card-title">今日收入</div>
            <div class="card-value">¥{{ overview.today.revenue }}</div>
            <div class="card-growth" :class="overview.growth.revenue >= 0 ? 'positive' : 'negative'">
              {{ overview.growth.revenue >= 0 ? '+' : '' }}{{ overview.growth.revenue }}%
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover">
          <div class="card-content">
            <div class="card-title">优惠券使用率</div>
            <div class="card-value">{{ overview.marketing.couponUsageRate }}%</div>
            <div class="card-subtitle">共{{ overview.marketing.totalCoupons }}张</div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 分析选项卡 -->
    <el-tabs v-model="activeTab" class="analysis-tabs">
      <el-tab-pane label="优惠券分析" name="coupon">
        <div class="analysis-content">
          <div class="chart-container">
            <div class="chart-title">优惠券使用趋势</div>
            <div class="chart-placeholder">图表区域 - 优惠券使用趋势</div>
          </div>
          
          <div class="table-container">
            <div class="table-title">热门优惠券TOP10</div>
            <el-table :data="couponAnalytics.topCoupons" border>
              <el-table-column prop="id" label="ID" width="80" />
              <el-table-column prop="name" label="优惠券名称" />
              <el-table-column prop="discountType" label="优惠类型" width="120">
                <template #default="{ row }">
                  {{ row.discountType === 'fixed' ? '满减' : '折扣' }}
                </template>
              </el-table-column>
              <el-table-column prop="usageCount" label="使用次数" width="120" />
            </el-table>
          </div>
        </div>
      </el-tab-pane>
      
      <el-tab-pane label="积分分析" name="points">
        <div class="analysis-content">
          <div class="chart-container">
            <div class="chart-title">积分收支趋势</div>
            <div class="chart-placeholder">图表区域 - 积分收支趋势</div>
          </div>
          
          <el-row :gutter="20">
            <el-col :span="12">
              <div class="table-container">
                <div class="table-title">积分来源分布</div>
                <el-table :data="pointsAnalytics.sourceDistribution" border>
                  <el-table-column prop="changeType" label="来源类型" width="120" />
                  <el-table-column prop="_sum.points" label="总积分" width="120" />
                  <el-table-column prop="_count" label="次数" width="120" />
                </el-table>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="table-container">
                <div class="table-title">积分等级分布</div>
                <el-table :data="pointsAnalytics.levelDistribution" border>
                  <el-table-column prop="level" label="等级" width="120" />
                  <el-table-column prop="_count" label="用户数" width="120" />
                </el-table>
              </div>
            </el-col>
          </el-row>
        </div>
      </el-tab-pane>
      
      <el-tab-pane label="活动分析" name="promotion">
        <div class="analysis-content">
          <div class="chart-container">
            <div class="chart-title">活动效果统计</div>
            <div class="chart-placeholder">图表区域 - 活动效果统计</div>
          </div>
          
          <div class="table-container">
            <div class="table-title">活动列表</div>
            <el-table :data="promotionAnalytics.promotionStats" border>
              <el-table-column prop="id" label="ID" width="80" />
              <el-table-column prop="name" label="活动名称" />
              <el-table-column prop="type" label="活动类型" width="120">
                <template #default="{ row }">
                  {{ row.type === 'discount' ? '折扣' : '满减' }}
                </template>
              </el-table-column>
              <el-table-column prop="status" label="状态" width="120">
                <template #default="{ row }">
                  <el-tag :type="row.status === 'active' ? 'success' : 'warning'">
                    {{ row.status === 'active' ? '进行中' : row.status === 'draft' ? '草稿' : '已结束' }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="_count.products" label="商品数" width="120" />
            </el-table>
          </div>
        </div>
      </el-tab-pane>
      
      <el-tab-pane label="用户画像" name="user">
        <div class="analysis-content">
          <el-row :gutter="20">
            <el-col :span="12">
              <div class="table-container">
                <div class="table-title">用户消费等级分布</div>
                <el-table :data="userProfileAnalytics.consumptionLevels" border>
                  <el-table-column prop="level" label="消费等级" />
                  <el-table-column prop="count" label="用户数" width="120" />
                </el-table>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="table-container">
                <div class="table-title">用户活跃度分布</div>
                <el-table :data="userProfileAnalytics.activityLevels" border>
                  <el-table-column prop="level" label="活跃度" />
                  <el-table-column prop="count" label="用户数" width="120" />
                </el-table>
              </div>
            </el-col>
          </el-row>
          
          <el-row :gutter="20" class="mt-20">
            <el-col :span="12">
              <div class="table-container">
                <div class="table-title">用户积分等级分布</div>
                <el-table :data="userProfileAnalytics.pointsLevels" border>
                  <el-table-column prop="level" label="积分等级" width="120" />
                  <el-table-column prop="_count" label="用户数" width="120" />
                </el-table>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="table-container">
                <div class="table-title">用户优惠券使用情况</div>
                <el-table :data="userProfileAnalytics.couponUsage" border>
                  <el-table-column prop="level" label="使用情况" />
                  <el-table-column prop="count" label="用户数" width="120" />
                </el-table>
              </div>
            </el-col>
          </el-row>
        </div>
      </el-tab-pane>
    </el-tabs>

    <!-- 数据导出 -->
    <div class="export-section">
      <el-button type="primary" @click="handleExport('coupon')">导出优惠券数据</el-button>
      <el-button type="success" @click="handleExport('points')">导出积分数据</el-button>
      <el-button type="warning" @click="handleExport('promotion')">导出活动数据</el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import {
  getMarketingOverview,
  getCouponAnalytics,
  getPointsAnalytics,
  getPromotionAnalytics,
  getUserProfileAnalytics,
  exportMarketingData
} from '@/api/modules/marketing'

const loading = ref(false)
const activeTab = ref('coupon')

// 营销概览数据
const overview = reactive({
  today: {
    orders: 0,
    users: 0,
    revenue: 0
  },
  yesterday: {
    orders: 0,
    users: 0,
    revenue: 0
  },
  growth: {
    orders: 0,
    users: 0,
    revenue: 0
  },
  marketing: {
    totalCoupons: 0,
    usedCoupons: 0,
    couponUsageRate: 0,
    totalPoints: 0,
    activePromotions: 0
  }
})

// 优惠券分析数据
const couponAnalytics = reactive({
  dailyUsage: [],
  typeDistribution: [],
  topCoupons: []
})

// 积分分析数据
const pointsAnalytics = reactive({
  dailyTrend: [],
  sourceDistribution: [],
  expenseDistribution: [],
  levelDistribution: [],
  pointsStats: {
    totalPoints: 0,
    availablePoints: 0,
    avgPoints: 0,
    userCount: 0
  }
})

// 活动分析数据
const promotionAnalytics = reactive({
  promotionStats: [],
  typeDistribution: [],
  statusDistribution: [],
  promotionProductSales: []
})

// 用户画像分析数据
const userProfileAnalytics = reactive({
  consumptionLevels: [],
  activityLevels: [],
  pointsLevels: [],
  couponUsage: [],
  registrationTrend: []
})

// 加载营销概览数据
const loadOverview = async () => {
  try {
    const res = await getMarketingOverview()
    if (res.success) {
      Object.assign(overview, res.data)
    }
  } catch (error) {
    console.error('加载营销概览失败:', error)
  }
}

// 加载优惠券分析数据
const loadCouponAnalytics = async () => {
  try {
    const res = await getCouponAnalytics()
    if (res.success) {
      Object.assign(couponAnalytics, res.data)
    }
  } catch (error) {
    console.error('加载优惠券分析失败:', error)
  }
}

// 加载积分分析数据
const loadPointsAnalytics = async () => {
  try {
    const res = await getPointsAnalytics()
    if (res.success) {
      Object.assign(pointsAnalytics, res.data)
    }
  } catch (error) {
    console.error('加载积分分析失败:', error)
  }
}

// 加载活动分析数据
const loadPromotionAnalytics = async () => {
  try {
    const res = await getPromotionAnalytics()
    if (res.success) {
      Object.assign(promotionAnalytics, res.data)
    }
  } catch (error) {
    console.error('加载活动分析失败:', error)
  }
}

// 加载用户画像分析数据
const loadUserProfileAnalytics = async () => {
  try {
    const res = await getUserProfileAnalytics()
    if (res.success) {
      Object.assign(userProfileAnalytics, res.data)
    }
  } catch (error) {
    console.error('加载用户画像分析失败:', error)
  }
}

// 导出数据
const handleExport = async (type: string) => {
  loading.value = true
  try {
    const res = await exportMarketingData({ type })
    if (res.success) {
      // 这里可以处理导出的数据，比如下载为文件
      ElMessage.success('数据导出成功')
      console.log('导出数据:', res.data)
    } else {
      ElMessage.error(res.message || '导出失败')
    }
  } catch (error) {
    console.error('导出数据失败:', error)
    ElMessage.error('导出数据失败')
  } finally {
    loading.value = false
  }
}

// 初始化
onMounted(() => {
  loadOverview()
  loadCouponAnalytics()
  loadPointsAnalytics()
  loadPromotionAnalytics()
  loadUserProfileAnalytics()
})
</script>

<style scoped>
.overview-cards {
  margin-bottom: 20px;
}

.card-content {
  text-align: center;
}

.card-title {
  font-size: 14px;
  color: #666;
  margin-bottom: 10px;
}

.card-value {
  font-size: 24px;
  font-weight: bold;
  color: #333;
  margin-bottom: 5px;
}

.card-growth {
  font-size: 12px;
}

.card-growth.positive {
  color: #67c23a;
}

.card-growth.negative {
  color: #f56c6c;
}

.card-subtitle {
  font-size: 12px;
  color: #999;
}

.analysis-tabs {
  margin-bottom: 20px;
}

.analysis-content {
  padding: 20px 0;
}

.chart-container {
  margin-bottom: 20px;
}

.chart-title {
  font-size: 16px;
  font-weight: bold;
  margin-bottom: 10px;
}

.chart-placeholder {
  height: 300px;
  background-color: #f5f7fa;
  border: 1px dashed #dcdfe6;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #909399;
}

.table-container {
  margin-bottom: 20px;
}

.table-title {
  font-size: 16px;
  font-weight: bold;
  margin-bottom: 10px;
}

.export-section {
  margin-top: 20px;
  padding-top: 20px;
  border-top: 1px solid #ebeef5;
}

.mt-20 {
  margin-top: 20px;
}
</style>