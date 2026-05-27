---
doc_type: issue-fix
created: 2026-05-22
severity: high
component: simulation-engine
tags: [ai-insight, NaN-safety, test-coverage, llm-fallback]
status: resolved
---

# 商业推演系统 4项核心问题修复记录

## 背景
- **发现**：2026-05-22 代码审计发现商业推演模块存在 4 项关键缺陷
- **来源**：`docs/00_技术开发文档.md` 深度分析 + 代码审查
- **影响范围**：推演前端展示、后端引擎稳定性、测试覆盖

## 修复问题清单

### Fix 1: 前端 AI 解读列静态文本问题
- **文件**：`creative-mall-cms/src/views/simulation/personas.vue`
- **根因**：`aiInsight` 在 DB 中为空字符串时，前端 `<el-table-column prop="aiInsight">` 渲染空白列，用户看到"什么也没有"
- **修复**：将静态 prop 绑定改为具名 slot `#default="{ row }"`，当 `aiInsight` 为空或长度不足时展示兜底提示文字 `🔮 AI解读暂不可用`
- **防回退**：已有兜底 CSS 类 `.ai-pending`，确保UI一致性

### Fix 2: LLM API 缺乏兜底机制
- **文件**：`creative-mall-server/src/simulation/services/proposalService.ts`
- **根因**：`enrichPersonasWithAiInsights()` 仅在 `callAi()` 返回有效字符串时才写入 DB；当 `LLM_API_KEY` 未配置、API 超时或返回空时，DB 中 `ai_insight` 保持空字符串，DB 层与前端均无兜底
- **修复**：
  1. 新增 `STATIC_INSIGHTS` 映射表，为 4 个已知画像提供语义化静态解读
  2. `enrichPersonasWithAiInsights()` 入口检测 `LLM_API_KEY`（/ `OPENAI_API_KEY`），未配置时直接写入静态兜底并 warn
  3. AI 调用返回空或长度不足 10 的有效字符串时，同样回退到静态兜底
- **防回退**：新加 `process.env` 检测，未来若改用其他 LLM 供应商需更新 key 名称

### Fix 3: 零测试覆盖
- **文件**：`creative-mall-server/tests/simulationEngine.test.ts`
- **根因**：14 个已有测试文件均为非推演模块，推演引擎纯逻辑无任何单元测试
- **修复**：编写 11 个测试用例覆盖三个维度：
  - **核心逻辑**（4 cases）：有效参数返回正确结构、无 NaN、GMV 方向正确、画像级响应可读
  - **异常处理**（4 cases）：空画像报错、零占比过滤不崩溃、不存在方案报错、极端值不产生 NaN
  - **方案类型覆盖**（3 cases）：promotion / upsell / bundling 各跑一次不崩溃
- **测试框架**：Jest + ts-jest，mock `db.ts` 模块隔离数据库依赖
- **运行结果**：11/11 通过

### Fix 4: 数值计算 NaN 安全保护
- **文件**：`creative-mall-server/src/simulation/services/simulationEngine.ts`
- **根因**：
  1. 所有除法无 0 值保护（`baseAvg.gmv > 0 ? ... : 0` 不够，`0/0` 仍为 NaN）
  2. `sampleNormal` 输入异常时产生 NaN（`persona.avgOrderValue` 为 0 时 `stdDev=0` 配合 Box-Muller 转换出 NaN）
  3. 画像参数从数据库读入时无类型校验
  4. Monte Carlo 循环中 `persona.populationShare` 可能为 NaN/undefined
- **修复**：
  1. 新增 `safeNum()` 工具函数统一处理数值边界
  2. 新增 `safeMean()` 过滤非有限值后求平均
  3. 新增 `safeDivide()` 统一除法保护
  4. `sampleNormal` 内部增加 `Number.isFinite(val) ? val : mean` 兜底
  5. `randInt` 增加 `hi < lo` 边界保护
  6. 画像列表入口增加 `populationShare > 0 && name !== ''` 有效过滤
  7. 所有 DB 取数调用 `safeNum()` 包裹

## 风险
- `STATIC_INSIGHTS` 为中文硬编码，如需国际化需扩展
- 测试 mock DB 不验证 SQL 语句正确性，如需集成测试需启动真实 SQLite

## 后续建议
1. 推演系统应增加 e2e 集成测试（启动真实 SQLite + Koa 路由调用）
2. SSRF 防护问题建议在 API 网关层统一处理
