---
doc_type: feature-design
title: CMS管理页面
version: 1.0
created: 2026-05-12
status: draft
---

# CMS管理页面设计方案

## 1. 功能概述
### 1.1 功能描述
实现CMS后台缺失的三个核心管理页面：分类管理、轮播管理、售后管理，解决商家无法在后台管理这些功能的问题。

### 1.2 业务价值
- 完善CMS后台功能，提升运营效率
- 提供可视化管理界面，降低运营门槛
- 提高管理效率，减少人工操作
- 确保数据一致性，避免错误操作

### 1.3 技术栈
- CMS：Vue3 + Element Plus
- 后端：Node.js + Koa + TypeScript
- 数据库：MySQL + Prisma ORM

## 2. 技术方案
### 2.1 分类管理页面 (`/views/product/category.vue`)
#### 2.1.1 功能设计
**功能**：
- 显示商品分类列表
- 支持分类新增/编辑/删除
- 支持分类排序
- 支持分类状态管理（启用/禁用）
- 支持分类搜索

**UI组件**：
- 分类表格组件
- 分类表单对话框
- 排序拖拽组件
- 状态切换组件
- 搜索组件

**页面逻辑**：
```typescript
// 分类状态枚举
enum CategoryStatus {
  ACTIVE = 1,   // 启用
  INACTIVE = 0  // 禁用
}
```

#### 2.1.2 API接口
**现有接口**（需要确认）：
- `GET /api/categories` - 获取分类列表
- `POST /api/categories` - 创建分类
- `PUT /api/categories/:id` - 更新分类
- `DELETE /api/categories/:id` - 删除分类

**新增接口**：
- `PUT /api/categories/:id/status` - 更新分类状态
- `PUT /api/categories/sort` - 更新分类排序

### 2.2 轮播管理页面 (`/views/marketing/banner.vue`)
#### 2.2.1 功能设计
**功能**：
- 显示轮播图列表
- 支持轮播图上传/编辑/删除
- 支持轮播图排序
- 支持轮播图跳转链接配置
- 支持轮播图状态管理

**UI组件**：
- 轮播图表格组件
- 轮播图表单对话框
- 图片上传组件
- 排序拖拽组件
- 链接配置组件

#### 2.2.2 API接口
**现有接口**（需要确认）：
- `GET /api/banners` - 获取轮播图列表
- `POST /api/banners` - 创建轮播图
- `PUT /api/banners/:id` - 更新轮播图
- `DELETE /api/banners/:id` - 删除轮播图

**新增接口**：
- `PUT /api/banners/sort` - 更新轮播图排序
- `PUT /api/banners/:id/status` - 更新轮播图状态

### 2.3 售后管理页面 (`/views/order/refund.vue`)
#### 2.3.1 功能设计
**功能**：
- 显示退款申请列表
- 支持退款状态筛选
- 支持退款审核（同意/拒绝）
- 支持查看退款详情
- 支持退款统计

**UI组件**：
- 退款列表表格组件
- 退款详情弹窗
- 审核对话框
- 筛选组件
- 统计图表组件

#### 2.3.2 API接口
**现有接口**（需要确认）：
- `GET /api/admin/orders/refund/list` - 获取退款列表
- `POST /api/admin/orders/:id/refund` - 审核退款

**新增接口**：
- `GET /api/admin/orders/refund/stats` - 获取退款统计
- `GET /api/admin/orders/refund/:id/detail` - 获取退款详情

### 2.4 后端API扩展
#### 2.4.1 分类管理API
**扩展分类服务**（categoryService.ts）：
```typescript
// 更新分类状态
async updateCategoryStatus(id: number, status: number) {
  return await prisma.category.update({
    where: { id },
    data: { status }
  });
}

// 更新分类排序
async updateCategorySort(sortData: Array<{id: number, sort: number}>) {
  const updates = sortData.map(item => 
    prisma.category.update({
      where: { id: item.id },
      data: { sort: item.sort }
    })
  );
  return await prisma.$transaction(updates);
}
```

#### 2.4.2 轮播管理API
**扩展轮播服务**（bannerService.ts）：
```typescript
// 更新轮播图状态
async updateBannerStatus(id: number, status: number) {
  return await prisma.banner.update({
    where: { id },
    data: { status }
  });
}

// 更新轮播图排序
async updateBannerSort(sortData: Array<{id: number, sort: number}>) {
  const updates = sortData.map(item => 
    prisma.banner.update({
      where: { id: item.id },
      data: { sort: item.sort }
    })
  );
  return await prisma.$transaction(updates);
}
```

