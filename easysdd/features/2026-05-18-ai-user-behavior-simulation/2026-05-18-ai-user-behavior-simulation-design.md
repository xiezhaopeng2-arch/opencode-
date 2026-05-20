---
doc_type: feature-design
title: AI用户行为模拟 - 虚拟下单数据生成
version: 1.0
created: 2026-05-18
updated: 2026-05-18
status: draft
---

# AI用户行为模拟 - 虚拟下单数据生成

## 1. 功能概述

### 1.1 功能描述
利用 LLM 模拟不同用户画像及其购买行为，批量生成真实感强的虚拟用户和下单数据，用于测试环境填充、数据看板展示、营销策略验证。

### 1.2 业务价值
- 测试环境无需手工造数据，一键生成多样化订单场景
- 数据看板/统计报表可直接基于模拟数据展示效果
- 营销活动（拼团/秒杀/分销）可提前用模拟数据验证流程
- 前端页面（订单列表、收藏、足迹、积分）有真实数据填充

### 1.3 涉及模块
| 模块 | 涉及 | 说明 |
|------|------|------|
| User | 创建 | 模拟用户注册 |
| UserAddress | 创建 | 每个用户1-3个地址 |
| Product | 读取 | 从真实商品池选取 |
| Cart | 创建 | 浏览→加购行为 |
| Favorite | 创建 | 收藏行为 |
| Order + OrderItem | 创建 | 核心下单数据 |
| Payment | 创建 | 模拟支付记录 |
| OrderStatusHistory | 创建 | 订单状态流转 |
| PointsRecord | 创建 | 积分变动 |
| UserBehaviorLog | 创建 | 行为日志 |
| Review | 创建 | 部分订单产生评价 |

## 2. 技术方案

### 2.1 商品匹配引擎（画像→真实商品）

这是连接「用户偏好」和「真实下单」的核心环节。

#### 匹配链路
```
DB Categories ──→ 品类名映射 ──→ 匹配用户preferredCategories
       │                                │
       ▼                                ▼
DB Products ──→ 按categoryId分组 ──→ 按价格敏感度过滤
                                        │
                                        ▼
                                    LLM行为prompt
                                    (带具体商品信息)
```

#### 匹配逻辑

```typescript
async function matchProductsForUser(
  preferredCategories: string[],  // 如 ["文创礼品", "数码配件"]
  consumerLevel: 'low' | 'mid' | 'high',
  allProducts: Product[],
  categoryMap: Map<string, number>  // 品类名 → ID
): Promise<Product[]> {
  // 1. 将偏好品类名转为 categoryId
  const matchedCategoryIds = preferredCategories
    .map(name => categoryMap.get(name))
    .filter(id => id !== undefined)

  // 2. 从商品池中筛选匹配品类的商品
  let candidates = allProducts.filter(p =>
    matchedCategoryIds.includes(p.categoryId)
  )

  // 3. 按消费水平过滤价格区间（避免高消费用户只买低价商品）
  const pricePercentile = getPricePercentile(candidates)
  switch (consumerLevel) {
    case 'high':
      candidates = candidates.filter(p => p.salePrice >= pricePercentile.p50)
      break
    case 'mid':
      candidates = candidates.filter(p => 
        p.salePrice >= pricePercentile.p20 && 
        p.salePrice <= pricePercentile.p80
      )
      break
    case 'low':
      candidates = candidates.filter(p => p.salePrice <= pricePercentile.p60)
      break
  }

  // 4. 如果没有匹配商品，fallback 到全品类随机
  if (candidates.length < 3) {
    candidates = getRandomProducts(allProducts, 10)
  }

  return shuffle(candidates).slice(0, 15)  // 取15个给LLM参考
}
```

#### 品类名映射（运行时构建）

```typescript
// buildCategoryMap.ts
async function buildCategoryNameMap(): Promise<Map<string, number>> {
  const categories = await prisma.category.findMany()
  const map = new Map<string, number>()
  
  for (const cat of categories) {
    map.set(cat.name, cat.id)     // "文创礼品" → 1
    // 支持模糊别名匹配
    if (cat.name === "文创礼品") map.set("文创", cat.id)
    if (cat.name === "数码配件") map.set("数码", cat.id)
    // ...
  }
  return map
}
```

