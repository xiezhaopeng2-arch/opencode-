---
doc_type: feature-design
title: 用户体验页面
version: 1.0
created: 2026-05-12
status: draft
---

# 用户体验页面设计方案

## 1. 功能概述
### 1.1 功能描述
实现四个用户体验页面：收藏页面、足迹页面、消息通知页、积分明细页，提升用户体验。

### 1.2 业务价值
- 提升用户体验，提供完整的用户中心功能
- 增加用户粘性，方便用户查看历史记录
- 提高用户参与度，及时查看系统消息

## 2. 技术方案
### 2.1 收藏页面 (`/pages/user/collect.vue`)
#### 2.1.1 功能设计
**功能**：
- 显示用户收藏的商品列表
- 支持取消收藏
- 支持商品详情跳转
- 支持下拉刷新和上拉加载

**UI组件**：
- 商品卡片列表
- 取消收藏按钮
- 加载状态组件
- 空状态组件

#### 2.1.2 API接口
**现有接口**（需要确认）：
- `GET /api/collection/list` - 获取收藏列表
- `DELETE /api/collection/remove` - 删除收藏

### 2.2 足迹页面 (`/pages/user/footprint.vue`)
#### 2.2.1 功能设计
**功能**：
- 显示用户浏览历史
- 支持清除历史记录
- 支持商品详情跳转
- 支持按时间分组

**UI组件**：
- 历史记录列表
- 清除按钮
- 时间分组标题
- 加载状态组件

#### 2.2.2 API接口
**新增接口**：
- `GET /api/footprint/list` - 获取浏览历史
- `DELETE /api/footprint/clear` - 清除浏览历史

### 2.3 消息通知页 (`/pages/user/message.vue`)
#### 2.3.1 功能设计
**功能**：
- 显示系统消息列表
- 支持消息已读/未读状态
- 支持消息详情查看
- 支持消息删除

**UI组件**：
- 消息列表组件
- 消息详情弹窗
- 已读/未读状态切换
- 消息删除按钮

#### 2.3.2 API接口
**新增接口**：
- `GET /api/user/messages` - 获取用户消息
- `PUT /api/user/messages/:id/read` - 标记消息已读
- `DELETE /api/user/messages/:id` - 删除消息

### 2.4 积分明细页 (`/pages/user/points.vue`)
#### 2.4.1 功能设计
**功能**：
- 显示积分交易记录
- 显示积分余额
- 支持筛选和搜索
- 支持分页加载

**UI组件**：
- 积分余额卡片
- 交易记录列表
- 筛选组件
- 搜索组件

#### 2.4.2 API接口
**现有接口**（需要确认）：
- `GET /api/points/detail` - 获取积分明细
- `GET /api/points/balance` - 获取积分余额

### 2.5 后端API扩展
#### 2.5.1 浏览历史服务
```typescript
// footprintService.ts
async getUserFootprint(userId: number, page: number, pageSize: number) {
  return await prisma.footprint.findMany({
    where: { userId },
    include: { product: true },
    orderBy: { createdAt: 'desc' },
    skip: (page - 1) * pageSize,
    take: pageSize
  });
}
```

#### 2.5.2 消息服务
```typescript
// messageService.ts
async getUserMessages(userId: number, page: number, pageSize: number) {
  return await prisma.message.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    skip: (page - 1) * pageSize,
    take: pageSize
  });
}
```

## 3. 实现步骤
### 3.1 第一阶段：后端API
1. 实现足迹服务（footprintService.ts）
2. 实现消息服务（messageService.ts）
3. 扩展积分服务
4. 实现新的API接口
5. 编写单元测试

### 3.2 第二阶段：用户端前端
1. 创建收藏页面
2. 创建足迹页面
3. 创建消息通知页
4. 创建积分明细页
5. 集成到用户中心

### 3.3 第三阶段：集成测试
1. 前后端集成测试
2. 页面功能测试
3. 性能优化
4. 用户验收测试

## 4. 验收标准
### 4.1 功能验收
- [ ] 收藏页面：可以查看收藏列表，可以取消收藏
- [ ] 足迹页面：可以查看浏览历史，可以清除历史
- [ ] 消息通知页：可以查看消息列表，可以标记已读
- [ ] 积分明细页：可以查看积分记录，可以查看余额

### 4.2 技术验收
- [ ] 所有API接口正确工作
- [ ] 页面渲染正确
- [ ] 分页功能正常

### 4.3 用户体验验收
- [ ] 页面加载速度快
- [ ] 操作响应及时
- [ ] 界面美观易用