import { describe, it, expect, jest, beforeEach } from '@jest/globals'
import { calculateElasticity, fuseElasticity, computeAlpha } from '../src/simulation/services/elasticityCalculatorService'

describe('ElasticityCalculator - 纯函数单元测试', () => {
  describe('calculateElasticity', () => {
    it('价格下降时销量上升，弹性系数为负', () => {
      const event = {
        productId: 1,
        productName: '测试商品',
        categoryName: '文创零售',
        oldPrice: 100,
        newPrice: 80,
        beforeQty: 50,
        afterQty: 75,
        beforeRevenue: 5000,
        afterRevenue: 6000,
      }
      const elasticity = calculateElasticity(event)
      expect(elasticity).toBeLessThan(0)
    })

    it('价格上升时销量下降，弹性系数为负', () => {
      const event = {
        productId: 2,
        productName: '测试商品',
        categoryName: '文创零售',
        oldPrice: 50,
        newPrice: 60,
        beforeQty: 100,
        afterQty: 80,
        beforeRevenue: 5000,
        afterRevenue: 4800,
      }
      const elasticity = calculateElasticity(event)
      expect(elasticity).toBeLessThan(0)
    })

    it('价格不变时弹性为0', () => {
      const event = {
        productId: 3,
        productName: '测试商品',
        categoryName: '非遗类',
        oldPrice: 100,
        newPrice: 100,
        beforeQty: 50,
        afterQty: 55,
        beforeRevenue: 5000,
        afterRevenue: 5500,
      }
      const elasticity = calculateElasticity(event)
      expect(elasticity).toBe(0)
    })

    it('极端价格变化应返回有效数值', () => {
      const event = {
        productId: 4,
        productName: '测试商品',
        categoryName: '数字藏品',
        oldPrice: 10,
        newPrice: 1,
        beforeQty: 10,
        afterQty: 200,
        beforeRevenue: 100,
        afterRevenue: 200,
      }
      const elasticity = calculateElasticity(event)
      expect(Number.isFinite(elasticity)).toBe(true)
    })
  })

  describe('fuseElasticity', () => {
    it('alpha=0.6时计算值占60%权重', () => {
      const result = fuseElasticity(-2.0, -1.5, 0.6)
      expect(result).toBeCloseTo(-1.8)
    })

    it('alpha=0.3时默认值占70%权重', () => {
      const result = fuseElasticity(-2.0, -1.5, 0.3)
      expect(result).toBeCloseTo(-1.65)
    })

    it('alpha=1.0时完全使用计算值', () => {
      const result = fuseElasticity(-2.0, -1.5, 1.0)
      expect(result).toBe(-2.0)
    })

    it('alpha=0时完全使用默认值', () => {
      const result = fuseElasticity(-2.0, -1.5, 0)
      expect(result).toBe(-1.5)
    })
  })

  describe('computeAlpha', () => {
    it('样本量<100时返回0.2', () => {
      expect(computeAlpha(50)).toBe(0.2)
      expect(computeAlpha(99)).toBe(0.2)
    })

    it('样本量100-500时返回0.4', () => {
      expect(computeAlpha(100)).toBe(0.4)
      expect(computeAlpha(300)).toBe(0.4)
      expect(computeAlpha(500)).toBe(0.4)
    })

    it('样本量>500时返回0.6', () => {
      expect(computeAlpha(501)).toBe(0.6)
      expect(computeAlpha(1000)).toBe(0.6)
    })
  })
})