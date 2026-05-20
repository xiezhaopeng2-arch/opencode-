<template>
  <div class="page-container">
    <!-- 统计卡片 -->
    <el-row :gutter="20" class="stats-row">
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-label">总消息数</div>
          <div class="stat-value">{{ statistics.total }}</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card stat-pending">
          <div class="stat-label">待回复</div>
          <div class="stat-value">{{ statistics.pending }}</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card stat-replied">
          <div class="stat-label">已回复</div>
          <div class="stat-value">{{ statistics.replied }}</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card stat-read">
          <div class="stat-label">已读</div>
          <div class="stat-value">{{ statistics.read }}</div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 搜索表单 -->
    <el-form :inline="true" :model="searchForm" class="search-form">
      <el-form-item label="关键词">
        <el-input v-model="searchForm.keyword" placeholder="消息内容或用户昵称" clearable />
      </el-form-item>
      <el-form-item label="状态">
        <el-select v-model="searchForm.status" placeholder="请选择状态" clearable>
          <el-option label="全部" :value="undefined" />
          <el-option label="待回复" value="pending" />
          <el-option label="已回复" value="replied" />
          <el-option label="已读" value="read" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="handleSearch">搜索</el-button>
        <el-button @click="handleReset">重置</el-button>
      </el-form-item>
    </el-form>

    <!-- 数据表格 -->
    <el-table :data="tableData" v-loading="loading" border stripe>
      <el-table-column prop="id" label="ID" width="70" />
      <el-table-column prop="user" label="用户" width="160">
        <template #default="{ row }">
          <div class="user-info">
            <el-avatar :size="28" :src="row.user?.avatar" />
            <span class="user-name">{{ row.user?.nickname || '用户' + row.userId }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="消息内容" min-width="250">
        <template #default="{ row }">
          <div class="message-content">
            <div class="content-row">
              <el-tag size="small" :type="row.type === 'image' ? 'warning' : 'info'" class="type-tag">
                {{ row.type === 'image' ? '图片' : '文本' }}
              </el-tag>
              <span v-if="row.type === 'text'" class="content-text">{{ row.content }}</span>
              <el-image
                v-else
                :src="row.content"
                :preview-src-list="[row.content]"
                style="width: 60px; height: 60px; border-radius: 4px;"
                fit="cover"
              />
            </div>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="回复内容" min-width="200">
        <template #default="{ row }">
          <div class="reply-content" v-if="row.replyContent">
            <span class="reply-text">{{ row.replyContent }}</span>
          </div>
          <span v-else class="no-reply">-</span>
        </template>
      </el-table-column>
      <el-table-column prop="status" label="状态" width="100">
        <template #default="{ row }">
          <el-tag :type="getStatusType(row.status)">
            {{ getStatusText(row.status) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="createdAt" label="创建时间" width="180">
        <template #default="{ row }">
          {{ formatTime(row.createdAt) }}
        </template>
      </el-table-column>
      <el-table-column label="操作" width="200" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" link @click="handleReply(row)">回复</el-button>
          <el-button
            v-if="row.status === 'pending'"
            type="success"
            link
            @click="handleMarkRead(row)"
          >
            标记已读
          </el-button>
          <el-button
            v-if="row.status === 'read'"
            type="info"
            link
            @click="handleMarkPending(row)"
          >
            标记待处理
          </el-button>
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

    <!-- 回复对话框 -->
    <el-dialog v-model="replyDialog.visible" title="回复消息" width="600px" :close-on-click-modal="false">
      <div class="reply-dialog-content">
        <div class="original-message">
          <div class="original-label">用户消息：</div>
          <div class="original-text">{{ replyDialog.message?.content }}</div>
        </div>
        <el-form :model="replyForm" label-width="80px" class="mt-20">
          <el-form-item label="回复内容">
            <el-input
              v-model="replyForm.content"
              type="textarea"
              :rows="4"
              placeholder="请输入回复内容..."
              maxlength="500"
              show-word-limit
            />
          </el-form-item>
        </el-form>
      </div>
      <template #footer>
        <el-button @click="replyDialog.visible = false">取消</el-button>
        <el-button type="primary" :loading="replying" @click="submitReply">确认回复</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  getCustomerServiceMessages,
  replyCustomerServiceMessage,
  updateMessageStatus,
  getCustomerServiceStatistics,
} from '@/api/modules/customer-service'
import type { CustomerServiceMessage, StatisticsResponse } from '@/api/modules/customer-service'

const loading = ref(false)
const replying = ref(false)

const searchForm = reactive({
  keyword: '',
  status: undefined as string | undefined,
})

const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0,
})

const statistics = reactive<StatisticsResponse>({
  total: 0,
  pending: 0,
  replied: 0,
  read: 0,
})

const tableData = ref<CustomerServiceMessage[]>([])

// 回复对话框
const replyDialog = reactive({
  visible: false,
  message: null as CustomerServiceMessage | null,
})

const replyForm = reactive({
  content: '',
})

// 获取统计数据
const fetchStatistics = async () => {
  try {
    const res = await getCustomerServiceStatistics()
    Object.assign(statistics, res)
  } catch (error) {
    console.error('获取统计数据失败:', error)
  }
}

