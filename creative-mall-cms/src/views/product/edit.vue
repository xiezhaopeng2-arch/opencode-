<template>
  <div class="page-container">
    <el-form ref="formRef" :model="form" :rules="rules" label-width="120px" style="max-width: 800px">
      <el-form-item label="商品名称" prop="name">
        <el-input v-model="form.name" placeholder="请输入商品名称" />
      </el-form-item>
      
      <el-form-item label="商品分类" prop="categoryId">
        <el-select v-model="form.categoryId" placeholder="请选择分类">
          <el-option label="文创袋类" :value="1" />
          <el-option label="纪念品" :value="2" />
          <el-option label="文具" :value="3" />
          <el-option label="特产" :value="4" />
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
        >
          <el-icon><Plus /></el-icon>
        </el-upload>
      </el-form-item>
      
      <el-form-item label="商品描述" prop="description">
        <el-input v-model="form.description" type="textarea" :rows="4" placeholder="请输入商品描述" />
      </el-form-item>
      
      <el-form-item label="上架状态">
        <el-switch v-model="form.status" :active-value="1" :inactive-value="0" />
      </el-form-item>
      
      <el-form-item>
        <el-button type="primary" @click="handleSubmit" :loading="loading">
          {{ isEdit ? '保存' : '创建' }}
        </el-button>
        <el-button @click="router.back()">取消</el-button>
      </el-form-item>
    </el-form>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage, FormInstance, FormRules } from 'element-plus'

const router = useRouter()
const route = useRoute()

const formRef = ref<FormInstance>()
const loading = ref(false)

const isEdit = computed(() => !!route.params.id)

const form = reactive({
  name: '',
  categoryId: undefined as number | undefined,
  price: 0,
  stock: 0,
  images: [] as string[],
  description: '',
  status: 1,
})

const rules: FormRules = {
  name: [{ required: true, message: '请输入商品名称', trigger: 'blur' }],
  categoryId: [{ required: true, message: '请选择商品分类', trigger: 'change' }],
  price: [{ required: true, message: '请输入商品价格', trigger: 'blur' }],
  stock: [{ required: true, message: '请输入库存数量', trigger: 'blur' }],
}

async function handleSubmit() {
  const valid = await formRef.value?.validate()
  if (!valid) return

  loading.value = true
  try {
    // TODO: 调用实际 API
    await new Promise((resolve) => setTimeout(resolve, 1000))
    ElMessage.success(isEdit.value ? '保存成功' : '创建成功')
    router.push('/product/list')
  } finally {
    loading.value = false
  }
}

async function fetchDetail() {
  if (!isEdit.value) return
  
  // TODO: 调用实际 API 获取商品详情
  // 模拟数据
  form.name = '广西民族风情帆布袋'
  form.categoryId = 1
  form.price = 39
  form.stock = 156
  form.description = '采用优质帆布材质，印有广西民族特色图案'
  form.status = 1
}

onMounted(() => {
  fetchDetail()
})
</script>
