---
doc_type: explore
type: spike
title: 技术债务全项目扫描
created: 2026-05-12
confidence: high
tags: [technical-debt, mock, error-handling, typescript]
status: active
---

# 技术债务全项目扫描 - 速答

**核心结论**：设计文档中列出的4项技术债务，实际状态与设计预期有重大偏差——
1. **detail.vue 重复标签**：已修复，无需处理
2. **Mock 数据**：payService/authService 无Mock（设计误报），真正Mock在bannerService(DB空时fallback)、orderService(微信支付参数mock)、address.vue(异常回退mock)
3. **错误处理**：controllers层普遍有try/catch，routes层通过controllers间接覆盖，无需在routes层重复添加
4. **`: any` 类型**：112处，需按优先级分4类处理（catch块→Prisma where→服务参数→工具函数）

**建议实施顺序**：Mock清理 → `: any` 类型修复 → 错误处理标准化，detail.vue重复标签已解决跳过。

---

## 关键证据

### 1. detail.vue 无重复标签

- **文件**：`creative-mall/src/pages/product/detail.vue`
- **证据**：第125行 `<script setup lang="ts">`（唯一script），第401行 `<style lang="scss" scoped>`（唯一style），全文522行无第二个script/style标签
- **结论**：设计文档「存在重复的script和style标签」的判定不成立，此项债务已消除

### 2. Mock 数据实际分布

| 文件 | 行号 | 类型 | 描述 |
|------|------|------|------|
| `creative-mall-server/src/services/bannerService.ts` | 4-26, 48-54 | 数据库空时fallback | mockBanners数组，当prisma返回空时降级使用 |
| `creative-mall-server/src/services/orderService.ts` | 394-401 | 微信支付参数Mock | `prepay_id=mock_prepay_${orderId}`, `paySign: 'mock_pay_sign'` |
| `creative-mall/src/pages/user/address.vue` | 337-358 | 异常回退Mock | catch块注释"模拟保存成功"，API失败时本地构造假数据 |

- **payService.ts**：已被设计文档误报为Mock——文件477行，包含完整微信支付统一下单、签名生成、证书调用逻辑（行24-90），是真实实现
- **authService.ts**：已被设计文档误报为Mock——文件165行，通过Prisma操作数据库 + bcrypt密码验证 + JWT生成，是真实实现
- **mockPrisma.ts / prisma-mock.ts / mock.d.ts**：Jest测试工具（类型安全的Prisma mock工厂），应保留不动

### 3. 错误处理现状

- **routes层**：27个路由文件中，仅 `routes/order.ts`(行25-37, 47-63) 在route层额外包裹了try/catch
- **controllers层**：所有路由调用的controllers（如 `controllers/orderController.ts`、`controllers/couponController.ts`）普遍在每个handler内有 `try { ... } catch (e: any) { ctx.body = fail(...) }`
- **中间件层**：`middlewares/errorHandler.ts` 有全局错误捕获中间件
- **结论**：错误处理架构完整（controller内try/catch + 全局errorHandler中间件），不需要在routes层重复添加

### 4. `: any` 类型使用分布（112处）

按模式分类（取代表性样本）：

| 模式 | 示例 | 文件（代表性） | 优先级 |
|------|------|---------------|--------|
| `catch (error: any)` | 所有controller handler | couponController.ts, orderController.ts, orderTimeoutController.ts 等 | 高→改为 `unknown` |
| `const where: any = {}` | Prisma动态查询条件 | orderService.ts(225), userService.ts(210), pointService.ts(28) 等 | 中→改为Prisma类型 |
| `function fn(data: any)` | 服务方法参数 | payService.ts(207), paymentService.ts(160), settingService.ts(85) | 中→补充接口类型 |
| 工具/类型守卫 `fn: any` | jest Mock类型检查 | mockPrisma.ts(23,28), prisma-mock.ts(23,28), mock.d.ts(31,36) | 低→测试工具保留 |

---

## 后续建议

基于实际扫描结果，建议修改设计文档（design.md）后进入实现：
1. 移除「detail.vue重复标签」债务项（已修复）
2. Mock清理聚焦：bannerService fallback逻辑重构、orderService支付参数真实化、address.vue异常处理修正
3. `: any` 类型按4级优先级渐进修复
4. 错误处理无需在routes层重复添加，改为标准化现有controller的catch块
