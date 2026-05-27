/**
 * 零售AI商业分析系统配置
 * 统一管理所有零售分析相关的配置常量
 */

export const RETAIL_CONFIG = {
  cache: {
    ttlMs: 1000 * 60 * 60 * 4, // 4小时缓存
    maxSize: 50, // 最大缓存条目数
  },

  deepseek: {
    endpoint: 'https://api.deepseek.com/v1/chat/completions',
    model: 'deepseek-chat',
    timeoutMs: 12000,
    maxRetries: 5,
    retryDelays: [1000, 2000, 4000, 8000, 16000],
    maxTokenChars: 8000,
  },

  analysis: {
    defaultDays: 30, // 默认分析天数
    basketSampleLimit: 5000, // 购物篮采样上限
    abcThreshold: { a: 0.3, b: 0.7 }, // ABC分类阈值
    refundAlertMinCount: 3, // 退货预警最低次数
  },

  elasticity: {
    minSampleForCalc: 5, // 计算弹性系数的最小样本数
    minHistoryForPriceChange: 30, // 价格变动检测的最少历史记录
    priceChangeThreshold: 0.03, // 价格变动阈值（3%）
    defaultElasticity: -1.5, // 默认弹性系数
    sampleQtyThresholds: { low: 100, mid: 500 }, // alpha计算样本量阈值
  },
} as const;

export type RetailConfig = typeof RETAIL_CONFIG;