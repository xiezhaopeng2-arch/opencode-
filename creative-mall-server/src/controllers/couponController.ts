import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { validationResult } from 'express-validator';
import { generateCouponCode } from '../utils/couponUtils';
import { NewUserCouponService } from '../services/newUserCouponService';
import { CouponLimitService } from '../services/couponLimitService';

const prisma = new PrismaClient();

// 获取用户可用优惠券列表
export const getUserAvailableCoupons = async (req: Request, res: Response) => {
  try {
    const userId = parseInt(req.params.userId);
    
     // 验证用户ID
     if (isNaN(userId)) {
       return res.status(400).json({ success: false, message: '无效的用户ID', errorCode: 'INVALID_USER_ID' });
     }

     const now = new Date();
     
     // 获取用户可用优惠券列表（包含使用次数限制检查）
     const availableCoupons = await prisma.userCoupon.findMany({
       where: {
         userId,
         status: 'unused',
         coupon: {
           status: 'active',
           startTime: { lte: now },
           endTime: { gte: now },
           // 注意：Prisma无法直接在where条件中比较两个字段
           // 使用次数限制将在验证接口中进行检查
         }
       },
       include: {
         coupon: true
       }
     });

    // 格式化返回数据
    const formattedCoupons = availableCoupons.map(uc => ({
      id: uc.id,
      couponId: uc.couponId,
      code: uc.coupon.code,
      name: uc.coupon.name,
      discountType: uc.coupon.discountType,
      discountValue: uc.coupon.discountValue,
      minAmount: uc.coupon.minAmount,
      startTime: uc.coupon.startTime,
      endTime: uc.coupon.endTime,
      acquiredTime: uc.acquiredTime
    }));

    res.json({
      success: true,
      data: formattedCoupons
    });
  } catch (error) {
    console.error('获取用户可用优惠券失败:', error);
    res.status(500).json({ success: false, message: '服务器内部错误' });
  }
};

// 验证优惠券是否可用
export const validateCoupon = async (req: Request, res: Response) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: '参数验证失败', errors: errors.array() });
    }

    const { userId, couponId, orderAmount } = req.body;
    
    // 验证参数
    if (!userId || !couponId || orderAmount === undefined) {
      return res.status(400).json({ success: false, message: '缺少必要参数' });
    }

    const now = new Date();
    
    // 查询用户优惠券
     const userCoupon = await prisma.userCoupon.findFirst({
       where: {
         couponId: parseInt(couponId), // 修正：使用couponId而非id
         userId: parseInt(userId),
         status: 'unused'
       },
       include: {
         coupon: true
       }
     });

    if (!userCoupon) {
      return res.json({
        success: false,
        valid: false,
        message: '优惠券不存在或不可用'
      });
    }

    const coupon = userCoupon.coupon;
    
    // 检查优惠券状态
    if (coupon.status !== 'active') {
      return res.json({
        success: false,
        valid: false,
        message: '优惠券已被禁用'
      });
    }

    // 检查有效期
    if (now < coupon.startTime || now > coupon.endTime) {
      return res.json({
        success: false,
        valid: false,
        message: '优惠券已过期或尚未生效'
      });
    }

     // 检查最低消费额
     if (orderAmount < coupon.minAmount) {
       return res.json({
         success: false,
         valid: false,
         message: `订单金额不满足最低消费额￥${coupon.minAmount}`
       });
     }
     
     // 检查使用次数限制
     if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) {
       return res.json({
         success: false,
         valid: false,
         message: '优惠券已达到使用上限'
       });
     }

    // 计算折扣金额
    let discountAmount = 0;
    if (coupon.discountType === 'fixed') {
      discountAmount = Math.min(coupon.discountValue, orderAmount); // 固定金额不超过订单金额
    } else if (coupon.discountType === 'percentage') {
      discountAmount = orderAmount * (coupon.discountValue / 100);
    }

     res.json({
       success: true,
       valid: true,
       discountAmount,
       message: '优惠券验证通过'
     });
   } catch (error) {
     console.error('验证优惠券失败:', error);
     res.status(500).json({ success: false, message: '服务器内部错误', errorCode: 'INTERNAL_ERROR' });
   }
};

