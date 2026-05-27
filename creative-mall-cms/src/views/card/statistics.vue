<template>
  <div class="page-container">
    <!-- 统计卡片 -->
    <el-row :gutter="20" class="mb-20">
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-value primary">{{ stats.totalCards }}</div>
          <div class="stat-label">总卡券数</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-value success">{{ stats.activeCards }}</div>
          <div class="stat-label">正常卡券</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-value warning">{{ stats.frozenCards }}</div>
          <div class="stat-label">已冻结</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-value info">{{ stats.expiredCards }}</div>
          <div class="stat-label">已过期</div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 绑定统计 -->
    <el-row :gutter="20" class="mb-20">
      <el-col :span="12">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-value primary">{{ stats.boundCards }}</div>
          <div class="stat-label">已绑定卡券</div>
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-value info">{{ stats.unboundCards }}</div>
          <div class="stat-label">未绑定卡券</div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 余额统计 -->
    <el-row :gutter="20" class="mb-20">
      <el-col :span="12">
        <el-card shadow="hover">
          <template #header><span>总储值余额</span></template>
          <div class="big-number">¥{{ formatNumber(stats.totalBalance) }}</div>
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card shadow="hover">
          <template #header><span>卡券绑定率</span></template>
          <div class="big-number">{{ bindRate }}%</div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 分布概览表格 -->
    <el-card>
      <template #header><span>卡券概况</span></template>
      <el-descriptions :column="3" border>
        <el-descriptions-item label="总卡券数">{{ stats.totalCards }}</el-descriptions-item>
        <el-descriptions-item label="正常卡券">
          <el-tag type="success">{{ stats.activeCards }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="已冻结卡券">
          <el-tag type="warning">{{ stats.frozenCards }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="已过期卡券">
          <el-tag type="info">{{ stats.expiredCards }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="已绑定">{{ stats.boundCards }}</el-descriptions-item>
        <el-descriptions-item label="未绑定">{{ stats.unboundCards }}</el-descriptions-item>
      </el-descriptions>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getCardStats, CardStats } from '@/api/modules/card'

const loading = ref(false)
const stats = ref<CardStats>({
  totalCards: 0,
  activeCards: 0,
  frozenCards: 0,
  expiredCards: 0,
  boundCards: 0,
  unboundCards: 0,
  totalBalance: 0,
})

const bindRate = computed(() => {
  if (stats.value.totalCards === 0) return 0
  return ((stats.value.boundCards / stats.value.totalCards) * 100).toFixed(1)
})

const formatNumber = (num: number) => Number(num).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const fetchStats = async () => {
  try {
    loading.value = true
    const data = await getCardStats()
    stats.value = data
  } catch (_e) {
    ElMessage.error('获取统计数据失败')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchStats()
})
</script>

<style scoped>
.page-container { padding: 20px; }
.mb-20 { margin-bottom: 20px; }

.stat-card {
  text-align: center;
  cursor: pointer;
}

.stat-value {
  font-size: 36px;
  font-weight: bold;
  margin-bottom: 8px;

  &.primary { color: #409eff; }
  &.success { color: #67c23a; }
  &.warning { color: #e6a23c; }
  &.danger { color: #f56c6c; }
  &.info { color: #909399; }
}

.stat-label {
  font-size: 14px;
  color: #909399;
}

.big-number {
  font-size: 42px;
  font-weight: bold;
  color: #e54d42;
  text-align: center;
}
</style>
