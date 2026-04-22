import { Request, Response } from 'express';
import { validationResult } from 'express-validator';
import { pointService } from '../services/pointService';

// 获取可兑换的优惠券列表
export const getExchangeableCoupons = async (req: Request, res: Response) => {
  try {
    const result = await pointService.getExchangeableCoupons();
    
    res.json({
      code: 0,
      data: result,
    });
  } catch (error) {
    console.error('获取可兑换优惠券列表失败:', error);
    res.status(500).json({ 
      code: 500, 
      message: '服务器内部错误',
      errorCode: 'INTERNAL_ERROR'
    });
  }
};

// 积分兑换优惠券
export const exchangeCoupon = async (req: Request, res: Response) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        code: 400, 
        message: '参数验证失败',
        errors: errors.array()
      });
    }

    const { couponId } = req.body;
    const userId = (req as any).userId; // 从认证中间件获取用户ID

    if (!userId) {
      return res.status(401).json({ 
        code: 401, 
        message: '用户未认证',
        errorCode: 'UNAUTHORIZED'
      });
    }

    const result = await pointService.exchangeCoupon(userId, couponId);

    if (result.success) {
      res.json({
        code: 0,
        data: {
          success: true,
          message: result.message,
          userCouponId: result.userCouponId,
        },
      });
    } else {
      res.json({
        code: 400,
        data: {
          success: false,
          message: result.message,
        },
      });
    }
  } catch (error) {
    console.error('积分兑换优惠券失败:', error);
    res.status(500).json({ 
      code: 500, 
      message: '服务器内部错误',
      errorCode: 'INTERNAL_ERROR'
    });
  }
};

// 获取用户积分兑换记录
export const getExchangeRecords = async (req: Request, res: Response) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        code: 400, 
        message: '参数验证失败',
        errors: errors.array()
      });
    }

    const userId = (req as any).userId; // 从认证中间件获取用户ID
    if (!userId) {
      return res.status(401).json({ 
        code: 401, 
        message: '用户未认证',
        errorCode: 'UNAUTHORIZED'
      });
    }

    const { page = 1, pageSize = 10 } = req.query;
    
    const result = await pointService.getExchangeRecords(userId, {
      page: parseInt(page as string),
      pageSize: parseInt(pageSize as string),
    });

    res.json({
      code: 0,
      data: result,
    });
  } catch (error) {
    console.error('获取积分兑换记录失败:', error);
    res.status(500).json({ 
      code: 500, 
      message: '服务器内部错误',
      errorCode: 'INTERNAL_ERROR'
    });
  }
};