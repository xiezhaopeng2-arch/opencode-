<template>
  <div class="page-container">
    <!-- 搜索表单 -->
    <el-form :inline="true" :model="searchForm" class="search-form">
      <el-form-item label="用户昵称">
        <el-input v-model="searchForm.nickname" placeholder="请输入用户昵称" clearable />
      </el-form-item>
      <el-form-item label="手机号">
        <el-input v-model="searchForm.phone" placeholder="请输入手机号" clearable />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="handleSearch">搜索</el-button>
        <el-button @click="handleReset">重置</el-button>
      </el-form-item>
    </el-form>

    <!-- 数据表格 -->
    <el-table :data="tableData" v-loading="loading" border stripe>
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="avatar" label="头像" width="80">
        <template #default="{ row }">
          <el-avatar :size="40" :src="row.avatar">
            <el-icon><User /></el-icon>
          </el-avatar>
        </template>
      </el-table-column>
      <el-table-column prop="nickname" label="昵称" width="150" />
      <el-table-column prop="phone" label="手机号" width="130" />
      <el-table-column prop="orderCount" label="订单数" width="100" />
      <el-table-column prop="totalAmount" label="消费金额" width="120">
        <template #default="{ row }">
          ¥{{ row.totalAmount }}
        </template>
      </el-table-column>
      <el-table-column prop="points" label="积分" width="100" />
      <el-table-column prop="createdAt" label="注册时间" width="180" />
      <el-table-column label="操作" width="150" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" link @click="handleDetail(row)">详情</el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 分页 -->
    <div class="pagination-wrapper mt-20">
      <el-pagination
        v-model:current-page="pagination.page"
        v-model:page-size="pagination.pageSize"
        :page-sizes="[10, 20, 50, 100]"
        :total="pagination.total"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'

const loading = ref(false)
const searchForm = reactive({
  nickname: '',
  phone: '',
})

const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0,
})

const tableData = ref([
  { id: 1, avatar: '', nickname: '张三', phone: '138****8000', orderCount: 12, totalAmount: '1,280.00', points: 560, createdAt: '2024-01-15 10:30:00' },
  { id: 2, avatar: '', nickname: '李四', phone: '139****9000', orderCount: 8, totalAmount: '890.00', points: 320, createdAt: '2024-02-20 14:20:00' },
  { id: 3, avatar: '', nickname: '王五', phone: '137****7000', orderCount: 5, totalAmount: '456.00', points: 180, createdAt: '2024-03-01 09:15:00' },
])

function handleSearch() {
  pagination.page = 1
  fetchData()
}

function handleReset() {
  searchForm.nickname = ''
  searchForm.phone = ''
  handleSearch()
}

function handleDetail(row: any) {
  console.log('查看用户详情:', row)
}

function handleSizeChange(size: number) {
  pagination.pageSize = size
  fetchData()
}

function handleCurrentChange(page: number) {
  pagination.page = page
  fetchData()
}

async function fetchData() {
  loading.value = true
  try {
    await new Promise((resolve) => setTimeout(resolve, 500))
    pagination.total = 3
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchData()
})
</script>

<style scoped lang="scss">
.search-form {
  margin-bottom: 20px;
}

.pagination-wrapper {
  display: flex;
  justify-content: flex-end;
}
</style>
