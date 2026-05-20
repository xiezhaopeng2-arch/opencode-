---
doc_type: feature-design
title: AI用户画像分析系统
version: 2.0
created: 2026-05-18
updated: 2026-05-18
status: draft
---

# AI用户画像分析系统设计方案 v2

## 1. 功能概述

### 1.1 功能描述
一个**独立的 Node.js 脚本**，不修改任何项目源码。调用 DeepSeek API 生成虚拟用户画像，然后通过调用项目已有的真实 API 模拟完整的下单链路（注册→浏览→加购→下单→支付），最后通过分析生成的订单数据来评估商品匹配度与用户转化潜力。

### 1.2 关键原则
- **零侵入**：不修改 `creative-mall-server/`、`creative-mall/`、`creative-mall-cms/` 的任何代码
- **独立部署**：脚本独立运行，仅依赖 `.env` 配置和后端服务地址
- **数据真实**：数据通过真实 API 进入数据库，与实际业务流程一致

## 2. 整体架构

```
┌──────────────────────────────────────────────────────────────────┐
│                   simulate.ts（独立脚本）                          │
│                                                                   │
│  Phase 1: AI画像生成                                              │
│  ┌─────────────────────────────────────┐                         │
│  │  DeepSeek API → 生成10-20个用户画像  │                         │
│  │  输出: personas.json                │                         │
│  └─────────────────────────────────────┘                         │
│                           ↓                                      │
│  Phase 2: 模拟下单（调真实API）                                    │
│  ┌─────────────────────────────────────┐                         │
│  │  对每个画像:                        │                         │
│  │    1. 注册用户 (POST /api/auth/email-register)                │
│  │    2. 创建地址 (POST /api/user/addresses)                     │
│  │    3. 浏览商品 (GET /api/products)                            │
│  │    4. 加入购物车 (POST /api/cart/items)                      │
│  │    5. 创建订单 (POST /api/orders/)                           │
│  │    6. 支付订单 (POST /api/orders/:id/pay)                    │
│  └─────────────────────────────────────┘                         │
│                           ↓                                      │
│  Phase 3: 数据分析                                              │
│  ┌─────────────────────────────────────┐                         │
│  │  读取生成的订单数据 → 计算匹配度矩阵 →                           │
│  │  转化漏斗 → 输出分析报告                                       │
│  └─────────────────────────────────────┘                         │
│                           ↓                                      │
│                   分析报告 (JSON/CSV/Markdown)                    │
└──────────────────────────────────────────────────────────────────┘
         │                     │                      │
         ▼                     ▼                      ▼
   DeepSeek API        localhost:3000            本地文件系统
                    (项目后端真实API)          (输出分析报告)
```

## 3. 脚本设计

### 3.1 文件结构
```
scripts/ai-simulation/
├── simulate.ts                ← 主入口
├── config.ts                  ← 配置（API地址、DeepSeek Key等）
├── services/
│   ├── persona-engine.ts      ← 画像生成（调DeepSeek）
│   ├── api-client.ts          ← 封装所有真实API调用
│   ├── purchase-simulator.ts  ← 购买决策逻辑
│   └── analysis-engine.ts     ← 数据分析
├── types.ts                   ← 类型定义
├── outputs/
│   ├── personas.json          ← 生成的画像定义
│   ├── simulation-log.json    ← 模拟过程日志
│   └── analysis-report.md     ← 最终分析报告
├── .env.example               ← 环境变量模板
└── package.json               ← 独立依赖（axios, ts-node等）
```

### 3.2 配置设计
```typescript
// config.ts
export const config = {
  // 后端地址
  apiBaseUrl: process.env.API_BASE_URL || 'http://localhost:3000',
  
  // DeepSeek 配置
  deepseek: {
    apiKey: process.env.DEEPSEEK_API_KEY,
    model: 'deepseek-chat',
    baseUrl: 'https://api.deepseek.com'
  },
  
  // 模拟参数
  simulation: {
    profileCount: 10,         // 画像数量
    instancesPerProfile: 5,   // 每画像实例数
    maxActionsPerUser: 30,    // 每用户最大行为
    orderRate: 0.3,           // 下单概率基准值
    useLLM: true              // 是否使用LLM做决策
  }
};
```

### 3.3 API Client（封装真实接口调用）
```typescript
// api-client.ts 封装的API清单
class ApiClient {
  // 注册用户 → POST /api/auth/email-register
  async registerUser(email, password, nickname): Promise<{token, userId}>
  
  // 创建地址 → POST /api/user/addresses  
  async createAddress(token, addressData): Promise<addressId>
  
  // 获取商品列表 → GET /api/products
  async getProducts(categoryId?, page?, sort?): Promise<Product[]>
  
  // 获取商品详情 → GET /api/products/:id
  async getProductDetail(id): Promise<ProductDetail>
  
  // 获取分类 → GET /api/categories
  async getCategories(): Promise<Category[]>
  
  // 加购 → POST /api/cart/items
  async addToCart(token, productId, skuId, quantity): Promise<void>
  
  // 创建订单 → POST /api/orders/
  async createOrder(token, addressId, items, couponId?): Promise<Order>
  
  // 支付 → POST /api/orders/:id/pay
  async payOrder(token, orderId): Promise<void>
  
  // 获取订单列表 → GET /api/orders/
  async getOrders(token, status?): Promise<Order[]>
}
```

