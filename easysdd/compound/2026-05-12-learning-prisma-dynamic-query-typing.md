---
doc_type: learning
track: knowledge
title: Prisma 动态查询与更新对象的类型安全实践
slug: prisma-dynamic-query-typing
created: 2026-05-12
source: easysdd/features/2026-05-12-technical-debt/
component: creative-mall-server
tags: [prisma, typescript, type-safety, where-clause, update-input]
status: active
---

# Prisma 动态查询与更新对象的类型安全实践

## 背景

在清理 `creative-mall-server/src/` 下的 `: any` 残留时（从 42 处降至 0 处非豁免），发现了 Prisma 类型系统的几个关键陷阱。

## 发现的模式

### 1. Prisma `*UpdateInput` 类型不兼容 plain object

**问题**：`Prisma.AdminUpdateInput` 等更新类型包含字段操作包装器（如 `StringFieldUpdateOperationsInput`），与 service 层期望的 plain object 参数不兼容。

```typescript
// ❌ 错误 — Prisma.AdminUpdateInput 包含字段操作包装器
const updateData: Prisma.AdminUpdateInput = {};
updateData.nickname = 'new-name'; // 类型是 string | StringFieldUpdateOperationsInput
await adminManageService.updateAdmin(id, updateData); // 编译错误

// ✅ 正确 — 使用显式接口匹配 service 参数
const updateData: { nickname?: string; role?: string; status?: number; password?: string } = {};
updateData.nickname = 'new-name'; // 类型是 string
await adminManageService.updateAdmin(id, updateData); // ✅
```

**适用场景**：route 层构建更新对象传给 service 方法时。

### 2. Prisma `*WhereInput` 类型可以安全使用

**模式**：动态查询条件对象可以直接使用 Prisma 生成的 `*WhereInput` 类型。

```typescript
// ✅ 正确 — WhereInput 直接兼容
const where: Prisma.PromotionWhereInput = {};
if (status) where.status = status;
if (type) where.type = type;

const [list, total] = await Promise.all([
  prisma.promotion.findMany({ where, skip, take }),
  prisma.promotion.count({ where }), // 注意：需要 { where } 而非直接传 where
]);
```

### 3. Prisma JSON 字段使用 `InputJsonValue`

**模式**：请求体中的 JSON 配置字段应使用 `Prisma.InputJsonValue`。

```typescript
// ✅ 正确
const { config } = ctx.request.body as { config: Prisma.InputJsonValue };

// 访问属性时需要类型断言
const configObj = config as Record<string, number>;
if (configObj.discountRate <= 0) { ... }
```

### 4. `prisma.model.count()` 参数格式

**陷阱**：`count()` 需要 `{ where }` 对象，不能直接传 `where`。

```typescript
// ❌ 错误
prisma.promotion.count(where)

// ✅ 正确
prisma.promotion.count({ where })
prisma.promotion.count({ where: { ...where, status: 'active' } })
```

## 豁免规则

以下文件中的 `: any` 应保留，不纳入清理范围：

| 文件类型 | 示例 | 原因 |
|---------|------|------|
| 测试工具 | `mockPrisma.ts` | Jest mock 类型需要 `any` |
| 类型声明 | `prisma-mock.ts`, `mock.d.ts` | 泛型约束中 `(...args: any[]) => any` 是标准模式 |
| 第三方库声明 | `index.d.ts` | koa-cors/koa-logger 无官方类型 |

## 已知坑

1. **不要**在 route 层用 `Prisma.*UpdateInput` 替代 service 层的 plain object 参数
2. **不要**直接传 `where` 给 `count()`，必须包在 `{ where }` 中
3. `Prisma.InputJsonValue` 是联合类型，访问属性前需要类型断言

## 相关文档

- `easysdd/features/2026-05-12-technical-debt/2026-05-12-technical-debt-acceptance.md`
