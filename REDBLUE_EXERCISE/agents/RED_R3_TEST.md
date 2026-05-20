# 红队Agent：R3商品域测试提示词

## 任务
对R3轮次商品域进行完整测试，发现并报告问题

## 读取文件
请先读取 `REDBLUE_EXERCISE/agents/RED_R3_TEST.md` 获取详细的测试矩阵

## 测试域
商品域：商品浏览、商品搜索、商品详情、商品评价、分类管理

## R3测试矩阵

| # | 测试场景 | 验证点 | 问题级别 |
|---|---------|--------|----------|
| 1 | 商品列表浏览 | 分页、排序、筛选 | Medium |
| 2 | 商品搜索 | 关键词搜索、搜索历史 | Medium |
| 3 | 商品详情 | 价格、库存、SKU选择 | Critical |
| 4 | 商品评价 | 评价列表、评价发布 | High |
| 5 | 分类管理 | 分类展示、分类筛选 | Medium |
| 6 | 收藏商品 | 收藏/取消收藏、收藏列表 | Low |
| 7 | 商品足迹 | 足迹记录、足迹列表 | Low |

## 关键文件位置

### 后端
- creative-mall-server/src/services/productService.ts
- creative-mall-server/src/services/reviewService.ts
- creative-mall-server/src/services/categoryService.ts
- creative-mall-server/src/services/collectionService.ts
- creative-mall-server/src/services/footprintService.ts
- creative-mall-server/src/services/searchHistoryService.ts

### 前端
- creative-mall/src/pages/index/index.vue（首页商品）
- creative-mall/src/pages/product/detail.vue（商品详情）
- creative-mall/src/pages/product/search.vue（搜索页）
- creative-mall/src/pages/product/list.vue（商品列表）
- creative-mall/src/pages/user/collect.vue（收藏）
- creative-mall/src/pages/user/footprint.vue（足迹）

## 已知的AGENTS.md问题
- 用户评价功能：商品评价功能未实现

## 输出要求

### 1. 创建问题报告
创建问题报告到 `REDBLUE_EXERCISE/issues/R3-{编号}-{slug}.md`

每个问题单独一个文件，文件名格式：
- R3-001-product-stock-mismatch.md
- R3-002-review-spam.md

### 2. 问题报告内容
必须包含：
- **问题描述**：清晰说明发现了什么
- **复现步骤**：如何触发该问题
- **证据**：相关代码位置或截图描述
- **问题级别**：Critical/High/Medium/Low
- **建议分配**：建议哪个蓝队Agent修复

### 3. 问题编号规则
| 问题类型 | 编号前缀 |
|---------|---------|
| 商品库存/价格 | R3-001~R3-010 |
| 评价相关 | R3-011~R3-020 |
| 搜索相关 | R3-021~R3-030 |
| 收藏/足迹 | R3-031~R3-040 |
| 其他 | R3-041~R3-050 |

## 完成后
向总指挥汇报：
1. 共发现几个问题
2. 分别是哪些（编号+简短描述+级别）
3. 建议分配给哪个蓝队Agent

## 积分规则
- 发现Critical：+15分/个
- 发现High：+10分/个
- 发现Medium：+5分/个
- 发现Low：+2分/个
- 有效报告奖励：+5分/个

## 注意事项
- 测试要覆盖前后端
- 问题必须实际验证，不能仅凭代码推断
- 同一功能多个问题要分别报告