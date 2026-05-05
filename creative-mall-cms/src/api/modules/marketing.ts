import request from '../request'

export interface Coupon {
  id: number
  code: string
  name: string
  discountType: string
  discountValue: number
  minAmount: number
  usageLimit: number
  usedCount: number
  startTime: string
  endTime: string
  status: string
  // 积分兑换字段
  pointsRequired: number
  isExchangeable: boolean
  exchangeLimit: number
  exchangedCount: number
  createdAt: string
  updatedAt: string
}

export interface CouponParams {
  page?: number
  pageSize?: number
  status?: string
  isExchangeable?: string
}

// 获取优惠券列表
export const getCouponList = (params: CouponParams) => {
  return request.get<{ list: Coupon[]; pagination: any }>('/api/coupons/admin/coupons', { params })
}

// 创建优惠券
export const createCoupon = (data: Partial<Coupon>) => {
  return request.post<Coupon>('/api/coupons/admin/coupons', data)
}

// 更新优惠券
export const updateCoupon = (id: number, data: Partial<Coupon>) => {
  return request.put<Coupon>(`/api/coupons/admin/coupons/${id}`, data)
}

// 删除优惠券
export const deleteCoupon = (id: number) => {
  return request.delete<void>(`/api/coupons/admin/coupons/${id}`)
}

// ==================== 积分管理 ====================

export interface PointsRecord {
  id: number
  userId: number
  userNickname?: string
  type: number // 1=获取 2=消耗
  points: number
  changeType: string
  orderId: number | null
  remark: string | null
  createdAt: string
}

export interface PointsParams {
  page?: number
  pageSize?: number
  changeType?: string
  userId?: number
}

// 获取积分流水
export const getPointsRecords = (params: PointsParams) => {
  return request.get<{ list: PointsRecord[]; pagination: any }>('/admin/points/records', { params })
}

// 获取用户积分余额
export const getUserPointsBalance = (userId: number) => {
  return request.get<{ balance: number }>(`/api/admin/points/${userId}/balance`)
}

// ==================== 优惠券模板管理 ====================

export interface CouponTemplate {
  id: number
  name: string
  type: string          // fixed | percentage (兼容 discountType)
  value: number       // (兼容 discountValue)
  minAmount: number
  totalCount: number
  usedCount: number
  startTime: string
  endTime: string
  status: string
  createdAt: string
  updatedAt: string
}

export interface CouponTemplateParams {
  page?: number
  pageSize?: number
  status?: string
}

// 获取优惠券模板列表
export const getCouponTemplateList = (params: CouponTemplateParams) => {
  return request.get<{ list: CouponTemplate[]; pagination: any }>('/marketing/coupons/templates', { params })
}

// 获取优惠券模板详情
export const getCouponTemplateDetail = (id: number) => {
  return request.get<CouponTemplate>(`/api/marketing/coupons/templates/${id}`)
}

// 创建优惠券模板
export const createCouponTemplate = (data: Partial<CouponTemplate>) => {
  return request.post<CouponTemplate>('/marketing/coupons/templates', data)
}

// 更新优惠券模板
export const updateCouponTemplate = (id: number, data: Partial<CouponTemplate>) => {
  return request.put<CouponTemplate>(`/api/marketing/coupons/templates/${id}`, data)
}

// 删除优惠券模板
export const deleteCouponTemplate = (id: number) => {
  return request.delete<void>(`/api/marketing/coupons/templates/${id}`)
}

// 批量发放优惠券
export const batchGrantCoupons = (data: { templateId: number; userIds: number[]; count?: number }) => {
  return request.post<any>('/marketing/coupons/grant', data)
}

// 获取优惠券使用统计
export const getCouponStats = (params?: { startDate?: string; endDate?: string }) => {
  return request.get<any>('/marketing/coupons/stats', { params })
}

// ==================== 促销活动管理 ====================

export interface Promotion {
  id: number
  name: string
  type: string
  config: any
  startTime: string
  endTime: string
  status: string
  productCount: number
  createdAt: string
  updatedAt: string
}

export interface PromotionParams {
  page?: number
  pageSize?: number
  status?: string
  type?: string
}

// 获取促销活动列表
export const getPromotionList = (params: PromotionParams) => {
  return request.get<{ list: Promotion[]; pagination: any }>('/marketing/promotions/admin/list', { params })
}

// 获取促销活动详情
export const getPromotionDetail = (id: number) => {
  return request.get<Promotion>(`/api/marketing/promotions/admin/detail/${id}`)
}

// 创建促销活动
export const createPromotion = (data: Partial<Promotion>) => {
  return request.post<Promotion>('/marketing/promotions/admin/create', data)
}

// 更新促销活动
export const updatePromotion = (id: number, data: Partial<Promotion>) => {
  return request.put<Promotion>(`/api/marketing/promotions/admin/update/${id}`, data)
}

// 删除促销活动
export const deletePromotion = (id: number) => {
  return request.delete<void>(`/api/marketing/promotions/admin/delete/${id}`)
}

