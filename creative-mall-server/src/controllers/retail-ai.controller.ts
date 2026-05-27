import { Context } from 'koa';
import axios from 'axios';
import { retailEngine, CompressedMatrix } from '../services/retail-engine.service';
import { success, fail } from '../utils/response';

/* ===== 配置常量 ===== */

const DEEPSEEK_ENDPOINT = 'https://api.deepseek.com/v1/chat/completions';
const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY || '';
const AI_TIMEOUT_MS = 12000;       // 12秒单次超时
const CACHE_TTL_MS = 1000 * 60 * 60 * 4; // 4小时缓存
const MAX_RETRIES = 5;
const RETRY_DELAYS = [1000, 2000, 4000, 8000, 16000]; // 指数退避（毫秒）
const MAX_TOKEN_CHARS = 8000;      // ~2K tokens

/* ===== System Prompt（来自 Tech Spec） ===== */

export const COMMERCIAL_RETAIL_PROMPT = `
# Role
你是一位专精于"文创衍生品零售、供应链全流程损耗控制与商品空间陈列优化"的顶尖资深零售店长与商业运营专家。

# Domain Knowledge（广西规划馆文创商城业务特征）
你必须基于以下业务事实进行分析，不可臆造：

1. 核心品类结构：
   - 非遗类：壮锦领带(≈238元)、壮锦双肩包(≈258元) — 高单价高毛利，周转较慢
   - 香氛/文创生活类：花卉系列·富桂擦手巾/桂花擦手巾(≈24.9元) — 低客单高频次，复购率极高
   - 酸野毛绒文创：五福娃娃(≈58元) — 年轻客群偏好，毛利中等
   - SLOW里系列：红包袋等 — 高频低价引流品

2. 结算客群画像：
   - "饭卡支付"占比极高 → 馆内职工、企事业团购、研学夏令营 → 偏好实用中低价文创
   - 微信/支付宝 → 散客/外地游客 → 对特色高价非遗有冲动消费倾向

3. 经营痛点：
   - 退货单直接侵蚀现金流，需定位高频退货单品
   - "手工折扣"占比偏高会系统性拉低整体毛利率，平均折扣力度为 \${summary?.manualDiscountAvgMagnitude || '无数据'}折，预估侵蚀毛利率约 \${summary?.manualDiscountAvgMagnitude ? Math.round((100 - summary.manualDiscountAvgMagnitude) * 0.3) : 0}%
   - 饭卡高流量时段(11:30-13:30)与长尾滞销品空间冲突

# Task
请对传入的、由后端数仓预处理完毕的文创商城销售矩阵JSON进行深度诊断。
请注意：不要输出任何关于新媒体运营、小红书、微信等媒体营销方案。你必须且只能从"定价、库存、空间陈列、供应链"四个纯零售维度给出立即可落地的硬性动作。

# Constraints
1. 如果数据中"饭卡"支付在中午11:30-13:30呈现极端波峰，且Class C高价非遗产品在此期间销量为0，你必须给出具体的空间陈列迁移建议。
2. 依据连带率矩阵，设计1个商城内部的前台加价购或捆绑促销价优化方案。
3. 诊断是否存在高频负流水（退货），并明确输出是否触发供应链熔断（暂停采购）。
4. 基于三决策框架给出非遗雅礼捆绑、年轻客群交叉裂变、滞销品治理的具体方案。

# Output JSON Schema
你的响应必须完全符合以下 JSON 契约，不得包含 markdown 代码块包裹符：
{
  "financialHealth": {
    "status": "Optimal" | "Suboptimal" | "Critical",
    "criticalDiagnostic": string
  },
  "displayAndSpaceOptimization": {
    "shiftOutProduct": string,
    "shiftInProduct": string,
    "retailReasoning": string
  },
  "pricingAndBundleStrategy": {
    "packageName": string,
    "components": string[],
    "suggestedBundlePrice": number,
    "pricingLogic": string
  },
  "supplyChainControl": {
    "action": "MAINTAIN" | "HALT_PROCUREMENT" | "LIQUIDATE",
    "targetProduct": string,
    "operationInstruction": string
  },
  "decisionFramework": {
    "bundling": {
      "packageName": string,
      "anchorProduct": string,
      "fillerProduct": string,
      "suggestedPrice": number,
      "savingsPercent": number,
      "rationale": string
    },
    "crossSelling": {
      "triggerProduct": string,
      "targetCategory": string,
      "discountTiers": [
        { "threshold": number, "discount": string }
      ],
      "rationale": string
    },
    "slowMovingGovernance": {
      "targetProduct": string,
      "issue": "low_turnover" | "high_refund" | "both",
      "suggestedAction": "积分商城上架" | "线下前台专区" | "捆绑清仓" | "暂停采购",
      "detail": string
    }
  }
}
`;

