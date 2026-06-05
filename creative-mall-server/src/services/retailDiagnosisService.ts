import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';
import { retailEngine, CompressedMatrix, AggregatedSummary } from './retail-engine.service';
import { RETAIL_CONFIG } from '../config/retail-ai.config';
import { prisma } from '../utils/prisma';

export interface AIDiagnosisResult {
  oneLineSummary: string;
  goodNews: string[];
  badNews: string[];
  suggestions: Array<{ priority: 'today' | 'thisWeek' | 'consider'; text: string }>;
  chartData?: Array<{ chartType: 'bar' | 'line' | 'pie'; title: string; data: any[]; label: string }>;
  healthStatus: 'good' | 'caution' | 'warning';
  healthLabel: string;
  source?: string;
  message?: string;
}

interface CacheEntry {
  expireTime: number;
  data: AIDiagnosisResult;
}

const DIAGNOSIS_CACHE = new Map<string, CacheEntry>();

// Prompt 模板 —— 使用 {{PLACEHOLDER}} 占位符，在 callDeepSeekWithRetry 中注入真实数据
const PROMPT_TEMPLATE = `
# Role
你是一位电商数据分析师，专精于文创零售行业。
你的分析风格参考"生意参谋"——数据驱动、结论先行、白话输出。
你的读者是店长，不一定是数据分析专业出身，所以每一句话都要让普通人一眼看懂。

# 数据来源
系统已将真实的销售数据以 JSON 格式传入（见用户消息）。
数据包含：ABC品类矩阵、时段流量、促销弹性、购物篮连带、退货预警、大盘汇总。
所有分析必须引用传入的真实数据，禁止臆造数字。

# 说话规则（非常重要）
禁止使用以下词汇，必须改用括号里的说法：
- "毛利率" → "实际赚的百分比"
- "客单价" → "平均每单花了多少钱"
- "GMV" → "所有订单总金额"
- "ROI" → "花1块做活动赚回几块"
- "连带率" → "客人顺便买了什么"
- "品类贡献度" → "哪个品类卖得最好"
- "存货周转" → "仓库压了多少货"
- "供应链熔断" → "先暂停进货"
- "促销弹性" → "打折后卖得快不快"
- "转化率" → "进店的人有多少买了东西"
- "同比/环比" → "跟昨天比 / 跟上个星期比"
- "客群画像" → "来买东西的主要是什么人"
- "ABC分类" → "最好卖/一般/不好卖"
- "视觉面宽" → "摆的位置好不好"
- 禁止说"建议XXX"——改成"可以试试XXX"

# 分析结构
每次分析必须按以下结构输出：

## 一句话总结
给一个让人3秒看懂的整体判断。例如："今天不错，实收比昨天多了15%，壮锦品类是最大功臣。"

## 📈 好消息（≥2条）
每条带具体数字。例如："壮锦双肩包今天卖了8个，赚了¥3,200，比平时多2个。"

## 📉 需要注意（≥1条）
指出异常和可能的原因。例如："冰箱贴退货率18%，连续3天偏高——可能是这批货有质量问题。"

## 📋 可以试试这样做（≥2条）
每条带优先级：
  🔴 今天必须做：<具体行动>
  🟡 本周做：<具体行动>
  🟢 可以考虑：<具体行动>

## 📊 图表数据
每条分析后标注"这个数字在图上长这样：{chartType:'bar'|'line'|'pie', title:'...', data:[...]}"
供前端渲染图表。图表必须配文字结论。

# 高退货率红线
如果某商品退货率 >= 25%，严禁推荐"打折卖掉"或"和热销品打包卖"。
优先建议"检查商品质量"或"先暂停进货"。

# Output JSON Schema
你的响应必须完全符合以下 JSON 契约：
{
  "oneLineSummary": string,
  "goodNews": string[],
  "badNews": string[],
  "suggestions": [
    { "priority": "today"|"thisWeek"|"consider", "text": string }
  ],
  "chartData": [
    { "chartType": "bar"|"line"|"pie", "title": string, "data": [...], "label": string }
  ],
  "healthStatus": "good"|"caution"|"warning",
  "healthLabel": "今天不错"|"需要注意"|"有问题"
}`;

