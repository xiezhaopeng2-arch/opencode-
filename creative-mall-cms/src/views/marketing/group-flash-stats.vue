<template>
  <div class="page-container">
    <el-card class="mb-20">
      <el-form :inline="true" :model="searchForm">
        <el-form-item label="活动类型">
          <el-select v-model="searchForm.type" placeholder="全部" clearable>
            <el-option label="拼团活动" value="group-buy" />
            <el-option label="秒杀活动" value="flash-sale" />
            <el-option label="分销订单" value="distribution" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-row :gutter="20" class="mb-20">
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-label">拼团活动数</div>
          <div class="stat-value">{{ stats.groupBuyCount }}</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-label">秒杀活动数</div>
          <div class="stat-value">{{ stats.flashSaleCount }}</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-label">分销商数</div>
          <div class="stat-value">{{ stats.merchantCount }}</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-label">分销总佣金</div>
          <div class="stat-value">¥{{ stats.totalCommission.toFixed(2) }}</div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 拼团活动 -->
    <el-card class="mb-20" v-if="showGroupBuy">
      <template #header><span>拼团活动概览</span></template>
      <el-table :data="groupBuyActivities" v-loading="loading" border stripe>
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column prop="title" label="活动" min-width="150" />
        <el-table-column label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="(row.status === 'active' ? 'success' : row.status === 'draft' ? 'info' : undefined) as 'success' | 'info' | undefined">{{ row.status }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="成团人数" width="90" align="center">
          <template #default="{ row }">{{ row.groupSize }}人</template>
        </el-table-column>
        <el-table-column label="订单/成团" width="120" align="center">
          <template #default="{ row }">{{ row.orderCount }}单 / {{ row.groupCount }}团</template>
        </el-table-column>
        <el-table-column label="成功率" width="100" align="center">
          <template #default="{ row }">
            {{ row.groupSize > 0 && row.groupCount > 0 ? (row.successCount / (row.groupCount * row.groupSize) * 100).toFixed(0) : 0 }}%
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 秒杀活动 -->
    <el-card class="mb-20" v-if="showFlashSale">
      <template #header><span>秒杀活动概览</span></template>
      <el-table :data="flashSaleActivities" v-loading="loading" border stripe>
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column prop="title" label="活动" min-width="150" />
        <el-table-column label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="(row.status === 'active' ? 'success' : row.status === 'draft' ? 'info' : undefined) as 'success' | 'info' | undefined">{{ row.status }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="剩余库存" width="100" align="center">
          <template #default="{ row }">
            <span :class="row.stock <= 10 ? 'text-danger' : 'success'">{{ row.stock }}</span>
          </template>
        </el-table-column>
        <el-table-column label="秒杀价" width="100" align="right">
          <template #default="{ row }">¥{{ row.price }}</template>
        </el-table-column>
        <el-table-column label="有效期" width="210">
          <template #default="{ row }">
            {{ dayjs(row.startTime).format('MM-DD HH:mm') }} ~ {{ dayjs(row.endTime).format('MM-DD HH:mm') }}
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-empty v-if="!showGroupBuy && !showFlashSale && !searchForm.type" description="选择活动类型查看统计" />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import {
  getGroupBuyActivities, getFlashSaleActivities,
  getDistributionMerchants, getDistributionOrders,
  type GroupBuyActivity, type FlashSaleActivity,
} from '@/api'
import dayjs from 'dayjs'

const loading = ref(false)
const searchForm = reactive({ type: '' })

const stats = reactive({ groupBuyCount: 0, flashSaleCount: 0, merchantCount: 0, totalCommission: 0 })
const groupBuyActivities = ref<GroupBuyActivity[]>([])
const flashSaleActivities = ref<FlashSaleActivity[]>([])

const showGroupBuy = computed(() => !searchForm.type || searchForm.type === 'group-buy')
const showFlashSale = computed(() => !searchForm.type || searchForm.type === 'flash-sale')

async function fetchData() {
  loading.value = true
  try {
    if (showGroupBuy.value) {
      const res = await getGroupBuyActivities({ page: 1, pageSize: 100 })
      groupBuyActivities.value = res.list
      stats.groupBuyCount = res.pagination.total
    }
    if (showFlashSale.value) {
      const res = await getFlashSaleActivities({ page: 1, pageSize: 100 })
      flashSaleActivities.value = res.list
      stats.flashSaleCount = res.pagination.total
    }
    // 分销统计
    const [merchants, orders] = await Promise.all([
      getDistributionMerchants({ page: 1, pageSize: 1 }),
      getDistributionOrders({ page: 1, pageSize: 1 }),
    ])
    stats.merchantCount = merchants.pagination.total
    stats.totalCommission = (orders as any).totalCommission || 0
  } catch (e: any) { ElMessage.error(e.message || '获取数据失败') }
  finally { loading.value = false }
}

function handleSearch() { fetchData() }
function handleReset() { searchForm.type = ''; fetchData() }

onMounted(() => fetchData())
</script>

<style scoped>
.page-container { padding: 20px; }
.mb-20 { margin-bottom: 20px; }
.stat-card { text-align: center; }
.stat-label { font-size: 14px; color: #909399; margin-bottom: 8px; }
.stat-value { font-size: 28px; font-weight: bold; color: #303133; }
.text-danger { color: #f56c6c; font-weight: bold; }
</style>