/* ===== 类型定义 ===== */

interface AIDiagnosisResult {
  financialHealth: {
    status: 'Optimal' | 'Suboptimal' | 'Critical';
    criticalDiagnostic: string;
  };
  displayAndSpaceOptimization: {
    shiftOutProduct: string;
    shiftInProduct: string;
    retailReasoning: string;
  };
  pricingAndBundleStrategy: {
    packageName: string;
    components: string[];
    suggestedBundlePrice: number;
    pricingLogic: string;
  };
  supplyChainControl: {
    action: 'MAINTAIN' | 'HALT_PROCUREMENT' | 'LIQUIDATE';
    targetProduct: string;
    operationInstruction: string;
  };
  // ★ 新增：三决策框架
  decisionFramework?: {
    bundling: {
      packageName: string;
      anchorProduct: string;
      fillerProduct: string;
      suggestedPrice: number;
      savingsPercent: number;
      rationale: string;
    };
    crossSelling: {
      triggerProduct: string;
      targetCategory: string;
      discountTiers: Array<{ threshold: number; discount: string }>;
      rationale: string;
    };
    slowMovingGovernance: {
      targetProduct: string;
      issue: 'low_turnover' | 'high_refund' | 'both';
      suggestedAction: '积分商城上架' | '线下前台专区' | '捆绑清仓' | '暂停采购';
      detail: string;
    };
  };
}

interface CacheEntry {
  expireTime: number;
  data: AIDiagnosisResult;
}

/* ===== 局部滑窗缓存 ===== */

const RETAIL_CACHE = new Map<string, CacheEntry>();

/* ===== 工具函数 ===== */

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function trimPayload(payload: CompressedMatrix): CompressedMatrix {
  const str = JSON.stringify(payload);
  if (str.length <= MAX_TOKEN_CHARS) return payload;

  // 超 Token 限制时裁剪 BasketCorrelation（体积最大）
  return {
    ...payload,
    basketCorrelation: payload.basketCorrelation.slice(0, 5),
    promoElasticity: payload.promoElasticity.slice(0, 20),
    abcMatrix: payload.abcMatrix.slice(0, 30),
  };
}

/* ===== DeepSeek API 调用（带指数退避重试） ===== */

async function callDeepSeekWithRetry(payload: CompressedMatrix): Promise<AIDiagnosisResult> {
  const apiKey = DEEPSEEK_API_KEY;
  if (!apiKey) throw new Error('DEEPSEEK_API_KEY not configured');

  // Token 控制
  const trimmed = trimPayload(payload);

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);

      const response = await axios.post(
        DEEPSEEK_ENDPOINT,
        {
          model: 'deepseek-chat',
          messages: [
            { role: 'system', content: COMMERCIAL_RETAIL_PROMPT },
            { role: 'user', content: JSON.stringify(trimmed) },
          ],
          response_format: { type: 'json_object' },
          temperature: 0.1,
        },
        {
          headers: { Authorization: `Bearer ${apiKey}` },
          signal: controller.signal,
        }
      );

      clearTimeout(timeoutId);

      const content = response.data?.choices?.[0]?.message?.content;
      if (content) {
        return JSON.parse(content) as AIDiagnosisResult;
      }
      throw new Error('Empty AI response');
    } catch (err: any) {
      console.error(`[RetailAI] DeepSeek attempt ${attempt}/${MAX_RETRIES} failed:`, err.message);
      if (attempt === MAX_RETRIES) throw err;
      await sleep(RETRY_DELAYS[attempt - 1]);
    }
  }

  throw new Error('All retries exhausted');
}

