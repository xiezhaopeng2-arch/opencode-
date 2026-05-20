import { prisma } from '../utils/prisma';
import { PaymentStatus } from '@prisma/client';
import { OrderStatus } from './stateMachine/orderStatusEnums';

export const cardPayService = {
  /**
   * 验证卡券支付——检查卡券和订单状态，返回可支付信息
   */
  async verifyCardPayment(userId: number, orderId: number, cardId: number) {
    // 1. 检查订单
    const order = await prisma.order.findFirst({
      where: { id: orderId, userId },
    });
    if (!order) throw new Error('订单不存在');
    if (order.paymentStatus !== 'PENDING') throw new Error('订单状态不允许支付');

    // 2. 检查卡券
    const card = await prisma.card.findFirst({
      where: { id: cardId, userId },
    });
    if (!card) throw new Error('卡券不存在或不属于当前用户');
    if (card.status !== 'active') throw new Error(`卡券状态异常：${card.status}`);
    if (card.expiryDate && new Date(card.expiryDate) < new Date()) throw new Error('卡券已过期');

    const balance = Number(card.balance);
    if (balance <= 0) throw new Error('卡券余额不足');

    // 3. 计算可支付金额
    const orderAmount = Number(order.finalAmount);
    const availableAmount = Math.min(balance, orderAmount);
    const needOtherPayment = balance < orderAmount;
    const otherAmount = needOtherPayment ? orderAmount - balance : 0;

    return {
      valid: true,
      message: needOtherPayment
        ? `卡券余额${balance}元，还需支付${otherAmount.toFixed(2)}元`
        : `卡券余额充足，可全额支付${orderAmount.toFixed(2)}元`,
      cardBalance: balance,
      orderAmount,
      availableAmount,
      needOtherPayment,
      otherAmount,
      card: {
        id: card.id,
        cardNo: card.cardNo,
        balance,
      },
    };
  },

  /**
   * 执行卡券支付——从卡券扣除金额，更新订单状态
   */
  async executeCardPayment(userId: number, orderId: number, cardId: number, useAmount?: number) {
    // 使用事务保证数据一致性
    return prisma.$transaction(async (tx) => {
      // 1. 检查订单
      const order = await tx.order.findFirst({
        where: { id: orderId, userId },
      });
      if (!order) throw new Error('订单不存在');
      if (order.paymentStatus !== 'PENDING') throw new Error('订单状态不允许支付');

      // 2. 检查并锁定卡券
      const card = await tx.card.findFirst({
        where: { id: cardId, userId },
      });
      if (!card) throw new Error('卡券不存在或不属于当前用户');
      if (card.status !== 'active') throw new Error(`卡券状态异常：${card.status}`);
      if (card.expiryDate && new Date(card.expiryDate) < new Date()) throw new Error('卡券已过期');

      const balance = Number(card.balance);
      if (balance <= 0) throw new Error('卡券余额不足');

      const orderAmount = Number(order.finalAmount);

      // 实际扣除金额：如果未指定则自动取卡券余额与订单金额的较小值
      const deductAmount = useAmount !== undefined
        ? Math.min(useAmount, balance, orderAmount)
        : Math.min(balance, orderAmount);

      if (deductAmount <= 0) throw new Error('支付金额无效');

      const newBalance = balance - deductAmount;

      // 3. 更新卡券余额
      await tx.card.update({
        where: { id: cardId },
        data: {
          balance: newBalance,
          lastUsedAt: new Date(),
        },
      });

      // 4. 创建交易记录
      await tx.cardTransaction.create({
        data: {
          cardId,
          type: 'use',
          amount: deductAmount,
          balanceAfter: newBalance,
          orderId,
          description: `订单${order.orderNo} 卡券支付`,
        },
      });

      // 5. 判断是否全额支付
      const remainingAmount = orderAmount - deductAmount;

      if (remainingAmount <= 0.01) {
        // 卡券全额支付 → 标记支付成功
        await tx.order.update({
          where: { id: orderId },
          data: {
            cardId,
            cardAmount: deductAmount,
            otherAmount: 0,
            paymentStatus: PaymentStatus.SUCCESS,
            status: OrderStatus.PENDING_SHIP, // 待发货
            payTime: new Date(),
            payType: 3, // 3 = 卡券支付
          },
        });
      } else {
        // 部分支付 → 记录卡券抵扣，剩余待其他方式支付
        await tx.order.update({
          where: { id: orderId },
          data: {
            cardId,
            cardAmount: deductAmount,
            otherAmount: remainingAmount,
            finalAmount: remainingAmount, // 更新实付金额为剩余部分
          },
        });
      }

      return {
        success: true,
        cardId,
        deductAmount,
        newBalance,
        remainingAmount: remainingAmount > 0.01 ? remainingAmount : 0,
        isFullPayment: remainingAmount <= 0.01,
        message: remainingAmount <= 0.01
          ? '卡券支付成功，订单已支付'
          : `卡券已抵扣${deductAmount.toFixed(2)}元，还需支付${remainingAmount.toFixed(2)}元`,
      };
    });
  },
};
