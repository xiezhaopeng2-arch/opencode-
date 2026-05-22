import Router from 'koa-router'
import { getBaselineFromDB } from './services/personaService'
import { getPipelineStatus, runFullPipeline, runBaselineOnly, runProposalsOnly, runSimulateProposal, getReport } from './orchestrator'
import { initDB, queryAll } from './db'

const router = new Router({ prefix: '/api/simulation' })

// 推演状态
router.get('/status', async (ctx) => {
  ctx.body = { code: 0, data: getPipelineStatus() }
})

// 启动全流程推演
router.post('/run', async (ctx) => {
  const report = await runFullPipeline()
  ctx.body = { code: 0, data: { report } }
})

// 仅运行基线分析
router.post('/baseline', async (ctx) => {
  const result = await runBaselineOnly()
  ctx.body = { code: 0, data: result }
})

// 获取基线分析结果
router.get('/baseline', async (ctx) => {
  const baseline = await getBaselineFromDB()
  if (!baseline) {
    ctx.body = { code: 0, data: null, message: '基线数据不存在，请先运行基线分析' }
    return
  }
  ctx.body = { code: 0, data: baseline }
})

// 仅生成提案
router.post('/proposals', async (ctx) => {
  const result = await runProposalsOnly()
  ctx.body = { code: 0, data: result }
})

// 获取所有提案
router.get('/proposals', async (ctx) => {
  await initDB()
  const proposals = queryAll(`
    SELECT p.*, sr.gmv_delta, sr.profit_delta, sr.confidence_lower, sr.confidence_upper, sr.risk_flags
    FROM simulation_proposals p
    LEFT JOIN simulation_results sr ON sr.proposal_id = p.id
    ORDER BY sr.gmv_delta DESC
  `)
  ctx.body = { code: 0, data: proposals }
})

// 更新提案状态（执行/搁置）
router.patch('/proposals/:id', async (ctx) => {
  const id = parseInt(ctx.params.id)
  if (isNaN(id)) { ctx.status = 400; ctx.body = { code: 400, message: '无效的ID' }; return }
  const { status } = ctx.request.body as any
  if (!['active', 'rejected'].includes(status)) {
    ctx.status = 400; ctx.body = { code: 400, message: '状态必须为 active 或 rejected' }; return
  }
  await initDB()
  const { update } = await import('./db')
  update('UPDATE simulation_proposals SET status = ? WHERE id = ?', [status, id])
  ctx.body = { code: 0 }
})

// 模拟单个提案
router.post('/simulate/:id', async (ctx) => {
  const id = parseInt(ctx.params.id)
  if (isNaN(id)) {
    ctx.status = 400
    ctx.body = { code: 400, message: '无效的ID' }
    return
  }
  const result = await runSimulateProposal(id)
  ctx.body = { code: 0, data: result }
})

// 获取推演结果
router.get('/results', async (ctx) => {
  await initDB()
  const results = queryAll(`
    SELECT sr.*, p.title as proposal_title, p.action_type, p.target_weakness
    FROM simulation_results sr
    JOIN simulation_proposals p ON p.id = sr.proposal_id
    ORDER BY sr.gmv_delta DESC
  `)
  ctx.body = { code: 0, data: results }
})

// 获取画像列表
router.get('/personas', async (ctx) => {
  await initDB()
  const personas = queryAll('SELECT * FROM user_personas').map(r => ({
    id: r.id,
    name: r.name,
    description: r.description,
    populationShare: r.population_share,
    avgOrderValue: r.avg_order_value,
    priceElasticity: r.price_elasticity,
    promoResponse: r.promo_response,
    peakHourStart: r.peak_hour_start,
    peakHourEnd: r.peak_hour_end,
    buyProbability: r.buy_probability,
    returnRate: r.return_rate,
    categoryPrefs: JSON.parse(r.category_prefs || '{}'),
    aiInsight: r.ai_insight,
  }))
  ctx.body = { code: 0, data: personas }
})

// 生成最终报告
router.get('/report', async (ctx) => {
  const result = await getReport()
  ctx.body = { code: 0, data: result.report }
})

export default router
