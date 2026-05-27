# 广西规划馆文创商城 - 开发规范

## Harness 框架（最高优先级 — 先读这个）

本项目已接入 [Harness AI 约束框架](.harness/HARNESS.md)。核心规则：

1. **会话启动** → 先读 `.harness/progress.md`
2. **代码生成后** → lint → 类型检查 → 测试 → 构建（反馈层门禁链）
3. **禁止** → 危险操作黑名单、生产环境直连、全局安装
4. **升级** → schema/支付/配置变更 → 人工确认
5. **护栏** → 每次出错加护栏，不写"请记得"

> 完整宪法: `.harness/HARNESS.md` | 任务追踪: `.harness/TASKS.yaml`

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
5. **组合使用**：复杂任务可以组合多个 Skill（如 research-pipeline = idea-discovery + experiment-plan + paper-writing）

## 技术栈

- 前端：uni-app + Vue3 + TypeScript + uView-plus
- 后端：Node.js + Koa/Express + MySQL + Redis
- CMS：Vue3 + Element Plus

## 开发规范

- 遵循 Conventional Commits 规范
- 使用 TypeScript 严格模式
- API 接口遵循 RESTful 规范
