import { formatDate, formatPrice, formatNumber } from '@/utils/format'

/**
 * 格式化日期
 */
export function useDateFormat(date: string | Date, format = 'YYYY-MM-DD HH:mm:ss') {
  return formatDate(date, format)
}

/**
 * 格式化价格
 */
export function usePriceFormat(price: number | string) {
  return formatPrice(price)
}

/**
 * 格式化数字（千分位）
 */
export function useNumberFormat(num: number) {
  return formatNumber(num)
}
