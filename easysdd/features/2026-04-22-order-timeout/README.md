# 订单超时处理模块

## 功能概述
本模块实现了广西规划馆文创商城的订单超时处理功能，根据PRD文档ORD-002订单状态机要求，订单支付超时时间为30分钟。

## 核心功能
1. **自动超时取消**：后台定时任务每分钟检查并取消超时的待支付订单
2. **库存恢复**：超时订单的库存自动回滚
3. **优惠券返还**：超时订单使用的优惠券自动返还
4. **超时日志**：记录所有超时取消的订单信息
5. **管理接口**：提供手动触发、统计查询、日志查看等管理功能

## 文件结构
```
easysdd/features/2026-04-22-order-timeout/
├── 2026-04-22-order-timeout-design.md      # 功能设计方案
├── 2026-04-22-order-timeout-checklist.yaml # 实现清单
├── 2026-04-22-order-timeout-acceptance.md  # 验收报告
└── README.md                                # 本文件
```

## 技术实现

### 后端服务
1. **orderTimeoutService.ts** - 订单超时服务核心逻辑
2. **orderTimeoutController.ts** - 管理接口控制器
3. **orderTimeout.ts** - 路由配置

### 数据库变更
1. 订单表添加 `timeout_at` 和 `timeout_status` 字段
2. 创建 `order_timeout_logs` 超时日志表
3. 添加相关索引优化查询性能

### 集成点
1. **订单创建**：设置超时时间（createdAt + 30分钟）
2. **支付成功**：更新超时状态为'paid'
3. **订单取消**：更新超时状态为'cancelled'
4. **定时任务**：每分钟执行超时检查

## API接口

### 管理接口
- `POST /api/admin/orders/timeout/check` - 手动触发超时检查
- `GET /api/admin/orders/timeout/stats` - 获取超时统计信息
- `GET /api/admin/orders/timeout/logs` - 获取超时日志列表
- `GET /api/admin/orders/timeout/info/:id` - 获取订单超时信息
- `POST /api/admin/orders/timeout/batch-cancel` - 批量取消超时订单

## 配置说明
- **超时时间**：30分钟（可配置）
- **检查频率**：每分钟（可配置）
- **批量大小**：每次最多处理100个订单（可配置）
- **重试次数**：3次（可配置）

## 部署步骤
1. 执行数据库迁移脚本
2. 部署后端服务代码
3. 配置定时任务调度
4. 验证功能正常工作

## 监控指标
- 超时订单数量
- 取消成功率
- 任务执行时间
- 库存恢复成功率
- 优惠券返还成功率

## 告警规则
- 超时订单数量 > 100
- 取消成功率 < 95%
- 任务执行时间 > 10秒
- 库存恢复失败时告警

## 验收状态
✅ **验收通过**

所有功能已按设计实现，符合PRD要求，可以投入使用。

---

**开发时间：** 2026-04-22  
**开发人员：** AI Assistant  
**版本：** v1.0