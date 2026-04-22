---
doc_type: feature-design
title: CMS 系统设置功能完整实现
version: 1.0
created: 2026-04-21
updated: 2026-04-21
status: draft
feature_dir: easysdd/features/2026-04-21-cms-system-settings
slug: cms-system-settings
type: backend-api + frontend-integration
tags: [cms, settings, api, prisma]
---

# CMS 系统设置功能设计方案

## 需求摘要

CMS 管理后台已有系统设置页面（`creative-mall-cms/src/views/system/settings.vue`），包含基础设置、运费设置、支付设置三个卡片，但 `handleSave()` 方法为 TODO 占位符。需要完成：

1. 后端新增 Settings API（增删改查）
2. 数据库新增 Setting 模型
3. 前端对接真实 API，替换硬编码默认值

## 当前状态

| 层级 | 状态 | 说明 |
|------|------|------|
| CMS 页面 UI | ✅ 已完成 | settings.vue 有三个卡片：基础设置、运费设置、支付设置 |
| CMS 保存按钮 | ❌ TODO | `handleSave()` 用 setTimeout 模拟，无实际 API 调用 |
| CMS 数据加载 | ❌ 缺失 | 页面使用硬编码默认值，无加载接口 |
| 后端 API | ❌ 缺失 | 无 settings controller/service/route |
| 数据库模型 | ❌ 缺失 | Prisma schema 中无 Setting model |

## 设计方案

### 1. 数据库层 — 新增 Setting 模型

在 `prisma/schema.prisma` 中添加：

```prisma
model Setting {
  id          Int      @id @default(autoincrement())
  key         String   @unique           // 配置键，如 "siteName"
  value       String   @db.Text          // 配置值（统一存字符串，前端按需解析）
  group       String   @default("base")  // 分组：base/freight/payment
  label       String?                    // 显示名称
  description String?                    // 说明
  type        String   @default("string")// 值类型：string/number/boolean/json
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([group])
}
```

**设计理由**：
- 用 key-value 表而非固定字段表，后续新增配置项不需要改 schema
- `group` 字段支持按分组批量获取（基础设置/运费设置/支付设置）
- `type` 字段标记值类型，前端渲染时知道该用 input / switch / number

### 2. 初始化种子数据

在 `prisma/seed.ts` 中添加初始配置项（首次 `npx prisma db seed` 时写入）：

| key | value | group | label | type |
|-----|-------|-------|-------|------|
| siteName | 广西规划馆文创商城 | base | 商城名称 | string |
| siteLogo | | base | 商城Logo | string |
| phone | 0771-12345678 | base | 联系电话 | string |
| email | service@example.com | base | 联系邮箱 | string |
| address | 广西南宁市青秀区民族大道100号 | base | 商城地址 | string |
| defaultFreight | 10 | freight | 默认运费 | number |
| freeFreightAmount | 99 | freight | 免运费门槛 | number |
| wechatPayEnabled | true | payment | 微信支付开关 | boolean |
| wechatAppId | | payment | 微信AppId | string |
| wechatAppSecret | | payment | 微信AppSecret | string |

### 3. 后端 API 设计

#### 3.1 Service 层 — `src/services/settingService.ts`

```typescript
// 按分组获取所有设置，返回 { key: parsedValue } 对象
async function getSettingsByGroup(group: string): Promise<Record<string, any>>

// 批量保存设置（upsert 模式）
async function saveSettings(group: string, settings: Record<string, any>): Promise<void>

// 获取单个设置值
async function getSetting(key: string): Promise<string | null>
```

#### 3.2 Controller 层 — `src/controllers/settingController.ts`

```typescript
export const settingController = {
  // GET /api/settings/:group — 获取某分组的设置
  async getByGroup(ctx)

  // PUT /api/settings/:group — 批量保存某分组的设置
  async saveGroup(ctx)

  // GET /api/settings/all — 获取所有分组设置（CMS 初始化页面用）
  async getAll(ctx)
}
```

#### 3.3 Route 层 — `src/routes/setting.ts`

```
GET    /api/settings/all         → 获取所有设置
GET    /api/settings/:group      → 获取指定分组设置
PUT    /api/settings/:group      → 批量保存指定分组设置
```

#### 3.4 注册到主路由

在 `src/routes/index.ts` 中添加：
```typescript
import settingRoutes from './setting';
router.use('/api/settings', settingRoutes.routes(), settingRoutes.allowedMethods());
```

### 4. 前端对接

#### 4.1 新增 API 模块 — `src/api/modules/settings.ts`

```typescript
import request from '../request'

// 获取所有设置
export const getAllSettings = () => request.get('/api/settings/all')

// 获取指定分组设置
export const getSettingsByGroup = (group: string) =>
  request.get(`/api/settings/${group}`)

// 批量保存设置
export const saveSettings = (group: string, data: Record<string, any>) =>
  request.put(`/api/settings/${group}`, data)
```

#### 4.2 修改 settings.vue

- 页面 onLoad 时调用 `getAllSettings()` 填充表单
- `handleSave()` 调用 `saveSettings()` 分别保存 base/freight/payment 三组
- 添加 loading 状态和错误处理

### 5. 测试设计

| 测试项 | 方式 | 验收标准 |
|--------|------|----------|
| 数据库迁移 | `npx prisma migrate dev` | Setting 表创建成功，seed 数据写入 |
| GET /api/settings/all | 手动 curl / Postman | 返回所有分组设置，格式正确 |
| GET /api/settings/base | 手动 curl / Postman | 返回 base 组设置 |
| PUT /api/settings/base | 手动 curl / Postman | 保存成功，再次 GET 能拿到新值 |
| CMS 页面加载 | 浏览器访问 | 表单显示数据库中读取的值 |
| CMS 保存功能 | 浏览器修改后点击保存 | 提示成功，刷新页面值已更新 |

## 推进步骤

| 步骤 | 内容 | 预估时间 | 验证方式 |
|------|------|----------|----------|
| 1 | Prisma schema 添加 Setting 模型 + seed 数据 | 15min | `npx prisma migrate dev` 成功 |
| 2 | 实现 settingService.ts | 20min | 单元测试 / 手动调用 |
| 3 | 实现 settingController.ts + setting.ts 路由 | 15min | curl 测试接口 |
| 4 | 注册路由到 index.ts | 5min | 接口可访问 |
| 5 | CMS 新增 settings API 模块 | 10min | TypeScript 编译通过 |
| 6 | 修改 settings.vue 对接 API | 20min | 页面加载 + 保存功能正常 |
| 7 | 端到端验证 | 10min | 完整流程跑通 |

## 风险与注意事项

1. **敏感信息**：wechatAppSecret 等敏感配置存入数据库，后续需考虑加密存储（本期先明文，标记为待改进）
2. **CMS 认证**：settings API 需要管理员认证中间件保护，不能公开访问
3. **值类型转换**：数据库统一存字符串，service 层根据 `type` 字段做 number/boolean 转换
