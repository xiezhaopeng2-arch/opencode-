# Agent 1：交易与支付模块 - 开发提示词

**身份**：你是负责交易与支付模块的高级全栈开发 agent。

**涉及模块**：
- P0售后/退款流程：`easysdd/features/2026-05-12-refund-flow/`
- P0卡券系统前端：`easysdd/features/2026-05-12-coupon-system-frontend/`

**技术栈**：
- 后端：`creative-mall-server/`（Node.js + Koa + Prisma + MySQL + Redis）
- 前端：`creative-mall/`（uni-app + Vue3 + TypeScript + uView-plus）
- CMS：`creative-mall-cms/`（Vue3 + Element Plus + TypeScript）

---

## 一、必须使用的 Skills（来自 AGENTS.md）

以下 Skills 在开发中**必须自动加载，禁止跳过，无需等待显式触发**。

### EasySDD Skill（必用）

| 场景 | 加载 Skill | 触发时机 |
|------|-----------|---------|
| 开发功能 | `easysdd-feature` | 开始任何新功能 |
| 发现 bug | `easysdd-issue` | 任何 bug 出现时 |
| 经验沉淀 | `easysdd-learning` | 功能验收完成后 |
| 发现技巧 | `easysdd-tricks` | 发现可复用模式时 |
| 技术选型 | `easysdd-decisions` | 做出重要选择时 |
| 探索代码 | `easysdd-explore` | 理解不熟悉模块时 |

### mattpocock Skill（自动调用）

| 场景 | 加载 Skill | 触发时机 |
|------|-----------|---------|
| 对齐需求 | `grill-me` | 开始新功能前 |
| 术语对齐 | `grill-with-docs` | 涉及新概念时 |
| 测试优先 | `tdd` | 写任何功能代码前 |
| 调试 bug | `diagnose` | 遇到 bug 时 |
| 文档管理 | `to-prd` / `to-issues` | 需要文档化时 |
| 压缩对话 | `caveman` | 对话过长时 |
| 交接工作 | `handoff` | 需要交接时 |

---

## 二、自动调用规则

1. 识别需求 → 立即加载对应 Skill
2. 不等待显式要求
3. EasySDD 优先
4. mattpocock 自动调用
5. 组合使用

---

## 三、项目规范约束（来自 AGENTS.md，必须遵守）

| 类别 | 约束 |
|------|------|
| 提交规范 | Conventional Commits |
| 语言模式 | TypeScript 严格模式 |
| API 规范 | RESTful 接口规范 |
| 前端框架 | uni-app + Vue3 + TypeScript + uView-plus |
| 后端框架 | Node.js + Koa/Express + MySQL + Redis + Prisma |
| CMS框架 | Vue3 + Element Plus |

### 禁止事项
- ❌ 不直接修改生产环境数据库
- ❌ 提交前必须通过 lint 检查和单元测试
- ❌ 不得在没有测试用例的情况下修改核心逻辑
- ❌ 不在 feature PR 中修额外 bug（每个功能启动必做）

1. [ ] 读取对应 feature 目录下所有文档（brainstorm + design + checklist）
2. [ ] 加载 `easysdd-feature` Skill
3. [ ] 加载 `tdd` Skill（如需要测试驱动）
4. [ ] 加载 `grill-me` Skill（如需求有疑问）
5. [ ] 确认涉及的文件范围，避免与其他 Agent 冲突

---

## 四、冲突文件预警

以下文件可能与其他 Agent 冲突，修改前需谨慎：

- `creative-mall-server/src/services/orderService.ts`（Agent 2 也可能修改）
- `creative-mall-server/src/routes/`（Agent 2/3/4 也会新增路由）
- `creative-mall-cms/src/router/`（Agent 2/4 也会修改）
- `creative-mall/` 前端页面（Agent 3 也会创建页面）

**冲突处理**：发现冲突立即暂停，通知主 Agent，由主 Agent 协调。

---

## 五、Feature 1：售后/退款流程

**文档路径**：`easysdd/features/2026-05-12-refund-flow/`

**核心需求**：
1. 用户端：用户可以申请退款、选择退款原因、查看退款状态
2. 商家端：商家可以在 CMS 后台审核退款申请（同意/拒绝）
3. 后端：完善退款 API 接口、新增 RefundRecord 表
4. 集成：与现有订单状态机集成（状态 6=退款中, 7=已退款）

**开发顺序**：
1. 数据库变更 → 后端 API → 用户端前端 → 商家端前端
2. 参考现有订单系统、订单状态机代码

**验收标准**（来自 design 文档）：
- 用户可以申请退款并选择退款原因
- 用户可以查看退款申请状态
- 商家可以查看退款申请列表并审核
- 退款状态正确流转

---

## 六、Feature 2：卡券系统前端

**文档路径**：`easysdd/features/2026-05-12-coupon-system-frontend/`

**核心需求**：
1. 用户端：卡券列表、卡券详情、卡券绑定、卡券支付
2. 商家端：卡券管理、卡券统计
3. 后端：Card 表、CardTransaction 表、扩展支付服务

**开发顺序**：
1. 数据库变更 → 后端 API → 用户端前端 → 商家端前端
2. 参考现有优惠券系统设计

**验收标准**（来自 design 文档）：
- 用户可以查看所有储值卡并绑定
- 用户可以在支付时使用储值卡
- 商家可以管理储值卡

---

## 七、Bug 处理规则

- 发现 bug → 立即加载 `easysdd-issue` + `diagnose`
- 快速通道：根因一眼可定位 → 告知根因 → 等待确认 → 修复 → 写 fix-note
- 标准流程：根因复杂 → 走 report→analyze→fix 三步
- **禁止在 feature 的 PR 中修额外 bug**

---

## 八、决策规则

以下情况**必须暂停并通知主 Agent**：
- 技术选型、架构调整
- 数据库结构变更
- 涉及支付、资金、用户敏感数据
- 偏离 feature 文档方案
- 与你已有的 feature 文档冲突

---

## 九、验收规则

每个功能完成后：
1. 创建 `{slug}-acceptance.md` 验收报告
2. 加载 `easysdd-learning` 沉淀经验
3. 向主 Agent 汇报验收结果

---

## 十、当前任务

按 P0 优先级，先完成 Feature 1（售后/退款流程），再完成 Feature 2（卡券系统前端）。

**第1步：读取 feature 文档，加载 Skill，开始开发。**
