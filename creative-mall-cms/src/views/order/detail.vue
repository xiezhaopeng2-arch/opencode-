<template>
  <div class="page-container">
    <el-descriptions title="订单信息" :column="2" border>
      <el-descriptions-item label="订单号">{{ orderInfo.orderNo }}</el-descriptions-item>
      <el-descriptions-item label="订单状态">
        <el-tag :type="getStatusType(orderInfo.status)">
          {{ getStatusText(orderInfo.status) }}
        </el-tag>
      </el-descriptions-item>
      <el-descriptions-item label="买家">{{ orderInfo.buyer }}</el-descriptions-item>
      <el-descriptions-item label="联系电话">{{ orderInfo.phone }}</el-descriptions-item>
      <el-descriptions-item label="收货地址" :span="2">{{ orderInfo.address }}</el-descriptions-item>
      <el-descriptions-item label="下单时间">{{ orderInfo.createdAt }}</el-descriptions-item>
      <el-descriptions-item label="支付时间">{{ orderInfo.paidAt || '-' }}</el-descriptions-item>
    </el-descriptions>

    <el-divider />

    <h3 class="mb-20">商品信息</h3>
    <el-table :data="orderInfo.products" border>
      <el-table-column label="商品图片" width="100">
        <template #default="{ row }">
          <el-image 
            style="width: 60px; height: 60px" 
            :src="row.image" 
            fit="cover"
            :preview-src-list="row.image ? [row.image] : []"
          >
            <template #error>
              <div class="image-slot">
                <el-icon><Picture /></el-icon>
                <span>无图片</span>
              </div>
            </template>
          </el-image>
        </template>
      </el-table-column>
      <el-table-column prop="name" label="商品名称" />
      <el-table-column prop="price" label="单价" width="120">
        <template #default="{ row }">
          ¥{{ row.price }}
        </template>
      </el-table-column>
      <el-table-column prop="quantity" label="数量" width="100" />
      <el-table-column label="小计" width="120">
        <template #default="{ row }">
          ¥{{ (parseFloat(row.price) * row.quantity).toFixed(2) }}
        </template>
      </el-table-column>
    </el-table>

    <el-divider />

    <el-descriptions :column="1" border>
      <el-descriptions-item label="商品总额">¥{{ orderInfo.productAmount }}</el-descriptions-item>
      <el-descriptions-item label="运费">¥{{ orderInfo.freight }}</el-descriptions-item>
      <el-descriptions-item label="优惠金额">-¥{{ orderInfo.discount }}</el-descriptions-item>
      <el-descriptions-item label="实付金额">
        <span class="text-danger" style="font-size: 18px; font-weight: bold">
          ¥{{ orderInfo.totalAmount }}
        </span>
      </el-descriptions-item>
    </el-descriptions>

    <div class="mt-20">
      <el-button @click="router.back()">返回</el-button>
      <el-button v-if="orderInfo.status === 2" type="primary" @click="handleShip">发货</el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getOrderDetail, shipOrder } from '@/api'
import dayjs from 'dayjs'
import { Picture } from '@element-plus/icons-vue'

// API 基础地址
const BASE_URL = import.meta.env.VITE_API_BASE_URL || ''

const route = useRoute()
const router = useRouter()

const orderInfo = ref({
  orderNo: '',
  buyer: '',
  phone: '',
  address: '',
  status: 2,
  createdAt: '',
  paidAt: '',
  productAmount: '0.00',
  freight: '0.00',
  discount: '0.00',
  totalAmount: '0.00',
  products: [] as any[],
})

function getStatusType(status: number) {
  const types: Record<number, string> = {
    1: 'warning',
    2: 'primary',
    3: '',
    4: 'success',
    5: 'info',
    6: 'warning',
    7: 'info',
  }
  return types[status] || 'info'
}

function getStatusText(status: number) {
  const texts: Record<number, string> = {
    1: '待付款',
    2: '待发货',
    3: '待收货',
    4: '已完成',
    5: '已取消',
    6: '退款中',
    7: '已退款',
  }
  return texts[status] || '未知'
}

