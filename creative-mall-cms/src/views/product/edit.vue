<template>
  <div class="page-container">
    <el-tabs v-model="activeTab">
      <el-tab-pane label="基本信息" name="basic">
        <el-form ref="formRef" :model="form" :rules="rules" label-width="120px" style="max-width: 800px">
          <el-form-item label="商品名称" prop="name">
            <el-input v-model="form.name" placeholder="请输入商品名称" />
          </el-form-item>
          
          <el-form-item label="商品分类" prop="categoryId">
            <el-select v-model="form.categoryId" placeholder="请选择分类">
              <el-option
                v-for="cat in categoryOptions"
                :key="cat.id"
                :label="cat.name"
                :value="cat.id"
              />
            </el-select>
          </el-form-item>
          
          <el-form-item label="商品价格" prop="price">
            <el-input-number v-model="form.price" :min="0" :precision="2" />
          </el-form-item>
          
          <el-form-item label="库存数量" prop="stock">
            <el-input-number v-model="form.stock" :min="0" />
          </el-form-item>
          
          <el-form-item label="商品图片" prop="images">
            <el-upload
              action="#"
              list-type="picture-card"
              :auto-upload="false"
              :on-change="handleImageChange"
              :on-remove="handleImageRemove"
              :file-list="fileList"
              :limit="5"
              :on-exceed="handleExceed"
              accept="image/*"
            >
              <el-icon><Plus /></el-icon>
              <template #tip>
                <div class="el-upload__tip">
                  只能上传jpg/png文件，且不超过5MB，最多5张
                </div>
              </template>
            </el-upload>
          </el-form-item>
          
          <el-form-item label="商品描述" prop="description">
            <div class="description-editor">
              <div class="editor-toolbar">
                <el-button size="small" @click="insertImage">
                  <el-icon><Picture /></el-icon>
                  插入图片
                </el-button>
              </div>
              <el-input
                v-model="form.description"
                type="textarea"
                :rows="6"
                placeholder="请输入商品描述，可插入图片"
              />
            </div>
          </el-form-item>
          
          <el-form-item label="上架状态">
            <el-switch v-model="form.status" :active-value="1" :inactive-value="0" />
          </el-form-item>
        </el-form>
      </el-tab-pane>
      
      <el-tab-pane label="规格SKU" name="sku">
        <div class="sku-management">
          <div class="sku-header">
            <el-button type="primary" @click="addSku">添加SKU</el-button>
          </div>
          
          <el-table :data="form.skus" border style="margin-top: 20px">
            <el-table-column label="SKU名称" prop="name" width="200">
              <template #default="{ row }">
                <el-input v-model="row.name" placeholder="SKU名称" />
              </template>
            </el-table-column>
            
            <el-table-column label="价格" prop="price" width="150">
              <template #default="{ row }">
                <el-input-number v-model="row.price" :min="0" :precision="2" style="width: 120px" />
              </template>
            </el-table-column>
            
            <el-table-column label="库存" prop="stock" width="120">
              <template #default="{ row }">
                <el-input-number v-model="row.stock" :min="0" style="width: 100px" />
              </template>
            </el-table-column>
            
            <el-table-column label="规格属性" prop="attributes" min-width="300">
              <template #default="{ row, $index }">
                <div class="attributes-container">
                  <div v-for="(value, key) in row.attributes" :key="key" class="attribute-item">
                    <el-input v-model="row.attributes[key]" :placeholder="key" style="width: 100px" />
                  </div>
                  <el-button size="small" @click="addAttribute($index)">+</el-button>
                </div>
              </template>
            </el-table-column>
            
            <el-table-column label="操作" width="100">
              <template #default="{ $index }">
                <el-button type="danger" size="small" @click="removeSku($index)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </el-tab-pane>
    </el-tabs>
    
    <div class="form-actions">
      <el-button type="primary" @click="handleSubmit" :loading="loading">
        {{ isEdit ? '保存' : '创建' }}
      </el-button>
      <el-button @click="router.back()">取消</el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage, FormInstance, FormRules } from 'element-plus'
import { Plus, Picture } from '@element-plus/icons-vue'
import {
  getProductList,
  getProductDetail,
  createProduct,
  updateProduct,
  updateProductStatus,
} from '@/api/modules/product'
import { getActiveCategories } from '@/api/modules/category'
import { request } from '@/api/request'