// 应用优惠券到订单
export const applyCouponToOrder = async (req: Request, res: Response) => {
   try {
     const errors = validationResult(req);
     if (!errors.isEmpty()) {
       return res.status(400).json({ success: false, message: '参数验证失败', errorCode: 'VALIDATION_ERROR', errors: errors.array() });
     }

    const { orderId, couponId } = req.params;
    const userId = req.body.userId; // 从认证中获取用户ID，这里简化处理
    
    if (!orderId || !couponId || !userId) {
      return res.status(400).json({ success: false, message: '缺少必要参数' });
    }

    // 使用事务确保数据一致性
    const result = await prisma.$transaction(async (tx) => {
      // 查询订单
      const order = await tx.order.findUnique({
        where: { id: parseInt(orderId) },
        include: { items: true }
      });

      if (!order) {
        throw new Error('订单不存在');
      }

      // 验证订单所属用户
      if (order.userId !== parseInt(userId)) {
        throw new Error('无权限操作此订单');
      }

      // 检查订单状态（只能对待支付的订单使用优惠券）
      if (order.status !== 1) { // 1待支付
        throw new Error('只能对待支付的订单使用优惠券');
      }

       // 查询用户优惠券
       const userCoupon = await tx.userCoupon.findFirst({
         where: {
           couponId: parseInt(couponId), // 修正：使用couponId而非id
           userId: parseInt(userId),
           status: 'unused'
         },
         include: {
           coupon: true
         }
       });

      if (!userCoupon) {
        throw new Error('优惠券不存在或不可用');
      }

      const coupon = userCoupon.coupon;
      
       // 验证优惠券有效性（重复验证以确保安全）
       const now = new Date();
       if (coupon.status !== 'active' || 
           now < coupon.startTime || 
           now > coupon.endTime ||
           order.totalAmount < coupon.minAmount ||
           coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) {
         throw new Error('优惠券无效或不符合使用条件');
       }

      // 计算折扣金额
      let discountAmount = 0;
      if (coupon.discountType === 'fixed') {
        discountAmount = Math.min(coupon.discountValue, order.totalAmount);
      } else if (coupon.discountType === 'percentage') {
        discountAmount = order.totalAmount * (coupon.discountValue / 100);
      }

      // 更新订单
      const updatedOrder = await tx.order.update({
        where: { id: parseInt(orderId) },
        data: {
          couponId: coupon.id,
          discountAmount,
          originalAmount: order.totalAmount,
          finalAmount: order.totalAmount - discountAmount
        }
      });

      // 更新用户优惠券状态
      await tx.userCoupon.update({
        where: { id: userCoupon.id },
        data: {
          status: 'used',
          usedTime: new Date(),
          orderId: parseInt(orderId)
        }
      });

      // 更新优惠券使用次数
      await tx.coupon.update({
        where: { id: coupon.id },
        data: {
          usedCount: { increment: 1 }
        }
      });

      return {
        order: updatedOrder,
        userCouponId: userCoupon.id
      };
    });

     res.json({
       success: true,
       data: {
         order: result.order,
         message: '优惠券应用成功'
       }
     });
   } catch (error: any) {
     console.error('应用优惠券失败:', error);
     res.status(400).json({ 
       success: false, 
       message: error.message || '应用优惠券失败',
       errorCode: 'APPLY_COUPON_FAILED'
     });
   }
};