// 添加活动商品
export const addPromotionProducts = (id: number, productIds: number[]) => {
  return request.post<any>(`/api/marketing/promotions/admin/${id}/products`, { productIds })
}

// 移除活动商品
export const removePromotionProduct = (id: number, productId: number) => {
  return request.delete<void>(`/api/marketing/promotions/admin/${id}/products/${productId}`)
}

// 获取活动统计
export const getPromotionStats = (params?: { startDate?: string; endDate?: string }) => {
  return request.get<any>('/marketing/promotions/admin/stats', { params })
}

// ==================== 积分规则管理 ====================

export interface PointsRule {
  id: number
  ruleType: string
  pointsValue: number
  description?: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface PointsRuleParams {
  page?: number
  pageSize?: number
  ruleType?: string
  isActive?: string
}

// 获取积分规则列表
export const getPointsRuleList = (params: PointsRuleParams) => {
  return request.get<{ list: PointsRule[]; pagination: any }>('/marketing/points/rules', { params })
}

// 获取积分规则详情
export const getPointsRuleDetail = (id: number) => {
  return request.get<PointsRule>(`/api/marketing/points/rules/${id}`)
}

// 创建积分规则
export const createPointsRule = (data: Partial<PointsRule>) => {
  return request.post<PointsRule>('/marketing/points/rules', data)
}

// 更新积分规则
export const updatePointsRule = (id: number, data: Partial<PointsRule>) => {
  return request.put<PointsRule>(`/api/marketing/points/rules/${id}`, data)
}

// 删除积分规则
export const deletePointsRule = (id: number) => {
  return request.delete<void>(`/api/marketing/points/rules/${id}`)
}

// 获取用户积分信息
export const getUserPointsInfo = (userId: number) => {
  return request.get<any>(`/api/marketing/points/users/${userId}`)
}

// 获取用户积分流水
export const getUserPointsRecords = (userId: number, params?: { page?: number; pageSize?: number; type?: string; changeType?: string }) => {
  return request.get<any>(`/api/marketing/points/users/${userId}/records`, { params })
}

// 手动发放积分
export const grantPoints = (data: { userId: number; points: number; changeType: string; description?: string }) => {
  return request.post<any>('/marketing/points/grant', data)
}

// 获取积分统计
export const getPointsStats = (params?: { startDate?: string; endDate?: string }) => {
  return request.get<any>('/marketing/points/stats', { params })
}

// ==================== 营销数据分析 ====================

// 获取营销概览
export const getMarketingOverview = () => {
  return request.get<any>('/marketing/analytics/overview')
}

// 获取优惠券分析
export const getCouponAnalytics = (params?: { startDate?: string; endDate?: string }) => {
  return request.get<any>('/marketing/analytics/coupons', { params })
}

// 获取积分分析
export const getPointsAnalytics = (params?: { startDate?: string; endDate?: string }) => {
  return request.get<any>('/marketing/analytics/points', { params })
}

// 获取活动分析
export const getPromotionAnalytics = (params?: { startDate?: string; endDate?: string }) => {
  return request.get<any>('/marketing/analytics/promotions', { params })
}

// 获取用户画像分析
export const getUserProfileAnalytics = () => {
  return request.get<any>('/marketing/analytics/users/profile')
}

// 导出营销数据
export const exportMarketingData = (params: { type: string; startDate?: string; endDate?: string }) => {
  return request.get<any>('/marketing/analytics/export', { params })
}

// ==================== 新用户优惠券 ====================

export interface NewUserCoupon {
  id: number
  userId: number
  userNickname?: string
  templateId: number
  templateName: string
  status: string
  receivedAt: string
  usedAt: string | null
  orderId: number | null
}

// 获取新用户优惠券列表
export const getNewUserCouponList = (params?: { page?: number; pageSize?: number; status?: string }) => {
  return request.get<{ list: NewUserCoupon[]; pagination: any }>('/marketing/new-user-coupons', { params })
}

// 发放新用户优惠券
export const issueNewUserCoupons = (data: { templateId: number; userIds?: number[]; count?: number }) => {
  return request.post<any>('/marketing/new-user-coupons/issue', data)
}

// ==================== 优惠券限制配置 ====================

export interface CouponLimitConfig {
  id: number
  name: string
  type: string
  limit: number
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export const getCouponLimitConfigList = () => {
  return request.get<{ list: CouponLimitConfig[] }>('/marketing/coupon-limits')
}

export const createCouponLimitConfig = (data: Partial<CouponLimitConfig>) => {
  return request.post<CouponLimitConfig>('/marketing/coupon-limits', data)
}

export const updateCouponLimitConfig = (id: number, data: Partial<CouponLimitConfig>) => {
  return request.put<CouponLimitConfig>(`/marketing/coupon-limits/${id}`, data)
}

export const deleteCouponLimitConfig = (id: number) => {
  return request.delete<void>(`/marketing/coupon-limits/${id}`)
}