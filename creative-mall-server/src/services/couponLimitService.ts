import { Prisma } from '@prisma/client';
import { prisma } from '../utils/prisma';

/**
 * 优惠券领取限制服务
 * 负责检查用户领取优惠券的限制
 */
export class CouponLimitService {
  /**
   * 检查用户是否还能领取优惠券
   * @param userId 用户ID
   * @param templateId 优惠券模板ID
   * @returns 检查结果
   */
  async checkAcquireLimit(userId: number, templateId: number) {
    try {
      const template = await prisma.couponTemplate.findUnique({
        where: { id: templateId },
        include: { limitConfig: true }
      });

      if (!template) {
        return {
          canAcquire: false,
          message: '优惠券模板不存在',
          remaining: 0
        };
      }

      // 检查优惠券是否有效
      const now = new Date();
      if (template.status !== 'active') {
        return {
          canAcquire: false,
          message: '优惠券已失效',
          remaining: 0
        };
      }

      if (template.startTime > now) {
        return {
          canAcquire: false,
          message: '优惠券尚未开始',
          remaining: 0
        };
      }

      if (template.endTime < now) {
        return {
          canAcquire: false,
          message: '优惠券已过期',
          remaining: 0
        };
      }

      // 检查总发放数量
      if (template.totalCount > 0 && template.usedCount >= template.totalCount) {
        return {
          canAcquire: false,
          message: '优惠券已被领完',
          remaining: 0
        };
      }

      // 检查总领取限制
      if (template.totalLimit > 0) {
        const totalAcquired = await prisma.userCoupon.count({
          where: { templateId }
        });

        if (totalAcquired >= template.totalLimit) {
          return {
            canAcquire: false,
            message: '优惠券已被领完',
            remaining: 0
          };
        }
      }

      // 检查每周限制
      if (template.weeklyLimit > 0) {
        const currentWeek = this.getCurrentWeek();
        const weeklyAcquired = await prisma.userCoupon.count({
          where: {
            userId,
            templateId,
            acquiredWeek: currentWeek
          }
        });

        if (weeklyAcquired >= template.weeklyLimit) {
          return {
            canAcquire: false,
            message: `本周已领取${template.weeklyLimit}张该优惠券`,
            remaining: 0,
            resetTime: this.getNextWeekResetTime()
          };
        }
      }

      // 检查每日限制
      if (template.dailyLimit > 0) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        const dailyAcquired = await prisma.userCoupon.count({
          where: {
            userId,
            templateId,
            acquiredDay: {
              gte: today,
              lt: tomorrow
            }
          }
        });

        if (dailyAcquired >= template.dailyLimit) {
          return {
            canAcquire: false,
            message: `今日已领取${template.dailyLimit}张该优惠券`,
            remaining: 0,
            resetTime: tomorrow
          };
        }
      }

      // 检查用户是否已领取（针对新人券等特殊券）
      if (template.isNewUserCoupon) {
        const existingCoupon = await prisma.userCoupon.findFirst({
          where: {
            userId,
            templateId,
            status: { in: ['unused', 'used'] }
          }
        });

        if (existingCoupon) {
          return {
            canAcquire: false,
            message: '您已领取过该新人券',
            remaining: 0
          };
        }
      }

      // 计算剩余可领取数量
      let remaining = Infinity;
      
      if (template.weeklyLimit > 0) {
        const currentWeek = this.getCurrentWeek();
        const weeklyAcquired = await prisma.userCoupon.count({
          where: {
            userId,
            templateId,
            acquiredWeek: currentWeek
          }
        });
        remaining = Math.min(remaining, template.weeklyLimit - weeklyAcquired);
      }

      if (template.dailyLimit > 0) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        const dailyAcquired = await prisma.userCoupon.count({
          where: {
            userId,
            templateId,
            acquiredDay: {
              gte: today,
              lt: tomorrow
            }
          }
        });
        remaining = Math.min(remaining, template.dailyLimit - dailyAcquired);
      }

      if (template.totalLimit > 0) {
        const totalAcquired = await prisma.userCoupon.count({
          where: { templateId }
        });
        remaining = Math.min(remaining, template.totalLimit - totalAcquired);
      }

      if (template.totalCount > 0) {
        remaining = Math.min(remaining, template.totalCount - template.usedCount);
      }

      return {
        canAcquire: true,
        message: '可以领取',
        remaining: remaining === Infinity ? -1 : remaining // -1表示无限制
      };
    } catch (error) {
      console.error('检查领取限制失败:', error);
      throw new Error('检查领取限制失败');
    }
  }

  /**
   * 获取当前周数
   * @returns 当前周数
   */
  private getCurrentWeek(): number {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 1);
    const diff = now.getTime() - start.getTime();
    const oneWeek = 1000 * 60 * 60 * 24 * 7;
    return Math.floor(diff / oneWeek);
  }

  /**
   * 获取下周重置时间
   * @returns 下周重置时间
   */
  private getNextWeekResetTime(): Date {
    const now = new Date();
    const daysUntilMonday = (8 - now.getDay()) % 7;
    const nextMonday = new Date(now);
    nextMonday.setDate(now.getDate() + daysUntilMonday);
    nextMonday.setHours(0, 0, 0, 0);
    return nextMonday;
  }

  /**
   * 获取用户的领取统计
   * @param userId 用户ID
   * @param templateId 模板ID（可选）
   * @returns 领取统计
   */
  async getUserAcquireStats(userId: number, templateId?: number) {
    const where: Prisma.UserCouponWhereInput = { userId };
    if (templateId) {
      where.templateId = templateId;
    }

    const totalAcquired = await prisma.userCoupon.count({
      where
    });

    const currentWeek = this.getCurrentWeek();
    const weeklyAcquired = await prisma.userCoupon.count({
      where: {
        ...where,
        acquiredWeek: currentWeek
      }
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const dailyAcquired = await prisma.userCoupon.count({
      where: {
        ...where,
        acquiredDay: {
          gte: today,
          lt: tomorrow
        }
      }
    });

    return {
      totalAcquired,
      weeklyAcquired,
      dailyAcquired,
      currentWeek,
      today: today.toISOString().split('T')[0]
    };
  }

  /**
   * 获取优惠券的领取限制配置
   * @param templateId 模板ID
   * @returns 限制配置
   */
  async getLimitConfig(templateId: number) {
    const template = await prisma.couponTemplate.findUnique({
      where: { id: templateId },
      include: { limitConfig: true }
    });

    if (!template) {
      return null;
    }

    return {
      templateId: template.id,
      templateName: template.name,
      isNewUserCoupon: template.isNewUserCoupon,
      weeklyLimit: template.weeklyLimit,
      dailyLimit: template.dailyLimit,
      totalLimit: template.totalLimit,
      totalCount: template.totalCount,
      usedCount: template.usedCount,
      limitConfig: template.limitConfig
    };
  }
}