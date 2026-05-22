import request from '../request'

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

export interface SimulationPersona {
  id: number
  name: string
  description: string
  populationShare: number
  avgOrderValue: number
  returnRate: number
  priceElasticity: number
  promoResponse: number
  peakHourStart: number
  peakHourEnd: number
  categoryPrefs: Record<string, number>
  aiInsight?: AiInsightJson | string
}

export interface SimulationWeakSpot {
  name: string
  severity: string
  description: string
  metric: string
  currentValue: number
  targetValue?: number
}

export interface SimulationProposal {
  id: number
  source: string
  title: string
  description: string
  action_type: string
  target_weakness: string
  params: string
  status: string
  ai_rationale?: string
  gmv_delta?: number
  profit_delta?: number
  confidence_lower?: number
  confidence_upper?: number
  risk_flags?: string
}

export interface SimulationResult {
  id: number
  proposal_id: number
  proposal_title: string
  action_type: string
  gmv_delta: number
  profit_delta: number
  confidence_lower: number
  confidence_upper: number
  risk_flags?: string
}

export interface BaselineReport {
  totalRevenue: number
  totalTransactions: number
  avgOrderValue: number
  returnRate: number
  hourlyDistribution: Array<{ hour: number; transactions: number; revenue: number; avgOrderValue: number }>
  categoryBreakdown: Array<{ name: string; revenue: number; transactionCount: number; profitRate: number; isolationScore: number }>
  personas: SimulationPersona[]
  weakSpots: SimulationWeakSpot[]
}

export interface PipelineStatus {
  running: boolean
  lastRun?: string
  lastReport?: string
}

export const simulationApi = {
  getBaseline: () => request.get<BaselineReport>('/simulation/baseline'),

  getPersonas: () => request.get<SimulationPersona[]>('/simulation/personas'),

  getProposals: () => request.get<SimulationProposal[]>('/simulation/proposals'),

  getResults: () => request.get<SimulationResult[]>('/simulation/results'),

  getStatus: () => request.get<PipelineStatus>('/simulation/status'),

  runFull: () => request.post('/simulation/run', {}, { timeout: 120000 }),

  runBaseline: () => request.post('/simulation/baseline', {}, { timeout: 60000 }),

  runProposals: () => request.post('/simulation/proposals', {}, { timeout: 180000 }),

  simulateProposal: (id: number) => request.post(`/simulation/simulate/${id}`),

  setProposalStatus: (id: number, status: string) => request.patch(`/simulation/proposals/${id}`, { status }),

  getReport: () => request.get<string>('/simulation/report'),
}

export default simulationApi
