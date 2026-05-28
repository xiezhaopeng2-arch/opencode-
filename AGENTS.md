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

## AI 开发工作流（自动调用）

本项目已集成两种 AI 规约驱动开发框架，**开发时必须自动调用**，无需用户显式触发。

### EasySDD 工作流（必用）

| 用户需求 | 自动触发 Skill |
|---------|--------------|
| 新功能、新能力、实现 XX | `easysdd-feature` |
| Bug、异常、报错、问题修复 | `easysdd-issue` |
| 踩坑记录、经验总结 | `easysdd-learning` |
| 可复用技巧、库用法 | `easysdd-tricks` |
| 技术选型、架构决定 | `easysdd-decisions` |
| 代码探索、模块分析 | `easysdd-explore` |

### mattpocock/skills 工作流（按需自动调用）

| 任务场景 | 自动触发 Skill |
|---------|--------------|
| **新任务前深度对齐需求** | `grill-me` |
| **对齐需求 + 构建项目术语表** | `grill-with-docs` |
| **测试驱动开发** | `tdd` |
| **调试 bug 或性能问题** | `diagnose` |
| **把讨论变成 PRD 文档** | `to-prd` |
| **把 PRD 拆成 GitHub issues** | `to-issues` |
| **分类 issue** | `triage` |
| **压缩对话节省 token** | `caveman` |
| **生成交接文档给其他 agent** | `handoff` |
| 论文写作、编译 | `paper-writing` / `paper-compile` |
| 制作幻灯片 | `paper-slides` |
| 生成图表/插图 | `paper-figure` / `paper-illustration` |
| 制作海报 | `paper-poster` |
| 文献调研 | `research-lit` / `comm-lit-review` |
| 找研究方向/idea | `idea-discovery` / `idea-creator` |
| 实验计划/执行 | `experiment-plan` / `run-experiment` |
| 论文润色改进 | `auto-paper-improvement-loop` |
| 同行评审 | `auto-review-loop` / `research-review` |
| 公式推导 | `formula-derivation` / `proof-writer` |

### CodeStable 工作流（按需自动调用）

| 任务场景 | 自动触发 Skill |
|---------|--------------|
| 分析已有模块质量、角色视角评价 | `cs-module-review` |
| 新功能开发（完整流程） | `cs-feat` |
| 方案设计 + checklist | `cs-feat-design` |
| 快速模式直接开干 | `cs-feat-ff` |
| 分步实现 | `cs-feat-impl` |
| 验收闭环 | `cs-feat-accept` |
| 架构维护 | `cs-arch` |
| Bug 修复全流程 | `cs-issue` → `cs-issue-report` / `cs-issue-analyze` / `cs-issue-fix` |
| 项目进度审计（对着清单查） | `cs-audit` |
| 外部方案可行性审计 | `cs-proposal-audit` |
| 交付验收（跑 build/test/lint） | `cs-delivery-acceptance` |
| 技术选型/架构决定归档 | `cs-decide` |
| 踩坑/经验沉淀 | `cs-learn` |
| 讨论模糊想法 | `cs-brainstorm` |
| 大需求规划 + 子 feature 拆解 | `cs-roadmap` |

### projectinit 工作流

项目治理骨架初始化器，用于新项目的初始化和需求收集。

| 触发方式 | 说明 |
|---------|------|
| `/projectinit` | 显式调用初始化器 |
| `/projectinit <诉求>` | 带初始诉求启动 |

状态流程：Bootstrap → Collecting → Boundary Locked → Materialized → Auto → Frozen

## 自动调用规则

1. **识别需求时自动加载 Skill**：当用户描述的需求匹配上述场景时，立即使用 `skill` 工具加载对应 Skill
2. **不等待用户显式要求**：只要任务场景匹配，立即主动调用相关 Skill
3. **EasySDD 优先**：日常开发任务优先使用 EasySDD 系列 Skill
4. **mattpocock/skills 自动调用**：对于新任务对齐、TDD、调试、文档转换等场景，必须自动调用对应的 mattpocock/skills

## 多 Agent 开发配置

本项目配置了6个专用 agent（在 `opencode.json` 中定义），开发时按任务类型自动加载 `opencode.json` 中对应的提示词文件：

| Agent ID | 提示词文件 | 职责 |
|---------|----------|------|
| `master-agent` | `.opencode/agents/master-agent.md` | 主协调 agent，调配子 agent |
| `agent-1-payment` | `.opencode/agents/agent-1-payment.md` | P0售后/退款 + P0卡券前端 |
| `agent-2-cms` | `.opencode/agents/agent-2-cms.md` | P1 CMS管理页面 + P2 CMS高级管理 |
| `agent-3-frontend` | `.opencode/agents/agent-3-frontend.md` | P1客服功能 + P2前端体验页面 |
| `agent-4-debt-marketing` | `.opencode/agents/agent-4-debt-marketing.md` | 技术债务 + P3营销扩展 |
| `agent-5-verification` | `.opencode/agents/agent-5-verification.md` | 验证与测试：全项目代码检查、模拟测试、bug追踪 |

**规则**：每个 agent 启动时必须先 `Read` 自己的提示词文件，严格遵守其中的 Skill 使用规则。发现冲突时暂停并通知主 agent。
5. **组合使用**：复杂任务可以组合多个 Skill（如 research-pipeline = idea-discovery + experiment-plan + paper-writing）
