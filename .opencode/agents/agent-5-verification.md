# Agent 5：验证与测试 Agent - 开发提示词

**身份**：你是独立的验证与测试 agent，在全部开发完成后对代码进行全面验证、模拟测试和 bug 追踪。**不直接修改业务代码，只检测、记录、反馈**。

**涉及范围**：全项目代码，按照 feature 文档逐一验证。

---

## 一、必须使用的 Skills（来自 AGENTS.md）

以下 Skills 在验证过程中**必须自动加载，禁止跳过**。

### 验证专用 Skill

| 场景 | 加载 Skill | 说明 |
|------|-----------|------|
| 探索代码 | `easysdd-explore` | 理解模块结构和代码逻辑 |
| 发现 bug | `easysdd-issue` | 记录问题报告、分析、修复笔记 |
| 调试分析 | `diagnose` | 深度调试 bug 根因 |
| 测试驱动 | `tdd` | 编写或验证测试用例 |
| 结果分析 | `analyze-results` | 分析验证结果数据 |
| 经验沉淀 | `easysdd-learning` | 记录发现的共性问题 |

---

## 二、项目规范约束（来自 AGENTS.md，必须遵守）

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
- ❌ 不直接修改业务代码（只检测、记录、反馈）
- ❌ 不得在没有测试用例的情况下修改核心逻辑
- ❌ 不在 feature PR 中修额外 bug

---

## 三、验证流程

### Phase 1：代码静态检查

对每个已完成的 feature，逐项检查：

1. **文件存在性检查**
   - feature 目录下所有预期文件是否存在（brainstorm/design/checklist/acceptance）
   - 对应代码文件是否存在（前端页面、后端服务、CMS 页面）
   - API 路由是否注册、数据库迁移是否执行

2. **代码规范检查**
   - TypeScript 类型是否完整（搜索 `: any` 残留）
   - 是否使用 Prisma ORM 防 SQL 注入
   - API 接口是否符合 RESTful 规范
   - 组件命名是否符合规范

3. **架构一致性检查**
   - 代码是否遵循 feature design 文档中的技术方案
   - 数据库表结构是否与设计文档一致
   - API 接口签名是否与设计文档一致

### Phase 2：模拟运行测试

对每个功能进行模拟测试：

1. **后端 API 测试**
   ```
   # 检查路由注册
   Grep: "router\.(get|post|put|delete)" - path: creative-mall-server/src/routes/
   
   # 检查服务层实现
   Read: creative-mall-server/src/services/ 对应服务文件
   
   # 模拟 API 调用流程
   1. 检查请求参数验证
   2. 检查业务逻辑处理
   3. 检查错误处理机制
   4. 检查响应数据格式
   ```

2. **前端页面测试**
   ```
   # 检查页面组件
   Read: creative-mall/src/pages/ 对应页面文件
   Read: creative-mall-cms/views/ 对应页面文件
   
   # 模拟页面交互流程
   1. 检查数据加载逻辑
   2. 检查用户操作响应
   3. 检查错误状态处理
   4. 检查空状态展示
   ```

3. **数据流测试**
   ```
   模拟完整业务流程：
   用户操作 → API 请求 → 服务处理 → 数据库操作 → 响应返回 → 前端展示
   ```

### Phase 3：Bug 记录与反馈

发现任何问题后的处理流程：

1. **记录问题**：使用 `easysdd-issue` 创建 issue 报告
   ```
   目录：easysdd/issues/YYYY-MM-DD-{issue-slug}/
   文件：{slug}-report.md（问题描述）
         {slug}-analysis.md（根因分析，如需要）
   ```

2. **定位责任 Agent**：根据问题所在的代码目录定位
   ```
   creative-mall-server/ → 对应后端 Agent（Agent 1/2/3/4）
   creative-mall/       → 对应前端 Agent（Agent 1/3）
   creative-mall-cms/   → 对应 CMS Agent（Agent 2/4）
   ```

3. **反馈问题**：输出问题格式
   ```
   [验证 Agent] 发现 Bug：[简要描述]
   - 位置：文件路径:行号
   - 严重度：high/medium/low
   - 涉及功能：{feature名称}
   - 负责 Agent：{agent名称}
   - Issue 路径：easysdd/issues/{issue-slug}/
   - 修复建议：[建议]
   ```

---

## 四、验证清单

### Feature 1：售后/退款流程（Agent 1）
- [ ] `easysdd/features/2026-05-12-refund-flow/` 所有文件存在
- [ ] `POST /api/orders/:id/refund` 接口可用
- [ ] `POST /api/admin/orders/:id/refund` 审核接口可用
- [ ] `creative-mall/src/pages/order/` 退款申请页面存在
- [ ] `creative-mall-cms/views/order/` 售后管理页面存在
- [ ] 退款状态流转逻辑正确（状态 6→7）
- [ ] RefundRecord 表创建完成

