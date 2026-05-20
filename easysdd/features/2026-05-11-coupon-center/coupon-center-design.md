---
doc_type: feature-design
slug: coupon-center
feature_id: coupon-center
status: draft
created: 2026-05-11
---

# 优惠券中心页面 - 方案设计

## 需求摘要

用户端缺少优惠券中心主页。后端 API 已就绪，需新建 `pages/coupon/index.vue`，提供两个 Tab：「可领取」和「我的券」。

## API 端点映射

> **重要发现**: 后端有两套优惠券路由：
> - **旧路由** (`routes/coupon.ts`) → 挂载在 `/api/coupons/` — 用户端
> - **CMS 路由** (`routes/marketing/`) → 挂载在 `/api/marketing/` — CMS 后台
>
> 当前前端 `api/coupon.ts` 实际调用的是 `/api/marketing/user-coupons/*`（CMS 路由），
> 其 `getUserAcquireRecords` 指向不存在的端点。本页面直接调用 `/api/coupons/*` 旧路由。

| Tab | 需求描述 | 实际后端路由 | 说明 |
|-----|---------|-------------|------|
| 可领取 | GET /api/coupon/list | **无直接对应端点** | 后端缺少用户端"可领取列表"API。本页调用 `/api/coupons/list`，若无返回则提示后端需补齐 |
| 我的券 | GET /api/coupon/user | GET /api/coupons/acquire-records/:userId | 返回所有用户券含 status 字段 |
| 领取 | POST /api/coupon/receive | **无直接对应端点** | 后端缺少用户端"领取"API。调用 `/api/coupons/receive` |

## API 字段名 → 页面显示映射

### 我的券 (acquire-records 返回)

| 后端字段 | 类型 | 页面显示 | 用途 |
|---------|------|---------|------|
| id | number | — | 券记录 ID |
| couponId | number | — | 券 ID，领取时使用 |
| name | string | 券名称 | 卡片标题 |
| discountType | 'fixed'\|'percentage' | 面值 | fixed→¥{value}, percentage→{value}折 |
| discountValue | number | 面值 | 配合 discountType 显示 |
| minAmount | number | 使用条件 | "满{minAmount}元可用" |
| startTime | string | 有效期 | 格式化为 YYYY.MM.DD |
| endTime | string | 有效期 | 格式化为 YYYY.MM.DD |
| status | 'unused'\|'used'\|'expired' | 分组依据 | 三个区域分流 |
| acquiredTime | string | 领取时间 | 辅助信息 |
| usedTime | string\|null | 使用时间 | 已使用券显示 |
| isNewUserCoupon | boolean | 标签 | 可选展示 |
| templateName | string | 模板名 | 辅助信息 |

### 可领取 (coupon list — 字段名待 console.log 确认)

| 预测字段 | 类型 | 页面显示 |
|---------|------|---------|
| id | number | 券模板 ID |
| name | string | 券名称 |
| discountType | 'fixed'\|'percentage' | 面值 |
| discountValue | number | 面值 |
| minAmount | number | 使用条件 |
| startTime | string | 有效期 |
| endTime | string | 有效期 |
| images | string[]\|null | 券图片(兜底默认图) |

## 三种券状态分组逻辑

```javascript
const unusedCoupons  = myCoupons.filter(c => c.status === 'unused')
const usedCoupons    = myCoupons.filter(c => c.status === 'used')
const expiredCoupons = myCoupons.filter(c => c.status === 'expired')
```

各组渲染顺序：未使用 → 已使用 → 已过期

## Tab 切换数据流

```
用户切换 Tab
  → activeTab 变化
  → v-if / computed 切换内容区
  → 首次切换到某 Tab 时触发对应 API
  → 数据已缓存则直接展示，不重复请求
```

## 验收标准

1. [ ]「可领取」Tab 展示券列表，点击「立即领取」→ 调用领取 API，成功后券从列表消失
2. [ ]「我的券」Tab 按"未使用/已使用/已过期"分区展示
3. [ ] 未使用券显示蓝色「去使用」按钮 → 跳转首页
4. [ ] 已使用/已过期券半透明灰色调，不可点击
5. [ ] 空状态用 u-empty 组件展示
6. [ ] loading 态 + 失败重试按钮 + toast 反馈
7. [ ] Network 面板确认各 API 真实调用
8. [ ] 断网时显示"加载失败，点击重试"

## 推进步骤

1. 新建 `pages/coupon/index.vue` — 含完整模板/逻辑/样式
2. 修改 `pages.json` 注册路由
