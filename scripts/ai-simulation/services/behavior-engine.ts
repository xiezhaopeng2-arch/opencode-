import { config } from '../config'
import type { SimUser, SimProduct, SimAction, AiPersona } from '../types'
import { matchProductsByCategories, filterByConsumerLevel } from './product-reader'

/**
 * 购买决策引擎
 * 不依赖 LLM，纯规则驱动，速度快且可复现
 */
export function simulateUserBehavior(
  users: SimUser[],
  products: SimProduct[],
  days: number,
  personas: AiPersona[],
): SimAction[] {
  const allActions: SimAction[] = []

  for (const user of users) {
    // 为该用户匹配商品池
    let candidateProducts = matchProductsByCategories(products, user.preferredCategories)
    candidateProducts = filterByConsumerLevel(candidateProducts, user.consumerLevel)

    // 如果候选商品太少，放宽过滤
    if (candidateProducts.length < 5) {
      candidateProducts = products
    }

    // 一天天地模拟
    for (let day = 1; day <= days; day++) {
      // 是否活跃
      const isWeekend = day % 7 === 0 || day % 7 === 6
      const weekendBoost = isWeekend ? 1.3 : 1.0
      if (Math.random() > user.dailyActiveProb * weekendBoost) continue

      // 当天活跃时段
      const activeHour = randInt(user.activeHours[0], user.activeHours[1])

      // 当天浏览哪些商品（2-5 个）
      const browseCount = randInt(2, 5)
      const browsedProducts = shuffle(candidateProducts).slice(0, browseCount)

      for (const product of browsedProducts) {
        // 总是先浏览
        allActions.push(makeAction(user, product, 'browse', 1, day, activeHour))

        // 浏览→收藏 概率
        if (Math.random() < 0.12 * (1 - user.priceSensitivity * 0.3)) {
          allActions.push(makeAction(user, product, 'favorite', 1, day, activeHour))
        }

        // 浏览→加购 概率（价格敏感度反向影响）
        const cartProb = 0.15 * (1 - user.priceSensitivity * 0.2)
        if (Math.random() < cartProb) {
          const cartQty = randInt(1, user.avgOrderItems)
          allActions.push(makeAction(user, product, 'cart', cartQty, day, activeHour))

          // 加购→下单 概率（受消费水平和价格匹配度影响）
          const priceFit = product.salePrice / averageProductPrice(products, user.consumerLevel)
          const purchaseProb = 0.3 * (priceFit > 0.5 && priceFit < 2.0 ? 1.0 : 0.5)
          if (Math.random() < purchaseProb) {
            const purchaseQty = randInt(1, user.avgOrderItems)
            const totalAmount = product.salePrice * purchaseQty
            allActions.push(makeAction(user, product, 'purchase', purchaseQty, day, activeHour, totalAmount))

            // 下单→评价 概率
            if (Math.random() < 0.55) {
              allActions.push(makeAction(user, product, 'review', 1, day, activeHour))
            }
          }
        }
      }
    }
  }

  console.log(`[Behavior] 生成了 ${allActions.length} 个行为（${allActions.filter(a => a.actionType === 'purchase').length} 笔订单）`)
  return allActions
}