// 移除已应用的优惠券
export const removeCouponFromOrder = async (req: Request, res: Response) => {
  try {
     const { orderId } = req.params;
     const userId = req.body.userId; // 从认证中获取用户ID
     
     if (!orderId || !userId) {
       return res.status(400).json({ success: false, message: '缺少必要参数', errorCode: 'MISSING_PARAMETERS' });
     }

    // 使用事务确保数据一致性
    const result = await prisma.$transaction(async (tx) => {
      // 查询订单
      const order = await tx.order.findUnique({
        where: { id: parseInt(orderId) }
      });

      if (!order) {
        throw new Error('订单不存在');
      }

      // 验证订单所属用户
      if (order.userId !== parseInt(userId)) {
        throw new Error('无权限操作此订单');
      }

      // 检查订单状态（只能对待支付的订单移除优惠券）
      if (order.status !== 1) { // 1待支付
        throw new Error('只能对待支付的订单移除优惠券');
      }

      // 检查订单是否有优惠券
      if (!order.couponId) {
        throw new Error('订单未使用优惠券');
      }

      // 查询对应的用户优惠券记录
      const userCoupon = await tx.userCoupon.findFirst({
        where: {
          orderId: parseInt(orderId),
          status: 'used'
        }
      });

      if (!userCoupon) {
        throw new Error('未找到对应的优惠券使用记录');
      }

      // 更新订单，移除优惠券信息
      const updatedOrder = await tx.order.update({
        where: { id: parseInt(orderId) },
        data: {
          couponId: null,
          discountAmount: 0,
          originalAmount: order.totalAmount, // 恢复原始金额
          finalAmount: order.totalAmount
        }
      });

      // 更新用户优惠券状态为未使用
      await tx.userCoupon.update({
        where: { id: userCoupon.id },
        data: {
          status: 'unused',
          usedTime: null,
          orderId: null
        }
      });

      // 更新优惠券使用次数（减少）
      await tx.coupon.update({
        where: { id: order.couponId },
        data: {
          usedCount: { decrement: 1 }
        }
      });

      return updatedOrder;
    });

     res.json({
       success: true,
       data: {
         order: result,
         message: '优惠券移除成功'
       }
     });
   } catch (error: any) {
     console.error('移除优惠券失败:', error);
     res.status(400).json({ 
       success: false, 
       message: error.message || '移除优惠券失败',
       errorCode: 'REMOVE_COUPON_FAILED'
     });
   }
};

// 管理员优惠券管理接口

// 创建优惠券
export const createCoupon = async (req: Request, res: Response) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false, 
        message: '参数验证失败',
        errors: errors.array()
      });
    }

    const {
      name,
      discountType,
      discountValue,
      minAmount,
      usageLimit,
      startTime,
      endTime,
      status,
      pointsRequired = 0,
      isExchangeable = false,
      exchangeLimit = 0
    } = req.body;

    // 生成优惠券码
    const code = `CPN${Date.now()}${Math.random().toString(36).substr(2, 6).toUpperCase()}`;

    const coupon = await prisma.coupon.create({
      data: {
        code,
        name,
        discountType,
        discountValue,
        minAmount,
        usageLimit,
        startTime: new Date(startTime),
        endTime: new Date(endTime),
        status: status === 1 ? 'active' : 'inactive',
        pointsRequired,
        isExchangeable,
        exchangeLimit,
        usedCount: 0,
        exchangedCount: 0,
      },
    });

    res.json({
      success: true,
      data: coupon,
      message: '优惠券创建成功'
    });
  } catch (error: any) {
    console.error('创建优惠券失败:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message || '创建优惠券失败',
      errorCode: 'CREATE_COUPON_FAILED'
    });
  }
};

