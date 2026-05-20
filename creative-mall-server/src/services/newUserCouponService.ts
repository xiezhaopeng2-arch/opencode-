import { CouponTemplate } from '@prisma/client';
import { prisma } from '../utils/prisma';
import { generateCouponCode } from '../utils/couponUtils';

/**
 * 新人券发放服务
 * 负责用户注册后自动发放新人优惠券
 */
export class NewUserCouponService {
  /**
   * 用户注册时调用，发放所有新人券
   * @param userId 用户ID
   * @returns 发放的优惠券信息
   */
  async issueNewUserCoupons(userId: number) {
    try {
      // 1. 查询所有新人券模板
      const newUserTemplates = await prisma.couponTemplate.findMany({
        where: {
          isNewUserCoupon: true,
          status: 'active',
          startTime: { lte: new Date() },
          endTime: { gte: new Date() }
        }
      });

      if (newUserTemplates.length === 0) {
        return {
          success: true,
          message: '没有可用的新人券模板',
          coupons: []
        };
      }

      const issuedCoupons = [];

      // 2. 为每个模板生成优惠券并发放
      for (const template of newUserTemplates) {
        try {
          const coupon = await this.issueCouponToUser(userId, template);
          issuedCoupons.push(coupon);
        } catch (error) {
          console.error(`发放新人券失败，模板ID: ${template.id}`, error);
          // 继续发放其他券，不中断流程
        }
      }

      return {
        success: true,
        message: `成功发放 ${issuedCoupons.length} 张新人券`,
        coupons: issuedCoupons
      };
    } catch (error) {
      console.error('新人券发放失败:', error);
      throw new Error('新人券发放失败');
    }
  }

  /**
   * 发放单个优惠券给用户
   * @param userId 用户ID
   * @param template 优惠券模板
   * @returns 发放的优惠券信息
   */
  private async issueCouponToUser(userId: number, template: CouponTemplate) {
    // 生成唯一优惠券码
    const code = generateCouponCode();

    // 创建优惠券记录
    const coupon = await prisma.coupon.create({
      data: {
        code,
        name: template.name,
        discountType: template.type,
        discountValue: template.value.toNumber(),
        minAmount: template.minAmount.toNumber(),
        startTime: template.startTime,
        endTime: template.endTime,
        usageLimit: 1, // 新人券只能使用一次
        status: 'active',
        // 积分兑换相关字段设置为默认值
        pointsRequired: 0,
        isExchangeable: false,
        exchangeLimit: 0,
        exchangedCount: 0
      }
    });

    // 创建用户优惠券关联
    const userCoupon = await prisma.userCoupon.create({
      data: {
        userId,
        couponId: coupon.id,
        templateId: template.id,
        status: 'unused',
        acquiredWeek: this.getCurrentWeek(),
        acquiredDay: new Date()
      }
    });

    // 更新模板使用数量
    await prisma.couponTemplate.update({
      where: { id: template.id },
      data: { usedCount: { increment: 1 } }
    });

    return {
      couponId: coupon.id,
      code: coupon.code,
      name: coupon.name,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      minAmount: coupon.minAmount,
      startTime: coupon.startTime,
      endTime: coupon.endTime,
      userCouponId: userCoupon.id
    };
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
   * 检查用户是否已领取新人券
   * @param userId 用户ID
   * @param templateId 模板ID
   * @returns 是否已领取
   */
  async hasUserReceivedNewUserCoupon(userId: number, templateId: number): Promise<boolean> {
    const userCoupon = await prisma.userCoupon.findFirst({
      where: {
        userId,
        templateId,
        status: { in: ['unused', 'used'] }
      }
    });

    return !!userCoupon;
  }

  /**
   * 获取用户的所有新人券
   * @param userId 用户ID
   * @returns 新人券列表
   */
  async getUserNewUserCoupons(userId: number) {
    const userCoupons = await prisma.userCoupon.findMany({
      where: {
        userId,
        template: {
          isNewUserCoupon: true
        },
        status: 'unused'
      },
      include: {
        coupon: true,
        template: true
      },
      orderBy: {
        acquiredTime: 'desc'
      }
    });

    return userCoupons.map(uc => ({
      id: uc.id,
      couponId: uc.couponId,
      code: uc.coupon.code,
      name: uc.coupon.name,
      discountType: uc.coupon.discountType,
      discountValue: uc.coupon.discountValue,
      minAmount: uc.coupon.minAmount,
      startTime: uc.coupon.startTime,
      endTime: uc.coupon.endTime,
      acquiredTime: uc.acquiredTime,
      isNewUserCoupon: uc.template?.isNewUserCoupon || false
    }));
  }
}