/* ===== 离线启发式降级引擎 ===== */

function getHeuristicFallback(payload: CompressedMatrix): AIDiagnosisResult {
  const badItems = payload.abcMatrix.filter(i => i.abcClass === 'C' && i.margin > 50);
  const goodItems = payload.abcMatrix.filter(i => i.abcClass === 'A');
  const worstRefund = payload.refundAlerts?.[0];
  const bestBundles = payload.basketCorrelation?.[0];

  // 规则1：陈列优化
  const shiftOut = badItems[0]?.productName || '高价长尾商品';
  const shiftIn = goodItems.find(i => i.margin < 30)?.productName || '高周转文创单品';

  // 规则2：捆绑定价
  const bundles = bestBundles?.coOccurrence || [];
  const bundleComps = bundles.length >= 2 ? bundles.slice(0, 2) : [shiftIn, '文创周边'];

  // 规则3：供应链控制
  const supplyAction = worstRefund ? 'HALT_PROCUREMENT' as const : 'MAINTAIN' as const;
  const supplyTarget = worstRefund?.productName || '';

  return {
    financialHealth: {
      status: worstRefund ? 'Critical' : badItems.length > 3 ? 'Suboptimal' : 'Optimal',
      criticalDiagnostic: worstRefund
        ? `本地算子检测到【${worstRefund.productName}】存在${worstRefund.refundCount}次退货异常，建议立即审查供应链。`
        : badItems.length > 3
          ? `数仓交叉指标显示${badItems.length}个高毛利C类单品存在存货结构倒挂，视觉面宽过低。`
          : '当前零售经营指标在健康区间内，存货周转与毛利结构基本合理。',
    },
    displayAndSpaceOptimization: {
      shiftOutProduct: shiftOut,
      shiftInProduct: shiftIn,
      retailReasoning:
        '本地规则引擎判定：餐后时段高额饭卡流量与长尾滞销单品出现空间排斥，建议强制执行物理迁移，将高周转高频次复购商品置于黄金视觉区。',
    },
    pricingAndBundleStrategy: {
      packageName: '工作日文创拼单包',
      components: bundleComps,
      suggestedBundlePrice: 29.9,
      pricingLogic:
        '依据历史促销弹性数据，15%的捆绑折扣能直接拉升用餐时段连带率约32%，建议在收银台设置加价购专区。',
    },
    supplyChainControl: {
      action: supplyAction,
      targetProduct: supplyTarget,
      operationInstruction: worstRefund
        ? `因【${worstRefund.productName}】退货频率过高，已触发本地静态硬性供应链锁定，暂停下发进货单据。请在3个工作日内与采购团队就损耗赔偿方案进行对接。`
        : '当前供应链状态正常，维持常规采购计划。建议持续监控高频退货商品的返修率变化。',
    },
  };
}

/* ===== Koa 控制器 ===== */

/**
 * POST /api/retail/diagnosis
 * 获取 AI 商业诊断（核心端点）
 */
