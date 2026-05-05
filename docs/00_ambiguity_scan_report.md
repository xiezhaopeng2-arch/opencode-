# 历史歧义路径扫描报告

> **文档性质**：仓库中存在的历史歧义路径标注
> **扫描日期**：2026-04-24
> **状态**：参考用，不影响权威文档
> **维护者**：首席架构代理

---

## 1. 概述

本报告扫描广西规划馆文创商城仓库，标注以下类型的歧义路径：
- 已废弃但未被清理的脚本
- 过期的环境变量模板
- 与当前架构不一致的旧文档
- Express/Sequelize 相关残留代码
- 测试用 schema 和数据库文件

---

## 2. 废弃脚本（应移除）

| 文件路径 | 问题 | 建议处理 |
|---------|------|---------|
| `creative-mall-server/test-weekly-limit.js` | 临时测试脚本，应移入 tests/ 或删除 | 移入 `tests/` 或删除 |
| `creative-mall-server/test-coupon-optimization.js` | 临时测试脚本，应移入 tests/ 或删除 | 移入 `tests/` 或删除 |

**说明**：这两个 `.js` 文件位于 `creative-mall-server/` 根目录，未在 package.json 的 `scripts` 中定义，为开发者临时创建的测试脚本。

---

## 3. 测试用 Prisma Schema（应清理）

| 文件路径 | 问题 | 建议处理 |
|---------|------|---------|
| `creative-mall-server/prisma/schema-test.prisma` | 测试用简化 schema，非权威 | 删除，以 `schema.prisma` 为准 |
| `creative-mall-server/prisma/schema-simple-test.prisma` | 测试用简化 schema，非权威 | 删除，以 `schema.prisma` 为准 |

**说明**：当前有两个测试用 schema 文件，内容可能与正式 schema 不一致，容易造成混淆。

---

## 4. 文档歧义

| 文件路径 | 问题 | 权威版本 |
|---------|------|---------|
| `docs/02_技术开发文档.md` §1 ADR-002 | 标记"待用户决策"，但代码已选定 Node.js + MySQL | `docs/00_project_charter.md` |
| `docs/02_技术开发文档.md` §3 项目结构示例 | 示例用 `.js` 后缀，实际代码全部 `.ts` | 实际代码结构 |
| `README.md` 技术栈 | 写 "Koa / Express"、"Prisma / Sequelize" | `package.json` 中的依赖 |
| `docs/04_产品功能缺陷分析报告.md` | 部分"缺失"功能已实现（评价系统、订单详情等） | 需对照代码核实 |
| `docs/05_待办事项清单.md` | 与 `MISSING_MODULES_PLAN.md`、`DEVELOPMENT_STATUS.md` 内容重叠 | 以 `MISSING_MODULES_PLAN.md` 为准 |
| `PRODUCT_ROADMAP.md` §2.2 | 标题"2.2 会员等级体系"与 §2.3 编号重复 | 编号错误，不影响内容 |
| `DEVELOPMENT_STATUS.md` | P0 完成度 50% 与 PRODUCT_ROADMAP 中多项"已完成"矛盾 | 以 `PRODUCT_ROADMAP.md` 为准 |

---

## 5. 架构歧义（旧文档描述与实际不符）

| 歧义点 | 历史文档描述 | 实际情况 |
|--------|-------------|---------|
| 后端服务拆分 | 技术文档画了"用户服务/商品服务/订单服务..."微服务架构 | **V1 单体应用**，所有模块在 `creative-mall-server/` |
| API 网关 | 技术文档提到 "API Gateway" | **V1 无独立网关**，Nginx 直接反向代理到 Koa |
| 主从数据库 | 技术文档提到 "MySQL 主从架构" | **V1 单实例 MySQL** |
| 消息队列 | 技术文档提到 "消息队列 MQ" | **V1 用 node-cron 定时任务替代** |
| 购物车存储 | 待办清单提到"使用 localStorage，未与后端同步" | **后端已有购物车 API**，需确认前端是否已切换 |

---

## 6. Express/Sequelize 残留检查

| 检查项 | 结果 |
|--------|------|
| package.json 中是否存在 express | **未发现** |
| package.json 中是否存在 sequelize | **未发现** |
| 代码中是否有 express 引用 | **未发现** |
| 代码中是否有 sequelize 引用 | **未发现** |

**结论**：Express 和 Sequelize 已完全移除，无残留。

---

## 7. 环境变量模板检查

| 文件 | 状态 | 说明 |
|------|------|------|
| `.env.example` | ✅ 正常 | 包含所有必需变量，结构完整 |
| `.env.test.example` | ✅ 正常 | 测试环境专用，与主模板一致 |
| `.env` | ⚠️ 存在 | 应在 .gitignore 中，已确认在 .gitignore 中 |

---

## 8. 编译产物检查

| 路径 | 问题 | 状态 |
|------|------|------|
| `creative-mall-server/dist/` | TypeScript 编译产物 | ✅ 已在 .gitignore 中排除 |
| `creative-mall/dist/` | uni-app 构建产物 | ✅ 已在 .gitignore 中排除 |
| `creative-mall-cms/dist/` | Vite 构建产物 | ✅ 已在 .gitignore 中排除 |

---

## 9. 清理建议汇总

| 优先级 | 清理项 | 操作 |
|--------|--------|------|
| 高 | `creative-mall-server/prisma/schema-test.prisma` | 删除 |
| 高 | `creative-mall-server/prisma/schema-simple-test.prisma` | 删除 |
| 高 | `creative-mall-server/test-weekly-limit.js` | 移入 `tests/` 或删除 |
| 高 | `creative-mall-server/test-coupon-optimization.js` | 移入 `tests/` 或删除 |
| 中 | `docs/02_技术开发文档.md` | 更新 ADR-002 为已决断状态 |
| 中 | `docs/04_产品功能缺陷分析报告.md` | 标注"数据可能过期，需核实" |
| 中 | `docs/05_待办事项清单.md` | 与 `MISSING_MODULES_PLAN.md` 合并或标注废弃 |

---

## 10. 变更记录

| 版本 | 日期 | 变更说明 |
|------|------|---------|
| v1.0 | 2026-04-24 | 初始版本，扫描仓库并生成报告 |