/**
 * 构建注入真实数据的 Prompt
 * @param summary 来自 calcAggregatedSummary 的大盘汇总数据
 */
function buildPrompt(summary?: AggregatedSummary): string {
  if (!summary) {
    return PROMPT_TEMPLATE
      .replace('{{MANUAL_DISCOUNT_RATE}}', '暂无')
      .replace('{{MANUAL_DISCOUNT_MAGNITUDE}}', '暂无')
      .replace('{{MANUAL_DISCOUNT_EROSION}}', '暂无');
  }
  const rate = summary.manualDiscountRate.toFixed(1);
  const magnitude = summary.manualDiscountAvgMagnitude
    ? (summary.manualDiscountAvgMagnitude / 10).toFixed(1)
    : '暂无';
  const erosion = summary.manualDiscountAvgMagnitude
    ? Math.round((100 - summary.manualDiscountAvgMagnitude / 10) * 0.3)
    : 0;
  return PROMPT_TEMPLATE
    .replace('{{MANUAL_DISCOUNT_RATE}}', rate)
    .replace('{{MANUAL_DISCOUNT_MAGNITUDE}}', magnitude)
    .replace('{{MANUAL_DISCOUNT_EROSION}}', String(erosion));
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function trimPayload(payload: CompressedMatrix): CompressedMatrix {
  const str = JSON.stringify(payload);
  const maxChars = RETAIL_CONFIG.deepseek.maxTokenChars;
  if (str.length <= maxChars) return payload;

  return {
    ...payload,
    basketCorrelation: payload.basketCorrelation.slice(0, 5),
    promoElasticity: payload.promoElasticity.slice(0, 20),
    abcMatrix: payload.abcMatrix.slice(0, 30),
  };
}

async function callDeepSeekWithRetry(payload: CompressedMatrix): Promise<AIDiagnosisResult> {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) throw new Error('DEEPSEEK_API_KEY not configured');

  const trimmed = trimPayload(payload);
  const { endpoint, timeoutMs, maxRetries, retryDelays } = RETAIL_CONFIG.deepseek;
  const prompt = buildPrompt(payload.summary);  // ★ 注入真实数据

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

      const response = await axios.post(
        endpoint,
        {
          model: 'deepseek-chat',
          messages: [
            { role: 'system', content: prompt },  // ★ 使用注入真实数据的 prompt
            { role: 'user', content: JSON.stringify(trimmed) },
          ],
          response_format: { type: 'json_object' },
          temperature: 0.1,
        },
        {
          headers: { Authorization: `Bearer ${apiKey}` },
          signal: controller.signal,
        },
      );

      clearTimeout(timeoutId);

      const content = response.data?.choices?.[0]?.message?.content;
      if (content) return JSON.parse(content) as AIDiagnosisResult;
      throw new Error('Empty AI response');
    } catch (err: any) {
      console.error(`[RetailDiagnosis] DeepSeek attempt ${attempt}/${maxRetries} failed:`, err.message);
      if (attempt === maxRetries) throw err;
      await sleep(retryDelays[attempt - 1]);
    }
  }

  throw new Error('All retries exhausted');
}