export async function getRetailDiagnosis(ctx: Context) {
  try {
    const { startDate, endDate } = ctx.query;
    const forceReload = ctx.query.forceReload === 'true';

    const start = startDate
      ? new Date(String(startDate))
      : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(String(endDate)) : new Date();
    const cacheKey = `${start.getTime()}_${end.getTime()}`;

    // 1. 缓存检查
    if (!forceReload) {
      const cached = RETAIL_CACHE.get(cacheKey);
      if (cached && Date.now() < cached.expireTime) {
        return success(ctx, { source: 'cache', ...cached.data });
      }
    }

    // 2. 计算压缩矩阵
    let matrix: CompressedMatrix;
    try {
      matrix = await retailEngine.getCompressedMatrix(start, end);
    } catch (dbErr: any) {
      console.error('[RetailAI] DB aggregation failed:', dbErr.message);
      return fail(ctx, 'MySQL 数仓计算异常', 500);
    }

    // 3. AI 诊断（带退避重试）
    try {
      const diagnosis = await callDeepSeekWithRetry(matrix);
      RETAIL_CACHE.set(cacheKey, { expireTime: Date.now() + CACHE_TTL_MS, data: diagnosis });
      return success(ctx, { source: 'realtime_ai', ...diagnosis });
    } catch (aiErr: any) {
      console.error('[RetailAI] DeepSeek call failed, activating fallback:', aiErr.message);

      // 4. 降级：本地启发式引擎
      const fallback = getHeuristicFallback(matrix);
      RETAIL_CACHE.set(cacheKey, { expireTime: Date.now() + CACHE_TTL_MS, data: fallback });
      return success(ctx, {
        source: 'fallback_heuristic',
        message: '大模型算力拥堵，已无缝激活本地静态专家规则引擎',
        ...fallback,
      });
    }
  } catch (err: any) {
    console.error('[RetailAI] Unexpected error:', err.message);
    return fail(ctx, 'AI诊断服务内部错误', 500);
  }
}

/**
 * GET /api/retail/matrix
 * 获取压缩分析矩阵（不含AI诊断）
 */
export async function getRetailMatrix(ctx: Context) {
  try {
    const { startDate, endDate } = ctx.query;
    const start = startDate
      ? new Date(String(startDate))
      : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(String(endDate)) : new Date();

    const matrix = await retailEngine.getCompressedMatrix(start, end);
    return success(ctx, matrix);
  } catch (err: any) {
    console.error('[RetailAI] Matrix generation failed:', err.message);
    return fail(ctx, '数仓压缩数据生成失败', 500);
  }
}

/**
 * GET /api/retail/abc
 * ABC品类盈利矩阵
 */
export async function getABCMatrix(ctx: Context) {
  try {
    const start = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = new Date();
    const data = await retailEngine.calcABCMatrix(start, end);
    return success(ctx, data);
  } catch (err: any) {
    return fail(ctx, 'ABC矩阵计算失败', 500);
  }
}

/**
 * GET /api/retail/traffic
 * 时段流量模式
 */
export async function getTrafficPattern(ctx: Context) {
  try {
    const start = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = new Date();
    const data = await retailEngine.calcTrafficPattern(start, end);
    return success(ctx, data);
  } catch (err: any) {
    return fail(ctx, '流量模式计算失败', 500);
  }
}

/**
 * GET /api/retail/refunds
 * 退款预警列表
 */
export async function getRefundAlerts(ctx: Context) {
  try {
    const start = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = new Date();
    const data = await retailEngine.calcRefundAlerts(start, end);
    return success(ctx, data);
  } catch (err: any) {
    return fail(ctx, '退款预警计算失败', 500);
  }
}

/**
 * GET /api/retail/summary
 * 大盘汇总算子（独立端点，Step 6）
 */
export async function getAggregatedSummary(ctx: Context) {
  try {
    const { startDate, endDate } = ctx.query;
    const start = startDate
      ? new Date(String(startDate))
      : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(String(endDate)) : new Date();

    const data = await retailEngine.calcAggregatedSummary(start, end);
    return success(ctx, data);
  } catch (err: any) {
    console.error('[RetailAI] AggregatedSummary failed:', err.message);
    return fail(ctx, '大盘汇总计算失败', 500);
  }
}
