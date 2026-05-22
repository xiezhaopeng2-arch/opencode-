import { prisma } from '../../utils/prisma'
import { initDB, insert, queryAll } from '../db'
import type { Persona, BaselineReport, WeakSpot, BaselineMetric } from '../types'

function euclidean(a: number[], b: number[]): number {
  return Math.sqrt(a.reduce((sum, v, i) => sum + (v - b[i]) ** 2, 0))
}

function kmeans(data: number[][], k: number, maxIter = 50): number[] {
  const dim = data[0]?.length ?? 0
  if (dim === 0) return []
  const centroids: number[][] = []
  const indices = new Set<number>()
  while (centroids.length < k) {
    const idx = Math.floor(Math.random() * data.length)
    if (!indices.has(idx)) { indices.add(idx); centroids.push([...data[idx]]) }
  }
  const labels: number[] = new Array(data.length).fill(0)
  for (let iter = 0; iter < maxIter; iter++) {
    let changed = false
    for (let i = 0; i < data.length; i++) {
      let minDist = Infinity
      let bestLabel = 0
      for (let j = 0; j < centroids.length; j++) {
        const dist = euclidean(data[i], centroids[j])
        if (dist < minDist) { minDist = dist; bestLabel = j }
      }
      if (labels[i] !== bestLabel) { labels[i] = bestLabel; changed = true }
    }
    if (!changed) break
    for (let j = 0; j < centroids.length; j++) {
      const members = data.filter((_, i) => labels[i] === j)
      if (members.length === 0) continue
      centroids[j] = Array.from({ length: dim }, (_, d) =>
        members.reduce((s, m) => s + m[d], 0) / members.length)
    }
  }
  return labels
}