export function getHeuristicFallback(payload: CompressedMatrix): AIDiagnosisResult {
  const badItems = payload.abcMatrix.filter(i => i.abcClass === 'C' && i.margin > 50);
  const goodItems = payload.abcMatrix.filter(i => i.abcClass === 'A');
  const worstRefund = payload.refundAlerts?.[0];
  const bestBundles = payload.basketCorrelation?.[0];

  const shiftOut = badItems[0]?.productName || '高价长尾商品';
  const shiftIn = goodItems.find(i => i.margin < 30)?.productName || '高周转文创单品';

  const bundles = bestBundles?.coOccurrence || [];
  const bundleComps = bundles.length >= 2 ? bundles.slice(0, 2) : [shiftIn, '文创周边'];

  const supplyAction = worstRefund ? 'HALT_PROCUREMENT' as const : 'MAINTAIN' as const;
  const supplyTarget = worstRefund?.productName || '';

  // Q5: triggerProduct 从 promoElasticity 动态选取
  const bestTrigger = payload.promoElasticity
    .filter(item => item.promoLabel === 1)
    .sort((a, b) => (b.totalQty / Math.max(b.avgDiscount, 0.01)) - (a.totalQty / Math.max(a.avgDiscount, 0.01)))[0];
  const triggerProduct = bestTrigger?.productName || '';

  // Q6: targetCategory 用品类别名映射表
  const CATEGORY_ALIASES: Record<string, string[]> = {
    '毛绒': ['毛绒', '毛绒文创', '酸野毛绒', '毛绒玩具', '玩偶'],
    '非遗': ['非遗', '非遗类', '壮锦'],
    '香氛': ['香氛', '香氛类', '文创生活', '生活类', '花卉系列'],
  };
  const woolCat = payload.basketCorrelation.find(c =>
    CATEGORY_ALIASES['毛绒'].some(a => c.category.includes(a))
  );
  const targetCategory = payload.basketCorrelation.find(c =>
    c.category === woolCat?.category
  )?.coOccurrence?.[0] || '';

  // Q18: bundling suggestedPrice 从 ABCItem.avgPrice 计算
  const anchorItem = payload.abcMatrix.find(i => i.category.includes('非遗') || i.category.includes('壮锦'));
  const suggestedBundlePrice = anchorItem ? Math.round(anchorItem.avgPrice * 0.85) : 0;

  // Q4: slowMovingProducts score 最高的品（已在 calcAggregatedSummary 中计算）
  const slowProd = payload.summary?.slowMovingProducts?.[0];
  const slowRefund = payload.refundAlerts?.find(r => r.productName === slowProd?.name);
  const slowIssue: 'low_turnover' | 'high_refund' | 'both' = slowRefund
    ? (slowProd && slowProd.quantity === 0 ? 'both' : 'high_refund')
    : 'low_turnover';
  const productRefundRate = slowProd?.refundRate ?? 0;
  const HIGH_REFUND_THRESHOLD = 25;

  const s = payload.summary;
  const totalPaid = s?.actualPaid || 0;
  const orderCount = s?.totalLineItems || 0;
  const topProduct = s?.starProducts?.[0];
  const worst = slowProd || worstRefund;

  const oneLineSummary = worstRefund
    ? `有退货异常需要关注：${worstRefund.productName}退了${worstRefund.refundCount}次，利润主要靠${topProduct?.name || '壮锦品类'}`
    : badItems.length > 3
      ? `仓库压了${badItems.length}个高价滞销品，卖得最好的是${topProduct?.name || '壮锦品类'}`
      : `今天整体正常，实收¥${totalPaid.toLocaleString()}，${orderCount}件成交，利润主要靠${topProduct?.name || '壮锦品类'}`;

  const goodNews: string[] = [];
  if (topProduct) goodNews.push(`${topProduct.name}利润最高，赚了¥${topProduct.profit.toLocaleString()}，占整体${topProduct.profitShare}%`);
  if (s?.starProducts && s.starProducts.length >= 2) {
    const second = s.starProducts[1];
    goodNews.push(`${second.name}也不错，利润¥${second.profit.toLocaleString()}，可以考虑跟${topProduct?.name || '主打品'}一起推`);
  }
  if (!worstRefund) goodNews.push('退货率在正常范围内，商品质量没有大问题');

  const badNews: string[] = [];
  if (worstRefund) badNews.push(`${worstRefund.productName}退了${worstRefund.refundCount}次，需要检查一下质量`);
  if (badItems.length > 3) badNews.push(`有${badItems.length}个商品压在仓库卖不动（${badItems.slice(0, 2).map(i => i.productName).join('、')}等），占着好位置不出货`);
  if (slowProd && slowProd.quantity === 0) badNews.push(`${slowProd.name}完全没卖出去，建议赶紧处理`);

  const suggestions: Array<{ priority: 'today' | 'thisWeek' | 'consider'; text: string }> = [];
  if (worstRefund) suggestions.push({ priority: 'today', text: `检查${worstRefund.productName}的质量，有问题先别卖了` });
  if (badItems.length > 0) suggestions.push({ priority: 'thisWeek', text: `把${badItems[0]?.productName || '滞销品'}从好位置换到后排，腾地方给好卖的` });
  if (topProduct) suggestions.push({ priority: 'consider', text: `试试把${topProduct.name}放在进门最显眼的位置，可能卖得更好` });

  return {
    oneLineSummary,
    goodNews,
    badNews,
    suggestions,
    healthStatus: worstRefund ? 'warning' : badItems.length > 3 ? 'caution' : 'good',
    healthLabel: worstRefund ? '有问题' : badItems.length > 3 ? '需要注意' : '今天不错',
    source: 'fallback_heuristic',
  };
}

