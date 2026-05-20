---
doc_type: feature-design
title: 物流信息管理
version: 1.0
created: 2026-05-12
status: cancelled
---

# 物流信息管理设计方案

## 1. 功能概述
### 1.1 功能描述
实现物流信息管理功能，包括用户端物流信息查看和商家端物流信息管理，解决当前物流信息缺失的问题。

### 1.2 业务价值
- 提升用户体验，提供物流跟踪功能
- 提高运营效率，提供物流管理工具
- 完善订单流程，实现物流状态同步

## 2. 技术方案
### 2.1 用户端物流信息展示
#### 2.1.1 物流信息组件 (`components/LogisticsTimeline.vue`)
**功能**：
- 在订单详情页显示物流信息
- 显示物流状态时间线
- 显示物流轨迹详情

**UI组件**：
- 物流时间线组件
- 物流状态图标
- 物流详情弹窗

#### 2.1.2 订单详情页扩展
**修改**：在订单详情页面增加物流信息模块
```vue
<!-- 在订单详情页面 -->
<LogisticsTimeline 
  v-if="order.status >= 3 && order.logistics"
  :logistics="order.logistics"
/>
```

### 2.2 商家端物流管理
#### 2.2.1 物流信息管理页面
**功能**：
- 在订单管理页面更新物流信息
- 显示物流信息列表
- 支持物流信息编辑

#### 2.2.2 物流信息表单
**组件**：物流信息表单对话框
```vue
<LogisticsForm
  :visible="showLogisticsForm"
  :order-id="currentOrderId"
  @submit="handleLogisticsSubmit"
  @close="showLogisticsForm = false"
/>
```

### 2.3 后端API接口
#### 2.3.1 用户端接口
**新增接口**：
- `GET /api/orders/:id/logistics` - 获取订单物流信息

**响应**：
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "orderId": 123,
    "logistics": {
      "company": "顺丰速运",
      "trackingNo": "SF1234567890",
      "status": "delivered",
      "timeline": [
        {
          "time": "2026-05-12T10:30:00Z",
          "status": "已签收",
          "location": "北京市朝阳区"
        },
        {
          "time": "2026-05-11T15:30:00Z",
          "status": "派送中",
          "location": "北京市朝阳区"
        }
      ]
    }
  }
}
```

#### 2.3.2 商家端接口
**新增接口**：
- `PUT /api/admin/orders/:id/logistics` - 更新订单物流信息
- `GET /api/admin/orders/:id/logistics` - 获取订单物流信息（管理员）

**请求**：
```json
{
  "company": "顺丰速运",
  "trackingNo": "SF1234567890",
  "status": "shipped",
  "remark": "已发货"
}
```

### 2.4 数据库变更
#### 2.4.1 Order表扩展
```prisma
model Order {
  // 现有字段...
  
  // 物流相关字段
  logisticsCompany String?   // 物流公司
  logisticsNo      String?   // 物流单号
  logisticsStatus  String?   // 物流状态
  logisticsTime    DateTime? // 物流更新时间
  logisticsData    Json?     // 物流详细数据
}
```

#### 2.4.2 新增LogisticsRecord表（可选）
```prisma
model LogisticsRecord {
  id          Int      @id @default(autoincrement())
  orderId     Int      // 订单ID
  order       Order    @relation(fields: [orderId], references: [id])
  
  company     String   // 物流公司
  trackingNo  String   // 物流单号
  status      String   // 物流状态
  location    String?  // 位置信息
  description String?  // 描述
  operatorId  Int?     // 操作人ID
  
  createdAt   DateTime @default(now())
  
  @@index([orderId])
  @@index([createdAt])
}
```

## 3. 实现步骤
### 3.1 第一阶段：数据库和后端API
1. 扩展Order表物流字段
2. 实现物流服务（logisticsService.ts）
3. 实现物流API接口
4. 编写单元测试

### 3.2 第二阶段：用户端前端
1. 创建物流时间线组件
2. 集成到订单详情页面
3. 实现物流信息展示
4. 编写前端测试

### 3.3 第三阶段：商家端前端
1. 扩展订单管理页面
2. 实现物流信息表单
3. 实现物流信息更新功能
4. 编写前端测试

### 3.4 第四阶段：集成测试
1. 前后端集成测试
2. 物流信息流转测试
3. 性能优化
4. 用户验收测试

## 4. 验收标准
### 4.1 功能验收
- [ ] 用户可以查看订单物流信息
- [ ] 商家可以更新订单物流信息
- [ ] 物流信息正确显示在订单详情页
- [ ] 物流状态与订单状态同步

### 4.2 技术验收
- [ ] 物流API接口正确工作
- [ ] 物流信息数据准确
- [ ] 物流状态流转正确

### 4.3 用户体验验收
- [ ] 物流信息展示清晰易懂
- [ ] 物流状态更新及时
- [ ] 错误处理友好