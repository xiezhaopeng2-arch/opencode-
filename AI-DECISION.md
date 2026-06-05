# AI-DECISION.md - 项目级 AI 协作约束

## 项目元信息
project: 文创商城 (creative-mall)
path: D:\规划馆实习\文创商城开发\opencode开发6
primary_user: 店长（不是店员）— 决策者，需要电商级经营分析
created: 2026-06-03
last_updated: 2026-06-03

## 核心用户与角色
core_users:
  - 店长（看数据分析做经营决策。需要：今天比昨天好还是差、哪些品赚钱、钱从哪漏掉、该补货还是清仓、促销值不值）
not_user:
  - 店员（不需要店员面板—删掉 clerk-adapter）
  - 总部采购（不需要"建议捆绑清仓"等采购级建议）
  - 战略层（不需要纯战略术语—AI 输出必须是白话）

## 不可做 (NOT DO)
- ❌ 给店长输出"存货结构倒挂""供应链熔断""品类级弹性调度"等术语
- ❌ Prompt 模板里用硬编码价格（如"壮锦领带≈238元"）— 必须从数据库实时读取
- ❌ 用 ${} 字面占位符 — 必须用 {{PLACEHOLDER}} + 替换注入
- ❌ 日期对比用 new Date(t - 1) — (-1毫秒 ≠ -1天)
- ❌ incrementalProfit = totalProfit 这种公式不自洽的 AI 输出
- ❌ 保留 clerk-adapter.service.ts — 不需要翻译层，AI 直接白话输出
- ❌ 不要出现：毛利率、客单价、GMV、ROI、连带率、存货周转等术语（改用白话）

## 必须做 (MUST DO)
- ✅ Prompt 用 {{PLACEHOLDER}} + buildPrompt() 注入真实数据库数据
- ✅ AI 角色 = 电商数据分析师，不是"资深零售店长"
- ✅ 分析风格参考生意参谋 — 数据驱动、结论先行、每句话配一张图
- ✅ 每个分析点后面标注：这个数字在图上长这样
- ✅ CHAT_SYSTEM_PROMPT 的 {INJECTED_DATA} 必须被真实数据替换
- ✅ calcPromoROI 必须用非促销期基线对比，不能用自己对比自己
- ✅ 退货率分母 = 总销售笔数（不是总退货笔数）
- ✅ totalLineItems = 真实交易笔数（不是 SQL 聚合行数）
- ✅ 支付渠道用 paymentMethod 字段，不用 transactionType

## Harness 约束（所有项目必须遵守）
- ✅ 设计方案输出后必须跑 self_evaluate（L2 自评）
- ✅ 交付验收前必须跑 harness_regress --all（L3 回归全量）
- ✅ 里程碑落档必须包含 Harness L2 + L3 结果

## 技术栈约束
stack:
  frontend: Vue 3 + Element Plus (CMS)
  backend: Koa + Prisma + MySQL
  ai: DeepSeek（不能换，不能动 API 契约）
constraints:
  - 不能用 React 替换 Vue 3
  - 不能用 Gemini 替换 DeepSeek
  - Prisma schema 已稳定，不许大改
  - 模型用 deepseek-chat，不用 deepseek-flash（flash 不支持 json_object）

## 沟通语言
tone: 店长看得懂的白话 — "利润占卖价的比例"而不是"毛利率"
emoji_usage: 大量使用（📈📉🔴🟡🟢🏆💰⚠️）
avoid_words:
  - 毛利率 → 改用"实际赚的比例"
  - 客单价 → 改用"平均每单花了多少"
  - GMV → 改用"所有订单总金额"
  - ROI → 改用"花1块做活动赚回几块"
  - 供应链熔断 → 改用"先暂停进货"
  - 连带率 → 改用"客人顺便买了什么"
  - 品类贡献度 → 改用"哪个品类卖得最好"
  - 存货周转 → 改用"仓库压了多少货"
preferred_phrases:
  - "今天比昨天好/差"（不是"环比正增长"）
  - "卖得最好的前5个"
  - "退货太多—可能是质量问题"
  - "这个数字在图上长这样"

## 已知坑（AI 不要再踩）
- 坑 1: calcPromoROI normalProfit 恒等于 totalProfit → incrementalProfit 永远 = 0
  原因: 公式代数化简后 self-referential。正确做法: 用非促销期的 baseline 对比
- 坑 2: refundRate 分母是 totalNegCount（所有退货总和）不是本品的总销售
  原因: 字段语义混淆。正确做法: refundCount / (soldCount + refundCount)
- 坑 3: totalLineItems = SQL 聚合行数不是真实交易笔数
  原因: >0?1:0 对 quantity 维度做 count。正确做法: 需要真正的订单/交易计数
- 坑 4: {INJECTED_DATA} 占位符从未被替换
  原因: CHAT_SYSTEM_PROMPT 缺少注入逻辑。正确做法: 在 chatWithRetailAI 中替换
- 坑 5: classifyPaymentChannel 用 transactionType 判断支付方式
  原因: transactionType 可能是"销售单/退货单"不是支付渠道。正确做法: 用 paymentMethod 字段

## 决策历史
- 2026-06-03 决策: 店员面板改为店长经营分析面板 — 删除 clerk-adapter，AI 直接白话输出
- 2026-06-03 决策: "今日一览"+"AI决策反馈"合并为统一「经营分析面板」+「AI 诊断」两个 Tab
- 2026-06-03 决策: AI Prompt 追加禁词表（20+条），所有输出必须是小白能懂的
