import { initDB, insert, queryAll } from '../db'
import type { Persona, SimulationResult, Proposal } from '../types'

interface Config { proposal: Proposal; personas: Persona[]; virtualUsers: number; repetitions: number }
interface SimRun { gmv: number; profit: number; personaResponses: Record<string, { buyers: number; gmv: number }> }

export async function runSimulation(proposalId: number): Promise<SimulationResult> {
  await initDB()
  const pRow = queryAll('SELECT * FROM simulation_proposals WHERE id = ?', [proposalId])
  if (pRow.length === 0) throw new Error(`Proposal ${proposalId} not found`)
  const p = pRow[0]
  const proposal: Proposal = {
    id: p.id, source: p.source, title: p.title, description: p.description,
    actionType: p.action_type, targetWeakness: p.target_weakness,
    params: JSON.parse(p.params || '{}'), status: p.status, aiRationale: p.ai_rationale, score: p.score,
  }

  const personaRows = queryAll('SELECT * FROM user_personas')
  if (personaRows.length === 0) throw new Error('Run baseline first')
  const personas: Persona[] = personaRows.map(r => ({
    name: r.name, description: r.description, populationShare: r.population_share,
    avgOrderValue: r.avg_order_value, priceElasticity: r.price_elasticity,
    promoResponse: r.promo_response, peakHourStart: r.peak_hour_start, peakHourEnd: r.peak_hour_end,
    buyProbability: r.buy_probability, returnRate: r.return_rate,
    categoryPrefs: JSON.parse(r.category_prefs || '{}'), aiInsight: r.ai_insight,
  }))

  const config: Config = { proposal, personas, virtualUsers: 10000, repetitions: 5 }
  const baseResults: SimRun[] = []
  const treatResults: SimRun[] = []

  for (let rep = 0; rep < config.repetitions; rep++) {
    baseResults.push(runOnce(config, false))
    treatResults.push(runOnce(config, true))
  }

  const baseAvg = { gmv: baseResults.reduce((s, r) => s + r.gmv, 0) / baseResults.length, profit: baseResults.reduce((s, r) => s + r.profit, 0) / baseResults.length }
  const treatAvg = { gmv: treatResults.reduce((s, r) => s + r.gmv, 0) / treatResults.length, profit: treatResults.reduce((s, r) => s + r.profit, 0) / treatResults.length }

  const gmvDelta = baseAvg.gmv > 0 ? ((treatAvg.gmv - baseAvg.gmv) / baseAvg.gmv) * 100 : 0
  const profitDelta = baseAvg.profit > 0 ? ((treatAvg.profit - baseAvg.profit) / baseAvg.profit) * 100 : 0

  const gmvDeltas = baseResults.map((b, i) => b.gmv > 0 ? ((treatResults[i].gmv - b.gmv) / b.gmv) * 100 : 0)
  const mean = gmvDeltas.reduce((s, v) => s + v, 0) / gmvDeltas.length
  const stdDev = Math.sqrt(gmvDeltas.reduce((s, v) => s + (v - mean) ** 2, 0) / gmvDeltas.length)
  const margin = 1.96 * (stdDev / Math.sqrt(gmvDeltas.length))

  const riskFlags: string[] = []
  for (const persona of personas) {
    const tResp = treatResults.reduce((s, r) => s + (r.personaResponses[persona.name]?.gmv || 0), 0) / config.repetitions
    const bResp = baseResults.reduce((s, r) => s + (r.personaResponses[persona.name]?.gmv || 0), 0) / config.repetitions
    if (bResp > 0 && tResp < bResp * 0.9) riskFlags.push(`"${persona.name}"画像GMV可能下降`)
  }

  // 构造每轮明细数据
  const roundData = baseResults.map((b, i) => ({
    round: i + 1,
    baseGmv: Math.round(b.gmv * 100) / 100,
    treatGmv: Math.round(treatResults[i].gmv * 100) / 100,
    baseProfit: Math.round(b.profit * 100) / 100,
    treatProfit: Math.round(treatResults[i].profit * 100) / 100,
    gmvDeltaPercent: Math.round(gmvDeltas[i] * 100) / 100,
  }))

  const personaBreakdownData = {
    rounds: roundData,
    baseAvg: { gmv: Math.round(baseAvg.gmv * 100) / 100, profit: Math.round(baseAvg.profit * 100) / 100 },
    treatAvg: { gmv: Math.round(treatAvg.gmv * 100) / 100, profit: Math.round(treatAvg.profit * 100) / 100 },
  }

  const result: SimulationResult = {
    proposalId, predictedGmvCurrent: Math.round(baseAvg.gmv * 100) / 100,
    predictedGmvAfter: Math.round(treatAvg.gmv * 100) / 100,
    gmvDelta: Math.round(gmvDelta * 100) / 100, profitDelta: Math.round(profitDelta * 100) / 100,
    confidenceLower: Math.round((mean - margin) * 100) / 100,
    confidenceUpper: Math.round((mean + margin) * 100) / 100,
    simulationCount: config.virtualUsers * config.repetitions,
    personaBreakdown: personaBreakdownData, riskFlags,
  }

  insert(`INSERT INTO simulation_results (proposal_id, predicted_gmv_current, predicted_gmv_after, gmv_delta, profit_delta, confidence_lower, confidence_upper, simulation_count, persona_breakdown, risk_flags) VALUES (?,?,?,?,?,?,?,?,?,?)`,
    [proposalId, result.predictedGmvCurrent, result.predictedGmvAfter, result.gmvDelta, result.profitDelta, result.confidenceLower, result.confidenceUpper, result.simulationCount, JSON.stringify(personaBreakdownData), JSON.stringify(riskFlags)])

  const db = await initDB()
  db.run('UPDATE simulation_proposals SET status = ?, score = ? WHERE id = ?', ['simulated', Math.round((gmvDelta * 0.6 + profitDelta * 0.4) * 100) / 100, proposalId])

  return result
}

