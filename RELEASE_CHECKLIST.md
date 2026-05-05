# 发布前检查清单

基于交易闭环和高风险契约，覆盖核心链路、状态机、支付安全。

## 一、后端服务检查 (creative-mall-server)

### 1.1 单元测试 ✓ 核心业务规则已覆盖
```bash
cd creative-mall-server && npm test
```

| 链路 | 测试文件 | 覆盖状态 |
|------|----------|----------|
| 订单状态机 | `tests/orderStateMachine.test.ts` | ✓ 7状态流转 |
| 业务规则 | `tests/business-rules.test.ts` | ✓ 库存/金额/超时/幂等 |
| 核心用户流 | `tests/core-user-flow.test.ts` | ✓ 交易闭环（mock） |
| 购物车服务 | `tests/cartService.test.ts` | ✓ 添加/更新/删除 |
| 商品服务 | `tests/productService.test.ts` | ✓ 列表/详情/SKU |
| 积分服务 | `tests/pointService.test.ts` | ✓ 兑换/余额检查 |
| 订单服务 | `tests/orderService.test.ts` | ✓ 状态机验证 |
| 营销服务 | `tests/marketing.test.ts` | ✓ 优惠券模板CRUD |
| 用户服务 | `tests/userProfile.test.ts` | ✓ 资料/地址管理 |
| 评论服务 | `tests/review.test.ts` | ✓ 创建/删除/统计 |
| 超时服务 | `tests/orderTimeoutService.test.ts` | ✓ 超时检查/取消 |

**最低通过条件**: `business-rules.test.ts` 必须通过  
**当前状态**: 133个测试通过，10个测试套件通过

### 1.2 API 健康检查
```bash
curl http://localhost:3000/api/health/check
```

必须返回: `{ status: 'ok' }`

### 1.3 核心交易链路检查

| API | 方法 | 检查点 |
|-----|------|--------|
| 登录 | POST /api/auth/login | 返回 token |
| 商品列表 | GET /api/products | 返回商品数组 |
| 商品详情 | GET /api/products/:id | 返回完整商品信息 |
| 购物车添加 | POST /api/cart/add | 返回购物车项 |
| 订单创建 | POST /api/orders | 返回订单号+金额 |
| 支付 | POST /api/pay/prepay | 返回支付参数 |
| CMS 发货 | POST /api/admin/orders/:id/ship | 状态变更为待收货 |
| 确认收货 | POST /api/orders/:id/receive | 状态变更为已完成 |

### 1.4 状态机契约检查

```bash
# 待支付 -> 已取消 (取消/超时)
curl -X POST /api/orders/1/cancel

# 待支付 -> 待发货 (支付)
curl -X POST /api/orders/1/pay

# 待发货 -> 待收货 (发货)
curl -X POST /api/admin/orders/1/ship

# 待收货 -> 已完成 (确认收货)
curl -X POST /api/orders/1/receive
```

**禁止状态转换** (违反则 Bug):
- 已完成 → 任何状态
- 已取消 → 任何状态
- 待支付 → 直接完成

### 1.5 高风险契约检查

| 契约 | 测试点 | 预期 |
|------|--------|------|
| 库存并发 | 超库存下单 | 拒绝 |
| 支付幂等 | 重复支付 | 拒绝 |
| 金额篡改 | 订单金额=0/负数 | 拒绝 |
| 超时取消 | 30分钟未支付 | 自动取消 |
| 积分计算 | 订单完成发放积分 | 正确 |

## 二、前台检查 (creative-mall)

### 2.1 构建检查
```bash
cd creative-mall && npm run build:h5
```

必须无错误编译通过

### 2.2 Smoke 检查
```powershell
# 启动后运行
.\scripts\smoke-test-fe.ps1
```

| 页面 | 检查 |
|------|------|
| 首页 | banner, 商品列表加载 |
| 分类 | 分类筛选正常 |
| 商品详情 | 价格, 库存显示 |
| 购物车 | 商品勾选, 数量修改 |
| 订单确认 | 地址选择, 优惠券 |
| 用户中心 | 订单列表 |

### 2.3 登录流程检查
1. 微信授权跳转
2. 授权回调携带 code
3. token 存储到本地存储
4. token 过期后跳转登录页

## 三、CMS 检查 (creative-mall-cms)

### 3.1 构建检查
```bash
cd creative-mall-cms && npm run build
```

必须无错误编译通过

### 3.2 Smoke 检查
```powershell
.\scripts\smoke-test-cms.ps1
```

必须通过以上所有检查

| 模块 | 检查 |
|------|------|
| 登录 | admin token 验证 |
| 商品管理 | CRUD 正常 |
| 订单管理 | 状态筛选, 发货操作 |
| 优惠券 | 发放, 核销 |
| 促销 | 活动创建 |

### 3.3 权限检查
- 未登录访问重定向登录页
- 普通用户无法访问管理员页面

## 四、数据库与基础设施

### 4.1 数据库检查
- [ ] Prisma Migrate 已执行
- [ ] 种子数据已导入
- [ ] 订单状态表正确初始化

### 4.2 Redis 检查
- [ ] 连接正常
- [ ] Session 存储正常
- [ ] 缓存生效

### 4.3 日志检查
- [ ] 订单状态变更记录到 `OrderStatusHistory`
- [ ] 关键操作有审计日志

## 五、部署门禁

### 执行顺序

```bash
# 1. 后端测试
cd creative-mall-server && npm test

# 2. 后端构建
cd creative-mall-server && npm run build

# 3. 前端构建
cd creative-mall && npm run build:h5

# 4. CMS 构建
cd creative-mall-cms && npm run build

# 5. API 健康检查
curl http://localhost:3000/api/health/check

# 6. Smoke 检查 (可选, 需要服务运行)
.\scripts\smoke-test-cms.ps1
.\scripts\smoke-test-fe.ps1
```

### 通过标准

| 项目 | 必须通过 | 可选 |
|------|----------|------|
| 后端单元测试 | ✓ | |
| 后端构建 | ✓ | |
| 前端构建 | ✓ | |
| CMS 构建 | ✓ | |
| API 健康 | ✓ | |
| Smoke 检查 | | ✓ |
| TypeScript 编译 | ✓ | |

## 六、回滚预案

### 回滚条件
- 核心链路不可用 (登录/下单/支付)
- 状态机违反契约
- 数据不一致

### 回滚操作
```bash
# Docker 环境
docker-compose -f docker-compose.prod.yml down
docker-compose -f docker-compose.prod.yml up -d

# 数据库回滚
cd creative-mall-server && npx prisma migrate resolve --rolledback
```

---

**版本**: v1.1.0  
**更新日期**: 2026-04-23  
**测试状态**: 133个测试通过，覆盖核心交易链路