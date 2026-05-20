---
doc_type: feature
feature_slug: pos-sales-import
date: 2026-05-19
status: design
author: AI
reviewer: TBD
tags: [data-import, pos, order, csv, cms]
related_files:
  - creative-mall-server/prisma/schema.prisma
  - creative-mall-server/src/services/statService.ts
  - creative-mall-cms/src/views/sales/Detail.vue
  - creative-mall-cms/src/views/order/list.vue
---

# POS 销售数据导入 CMS 方案

## 需求摘要

将线下 POS 机导出的 CSV 销售数据（247+ 行，3-4月数据）导入 CMS 后台的 Order 表，使销售详情页面能自动统计展示。

**数据来源**：`商品信息/文创店3月4月销售数据_清洗后.csv`

**核心字段**：条码、品名、类别、原价、售价、数量、金额、折扣%、交易方式(销售/退货)、支付方式、交易时间、收银员

**不导入的字段**：销售毛利、毛利率（CMS 无成本价字段，且用户明确不需要）

---

## 设计方案

### 1. 数据映射

| CSV 字段 | Order/OrderItem 字段 | 处理逻辑 |
|----------|---------------------|---------|
| 条码 | `ProductSku.skuCode` / 匹配 Product | 优先按条码匹配已有商品，匹配不到则创建新商品 |
| 品名 | `Product.name` + `OrderItem.productName` | 新建商品时用此值 |
| 类别 | `Category.name` | 匹配已有分类，不存在则新建 |
| 原价 | `Product.price` | 新建商品时写入 |
| 售价 | `OrderItem.price` | 实际成交单价 |
| 数量 | `OrderItem.quantity` | 正数=销售，负数=退货 |
| 金额 | `OrderItem.totalPrice` | = 售价 × |数量| |
| 折扣% | `Order.discountAmount` | = 原价金额 - 实际金额 |
| 交易方式 | `Order.status` | 销售→4(已完成)，退货→7(已退款) |
| 支付方式 | `Order.paymentMethod` | 直接映射：微信/支付宝/饭卡/云闪付/小程序 |
| 交易时间 | `Order.createdAt` + `Order.payTime` | 直接用 CSV 时间 |
| 收银员 | `Order.remark` | 格式: `收银员: {name} | 门店: {store}` |
| 门店 | `Order.remark` | 同上合并存储 |

### 2. 缺失字段处理

| 缺失字段 | 处理方式 |
|----------|---------|
| `userId` | 创建专用虚拟用户 `offline-customer`（id 固定），所有线下订单归属此用户 |
| `receiver/phone/address` | 填 "线下门店" / "" / "" / "线下门店自提" |
| `orderNo` | 格式: `POS{YYYYMMDD}{HHmmss}{4位序号}`，如 `POS202604301848160001` |
| `freightAmount` | 固定 0 |
| `couponId` | NULL |
| `payType` | 映射: 微信→1, 支付宝→2, 饭卡→3, 云闪付→4, 小程序→5, 文创店→6 |

### 3. 商品匹配策略（三级降级）

```
1. 精确匹配: ProductSku.skuCode == CSV.条码
2. 模糊匹配: Product.name == CSV.品名
3. 新建商品: 以上都匹配不到时，自动创建 Product + Category
```

**新建商品时的默认值**：
- `categoryId`: 匹配或新建 Category
- `price`: CSV.原价
- `salePrice`: CSV.售价
- `stock`: 0（线下销售不扣线上库存）
- `sales`: 0（不累加到线上销量统计）
- `status`: 1（上架）
- `images`: ""（无图片）

### 4. 订单聚合策略

CSV 是**逐行交易记录**，不是聚合订单。需要决定如何组织成 Order：

**方案：每行 = 一个独立 Order**

理由：
- 线下 POS 每条记录是独立交易，没有"购物车"概念
- 同一时间同一收银员的多条记录可能是不同顾客
- 简化实现，避免错误的订单聚合
- 销售详情页按 Order 统计，每行一个 Order 最准确