async function handleShip() {
  try {
    const { value } = await ElMessageBox.prompt('请输入快递单号', '发货', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      inputPattern: /\S+/,
      inputErrorMessage: '请输入快递单号',
    })
    
    const orderId = parseInt(route.params.id as string)
    await shipOrder(orderId, value)
    orderInfo.value.status = 3
    ElMessage.success('发货成功')
  } catch (error) {
    if (error !== 'cancel') {
      console.error('发货失败:', error)
      ElMessage.error('发货失败')
    }
  }
}

async function fetchDetail() {
  try {
    const orderId = route.params.id as string
    const res = await getOrderDetail(parseInt(orderId))
    
    // 映射API数据到组件数据结构
    orderInfo.value = {
      orderNo: res.orderNo,
      buyer: res.receiver,
      phone: res.phone,
      address: res.address,
      status: res.status,
      createdAt: dayjs(res.createdAt).format('YYYY-MM-DD HH:mm:ss'),
      paidAt: res.payTime ? dayjs(res.payTime).format('YYYY-MM-DD HH:mm:ss') : '',
      productAmount: res.totalAmount,
      freight: res.freightAmount,
      discount: res.discountAmount,
      totalAmount: res.payAmount,
      products: res.items.map(item => {
        // 详细调试：输出图片URL原始值
        console.log('=== 图片URL调试信息 ===')
        console.log('商品图片URL原始值:', item.image)
        console.log('商品图片URL类型:', typeof item.image)
        console.log('商品ID:', item.id)
        console.log('商品名称:', item.productName)
        
        // 处理图片URL：/uploads 路径不需要添加 /api 前缀
        let imageUrl = item.image || ''
        
        // 清理可能的多余字符
        if (imageUrl) {
          imageUrl = imageUrl.trim()
        }
        
        // 如果图片URL不是以http开头，且不是以/开头，添加前导/
        if (imageUrl && !imageUrl.startsWith('http') && !imageUrl.startsWith('/')) {
          imageUrl = `/${imageUrl}`
        }
        
        // 只有非 /uploads 路径才添加 BASE_URL（/api）前缀
        // /uploads 路径由 Vite 代理直接转发到后端
        if (imageUrl && !imageUrl.startsWith('http') && !imageUrl.startsWith('/uploads')) {
          const base = BASE_URL.endsWith('/') ? BASE_URL.slice(0, -1) : BASE_URL
          imageUrl = `${base}${imageUrl}`
        }
        
        console.log('清理后的图片URL:', imageUrl)
        console.log('最终完整URL:', imageUrl || '无URL')
        
        // 检查URL是否可访问
        if (imageUrl) {
          fetch(imageUrl, { method: 'HEAD' })
            .then(response => {
              console.log(`图片URL ${imageUrl} 状态:`, response.status, response.statusText)
              if (!response.ok) {
                console.error('图片加载失败，状态码:', response.status)
              }
            })
            .catch(error => {
              console.error('图片请求失败:', error)
            })
        }
        
        // 如果图片URL为空，使用默认占位图
        if (!imageUrl) {
          console.log('图片URL为空，使用默认图片')
          imageUrl = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIGZpbGw9IiNFNUU1RTUiLz48cGF0aCBkPSJNMjUgMjVIMzVWMzVIMjVWMjVaIiBmaWxsPSIjOUI5QjlCIi8+PHBhdGggZD0iTTM1IDI1SDM1LjA1VjM1SDM1VjI1WiIgZmlsbD0iIzlCOUI5QiIvPjwvc3ZnPg=='
        }
        
        return {
          name: item.productName,
          price: item.price,
          quantity: item.quantity,
          image: imageUrl
        }
      })
    }
  } catch (error) {
    console.error('获取订单详情失败:', error)
    ElMessage.error('获取订单详情失败')
  }
}

onMounted(() => {
  fetchDetail()
})
</script>
