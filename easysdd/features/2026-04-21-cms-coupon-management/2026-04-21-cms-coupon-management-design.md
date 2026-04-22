---
doc_type: feature-design
title: CMS优惠券管理功能完善
version: 1.0
created: 2026-04-21
status: draft
---

# CMS优惠券管理功能完善设计方案

## 需求摘要
CMS管理后台的优惠券管理功能目前只是界面展示，创建和编辑按钮只显示提示消息，没有实际的后端API调用来实现优惠券的增删改查功能。核心行为是管理员能够在CMS后台创建新优惠券、编辑现有优惠券、删除优惠券，并能够查看优惠券列表。明确的"不做什么"：不支持批量导入导出优惠券、不支持优惠券模板功能、不支持优惠券使用统计报表。

## 设计方案

### 后端API接口
1. 获取优惠券列表（已存在）
   - GET /api/admin/coupons
   - 查询参数：page, pageSize
   - 返回：{ list: Coupon[], pagination: { total, page, pageSize } }

2. 创建优惠券
   - POST /api/admin/coupons
   - 请求体：{ name, type, value, minAmount, totalCount, startTime, endTime, status }
   - 返回：创建的优惠券对象

3. 更新优惠券
   - PUT /api/admin/coupons/{id}
   - 请求体：{ name, type, value, minAmount, totalCount, startTime, endTime, status }
   - 返回：更新后的优惠券对象

4. 删除优惠券
   - DELETE /api/admin/coupons/{id}
   - 请求体：{}
   - 返回：{ success: true }

### 数据库模型
基于现有的优惠券系统，无需修改数据库模型。现有的coupons表已经包含所有必要字段：
- id (PK, INT, AUTO_INCREMENT)
- code (VARCHAR(50), UNIQUE) - 优惠券码
- name (VARCHAR(100)) - 优惠券名称
- discount_type (ENUM('fixed', 'percentage')) - 折扣类型
- discount_value (DECIMAL(10,2)) - 折扣值
- min_amount (DECIMAL(10,2)) - 起用金额
- start_time (DATETIME) - 开始时间
- end_time (DATETIME) - 结束时间
- usage_limit (INT) - 使用次数限制
- used_count (INT) - 已使用次数
- status (ENUM('active', 'inactive', 'expired')) - 状态

### 前端界面交互
1. 优惠券列表页面（views/marketing/coupon.vue）
   - 现有表格展示优惠券列表功能正常
   - 需要修改handleCreate()方法，调用实际的创建API
   - 需要修改handleEdit()方法，调用实际的编辑API
   - 现有handleDelete()方法需要调用实际的删除API（目前仅在前端删除）

2. 创建优惠券弹窗
   - 需要新增表单验证和提交逻辑
   - 表单字段：优惠券名称、类型、面值、最低消费、发放数量、有效期、状态

3. 编辑优惠券弹窗
   - 基于创建优惠券弹窗，但需要回显现有数据
   - 表单提交时调用更新API

### 安全考虑
1. 数据验证：前端和后端均需进行输入验证
2. 权限控制：仅管理员可以访问这些接口
3. 防止CSRF：使用现有的认证机制
4. 数据一致性：使用事务处理确保操作的原子性

## 验收标准
1. 管理员可以在CMS后台点击"新增优惠券"按钮，填写表单后成功创建优惠券
2. 管理员可以在优惠券列表中点击"编辑"按钮，修改优惠券信息后成功更新
3. 管理员可以在优惠券列表中点击"删除"按钮，确认后成功删除优惠券
4. 创建和编辑操作后，优惠券列表能够实时更新显示最新数据
5. 表单填写时能够进行必要的验证（如必填项、数值范围等）
6. 后端API能够正确处理创建、更新和删除请求
7. 数据库操作具备事务一致性
8. 前端界面友好，提供清晰的操作反馈

## 推进步骤
1. 后端：在couponController.ts中添加创建、更新、删除优惠券的API接口
2. 后端：在routes/coupon.ts中添加对应的路由规则
3. 前端：修改creative-mall-cms/src/views/marketing/coupon.vue中的handleCreate()方法，调用实际创建API
4. 前端：修改creative-mall-cms/src/views/marketing/coupon.vue中的handleEdit()方法，调用实际更新API
5. 前端：修改creative-mall-cms/src/views/marketing/coupon.vue中的handleDelete()方法，调用实际删除API
6. 前端：添加创建和编辑优惠券的表单验证逻辑
7. 前端：实现创建和编辑优惠券的弹窗表单
8. 编写单元测试和集成测试
9. 进行功能验收测试
10. 部署到测试环境进行验证
11. 上线到生产环境