export async function buildBaseline(): Promise<BaselineReport> {
  await initDB()
  // 清空旧数据
  const { exec } = await import('../db')
  exec('DELETE FROM user_personas')
  exec('DELETE FROM baseline_metrics')
  exec('DELETE FROM simulation_proposals')
  exec('DELETE FROM simulation_results')
  exec('DELETE FROM ab_tests')

  const posSales = await prisma.posSale.findMany()

  const totalRevenue = posSales.reduce((s, r) => s + r.amount, 0)
  const totalTransactions = posSales.length
  const positiveAmounts = posSales.filter(r => r.amount > 0)
  const avgOrderValue = positiveAmounts.length > 0
    ? positiveAmounts.reduce((s, r) => s + r.amount, 0) / positiveAmounts.length : 0
  const avgOrderQuantity = positiveAmounts.length > 0
    ? positiveAmounts.reduce((s, r) => s + Math.abs(r.quantity), 0) / positiveAmounts.length : 0
  const returnCount = posSales.filter(r => r.quantity < 0).length
  const returnRate = totalTransactions > 0 ? returnCount / totalTransactions : 0

  // 时段分析
  const hourlyMap = new Map<number, { revenue: number; count: number }>()
  for (const r of posSales) {
    const h = r.saleTime.getHours()
    const e = hourlyMap.get(h) || { revenue: 0, count: 0 }
    e.revenue += r.amount; e.count++
    hourlyMap.set(h, e)
  }
  const hourlyDistribution = Array.from({ length: 24 }, (_, hour) => {
    const e = hourlyMap.get(hour) || { revenue: 0, count: 0 }
    return { hour, revenue: Math.round(e.revenue * 100) / 100, count: e.count, aov: e.count > 0 ? Math.round((e.revenue / e.count) * 100) / 100 : 0 }
  })

  // 品类分析
  const catMap = new Map<string, { revenue: number; profit: number; count: number }>()
  for (const r of posSales) {
    const e = catMap.get(r.category) || { revenue: 0, profit: 0, count: 0 }
    e.revenue += r.amount; e.profit += r.profit || 0; e.count++
    catMap.set(r.category, e)
  }
  const categoryBreakdown = Array.from(catMap.entries()).map(([name, v]) => ({
    name, revenue: Math.round(v.revenue * 100) / 100,
    profitRate: v.revenue !== 0 ? Math.round((v.profit / v.revenue) * 10000) / 100 : 0,
    transactionCount: v.count, isolationScore: 0,
  })).sort((a, b) => b.revenue - a.revenue)

  // 品类孤岛率
  const saleTimeGroups = new Map<string, string[]>()
  for (const r of posSales) {
    const key = `${r.saleTime.getFullYear()}-${r.saleTime.getMonth()}-${r.saleTime.getDate()}-${r.saleTime.getHours()}:${Math.floor(r.saleTime.getMinutes() / 5)}`
    const g = saleTimeGroups.get(key) || []
    g.push(r.category); saleTimeGroups.set(key, g)
  }
  for (const cat of categoryBreakdown) {
    let singleCatCount = 0, totalGroups = 0
    for (const cats of saleTimeGroups.values()) {
      const u = new Set(cats)
      if (u.size === 1 && u.has(cat.name)) singleCatCount++
      totalGroups++
    }
    cat.isolationScore = totalGroups > 0 ? Math.round((singleCatCount / totalGroups) * 10000) / 100 : 100
  }

  // K-means聚类
  const features: number[][] = []
  const transactions: typeof posSales = []
  for (const r of posSales) {
    if (r.amount <= 0 && r.quantity <= 0) continue
    const catIdx = categoryBreakdown.findIndex(c => c.name === r.category)
    features.push([
      r.saleTime.getHours() / 24, Math.min(r.amount / 500, 1), Math.min(Math.abs(r.quantity) / 20, 1),
      r.discountPercent / 100, r.profitRate / 100,
      catIdx / Math.max(categoryBreakdown.length, 1), r.saleTime.getDay() / 7,
    ])
    transactions.push(r)
  }
  const labels = features.length > 0 ? kmeans(features, 4) : []

  interface PersonaRaw { amounts: number[]; hours: number[]; discounts: number[]; profitRates: number[]; categories: string[]; quantities: number[]; returnCount: number; totalCount: number }
  const rawPersonas: PersonaRaw[] = Array.from({ length: 4 }, () =>
    ({ amounts: [], hours: [], discounts: [], profitRates: [], categories: [], quantities: [], returnCount: 0, totalCount: 0 }))

  for (let i = 0; i < transactions.length; i++) {
    const r = transactions[i]; const p = rawPersonas[labels[i] ?? 0]
    p.amounts.push(r.amount); p.hours.push(r.saleTime.getHours()); p.discounts.push(r.discountPercent)
    p.profitRates.push(r.profitRate); p.categories.push(r.category); p.quantities.push(Math.abs(r.quantity))
    p.totalCount++; if (r.quantity < 0) p.returnCount++
  }

  const names = ['高客单文化消费', '日常冲动消费', '批量采购', '价格敏感']
  const descs = ['周末高客单价偏好非遗/美术馆', '工作日午后冲动消费文创小件', '上午批量采购伴手礼/特产', '折扣敏感退货率偏高']

  const personas: Persona[] = rawPersonas.map((p, i) => {
    const avgAmount = p.amounts.length > 0 ? p.amounts.reduce((s, v) => s + v, 0) / p.amounts.length : 0
    const avgHour = p.hours.length > 0 ? p.hours.reduce((s, v) => s + v, 0) / p.hours.length : 12
    const avgDiscount = p.discounts.length > 0 ? p.discounts.reduce((s, v) => s + v, 0) / p.discounts.length : 0
    const avgProfit = p.profitRates.length > 0 ? p.profitRates.reduce((s, v) => s + v, 0) / p.profitRates.length : 0
    const catFreq: Record<string, number> = {}
    for (const c of p.categories) catFreq[c] = (catFreq[c] || 0) + 1
    const t = p.categories.length
    const categoryPrefs: Record<string, number> = {}
    for (const [c, f] of Object.entries(catFreq)) categoryPrefs[c] = Math.round((f / t) * 100) / 100
    const totalForShare = rawPersonas.reduce((s, x) => s + x.totalCount, 0)
    return {
      name: names[i] || `画像${i + 1}`, description: descs[i] || '',
      populationShare: Math.round((p.totalCount / Math.max(totalForShare, 1)) * 10000) / 100,
      avgOrderValue: Math.round(avgAmount * 100) / 100,
      priceElasticity: Math.round(Math.min(avgDiscount / 100, 1) * 100) / 100,
      promoResponse: Math.round(Math.min((avgDiscount > 0 ? 1 : 0.3), 1) * 100) / 100,
      peakHourStart: Math.max(0, Math.floor(avgHour - 2)), peakHourEnd: Math.min(23, Math.ceil(avgHour + 2)),
      buyProbability: Math.round(p.amounts.filter(a => a > 0).length / Math.max(p.totalCount, 1) * 100) / 100,
      returnRate: Math.round((p.returnCount / Math.max(p.totalCount, 1)) * 100) / 100,
      categoryPrefs, aiInsight: '',
    }
  })

  // 薄弱环节
  const weakSpots: WeakSpot[] = []
  const afternoonLow = hourlyDistribution.filter(h => h.hour >= 13 && h.hour <= 15)
  const afternoonAov = afternoonLow.reduce((s, h) => s + h.aov, 0) / Math.max(afternoonLow.length, 1)
  const peakAov = hourlyDistribution.reduce((s, h) => s + h.aov, 0) / 24
  // 午后客单价低于日平均85%即视为薄弱环节
  if (afternoonAov < peakAov * 0.85) {
    weakSpots.push({ name: '低客单价', severity: afternoonAov < peakAov * 0.6 ? 'high' : 'medium',
      metric: '午后客单价', currentValue: Math.round(afternoonAov * 100) / 100,
      targetValue: Math.round(peakAov * 0.95 * 100) / 100,
      description: `14-15点客单价¥${Math.round(afternoonAov)}，低于日平均¥${Math.round(peakAov)}` })
  }
  // 单独检查14:00的特殊低谷
  const h14 = hourlyDistribution[14]
  if (h14 && h14.count > 10) {
    const prevAov = hourlyDistribution.filter(h => h.hour >= 10 && h.hour <= 12).reduce((s, h) => s + h.aov, 0) / 3
    if (h14.aov < prevAov * 0.7) {
      weakSpots.push({ name: '午后客单价低谷', severity: 'high',
        metric: '14:00客单价', currentValue: h14.aov, targetValue: prevAov * 0.85,
        description: `14:00客单价仅¥${h14.aov}，远低于10-12点平均¥${Math.round(prevAov)}` })
    }
  }
  for (const cat of categoryBreakdown) {
    if (cat.isolationScore > 25 && cat.revenue > totalRevenue * 0.05) {
      weakSpots.push({ name: '品类孤岛', severity: cat.isolationScore > 40 ? 'high' : 'medium',
        metric: `${cat.name}孤岛率`, currentValue: cat.isolationScore, targetValue: 20,
        description: `"${cat.name}"孤岛率${cat.isolationScore}%` })
    }
  }
  if (returnRate > 0.03) {
    weakSpots.push({ name: '退货率过高', severity: returnRate > 0.1 ? 'high' : 'medium',
      metric: '整体退货率', currentValue: Math.round(returnRate * 10000) / 100, targetValue: 5,
      description: `整体退货率${(returnRate * 100).toFixed(1)}%` })
  }

  // 写入SQLite
  for (const p of personas) {
    insert(`INSERT INTO user_personas (name, description, population_share, avg_order_value, price_elasticity, promo_response, peak_hour_start, peak_hour_end, buy_probability, return_rate, category_prefs) VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      [p.name, p.description, p.populationShare, p.avgOrderValue, p.priceElasticity, p.promoResponse, p.peakHourStart, p.peakHourEnd, p.buyProbability, p.returnRate, JSON.stringify(p.categoryPrefs)])
  }

  const metrics: BaselineMetric[] = [
    { metricName: 'total_revenue', metricValue: Math.round(totalRevenue * 100) / 100, metricUnit: '元', category: 'overall', period: 'all' },
    { metricName: 'total_transactions', metricValue: totalTransactions, metricUnit: '笔', category: 'overall', period: 'all' },
    { metricName: 'avg_order_value', metricValue: Math.round(avgOrderValue * 100) / 100, metricUnit: '元', category: 'overall', period: 'all' },
    { metricName: 'avg_order_quantity', metricValue: Math.round(avgOrderQuantity * 100) / 100, metricUnit: '件', category: 'overall', period: 'all' },
    { metricName: 'return_rate', metricValue: Math.round(returnRate * 10000) / 100, metricUnit: '%', category: 'overall', period: 'all' },
    { metricName: 'category_count', metricValue: categoryBreakdown.length, metricUnit: '个', category: 'overall', period: 'all' },
  ]
  for (const m of metrics) {
    insert('INSERT INTO baseline_metrics (metric_name, metric_value, metric_unit, category, period) VALUES (?,?,?,?,?)',
      [m.metricName, m.metricValue, m.metricUnit, m.category, m.period])
  }

  // 保存薄弱环节到 SQLite（供 getBaselineFromDB 读取）
  const wsJson = JSON.stringify(weakSpots)
  insert('INSERT INTO baseline_metrics (metric_name, metric_value, metric_unit, category, period) VALUES (?,?,?,?,?)',
    ['_weak_spots_json', 0, wsJson, 'internal', 'all'])

  // 保存时段分布和品类结构到 SQLite
  insert('INSERT INTO baseline_metrics (metric_name, metric_value, metric_unit, category, period) VALUES (?,?,?,?,?)',
    ['_hourly_distribution_json', 0, JSON.stringify(hourlyDistribution), 'internal', 'all'])
  insert('INSERT INTO baseline_metrics (metric_name, metric_value, metric_unit, category, period) VALUES (?,?,?,?,?)',
    ['_category_breakdown_json', 0, JSON.stringify(categoryBreakdown), 'internal', 'all'])

  return { totalRevenue: Math.round(totalRevenue * 100) / 100, totalTransactions, avgOrderValue: Math.round(avgOrderValue * 100) / 100, avgOrderQuantity: Math.round(avgOrderQuantity * 100) / 100, returnRate: Math.round(returnRate * 10000) / 100, weakSpots, categoryBreakdown, hourlyDistribution, personas, metrics }
}

export async function getBaselineFromDB(): Promise<BaselineReport | null> {
  await initDB()
  const personas = queryAll('SELECT * FROM user_personas').map(r => ({
    id: r.id, name: r.name, description: r.description, populationShare: r.population_share,
    avgOrderValue: r.avg_order_value, priceElasticity: r.price_elasticity,
    promoResponse: r.promo_response, peakHourStart: r.peak_hour_start,
    peakHourEnd: r.peak_hour_end, buyProbability: r.buy_probability,
    returnRate: r.return_rate, categoryPrefs: JSON.parse(r.category_prefs || '{}'),
    aiInsight: r.ai_insight,
  }))
  if (personas.length === 0) return null
  const metrics = queryAll('SELECT * FROM baseline_metrics').map(r => ({
    metricName: r.metric_name, metricValue: r.metric_value, metricUnit: r.metric_unit,
    category: r.category, period: r.period, insight: r.insight,
  }))
  let weakSpots: WeakSpot[] = []
  const wsRow = metrics.find(m => m.metricName === '_weak_spots_json')
  if (wsRow) {
    try { weakSpots = JSON.parse(wsRow.metricUnit) } catch { weakSpots = [] }
  }

  // 读取时段分布（映射字段名以匹配前端）
  let hourlyDistribution: BaselineReport['hourlyDistribution'] = []
  const hdRow = metrics.find(m => m.metricName === '_hourly_distribution_json')
  if (hdRow) {
    try {
      const raw = JSON.parse(hdRow.metricUnit)
      hourlyDistribution = raw.map((h: any) => ({
        hour: h.hour,
        transactions: h.count,
        revenue: h.revenue,
        avgOrderValue: h.aov,
      }))
    } catch { hourlyDistribution = [] }
  }

  // 读取品类结构
  let categoryBreakdown: BaselineReport['categoryBreakdown'] = []
  const cbRow = metrics.find(m => m.metricName === '_category_breakdown_json')
  if (cbRow) {
    try { categoryBreakdown = JSON.parse(cbRow.metricUnit) } catch { categoryBreakdown = [] }
  }

  return {
    totalRevenue: metrics.find(m => m.metricName === 'total_revenue')?.metricValue || 0,
    totalTransactions: metrics.find(m => m.metricName === 'total_transactions')?.metricValue || 0,
    avgOrderValue: metrics.find(m => m.metricName === 'avg_order_value')?.metricValue || 0,
    avgOrderQuantity: metrics.find(m => m.metricName === 'avg_order_quantity')?.metricValue || 0,
    returnRate: metrics.find(m => m.metricName === 'return_rate')?.metricValue || 0,
    weakSpots, hourlyDistribution, categoryBreakdown, personas, metrics,
  }
}
