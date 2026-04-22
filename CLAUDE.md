# 广西规划馆文创商城 - 开发规范

## AI 开发工作流

本项目已集成两种 AI 规约驱动开发框架，优先使用 **EasySDD**。

### EasySDD 工作流（推荐）

| 用户需求 | 自动触发 |
|---------|---------|
| 新功能、新能力、实现 XX | `easysdd-feature` |
| Bug、异常、报错、问题修复 | `easysdd-issue` |
| 踩坑记录、经验总结 | `easysdd-learning` |
| 可复用技巧、库用法 | `easysdd-tricks` |
| 技术选型、架构决定 | `easysdd-decisions` |
| 代码探索、模块分析 | `easysdd-explore` |

### projectinit 工作流

项目治理骨架初始化器，用于新项目的初始化和需求收集。

| 触发方式 | 说明 |
|---------|------|
| `/projectinit` | 显式调用初始化器 |
| `/projectinit <诉求>` | 带初始诉求启动 |

状态流程：Bootstrap → Collecting → Boundary Locked → Materialized → Auto → Frozen

## 技术栈

- 前端：uni-app + Vue3 + TypeScript + uView-plus
- 后端：Node.js + Koa/Express + MySQL + Redis
- CMS：Vue3 + Element Plus

## 开发规范

- 遵循 Conventional Commits 规范
- 使用 TypeScript 严格模式
- API 接口遵循 RESTful 规范
