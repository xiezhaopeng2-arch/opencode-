import mysql from 'mysql2/promise'
import { config } from '../config'
import type { SimProduct } from '../types'

/**
 * 从 MySQL 只读读取上架商品和分类
 */
export async function readProducts(): Promise<{ products: SimProduct[]; categoryNames: string[] }> {
  const conn = await mysql.createConnection({
    host: config.mysql.host,
    port: config.mysql.port,
    user: config.mysql.user,
    password: config.mysql.password,
    database: config.mysql.database,
  })

  try {
    // 读分类
    const [catRows] = await conn.execute<any[]>(
      'SELECT id, name FROM categories WHERE status = 1 ORDER BY sort',
    )
    const categoryNames = (catRows as any[]).map((r: any) => r.name)

    // 读上架商品（含分类名）
    const [prodRows] = await conn.execute<any[]>(
      `SELECT p.id, p.name, p.salePrice, p.categoryId, c.name AS categoryName, p.tags
       FROM products p
       JOIN categories c ON c.id = p.categoryId
       WHERE p.status = 1 AND p.isDelete = 0 AND p.stock > 0
       ORDER BY p.sales DESC`,
    )
    const products: SimProduct[] = (prodRows as any[]).map((r: any) => ({
      id: r.id,
      name: r.name,
      salePrice: r.salePrice,
      categoryId: r.categoryId,
      categoryName: r.categoryName,
      tags: r.tags ? r.tags.split(',').map((t: string) => t.trim()) : [],
    }))

    console.log(`[Product] 读取了 ${products.length} 个上架商品，${categoryNames.length} 个分类`)
    return { products, categoryNames }
  } finally {
    await conn.end()
  }
}

/**
 * 按偏好品类过滤商品
 */
export function matchProductsByCategories(
  products: SimProduct[],
  preferredCategories: string[],
): SimProduct[] {
  const matched = products.filter(p => preferredCategories.includes(p.categoryName))
  // 如果匹配不到，放宽到所有商品
  return matched.length >= 3 ? matched : products
}

/**
 * 按消费水平过滤价格区间
 */
export function filterByConsumerLevel(
  products: SimProduct[],
  level: 'low' | 'mid' | 'high',
): SimProduct[] {
  if (products.length === 0) return products

  const prices = products.map(p => p.salePrice).sort((a, b) => a - b)
  const p50 = prices[Math.floor(prices.length * 0.5)]
  const p20 = prices[Math.floor(prices.length * 0.2)]
  const p80 = prices[Math.floor(prices.length * 0.8)]

  switch (level) {
    case 'low':
      return products.filter(p => p.salePrice <= p50)
    case 'mid':
      return products.filter(p => p.salePrice >= p20 && p.salePrice <= p80)
    case 'high':
      return products.filter(p => p.salePrice >= p50)
  }
}