const router = useRouter()
const route = useRoute()

const formRef = ref<FormInstance>()
const loading = ref(false)
const activeTab = ref('basic')

const isEdit = computed(() => !!route.params.id)
const fileList = ref([]) // 用于显示已上传的图片列表
const categoryOptions = ref<{ id: number; name: string }[]>([])

interface SkuItem {
  id?: number
  name: string
  price: number
  stock: number
  attributes: Record<string, string>
}

const form = reactive({
  name: '',
  categoryId: undefined as number | undefined,
  price: 0,
  stock: 0,
  images: [] as string[],
  description: '',
  status: 1,
  skus: [] as SkuItem[],
})

const rules: FormRules = {
  name: [{ required: true, message: '请输入商品名称', trigger: 'blur' }],
  categoryId: [{ required: true, message: '请选择商品分类', trigger: 'change' }],
  price: [{ required: true, message: '请输入商品价格', trigger: 'blur' }],
  stock: [{ required: true, message: '请输入库存数量', trigger: 'blur' }],
}

// 处理图片选择变化
async function handleImageChange(uploadFile: any, uploadFiles: any[]) {
  const file = uploadFile.raw
  if (!file) return
  
  // 验证文件类型
  const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
  if (!allowedTypes.includes(file.type)) {
    ElMessage.error('只支持JPEG、PNG、GIF、WebP格式的图片')
    // 从列表中移除无效文件
    const index = uploadFiles.findIndex(f => f.uid === uploadFile.uid)
    if (index > -1) {
      uploadFiles.splice(index, 1)
    }
    return
  }
  
  // 验证文件大小（最大5MB）
  const maxSize = 5 * 1024 * 1024
  if (file.size > maxSize) {
    ElMessage.error('图片文件大小不能超过5MB')
    // 从列表中移除过大文件
    const index = uploadFiles.findIndex(f => f.uid === uploadFile.uid)
    if (index > -1) {
      uploadFiles.splice(index, 1)
    }
    return
  }
  
  try {
    // 创建FormData对象
    const formData = new FormData()
    formData.append('file', file)
    
    // 调用图片上传API（需要后端支持）
    const response = await request.post('/upload/product-images', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
    
    if (response && response.url) {
      // 上传成功，将URL添加到表单数据
      form.images.push(response.url)
      // 更新文件列表显示
      fileList.value.push({
        name: file.name,
        url: response.url
      })
      ElMessage.success('图片上传成功')
    }
  } catch (error: any) {
    console.error('图片上传失败:', error)
    ElMessage.error(error.message || '图片上传失败')
    // 从列表中移除上传失败的文件
    const index = uploadFiles.findIndex(f => f.uid === uploadFile.uid)
    if (index > -1) {
      uploadFiles.splice(index, 1)
    }
  }
}

// 处理超过限制
function handleExceed() {
  ElMessage.warning('最多只能上传5张图片')
}

// 插入图片到描述
function insertImage() {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = 'image/*'
  input.onchange = async (e: any) => {
    const file = e.target.files?.[0]
    if (!file) return

    // 验证文件类型
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
    if (!allowedTypes.includes(file.type)) {
      ElMessage.error('只支持JPEG、PNG、GIF、WebP格式的图片')
      return
    }

    // 验证文件大小（最大5MB）
    const maxSize = 5 * 1024 * 1024
    if (file.size > maxSize) {
      ElMessage.error('图片文件大小不能超过5MB')
      return
    }

    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await request.post('/upload/product-images', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      })

      if (response && response.url) {
        // 在描述中插入图片HTML
        const imgTag = `<p><img src="${response.url}" style="max-width: 100%;" /></p>`
        form.description = form.description
          ? form.description + '\n' + imgTag
          : imgTag
        ElMessage.success('图片插入成功')
      }
    } catch (error: any) {
      console.error('图片上传失败:', error)
      ElMessage.error(error.message || '图片上传失败')
    }
  }
  input.click()
}

// 处理图片删除：同步移除 form.images 中的对应 URL
function handleImageRemove(uploadFile: any) {
  const url = uploadFile.url
  if (url) {
    const index = form.images.indexOf(url)
    if (index > -1) {
      form.images.splice(index, 1)
    }
  }
}

// 添加SKU
function addSku() {
  form.skus.push({
    name: '',
    price: form.price || 0,
    stock: 0,
    attributes: {}
  })
}

