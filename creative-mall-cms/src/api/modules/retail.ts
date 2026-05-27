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
  source?: 'realtime_ai' | 'cache' | 'fallback_heuristic'
}

/* ===== API 方法 ===== */

// 获取AI商业诊断（核心端点）
export const getAIDiagnosis = (params?: {
  startDate?: string
  endDate?: string
  forceReload?: boolean
}) => {
  return request.post<AIDiagnosis>('/retail/diagnosis', {}, { params })
}

// 获取压缩分析矩阵
export const getRetailMatrix = (params?: { startDate?: string; endDate?: string }) => {
  return request.get<any>('/retail/matrix', { params })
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
