<template>
  <div class="page-container">
    <!-- 操作按钮 -->
    <div class="table-actions mb-20">
      <el-button type="primary" @click="handleCreate">
        <el-icon><Plus /></el-icon>
        新增促销活动
      </el-button>
    </div>

    <!-- 促销活动列表 -->
    <el-table :data="promotionList" border v-loading="loading">
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="name" label="活动名称" width="200" />
      <el-table-column prop="type" label="活动类型" width="120">
        <template #default="{ row }">
          <el-tag :type="row.type === 'discount' ? 'success' : 'warning'">
            {{ row.type === 'discount' ? '折扣' : '满减' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="status" label="状态" width="100">
        <template #default="{ row }">
          <el-tag :type="getStatusType(row.status)">
            {{ getStatusText(row.status) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="productCount" label="商品数量" width="100" />
      <el-table-column prop="startTime" label="开始时间" width="180">
        <template #default="{ row }">
          {{ formatDateTime(row.startTime) }}
        </template>
      </el-table-column>
      <el-table-column prop="endTime" label="结束时间" width="180">
        <template #default="{ row }">
          {{ formatDateTime(row.endTime) }}
        </template>
      </el-table-column>
      <el-table-column label="操作" width="250" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" link @click="handleEdit(row)">编辑</el-button>
          <el-button type="success" link @click="handleProducts(row)">商品</el-button>
          <el-button type="danger" link @click="handleDelete(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 分页 -->
    <div class="pagination-container">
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

    <!-- 创建促销活动表单 -->
    <el-dialog v-model="createFormVisible" title="创建促销活动" width="600px">
      <el-form ref="createFormRef" :model="createFormData" :rules="createRules" label-width="120px">
        <el-form-item label="活动名称" prop="name">
          <el-input v-model="createFormData.name" autocomplete="off" />
        </el-form-item>
        
        <el-form-item label="活动类型" prop="type">
          <el-select v-model="createFormData.type" @change="handleTypeChange">
            <el-option
              v-for="item in promotionTypeOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        
        <el-form-item label="活动配置" prop="config">
          <!-- 折扣配置 -->
          <div v-if="createFormData.type === 'discount'">
            <el-form-item label="折扣率" prop="config.discountRate">
              <el-input v-model="createFormData.config.discountRate" type="number" placeholder="0.8表示8折" />
            </el-form-item>
          </div>
          
          <!-- 满减配置 -->
          <div v-else-if="createFormData.type === 'full_reduction'">
            <el-form-item label="满减金额" prop="config.fullAmount">
              <el-input v-model="createFormData.config.fullAmount" type="number" placeholder="满多少元" />
            </el-form-item>
            <el-form-item label="减免金额" prop="config.reduceAmount">
              <el-input v-model="createFormData.config.reduceAmount" type="number" placeholder="减多少元" />
            </el-form-item>
          </div>
        </el-form-item>
        
        <el-form-item label="开始时间" prop="startTime">
          <el-date-picker
            v-model="createFormData.startTime"
            type="datetime"
            placeholder="选择开始时间"
          />
        </el-form-item>
        
        <el-form-item label="结束时间" prop="endTime">
          <el-date-picker
            v-model="createFormData.endTime"
            type="datetime"
            placeholder="选择结束时间"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createFormVisible = false">取消</el-button>
        <el-button
          type="primary"
          @click="handleCreateSubmit(createFormRef)"
          :loading="loading"
        >
          确定
        </el-button>
      </template>
    </el-dialog>

    <!-- 编辑促销活动表单 -->
    <el-dialog v-model="editFormVisible" title="编辑促销活动" width="600px">
      <el-form ref="editFormRef" :model="editFormData" :rules="editRules" label-width="120px">
        <el-form-item label="活动名称" prop="name">
          <el-input v-model="editFormData.name" autocomplete="off" />
        </el-form-item>
        
        <el-form-item label="活动类型" prop="type">
          <el-select v-model="editFormData.type" @change="handleEditTypeChange">
            <el-option
              v-for="item in promotionTypeOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        
        <el-form-item label="活动配置" prop="config">
          <!-- 折扣配置 -->
          <div v-if="editFormData.type === 'discount'">
            <el-form-item label="折扣率" prop="config.discountRate">
              <el-input v-model="editFormData.config.discountRate" type="number" placeholder="0.8表示8折" />
            </el-form-item>
          </div>
          
          <!-- 满减配置 -->
          <div v-else-if="editFormData.type === 'full_reduction'">
            <el-form-item label="满减金额" prop="config.fullAmount">
              <el-input v-model="editFormData.config.fullAmount" type="number" placeholder="满多少元" />
            </el-form-item>
            <el-form-item label="减免金额" prop="config.reduceAmount">
              <el-input v-model="editFormData.config.reduceAmount" type="number" placeholder="减多少元" />
            </el-form-item>
          </div>
        </el-form-item>
        
        <el-form-item label="开始时间" prop="startTime">
          <el-date-picker
            v-model="editFormData.startTime"
            type="datetime"
            placeholder="选择开始时间"
          />
        </el-form-item>
        
        <el-form-item label="结束时间" prop="endTime">
          <el-date-picker
            v-model="editFormData.endTime"
            type="datetime"
            placeholder="选择结束时间"
          />
        </el-form-item>
        
        <el-form-item label="状态" prop="status">
          <el-select v-model="editFormData.status">
            <el-option label="草稿" value="draft" />
            <el-option label="进行中" value="active" />
            <el-option label="已结束" value="ended" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editFormVisible = false">取消</el-button>
        <el-button
          type="primary"
          @click="handleEditSubmit(editFormRef)"
          :loading="loading"
        >
          确定
        </el-button>
      </template>
    </el-dialog>

    <!-- 活动商品管理对话框 -->
    <el-dialog v-model="productsFormVisible" title="活动商品管理" width="800px">
      <div class="products-header">
        <el-button type="primary" @click="handleAddProducts">添加商品</el-button>
      </div>
      
      <el-table :data="promotionProducts" border v-loading="productsLoading">
        <el-table-column prop="product.id" label="商品ID" width="100" />
        <el-table-column prop="product.name" label="商品名称" />
        <el-table-column prop="product.price" label="原价" width="120">
          <template #default="{ row }">
            ¥{{ row.product.price }}
          </template>
        </el-table-column>
        <el-table-column prop="product.salePrice" label="售价" width="120">
          <template #default="{ row }">
            ¥{{ row.product.salePrice }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="100">
          <template #default="{ row }">
            <el-button type="danger" link @click="handleRemoveProduct(row)">移除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-dialog>

    <!-- 添加商品对话框 -->
    <el-dialog v-model="addProductsFormVisible" title="添加商品" width="600px">
      <el-select
        v-model="selectedProductIds"
        multiple
        filterable
        remote
        reserve-keyword
        placeholder="请输入商品名称搜索"
        :remote-method="searchProducts"
        :loading="searchLoading"
        style="width: 100%"
      >
        <el-option
          v-for="item in productOptions"
          :key="item.id"
          :label="item.name"
          :value="item.id"
        />
      </el-select>
      
      <template #footer>
        <el-button @click="addProductsFormVisible = false">取消</el-button>
        <el-button
          type="primary"
          @click="handleAddProductsSubmit"
          :loading="loading"
        >
          确定
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import {
  getPromotionList,
  createPromotion,
  updatePromotion,
  deletePromotion,
  addPromotionProducts,
  removePromotionProduct,
  type Promotion,
  type PromotionParams
} from '@/api/modules/marketing'
import { formatDateTime } from '@/utils/format'

const loading = ref(false)
const productsLoading = ref(false)
const searchLoading = ref(false)
const promotionList = ref<Promotion[]>([])
const promotionProducts = ref<any[]>([])
const productOptions = ref<any[]>([])
const selectedProductIds = ref<number[]>([])
const currentPromotionId = ref(0)

const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0
})

// 创建表单
const createFormVisible = ref(false)
const createFormRef = ref<FormInstance>()
const createFormData = reactive({
  name: '',
  type: 'discount',
  config: {
    discountRate: '',
    fullAmount: '',
    reduceAmount: ''
  },
  startTime: '',
  endTime: ''
})

// 编辑表单
const editFormVisible = ref(false)
const editFormRef = ref<FormInstance>()
const editFormData = reactive({
  id: 0,
  name: '',
  type: 'discount',
  config: {
    discountRate: '',
    fullAmount: '',
    reduceAmount: ''
  },
  startTime: '',
  endTime: '',
  status: 'draft'
})

// 活动商品管理
const productsFormVisible = ref(false)
const addProductsFormVisible = ref(false)

// 选项
const promotionTypeOptions = [
  { label: '折扣', value: 'discount' },
  { label: '满减', value: 'full_reduction' }
]

// 表单验证规则
const createRules: FormRules = {
  name: [{ required: true, message: '请输入活动名称', trigger: 'blur' }],
  type: [{ required: true, message: '请选择活动类型', trigger: 'change' }],
  startTime: [{ required: true, message: '请选择开始时间', trigger: 'change' }],
  endTime: [{ required: true, message: '请选择结束时间', trigger: 'change' }]
}

const editRules: FormRules = {
  name: [{ required: true, message: '请输入活动名称', trigger: 'blur' }],
  type: [{ required: true, message: '请选择活动类型', trigger: 'change' }],
  startTime: [{ required: true, message: '请选择开始时间', trigger: 'change' }],
  endTime: [{ required: true, message: '请选择结束时间', trigger: 'change' }]
}

// 获取状态类型
const getStatusType = (status: string) => {
  switch (status) {
    case 'active':
      return 'success'
    case 'draft':
      return 'warning'
    case 'ended':
      return 'danger'
    default:
      return 'info'
  }
}

// 获取状态文本
const getStatusText = (status: string) => {
  switch (status) {
    case 'active':
      return '进行中'
    case 'draft':
      return '草稿'
    case 'ended':
      return '已结束'
    default:
      return '未知'
  }
}

// 活动类型改变
const handleTypeChange = () => {
  createFormData.config = {
    discountRate: '',
    fullAmount: '',
    reduceAmount: ''
  }
}

const handleEditTypeChange = () => {
  editFormData.config = {
    discountRate: '',
    fullAmount: '',
    reduceAmount: ''
  }
}

// 加载促销活动列表
const loadPromotionList = async () => {
  loading.value = true
  try {
    const params: PromotionParams = {
      page: pagination.page,
      pageSize: pagination.pageSize
    }
    const res = await getPromotionList(params)
    if (res.success) {
      promotionList.value = res.data.list
      pagination.total = res.data.pagination.total
    }
  } catch (error) {
    console.error('加载促销活动列表失败:', error)
    ElMessage.error('加载促销活动列表失败')
  } finally {
    loading.value = false
  }
}

// 创建促销活动
const handleCreate = () => {
  createFormVisible.value = true
  // 重置表单
  Object.assign(createFormData, {
    name: '',
    type: 'discount',
    config: {
      discountRate: '',
      fullAmount: '',
      reduceAmount: ''
    },
    startTime: '',
    endTime: ''
  })
}

const handleCreateSubmit = async (formEl: FormInstance | undefined) => {
  if (!formEl) return
  await formEl.validate(async (valid) => {
    if (valid) {
      loading.value = true
      try {
        const data = {
          name: createFormData.name,
          type: createFormData.type,
          config: createFormData.config,
          startTime: createFormData.startTime,
          endTime: createFormData.endTime
        }
        const res = await createPromotion(data)
        if (res.success) {
          ElMessage.success('促销活动创建成功')
          createFormVisible.value = false
          loadPromotionList()
        } else {
          ElMessage.error(res.message || '创建失败')
        }
      } catch (error) {
        console.error('创建促销活动失败:', error)
        ElMessage.error('创建促销活动失败')
      } finally {
        loading.value = false
      }
    }
  })
}

// 编辑促销活动
const handleEdit = (row: Promotion) => {
  editFormVisible.value = true
  Object.assign(editFormData, {
    id: row.id,
    name: row.name,
    type: row.type,
    config: row.config || {
      discountRate: '',
      fullAmount: '',
      reduceAmount: ''
    },
    startTime: row.startTime,
    endTime: row.endTime,
    status: row.status
  })
}

const handleEditSubmit = async (formEl: FormInstance | undefined) => {
  if (!formEl) return
  await formEl.validate(async (valid) => {
    if (valid) {
      loading.value = true
      try {
        const data = {
          name: editFormData.name,
          type: editFormData.type,
          config: editFormData.config,
          startTime: editFormData.startTime,
          endTime: editFormData.endTime,
          status: editFormData.status
        }
        const res = await updatePromotion(editFormData.id, data)
        if (res.success) {
          ElMessage.success('促销活动更新成功')
          editFormVisible.value = false
          loadPromotionList()
        } else {
          ElMessage.error(res.message || '更新失败')
        }
      } catch (error) {
        console.error('更新促销活动失败:', error)
        ElMessage.error('更新促销活动失败')
      } finally {
        loading.value = false
      }
    }
  })
}

// 删除促销活动
const handleDelete = (row: Promotion) => {
  ElMessageBox.confirm(
    `确定要删除促销活动 "${row.name}" 吗？`,
    '删除确认',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(async () => {
    loading.value = true
    try {
      const res = await deletePromotion(row.id)
      if (res.success) {
        ElMessage.success('促销活动删除成功')
        loadPromotionList()
      } else {
        ElMessage.error(res.message || '删除失败')
      }
    } catch (error) {
      console.error('删除促销活动失败:', error)
      ElMessage.error('删除促销活动失败')
    } finally {
      loading.value = false
    }
  }).catch(() => {
    // 取消删除
  })
}

// 管理活动商品
const handleProducts = (row: Promotion) => {
  currentPromotionId.value = row.id
  productsFormVisible.value = true
  loadPromotionProducts(row.id)
}

const loadPromotionProducts = async (promotionId: number) => {
  productsLoading.value = true
  try {
    // 这里需要调用获取活动详情的API来获取商品列表
    // 暂时使用模拟数据
    promotionProducts.value = []
  } catch (error) {
    console.error('加载活动商品失败:', error)
    ElMessage.error('加载活动商品失败')
  } finally {
    productsLoading.value = false
  }
}

// 搜索商品
const searchProducts = async (query: string) => {
  if (!query) {
    productOptions.value = []
    return
  }
  
  searchLoading.value = true
  try {
    // 这里需要调用搜索商品的API
    // 暂时使用模拟数据
    productOptions.value = [
      { id: 1, name: '商品1' },
      { id: 2, name: '商品2' }
    ]
  } catch (error) {
    console.error('搜索商品失败:', error)
  } finally {
    searchLoading.value = false
  }
}

// 添加商品
const handleAddProducts = () => {
  addProductsFormVisible.value = true
  selectedProductIds.value = []
}

const handleAddProductsSubmit = async () => {
  if (selectedProductIds.value.length === 0) {
    ElMessage.warning('请选择要添加的商品')
    return
  }
  
  loading.value = true
  try {
    const res = await addPromotionProducts(currentPromotionId.value, selectedProductIds.value)
    if (res.success) {
      ElMessage.success('商品添加成功')
      addProductsFormVisible.value = false
      loadPromotionProducts(currentPromotionId.value)
    } else {
      ElMessage.error(res.message || '添加失败')
    }
  } catch (error) {
    console.error('添加商品失败:', error)
    ElMessage.error('添加商品失败')
  } finally {
    loading.value = false
  }
}

// 移除商品
const handleRemoveProduct = async (row: any) => {
  ElMessageBox.confirm(
    `确定要从活动中移除商品 "${row.product.name}" 吗？`,
    '移除确认',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(async () => {
    loading.value = true
    try {
      const res = await removePromotionProduct(currentPromotionId.value, row.product.id)
      if (res.success) {
        ElMessage.success('商品移除成功')
        loadPromotionProducts(currentPromotionId.value)
      } else {
        ElMessage.error(res.message || '移除失败')
      }
    } catch (error) {
      console.error('移除商品失败:', error)
      ElMessage.error('移除商品失败')
    } finally {
      loading.value = false
    }
  }).catch(() => {
    // 取消移除
  })
}

// 分页处理
const handleSizeChange = () => {
  pagination.page = 1
  loadPromotionList()
}

const handlePageChange = () => {
  loadPromotionList()
}

// 初始化
onMounted(() => {
  loadPromotionList()
})
</script>

<style scoped>
.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}

.products-header {
  margin-bottom: 20px;
}
</style>