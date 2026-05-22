// ==================== 配置 ====================

export interface SimulationConfig {
  profileCount: number       // 画像种类数
  instancesPerProfile: number // 每画像生成的用户数
  days: number               // 模拟天数
  maxConcurrency: number     // LLM 并发
  useLLM: boolean            // 是否用 LLM 辅助决策
}

// ==================== AI 生成的画像 ====================

export interface AiPersona {
  name: string
  description: string
  gender: 0 | 1 | 2          // 0=随机 1=男 2=女
  ageRange: [number, number]
  consumerLevel: 'low' | 'mid' | 'high'
  preferredCategories: string[]
  priceSensitivity: number    // 0-1
  activeHours: [number, number]
  orderFrequency: 'daily' | 'weekly' | 'monthly'
  avgOrderItems: number       // 1-5
  personalityTraits: string[]
  purchaseTriggers: string[]  // 什么会触发购买
}

// ==================== 模拟用户实例 ====================

export interface SimUser {
  id: number
  personaName: string
  nickname: string
  age: number
  gender: number
  consumerLevel: 'low' | 'mid' | 'high'
  priceSensitivity: number
  preferredCategories: string[]
  activeHours: [number, number]
  orderFrequency: 'daily' | 'weekly' | 'monthly'
  avgOrderItems: number
  dailyActiveProb: number     // 日活概率 (从 orderFrequency 推算)
}

// ==================== 真实商品（只读） ====================

export interface SimProduct {
  id: number
  name: string
  salePrice: number
  categoryId: number
  categoryName: string
  tags: string[]
}

// ==================== 模拟行为 ====================

export interface SimAction {
  userId: number
  actionType: 'browse' | 'favorite' | 'cart' | 'purchase' | 'review'
  productId: number
  productName: string
  categoryName: string
  quantity: number
  unitPrice: number
  totalAmount: number
  day: number                // 模拟第几天 1-based
  hour: number               // 0-23
}

// ==================== 模拟运行记录 ====================

export interface SimulationRun {
  id: string
  profileCount: number
  instancesPerProfile: number
  days: number
  useLLM: boolean
  totalUsers: number
  totalActions: number
  status: 'running' | 'completed' | 'failed'
  startedAt: string
  completedAt?: string
}

// ==================== 分析结果 ====================

export interface AnalysisResult {
  runId: string
  generatedAt: string
  summary: {
    totalUsers: number
    totalActions: number
    totalOrders: number
    totalRevenue: number
    avgOrderValue: number
  }
  funnel: {
    browse: number
    favorite: number
    cart: number
    purchase: number
    review: number
    // 转化率
    browseToFavorite: string
    browseToCart: string
    cartToPurchase: string
    purchaseToReview: string
    overall: string           // browse → purchase
  }
  personaPerformance: PersonaPerformance[]
  productMatchMatrix: ProductMatch[]
  topRecommendations: string[]
}

export interface PersonaPerformance {
  personaName: string
  userCount: number
  totalBrowses: number
  totalFavorites: number
  totalCarts: number
  totalPurchases: number
  totalSpent: number
  avgOrderValue: number
  topCategory: string
  conversionRate: string
}

export interface ProductMatch {
  productName: string
  categoryName: string
  salePrice: number
  totalBrowsed: number
  totalFavorites: number
  totalCarts: number
  totalPurchased: number
  revenue: number
  conversionRate: string
  bestPersona: string
  bestPersonaScore: number
}
