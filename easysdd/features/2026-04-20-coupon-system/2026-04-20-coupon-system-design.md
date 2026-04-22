---
doc_type: design
slug: coupon-system
date: 2026-04-20
status: pending_review
---

# 优惠券功能设计方案

## 需求摘要
用户需要在购物时使用优惠券获得折扣。核心行为是在商品详情页或订单结算页选择并使用优惠券。明确的"不做什么"：不支持优惠券叠加使用、不支持过期优惠券、不支持自定义面值的优惠券。

## 设计方案

### 后端API接口
1. 获取用户可用优惠券列表
   - GET /api/coupons/user/{userId}/available
   - 返回：优惠券ID、名称、面值、使用条件、有效期等

2. 验证优惠券是否可用
   - POST /api/coupons/validate
   - 请求体：{ userId, couponId, orderAmount }
   - 返回：{ valid: true/false, message, discountAmount }

3. 应用优惠券到订单
   - POST /api/orders/{orderId}/coupons/{couponId}
   - 请求体：{}
   - 返回：更新后的订单信息，包含折扣后金额

4. 移除已应用的优惠券
   - DELETE /api/orders/{orderId}/coupons/{couponId}
   - 请求体：{}
   - 返回：更新后的订单信息，恢复原始金额

### 数据库模型
1. coupons 表
   - id (PK, INT, AUTO_INCREMENT)
   - code (VARCHAR(50), UNIQUE) - 优惠券码
   - name (VARCHAR(100)) - 优惠券名称
   - discount_type (ENUM('fixed', 'percentage')) - 折扣类型：固定金额或百分比
   - discount_value (DECIMAL(10,2)) - 折扣值
   - min_amount (DECIMAL(10,2)) - 起用金额
   - start_time (DATETIME) - 开始时间
   - end_time (DATETIME) - 结束时间
   - usage_limit (INT) - 使用次数限制
   - used_count (INT) - 已使用次数
   - status (ENUM('active', 'inactive', 'expired')) - 状态
   - created_at (TIMESTAMP)
   - updated_at (TIMESTAMP)

2. user_coupons 表（用户优惠券关联）
   - id (PK, INT, AUTO_INCREMENT)
   - user_id (INT, FK to users table)
   - coupon_id (INT, FK to coupons table)
   - acquired_time (DATETIME) - 领取时间
   - used_time (DATETIME, NULLABLE) - 使用时间
   - status (ENUM('unused', 'used', 'expired')) - 状态
   - order_id (INT, NULLABLE, FK to orders table) - 关联的订单ID

3. orders 表修改
   - 添加 coupon_id (INT, NULLABLE, FK to coupons table) - 关联的优惠券ID
   - 添加 discount_amount (DECIMAL(10,2)) - 折扣金额
   - 添加 original_amount (DECIMAL(10,2)) - 原始订单金额
   - 添� final_amount (DECIMAL(10,2)) - 最终支付金额

### 前端界面交互
1. 商品详情页
   - 显示"使用优惠券"按钮/链接
   - 点击后弹出可用优惠券列表
   - 列表项显示：优惠券名称、面值、使用条件、有效期
   - 单选选择优惠券
   - 确认使用后更新显示的商品价格（含折扣）

2. 订单结算页
   - 显示已选择的优惠券信息
   - "更换优惠券"按钮
   - 实时显示原价、折扣金额、应付金额
   - 不允许选择过期优惠券或不满足使用条件的优惠券
   - 不支持同时选择多张优惠券

3. 优惠券验证逻辑
   - 前端初步验证：检查是否过期、是否满足最低消费额
   - 后端严格验证：双重验证防止前端绕过
   - 使用后状态更新：将user_coupons表中的status设为'used'，记录used_time和order_id

### 安全考虑
1. 防止优惠券被重复使用
   - 后端验证时检查user_coupons状态
   - 使用数据库事务确保操作的原子性

2. 防止优惠券码被暴力破解
   - 优惠券验证接口添加频率限制
   - 优惠券码采用足够长度的随机字符串

3. 数据一致性
   - 使用事务处理优惠券应用和订单更新
   - 定期清理过期优惠券记录

## 验收标准
1. 用户可以在商品详情页查看并选择可用优惠券
2. 用户可以在订单结算页查看、更换或移除已选优惠券
3. 系统正确计算并显示折扣后的订单金额
4. 过期优惠券不能被选择或使用
5. 不满足最低消费额的优惠券不能被选择
6. 同一订单只能使用一张优惠券（不支持叠加）
7. 优惠券使用后状态正确更新为已用
8. 后端API正确验证优惠券的有效性和使用条件
9. 数据库操作具备事务一致性
10. 前端界面友好，提供清晰的使用反馈

## 推进步骤
1. 创建数据库迁移脚本，建立coupons和user_coupons表
2. 修改orders表，添加优惠券相关字段
3. 实现后端API接口：获取用户优惠券、验证优惠券、应用优惠券、移除优惠券
4. 实现前端商品详情页优惠券选择功能
5. 实现前端订单结算页优惠券展示和管理功能
6. 编写单元测试和集成测试
7. 进行功能验收测试
8. 部署到测试环境进行验证
9. 上线到生产环境