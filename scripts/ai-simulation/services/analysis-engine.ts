import type { AnalysisResult, PersonaPerformance, ProductMatch, SimAction } from '../types'
import { config } from '../config'
import fs from 'fs'
import path from 'path'

/**
 * 分析模拟数据并输出报告
 */
export function analyzeResults(
  runId: string,
  users: any[],
  actions: SimAction[],
): AnalysisResult {
  // === 基础统计 ===
  const purchases = actions.filter(a => a.actionType === 'purchase')
  const totalRevenue = purchases.reduce((s, a) => s + a.totalAmount, 0)
  const totalOrders = purchases.length

  // === 转化漏斗 ===
  const uniqueBrowses = new Set(actions.filter(a => a.actionType === 'browse').map(a => `${a.userId}-${a.productId}`)).size
  const uniqueFavs = new Set(actions.filter(a => a.actionType === 'favorite').map(a => `${a.userId}-${a.productId}`)).size
  const uniqueCarts = new Set(actions.filter(a => a.actionType === 'cart').map(a => `${a.userId}-${a.productId}`)).size
  const uniquePurchases = new Set(actions.filter(a => a.actionType === 'purchase').map(a => `${a.userId}-${a.productId}`)).size
  const reviewCount = actions.filter(a => a.actionType === 'review').length

  const funnel = {
    browse: uniqueBrowses,
    favorite: uniqueFavs,
    cart: uniqueCarts,
    purchase: uniquePurchases,
    review: reviewCount,
    browseToFavorite: uniqueBrowses > 0 ? `${((uniqueFavs / uniqueBrowses) * 100).toFixed(1)}%` : '0%',
    browseToCart: uniqueBrowses > 0 ? `${((uniqueCarts / uniqueBrowses) * 100).toFixed(1)}%` : '0%',
    cartToPurchase: uniqueCarts > 0 ? `${((uniquePurchases / uniqueCarts) * 100).toFixed(1)}%` : '0%',
    purchaseToReview: uniquePurchases > 0 ? `${((reviewCount / uniquePurchases) * 100).toFixed(1)}%` : '0%',
    overall: uniqueBrowses > 0 ? `${((uniquePurchases / uniqueBrowses) * 100).toFixed(1)}%` : '0%',
  }

  // === 画像表现 ===
  const personaMap = new Map<string, any[]>()
  for (const u of users) {
    const key = (u as any).persona_name
    if (!personaMap.has(key)) personaMap.set(key, [])
    personaMap.get(key)!.push(u)
  }

  const personaPerformance: PersonaPerformance[] = []
  for (const [personaName, personaUsers] of personaMap.entries()) {
    const userIds = new Set(personaUsers.map((u: any) => u.id))
    const personaActions = actions.filter(a => userIds.has(a.userId))
    const personaPurchases = personaActions.filter(a => a.actionType === 'purchase')
    const totalSpent = personaPurchases.reduce((s, a) => s + a.totalAmount, 0)

    // 品类偏好
    const catSpend = new Map<string, number>()
    for (const a of personaPurchases) {
      catSpend.set(a.categoryName, (catSpend.get(a.categoryName) || 0) + a.totalAmount)
    }
    const topCategory = [...catSpend.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || ''

    const totalBrowses = personaActions.filter(a => a.actionType === 'browse').length
    const totalPurchases = personaPurchases.length

    personaPerformance.push({
      personaName,
      userCount: personaUsers.length,
      totalBrowses,
      totalFavorites: personaActions.filter(a => a.actionType === 'favorite').length,
      totalCarts: personaActions.filter(a => a.actionType === 'cart').length,
      totalPurchases,
      totalSpent: Math.round(totalSpent * 100) / 100,
      avgOrderValue: totalPurchases > 0 ? Math.round((totalSpent / totalPurchases) * 100) / 100 : 0,
      topCategory,
      conversionRate: totalBrowses > 0 ? `${((totalPurchases / totalBrowses) * 100).toFixed(1)}%` : '0%',
    })
  }

  // === 商品匹配度矩阵 ===
  const productMap = new Map<number, any>()
  for (const a of actions) {
    if (!productMap.has(a.productId)) {
      productMap.set(a.productId, {
        productId: a.productId,
        productName: a.productName,
        categoryName: a.categoryName,
        salePrice: a.unitPrice,
        browses: 0,
        favorites: 0,
        carts: 0,
        purchases: 0,
        revenue: 0,
        personaActions: new Map<string, number>(),
      })
    }
    const pm = productMap.get(a.productId)!
    switch (a.actionType) {
      case 'browse': pm.browses++; break
      case 'favorite': pm.favorites++; break
      case 'cart': pm.carts++; break
      case 'purchase':
        pm.purchases++
        pm.revenue += a.totalAmount
        const pName = users.find((u: any) => u.id === a.userId)?.persona_name || 'unknown'
        pm.personaActions.set(pName, (pm.personaActions.get(pName) || 0) + 1)
        break
    }
  }

  const productMatchMatrix: ProductMatch[] = []
  for (const [, pm] of productMap.entries()) {
    // 找购买最多的画像
    let bestPersona = ''
    let bestPersonaScore = 0
    for (const [pName, count] of pm.personaActions.entries()) {
      if (count > bestPersonaScore) {
        bestPersonaScore = count
        bestPersona = pName
      }
    }

    productMatchMatrix.push({
      productName: pm.productName,
      categoryName: pm.categoryName,
      salePrice: pm.salePrice,
      totalBrowsed: pm.browses,
      totalFavorites: pm.favorites,
      totalCarts: pm.carts,
      totalPurchased: pm.purchases,
      revenue: Math.round(pm.revenue * 100) / 100,
      conversionRate: pm.browses > 0 ? `${((pm.purchases / pm.browses) * 100).toFixed(1)}%` : '0%',
      bestPersona,
      bestPersonaScore,
    })
  }

  // === 推荐建议 ===
  const recommendations: string[] = []

  // 高浏览低转化商品
  const lowConv = productMatchMatrix.filter(p => {
    const rate = parseFloat(p.conversionRate)
    return p.totalBrowsed > 5 && rate < 10
  })
  if (lowConv.length > 0) {
    recommendations.push(`⚠️ **需优化**: ${lowConv.slice(0, 3).map(p => `"${p.productName}"(${p.conversionRate})`).join('、')} 浏览多但转化低，建议优化详情页或调整定价`)
  }

  // 最佳画像-商品匹配
  const bestMatch = productMatchMatrix
    .filter(p => parseFloat(p.conversionRate) > 20)
    .sort((a, b) => parseFloat(b.conversionRate) - parseFloat(a.conversionRate))
    .slice(0, 3)
  if (bestMatch.length > 0) {
    recommendations.push(`✅ **最佳匹配**: ${bestMatch.map(p => `"${p.productName}"→${p.bestPersona}(${p.conversionRate})`).join('、')}，建议加大推荐力度`)
  }

  // 画像商品覆盖率
  const lowSpendPersonas = personaPerformance.filter(p => p.totalSpent < 100)
  if (lowSpendPersonas.length > 0) {
    recommendations.push(`💡 **画像覆盖不足**: ${lowSpendPersonas.map(p => `"${p.personaName}"(消费¥${p.totalSpent})`).join('、')}，建议增加匹配品类商品`)
  }

  // 低价商品带动
  const cheapProducts = productMatchMatrix.filter(p => p.salePrice < 30 && p.totalPurchased > 3)
  if (cheapProducts.length > 0) {
    recommendations.push(`📈 **引流商品**: ${cheapProducts.slice(0, 3).map(p => `"${p.productName}"(¥${p.salePrice})`).join('、')} 低价高转化，适合作为引流款`)
  }

  // 跨品类推荐机会
  const highCrossCategory = productMatchMatrix.filter(p => {
    const rate = parseFloat(p.conversionRate)
    return rate > 15 && p.totalPurchased > 2
  })
  if (highCrossCategory.length > 0) {
    recommendations.push(`🔄 **跨品类推荐**: 高转化商品 ${highCrossCategory.slice(0, 2).map(p => `"${p.productName}"`).join('、')} 可以作为其他品类的搭配推荐`)
  }

  return {
    runId,
    generatedAt: new Date().toISOString(),
    summary: {
      totalUsers: users.length,
      totalActions: actions.length,
      totalOrders,
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      avgOrderValue: totalOrders > 0 ? Math.round((totalRevenue / totalOrders) * 100) / 100 : 0,
    },
    funnel,
    personaPerformance: personaPerformance.sort((a, b) => b.totalSpent - a.totalSpent),
    productMatchMatrix: productMatchMatrix.sort((a, b) => b.totalBrowsed - a.totalBrowsed).slice(0, 30),
    topRecommendations: recommendations,
  }
}

/**
 * 输出分析报告为 Markdown
 */
export function writeReportToFile(result: AnalysisResult, filePath?: string): string {
  const outputPath = filePath || path.resolve(config.paths.outputs, 'analysis-report.md')

  // 确保 outputs 目录存在
  const outputDir = path.dirname(outputPath)
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true })
  }

  const rows = result.personaPerformance.map(p =>
    `| ${p.personaName} | ${p.userCount} | ${p.totalBrowses} | ${p.totalFavorites} | ${p.totalCarts} | ${p.totalPurchases} | ¥${p.totalSpent} | ¥${p.avgOrderValue} | ${p.conversionRate} |`,
  ).join('\n')

  const productRows = result.productMatchMatrix.slice(0, 20).map(p =>
    `| ${p.productName} | ${p.categoryName} | ¥${p.salePrice} | ${p.totalBrowsed} | ${p.totalPurchased} | ${p.conversionRate} | ${p.bestPersona} | ¥${p.revenue} |`,
  ).join('\n')

  const recos = result.topRecommendations.map(r => `- ${r}`).join('\n')

  const report = `# AI 模拟用户行为分析报告

> 生成时间: ${result.generatedAt}
> 运行 ID: ${result.runId}

---

## 📊 总体概览

| 指标 | 数值 |
|------|:----:|
| 模拟用户数 | ${result.summary.totalUsers} |
| 总行为数 | ${result.summary.totalActions} |
| 总订单数 | ${result.summary.totalOrders} |
| 总营收 | ¥${result.summary.totalRevenue} |
| 平均客单价 | ¥${result.summary.avgOrderValue} |

---

## 🔄 转化漏斗

| 阶段 | 独立用户-商品对数 | 转化率 |
|:----:|:----------------:|:------:|
| 浏览 | ${result.funnel.browse} | 100% |
| 收藏 | ${result.funnel.favorite} | ${result.funnel.browseToFavorite} |
| 加购 | ${result.funnel.cart} | ${result.funnel.browseToCart} |
| 下单 | ${result.funnel.purchase} | ${result.funnel.cartToPurchase} |
| 评价 | ${result.funnel.review} | ${result.funnel.purchaseToReview} |
| **总转化(浏览→下单)** | - | **${result.funnel.overall}** |

---

## 🧑 画像表现

| 画像名 | 用户数 | 浏览 | 收藏 | 加购 | 下单 | 总消费 | 客单价 | 转化率 |
|:-----:|:-----:|:----:|:----:|:----:|:----:|:------:|:------:|:------:|
${rows}

---

## 📦 商品匹配度矩阵（Top 20）

| 商品 | 品类 | 价格 | 浏览 | 下单 | 转化率 | 最佳画像 | 营收 |
|:---:|:----:|:----:|:----:|:----:|:------:|:--------:|:----:|
${productRows}

---

## 💡 推荐建议

${recos || '（暂无特别建议）'}

---

*报告由 AI 用户模拟脚本自动生成*
`

  fs.writeFileSync(outputPath, report, 'utf-8')
  console.log(`[Analysis] 报告已输出: ${outputPath}`)
  return outputPath
}