LLM 生成用户画像时用的品类名来自项目的实际 category name，确保映射命中率高：
```typescript
// 生成 profile prompt 时注入品类列表
const categoryNames = await prisma.category.findMany({
  where: { status: 1 },
  select: { name: true }
})
// prompt 中限定: "偏好品类从 {categoryNames} 中选1-3个"
```

### 2.2 架构设计

```
┌─────────────────────────────────────────────────────────────┐
│                     CLI 脚本 / API 入口                       │
│  (命令: npm run mock:generate -- --count=10 --days=7)       │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│                   Orchestrator (编排器)                       │
│  1. 读取配置 → 2. 调用 LLM 生成画像 → 3. 按天模拟行为        │
│  4. 生成时间线 → 5. 写入数据库                                │
└──────┬──────────┬──────────┬────────────────┬────────────────┘
       │          │          │                │
       ▼          ▼          ▼                ▼
┌─────────┐ ┌─────────┐ ┌──────────┐ ┌──────────────┐
│ LLM API │ │ 画像池  │ │ 概率引擎 │ │ DB Writer    │
│ (DeepSeek│ │ 用户    │ │ 转化率   │ │ Prisma批量   │
│  /其他)  │ │ 模板    │ │ 行为链   │ │ 写入         │
└─────────┘ └─────────┘ └──────────┘ └──────────────┘
     │            │            │              │
     ▼            ▼            ▼              ▼
  AI生成        JSON         概率表       MySQL/Redis
  画像/行为    持久化        分布
```

### 2.2 LLM Prompt 设计

#### Prompt 1: 用户画像生成
```
你是一个电商用户画像生成器。请生成 {count} 个中国电商用户画像，
要求符合真实的用户分布。

输出 JSON 数组，每个元素：
{
  "nickname": "随机中文昵称",
  "gender": 0|1|2 (0未知/1男/2女),
  "age": 18-65,
  "phone": "1xxxxxxxxxx",
  "avatar": "https://api.dicebear.com/7.x/avataaars/svg?seed={random}",
  "consumerLevel": "low"|"mid"|"high",
  "preferredCategories": ["品类名", ...],
  "priceSensitivity": 0.0-1.0,
  "activeHours": [8, 22],
  "orderFrequency": "daily"|"weekly"|"monthly",
  "avgOrderItems": 1-5,
  "persona": "简短画像描述"
}

分布约束：
- 性别：男45% 女50% 未知5%
- 年龄：18-25占比20%, 26-35占比40%, 36-45占比25%, 46+占比15%
- 消费水平：低40% 中45% 高15%
- 偏好品类从 ["文创礼品","家居生活","服饰配饰","文具办公","茶饮酒水","数码配件","图书音像","美妆个护"] 中选1-3个
```

#### Prompt 2: 行为序列生成
```
基于以下用户画像和商品池，模拟该用户一周内的购买行为。

用户画像: {userProfile}
可用商品(已根据偏好品类和消费水平过滤):
{productPool JSON}

商品字段说明：
- id: 商品ID
- name: 商品名称
- salePrice: 实际售价
- categoryName: 所属品类
- tags: 商品标签

请生成行为序列 JSON，按时间排序：
[
  {
    "day": 1-7,
    "hour": 8-23,
    "actions": [
      {
        "type": "browse"|"favorite"|"cart"|"purchase"|"review",
        "productId": number,
        "skuId": number|null,
        "quantity": number
      }
    ]
  }
]

行为概率约束：
- 浏览→收藏转化率约 10%
- 浏览→加购转化率约 15%
- 加购→下单转化率约 30%
- 下单后约60%的用户会留下评价
- 每天活跃时段符合画像的 activeHours
- 周末的活跃度和购买意愿比工作日高 20%
- 用户通常浏览自己偏好的品类商品，偶尔探索其他品类
```

### 2.3 概率引擎设计