function runOnce(config: Config, withTreatment: boolean): SimRun {
  const { personas, virtualUsers, proposal } = config
  let totalGmv = 0, totalProfit = 0
  const responses: Record<string, { buyers: number; gmv: number }> = {}

  for (const persona of personas) {
    const userCount = Math.round(virtualUsers * (persona.populationShare / 100))
    let pGmv = 0, pBuyers = 0
    for (let i = 0; i < userCount; i++) {
      const hour = randInt(persona.peakHourStart, persona.peakHourEnd)
      if (hour < persona.peakHourStart || hour > persona.peakHourEnd) if (Math.random() > 0.3) continue
      // 策略同时影响购买意愿：原本不买的人可能被吸引
      let effectiveBuyProb = persona.buyProbability
      if (withTreatment) {
        effectiveBuyProb = Math.min(persona.buyProbability * (1 + computeAttraction(persona, proposal)), 0.95)
      }
      if (Math.random() > effectiveBuyProb) continue
      let amount = Math.max(sampleNormal(persona.avgOrderValue, persona.avgOrderValue * 0.4), 0)
      if (withTreatment) amount = applyEffect(persona, proposal, amount)
      if (Math.random() < persona.returnRate) amount *= 0.7
      totalGmv += amount; totalProfit += amount * 0.4
      pGmv += amount; pBuyers++
    }
    responses[persona.name] = { buyers: pBuyers, gmv: pGmv }
  }
  return { gmv: totalGmv, profit: totalProfit, personaResponses: responses }
}

function applyEffect(persona: Persona, proposal: Proposal, base: number): number {
  const { actionType, params } = proposal
  let m = 1.0
  switch (actionType) {
    case 'discount': {
      const d = (params as any).discountPercent || 10
      m = 1 + (d / 100) * persona.priceElasticity * persona.promoResponse
      m *= (1 - d / 100)
      break
    }
    case 'promotion': {
      const s = (params as any).strength || 0.5
      m = 1 + persona.promoResponse * s * 0.3
      break
    }
    case 'upsell': {
      if (Math.random() < ((params as any).upsellRate || 0.2) * persona.promoResponse) m = 1.3
      break
    }
    case 'bundling': {
      if (Math.random() < ((params as any).bundleRate || 0.15) * persona.promoResponse) m = 1 + 0.15 * 0.5
      break
    }
  }
  return base * Math.max(m, 0.3)
}

/**
 * 计算策略对购买意愿的吸引力提升系数
 * - discount: 折扣越深 + 价格弹性越高 → 越多人被吸引购买
 * - promotion: 促销力度越大 + 促销响应越高 → 越多人参与
 * - upsell/bundling: 对购买意愿有轻微提升（主要影响金额而非决策）
 */
function computeAttraction(persona: Persona, proposal: Proposal): number {
  const { actionType, params } = proposal
  switch (actionType) {
    case 'discount': {
      const d = (params as any).discountPercent || 10
      return (d / 100) * persona.priceElasticity * 3.0
    }
    case 'promotion': {
      const s = (params as any).strength || 0.5
      return persona.promoResponse * s * 0.25
    }
    case 'upsell': {
      const r = (params as any).upsellRate || 0.2
      return persona.promoResponse * r * 0.1
    }
    case 'bundling': {
      const r = (params as any).bundleRate || 0.15
      return persona.promoResponse * r * 0.1
    }
    default:
      return 0
  }
}

function sampleNormal(mean: number, stdDev: number): number {
  let u = 0, v = 0
  while (u === 0) u = Math.random()
  while (v === 0) v = Math.random()
  return mean + Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) * stdDev
}

function randInt(min: number, max: number): number { return Math.floor(Math.random() * (max - min + 1)) + min }