**例外**：同一 `交易时间`(精确到秒) + 同一 `收银员` + 相邻行的记录，可能是同一笔交易的多件商品 → 但 CSV 中这种情况极少，且无法 100% 确认，保守处理为独立订单。

### 5. 退货处理

- `交易方式 = "退货"` → `Order.status = 7`(已退款)
- `数量` 为负数 → `OrderItem.quantity` 存绝对值，`OrderItem.totalPrice` 存负数
- `Order.payAmount` = 负数（表示退款）

### 6. 导入脚本架构

```
scripts/import-pos-sales.ts
├── readCSV()              → 解析 CSV 为行数组
├── ensureOfflineUser()    → 确保 offline-customer 用户存在
├── matchOrCreateCategory() → 按类别名匹配/创建 Category
├── matchOrCreateProduct()  → 三级匹配: skuCode → name → 新建
├── createOrder()           → 创建 Order + OrderItem
└── main()                  → 逐行处理 + 进度日志
```

**技术栈**：
- Node.js + TypeScript
- Prisma Client（复用项目现有 ORM）
- `csv-parser` 或 `fast-csv` 库解析 CSV

### 7. CMS 前端改造（可选增强）

**订单列表页** (`/order/list`) 增加筛选：
- 新增"订单来源"下拉筛选：全部 / 线上 / 线下POS
- 通过 `Order.paymentMethod` 或 `Order.remark` 包含 "线下门店" 判断

**销售详情页** (`/sales/detail`)：
- 无需改造，导入后自动纳入统计
- 趋势图、明细表、概览卡片自动更新

---

## 测试设计

### 单元测试

| 测试用例 | 输入 | 预期输出 |
|---------|------|---------|
| CSV 解析 | 标准 CSV 文件 | 正确解析为行数组，处理空行和特殊字符 |
| 条码匹配 | 已有 SKU 的条码 | 返回对应 Product |
| 品名匹配 | 已有 Product 名称 | 返回对应 Product |
| 新建商品 | 不存在的条码和品名 | 创建新 Product + Category |
| 销售订单 | 正常销售行 | status=4, payAmount>0 |
| 退货订单 | 退货行(数量负数) | status=7, payAmount<0 |
| 折扣计算 | 原价100, 售价80 | discountAmount=20 |
| 订单号生成 | 同一秒内多条 | 唯一订单号，序号递增 |

### 集成测试

1. 用测试数据库运行完整导入
2. 验证导入后 Order 数量 = CSV 行数
3. 验证 SalesStat 表数据正确更新
4. 验证 CMS 销售详情页能展示导入数据

### 验收标准

- [ ] 导入脚本可执行，无报错
- [ ] 247 行 CSV 全部导入，无遗漏
- [ ] 销售详情页显示正确的总销售额和订单数
- [ ] 退货记录正确标记（status=7，金额为负）
- [ ] 折扣订单的 discountAmount 计算正确
- [ ] CMS 订单列表可查看导入的订单
- [ ] 不污染线上用户数据（使用独立虚拟用户）
- [ ] 不扣减线上库存

---

## 推进步骤

| 步骤 | 内容 | 预计时间 |
|------|------|---------|
| 1 | 创建导入脚本 `scripts/import-pos-sales.ts` | 30min |
| 2 | 实现 CSV 解析 + 虚拟用户创建 | 15min |
| 3 | 实现商品匹配逻辑（三级降级） | 30min |
| 4 | 实现订单创建逻辑（含退货/折扣） | 30min |
| 5 | 运行测试导入，验证数据 | 20min |
| 6 | CMS 订单列表增加"来源"筛选（可选） | 20min |
| 7 | 运行完整导入到生产数据库 | 10min |

---

## 风险与注意事项

| 风险 | 应对措施 |
|------|---------|
| CSV 编码问题 | 使用 UTF-8 或 GBK 自动检测 |
| 条码格式不一致（如 `.0` 后缀） | 清洗逻辑：转字符串、去小数点 |
| 重复导入 | 脚本检查：同一条码+时间已存在则跳过 |
| 导入后统计不准 | 运行 `calculateDailyStats` 重新计算 |
| 生产数据污染 | 先在测试库验证，确认无误后再导入生产 |
