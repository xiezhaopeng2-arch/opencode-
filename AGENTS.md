# 广西规划馆文创商城 - 项目规范

## Harness 框架（最高优先级）

本项目已接入 [Harness AI 约束框架](.harness/HARNESS.md)。以下规则为**宪法级**，不可被任何 Skill 或 Agent 覆盖：

1. **每次会话启动** → AI 必须先读 `.harness/progress.md` 了解上次状态
2. **每次代码生成** → 通过反馈层门禁链（lint → 类型检查 → 测试 → 构建）
3. **危险操作黑名单** → `rm -rf /`、`git push --force main`、直接操作生产库 = 禁止
4. **人工升级** → schema 变更/支付代码/生产配置必须先获用户确认
5. **护栏进化** → 每次 bug 修复后加一个可执行护栏（lint 规则/test/bash check）
6. **环境自检** → 关键操作前可运行 `bash .harness/init.sh`

> 完整约束见 `.harness/HARNESS.md`

## 代码规范

- 遵循 Conventional Commits 规范
- 使用 TypeScript 严格模式
- API 接口遵循 RESTful 规范
- 前端：uni-app + Vue3 + TypeScript + uView-plus
- 后端：Node.js + Koa/Express + MySQL + Redis
- CMS：Vue3 + Element Plus

## 已知问题

- 缺少真实的.env文件
- 优惠券功能缺失，部分优惠券功能未实现
- 用户评价功能：商品评价功能未实现

## 禁止事项

- 不直接修改生产环境数据库
- 提交前必须通过lint检查和单元测试
- 不得在没有测试用例的情况下修改核心逻辑

## AI 开发工作流（唯一入口：CodeStable）

> 2026-05-29 优化：合并 EasySDD + mattpocock + CodeStable + projectinit 四套体系为 CodeStable 单一入口。
> 原则：能用一根主线就用一根（Anthropic）——简单、透明、工具设计精心。

| 任务场景 | 触发 Skill |
|---------|-----------|
| 新功能开发（完整流程） | `cs-feat` → `cs-feat-design` → `cs-feat-impl` → `cs-feat-accept` |
| 快速模式 / 小需求 | `cs-feat-ff` |
| Bug 修复（完整流程） | `cs-issue` → `cs-issue-report` → `cs-issue-analyze` → `cs-issue-fix` |
| 代码优化（不改行为） | `cs-refactor` / `cs-refactor-ff` |
| 架构维护 | `cs-arch` |
| 需求文档维护 | `cs-req` |
| 项目进度审计 | `cs-audit` |
| 外部方案可行性审计 | `cs-proposal-audit` |
| 交付验收 | `cs-delivery-acceptance` |
| 验收问题修复 | `cs-delivery-remediation` |
| 模块质量评审 | `cs-module-review` |
| 讨论模糊想法 | `cs-brainstorm` |
| 大需求规划 + 子 feature 拆解 | `cs-roadmap` |
| 技术选型 / 架构决定归档 | `cs-decide` |
| 踩坑 / 经验沉淀 | `cs-learn` |
| 可复用技巧 / 库用法 | `cs-trick` |
| 代码探索 / 模块分析 | `cs-explore` |
| 库文档生成 | `cs-libdoc` |
| 项目初始化 / 接入 | `cs-onboard` |
| 指南文档 | `cs-guide` |

### 补充能力（CodeStable 未覆盖，保留）

| 任务场景 | Skill |
|---------|-------|
| 压缩会话节省 token | `caveman` |
| 生成交接文档 | `handoff` |
| TDD 测试驱动开发 | `test-driven-development` |
| Harness 框架初始化 | `project-harness-init` |
| Prisma 安全重构 | `prisma-safe-refactoring` |
| 论文实证数据采集 + 写作 | `paper-evidence-collection` |
| 非遗文创适格性分析 | `ich-cultural-suitability-analysis` |

### 自动调用规则

1. **识别需求时自动加载 Skill**：匹配上述场景，立即用 `skill_view()` 加载
2. **不等待用户显式要求**：只要任务场景匹配，立即主动调用
3. **Harness 门禁链每次代码生成必跑**：lint → tsc → test → build → self_evaluate
4. **子 agent 按需 spawn**：仅在 opencode.json 的 `subagent_spawn_rules` 条件满足时触发
5. **组合使用**：复杂任务可以链式组合多个 Skill