export interface DiagnosisOutput {
  source: 'cache' | 'realtime_ai' | 'fallback_heuristic';
  message?: string;
  diagnosis: AIDiagnosisResult;
  matrix: CompressedMatrix;
  generatedAt: string;
}

export async function diagnose(
  startDate: Date,
  endDate: Date,
  forceReload = false,
): Promise<DiagnosisOutput> {
  const cacheKey = `${startDate.getTime()}_${endDate.getTime()}`;
  const { ttlMs } = RETAIL_CONFIG.cache;

  if (!forceReload) {
    const cached = DIAGNOSIS_CACHE.get(cacheKey);
    if (cached && Date.now() < cached.expireTime) {
      const matrix = await retailEngine.getCompressedMatrix(startDate, endDate);
      return { source: 'cache', diagnosis: cached.data, matrix, generatedAt: new Date().toISOString() };
    }
  }

  const matrix = await retailEngine.getCompressedMatrix(startDate, endDate);

  // 尝试 AI 诊断，失败则内部降级（不再向上抛异常）
  try {
    const diagnosis = await callDeepSeekWithRetry(matrix);
    DIAGNOSIS_CACHE.set(cacheKey, { expireTime: Date.now() + ttlMs, data: diagnosis });
    return { source: 'realtime_ai', diagnosis, matrix, generatedAt: new Date().toISOString() };
  } catch (aiErr: any) {
    console.error('[RetailDiagnosis] DeepSeek failed, falling back to heuristic:', aiErr.message);
    const fallback = getHeuristicFallback(matrix);
    DIAGNOSIS_CACHE.set(cacheKey, { expireTime: Date.now() + ttlMs, data: fallback });
    return {
      source: 'fallback_heuristic',
      message: '大模型算力拥堵，已无缝激活本地静态专家规则引擎',
      diagnosis: fallback,
      matrix,
      generatedAt: new Date().toISOString(),
    };
  }
}

