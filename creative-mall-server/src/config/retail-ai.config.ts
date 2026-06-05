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
    model: 'deepseek-chat',  // chat 支持 json_object, flash 不支持
    timeoutMs: 12000,
    maxRetries: 5,
    retryDelays: [1000, 2000, 4000, 8000, 16000],
    maxTokenChars: 8000,
  },

  analysis: {
    defaultDays: 30,
    basketSampleLimit: 5000,
    abcThreshold: { a: 0.3, b: 0.7 },
    refundAlertMinCount: 3,
    starProductsLimit: 5,        // 明星单品 Top-N（Q7）
    slowMovingProductsLimit: 5,  // 滞销品 Bottom-N（Q7）
    manualDiscountAliases: [     // 手工折扣同义词列表（Q8）
      '手工折扣', '手工折让', '手工折扣价', '手动折扣', '手动折让'
    ],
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