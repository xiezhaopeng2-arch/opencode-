/**
 * 商业推演系统 - 全局类型定义
 * 重构说明：根据第五阶段深度分析需求，新增 UPT、复购率、毛利率等核心商业指标，并将 AI 解读结构化为 JSON。
 */

// 1. 结构化 AI 分析报告类型 (替代原有的宽泛 String)
export interface AiInsightJson {
  userValueScore: number; // 用户价值评分 (1-100)
  swot: {
    strengths: string[];
    weaknesses: string[];
    opportunities: string[];
    threats: string[];
  };
  recommendedPricing: string; // 建议价格区间及 PSM 分析
  growthStrategy: string; // 增长策略 (如：提升UPT/拉新/防流失)
}

// 2. 消费者画像核心定义
export interface Persona {
  id: number;
  name: string; // 画像名 (如"高客单文化消费")
  populationShare: number; // 人群占比 (0-1)
  avgOrderValue: number; // 平均客单价
  priceElasticity: number; // 价格弹性系数
  promoResponse: number; // 促销响应度
  buyProbability: number; // 基础购买概率
  returnRate: number; // 历史退货率
  categoryPrefs: Record<string, number>; // 品类偏好分布

  // --- 第五阶段新增：商业分析深度维度 ---
  upt: number; // 连带率 (Units Per Transaction)
  repurchaseRate: number; // 复购率 (如 90天复购)
  avgGrossMargin: number; // 平均毛利率 (0-1)
  aiInsight?: AiInsightJson; // 结构化 AI 洞察结果
}

// 3. 推演提案参数
export interface SimulationProposal {
  id: number;
  title: string;
  actionType: 'discount' | 'promotion' | 'upsell' | 'bundling';
  params: Record<string, any>;
  status: 'pending' | 'simulating' | 'completed' | 'failed';
}

// 4. 模拟结果定义
export interface SimulationResult {
  proposalId: number;
  predictedGmvCurrent: number; // 当前基线 GMV
  predictedGmvAfter: number; // 模拟后 GMV
  gmvDelta: number; // GMV 变化率
  profitDelta: number; // 净利润变化金额
  confidenceLower: number; // 置信区间下限
  confidenceUpper: number; // 置信区间上限
  riskFlags: string[]; // 风险标记告警

  // --- 第五阶段新增：风控与投产比 ---
  cannibalizationRate: number; // 利润反噬率/替代率 (原本愿意原价买的用户占比)
  marketingRoi: number; // 营销投产比 (ROI)
}