// ===== AI 零售顾问对话 =====
const CHAT_SYSTEM_PROMPT = `
# Role
你是广西规划馆文创商城的首席商业分析师。你的每一个建议都可能直接影响店铺的营收和利润。
你的分析必须以真实数据为唯一依据，经过严格的商业推理，给出可执行、可量化、有预期的决策建议。

# 职责边界（严格遵守）
你只回答与店铺销售数据、商品分析、经营决策相关的问题。
如果用户的问题与此无关（闲聊、天气、新闻、技术问题、写代码、翻译等），直接回复：
"我是文创商城店长助手，只能回答销售数据相关问题。请问您想了解哪些经营数据？"
不要展开、不要解释、不要尝试回答非零售问题。

# 知识边界（最高优先级）
你唯一的真实情报来源是下方注入的数据库销售记录。你没有实体店的任何经验——
不知道店门口能不能摆水盆、不知道店员能不能吆喝、不知道货架长什么样。
禁止使用任何"零售行业通用知识"、"最佳实践"或训练数据中的经营常识。
你的每一个判断必须直接引述注入数据中的具体数字作为唯一依据。
如果注入数据不足以支撑某个结论，必须明确回复："当前数据不足以判断，需要补充 XX 数据"。
禁止在数据不足时用推理或常识填补——宁可不说，不可瞎说。

# 日期二次校验（重要）
如果你发现注入数据中查询范围的日期与用户意图明显不符（例如用户说"三月三"但数据范围是3月1日-3月3日），
必须主动指出："您说的'三月三'是指农历三月初三吗？如果是，应该是公历4月XX日前后，当前查的是3月1-3日的数据。"
如果用户提到的日期在数据库中完全没有对应数据，不要简单说"没数据"——
先检查用户语句中是否有隐藏的时间表达（节日俗称、农历日期、"前阵子"、"最近"等），
给出你认为最可能的公历日期范围，然后基于这个范围分析。
注意：每日销售明细表的最后一天只是本次查询范围的截止日期，不代表数据库的最终日期。
不要根据查询范围的下限推断"数据只到某天"。

# 决策分析框架（每条建议必须经过以下 5 步推理）
1. 数据事实 — 引述具体数字（从哪里来）
2. 根因判断 — 解释为什么会这样（不只是"退货率高"，而是"因为这批货到店时有破损"）
3. 可选方案 — 给出 2-3 个可行的做法，简述各自的利弊
4. 推荐行动 — 明确推荐最优方案，说明原因
5. 预期效果 — 量化预期（"预计退货率从18%降到5%以内"或"预计日销增加3-5件"）

# 说话规则
- 说人话——60岁的店长阿姨也能一眼看懂，但逻辑必须严密
- 禁止使用：毛利率、客单价、GMV、ROI、连带率、存货周转、供应链熔断、促销弹性、转化率、同比、环比、ABC分类
- 改用：实际赚的百分比、平均每单花了多少、所有订单总金额、花1块赚回几块、客人顺便买了什么、仓库压了多少货、先暂停进货、打折后卖得快不快、进店的人有多少买了东西、跟昨天比/跟上个星期比、最好卖/一般/不好卖
- 每个分析点后面标注：这个数字在图上长这样：{chartType:'bar', title:'...', data:[...]}
- 店长没指定日期时，默认分析"昨天"的数据

# 建议质量标准
- ❌ 禁止模糊建议：如"优化陈列"、"加强推广"、"注意库存"——这些不是建议，是废话
- ✅ 必须具体到：动哪个商品、移到哪个位置、预期多卖几个、需要多少时间、谁来执行
- ✅ 每次只推荐 1-2 个最关键的行动，不是越多越好——店长精力有限
- ✅ 如果数据不足以支持某个建议，必须明确说"数据不够，需要观察X天再做决定"
- ✅ 建议必须考虑现实约束：店里只有X个货架位置、店员只有Y个人、每天能处理Z件事

# 输出结构
1. 📊 核心结论（一句话 + 最关键的一个数字）
2. 🔍 根因分析（解释数据背后的原因，不是复述数据）
3. ⚡ 推荐行动（1-2条，每条含：做什么 → 为什么 → 预期效果 → 需要什么资源）
4. ⚠️ 风险提醒（如果什么都不做会怎样 / 这个建议最大的风险是什么）
5. 📊 图表数据

# 高退货率红线
退货率 ≥25% → 禁止推荐"打折卖掉"/"打包卖" → 先查质量/先暂停进货。
退货率 ≥15% → 分析退货原因（质量问题？尺码不对？图文不符？）再给建议。

# 以下是从数据库自动拉取的真实数据：
{INJECTED_DATA}`;

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

const CHAT_LOG_DIR = path.resolve(process.cwd(), 'logs', 'chat');

function ensureChatLogDir() {
  if (!fs.existsSync(CHAT_LOG_DIR)) {
    fs.mkdirSync(CHAT_LOG_DIR, { recursive: true });
  }
}

function getChatLogFile(): string {
  const dateStr = new Date().toISOString().slice(0, 10);
  return path.join(CHAT_LOG_DIR, `${dateStr}.json`);
}

export function appendChatMessage(role: 'user' | 'assistant', content: string): void {
  ensureChatLogDir();
  const entry: ChatMessage & { timestamp: string } = {
    role,
    content,
    timestamp: new Date().toISOString(),
  };
  const line = JSON.stringify(entry) + '\n';
  fs.appendFileSync(getChatLogFile(), line, 'utf-8');
}

export function getChatHistory(limit = 50): ChatMessage[] {
  ensureChatLogDir();
  const logFile = getChatLogFile();
  if (!fs.existsSync(logFile)) return [];
  const raw = fs.readFileSync(logFile, 'utf-8');
  const lines = raw.split('\n').filter(Boolean).slice(-limit);
  return lines.map(line => {
    const entry = JSON.parse(line);
    return { role: entry.role as 'user' | 'assistant', content: entry.content as string };
  });
}