不依赖LLM做每个原子决策，LLM生成宏观画像和行为倾向，概率引擎落地微观行为：

| 行为 | 概率 | 影响因素 |
|------|------|---------|
| 日活概率 | 60-90% | 画像orderFrequency, 周末加成 |
| 浏览→收藏 | 10% | priceSensitivity反向相关 |
| 浏览→加购 | 15% | 品类偏好匹配度 |
| 加购→下单 | 30% | 消费水平高者更高 |
| 下单后评价 | 60% | 随机 |
| 退款概率 | 5% | 仅用于极端测试 |

### 2.4 数据生成流程

```
加载真实商品池 ──→ 按品类分组 ──→ buildCategoryNameMap()
    │
    ▼
用户画像层 (LLM)
    │
    ▼
画像→商品匹配 (匹配preferredCategories)
    │
    ▼
用户注册 → 写入 users 表 (模拟注册时间在7天前)
    │
    ▼
按天循环 (Day 1-7)
    │
    ├── 判断用户是否活跃 (概率引擎)
    │   ├── 活跃 → 生成当日行为序列
    │   │   ├── 浏览行为 → behavior_logs
    │   │   ├── 收藏 → favorites
    │   │   ├── 加购 → carts
    │   │   └── 下单 → orders + order_items + payments
    │   │       └── 订单状态流转:
    │   │           Day1创建 → Day2支付 → Day3发货 → Day5收货
    │   │       └── 评价 → reviews (收货后)
    │   └── 不活跃 → 跳过当天
    │
    ▼
数据写入完成 → 输出统计报告
```

### 2.5 订单状态流转

```
下单(待付款) ──→ 支付(待发货) ──→ 发货(待收货) ──→ 收货(已完成)
   │                                                 │
   └── 超时取消 ──→ 已取消                    评价 ──→ 已评价
```

模拟时每个订单按时间推进状态：
- T+0: 创建，status=1（待付款）
- T+0.1: 支付，status=2（待发货）
- T+1: 发货，status=3（待收货）
- T+3: 收货，status=4（已完成）
- 收货后1-2天：评价

### 2.6 数据清理

脚本应提供清理参数 `--clean` 删除本次生成的所有模拟数据，或仅清理超过30天的模拟数据。

### 2.7 LLM 选型

**选定：DeepSeek**（开源，MIT 许可证，中文能力强，性价比高）

| 理由 | 说明 |
|------|------|
| 开源 | 模型权重公开，可本地部署（Ollama），无厂商锁定 |
| 中文能力 | 深度求索自研，中文电商场景表现优秀 |
| 成本 | API 价格约为 OpenAI 的 1/20 |
| 兼容性 | 兼容 OpenAI SDK 格式，切换成本低 |

代码通过统一接口调用，支持 `.env` 配置切换端点。

## 3. 实现步骤

### 3.1 第一阶段：核心脚本（CLI + 基础生成）

| 步骤 | 内容 | 文件 |
|------|------|------|
| 1 | 安装依赖 `openai` SDK（兼容DeepSeek/通义千问） | package.json |
| 2 | 创建 LLM 调用封装 (`llmClient.ts`) | `src/mock/llmClient.ts` |
| 3 | 创建用户画像生成模块 (`profileGenerator.ts`) | `src/mock/profileGenerator.ts` |
| 4 | 创建概率引擎 (`behaviorEngine.ts`) | `src/mock/behaviorEngine.ts` |
| 5 | 创建订单模拟器 (`orderSimulator.ts`) | `src/mock/orderSimulator.ts` |
| 6 | 创建数据库写入器 (`dbWriter.ts`) | `src/mock/dbWriter.ts` |
| 7 | 创建编排器 + CLI 入口 (`runMock.ts`) | `src/mock/runMock.ts` |
| 8 | 添加到 package.json scripts | package.json |
| 9 | 数据清理功能 | `src/mock/cleanMock.ts` |

### 3.2 第二阶段：CMS 管理页面（可选）

