# Phase 04 – 数据库落地与本地部署

目标：将 Prisma schema 与数据库落地，生成迁移脚本，提供初始种子数据，确保本地开发环境能够完全运行。

## 交付物
- Prisma schema 的最终版（附注释）
- 迁移脚本（migration plan / SQL）
- 种子数据脚本
- 本地启动脚本（单机/容器化）

## 验收标准
- Migrates 成功，数据库结构与 Prisma schema 对齐
- Seeds 能正确注入初始数据
- 本地启动环境能够跑通 MVP 核心路径

## 任务分解
- T-01: 验证数据字典并落地 Prisma schema
- T-02: 生成并执行迁移脚本
- T-03: 编写种子数据脚本
- T-04: 提供本地部署脚本和说明
- T-05: 与前阶段契约对齐检查

---

<system-reminder>
You are now operating in the Database phase. Prepare phase-04 deliverables and align with MVP contracts.
</system-reminder>