#### 2.4.3 售后管理API
**扩展订单服务**（orderService.ts）：
```typescript
// 获取退款统计
async getRefundStats() {
  const stats = await prisma.order.groupBy({
    by: ['status'],
    where: {
      status: { in: [6, 7] } // 退款中、已退款
    },
    _count: {
      id: true
    },
    _sum: {
      payAmount: true
    }
  });
  
  return stats;
}
```

## 3. 数据库变更
### 3.1 现有表结构
**Category表**（现有）：
- id, name, parentId, sort, status, image, description, createdAt, updatedAt

**Banner表**（现有）：
- id, title, image, link, sort, status, startTime, endTime, createdAt, updatedAt

**Order表**（现有）：
- id, orderNo, userId, status, payAmount, refundReason, refundTime, refundAmount, refundStatus

### 3.2 需要确认的字段
1. **Category表**：是否需要增加description字段
2. **Banner表**：是否需要增加linkType字段（链接类型）
3. **Order表**：是否需要增加refundOperatorId字段

## 4. 测试计划
### 4.1 单元测试
#### 4.1.1 分类管理测试
- 测试分类CRUD操作
- 测试分类状态更新
- 测试分类排序更新

#### 4.1.2 轮播管理测试
- 测试轮播图CRUD操作
- 测试轮播图状态更新
- 测试轮播图排序更新

#### 4.1.3 售后管理测试
- 测试退款列表查询
- 测试退款审核操作
- 测试退款统计查询

### 4.2 集成测试
#### 4.2.1 页面集成测试
- 测试分类管理页面渲染
- 测试轮播管理页面渲染
- 测试售后管理页面渲染

#### 4.2.2 API集成测试
- 测试分类管理API
- 测试轮播管理API
- 测试售后管理API

### 4.3 用户验收测试
#### 4.3.1 功能测试
- 测试完整分类管理流程
- 测试完整轮播管理流程
- 测试完整售后管理流程

#### 4.3.2 性能测试
- 测试页面加载速度
- 测试API响应时间
- 测试大数据量处理

## 5. 实现步骤
### 5.1 第一阶段：后端API
1. 扩展分类服务（categoryService.ts）
2. 扩展轮播服务（bannerService.ts）
3. 扩展订单服务（orderService.ts）
4. 实现新的API接口
5. 编写单元测试

### 5.2 第二阶段：分类管理页面
1. 创建分类管理页面（category.vue）
2. 实现分类表格组件
3. 实现分类表单对话框
4. 实现分类状态管理
5. 实现分类排序功能

### 5.3 第三阶段：轮播管理页面
1. 创建轮播管理页面（banner.vue）
2. 实现轮播图表格组件
3. 实现轮播图表单对话框
4. 实现图片上传功能
5. 实现轮播图排序功能

### 5.4 第四阶段：售后管理页面
1. 创建售后管理页面（refund.vue）
2. 实现退款列表表格
3. 实现退款详情弹窗
4. 实现退款审核功能
5. 实现退款统计功能

### 5.5 第五阶段：集成和测试
1. 前后端集成测试
2. 页面功能测试
3. 性能优化
4. 用户验收测试

## 6. 风险与应对
### 6.1 技术风险
1. **数据一致性风险**
   - 应对：实现操作日志，记录所有管理操作
2. **权限控制风险**
   - 应对：使用现有的权限中间件，确保只有管理员可以操作
3. **性能风险**
   - 应对：实现分页查询，避免一次性加载大量数据

### 6.2 业务风险
1. **误操作风险**
   - 应对：实现操作确认对话框，防止误删除
2. **数据丢失风险**
   - 应对：实现数据备份和恢复功能
3. **用户体验风险**
   - 应对：简化操作流程，提供清晰的错误提示

## 7. 验收标准
### 7.1 功能验收
- [ ] 分类管理：可以新增、编辑、删除、排序、状态管理分类
- [ ] 轮播管理：可以新增、编辑、删除、排序、状态管理轮播图
- [ ] 售后管理：可以查看退款列表、审核退款、查看退款详情

### 7.2 技术验收
- [ ] 所有API接口正确工作
- [ ] 页面渲染正确，无样式问题
- [ ] 权限控制正确，只有管理员可以操作
- [ ] 数据一致性得到保证

### 7.3 用户体验验收
- [ ] 操作流程简单易懂
- [ ] 错误处理友好
- [ ] 响应速度符合要求
- [ ] 界面美观，符合设计规范