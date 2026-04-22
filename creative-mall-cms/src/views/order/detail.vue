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
        <template #default>
          <el-image style="width: 60px; height: 60px" src="" fit="cover" />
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
  }
  return types[status] || 'info'
}

function getStatusText(status: number) {
  const texts: Record<number, string> = {
    1: '待付款',
    2: '待发货',
    3: '已发货',
    4: '已完成',
    5: '已取消',
  }
  return texts[status] || '未知'
}

async function handleShip() {
  try {
    await ElMessageBox.prompt('请输入快递单号', '发货', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      inputPattern: /\S+/,
      inputErrorMessage: '请输入快递单号',
    })
    // TODO: 调用发货 API
    orderInfo.value.status = 3
    ElMessage.success('发货成功')
  } catch {
    // 取消操作
  }
}

async function fetchDetail() {
  // TODO: 调用实际 API
  orderInfo.value = {
    orderNo: route.params.id as string,
    buyer: '张三',
    phone: '13800138000',
    address: '广西南宁市青秀区民族大道100号',
    status: 2,
    createdAt: '2024-03-15 10:30:00',
    paidAt: '2024-03-15 10:32:00',
    productAmount: '279.00',
    freight: '10.00',
    discount: '10.00',
    totalAmount: '279.00',
    products: [
      { name: '广西民族风情帆布袋', price: '39.00', quantity: 2 },
      { name: '桂林山水冰箱贴', price: '25.00', quantity: 3 },
    ],
  }
}

onMounted(() => {
  fetchDetail()
})
</script>