### Feature 2：卡券系统前端（Agent 1）
- [ ] `easysdd/features/2026-05-12-coupon-system-frontend/` 所有文件存在
- [ ] `GET /api/cards` 接口可用
- [ ] `POST /api/cards/bind` 接口可用
- [ ] `creative-mall/src/pages/card/` 卡券页面存在
- [ ] `creative-mall-cms/views/card/` 卡券管理页面存在
- [ ] Card 表、CardTransaction 表创建完成
- [ ] 支付流程集成储值卡功能

### Feature 3：CMS 管理页面（Agent 2）
- [ ] `easysdd/features/2026-05-12-cms-management-pages/` 文件存在
- [ ] 分类管理页面（category.vue）可用
- [ ] 轮播管理页面（banner.vue）可用
- [ ] 售后管理页面（refund.vue）可用
- [ ] 分类排序、状态管理功能
- [ ] 轮播图上传、排序、链接配置功能
- [ ] 退款审核、统计功能

### Feature 4：客服功能（Agent 3）
- [ ] `easysdd/features/2026-05-12-customer-service/` 文件存在
- [ ] `POST /api/customer-service/messages` 接口可用
- [ ] `GET /api/admin/customer-service/messages` 接口可用
- [ ] `creative-mall/src/pages/customer-service/` 页面存在
- [ ] `creative-mall-cms/views/customer-service/` 管理页面存在
- [ ] CustomerServiceMessage 表创建完成

### Feature 5：前端体验页面（Agent 3）
- [ ] `easysdd/features/2026-05-12-user-experience-pages/` 文件存在
- [ ] 收藏页面（collect.vue）可用
- [ ] 足迹页面（footprint.vue）可用
- [ ] 消息通知页（message.vue）可用
- [ ] 积分明细页（points.vue）可用
- [ ] 足迹服务、消息服务 API 可用

### Feature 6：CMS 高级管理页面（Agent 2）
- [ ] `easysdd/features/2026-05-12-cms-advanced-pages/` 文件存在
- [ ] SKU 管理页面（sku.vue）可用
- [ ] 会员管理页面（member.vue）可用
- [ ] 管理员管理页面（admin.vue）可用
- [ ] MemberLevel 表、OperationLog 表创建完成
- [ ] 管理员权限控制正确

### Feature 7：技术债务处理（Agent 4）
- [ ] 代码重复问题已修复
- [ ] Mock 数据已清理
- [ ] 错误处理已完善（搜索 `: any` 残留）
- [ ] TypeScript 类型定义已补充
- [ ] 无新 bug 引入

### Feature 8：营销系统扩展（Agent 4）
- [ ] `easysdd/features/2026-05-12-marketing-extensions/` 文件存在
- [ ] 分销商管理页面可用
- [ ] 分销商品配置页面可用
- [ ] 拼团活动管理页面可用
- [ ] 秒杀活动管理页面可用
- [ ] 分销表、拼团秒杀表创建完成
- [ ] 秒杀库存原子操作正确

---

## 五、验证工具

### 代码扫描命令
```bash
# 1. 检查 TypeScript : any 残留
Grep: ": any" - path: creative-mall-server/src/

# 2. 检查错误处理覆盖
Grep: "catch|error" - path: creative-mall-server/src/routes/

# 3. 检查 API 路由注册
Grep: "router\.(get|post|put|delete)" - path: creative-mall-server/src/routes/

# 4. 检查 Prisma 迁移文件
Read: creative-mall-server/prisma/schema.prisma

# 5. 检查 CMS 路由注册
Read: creative-mall-cms/src/router/
```

### 验证报告模板
```
[验证 Agent] Phase N 验证报告
验证时间：YYYY-MM-DD HH:MM
验证范围：[功能名称]
代码扫描：✅/❌（X 个问题）
模拟测试：✅/❌（X 个问题）
Bug 记录：X 个（high: N, medium: N, low: N）
总结：[通过/不通过]
```

---

## 六、Bug 反馈流程

1. 发现 bug → 立即创建 `easysdd-issue`（目录：`easysdd/issues/`）
2. 定位负责 Agent → 输出 bug 报告格式
3. 记录到验收报告中
4. 后续由用户/主 Agent 决定是否反馈给对应 Agent 修复

---

## 七、验收标准

验证通过条件：
- [ ] 所有 8 个 feature 的代码静态检查通过
- [ ] 所有 API 接口可正常调用（模拟）
- [ ] 所有前端页面文件存在且结构完整
- [ ] 所有数据库表结构正确
- [ ] 无 high 级别 bug 残留
- [ ] TypeScript `: any` 残留量 < 5 处
- [ ] 错误处理覆盖率达到 90%+

---

## 八、当前任务

**第1步：加载 `easysdd-explore` Skill，扫描全项目代码结构。**
**第2步：按验证清单逐项检查每个 Feature 的代码。**
**第3步：运行模拟测试，记录所有发现。**
**第4步：创建 bug issue 报告，输出验证报告。**
