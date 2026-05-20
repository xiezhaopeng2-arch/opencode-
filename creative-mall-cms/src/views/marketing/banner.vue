<template>
  <div class="page-container">
    <!-- 搜索表单 -->
    <el-card class="mb-20">
      <el-form :inline="true" :model="searchForm">
        <el-form-item label="标题">
          <el-input v-model="searchForm.title" placeholder="请输入轮播图标题" clearable />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="searchForm.status" placeholder="全部状态" clearable>
            <el-option label="启用" :value="1" />
            <el-option label="禁用" :value="0" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 操作按钮 -->
    <div class="table-actions mb-20">
      <el-button type="primary" @click="handleCreate">
        <el-icon><Plus /></el-icon>
        新增轮播图
      </el-button>
    </div>

    <!-- 数据表格 -->
    <el-card>
      <el-table :data="tableData" v-loading="loading" border stripe>
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column label="图片" width="120">
          <template #default="{ row }">
            <el-image
              :src="getImageUrl(row.image)"
              :preview-src-list="[getImageUrl(row.image)]"
              fit="cover"
              style="width: 80px; height: 45px; border-radius: 4px"
            />
          </template>
        </el-table-column>
        <el-table-column prop="title" label="标题" min-width="160" />
        <el-table-column label="链接类型" width="120">
          <template #default="{ row }">
            <el-tag v-if="row.linkType === 1" type="primary">商品</el-tag>
            <el-tag v-else-if="row.linkType === 2" type="success">分类</el-tag>
            <el-tag v-else-if="row.linkType === 3" type="warning">页面</el-tag>
            <el-tag v-else type="info">无链接</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="sort" label="排序" width="80" align="center" />
        <el-table-column label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'">
              {{ row.status === 1 ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="有效期" width="200">
          <template #default="{ row }">
            <template v-if="row.startTime || row.endTime">
              <span>{{ row.startTime ? dayjs(row.startTime).format('MM-DD HH:mm') : '不限' }}</span>
              <span class="mx-5">~</span>
              <span>{{ row.endTime ? dayjs(row.endTime).format('MM-DD HH:mm') : '不限' }}</span>
            </template>
            <span v-else class="text-muted">永久有效</span>
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="创建时间" width="170">
          <template #default="{ row }">
            {{ dayjs(row.createdAt).format('YYYY-MM-DD HH:mm') }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="handleEdit(row)">编辑</el-button>
            <el-button
              :type="row.status === 1 ? 'warning' : 'success'"
              link
              @click="handleToggleStatus(row)"
            >
              {{ row.status === 1 ? '禁用' : '启用' }}
            </el-button>
            <el-button type="danger" link @click="handleDelete(row)">删除</el-button>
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
          @current-change="handlePageChange"
        />
      </div>
    </el-card>

    <!-- 新增/编辑对话框 -->
    <el-dialog
      v-model="formVisible"
      :title="isEdit ? '编辑轮播图' : '新增轮播图'"
      width="600px"
      destroy-on-close
    >
      <el-form ref="formRef" :model="form" :rules="formRules" label-width="80px">
        <el-form-item label="标题" prop="title">
          <el-input v-model="form.title" placeholder="请输入轮播图标题" maxlength="30" show-word-limit />
        </el-form-item>
        <el-form-item label="图片" prop="image">
          <div class="image-upload">
            <el-input v-model="form.image" placeholder="图片URL地址" />
            <el-upload
              class="image-uploader"
              :show-file-list="false"
              :auto-upload="false"
              :on-change="handleImageChange"
              accept="image/*"
            >
              <el-button type="primary" plain :loading="imageUploading">
                本地上传
              </el-button>
            </el-upload>
          </div>
          <div v-if="form.image" class="image-preview mt-8">
            <el-image
              :src="getImageUrl(form.image)"
              fit="cover"
              style="width: 200px; height: 120px; border-radius: 4px"
            />
          </div>
        </el-form-item>
        <el-form-item label="跳转类型" prop="linkType">
          <el-select v-model="form.linkType" placeholder="请选择跳转类型">
            <el-option label="商品链接" :value="1" />
            <el-option label="分类链接" :value="2" />
            <el-option label="自定义页面" :value="3" />
            <el-option label="无链接" :value="0" />
          </el-select>
        </el-form-item>
        <el-form-item label="跳转值" prop="linkValue">
          <el-input
            v-model="form.linkValue"
            :placeholder="linkValuePlaceholder"
            :disabled="form.linkType === 0"
          />
        </el-form-item>
        <el-form-item label="排序" prop="sort">
          <el-input-number v-model="form.sort" :min="0" :max="9999" />
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="form.status">
            <el-radio :value="1">启用</el-radio>
            <el-radio :value="0">禁用</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="开始时间" prop="startTime">
          <el-date-picker
            v-model="form.startTime"
            type="datetime"
            placeholder="选择开始时间（可选）"
            value-format="YYYY-MM-DD HH:mm:ss"
            clearable
          />
        </el-form-item>
        <el-form-item label="结束时间" prop="endTime">
          <el-date-picker
            v-model="form.endTime"
            type="datetime"
            placeholder="选择结束时间（可选）"
            value-format="YYYY-MM-DD HH:mm:ss"
            clearable
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="formVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit" :loading="submitting">
          {{ isEdit ? '保存修改' : '确认创建' }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import {
  getBannerList,
  createBanner,
  updateBanner,
  deleteBanner,
  updateBannerStatus,
  type Banner,
} from '@/api'
import request from '@/api/request'
import dayjs from 'dayjs'

const loading = ref(false)
const tableData = ref<Banner[]>([])
const imageUploading = ref(false)

const searchForm = reactive({
  title: '',
  status: undefined as number | undefined,
})

const pagination = reactive({
  page: 1,
  pageSize: 20,
  total: 0,
})

// 表单相关
const formVisible = ref(false)
const isEdit = ref(false)
const submitting = ref(false)
const formRef = ref<FormInstance>()
const form = reactive({
  id: 0,
  title: '',
  image: '',
  linkType: 1 as number,
  linkValue: '' as string,
  sort: 0,
  status: 1,
  startTime: '' as string,
  endTime: '' as string,
})

const formRules: FormRules = {
  title: [{ required: true, message: '请输入标题', trigger: 'blur' }],
  image: [{ required: true, message: '请上传或输入图片地址', trigger: 'blur' }],
}

const linkValuePlaceholder = computed(() => {
  const map: Record<number, string> = {
    1: '请输入商品ID',
    2: '请输入分类ID',
    3: '请输入页面路径',
    0: '无需填写',
  }
  return map[form.linkType] || '请输入跳转值'
})

// 图片URL处理
function getImageUrl(url: string) {
  if (!url) return ''
  if (url.startsWith('http') || url.startsWith('/uploads')) return url
  return import.meta.env.VITE_API_BASE_URL ? `${import.meta.env.VITE_API_BASE_URL}${url}` : url
}

// 图片上传
async function handleImageChange(uploadFile: any) {
  const file = uploadFile.raw
  if (!file) return

  const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
  if (!allowedTypes.includes(file.type)) {
    ElMessage.error('只支持JPEG、PNG、GIF、WebP格式的图片')
    return
  }

  const maxSize = 5 * 1024 * 1024
  if (file.size > maxSize) {
    ElMessage.error('图片文件大小不能超过5MB')
    return
  }

  imageUploading.value = true
  try {
    const formData = new FormData()
    formData.append('file', file)
    const response = await request.post('/upload/product-images', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    if (response && response.url) {
      form.image = response.url
      ElMessage.success('图片上传成功')
    }
  } catch (e: any) {
    ElMessage.error(e.message || '图片上传失败')
  } finally {
    imageUploading.value = false
  }
}

// 获取数据
async function fetchData() {
  loading.value = true
  try {
    const res = await getBannerList({
      title: searchForm.title || undefined,
      status: searchForm.status,
      page: pagination.page,
      pageSize: pagination.pageSize,
    })
    tableData.value = res.list
    pagination.total = res.pagination.total
  } catch (e: any) {
    ElMessage.error(e.message || '获取数据失败')
  } finally {
    loading.value = false
  }
}

// 搜索
function handleSearch() {
  pagination.page = 1
  fetchData()
}

// 重置
function handleReset() {
  searchForm.title = ''
  searchForm.status = undefined
  handleSearch()
}

// 分页
function handleSizeChange(size: number) {
  pagination.pageSize = size
  pagination.page = 1
  fetchData()
}

function handlePageChange(page: number) {
  pagination.page = page
  fetchData()
}

// 新增
function handleCreate() {
  isEdit.value = false
  form.id = 0
  form.title = ''
  form.image = ''
  form.linkType = 1
  form.linkValue = ''
  form.sort = 0
  form.status = 1
  form.startTime = ''
  form.endTime = ''
  formVisible.value = true
}

// 编辑
function handleEdit(row: Banner) {
  isEdit.value = true
  form.id = row.id
  form.title = row.title
  form.image = row.image
  form.linkType = row.linkType
  form.linkValue = row.linkValue || ''
  form.sort = row.sort
  form.status = row.status
  form.startTime = row.startTime || ''
  form.endTime = row.endTime || ''
  formVisible.value = true
}

// 提交表单
async function handleSubmit() {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  submitting.value = true
  try {
    const data = {
      title: form.title.trim(),
      image: form.image,
      linkType: form.linkType,
      linkValue: form.linkType === 0 ? null : form.linkValue || null,
      sort: form.sort,
      status: form.status,
      startTime: form.startTime || undefined,
      endTime: form.endTime || undefined,
    }
    if (isEdit.value) {
      await updateBanner(form.id, data)
      ElMessage.success('轮播图更新成功')
    } else {
      await createBanner(data)
      ElMessage.success('轮播图创建成功')
    }
    formVisible.value = false
    await fetchData()
  } catch (e: any) {
    ElMessage.error(e.message || '操作失败')
  } finally {
    submitting.value = false
  }
}

// 切换状态
async function handleToggleStatus(row: Banner) {
  const action = row.status === 1 ? '禁用' : '启用'
  try {
    await ElMessageBox.confirm(`确定要${action}该轮播图吗？`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    })
    await updateBannerStatus(row.id, row.status === 1 ? 0 : 1)
    row.status = row.status === 1 ? 0 : 1
    ElMessage.success(`${action}成功`)
  } catch {
    // 取消操作
  }
}

// 删除
async function handleDelete(row: Banner) {
  try {
    await ElMessageBox.confirm(
      `确定要删除轮播图「${row.title}」吗？删除后不可恢复。`,
      '删除确认',
      {
        confirmButtonText: '确定删除',
        cancelButtonText: '取消',
        type: 'warning',
      },
    )
    await deleteBanner(row.id)
    ElMessage.success('轮播图已删除')
    await fetchData()
  } catch (e: any) {
    if (e !== 'cancel') {
      ElMessage.error(e.message || '删除失败')
    }
  }
}

onMounted(() => {
  fetchData()
})
</script>

<style scoped>
.page-container {
  padding: 20px;
}

.table-actions {
  display: flex;
  justify-content: flex-start;
}

.pagination-wrapper {
  display: flex;
  justify-content: flex-end;
}

.image-upload {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
}

.image-uploader {
  display: inline-block;
}

.image-preview {
  border: 1px dashed #dcdfe6;
  border-radius: 4px;
  padding: 4px;
  display: inline-block;
}

.text-muted {
  color: #c0c4cc;
}

.mb-20 { margin-bottom: 20px; }
.mt-20 { margin-top: 20px; }
.mt-8 { margin-top: 8px; }
.mx-5 { margin: 0 5px; }
</style>
