/**
 * 生成优惠券码
 * @param length 优惠券码长度，默认8位
 * @returns 生成的优惠券码
 */
export function generateCouponCode(length: number = 8): string {
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += characters.charAt(Math.floor(Math.random() * characters.length));
  }
  return result;
}

/**
 * 验证优惠券码格式
 * @param code 优惠券码
 * @returns 是否有效
 */
export function isValidCouponCode(code: string): boolean {
  const couponCodeRegex = /^[A-Z0-9]{4,12}$/;
  return couponCodeRegex.test(code);
}