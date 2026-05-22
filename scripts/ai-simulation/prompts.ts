/**
 * LLM Prompt 模板
 * 注意：品类名会在运行时通过真实数据库动态注入
 */

export function buildPersonaPrompt(categoryNames: string[]): string {
  return `你是一个电商用户画像生成器。请生成多个中国文创/特产电商用户画像，
要求符合真实用户分布，每个画像要有鲜明的行为特征和消费动机。

可选的偏好品类：${categoryNames.join('、')}

输出 JSON 数组，每个元素格式：
{
  "name": "画像名称（如"大学生文创爱好者"）",
  "description": "一句话画像描述",
  "gender": 0,
  "ageRange": [18, 65],
  "consumerLevel": "low" | "mid" | "high",
  "preferredCategories": ["品类名1", "品类名2"],
  "priceSensitivity": 0.0-1.0,
  "activeHours": [8, 22],
  "orderFrequency": "daily" | "weekly" | "monthly",
  "avgOrderItems": 1-5,
  "personalityTraits": ["特质1", "特质2"],
  "purchaseTriggers": ["什么会促使购买"]
}

分布约束：
- 男女比例接近 45%:50%（未知 5%）
- 消费水平：低 35% 中 45% 高 20%
- 每个画像的 preferredCategories 从品类列表中选 1-3 个
- 年龄、消费水平、品类偏好之间要合理关联（如学生倾向于低价文创）
- 每个画像的 purchaseTriggers 要具体（如"看到限量款"、"朋友推荐"、"满减活动"）

只输出 JSON 数组，不要 markdown 包裹。`
}

export function buildBehaviorPrompt(
  persona: string,
  products: { id: number; name: string; salePrice: number; categoryName: string; tags: string[] }[],
  day: number,
): string {
  const productList = products
    .map(p => `  { id: ${p.id}, name: "${p.name}", price: ¥${p.salePrice}, 品类: "${p.categoryName}", 标签: ${p.tags.join('/')} }`)
    .join('\n')

  return `你是一个电商用户行为模拟器。

用户画像：${persona}

今天可浏览的商品（已按该画像偏好筛选）：
${productList}

请你模拟该用户在第 ${day} 天的购物行为。输出 JSON 数组，每个元素：
{
  "type": "browse" | "favorite" | "cart" | "purchase",
  "productId": 商品ID,
  "quantity": 数量
}

行为规则：
- 该用户通常会浏览 2-5 个商品
- 从中收藏 0-2 个
- 加入购物车 0-2 个
- 最终购买 0-1 个（最多1单）
- 购买的商品数量应符合画像的 avgOrderItems
- 行为和用户画像特征保持一致（价格敏感用户更多关注低价商品）
- 不购买的场景也是正常的（犹豫、货比三家）

只输出 JSON 数组，不要 markdown 包裹。`
}