// 更新优惠券
export const updateCoupon = async (req: Request, res: Response) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false, 
        message: '参数验证失败',
        errors: errors.array()
      });
    }

    const { id } = req.params;
    const {
      name,
      discountType,
      discountValue,
      minAmount,
      usageLimit,
      startTime,
      endTime,
      status,
      pointsRequired,
      isExchangeable,
      exchangeLimit
    } = req.body;

    // 检查优惠券是否存在
    const existingCoupon = await prisma.coupon.findUnique({
      where: { id: parseInt(id) }
    });

    if (!existingCoupon) {
      return res.status(404).json({ 
        success: false, 
        message: '优惠券不存在',
        errorCode: 'COUPON_NOT_FOUND'
      });
    }

    const coupon = await prisma.coupon.update({
      where: { id: parseInt(id) },
      data: {
        name,
        discountType,
        discountValue,
        minAmount,
        usageLimit,
        startTime: new Date(startTime),
        endTime: new Date(endTime),
        status: status === 1 ? 'active' : 'inactive',
        pointsRequired,
        isExchangeable,
        exchangeLimit,
      },
    });

    res.json({
      success: true,
      data: coupon,
      message: '优惠券更新成功'
    });
  } catch (error: any) {
    console.error('更新优惠券失败:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message || '更新优惠券失败',
      errorCode: 'UPDATE_COUPON_FAILED'
    });
  }
};

// 删除优惠券
export const deleteCoupon = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // 检查优惠券是否存在
    const existingCoupon = await prisma.coupon.findUnique({
      where: { id: parseInt(id) }
    });

    if (!existingCoupon) {
      return res.status(404).json({ 
        success: false, 
        message: '优惠券不存在',
        errorCode: 'COUPON_NOT_FOUND'
      });
    }

    // 检查是否有用户已使用该优惠券
    const userCouponsCount = await prisma.userCoupon.count({
      where: { couponId: parseInt(id) }
    });

    if (userCouponsCount > 0) {
      return res.status(400).json({ 
        success: false, 
        message: '该优惠券已有用户使用，无法删除',
        errorCode: 'COUPON_IN_USE'
      });
    }

    await prisma.coupon.delete({
      where: { id: parseInt(id) }
    });

    res.json({
      success: true,
      message: '优惠券删除成功'
    });
  } catch (error: any) {
    console.error('删除优惠券失败:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message || '删除优惠券失败',
      errorCode: 'DELETE_COUPON_FAILED'
    });
  }
};

// 获取优惠券列表（管理后台）
export const getCouponList = async (req: Request, res: Response) => {
  try {
    const { page = 1, pageSize = 10, status, isExchangeable } = req.query;

    const where: any = {};
    
    if (status) {
      where.status = status === '1' ? 'active' : 'inactive';
    }
    
    if (isExchangeable !== undefined) {
      where.isExchangeable = isExchangeable === 'true';
    }

    const [list, total] = await Promise.all([
      prisma.coupon.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (parseInt(page as string) - 1) * parseInt(pageSize as string),
        take: parseInt(pageSize as string),
      }),
      prisma.coupon.count({ where }),
    ]);

    res.json({
      success: true,
      data: {
        list,
        pagination: {
          page: parseInt(page as string),
          pageSize: parseInt(pageSize as string),
          total,
          totalPages: Math.ceil(total / parseInt(pageSize as string)),
        },
      },
    });
  } catch (error: any) {
    console.error('获取优惠券列表失败:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message || '获取优惠券列表失败',
      errorCode: 'GET_COUPON_LIST_FAILED'
    });
  }
};

// 新增：新人券自动发放接口
export const issueNewUserCoupons = async (req: Request, res: Response) => {
  try {
    const userId = parseInt(req.params.userId);
    
    // 验证用户ID
    if (isNaN(userId)) {
      return res.status(400).json({ 
        success: false, 
        message: '无效的用户ID', 
        errorCode: 'INVALID_USER_ID' 
      });
    }

    // 检查用户是否存在
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: '用户不存在', 
        errorCode: 'USER_NOT_FOUND' 
      });
    }

    const newUserCouponService = new NewUserCouponService();
    const result = await newUserCouponService.issueNewUserCoupons(userId);

    res.json({
      success: true,
      message: result.message,
      data: result.coupons
    });
  } catch (error: any) {
    console.error('新人券发放失败:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message || '新人券发放失败',
      errorCode: 'ISSUE_NEW_USER_COUPON_FAILED'
    });
  }
};

