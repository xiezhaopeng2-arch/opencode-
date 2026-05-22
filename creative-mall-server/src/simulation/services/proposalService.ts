import { initDB, insert, queryAll, update } from '../db'
import type { Proposal, Persona, WeakSpot, BaselineReport, AiInsightJson } from '../types'
import { getBaselineFromDB } from './personaService'
import { FALLBACK_INSIGHTS } from './aiEnrichService'

// ==================== AI 轻量封装 ====================

async function callAi(prompt: string, system: string, timeoutMs = 30000): Promise<string> {
  const apiKey = process.env.LLM_API_KEY || process.env.OPENAI_API_KEY
  const apiUrl = process.env.LLM_API_URL || 'https://api.openai.com/v1/chat/completions'
  const model = process.env.LLM_MODEL || 'gpt-4o-mini'
  if (!apiKey) return ''
  
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs)
  
  try {
    const resp = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
      body: JSON.stringify({ model, messages: [{ role: 'system', content: system }, { role: 'user', content: prompt }], temperature: 0.7, max_tokens: 2000 }),
      signal: controller.signal,
    })
    clearTimeout(timeoutId)
    if (!resp.ok) { console.warn(`AI API ${resp.status}`); return '' }
    const data = await resp.json() as any
    return data.choices?.[0]?.message?.content || ''
  } catch (e: any) {
    clearTimeout(timeoutId)
    if (e.name === 'AbortError') {
      console.warn('AI call timeout')
      return ''
    }
    console.warn('AI call failed:', e)
    return ''
  }
}

// ==================== 画像AI解读 ====================

// 静态画像解读兜底（基于真实3-4月POS数据，结构化版本）
// 注意：FALLBACK_INSIGHTS 已迁移到 aiEnrichService.ts，本文件保留仅作兼容引用

export async function enrichPersonasWithAiInsights(): Promise<void> {
  const base = await getBaselineFromDB()
  if (!base || base.personas.length === 0) return

  const apiKey = process.env.LLM_API_KEY || process.env.OPENAI_API_KEY
  if (!apiKey) {
    console.warn('[Simulation] LLM_API_KEY 未配置，使用静态画像解读兜底')
    for (const p of base.personas) {
      const fallback = FALLBACK_INSIGHTS[p.name]
      if (fallback) {
        update('UPDATE user_personas SET ai_insight = ? WHERE name = ?', [JSON.stringify(fallback), p.name])
      }
    }
    return
  }

  const promises = base.personas.map(async (p) => {
    const prompt = `请分析这个消费者画像的行为特征和商业价值：
画像名称：${p.name}
描述：${p.description}
占交易比例：${p.populationShare}%
平均客单价：¥${p.avgOrderValue}
价格弹性：${p.priceElasticity}
促销响应系数：${p.promoResponse}
活跃时段：${p.peakHourStart}:00-${p.peakHourEnd}:00
退货率：${p.returnRate}%
品类偏好：${Object.entries(p.categoryPrefs).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => `${k}(${(v * 100).toFixed(0)}%)`).join('、')}

请给出：1.一句话画像定位 2.核心消费驱动力 3.最佳触达策略 4.需要避免的运营动作`
    const insight = await callAi(prompt, '你是一个商业数据分析师，擅长通过交易数据理解消费者行为。请用简洁的中文回答。', 20000)
    if (insight && insight.length > 10) {
      update('UPDATE user_personas SET ai_insight = ? WHERE name = ?', [insight, p.name])
    } else {
      const fallback = FALLBACK_INSIGHTS[p.name]
      if (fallback) {
        update('UPDATE user_personas SET ai_insight = ? WHERE name = ?', [JSON.stringify(fallback), p.name])
      }
    }
  })

  await Promise.allSettled(promises)
}

// ==================== 提案生成 ====================

export async function generateAiProposals(baseline?: BaselineReport): Promise<number[]> {
  await initDB()
  const base = baseline || await getBaselineFromDB()
  if (!base || base.weakSpots.length === 0) { console.log('No weak spots'); return [] }
  const proposals = await generateFromAi(base)
  const ids: number[] = []
  for (const p of proposals) {
    const id = insert(`INSERT INTO simulation_proposals (source, title, description, action_type, target_weakness, params, status, ai_rationale) VALUES (?,?,?,?,?,?,'pending',?)`,
      ['ai', p.title, p.description, p.actionType, p.targetWeakness, JSON.stringify(p.params), p.aiRationale || ''])
    ids.push(id)
  }
  return ids
}

