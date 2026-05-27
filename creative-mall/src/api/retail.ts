// 零售AI决策 API
import { get, post } from './request'

// 获取AI商业诊断
export const getAIDiagnosis = (params?: {
  startDate?: string
  endDate?: string
  forceReload?: boolean
}) => {
  const query = params
    ? Object.entries(params)
        .filter(([, v]) => v !== undefined)
        .map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`)
        .join('&')
    : ''
  return post(`/retail/diagnosis${query ? '?' + query : ''}`)
}

// 获取压缩分析矩阵
export const getRetailMatrix = (params?: { startDate?: string; endDate?: string }) => {
  const query = params
    ? Object.entries(params)
        .filter(([, v]) => v !== undefined)
        .map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`)
        .join('&')
    : ''
  return get(`/retail/matrix${query ? '?' + query : ''}`)
}

// 获取ABC品类矩阵
export const getABCMatrix = () => {
  return get('/retail/abc')
}

// 获取退款预警
export const getRefundAlerts = () => {
  return get('/retail/refunds')
}