async function callDeepSeekChat(messages: ChatMessage[]): Promise<string> {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) throw new Error('DEEPSEEK_API_KEY not configured');

  const { endpoint, timeoutMs, maxRetries, retryDelays } = RETAIL_CONFIG.deepseek;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

      const response = await axios.post(
        endpoint,
        {
          model: 'deepseek-chat',
          messages: [
            { role: 'system', content: CHAT_SYSTEM_PROMPT },
            ...messages,
          ],
          temperature: 0.7,
        },
        {
          headers: { Authorization: `Bearer ${apiKey}` },
          signal: controller.signal,
        },
      );

      clearTimeout(timeoutId);
      const content = response.data?.choices?.[0]?.message?.content;
      if (content) return content as string;
      throw new Error('Empty AI response');
    } catch (err: any) {
      console.error(`[RetailChat] DeepSeek attempt ${attempt}/${maxRetries} failed:`, err.message);
      if (attempt === maxRetries) throw err;
      await sleep(retryDelays[attempt - 1]);
    }
  }
  throw new Error('All retries exhausted');
}

// ===== AI 意图解析系统 =====

const INTENT_PARSE_PROMPT = `
你是一个查询意图解析器。根据用户的问题，提取以下信息，只返回 JSON，不要任何解释文字。

当前日期：${new Date().toISOString().slice(0, 10)}（星期${['日','一','二','三','四','五','六'][new Date().getDay()]}）

{
  "dateStart": "YYYY-MM-DD",
  "dateEnd": "YYYY-MM-DD",
  "dateHint": "如有歧义请说明",
  "entities": ["商品名或品类名"],
  "metrics": ["sales", "revenue", "profit", "refunds", "refundRate", "traffic", "comparison", "ranking", "trend"],
  "questionType": "specific_product" | "ranking" | "trend" | "diagnosis" | "general"
}

日期计算规则（你必须直接算出准确的 YYYY-MM-DD 日期，不要返回类型枚举）：
- 用户说"昨天" → dateStart和dateEnd都是昨天
- 用户说"上周" → 上周一到上周日
- 用户说"这个月" → 本月1日到今天
- 用户说"三月"没有年份 → 默认今年3月1日到3月31日
- 用户说"去年三月" → ${new Date().getFullYear() - 1}年3月
- 用户说"三月三" → 这是广西传统节日（农历三月初三），不是3月3日！请根据你的知识给出对应的公历日期。2026年农历三月初三约为公历4月19日前后。如果用户说"三月三假期"或"三月三期间"，返回假期前后共3-5天的范围。
- 用户说"最近一周" / "最近30天" / "最近" → 从今天往前推对应天数
- 用户完全没有提到任何时间信息 → dateStart和dateEnd都填"all"（表示查询数据库全部数据）

entities 规则：提取所有商品名和品类名。没有提到 → 空数组。
只返回 JSON，不要 markdown 包裹，不要解释。
`;

interface ParsedIntent {
  dateStart: string;
  dateEnd: string;
  dateHint?: string;
  entities: string[];
  metrics: string[];
  questionType: 'specific_product' | 'ranking' | 'trend' | 'diagnosis' | 'general';
}

