import request from '@/utils/request'

/**
 * 获取用户可用优惠券列表
 * @param userId 用户ID
 * @returns 优惠券列表
 */
export const getUserAvailableCoupons = (userId: number) => {
  return request.get(`/api/coupons/user/${userId}/available`)
}

/**
 * 验证优惠券是否可用
 * @param data 验证数据 { userId, couponId, orderAmount }
 * @returns 验证结果
 */
export const validateCoupon = (data: { userId: number; couponId: number; orderAmount: number }) => {
  return request.post('/api/coupons/validate', data)
}

/**
 * 应用优惠券到订单
 * @param data 应用数据 { orderId, couponId, userId }
 * @returns 应用结果
 */
export const applyCouponToOrder = (data: { orderId: number; couponId: number; userId: number }) => {
  return request.post(`/api/orders/${data.orderId}/coupons/${data.couponId}`, { userId: data.userId })
}

/**
 * 移除订单中的优惠券
 * @param data 移除数据 { orderId, couponId, userId }
 * @returns 移除结果
 */
export const removeCouponFromOrder = (data: { orderId: number; couponId: number; userId: number }) => {
  return request.delete(`/api/orders/${data.orderId}/coupons/${data.couponId}`, { data: { userId: data.userId } })
}

/**
 * 新人券自动发放
 * @param userId 用户ID
 * @returns 发放结果
 */
export const issueNewUserCoupons = (userId: number) => {
  return request.post(`/api/coupons/new-user/${userId}`)
}

/**
 * 检查领取限制
 * @param templateId 模板ID
 * @param userId 用户ID
 * @returns 检查结果
 */
export const checkAcquireLimit = (templateId: number, userId: number) => {
  return request.get(`/api/coupons/check-limit/${templateId}/${userId}`)
}

/**
 * 获取用户领取记录
 * @param userId 用户ID
 * @returns 领取记录列表
 */
export const getUserAcquireRecords = (userId: number) => {
  return request.get(`/api/coupons/acquire-records/${userId}`)
}

/**
 * 获取用户新人券
 * @param userId 用户ID
 * @returns 新人券列表
 */
export const getUserNewUserCoupons = (userId: number) => {
  return request.get(`/api/coupons/new-user-coupons/${userId}`)
}

/**
 * 获取用户领取统计
 * @param userId 用户ID
 * @param templateId 模板ID（可选）
 * @returns 领取统计
 */
export const getUserAcquireStats = (userId: number, templateId?: number) => {
  const url = templateId 
    ? `/api/coupons/acquire-stats/${userId}?templateId=${templateId}`
    : `/api/coupons/acquire-stats/${userId}`
  return request.get(url)
}