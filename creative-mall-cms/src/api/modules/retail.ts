import request from '../request'

/* ===== 类型定义 ===== */

export interface ABCItem {
  productName: string
  category: string
  revenue: number
  profit: number
  margin: number
  quantity: number
  abcClass: 'A' | 'B' | 'C'
}

export interface TrafficNode {
  paymentMethod: string
  hourNode: string
  volume: number
  count: number
}

export interface BasketCorrelation {
  category: string
  coOccurrence: string[]
  bundleScore: number
}

export interface RefundAlert {
  productName: string
  refundCount: number
  refundRate: number
}

export interface AIDiagnosis {
  source: 'cache' | 'realtime_ai' | 'fallback_heuristic'
  message?: string
  financialHealth: {
    status: 'Optimal' | 'Suboptimal' | 'Critical'
    criticalDiagnostic: string
  }
  displayAndSpaceOptimization: {
    shiftOutProduct: string
    shiftInProduct: string
    retailReasoning: string
  }
  pricingAndBundleStrategy: {
    packageName: string
    components: string[]
    suggestedBundlePrice: number
    pricingLogic: string
  }
  supplyChainControl: {
    action: 'MAINTAIN' | 'HALT_PROCUREMENT' | 'LIQUIDATE'
    targetProduct: string
    operationInstruction: string
  }
  decisionFramework?: {
    bundling: {
      packageName: string
      anchorProduct: string
      fillerProduct: string
      suggestedPrice: number
      savingsPercent: number
      rationale: string
    }
    crossSelling: {
      triggerProduct: string
      targetCategory: string
      discountTiers: Array<{ threshold: number; discount: string }>
      rationale: string
    }
    slowMovingGovernance: {
      targetProduct: string
      issue: 'low_turnover' | 'high_refund' | 'both'
      suggestedAction: string
      detail: string
    }
  }
}

export interface CategorySummaryItem {
  category: string
  revenue: number
  quantity: number
  profit: number
  margin: number
  returnRate: number
}

export interface ProductProfitItem {
  name: string
  category: string
  revenue: number
  profit: number
  quantity: number
  profitShare: number
}

export interface ProductSlowItem {
  name: string
  category: string
  revenue: number
  quantity: number
  score: number
  refundRate: number
  riskLabel: '滞销' | '高退货' | '滞销+高退货'
}

export interface AggregatedSummary {
  timeRange: { startDate: string; endDate: string }
  totalGmv: number
  actualPaid: number
  totalProfit: number
  avgMargin: number
  totalLineItems: number
  refundCount: number
  refundAmount: number
  refundRate: number
  avgOrderValue: number
  manualDiscountRate: number
  manualDiscountAvgMagnitude: number | null
  paymentDistribution: Record<string, number>
  categoryBreakdown: CategorySummaryItem[]
  starProducts: ProductProfitItem[]
  slowMovingProducts: ProductSlowItem[]
  discrepancy: {
    gmv: number
    refund: number
    manualDiscount: number
  }
  staffVsVisitor: {
    staffRevenue: number
    staffOrders: number
    visitorRevenue: number
    visitorOrders: number
  }
}

export interface CompressedMatrix {
  startTime: string
  endTime: string
  abcMatrix: ABCItem[]
  trafficPattern: TrafficNode[]
  promoElasticity: any[]
  basketCorrelation: BasketCorrelation[]
  refundAlerts: RefundAlert[]
  summary?: AggregatedSummary
  generatedAt: string
}

/* ===== API 方法 ===== */

// 获取AI商业诊断（核心端点）
export const getAIDiagnosis = (params?: {
  startDate?: string
  endDate?: string
  forceReload?: boolean
}) => {
  return request.post<AIDiagnosis>('/retail/diagnosis', params || {})
}

// 获取压缩分析矩阵
export const getRetailMatrix = (params?: { startDate?: string; endDate?: string }) => {
  return request.get<CompressedMatrix>('/retail/matrix', { params })
}

// 获取ABC品类盈利矩阵
export const getABCMatrix = () => {
  return request.get<ABCItem[]>('/retail/abc')
}

// 获取时段流量模式
export const getTrafficPattern = () => {
  return request.get<TrafficNode[]>('/retail/traffic')
}

// 获取退款预警列表
export const getRefundAlerts = () => {
  return request.get<RefundAlert[]>('/retail/refunds')
}

// 获取大盘汇总
export const getAggregatedSummary = (params?: { startDate?: string; endDate?: string }) => {
  return request.get<AggregatedSummary>('/retail/summary', { params })
}

/* ===== 品类弹性类型 ===== */

export interface CategoryElasticity {
  categoryName: string
  defaultElasticity: number
  calculatedElasticity: number | null
  confidenceFactor: number
}

// 获取品类弹性系数（GET /api/retail/elasticity）
export const getAllCategoryElasticities = () => {
  return request.get<CategoryElasticity[]>('/retail/elasticity')
}

// 触发弹性计算（POST /api/retail/elasticity/calculate）
export const runElasticityCalculate = (baselineId: string) => {
  return request.post<Record<string, any>>('/retail/elasticity/calculate', { baselineId })
}

// 提交 AI 决策反馈
export const submitFeedback = (data: { text: string; role?: string; decisionId?: string }) => {
  return request.post<{ ok: boolean }>('/retail/feedback', data)
}

// 获取反馈历史
export const getFeedbackHistory = (limit = 20) => {
  return request.get<Array<{ date: string; role: string; text: string; decisionId?: string }>>('/retail/feedback', { params: { limit } })
}

// AI 零售顾问对话
export const chatWithAI = (data: { message: string }) => {
  return request.post<{ reply: string }>('/retail/chat', data)
}

// 获取对话历史
export const getChatHistory = (limit = 50) => {
  return request.get<{ data: Array<{ role: 'user' | 'assistant'; content: string }> }>('/retail/chat', { params: { limit } })
}