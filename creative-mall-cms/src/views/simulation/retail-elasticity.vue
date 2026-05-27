<template>
  <div class="retail-elasticity">
    <el-page-header @back="router.push('/retail-analysis')" content="零售分析 - 品类弹性配置" class="page-header" />

    <el-card shadow="never" class="info-card">
      <el-alert type="info" :closable="false" show-icon>
        <template #title>
          <span>品类弹性系数说明</span>
        </template>
        <template #default>
          <p style="margin: 0; line-height: 1.6;">
            价格需求弹性系数衡量用户对价格变化的敏感程度。<b>负值越大（如 -1.8）</b>表示用户对价格越敏感，降价能显著带动销量；
            <b>负值越小（如 -0.5）</b>表示用户对价格越不敏感（类似奢侈品），适合维持高价策略。
          </p>
          <p style="margin: 8px 0 0; line-height: 1.6;">
            系统会根据真实订单数据自动计算品类弹性（calculatedElasticity），若无历史价格变动数据则使用默认值（defaultElasticity）兜底。
            置信因子（confidenceFactor）决定计算值对最终结果的权重占比。
          </p>
        </template>
      </el-alert>
    </el-card>

    <el-card shadow="never" class="table-card">
      <template #header>
        <div class="card-header">
          <span class="card-title">品类弹性系数</span>
          <div class="header-actions">
            <el-button type="primary" size="small" @click="handleInit" :loading="initLoading">
              重新计算弹性
            </el-button>
          </div>
        </div>
      </template>

      <el-table :data="categories" size="small" border stripe>
        <el-table-column prop="categoryName" label="品类名称" min-width="140" />
        <el-table-column prop="defaultElasticity" label="默认弹性" width="100">
          <template #default="{ row }">{{ row.defaultElasticity?.toFixed(2) }}</template>
        </el-table-column>
        <el-table-column prop="calculatedElasticity" label="计算弹性" width="100">
          <template #default="{ row }">
            <span v-if="row.calculatedElasticity !== null">{{ row.calculatedElasticity?.toFixed(2) }}</span>
            <span v-else class="text-muted">-</span>
          </template>
        </el-table-column>
        <el-table-column prop="confidenceFactor" label="置信因子" width="100">
          <template #default="{ row }">{{ row.confidenceFactor?.toFixed(2) }}</template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getAllCategoryElasticities, runElasticityCalculate, type CategoryElasticity } from '@/api/modules/retail'
import { ElMessage } from 'element-plus'

const router = useRouter()
const categories = ref<CategoryElasticity[]>([])
const initLoading = ref(false)

async function loadCategories() {
  try {
    const data = await getAllCategoryElasticities()
    categories.value = data
  } catch (e: any) {
    ElMessage.error('加载品类配置失败：' + (e.message || '未知错误'))
  }
}

async function handleInit() {
  initLoading.value = true
  try {
    await runElasticityCalculate('default-baseline')
    ElMessage.success('弹性系数重新计算完成')
    await loadCategories()
  } catch (e: any) {
    ElMessage.error('计算失败：' + (e.message || '未知错误'))
  } finally {
    initLoading.value = false
  }
}

onMounted(() => {
  loadCategories()
})
</script>

<style scoped lang="scss">
.retail-elasticity {
  .page-header {
    margin-bottom: 20px;
  }

  .info-card {
    margin-bottom: 16px;
  }

  .table-card {
    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .header-actions {
      display: flex;
      gap: 8px;
    }
  }

  .text-muted {
    color: #909399;
  }
}
</style>
