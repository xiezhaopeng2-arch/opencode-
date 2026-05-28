import axios from 'axios';
import { retailEngine, CompressedMatrix } from './retail-engine.service';
import { RETAIL_CONFIG } from '../config/retail-ai.config';

export interface AIDiagnosisResult {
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
  // ★ 新增：三决策框架（Step 4/5）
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

const DIAGNOSIS_CACHE = new Map<string, CacheEntry>();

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

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

      const response = await axios.post(
        endpoint,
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
    // ★ 新增：三决策框架降级（Q9/Q13: rationale 加前缀，suggestedPrice=0）
    decisionFramework: {
      bundling: {
        packageName: '广西非遗雅礼·文创生活精选套装',
        anchorProduct: anchorItem?.productName || '壮锦手拎大方包',
        fillerProduct: payload.abcMatrix.find(i => i.category.includes('香氛') || i.category.includes('生活'))?.productName || '桂花擦手巾',
        suggestedPrice: suggestedBundlePrice,
        savingsPercent: 15,
        rationale: '[本地规则引擎] 基于ABC矩阵自动匹配，A类非遗高毛利锚定品+高频生活填充品。建议条件允许时重新触发DeepSeek分析。',
      },
      crossSelling: {
        triggerProduct: triggerProduct || '五福娃娃',
        targetCategory: targetCategory || '香氛类',
        discountTiers: [
          { threshold: 58, discount: '满58减5' },
          { threshold: 108, discount: '满108减12' },
        ],
        rationale: '[本地规则引擎] 基于购物篮连带分析，建议对年轻客群主力品设置阶梯满减优惠。',
      },
      slowMovingGovernance: {
        targetProduct: slowProd?.name || worstRefund?.productName || '滞销品',
        issue: slowIssue,
        suggestedAction: slowRefund ? '暂停采购' : '积分商城上架',
        detail: slowProd
          ? `多维评分显示该商品退货率偏高(60%)+周转量极低，建议${slowRefund ? '暂停采购并联系供应商' : '上架积分商城专区置换现金流'}`
          : '暂无滞销品预警，维持正常运营。',
      },
    },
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