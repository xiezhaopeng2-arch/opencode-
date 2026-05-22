import { config } from '../config'
import { buildPersonaPrompt } from '../prompts'
import type { AiPersona, SimUser } from '../types'

/**
 * 调用 LLM 生成差异化用户画像
 */
export async function generatePersonas(categoryNames: string[]): Promise<AiPersona[]> {
  const prompt = buildPersonaPrompt(categoryNames)

  const fallbackPersonas: AiPersona[] = [
    { name: '大学生文创爱好者', description: '在校大学生，注重性价比和文化内涵', gender: 0, ageRange: [18, 25], consumerLevel: 'low', preferredCategories: categoryNames.filter(c => ['文具办公', '文创礼品'].includes(c)).length > 0 ? ['文具办公', '文创礼品'] : categoryNames.slice(0, 2), priceSensitivity: 0.7, activeHours: [10, 22], orderFrequency: 'weekly', avgOrderItems: 2, personalityTraits: ['注重设计感', '喜欢收藏', '价格敏感'], purchaseTriggers: ['限量款', '联名款', '满减凑单'] },
    { name: '职场白领', description: '25-35岁上班族，有稳定收入，注重生活品质', gender: 0, ageRange: [25, 35], consumerLevel: 'mid', preferredCategories: categoryNames.slice(0, 3), priceSensitivity: 0.4, activeHours: [19, 23], orderFrequency: 'weekly', avgOrderItems: 2, personalityTraits: ['注重品质', '效率导向', '品牌认知'], purchaseTriggers: ['朋友推荐', '品质升级', '限时优惠'] },
    { name: '家庭采购者', description: '30-45岁家庭用户，批量采购生活用品', gender: 0, ageRange: [30, 45], consumerLevel: 'mid', preferredCategories: categoryNames.slice(0, 2), priceSensitivity: 0.5, activeHours: [8, 12], orderFrequency: 'weekly', avgOrderItems: 4, personalityTraits: ['务实', '比价', '批量购买'], purchaseTriggers: ['家庭需要', '囤货', '满减'] },
    { name: '游客纪念品买家', description: '外地游客，购买特产和纪念品，一次性消费', gender: 0, ageRange: [20, 55], consumerLevel: 'mid', preferredCategories: categoryNames.length > 4 ? [categoryNames[3], categoryNames[4]] : categoryNames.slice(0, 2), priceSensitivity: 0.3, activeHours: [9, 20], orderFrequency: 'monthly', avgOrderItems: 3, personalityTraits: ['冲动消费', '注重特色', '送礼需求'], purchaseTriggers: ['特色商品', '伴手礼', '被推荐'] },
    { name: '价格敏感折扣党', description: '只在大促和折扣时购买，对价格极度敏感', gender: 0, ageRange: [22, 40], consumerLevel: 'low', preferredCategories: categoryNames.slice(1, 3), priceSensitivity: 0.9, activeHours: [12, 14], orderFrequency: 'monthly', avgOrderItems: 3, personalityTraits: ['比价高手', '耐心', '冲动'], purchaseTriggers: ['大折扣', '秒杀', '清仓'] },
    { name: '文化收藏爱好者', description: '对广西非遗、民族文化有浓厚兴趣', gender: 0, ageRange: [28, 60], consumerLevel: 'high', preferredCategories: categoryNames.filter(c => ['文创礼品', '图书音像', '茶饮酒水'].includes(c)).length > 0 ? ['文创礼品', '图书音像'] : categoryNames.slice(1, 3), priceSensitivity: 0.2, activeHours: [9, 21], orderFrequency: 'monthly', avgOrderItems: 1, personalityTraits: ['深度文化认同', '收藏癖', '注重品质'], purchaseTriggers: ['非遗新品', '大师款', '限量版'] },
  ]

  if (!config.llm.apiKey || !config.simulation.useLLM) {
    console.log('[Persona] 未配置 LLM 或无 LLM 模式，使用 fallback 画像模板')
    return fallbackPersonas
  }

  try {
    const { callLLM } = await import('./llm')
    const response = await callLLM(prompt, '你是一个电商用户研究员，擅长构建差异化用户画像。', 30000)
    if (!response) throw new Error('LLM 返回空')

    const cleaned = response.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim()
    const parsed: AiPersona[] = JSON.parse(cleaned)
    if (!Array.isArray(parsed) || parsed.length === 0) throw new Error('解析结果为空')

    // 限制画像数量
    const limited = parsed.slice(0, config.simulation.profileCount)
    // 确保每个画像都有 prefferedCategories
    for (const p of limited) {
      if (!p.preferredCategories || p.preferredCategories.length === 0) {
        p.preferredCategories = categoryNames.slice(0, 2)
      }
    }
    console.log(`[Persona] LLM 生成了 ${limited.length} 个画像`)
    return limited
  } catch (err: any) {
    console.warn(`[Persona] LLM 生成失败: ${err.message}，使用 fallback`)
    return fallbackPersonas
  }
}

/**
 * 把 AI 画像转为可模拟的用户实例列表
 */
export function instantiateUsers(personas: AiPersona[], countPerPersona: number): SimUser[] {
  const users: SimUser[] = []
  let idCounter = 1

  for (const persona of personas) {
    const validGender = persona.gender || Math.random() > 0.5 ? 1 : 2
    for (let i = 0; i < countPerPersona; i++) {
      const age = persona.ageRange[0] + Math.floor(Math.random() * (persona.ageRange[1] - persona.ageRange[0] + 1))

      // 从 orderFrequency 推算日活概率
      let dailyActiveProb: number
      switch (persona.orderFrequency) {
        case 'daily': dailyActiveProb = 0.7 + Math.random() * 0.2; break
        case 'monthly': dailyActiveProb = 0.05 + Math.random() * 0.1; break
        default: dailyActiveProb = 0.2 + Math.random() * 0.2; break
      }

      users.push({
        id: idCounter++,
        personaName: persona.name,
        nickname: `${persona.name}_${i + 1}`,
        age,
        gender: persona.gender || validGender,
        consumerLevel: persona.consumerLevel,
        priceSensitivity: persona.priceSensitivity,
        preferredCategories: [...persona.preferredCategories],
        activeHours: persona.activeHours || [9, 21],
        orderFrequency: persona.orderFrequency,
        avgOrderItems: persona.avgOrderItems,
        dailyActiveProb,
      })
    }
  }

  return users
}
