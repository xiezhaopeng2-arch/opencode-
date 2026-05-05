# 广西规划馆文创商城 - 质量保障体系

## 概述

本文档描述了广西规划馆文创商城项目的质量保障体系，包括测试策略、发布门禁、CI/CD配置等。

## 目录结构

```
quality-assurance/
├── README.md                    # 本文件
├── CORE_TEST_COVERAGE.md        # 核心链路测试覆盖清单
├── RELEASE_CHECKLIST.md         # 发布前检查清单
├── run-tests.sh                 # 测试运行脚本
└── .github/workflows/ci.yml     # CI/CD配置
```

## 1. 核心链路测试覆盖

### 1.1 必须覆盖的核心链路
1. **登录链路**：微信授权登录、JWT Token生成与验证
2. **商品浏览链路**：商品列表、详情、分类、搜索
3. **加购链路**：添加购物车、更新数量、删除商品
4. **下单链路**：订单创建、库存扣减、金额计算
5. **CMS发货链路**：订单查询、状态更新、物流信息
6. **资产读取链路**：积分查询、优惠券查询、订单历史

### 1.2 高风险契约测试
- **订单状态机契约**：所有合法状态转换、非法转换拒绝
- **交易闭环契约**：正向流程、取消流程、退款流程、超时流程
- **库存一致性契约**：库存校验、扣减原子性、超卖防护
- **支付幂等性契约**：重复支付防护、状态一致性

## 2. 测试策略

### 2.1 测试金字塔
```
        E2E测试 (5%)
       /          \
   集成测试 (20%)
   /            \
单元测试 (75%)
```

### 2.2 测试类型
1. **单元测试**：服务层业务逻辑、状态机转换规则、工具函数
2. **集成测试**：API接口、数据库操作、外部服务Mock
3. **E2E测试**：核心用户流程、关键业务场景

### 2.3 测试优先级
- **P0（必须覆盖）**：订单状态机、库存扣减、支付幂等性、订单超时
- **P1（应该覆盖）**：购物车流程、优惠券流程、积分流程、CMS发货
- **P2（可以覆盖）**：商品搜索、用户资料、评论功能

## 3. 发布门禁标准

### 3.1 必须通过项（阻塞发布）
1. P0测试100%通过
2. 核心链路集成测试通过
3. 订单状态机契约验证通过
4. 库存一致性契约验证通过
5. 支付幂等性契约验证通过
6. 性能基准达标
7. 安全检查通过

### 3.2 建议通过项（不阻塞发布）
1. P1测试≥95%通过
2. 代码覆盖率达标
3. 所有功能验证通过
4. 文档更新完成

## 4. 测试运行

### 4.1 运行所有测试
```bash
# 使用测试脚本
./quality-assurance/run-tests.sh

# 或直接使用npm
cd creative-mall-server
npm test
```

### 4.2 运行特定类型测试
```bash
# 单元测试
./quality-assurance/run-tests.sh -t unit

# 集成测试
./quality-assurance/run-tests.sh -t integration

# 状态机测试
./quality-assurance/run-tests.sh -t state-machine

# Smoke测试
./quality-assurance/run-tests.sh -t smoke
```

### 4.3 生成覆盖率报告
```bash
./quality-assurance/run-tests.sh -c
```

## 5. Smoke测试

### 5.1 前台Smoke测试
```bash
cd creative-mall
node tests/smoke-test.js
```

### 5.2 CMS Smoke测试
```bash
cd creative-mall-cms
node tests/smoke-test.js
```

## 6. CI/CD配置

### 6.1 GitHub Actions工作流
- **测试阶段**：运行单元测试、集成测试、状态机测试
- **构建阶段**：构建项目、生成 artifacts
- **部署阶段**：部署到预发/生产环境

### 6.2 触发条件
- 推送到 `main` 或 `develop` 分支
- Pull Request 到 `main` 或 `develop` 分支

## 7. 现有测试覆盖情况

### 7.1 已有测试（通过）
- ✅ 订单状态机测试（orderStateMachine.test.ts）
- ✅ 订单服务测试（orderService.test.ts）
- ✅ 认证测试（auth.test.ts）
- ✅ 业务规则测试（business-rules.test.ts）
- ✅ 营销测试（marketing.test.ts）
- ✅ 积分服务测试（pointService.test.ts）
- ✅ 订单超时服务测试（orderTimeoutService.test.ts）
- ✅ 用户资料测试（userProfile.test.ts）
- ✅ 评论测试（review.test.ts）

### 7.2 需要修复的测试
- ❌ 购物车服务测试（cartService.test.ts）- TypeScript错误
- ❌ 商品服务测试（productService.test.ts）- TypeScript错误
- ❌ 核心用户流程测试（core-user-flow.test.ts）- TypeScript错误

### 7.3 测试缺口
- ❌ 微信登录集成测试
- ❌ 支付流程集成测试
- ❌ CMS发货流程测试
- ❌ 库存并发测试
- ❌ 优惠券使用流程测试
- ❌ 积分使用流程测试

## 8. 质量指标

### 8.1 测试覆盖率目标
- 核心业务逻辑：≥80%
- 状态机代码：100%
- API控制器：≥70%

### 8.2 性能基准
- API响应时间：P95 < 500ms
- 数据库查询：P95 < 100ms
- 并发处理：支持100并发用户

### 8.3 质量门禁
- P0测试通过率：100%
- P1测试通过率：≥95%
- P2测试通过率：≥80%

## 9. 维护指南

### 9.1 添加新测试
1. 确定测试类型（单元/集成/E2E）
2. 遵循现有测试模式
3. 确保测试独立性和可重复性
4. 添加必要的Mock和Stub

### 9.2 修复测试失败
1. 检查测试环境
2. 验证Mock配置
3. 检查依赖版本
4. 更新测试数据

### 9.3 更新测试覆盖
1. 定期审查测试覆盖
2. 识别新的测试缺口
3. 优先覆盖高风险区域
4. 更新测试文档

## 10. 紧急发布流程

### 10.1 紧急发布条件
- 严重安全漏洞
- 数据丢失风险
- 核心功能不可用
- 性能严重下降

### 10.2 简化流程
1. 快速验证核心功能
2. 简化测试（只验证必须通过项）
3. 快速部署
4. 密切监控
5. 准备快速回滚

## 11. 相关文档

- [核心链路测试覆盖清单](./CORE_TEST_COVERAGE.md)
- [发布前检查清单](./RELEASE_CHECKLIST.md)
- [CI/CD配置](../.github/workflows/ci.yml)
- [测试运行脚本](./run-tests.sh)

## 12. 联系方式

如有质量问题或建议，请联系：
- 质量保障团队：quality@example.com
- 技术负责人：tech-lead@example.com