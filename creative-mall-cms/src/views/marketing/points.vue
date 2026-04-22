<template>
  <div class="page-container">
    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <span>积分规则设置</span>
        </div>
      </template>
      
      <el-form :model="form" label-width="150px" style="max-width: 600px">
        <el-form-item label="消费积分比例">
          <el-input-number v-model="form.consumeRate" :min="0" />
          <span class="ml-10">元 = 1积分</span>
        </el-form-item>
        
        <el-form-item label="单笔订单积分上限">
          <el-input-number v-model="form.maxPointsPerOrder" :min="0" />
        </el-form-item>
        
        <el-form-item>
          <el-button type="primary" @click="handleSave">保存设置</el-button>
          <el-text type="info" class="ml-10">V1阶段规则硬编码在代码中，此处为展示</el-text>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="never" class="mt-20">
      <template #header>
        <div class="card-header">
          <span>积分明细</span>
          <el-select v-model="filterType" placeholder="筛选类型" clearable style="width: 150px" @change="handleFilterChange">
            <el-option label="全部" value="" />
            <el-option label="订单奖励" value="order" />
            <el-option label="签到" value="signin" />
            <el-option label="兑换" value="exchange" />
            <el-option label="退款" value="refund" />
          </el-select>
        </div>
      </template>
      
      <el-table :data="pointsLog" border v-loading="loading">
        <el-table-column prop="userId" label="用户ID" width="100" />
        <el-table-column prop="userNickname" label="用户" width="120" />
        <el-table-column prop="type" label="类型" width="100">
          <template #default="{ row }">
            <el-tag :type="row.type === 1 ? 'success' : 'danger'">
              {{ row.type === 1 ? '收入' : '支出' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="points" label="积分" width="100">
          <template #default="{ row }">
            {{ row.type === 1 ? '+' : '-' }}{{ row.points }}
          </template>
        </el-table-column>
        <el-table-column prop="changeType" label="来源" width="100">
          <template #default="{ row }">
            <el-tag size="small">{{ changeTypeText[row.changeType] || row.changeType }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="remark" label="备注" />
        <el-table-column prop="createdAt" label="时间" width="180">
          <template #default="{ row }">
            {{ formatTime(row.createdAt) }}
          </template>
        </el-table-column>
      </el-table>
      
      <el-pagination
        class="mt-20"
        layout="total, prev, pager, next"
        :total="total"
        :page-size="pageSize"
        :current-page="currentPage"
        @current-change="handlePageChange"
      />
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getPointsRecords, type PointsRecord } from '@/api/modules/marketing'

const form = reactive({
  consumeRate: 1,
  maxPointsPerOrder: 1000,
})

const pointsLog = ref<PointsRecord[]>([])
const loading = ref(false)
const total = ref(0)
const currentPage = ref(1)
const pageSize = 20
const filterType = ref('')

const changeTypeText: Record<string, string> = {
  order: '订单',
  signin: '签到',
  exchange: '兑换',
  refund: '退款',
}

async function loadPointsLog() {
  loading.value = true
  try {
    const params: any = {
      page: currentPage.value,
      pageSize,
    }
    if (filterType.value) {
      params.changeType = filterType.value
    }
    
    // V1阶段：后端暂无管理端积分API，使用用户端API
    // TODO: 实现管理端积分API后替换
    const res = await getPointsRecords(params)
    pointsLog.value = res.list
    total.value = res.pagination.total
  } catch (e: any) {
    ElMessage.error(e.message || '加载积分明细失败')
  } finally {
    loading.value = false
  }
}

function handlePageChange(page: number) {
  currentPage.value = page
  loadPointsLog()
}

function handleFilterChange() {
  currentPage.value = 1
  loadPointsLog()
}

async function handleSave() {
  ElMessage.info('V1阶段积分规则硬编码在代码中，修改需更新后端配置')
}

function formatTime(dateStr: string) {
  return new Date(dateStr).toLocaleString('zh-CN')
}

onMounted(() => {
  loadPointsLog()
})
</script>

<style scoped>
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.ml-10 {
  margin-left: 10px;
}
.mt-20 {
  margin-top: 20px;
}
</style>