### 3.4 AI 画像生成流程
```
1. 读取全部分类 → GET /api/categories
2. 读取推荐商品 → GET /api/products/recommend?limit=20
3. 组装 Prompt（含分类列表+代表商品+价格区间）
4. 调用 DeepSeek API → 返回 10 个画像 JSON
5. 对每个画像，生成 N 个虚拟用户实例
6. 输出 personas.json

画像定义示例：
{
  "name": "大学生文创爱好者",
  "description": "在校大学生，注重性价比和文化内涵",
  "gender": 0,           // 0=随机,1=男,2=女
  "ageRange": [18, 25],
  "occupations": ["学生"],
  "interests": ["手账", "国潮", "文具"],
  "priceSensitivity": 0.7,   // 价格敏感度高
  "preferredCategoryIds": [1, 3],  // 偏好文具类、文创类
  "avgOrderAmount": 50,
  "shoppingFrequency": "monthly",
  "personalityTraits": ["注重设计感", "喜欢收藏", "价格敏感"]
}
```

### 3.5 购买决策模型（混合模式）
```
对每个画像实例 × 商品：

【规则引擎层 - 必做】
1. 品类过滤：商品分类不在画像偏好中 → 跳过
2. 价格过滤：商品售价 > 画像承受上限 → 降低概率
3. 基础匹配分 = 品类匹配 × 0.5 + 价格匹配 × 0.3 + 兴趣匹配 × 0.2

【AI 决策层 - 可选（useLLM=true 时执行）】
4. 对高匹配商品（基础分 > 0.4），调用 DeepSeek：
   "作为一个{画像描述}的用户，你会购买{商品名}(¥{价格})吗？请给出 0-1 的置信度"
5. AI 返回的置信度 × 0.3 + 规则分 × 0.7 = 最终购买概率

【行为模拟】
6. 最终概率 > 阈值(0.5) → 执行：浏览→加购→下单→支付
7. 最终概率 0.2-0.5 → 执行：浏览→收藏
8. 最终概率 < 0.2 → 跳过
```

### 3.6 数据分析引擎输出

**匹配度矩阵**（markdown 表格）：
```
| 商品 | 学生党 | 上班族 | 游客 | ... | 最佳画像 | 综合分 |
|------|--------|--------|------|-----|---------|-------|
| 壮锦笔记本 | 0.85 | 0.45 | 0.30 | ... | 学生党 | 0.65 |
| 绣球挂饰   | 0.20 | 0.35 | 0.90 | ... | 游客   | 0.55 |
```

**转化漏斗**：
```
总浏览 → 加购 → 下单 → 支付
 1000    320     95     85
 100%    32%    9.5%   8.5%
```

**高潜力推荐**：匹配度>0.3 且 画像客单价高于平均值 1.5 倍的组合

## 4. 使用方式

### 安装和运行
```bash
# 1. 进入脚本目录
cd scripts/ai-simulation

# 2. 安装依赖
npm install

# 3. 配置环境变量
cp .env.example .env
# 编辑 .env：填入 DEEPSEEK_API_KEY

# 4. 确保后端已启动（localhost:3000）

# 5. 运行模拟
npx ts-node simulate.ts

# 参数示例
npx ts-node simulate.ts --profiles=15 --instances=8 --use-llm=false
```

### 命令参数
| 参数 | 默认值 | 说明 |
|------|--------|------|
| `--profiles` | 10 | 画像数量 |
| `--instances` | 5 | 每画像实例数 |
| `--max-actions` | 30 | 每用户最大行为 |
| `--use-llm` | true | 是否使用 LLM 决策 |
| `--output` | ./outputs | 输出目录 |
| `--api-url` | http://localhost:3000 | 后端地址 |

## 5. 模拟的用户注册策略

为避免邮箱重复，按规则生成唯一邮箱：

```
sim_{画像名缩写}_{序号}@simulation.local

例如：
- sim_student_001@simulation.local
- sim_worker_002@simulation.local
```

密码统一设置为 `SimPass123`（符合密码规则：8位+字母+数字）。

收货地址统一为虚拟地址，每个用户注册时自动创建。

## 6. 数据隔离说明

虽然数据通过真实 API 进入数据库，但可以通过以下方式识别和区分：
- 邮箱后缀 `@simulation.local` 标记模拟用户
- 订单号前缀 `SIM` 标识模拟订单（实际订单号由后端生成，可通过创建时间+邮箱关联）
- 脚本运行日志保留完整映射关系

## 7. 风险与应对

| 风险 | 应对 |
|------|------|
| 重复注册邮箱冲突 | 每个模拟使用唯一邮箱+运行前清理脚本 |
| 订单未支付被自动取消 | "支付"接口调用可模拟成功，或不依赖支付状态分析 |
| 库存不足 | 模拟前先检查库存，跳过库存为0的商品 |
| 后端服务未启动 | 脚本启动前做 health check (`/api/health`) |
| 大量请求压垮服务 | 请求间隔控制（每条请求后 sleep 200-500ms） |

## 8. 验收标准

- [ ] 脚本无需修改项目源码即可运行
- [ ] 通过 DeepSeek 生成 10+ 个差异化的用户画像
- [ ] 模拟注册的用户成功登录并可查询到订单
- [ ] 完整模拟链路：注册→地址→浏览→加购→下单→支付
- [ ] 最终输出包含匹配度矩阵和转化漏斗的分析报告
- [ ] 支持纯规则模式（不调 LLM）作为降级方案
- [ ] 可配置画像数量和每画像实例数
- [ ] 不影响后端服务的正常运行
