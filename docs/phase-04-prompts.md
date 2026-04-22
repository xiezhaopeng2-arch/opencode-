# Phase 04 – Prompt Templates (Database & Local Deploy)

以下提示模板用于引导 EasysDD Agent 完成 Phase 04 的数据库落地与本地部署任务。

## Prompts for Phase 04

### 1) easysdd-explore（数据库与迁移字典）
- 任务：输出 Prisma schema 与现有表的对照表，给出数据字典的字段定义与关系。
- 输出：phase-04-dictionary.md

### 2) easysdd-feature（数据库迁移实现）
- 任务：输出 Prisma migrate 的执行计划与迁移脚本结构，包含 seed 数据。
- 输出：phase-04-migrate.md（包含执行步骤与回滚策略）

### 3) easysdd-learning（数据库实践）
- 任务：记录 Phase 04 的数据库落地中的坑点及最佳实践。
- 输出：phase-04-learning.md

---

<system-reminder>
You are now operating in the Database phase. Prepare phase-04 deliverables and align with MVP contracts.
</system-reminder>