// 获取列表数据
const fetchData = async () => {
  loading.value = true
  try {
    const params: any = {
      page: pagination.page,
      pageSize: pagination.pageSize,
    }

    if (searchForm.keyword) {
      params.keyword = searchForm.keyword
    }

    if (searchForm.status !== undefined) {
      params.status = searchForm.status
    }

    const res = await getCustomerServiceMessages(params) as any
    tableData.value = res.list
    pagination.total = res.pagination.total
  } catch (error) {
    console.error('获取消息列表失败:', error)
    ElMessage.error('获取消息列表失败')
  } finally {
    loading.value = false
  }
}

// 搜索
const handleSearch = () => {
  pagination.page = 1
  fetchData()
}

// 重置
const handleReset = () => {
  searchForm.keyword = ''
  searchForm.status = undefined
  pagination.page = 1
  fetchData()
}

// 分页
const handleSizeChange = () => {
  pagination.page = 1
  fetchData()
}

const handleCurrentChange = () => {
  fetchData()
}

// 回复
const handleReply = (row: CustomerServiceMessage) => {
  replyDialog.message = row
  replyForm.content = row.replyContent || ''
  replyDialog.visible = true
}

// 提交回复
const submitReply = async () => {
  if (!replyForm.content.trim()) {
    ElMessage.warning('请输入回复内容')
    return
  }

  if (!replyDialog.message) return

  replying.value = true
  try {
    await replyCustomerServiceMessage(replyDialog.message.id, replyForm.content)
    ElMessage.success('回复成功')
    replyDialog.visible = false
    replyDialog.message = null
    replyForm.content = ''
    fetchData()
    fetchStatistics()
  } catch (error) {
    console.error('回复失败:', error)
    ElMessage.error('回复失败')
  } finally {
    replying.value = false
  }
}

// 标记已读
const handleMarkRead = async (row: CustomerServiceMessage) => {
  try {
    await updateMessageStatus(row.id, 'read')
    ElMessage.success('已标记为已读')
    fetchData()
    fetchStatistics()
  } catch (error) {
    ElMessage.error('操作失败')
  }
}

// 标记待处理
const handleMarkPending = async (row: CustomerServiceMessage) => {
  try {
    await updateMessageStatus(row.id, 'pending')
    ElMessage.success('已标记为待处理')
    fetchData()
    fetchStatistics()
  } catch (error) {
    ElMessage.error('操作失败')
  }
}

// 状态映射
const getStatusType = (status: string): 'warning' | 'success' | 'info' => {
  switch (status) {
    case 'pending': return 'warning'
    case 'replied': return 'success'
    case 'read': return 'info'
    default: return 'info'
  }
}

const getStatusText = (status: string) => {
  switch (status) {
    case 'pending': return '待回复'
    case 'replied': return '已回复'
    case 'read': return '已读'
    default: return status
  }
}

// 格式化时间
const formatTime = (timeStr: string) => {
  if (!timeStr) return '-'
  const date = new Date(timeStr)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hour = String(date.getHours()).padStart(2, '0')
  const minute = String(date.getMinutes()).padStart(2, '0')
  const second = String(date.getSeconds()).padStart(2, '0')
  return `${year}-${month}-${day} ${hour}:${minute}:${second}`
}

onMounted(() => {
  fetchStatistics()
  fetchData()
})
</script>

<style lang="scss" scoped>
.page-container {
  padding: 20px;
}

.stats-row {
  margin-bottom: 20px;
}

.stat-card {
  text-align: center;
  cursor: pointer;
  transition: all 0.3s;

  &:hover {
    transform: translateY(-2px);
  }

  .stat-label {
    font-size: 14px;
    color: #909399;
    margin-bottom: 8px;
  }

  .stat-value {
    font-size: 28px;
    font-weight: bold;
    color: #303133;
  }

  &.stat-pending .stat-value {
    color: #e6a23c;
  }

  &.stat-replied .stat-value {
    color: #67c23a;
  }

  &.stat-read .stat-value {
    color: #909399;
  }
}

.search-form {
  margin-bottom: 20px;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 8px;

  .user-name {
    font-size: 13px;
    max-width: 100px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.message-content {
  .content-row {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .content-text {
    font-size: 14px;
    max-width: 300px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .type-tag {
    flex-shrink: 0;
  }
}

.reply-content {
  .reply-text {
    font-size: 14px;
    color: #67c23a;
    max-width: 250px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    display: inline-block;
  }
}

.no-reply {
  color: #c0c4cc;
}

.pagination-wrapper {
  display: flex;
  justify-content: flex-end;
}

.reply-dialog-content {
  .original-message {
    background: #f5f7fa;
    padding: 16px;
    border-radius: 8px;
    margin-bottom: 8px;

    .original-label {
      font-size: 12px;
      color: #909399;
      margin-bottom: 8px;
    }

    .original-text {
      font-size: 14px;
      color: #303133;
      line-height: 1.6;
      word-break: break-all;
    }
  }
}

.mt-20 {
  margin-top: 20px;
}
</style>
