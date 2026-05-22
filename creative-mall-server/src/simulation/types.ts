export interface AiInsightJson {
  userValueScore: number
  swot: {
    strengths: string[]
    weaknesses: string[]
    opportunities: string[]
    threats: string[]
  }
  recommendedPricing: string
  growthStrategy: string
}

export interface Persona {
  id?: number
  name: string
  description?: string
  populationShare: number
  avgOrderValue: number
  priceElasticity: number
  promoResponse: number
  peakHourStart: number
  peakHourEnd: number
  buyProbability: number
  returnRate: number
  categoryPrefs: Record<string, number>
  aiInsight?: AiInsightJson | string
}

export interface BaselineMetric {
  id?: number
  metricName: string
  metricValue: number
  metricUnit: string
  category: string
  period: string
  insight?: string
}

export interface Proposal {
  id?: number
  source: 'ai' | 'manual'
  title: string
  description: string
  actionType: 'bundling' | 'upsell' | 'discount' | 'promotion'
  targetWeakness: string
  params: Record<string, any>
  status: 'pending' | 'simulated' | 'active' | 'rejected'
  aiRationale?: string
  score: number
}

export interface SimulationResult {
  id?: number
  proposalId: number
  predictedGmvCurrent: number
  predictedGmvAfter: number
  gmvDelta: number
  profitDelta: number
  confidenceLower: number
  confidenceUpper: number
  simulationCount: number
  personaBreakdown: Record<string, any>
  riskFlags: string[]
}

export interface AbTest {
  id?: number
  proposalId: number
  name: string
  status: 'draft' | 'running' | 'success' | 'failed'
  splitRatio: number
  promotionId?: number
  testDurationHours: number
  startTime?: string
  endTime?: string
  significance?: number
  gmvLift?: number
}

export interface WeeklyPattern {
  weekday: number
  hour: number
  avgAmount: number
  orderCount: number
  categoryDistribution: Record<string, number>
}

export interface WeakSpot {
  name: string
  severity: 'high' | 'medium' | 'low'
  metric: string
  currentValue: number
  targetValue: number
  description: string
}

export interface BaselineReport {
  totalRevenue: number
  totalTransactions: number
  avgOrderValue: number
  avgOrderQuantity: number
  returnRate: number
  weakSpots: WeakSpot[]
  categoryBreakdown: Array<{
    name: string
    revenue: number
    profitRate: number
    transactionCount: number
    isolationScore: number
  }>
  hourlyDistribution: Array<{ hour: number; revenue: number; count: number; aov: number }>
  personas: Persona[]
  metrics: BaselineMetric[]
}