/** 使用 LLM 辅助决策（更真实但更慢） */
export async function simulateUserBehaviorWithLLM(
  users: SimUser[],
  products: SimProduct[],
  days: number,
  personas: AiPersona[],
): Promise<SimAction[]> {
  const allActions: SimAction[] = []

  for (const user of users) {
    let candidateProducts = matchProductsByCategories(products, user.preferredCategories)
    candidateProducts = filterByConsumerLevel(candidateProducts, user.consumerLevel)
    if (candidateProducts.length < 5) candidateProducts = products

    const personaDef = personas.find(p => p.name === user.personaName)
    if (!personaDef) {
      // fallback: 纯规则
      allActions.push(...simulateUserBehavior([user], products, days, personas))
      continue
    }

    for (let day = 1; day <= days; day++) {
      const isWeekend = day % 7 === 0 || day % 7 === 6
      const weekendBoost = isWeekend ? 1.3 : 1.0
      if (Math.random() > user.dailyActiveProb * weekendBoost) continue

      // 用 LLM 生成这天的行为
      try {
        const { buildBehaviorPrompt } = await import('../prompts')
        const { callLLM } = await import('./llm')

        const prompt = buildBehaviorPrompt(
          `${personaDef.name}(${personaDef.description}), 消费水平: ${user.consumerLevel}, 价格敏感度: ${user.priceSensitivity}`,
          candidateProducts.slice(0, 15).map(p => ({
            id: p.id,
            name: p.name,
            salePrice: p.salePrice,
            categoryName: p.categoryName,
            tags: p.tags,
          })),
          day,
        )

        const response = await callLLM(prompt, '你是一个电商用户行为模拟器。只输出 JSON 数组。', 15000)
        if (response) {
          const cleaned = response.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim()
          const actions: any[] = JSON.parse(cleaned)
          if (Array.isArray(actions)) {
            for (const act of actions) {
              const product = candidateProducts.find(p => p.id === act.productId)
              if (!product) continue

              const totalAmount = act.type === 'purchase'
                ? product.salePrice * (act.quantity || 1)
                : 0

              allActions.push({
                userId: user.id,
                actionType: act.type,
                productId: product.id,
                productName: product.name,
                categoryName: product.categoryName,
                quantity: act.quantity || 1,
                unitPrice: product.salePrice,
                totalAmount,
                day,
                hour: user.activeHours[0] + Math.floor(Math.random() * (user.activeHours[1] - user.activeHours[0])),
              })

              // LLM 可能没生成 review，补充概率
              if (act.type === 'purchase' && Math.random() < 0.55) {
                allActions.push({
                  userId: user.id,
                  actionType: 'review',
                  productId: product.id,
                  productName: product.name,
                  categoryName: product.categoryName,
                  quantity: 1,
                  unitPrice: product.salePrice,
                  totalAmount: 0,
                  day,
                  hour: 20,
                })
              }
            }
            continue // LLM 成功，跳过规则 fallback
          }
        }
      } catch {
        // LLM 失败，走规则 fallback
      }

      // fallback: 规则引擎
      const activeHour = randInt(user.activeHours[0], user.activeHours[1])
      const browseCount = randInt(2, 5)
      const browsedProducts = shuffle(candidateProducts).slice(0, browseCount)

      for (const product of browsedProducts) {
        allActions.push(makeAction(user, product, 'browse', 1, day, activeHour))
        if (Math.random() < 0.12) allActions.push(makeAction(user, product, 'favorite', 1, day, activeHour))
        if (Math.random() < 0.15) {
          allActions.push(makeAction(user, product, 'cart', randInt(1, user.avgOrderItems), day, activeHour))
          if (Math.random() < 0.3) {
            const qty = randInt(1, user.avgOrderItems)
            allActions.push(makeAction(user, product, 'purchase', qty, day, activeHour, product.salePrice * qty))
            if (Math.random() < 0.55) allActions.push(makeAction(user, product, 'review', 1, day, activeHour))
          }
        }
      }
    }
  }

  return allActions
}

// ==================== 辅助函数 ====================

function makeAction(
  user: SimUser,
  product: SimProduct,
  type: SimAction['actionType'],
  quantity: number,
  day: number,
  hour: number,
  totalAmount = 0,
): SimAction {
  return {
    userId: user.id,
    actionType: type,
    productId: product.id,
    productName: product.name,
    categoryName: product.categoryName,
    quantity,
    unitPrice: product.salePrice,
    totalAmount,
    day,
    hour,
  }
}

function averageProductPrice(products: SimProduct[], level: string): number {
  const filtered = products.filter(p => {
    const prices = products.map(x => x.salePrice).sort((a, b) => a - b)
    const p50 = prices[Math.floor(prices.length * 0.5)]
    switch (level) {
      case 'low': return p.salePrice <= p50
      case 'high': return p.salePrice >= p50
      default: return true
    }
  })
  return filtered.length > 0
    ? filtered.reduce((s, p) => s + p.salePrice, 0) / filtered.length
    : 50
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
