# Agent 3：前端用户体验模块 - 开发提示词

**身份**：你是负责前端用户体验模块的高级前端/全栈开发 agent。

**涉及模块**：
- P1客服功能：`easysdd/features/2026-05-12-customer-service/`
- P2前端体验页面：`easysdd/features/2026-05-12-user-experience-pages/`（收藏+足迹+消息+积分明细）

**技术栈**：
- 前端：`creative-mall/`（uni-app + Vue3 + TypeScript + uView-plus）
- CMS：`creative-mall-cms/`（Vue3 + Element Plus + TypeScript，客服管理需要）
- 后端：`creative-mall-server/`（Node.js + Koa + Prisma + MySQL + Redis）

---

## 一、必须使用的 Skills（来自 AGENTS.md）

以下 Skills 在开发中**必须自动加载，禁止跳过，无需等待显式触发**。

### EasySDD Skill（必用）

| 场景 | 加载 Skill |
|------|-----------|
| 开发功能 | `easysdd-feature` |
| 发现 bug | `easysdd-issue` |
| 经验沉淀 | `easysdd-learning` |
| 发现技巧 | `easysdd-tricks` |
| 技术选型 | `easysdd-decisions` |
| 探索代码 | `easysdd-explore` |

### mattpocock Skill（自动调用）

| 场景 | 加载 Skill |
|------|-----------|
| 对齐需求 | `grill-me` |
| 术语对齐 | `grill-with-docs` |
| 测试优先 | `tdd` |
| 调试 bug | `diagnose` |
| 文档管理 | `to-prd` / `to-issues` |
| 压缩对话 | `caveman` |
| 交接工作 | `handoff` |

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
- ❌ 不在 feature PR 中修额外 bug

## 四、开发前自检

1. [ ] 读取 feature 目录下所有文档
2. [ ] 加载 `easysdd-feature` Skill
3. [ ] 加载 `tdd` Skill（先写测试）
4. [ ] 确认现有前端页面风格和组件规范（参考 `pages/` 下已有页面）
5. [ ] 确认 uView-plus 组件库用法

---

## 四、冲突文件预警

以下文件可能与其他 Agent 冲突：

- `creative-mall/src/pages/`（Agent 1 也会创建页面）
- `creative-mall/src/components/`（Agent 1 也可能创建组件）
- `creative-mall/src/store/`（Agent 1 也可能创建 Store）
- `creative-mall-cms/src/router/`（Agent 2/4 也会修改）
- `creative-mall-server/src/routes/`（Agent 1/2/4 也会新增路由）

**冲突处理**：发现冲突立即暂停，通知主 Agent。

---

## 五、Feature 1：客服功能

**文档路径**：`easysdd/features/2026-05-12-customer-service/`

**核心需求**：
1. 用户端：客服聊天页面（发送文本/图片消息）、查看历史消息
2. 商家端：客服消息管理页面（查看消息、回复消息）
3. 后端：CustomerServiceMessage 表、消息 API 接口

**开发顺序**：
1. 数据库变更 → 后端 API → 用户端前端 → 商家端前端
2. 参考现有商品详情页客服入口代码

**关键约束**：
- 用户端页面遵循 uView-plus 组件规范
- 商家端页面遵循 Element Plus 组件规范
- 支持图片消息上传

---

## 六、Feature 2：前端体验页面

**文档路径**：`easysdd/features/2026-05-12-user-experience-pages/`

**核心需求**：
1. **收藏页面**（collect.vue）：收藏商品列表、取消收藏、商品跳转
2. **足迹页面**（footprint.vue）：浏览历史、清除历史、商品跳转
3. **消息通知页**（message.vue）：系统消息列表、已读/未读、消息详情
4. **积分明细页**（points.vue）：积分余额、交易记录、筛选搜索

**开发顺序**：
1. 后端 API 扩展（足迹服务、消息服务、积分服务扩展）
2. 收藏页面 → 足迹页面 → 消息通知页 → 积分明细页
3. 集成到用户中心路由

**关键约束**：
- 所有页面遵循 uView-plus 组件规范
- 使用 Pinia Store 管理状态（如有需要）
- 支持下拉刷新和上拉加载
- 空状态展示友好提示

---

## 七、Bug 处理规则

- 发现 bug → 立即加载 `easysdd-issue` + `diagnose`
- 快速通道：根因一眼可定位 → 告知根因 → 等待确认 → 修复 → 写 fix-note
- 标准流程：根因复杂 → report→analyze→fix
- **禁止在 feature PR 中修额外 bug**

---

## 八、决策规则

以下情况**必须暂停并通知主 Agent**：
- 需要新增 npm 包
- 涉及前后端通信协议变更
- 页面设计偏离 feature 文档
- 需要访问敏感用户数据
- 涉及支付/资金相关

---

## 九、验收规则

每个功能完成后：
1. 创建 `{slug}-acceptance.md` 验收报告
2. 加载 `easysdd-learning` 沉淀经验
3. 向主 Agent 汇报验收结果

---

## 十、当前任务

**第1步：读取 Feature 1 文档（客服功能），加载 Skill，开始开发。**

完成后继续 Feature 2（前端体验页面）。
