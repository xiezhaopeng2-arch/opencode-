// 用户相关类型
export interface UserInfo {
  id: number
  username: string
  nickname: string
  avatar: string
  role: string
}

// 商品相关类型
export interface Product {
  id: number
  name: string
  categoryId: number
  categoryName: string
  price: number
  originalPrice?: number
  stock: number
  sales: number
  images: string[]
  description: string
  status: number // 0: 下架, 1: 上架
  createdAt: string
  updatedAt: string
}

// 订单相关类型
export interface Order {
  id: number
  orderNo: string
  userId: number
  buyer: string
  phone: string
  address: string
  productAmount: number
  freight: number
  discount: number
  totalAmount: number
  status: number // 1: 待付款, 2: 待发货, 3: 已发货, 4: 已完成, 5: 已取消
  paymentMethod?: string
  paidAt?: string
  shippedAt?: string
  completedAt?: string
  createdAt: string
  updatedAt: string
}

export interface OrderItem {
  id: number
  orderId: number
  productId: number
  productName: string
  productImage: string
  price: number
  quantity: number
}

// 优惠券相关类型
export interface Coupon {
  id: number
  name: string
  type: number // 1: 满减券, 2: 折扣券
  value: number
  minAmount: number
  totalCount: number
  usedCount: number
  status: number // 0: 禁用, 1: 启用
  startTime: string
  endTime: string
  createdAt: string
}

// 分页请求参数
export interface PageParams {
  page: number
  pageSize: number
}

// 分页响应数据
export interface PageResult<T> {
  list: T[]
  total: number
  page: number
  pageSize: number
}

// API 响应格式
export interface ApiResponse<T = any> {
  code: number
  message: string
  data: T
}

// 画像AI洞察（结构化版本）
export interface AiInsightJson {
  userValueScore: number
  swot: {
    strengths: string[]
    weaknesses: string[]
    opportunities: string[]
    threats: string[]
  }
  recommendedPricing: string
  growthStrategy: string
}

// 消费者画像（CMS展示用）
export interface Persona {
  id: number
  name: string
  avgOrderValue: number
  priceElasticity: number
  upt: number
  avgGrossMargin: number
  repurchaseRate: number
  returnRate: number
  aiInsight?: AiInsightJson | string
}
