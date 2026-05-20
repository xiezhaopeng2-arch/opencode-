---
doc_type: feature-design
title: 技术债务处理
version: 2.0
created: 2026-05-12
updated: 2026-05-12
status: approved
explore-ref: 2026-05-12-explore-technical-debt-scan.md
---

# 技术债务处理设计方案

## 1. 功能概述
### 1.1 功能描述
处理项目中的技术债务，基于2026-05-12全项目扫描结果，实际债务为Mock数据清理和TypeScript类型定义完善两类。
代码重复标签和错误处理架构经扫描确认已就绪，无需修复。

### 1.2 业务价值
- 提高代码质量和可维护性
- 消除Mock数据导致的支付/地址功能风险
- 提升TypeScript类型安全，减少运行时类型错误

## 2. 技术方案

### 2.1 代码重复修复 → **跳过**
经扫描确认 `detail.vue` 已只有1个 `<script setup>` 和1个 `<style>`，此项债务已消除。

### 2.2 Mock数据清理
#### 2.2.1 问题识别（扫描修正）

实际Mock位置（与设计初版不同——payService/authService 已是真实实现）：

| 文件 | 行号 | 问题 |
|------|------|------|
| `services/bannerService.ts` | 4-26, 48-54 | 数据库空时fallback返回mockBanners硬编码数组 |
| `services/orderService.ts` | 394-401 | 微信支付参数使用 `mock_prepay_`、`mock_pay_sign` |
| `pages/user/address.vue` | 337-358 | catch块中静默回退到mock数据（API失败不报错） |

#### 2.2.2 解决方案

**bannerService.ts**：移除mockBanners，DB无数据时返回空数组 `[]`，由前端展示空状态
**orderService.ts**：支付参数生成逻辑已由 `payService.ts` 完整实现（微信统一下单+签名+证书），删除orderService中的Mock支付参数代码块
**address.vue**：移除catch块中的模拟保存成功逻辑，改为用户可见的错误提示

#### 2.2.3 实施步骤
1. 清理bannerService Mock fallback
2. 清理orderService Mock支付参数
3. 修正address.vue异常回退逻辑
4. 验证各页面功能正常

### 2.3 错误处理完善 → **跳过**
经扫描确认架构完整：27个route文件通过controllers层统一处理错误（handler内try/catch + 全局errorHandler中间件）。route层不需要额外包裹。

### 2.4 类型定义完善
#### 2.4.1 问题识别
全项目112处 `: any` 使用，按优先级分4类：

| 优先级 | 模式 | 数量 | 目标 |
|--------|------|------|------|
| 高 | `catch (error: any)` | ~40处 | 改为 `unknown` |
| 中 | `const where: any = {}` (Prisma) | ~20处 | 改为Prisma类型 |
| 中 | 服务方法参数 `data: any` | ~15处 | 补充接口类型 |
| 低 | 测试工具类型守卫 | ~10处 | 保留不动 |

#### 2.4.2 实施步骤
1. 高优先级：所有catch块 `error: any` → `error: unknown`，添加类型守卫
2. 中优先级：Prisma where子句改为具体类型，核心服务方法参数补充接口
3. 低优先级：测试工具文件保持不动
4. TypeScript编译检查通过

## 3. 实现步骤
### 3.1 第一阶段：Mock数据清理
1. 清理 bannerService.ts Mock fallback
2. 清理 orderService.ts Mock 支付参数块
3. 修正 address.vue 异常回退逻辑
4. 功能验证

### 3.2 第二阶段：类型定义完善（`: any` 修复）
1. 高优先：catch块 `error: any` → `unknown`
2. 中优先：Prisma where + 服务参数类型补充
3. TypeScript编译验证

## 4. 验收标准
### 4.1 功能验收
- [x] 代码重复问题（已确认无此债务）
- [ ] Mock数据（bannerService/orderService/address.vue三处）清理完毕
- [x] 错误处理机制（已确认架构完整）
- [ ] `: any` 高/中优先级类型修复完成，`tsc --noEmit` 通过

### 4.2 技术验收
- [ ] Mock替换后功能正常（banner/支付/地址）
- [ ] 类型修复后编译通过
- [ ] 不改变现有业务逻辑
- [ ] 不引入新bug

### 4.3 禁止事项
- ❌ 不修改测试工具文件（mockPrisma.ts / prisma-mock.ts / mock.d.ts）
- ❌ 不修改 payService.ts / authService.ts（已是真实实现）
- ❌ 不在routes层重复添加错误处理
- ❌ 不重写核心业务逻辑