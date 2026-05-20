---
doc_type: feature-design
title: CMS高级管理页面
version: 1.0
created: 2026-05-12
status: accepted
---

# CMS高级管理页面设计方案

## 1. 功能概述
### 1.1 功能描述
实现CMS后台三个高级管理页面：SKU管理、会员管理、管理员管理，完善后台管理功能。

### 1.2 业务价值
- 完善商品管理功能，支持SKU级别管理
- 完善用户管理功能，支持会员等级管理
- 完善系统管理功能，支持管理员账号管理

## 2. 技术方案
### 2.1 SKU管理页面 (`/views/product/sku.vue`)
#### 2.1.1 功能设计
**功能**：
- 显示商品SKU列表
- 支持SKU新增/编辑/删除
- 支持SKU规格管理
- 支持SKU库存管理

**UI组件**：
- SKU列表表格
- SKU表单对话框
- 规格选择器
- 库存输入框

#### 2.1.2 API接口
**新增接口**：
- `GET /api/admin/products/:id/skus` - 获取商品SKU列表
- `POST /api/admin/products/:id/skus` - 创建商品SKU
- `PUT /api/admin/products/:id/skus/:skuId` - 更新商品SKU
- `DELETE /api/admin/products/:id/skus/:skuId` - 删除商品SKU

### 2.2 会员管理页面 (`/views/user/member.vue`)
#### 2.2.1 功能设计
**功能**：
- 显示会员等级列表
- 支持会员等级新增/编辑/删除
- 支持会员权益配置
- 支持会员统计功能

**UI组件**：
- 会员等级列表
- 会员等级表单
- 权益配置组件
- 统计图表组件

#### 2.2.2 API接口
**新增接口**：
- `GET /api/admin/members/levels` - 获取会员等级列表
- `POST /api/admin/members/levels` - 创建会员等级
- `PUT /api/admin/members/levels/:id` - 更新会员等级
- `DELETE /api/admin/members/levels/:id` - 删除会员等级
- `GET /api/admin/members/stats` - 获取会员统计

### 2.3 管理员管理页面 (`/views/system/admin.vue`)
#### 2.3.1 功能设计
**功能**：
- 显示管理员列表
- 支持管理员新增/编辑/删除
- 支持角色权限分配
- 支持操作日志查看

**UI组件**：
- 管理员列表表格
- 管理员表单对话框
- 角色选择器
- 日志查看组件

#### 2.3.2 API接口
**新增接口**：
- `GET /api/admin/system/admins` - 获取管理员列表
- `POST /api/admin/system/admins` - 创建管理员
- `PUT /api/admin/system/admins/:id` - 更新管理员
- `DELETE /api/admin/system/admins/:id` - 删除管理员
- `GET /api/admin/system/logs` - 获取操作日志

## 3. 数据库设计
### 3.1 现有表结构
**ProductSku表**（需要确认）：
- id, productId, name, price, stock, status, createdAt, updatedAt

**MemberLevel表**（需要创建）：
- id, name, discount, minPoints, maxPoints, benefits, status, createdAt, updatedAt

**Admin表**（需要确认）：
- id, username, email, roleId, status, lastLoginAt, createdAt, updatedAt

**OperationLog表**（需要创建）：
- id, adminId, action, resource, resourceId, details, ip, createdAt

## 4. 实现步骤
### 4.1 第一阶段：后端API
1. 实现SKU管理接口
2. 实现会员管理接口
3. 实现管理员管理接口
4. 实现操作日志接口
5. 编写单元测试

### 4.2 第二阶段：前端页面
1. 创建SKU管理页面
2. 创建会员管理页面
3. 创建管理员管理页面
4. 实现权限控制
5. 编写前端测试

### 4.3 第三阶段：集成测试
1. 前后端集成测试
2. 页面功能测试
3. 权限控制测试
4. 用户验收测试

## 5. 验收标准
### 5.1 功能验收
- [x] SKU管理：可以查看、新增、编辑、删除SKU
- [x] 会员管理：可以管理会员等级和权益
- [x] 管理员管理：可以管理管理员账号和权限

### 5.2 技术验收
- [x] 所有API接口正确工作
- [x] 权限控制正确
- [x] 数据一致性保证

### 5.3 用户体验验收
- [x] 管理界面易于使用
- [x] 操作响应及时
- [x] 错误处理友好