async function generateFromAi(base: BaselineReport): Promise<Proposal[]> {
  const wsText = base.weakSpots.map(w => `- ${w.name}[${w.severity}]: ${w.description}`).join('\n')
  const catText = base.categoryBreakdown.slice(0, 10).map(c => `- ${c.name}: 营收¥${c.revenue} 毛利率${c.profitRate}% 孤岛率${c.isolationScore}%`).join('\n')

  const prompt = `你是实体文创店商业策略顾问。基于店铺3-4月POS数据分析，发现以下薄弱环节：
${wsText}

品类概况：
${catText}

请针对每个薄弱环节提出具体的商业策略提案。以JSON数组形式输出（不要markdown包裹），每个对象格式：
{"title":"提案名","description":"执行方案","actionType":"bundling|upsell|discount|promotion","targetWeakness":"薄弱环节名","params":{},"aiRationale":"为什么有效"}

actionType对应params：
- discount: {"discountPercent": 5-30}
- promotion: {"strength": 0.3-1.0, "message": "活动描述"}
- upsell: {"upsellRate": 0.1-0.4}
- bundling: {"bundleRate": 0.1-0.3, "pair": ["A","B"]}

每个薄弱环节至少1个提案。只输出JSON数组。`

  const response = await callAi(prompt, '你是一个商业策略AI，只输出标准JSON。', 30000)
  if (!response) return fallback(base)
  try {
    const cleaned = response.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim()
    const parsed = JSON.parse(cleaned)
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map((item: any) => ({
        source: 'ai' as const, title: item.title || '未命名', description: item.description || '',
        actionType: item.actionType || 'promotion', targetWeakness: item.targetWeakness || '',
        params: item.params || {}, status: 'pending' as const, aiRationale: item.aiRationale || '', score: 0,
      }))
    }
  } catch { console.warn('AI parse failed, fallback') }
  return fallback(base)
}

function fallback(base: BaselineReport): Proposal[] {
  const proposals: Proposal[] = []
  for (const ws of base.weakSpots) {
    if (ws.name === '低客单价') {
      proposals.push({ source: 'ai', title: '午后限时折扣弹窗', description: '14-15点对进店用户弹窗推荐高毛利小件，限时8折', actionType: 'promotion', targetWeakness: '低客单价', params: { strength: 0.6, message: '午后文创限时8折' }, status: 'pending', aiRationale: '利用低客单价时段流量缺口，通过限时折扣提升转化率和客单价', score: 0 })
      proposals.push({ source: 'ai', title: '满额阶梯折扣', description: '全场满¥60减5、满¥100减12、满¥150减25', actionType: 'discount', targetWeakness: '低客单价', params: { discountPercent: 12 }, status: 'pending', aiRationale: '阶梯折扣引导凑单', score: 0 })
    }
    if (ws.name === '品类孤岛') {
      proposals.push({ source: 'ai', title: '跨品类满减捆绑', description: `购买孤岛品类加购文创小件享满减`, actionType: 'bundling', targetWeakness: '品类孤岛', params: { bundleRate: 0.2, pair: ['孤岛品类', '文创小件'] }, status: 'pending', aiRationale: '降低品类孤岛率', score: 0 })
      proposals.push({ source: 'ai', title: '购物车加价购', description: '购物车页"加¥X换购"推荐', actionType: 'upsell', targetWeakness: '品类孤岛', params: { upsellRate: 0.25 }, status: 'pending', aiRationale: '加价购最低阻力跨品类推荐', score: 0 })
    }
    if (ws.name === '退货率过高') {
      proposals.push({ source: 'ai', title: '退货高品类暂停推广', description: '退货率最高品类暂停主动推广', actionType: 'promotion', targetWeakness: '退货率过高', params: { strength: 0.3, message: '调整推广策略' }, status: 'pending', aiRationale: '减少主动曝光降低退货', score: 0 })
    }
  }
  return proposals
}

// ==================== 最终报告 ====================

export async function generateFinalReport(): Promise<string> {
  await initDB()
  const proposals = queryAll(`SELECT p.*, sr.gmv_delta, sr.profit_delta, sr.confidence_lower, sr.confidence_upper, sr.risk_flags FROM simulation_proposals p LEFT JOIN simulation_results sr ON sr.proposal_id = p.id WHERE p.status = 'simulated' ORDER BY sr.gmv_delta DESC`)
  if (proposals.length === 0) return '暂无已完成推演的提案'
  const base = await getBaselineFromDB()
  if (!base) return '基线数据不存在'

  const pText = proposals.map((p: any) => `### ${p.title}\n- 类型: ${p.action_type}\n- 针对: ${p.target_weakness}\n- 预期GMV: ${p.gmv_delta || 'N/A'}%\n- 利润: ${p.profit_delta || 'N/A'}%\n- 置信区间: [${p.confidence_lower || 'N/A'}, ${p.confidence_upper || 'N/A'}]\n- 风险: ${p.risk_flags ? JSON.parse(p.risk_flags).join('、') || '无' : '无'}`).join('\n\n')

  const prompt = `我们针对文创店进行了销售数据分析和决策推演：

## 基线
总营收: ¥${base.totalRevenue}
总交易: ${base.totalTransactions}笔
平均客单价: ¥${base.avgOrderValue}
退货率: ${base.returnRate}%

## 薄弱环节
${base.weakSpots.map(w => `- ${w.name} (${w.severity})`).join('\n')}

## 推演结果
${pText}

请用中文生成一份简洁的商业决策建议报告（店长风格），包括：
1. 当前状况概述
2. 推荐执行方案Top 3
3. 不建议立即执行的方案及理由
4. 后续监测建议`

  const report = await callAi(prompt, '你是一个零售店商业顾问，擅长将数据分析转化为可执行的商业建议。请用简洁的中文店长报告风格。', 30000)
  return report || 'AI报告生成失败，请手动查看推演数据。'
}
