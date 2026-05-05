import request from '@/utils/request'

/**
 * 获取用户可用优惠券列表
 * @returns 用户已领取的可用优惠券列表（status=unused且在有效期内）
 */
export const getUserAvailableCoupons = () => {
  return request.get('/api/marketing/user-coupons/user/available')
}

/**
 * 验证优惠券是否可用
 * @param data 验证数据 { couponId, orderAmount }
 * @returns 验证结果 { valid, discountAmount, message }
 */
export const validateCoupon = (data: { couponId: number; orderAmount: number }) => {
  return request.post('/api/marketing/user-coupons/validate', data)
}

/**
 * 应用优惠券到订单
 * @param data 应用数据 { orderId, couponId }
 * @returns 应用结果
 */
export const applyCouponToOrder = (data: { orderId: number; couponId: number }) => {
  return request.post(`/api/marketing/user-coupons/orders/${data.orderId}/coupons/${data.couponId}`)
}

/**
 * 移除订单中的优惠券
 * @param orderId 订单ID
 * @param couponId 优惠券ID
 * @returns 移除结果
 */
export const removeCouponFromOrder = (orderId: number, couponId: number) => {
  return request.delete(`/api/marketing/user-coupons/orders/${orderId}/coupons/${couponId}`)
}

/**
 * 新人券自动发放
 * @param userId 用户ID
 * @returns 发放结果
 */
export const issueNewUserCoupons = (userId: number) => {
  return request.post(`/api/marketing/coupons/new-user/${userId}`)
}

/**
 * 检查领取限制
 * @param templateId 模板ID
 * @param userId 用户ID
 * @returns 检查结果 { canAcquire, message, remaining }
 */
export const checkAcquireLimit = (templateId: number, userId: number) => {
  return request.get(`/api/marketing/coupons/check-limit/${templateId}/${userId}`)
}

/**
 * 获取用户领取记录
 * @returns 用户所有领取的优惠券记录
 */
export const getUserAcquireRecords = () => {
  return request.get('/api/marketing/user-coupons/acquire-records')
}

/**
 * 获取用户新人券
 * @returns 用户的新人券列表
 */
export const getUserNewUserCoupons = () => {
  return request.get('/api/marketing/coupons/new-user-coupons')
}

/**
 * 获取用户领取统计
 * @returns 用户的领取统计 { totalAcquired, weeklyAcquired, dailyAcquired }
 */
export const getUserAcquireStats = () => {
  return request.get('/api/marketing/user-coupons/acquire-stats')
}