// 删除SKU
function removeSku(index: number) {
  form.skus.splice(index, 1)
}

// 添加规格属性
function addAttribute(skuIndex: number) {
  const attributeName = prompt('请输入规格属性名称（如颜色）')
  if (attributeName && attributeName.trim()) {
    form.skus[skuIndex].attributes[attributeName.trim()] = ''
  }
}

// 准备SKU数据用于提交
function prepareSkuData() {
  return form.skus.map(sku => ({
    name: sku.name,
    price: sku.price,
    stock: sku.stock,
    attributes: sku.attributes,
    ...(sku.id && { id: sku.id })
  }))
}

async function handleSubmit() {
  const valid = await formRef.value?.validate()
  if (!valid) return

  loading.value = true
  try {
    // 准备提交数据，进行字段映射
    const submitData = {
      name: form.name,
      categoryId: Number(form.categoryId),
      price: Number(form.price), // 原价
      salePrice: Number(form.price), // 销售价，这里假设与原价相同
      stock: Number(form.stock),
      images: JSON.stringify(form.images || []), // 数组转JSON字符串
      content: form.description || '', // description映射到content
      tags: '', // 暂时为空
      status: Number(form.status),
      skus: prepareSkuData(), // 添加SKU数据
    }

    if (isEdit.value) {
      // 编辑模式：调用更新API
      const id = Number(route.params.id)
      await updateProduct(id, submitData)
      ElMessage.success('保存成功')
    } else {
      // 新增模式：调用创建API
      await createProduct(submitData)
      ElMessage.success('创建成功')
    }
    
    router.push('/product/list')
  } catch (error) {
    console.error('提交失败:', error)
    ElMessage.error(isEdit.value ? '保存失败' : '创建失败')
  } finally {
    loading.value = false
  }
}

async function fetchCategories() {
  try {
    const res = await getActiveCategories()
    categoryOptions.value = res as any[]
  } catch (e: any) {
    ElMessage.error('获取分类列表失败')
  }
}

async function fetchDetail() {
  if (!isEdit.value) return
  
  try {
    const id = Number(route.params.id)
    // 使用用户端API获取商品详情（管理端没有实现GET /:id路由）
    const product = await request.get(`/products/${id}`)
    

    
    // 检查product对象是否存在
    if (!product) {
      throw new Error('商品数据为空')
    }
    
    // 将后端数据映射到前端表单
    form.name = product.name || ''
    form.categoryId = product.categoryId || undefined
    // 使用销售价格作为前端显示价格，如果不存在则使用原价
    form.price = parseFloat(product.salePrice || product.price || 0)
    form.stock = product.stock || 0
    // 处理商品图片：后端可能返回数组或JSON字符串
    if (Array.isArray(product.images)) {
      form.images = product.images
    } else if (typeof product.images === 'string') {
      try {
        form.images = product.images.trim() !== '' ? JSON.parse(product.images) : []
      } catch (e) {
        console.warn('解析商品图片失败，使用空数组:', e)
        form.images = []
      }
    } else {
      form.images = []
    }
    
    // 初始化文件列表，用于显示已上传的图片
    fileList.value = form.images.map((url, index) => ({
      name: `图片${index + 1}`,
      url: url,
      status: 'success'
    }))
    
    form.description = product.content || ''
    form.status = product.status !== undefined ? product.status : 1
    
    // 加载SKU数据
    if (product.skus && Array.isArray(product.skus)) {
      form.skus = product.skus.map((sku: any) => ({
        id: sku.id,
        name: sku.name || '',
        price: parseFloat(sku.price) || 0,
        stock: sku.stock || 0,
        attributes: sku.attributes || {}
      }))
    }
  } catch (error) {
    console.error('获取商品详情失败:', error)
    ElMessage.error('获取商品详情失败')
  }
}

onMounted(async () => {
  await fetchCategories()
  fetchDetail()
})
</script>

<style scoped>
.page-container {
  padding: 20px;
}

.sku-management {
  margin-top: 20px;
}

.sku-header {
  margin-bottom: 20px;
}

.attributes-container {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
}

.attribute-item {
  display: flex;
  align-items: center;
  gap: 5px;
}

.form-actions {
  margin-top: 30px;
  padding-top: 20px;
  border-top: 1px solid #eee;
}

.description-editor {
  width: 100%;
}

.editor-toolbar {
  margin-bottom: 8px;
}
</style>
