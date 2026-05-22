import { initDB, queryAll } from './db'
import { buildBaseline } from './services/personaService'
import { enrichPersonasWithAiInsights, generateAiProposals, generateFinalReport } from './services/proposalService'
import { runSimulation } from './services/simulationEngine'

export type PipelineStep = 'baseline' | 'ai-insights' | 'proposals' | 'simulate' | 'report'
export type PipelineStatus = 'idle' | 'running' | 'completed' | 'failed'

let pipelineStatus: PipelineStatus = 'idle'
let pipelineCurrentStep: PipelineStep | '' = ''
let pipelineError = ''

export function getPipelineStatus() {
  return { status: pipelineStatus, currentStep: pipelineCurrentStep, error: pipelineError }
}

export async function runFullPipeline(): Promise<string> {
  pipelineStatus = 'running'
  pipelineError = ''

  try {
    // Step 1: 基线分析 + 画像聚类
    pipelineCurrentStep = 'baseline'
    const baseline = await buildBaseline()
    console.log(`[Pipeline] Baseline built: ${baseline.totalTransactions} transactions, ${baseline.personas.length} personas`)

    if (baseline.weakSpots.length > 0) {
      console.log(`[Pipeline] ${baseline.weakSpots.length} weak spots detected`)
    }

    // Step 2: AI 画像解读
    pipelineCurrentStep = 'ai-insights'
    await enrichPersonasWithAiInsights()
    console.log('[Pipeline] AI insights enriched')

    // Step 3: AI 提案生成
    pipelineCurrentStep = 'proposals'
    const proposalIds = await generateAiProposals(baseline)
    console.log(`[Pipeline] ${proposalIds.length} proposals generated`)

    if (proposalIds.length === 0) {
      pipelineStatus = 'completed'
      pipelineCurrentStep = 'report'
      return '基线已完成，但未生成任何提案（未检测到薄弱环节或AI不可用）。'
    }

    // Step 4: 蒙特卡洛模拟（并行加速，避免超时）
    pipelineCurrentStep = 'simulate'
    const simResults = await Promise.allSettled(proposalIds.map(async (pid) => {
      const result = await runSimulation(pid)
      console.log(`[Pipeline] Proposal ${pid} simulated: GMV ${result.gmvDelta}%`)
      return result
    }))
    for (let i = 0; i < simResults.length; i++) {
      const r = simResults[i]
      if (r.status === 'rejected') {
        console.error(`[Pipeline] Simulation failed for proposal ${proposalIds[i]}:`, r.reason)
      }
    }
    console.log(`[Pipeline] ${proposalIds.length} proposals processed (${simResults.filter(r => r.status === 'fulfilled').length} succeeded)`)

    // Step 5: 报告生成
    pipelineCurrentStep = 'report'
    const report = await generateFinalReport()

    pipelineStatus = 'completed'
    pipelineCurrentStep = 'report'
    return report

  } catch (err: any) {
    pipelineStatus = 'failed'
    pipelineError = err.message || String(err)
    console.error('[Pipeline] Failed:', err)
    throw err
  }
}

export async function runBaselineOnly(): Promise<{ report: string }> {
  const baseline = await buildBaseline()
  return {
    report: `基线分析完成：${baseline.totalTransactions}笔交易，${baseline.personas.length}个画像，${baseline.weakSpots.length}个薄弱环节。`,
  }
}

export async function runProposalsOnly(): Promise<{ ids: number[] }> {
  await initDB()
  const baseline = queryAll('SELECT COUNT(*) as count FROM baseline_metrics')
  if (baseline.length === 0 || baseline[0].count === 0) {
    throw new Error('请先运行基线分析')
  }

  await enrichPersonasWithAiInsights()
  const ids = await generateAiProposals()
  
  // 生成提案后并行模拟所有新提案（避免串行超时）
  const { runSimulation } = await import('./services/simulationEngine')
  const results = await Promise.allSettled(ids.map(async (pid) => {
    const result = await runSimulation(pid)
    console.log(`[Proposals] Proposal ${pid} simulated: GMV ${result.gmvDelta}%`)
    return result
  }))
  for (let i = 0; i < results.length; i++) {
    const r = results[i]
    if (r.status === 'rejected') {
      console.error(`[Proposals] Simulation failed for proposal ${ids[i]}:`, r.reason)
    }
  }
  
  return { ids }
}

export async function runSimulateProposal(proposalId: number): Promise<{ id: number }> {
  const result = await runSimulation(proposalId)
  return { id: result.proposalId }
}

export async function getReport(): Promise<{ report: string }> {
  const report = await generateFinalReport()
  return { report }
}
