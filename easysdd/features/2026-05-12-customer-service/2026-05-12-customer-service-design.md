---
doc_type: feature-design
title: 客服功能
version: 1.0
created: 2026-05-12
status: draft
---

# 客服功能设计方案

## 1. 功能概述
### 1.1 功能描述
实现基础的客服功能，包括用户端客服消息发送和商家端客服消息管理，解决当前客服功能缺失的问题。

### 1.2 业务价值
- 提升用户体验，提供便捷的客服渠道
- 提高售后服务效率
- 完善客户服务功能

## 2. 技术方案
### 2.1 用户端客服功能
#### 2.1.1 客服聊天页面 (`/pages/customer-service/index.vue`)
**功能**：
- 显示客服聊天界面
- 发送文本/图片消息
- 查看历史消息
- 显示客服状态

**UI组件**：
- 聊天消息列表
- 消息输入框
- 发送按钮
- 图片上传组件
- 客服状态显示

#### 2.1.2 客服入口优化
**修改**：在商品详情页客服入口跳转到客服页面
```vue
<!-- 修改客服入口点击事件 -->
@click="navigateToCustomerService"
```

### 2.2 商家端客服管理
#### 2.2.1 客服消息管理页面 (`/views/customer-service/messages.vue`)
**功能**：
- 显示客服消息列表
- 回复客服消息
- 标记消息状态
- 客服统计功能

**UI组件**：
- 消息列表表格
- 消息详情弹窗
- 回复对话框
- 统计图表

### 2.3 后端API接口
#### 2.3.1 用户端接口
**新增接口**：
- `POST /api/customer-service/messages` - 发送客服消息
- `GET /api/customer-service/messages` - 获取客服消息历史
- `GET /api/customer-service/status` - 获取客服状态

**发送消息请求**：
```json
{
  "content": "请问这个商品有货吗？",
  "type": "text",
  "images": []
}
```

**响应**：
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "id": 1,
    "content": "请问这个商品有货吗？",
    "type": "text",
    "status": "pending",
    "createdAt": "2026-05-12T10:30:00Z"
  }
}
```

#### 2.3.2 商家端接口
**新增接口**：
- `GET /api/admin/customer-service/messages` - 获取客服消息列表
- `POST /api/admin/customer-service/messages/:id/reply` - 回复客服消息
- `PUT /api/admin/customer-service/messages/:id/status` - 更新消息状态

**回复消息请求**：
```json
{
  "content": "您好，这个商品目前有货，可以正常下单。",
  "type": "text"
}
```

### 2.4 数据库设计
#### 2.4.1 CustomerServiceMessage表
```prisma
model CustomerServiceMessage {
  id          Int      @id @default(autoincrement())
  userId      Int      // 用户ID
  user        User     @relation(fields: [userId], references: [id])
  orderId     Int?     // 关联订单ID（可选）
  order       Order?   @relation(fields: [orderId], references: [id])
  
  content     String   // 消息内容
  type        String   // text/image
  status      String   @default("pending") // pending/replied/read
  replyContent String? // 回复内容
  replyTime   DateTime? // 回复时间
  replyUserId Int?     // 回复人ID
  
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  
  @@index([userId])
  @@index([status])
  @@index([createdAt])
}
```

## 3. 实现步骤
### 3.1 第一阶段：数据库和后端API
1. 创建CustomerServiceMessage表
2. 实现客服服务（customerService.ts）
3. 实现客服API接口
4. 编写单元测试

### 3.2 第二阶段：用户端前端
1. 创建客服聊天页面
2. 实现消息发送功能
3. 实现消息历史查看
4. 集成客服入口

### 3.3 第三阶段：商家端前端
1. 创建客服消息管理页面
2. 实现消息列表展示
3. 实现消息回复功能
4. 实现状态管理

### 3.4 第四阶段：集成测试
1. 前后端集成测试
2. 客服消息流转测试
3. 性能优化
4. 用户验收测试

## 4. 验收标准
### 4.1 功能验收
- [ ] 用户可以发送客服消息
- [ ] 用户可以查看客服消息历史
- [ ] 商家可以查看客服消息列表
- [ ] 商家可以回复客服消息
- [ ] 客服消息状态正确流转

### 4.2 技术验收
- [ ] 客服API接口正确工作
- [ ] 客服消息数据准确
- [ ] 客服状态同步正确

### 4.3 用户体验验收
- [ ] 客服界面易于使用
- [ ] 消息发送及时
- [ ] 回复功能正常