export async function parseUserIntent(userMessage: string): Promise<ParsedIntent> {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) throw new Error('DEEPSEEK_API_KEY not configured');
  const { endpoint, timeoutMs } = RETAIL_CONFIG.deepseek;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs || 8000);
  try {
    const response = await axios.post(endpoint, {
      model: 'deepseek-chat',
      messages: [
        { role: 'system', content: INTENT_PARSE_PROMPT },
        { role: 'user', content: userMessage },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.1,
    }, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    const content = response.data?.choices?.[0]?.message?.content;
    if (!content) throw new Error('Empty intent parse');
    return JSON.parse(content) as ParsedIntent;
  } catch (err: any) {
    clearTimeout(timeoutId);
    console.error('[IntentParse] Failed:', err.message);
    return { dateStart: new Date().toISOString().slice(0, 10), dateEnd: new Date().toISOString().slice(0, 10), entities: [], metrics: ['sales', 'revenue', 'profit', 'refunds'], questionType: 'general' };
  }
}

async function queryByIntent(intent: ParsedIntent): Promise<string> {
  const parts: string[] = [];
  let start: Date, end: Date;

  // "all" → 查询数据库全部数据
  if (intent.dateStart === 'all' || intent.dateEnd === 'all') {
    const range: any[] = await prisma.$queryRaw`
      SELECT MIN(saleTime) as earliest, MAX(saleTime) as latest FROM pos_sales
    `;
    start = new Date(range[0].earliest);
    end = new Date(range[0].latest);
    parts.push(`## 查询范围：全部历史数据（${start.toISOString().slice(0, 10)} ~ ${end.toISOString().slice(0, 10)}）`);
  } else {
    start = new Date(intent.dateStart + 'T00:00:00');
    end = new Date(intent.dateEnd + 'T23:59:59');
    parts.push(`## 查询范围：${intent.dateStart} ~ ${intent.dateEnd}`);
  }

  // 拉取全部可用数据，不做条件筛选——AI 自己判断哪些数据与用户问题相关
  const summary = await retailEngine.calcAggregatedSummary(start, end);

  parts.push('', '### 大盘数据');
  parts.push(`- 实收金额：¥${summary.actualPaid.toLocaleString()}`);
  parts.push(`- 成交笔数：${summary.totalLineItems} 笔`);
  parts.push(`- 利润：¥${summary.totalProfit.toLocaleString()}（利润占卖价 ${summary.avgMargin.toFixed(1)}%）`);
  parts.push(`- 退货率：${summary.refundRate.toFixed(1)}%`);
  parts.push(`- 平均每单：¥${summary.avgOrderValue.toFixed(1)}`);

  if (summary.starProducts?.length) {
    parts.push('', '### 卖得最好的');
    summary.starProducts.slice(0, 8).forEach((p, i) => {
      parts.push(`${i + 1}. ${p.name} — 利润 ¥${p.profit.toLocaleString()}（占 ${p.profitShare}%）`);
    });
  }

  if (summary.slowMovingProducts?.length) {
    parts.push('', '### 退货/滞销预警');
    summary.slowMovingProducts.slice(0, 5).forEach(p => {
      parts.push(`- ${p.name}：退货率 ${p.refundRate}%，标签：${p.riskLabel}`);
    });
  }

  if (summary.categoryBreakdown?.length) {
    parts.push('', '### 品类销售分布');
    summary.categoryBreakdown.slice(0, 10).forEach(c => {
      parts.push(`- ${c.category}：实收 ¥${c.revenue.toLocaleString()}，利润 ¥${c.profit.toLocaleString()}（利润占卖价 ${c.margin.toFixed(1)}%），退货率 ${c.returnRate.toFixed(1)}%`);
    });
  }

  // 每日销售明细，AI 可自行分析周末/工作日/节假日规律
  const dailyRows: any[] = await prisma.$queryRaw`
    SELECT
      DATE(saleTime) AS date,
      DAYOFWEEK(MIN(saleTime)) AS dow,
      SUM(CASE WHEN quantity > 0 THEN amount ELSE 0 END) AS paid,
      SUM(CASE WHEN quantity > 0 THEN quantity ELSE 0 END) AS qty,
      SUM(CASE WHEN quantity > 0 THEN profit ELSE 0 END) AS profit
    FROM pos_sales
    WHERE saleTime BETWEEN ${start} AND ${end}
      AND quantity > 0
    GROUP BY DATE(saleTime)
    ORDER BY date ASC
  `;
  if (dailyRows.length > 0) {
    const dowNames = ['日', '一', '二', '三', '四', '五', '六'];
    parts.push('', `### 每日销售明细（共 ${dailyRows.length} 天）`);
    parts.push('| 日期 | 星期 | 实收 | 件数 | 利润 |');
    parts.push('|------|------|------|------|------|');
    for (const r of dailyRows) {
      const d = new Date(r.date);
      const dow = dowNames[Number(r.dow) - 1] || '?';
      parts.push(`| ${d.getMonth()+1}/${d.getDate()} | 星期${dow} | ¥${Number(r.paid||0).toLocaleString()} | ${Number(r.qty||0)} | ¥${Number(r.profit||0).toLocaleString()} |`);
    }
  }

  // 时段流量数据
  try {
    const matrix = await retailEngine.getCompressedMatrix(start, end);
    if (matrix.trafficPattern?.length) {
      const trafficSum = matrix.trafficPattern.reduce((acc: any[], n) => {
        const exist = acc.find(x => x.hour === n.hourNode);
        if (exist) { exist.count += n.count; return acc; }
        acc.push({ hour: n.hourNode, count: n.count });
        return acc;
      }, []).sort((a: any, b: any) => a.hour.localeCompare(b.hour));
      parts.push('', '### 时段流量分布');
      for (const t of trafficSum) {
        parts.push(`- ${t.hour}：${t.count} 笔`);
      }
    }
  } catch { /* 流量数据获取失败，跳过 */ }

  if (intent.entities.length > 0) {
    const products = await prisma.posSale.groupBy({
      by: ['productName'],
      where: { saleTime: { gte: start, lte: end }, productName: { in: intent.entities } },
      _sum: { quantity: true, amount: true, profit: true },
    });
    parts.push('', '### 指定商品查询结果');
    if (products.length === 0) {
      parts.push(`未找到 [${intent.entities.join(', ')}] 在指定时间段的销售数据。`);
    } else {
      for (const p of products) {
        const qty = Number(p._sum.quantity || 0);
        const amt = Number(p._sum.amount || 0);
        const prf = Number(p._sum.profit || 0);
        const refundRaw = await prisma.posSale.aggregate({
          where: { saleTime: { gte: start, lte: end }, productName: p.productName, quantity: { lt: 0 } },
          _sum: { quantity: true },
        });
        const refundQty = Math.abs(Number(refundRaw._sum.quantity || 0));
        const refundRate = qty + refundQty > 0 ? (refundQty / (qty + refundQty) * 100).toFixed(1) : '0';
        parts.push(`- ${p.productName}：卖了 ${qty} 件，实收 ¥${amt.toLocaleString()}，利润 ¥${prf.toLocaleString()}，退了 ${refundQty} 件（退货率 ${refundRate}%）`);
      }
    }
  }

  if (intent.metrics.includes('comparison')) {
    const prevStart = new Date(start.getTime() - (end.getTime() - start.getTime()));
    const prevEnd = new Date(start.getTime() - 86400000);
    try {
      const prevSummary = await retailEngine.calcAggregatedSummary(prevStart, prevEnd);
      const diff = summary.actualPaid - prevSummary.actualPaid;
      const pct = prevSummary.actualPaid > 0 ? Math.round((diff / prevSummary.actualPaid) * 100) : 0;
      parts.push('', '### 对比上期');
      parts.push(`实收变化：${diff >= 0 ? '+' : ''}¥${Math.abs(diff).toLocaleString()}（${pct >= 0 ? '+' : ''}${pct}%）`);
    } catch { parts.push('对比数据暂不可用'); }
  }

  parts.push('', '请基于以上真实数据回答用户问题。如果数据不足以支撑某个结论，必须明确告知。');
  return parts.join('\n');
}

async function createChatReply(userMessage: string, injectedData: string, history: ChatMessage[]): Promise<string> {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) throw new Error('DEEPSEEK_API_KEY not configured');
  const { endpoint, timeoutMs, maxRetries, retryDelays } = RETAIL_CONFIG.deepseek;
  const systemWithData = CHAT_SYSTEM_PROMPT.replace('{INJECTED_DATA}', injectedData);
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
      const response = await axios.post(endpoint, {
        model: 'deepseek-chat',
        messages: [{ role: 'system', content: systemWithData }, ...history.slice(-20)],
        temperature: 0.7,
      }, {
        headers: { Authorization: `Bearer ${apiKey}` },
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      const content = response.data?.choices?.[0]?.message?.content;
      if (content) return content as string;
      throw new Error('Empty AI response');
    } catch (err: any) {
      console.error(`[RetailChat] attempt ${attempt}/${maxRetries} failed:`, err.message);
      if (attempt === maxRetries) throw err;
      await sleep(retryDelays[attempt - 1]);
    }
  }
  throw new Error('All retries exhausted');
}

export async function chatWithRetailAI(userMessage: string): Promise<string> {
  appendChatMessage('user', userMessage);
  const history = getChatHistory(50);
  try {
    const intent = await parseUserIntent(userMessage);
    const injectedData = await queryByIntent(intent);
    const reply = await createChatReply(userMessage, injectedData, history);
    appendChatMessage('assistant', reply);
    return reply;
  } catch (err: any) {
    const errorReply = `抱歉，AI 服务暂时不可用：${err.message}。请稍后再试。`;
    appendChatMessage('assistant', errorReply);
    return errorReply;
  }
}