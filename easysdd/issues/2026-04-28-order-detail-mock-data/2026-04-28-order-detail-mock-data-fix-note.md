---
doc_type: issue-fix
title: 修复订单详情页使用硬编码数据问题
date: 2026-04-28
author: AI助手
status: completed
issue_id: 2026-04-28-order-detail-mock-data
tags: [detail-page, mock-data, api-integration, order-detail]
related_files: [creative-mall-cms/src/views/order/detail.vue, creative-mall-cms/src/views/order/list.vue]
---

# 修复记录：订单详情页使用真实API数据

## 问题描述
订单详情页显示硬编码的测试数据（张三，2024年3月的数据），而不是从API获取的真实订单数据。这导致详情页信息与列表页不一致。

## 根本原因
`detail.vue` 中的 `fetchDetail` 函数使用硬编码数据，没有调用真实API。

## 修复方案
1. 导入 `getOrderDetail` 和 `shipOrder` API
2. 修改 `fetchDetail` 函数调用真实API
3. 映射API数据到组件数据结构
4. 更新路由参数传递方式（从订单号改为订单ID）
5. 修复商品图片显示
6. 更新状态枚举

## 具体修改

### 修改1：导入API和工具库
**文件**：`creative-mall-cms/src/views/order/detail.vue:64`
```javascript
import { getOrderDetail, shipOrder } from '@/api'
import dayjs from 'dayjs'
import { Picture } from '@element-plus/icons-vue'

// API 基础地址
const BASE_URL = import.meta.env.VITE_API_BASE_URL || ''
```

### 修改2：重写fetchDetail函数
**文件**：`creative-mall-cms/src/views/order/detail.vue:121-140`
```javascript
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
      products: res.items.map(item => ({
        name: item.productName,
        price: item.price,
        quantity: item.quantity,
        image: item.image
      }))
    }
  } catch (error) {
    console.error('获取订单详情失败:', error)
    ElMessage.error('获取订单详情失败')
  }
}
```

### 修改3：修复商品图片显示（包含URL拼接和错误处理）
**文件**：`creative-mall-cms/src/views/order/detail.vue:22-38`
```html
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
```

**图片URL处理逻辑**（在fetchDetail函数中）：
```javascript
products: res.items.map(item => {
  // 处理图片URL：如果是相对路径，添加基础URL
  let imageUrl = item.image || ''
  if (imageUrl && !imageUrl.startsWith('http')) {
    imageUrl = `${BASE_URL}${imageUrl}`
  }
  return {
    name: item.productName,
    price: item.price,
    quantity: item.quantity,
    image: imageUrl
  }
})
```

### 修改4：更新状态枚举
**文件**：`creative-mall-cms/src/views/order/detail.vue:83-102`
```javascript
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
```

### 修改5：修复发货功能
**文件**：`creative-mall-cms/src/views/order/detail.vue:105-119`
```javascript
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
```

### 修改6：更新路由参数传递
**文件**：`creative-mall-cms/src/views/order/list.vue:155`
```javascript
// 之前：router.push(`/order/detail/${row.orderNo}`)
// 之后：
router.push(`/order/detail/${row.id}`)
```

## 数据映射说明
API响应数据到组件数据的映射关系：
- `res.receiver` → `orderInfo.buyer`
- `res.payTime` → `orderInfo.paidAt`
- `res.totalAmount` → `orderInfo.productAmount`
- `res.freightAmount` → `orderInfo.freight`
- `res.discountAmount` → `orderInfo.discount`
- `res.payAmount` → `orderInfo.totalAmount`
- `res.items` → `orderInfo.products`

## 验证步骤
1. **重新编译前端服务**：如果正在运行，需要重新启动
2. **访问订单列表页**：确认列表数据正常显示
3. **点击任意订单的"详情"按钮**：
   - 应跳转到订单详情页
   - URL格式应为：`/order/detail/{orderId}`
4. **检查详情页数据**：
   - 订单信息应与列表页一致
   - 商品信息应显示真实数据
   - 商品图片应正常加载
5. **测试发货功能**（如果订单状态为待发货）：
   - 点击发货按钮
   - 输入快递单号
   - 确认状态更新为"待收货"

## 注意事项
1. **路由参数变更**：现在使用订单ID而不是订单号作为路由参数
2. **时间格式化**：使用dayjs格式化时间为"YYYY-MM-DD HH:mm:ss"
3. **错误处理**：添加了API调用的错误处理
4. **状态同步**：发货功能调用真实API并更新状态

## 影响范围
- **直接影响**：`detail.vue` 和 `list.vue` 组件
- **功能影响**：详情页现在显示真实数据，与列表页保持一致
- **API影响**：调用 `getOrderDetail` 和 `shipOrder` API

## 后续建议
1. **测试所有订单状态**：验证不同状态的订单详情显示
2. **添加加载状态**：在数据加载时显示loading状态
3. **优化图片加载**：添加图片加载失败的处理
4. **统一日期格式**：考虑在项目中统一日期格式化工具

## 关联信息
- **问题类型**：前端显示错误，使用硬编码数据
- **修复类型**：API集成，数据映射
- **风险等级**：中（修改了路由参数和数据映射）
- **测试建议**：测试订单列表到详情的跳转，验证数据一致性