// 新增：检查领取限制接口
export const checkAcquireLimit = async (req: Request, res: Response) => {
  try {
    const templateId = parseInt(req.params.templateId);
    const userId = parseInt(req.params.userId);
    
    // 验证参数
    if (isNaN(templateId) || isNaN(userId)) {
      return res.status(400).json({ 
        success: false, 
        message: '无效的参数', 
        errorCode: 'INVALID_PARAMS' 
      });
    }

    const couponLimitService = new CouponLimitService();
    const result = await couponLimitService.checkAcquireLimit(userId, templateId);

    res.json({
      success: true,
      data: result
    });
  } catch (error: any) {
    console.error('检查领取限制失败:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message || '检查领取限制失败',
      errorCode: 'CHECK_LIMIT_FAILED'
    });
  }
};

// 新增：获取用户领取记录接口
export const getUserAcquireRecords = async (req: Request, res: Response) => {
  try {
    const userId = parseInt(req.params.userId);
    
    // 验证用户ID
    if (isNaN(userId)) {
      return res.status(400).json({ 
        success: false, 
        message: '无效的用户ID', 
        errorCode: 'INVALID_USER_ID' 
      });
    }

    const userCoupons = await prisma.userCoupon.findMany({
      where: { userId },
      include: {
        coupon: true,
        template: true
      },
      orderBy: {
        acquiredTime: 'desc'
      }
    });

    const records = userCoupons.map(uc => ({
      id: uc.id,
      couponId: uc.couponId,
      code: uc.coupon.code,
      name: uc.coupon.name,
      discountType: uc.coupon.discountType,
      discountValue: uc.coupon.discountValue,
      minAmount: uc.coupon.minAmount,
      startTime: uc.coupon.startTime,
      endTime: uc.coupon.endTime,
      status: uc.status,
      acquiredTime: uc.acquiredTime,
      usedTime: uc.usedTime,
      isNewUserCoupon: uc.template?.isNewUserCoupon || false,
      templateName: uc.template?.name
    }));

    res.json({
      success: true,
      data: records
    });
  } catch (error: any) {
    console.error('获取领取记录失败:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message || '获取领取记录失败',
      errorCode: 'GET_ACQUIRE_RECORDS_FAILED'
    });
  }
};

// 新增：获取用户新人券接口
export const getUserNewUserCoupons = async (req: Request, res: Response) => {
  try {
    const userId = parseInt(req.params.userId);
    
    // 验证用户ID
    if (isNaN(userId)) {
      return res.status(400).json({ 
        success: false, 
        message: '无效的用户ID', 
        errorCode: 'INVALID_USER_ID' 
      });
    }

    const newUserCouponService = new NewUserCouponService();
    const coupons = await newUserCouponService.getUserNewUserCoupons(userId);

    res.json({
      success: true,
      data: coupons
    });
  } catch (error: any) {
    console.error('获取新人券失败:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message || '获取新人券失败',
      errorCode: 'GET_NEW_USER_COUPONS_FAILED'
    });
  }
};

// 新增：获取用户领取统计接口
export const getUserAcquireStats = async (req: Request, res: Response) => {
  try {
    const userId = parseInt(req.params.userId);
    const templateId = req.params.templateId ? parseInt(req.params.templateId) : undefined;
    
    // 验证用户ID
    if (isNaN(userId)) {
      return res.status(400).json({ 
        success: false, 
        message: '无效的用户ID', 
        errorCode: 'INVALID_USER_ID' 
      });
    }

    const couponLimitService = new CouponLimitService();
    const stats = await couponLimitService.getUserAcquireStats(userId, templateId);

    res.json({
      success: true,
      data: stats
    });
  } catch (error: any) {
    console.error('获取领取统计失败:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message || '获取领取统计失败',
      errorCode: 'GET_ACQUIRE_STATS_FAILED'
    });
  }
};