---
doc_type: learning
title: TypeScript 类型修复最佳实践
created: 2026-05-12
track: knowledge
severity: medium
component: typescript
tags: [typescript, type-safety, prisma, koa]
---

# TypeScript 类型修复最佳实践

## 来源
- **来源类型**：feature 工作流（技术债务修复）
- **关联产物**：`easysdd/features/2026-05-12-technical-debt/`
- **修复内容**：4个后端核心技术债务

## 核心发现

在修复 TypeScript 类型错误时，发现了几个可复用的最佳实践：

### 1. Prisma 关联类型显式声明
**问题**：Prisma 查询包含 `include` 时，返回类型默认不包含关联对象。
**解决方案**：在函数参数中显式声明关联类型：
```typescript
// 错误示例
async function processOrder(order: Order) {
  for (const item of order.items) { // ❌ items 不存在
    // ...
  }
}

// 正确示例
async function processOrder(order: Order & { 
  items: Array<{ skuId: number | null; productId: number; quantity: number }> 
}) {
  for (const item of order.items) { // ✅ 类型安全
    // ...
  }
}
```

### 2. Koa 中间件导入规范
**问题**：路由文件使用未导入的中间件。
**解决方案**：统一导入所有需要的中间件：
```typescript
// 错误示例
import { userAuth } from '../middlewares/auth';
router.get('/admin', auth, controller.admin); // ❌ auth 未导入

// 正确示例
import { userAuth, auth, adminAuth } from '../middlewares/auth';
router.get('/admin', adminAuth, controller.admin); // ✅ 明确权限
```

### 3. 对象字面量方法修饰符限制
**问题**：在对象字面量的方法中使用 `private` 修饰符。
**解决方案**：删除修饰符或改用类：
```typescript
// 错误示例
const service = {
  private async updateData() { // ❌ 修饰符无效
    // ...
  }
};

// 正确示例
const service = {
  async updateData() { // ✅ 普通方法
    // ...
  }
};
```

### 4. 接口字段类型一致性
**问题**：接口定义与实际使用类型不匹配。
**解决方案**：确保接口字段类型与实际数据一致：
```typescript
// 错误示例
interface LogData {
  details?: unknown; // 定义为 unknown
}
const data: LogData = {
  details: JSON.stringify({...}) // 实际是 string
};

// 正确示例
interface LogData {
  details?: string; // 修正为 string
}
```

## 适用场景
- Prisma 查询结果需要访问关联对象
- Koa 路由需要不同权限的中间件
- 对象字面量需要方法封装
- 接口定义需要与实际数据类型匹配

## 不适用场景
- 使用 `any` 类型绕过类型检查
- 修改 Prisma schema 改变数据模型
- 重写业务逻辑而非修复类型

## 相关文档
- `easysdd/features/2026-05-12-technical-debt/2026-05-12-technical-debt-acceptance.md`
- `creative-mall-server/src/middlewares/auth.ts`
- `creative-mall-server/prisma/schema.prisma`
