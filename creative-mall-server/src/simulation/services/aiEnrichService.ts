import type { Persona, AiInsightJson } from '../types'

export const FALLBACK_INSIGHTS: Record<string, AiInsightJson> = {
  '高客单文化消费': {
    userValueScore: 92,
    swot: {
      strengths: ['偏好"非遗类"高单价商品(如258元壮锦双肩包)', '贡献绝大部分高毛利(45%+)业绩'],
      weaknesses: ['消费频次低，极度依赖文化场景触发', '对服务与文创产品内涵要求极高'],
      opportunities: ['推出更高端壮锦/非遗联名伴手礼盒', '开展线下VIP文化体验沙龙'],
      threats: ['包装或品质下降极易产生永久性流失']
    },
    recommendedPricing: '¥200-¥300（如非遗织锦系列）。对绝对价格脱敏，更看重文化稀缺性。',
    growthStrategy: '推行跨品类Bundling，如购买非遗包袋赠送香氛擦手巾，提升UPT。'
  },
  '日常冲动消费': {
    userValueScore: 65,
    swot: {
      strengths: ['对"文创类"小件(19元挂件、58元酸野娃娃)转化极快', '人群基数庞大'],
      weaknesses: ['品牌忠诚度低', '单次AOV仅¥30-¥60'],
      opportunities: ['利用低门槛香氛/盲盒拉升进店转化率'],
      threats: ['极易被景区竞品低价策略分流']
    },
    recommendedPricing: '¥19-¥58。需制造强视觉冲击，迎合"平替"和"悦己"心理。',
    growthStrategy: '高峰时段推送短平快Discount，加速盲盒、钥匙扣等浅库存周转。'
  },
  '批量采购': {
    userValueScore: 85,
    swot: {
      strengths: ['单次UPT极大', '大量"饭卡"结算的政企客户'],
      weaknesses: ['受线下会议/节日节点周期性影响极大', '对整体开票折扣率要求苛刻'],
      opportunities: ['开发企业定制礼盒（针对SLOW里系列）', '打通B端大客户阶梯返利系统'],
      threats: ['容易被专业礼品定制公司的渠道直销拦截']
    },
    recommendedPricing: '¥100-¥300套装均价。对单品毛利可让步(降至30%)，用总价规模换利润。',
    growthStrategy: '主打Upsell，"满X件享批发大客户价"，锁定政企与企事业单位预算。'
  },
  '价格敏感': {
    userValueScore: 40,
    swot: {
      strengths: ['对"手工折扣"标识响应极快', '能快速消化尾货与瑕疵品'],
      weaknesses: ['退货风险高', '自然复购率几乎为零'],
      opportunities: ['作为临期文创/过季周边的"清道夫"'],
      threats: ['过度迎合会拉低整体品牌调性']
    },
    recommendedPricing: '¥10-¥30极限区间。纯粹的低价驱动型群体。',
    growthStrategy: '限制核心高毛利资源投入，仅季度末清仓时定向推送特价池商品。'
  }
}

const DEFAULT_FALLBACK: AiInsightJson = {
  userValueScore: 50,
  swot: { strengths: ['暂无数据'], weaknesses: ['暂无数据'], opportunities: ['暂无数据'], threats: ['暂无数据'] },
  recommendedPricing: '暂无建议',
  growthStrategy: '采用系统基线默认策略'
}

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
    if (!resp.ok) return ''
    const data = await resp.json() as any
    return data.choices?.[0]?.message?.content || ''
  } catch {
    clearTimeout(timeoutId)
    return ''
  }
}

function parseInsight(raw: AiInsightJson | string | undefined, personaName: string): AiInsightJson {
  if (!raw) return FALLBACK_INSIGHTS[personaName] || DEFAULT_FALLBACK
  if (typeof raw === 'string') {
    return { userValueScore: 50, swot: { strengths: [], weaknesses: [], opportunities: [], threats: [] }, recommendedPricing: '暂无', growthStrategy: raw }
  }
  return raw
}

export async function enrichPersonasWithAI(personas: Persona[]): Promise<Persona[]> {
  const apiKey = process.env.LLM_API_KEY || process.env.OPENAI_API_KEY

  const enriched = await Promise.all(personas.map(async (persona) => {
    if (apiKey) {
      try {
        const prompt = `
你是专门服务于"广西规划馆文创店"的资深零售数据分析师。请根据以下消费者画像数据，严格返回JSON格式的专业分析报告。

【业务背景】核心高单价：非遗类(258元壮锦包)；引流品类：文创小件(19元挂件)、酸野毛绒(58元)、香氛擦手巾(24.9元)；特殊现象：大量"饭卡"支付的政企批量采购。

【画像数据】
- 名称: ${persona.name}
- 客单价: ¥${persona.avgOrderValue}
- 价格弹性: ${persona.priceElasticity}
- 促销响应: ${persona.promoResponse}
- 退货率: ${(persona.returnRate * 100).toFixed(1)}%
- 品类偏好: ${Object.entries(persona.categoryPrefs || {}).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => `${k}(${(v * 100).toFixed(0)}%)`).join('、')}

返回JSON（不包含markdown包裹）：
{"userValueScore":1-100整数,"swot":{"strengths":["优势1"],"weaknesses":["劣势1"],"opportunities":["机会1"],"threats":["威胁1"]},"recommendedPricing":"60字内","growthStrategy":"60字内"}`
        const system = '你是一个零售数据分析师，只输出标准JSON。'
        const raw = await callAi(prompt, system, 30000)
        if (raw && raw.length > 10) {
          const cleaned = raw.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim()
          const parsed = JSON.parse(cleaned)
          if (parsed && typeof parsed.userValueScore === 'number') {
            return { ...persona, aiInsight: parsed as AiInsightJson }
          }
        }
      } catch { /* fall through to fallback */ }
    }
    return { ...persona, aiInsight: parseInsight(persona.aiInsight as AiInsightJson | string, persona.name) }
  }))

  return enriched
}