| 步骤 | 内容 |
|------|------|
| 1 | CMS 添加「数据模拟」菜单项 |
| 2 | 可视化配置：用户数、天数、商品范围 |
| 3 | 调用后端 `/api/admin/mock/generate` 接口 |
| 4 | 生成进度展示 + 清理按钮 |

### 3.3 文件结构

```
creative-mall-server/src/mock/
├── index.ts              # 导出统一入口
├── llmClient.ts          # LLM API 调用封装
├── profileGenerator.ts   # 用户画像生成
├── productMatcher.ts     # 画像→真实商品匹配引擎 (核心新增)
├── behaviorEngine.ts     # 行为概率引擎
├── orderSimulator.ts     # 订单状态模拟
├── dbWriter.ts           # 数据库批量写入
├── cleanMock.ts          # 数据清理
├── types.ts              # 类型定义
├── prompts.ts            # LLM Prompt 模板
└── runMock.ts            # CLI 入口 + 编排
```

## 4. 验收标准

### 4.1 生成验收
- [ ] 运行 `npm run mock:generate -- --count=10 --days=7` 成功生成10个用户及一周行为
- [ ] 生成的用户数据合理（昵称、手机号格式正确）
- [ ] 生成的订单数据完整（有支付、有状态流转）
- [ ] 各表关联关系正确（userId/orderId/productId 不 dangling）
- [ ] 订单状态按时间推进，不存在逻辑矛盾

### 4.2 数据多样性验收
- [ ] 用户画像分布符合配置约束
- [ ] 订单金额在合理范围（参考真实商品价格）
- [ ] 下单时间分布覆盖不同时段
- [ ] 存在收藏但未下单的用户（正常漏斗流失）

### 4.3 数据清理验收
- [ ] `--clean` 参数可删除本次生成的所有数据
- [ ] 不误删真实用户和订单数据

### 4.4 技术验收
- [ ] 生成过程不阻塞，10个用户7天数据在 30s 内完成
- [ ] LLM API 失败时有降级策略（重试2次 + fallback 模板）
- [ ] 不修改现有业务代码
- [ ] 不触发订单状态机的真实副作用（如超时任务、通知）
- [ ] 可配置 LLM 端点（通过环境变量）

### 4.5 禁止事项
- ❌ 不修改现有业务逻辑（orderService、payService 等）
- ❌ 不操作生产环境数据库
- ❌ 不生成敏感或违规用户信息
- ❌ 不触发真实微信支付/短信通知
- ❌ 不在CMS中添加会导致非管理员误操作的数据模拟入口

## 5. 类型定义

```typescript
interface MockConfig {
  userCount: number         // 生成用户数
  days: number              // 模拟天数
  productIds?: number[]     // 限定商品池, 为空则用全部上架商品
  maxConcurrency: number    // LLM 并发请求数
  clean?: boolean           // 是否先清理旧数据
  llmProvider: 'deepseek' | 'qwen' | 'openai' | 'ollama'
}

interface MockUserProfile {
  nickname: string
  gender: number
  age: number
  phone: string
  avatar: string
  consumerLevel: 'low' | 'mid' | 'high'
  preferredCategories: string[]
  priceSensitivity: number
  activeHours: number[]
  orderFrequency: 'daily' | 'weekly' | 'monthly'
  avgOrderItems: number
  persona: string
}

interface DailyAction {
  day: number
  hour: number
  actions: Action[]
}

interface Action {
  type: 'browse' | 'favorite' | 'cart' | 'purchase' | 'review'
  productId: number
  skuId: number | null
  quantity: number
  rating?: number
  reviewContent?: string
}
```

## 6. 环境变量

```bash
# .env 新增
LLM_API_KEY=sk-xxxxxxxxxxxxxxxx
LLM_BASE_URL=https://api.deepseek.com/v1
LLM_MODEL=deepseek-chat
MOCK_DATA_PREFIX=test_    # 模拟数据标记前缀, 用于清理识别
```

## 7. 关联文档

- Prisma Schema: `prisma/schema.prisma`
- 订单状态枚举: `src/services/stateMachine/orderStatusEnums.ts`
- 现有产品服务: `src/services/productService.ts`
