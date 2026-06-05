# Milestone 2: 经营分析系统全栈重构

> 从"店员看不懂的术语面板"升级为"店长一眼懂的电商级分析"

| 字段 | 值 |
|------|-----|
| 日期 | 2026-06-03 |
| 会话范围 | 会话 16-17（6/3 全天） |
| 相关会话 ID | 20260603_112646_462894, 20260603_151848_f0cfe7 |
| 触发技能 | cs-module-review → cs-feat-design → cs-feat-impl |

---

## 做了什么

1. **P0 算术修复（R1）**：calcPromoROI 不再恒等于 0、refundRate 分母修正、totalLineItems 不再统计 SQL 聚合行数、{INJECTED_DATA} 空洞修复、classifyPaymentChannel 加回退
2. **AI 重构（R2）**：PROMPT_TEMPLATE 从"资深零售店长"重写为"电商数据分析师+禁词表"、CHAT_SYSTEM_PROMPT 店长助手化、删除 clerk-adapter.service.ts（~285行）、模型切换 deepseek-flash→deepseek-chat
3. **AI 意图解析（新增）**：替代本地正则 extractDateRange（~163行删除），改为 DeepSeek 解析用户自然语言 → 结构化 JSON → 代码按意图定向查数据库
4. **前端重构（R3）**：clerk-dashboard.vue 重写为「经营分析面板」、retail-dashboard.vue AI决策反馈接入新 diagnosis 格式
5. **图表渲染**：feedback.vue renderMarkdown 解析 `{chartType:'bar',...}` 内联渲染 ECharts
6. **导出 HTML 报告**：生成咨询级 6 维度自包含 HTML，纯 CSS 图表

---

## 关键决策

| 决策 | 原因 | 影响 |
|------|------|------|
| 删除 clerk-adapter，AI 直接白话输出 | 店长不需要翻译层，AI 输出应该本来就是白话 | 减少 285 行维护代码 |
| AI 意图解析替代本地正则 | 正则永远写不完"昨天/上周/三月到四月"的规则 | 每次提问 2 次 API 调用，但回答精准 |
| HTML 导出文件名用 ASCII | HTTP Content-Disposition 头不支持中文 | 文件名 report_日期.html |
| request.ts 加 rawResponse 标志 | 导出返回 HTML 非 JSON，不能走 code===0 检查 | 通用机制，未来所有非 JSON 端点都可用 |

---

## 改动清单

| 文件 | 改动类型 | 内容 |
|------|---------|------|
| creative-mall-server/src/services/retail-engine.service.ts | 修改 | 5 处 P0 算术修复 |
| creative-mall-server/src/services/retailDiagnosisService.ts | 重写 | Prompt×2 + 类型+意图解析+getHeuristicFallback |
| creative-mall-server/src/services/clerk-adapter.service.ts | 删除 | 不再需要翻译层 |
| creative-mall-server/src/routes/retail-ai.ts | 修改 | /clerk-summary→/store-dashboard + 导出端点 |
| creative-mall-server/src/config/retail-ai.config.ts | 修改 | deepseek-flash→deepseek-chat |
| creative-mall-server/src/controllers/retail-ai.controller.ts | 修改 | 旧 decisionFramework 纠偏→新兜底 |
| creative-mall-cms/src/api/modules/retail.ts | 修改 | 新 StoreDashboardResponse + exportReportHTML |
| creative-mall-cms/src/api/request.ts | 修改 | rawResponse 绕过拦截器 |
| creative-mall-cms/src/views/retail/clerk-dashboard.vue | 重写 | 经营分析面板 |
| creative-mall-cms/src/views/retail/retail-dashboard.vue | 修改 | AI决策反馈更新 |
| creative-mall-cms/src/views/retail/feedback.vue | 修改 | 图表指令渲染 |

> 总改动文件数：11

---

## 质量门禁

| 门禁 | 结果 |
|------|------|
| tsc server | 0 errors ✅ |
| build server | ✅ |
| tsc CMS | 0 new errors ✅（27 预存） |
| build CMS | ✅ |

---

## 发现的隐藏问题

| 问题 | 根因 | 修复 |
|------|------|------|
| calcPromoROI 永远输出 incrementalProfit=0 | 公式恒等于 totalProfit | 改用非促销基线对比 |
| refundRate 分母是 totalNegCount | 用错字段语义 | 改为占本品比例 |
| {INJECTED_DATA} 从未被替换 | CHAT_SYSTEM_PROMPT 缺少注入逻辑 | 在 createChatReply 中替换 |
| 导出 HTML 时 Content-Disposition 报 Invalid character | HTTP 头不支持中文 filename | 改为 ASCII |
| 导出返回 "业务请求失败" | 响应拦截器把 HTML 当 JSON 解析 | rawResponse 标志跳过 |
| 导出报 config is not defined | 响应拦截器用错作用域 | response.config |

---

## 产出物

- AI-DECISION.md（项目决策护栏）
- .harness/state.json（更新）
- milestones/milestone-1.md（待写—商城店员面板 v1）

---

## 遗留待办（给下一轮）

- [ ] R4: 全线图表矩阵（6 张图对比展示）
- [ ] Harness L2+L3 回归全量
- [ ] 库存预警数据源确认
- [ ] 移动端布局适配

---

## 关联

- 上级里程碑：milestone-1（店员面板 v1）
- 工作流文档：D:\规划馆实习\AI\workflow\
- skills: user-workflow + cs-module-review + cs-feat-impl

---

*本里程碑完成日期：2026-06-03*
