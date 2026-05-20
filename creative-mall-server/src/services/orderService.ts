import { Prisma } from '@prisma/client';
import { prisma } from '../utils/prisma';
import { OrderStatus, OrderStatusEvent, DEFAULT_TRANSITIONS } from './stateMachine/orderStatusEnums';
import { generateOrderNo } from '../utils/orderNo';

// 订单配置常量
const ORDER_TIMEOUT_MINUTES = 30;
const ORDER_TIMEOUT_MS = ORDER_TIMEOUT_MINUTES * 60 * 1000;


// 使用 orderStatusEnums.ts 中的 OrderStatus 枚举
const STATUS_TEXT: Record<OrderStatus, string> = {
  [OrderStatus.PENDING_PAYMENT]: '待支付',
  [OrderStatus.PENDING_SHIP]: '待发货',
  [OrderStatus.PENDING_RECEIVE]: '待收货',
  [OrderStatus.COMPLETED]: '已完成',
  [OrderStatus.CANCELLED]: '已取消',
  [OrderStatus.REFUNDING]: '退款中',
  [OrderStatus.REFUNDED]: '已退款'
};

function validateStateTransition(
  fromStatus: number,
  event: OrderStatusEvent
): boolean {
  return DEFAULT_TRANSITIONS.some(
    t => t.from === fromStatus && t.event === event
  );
}

function _getStatusFromEvent(event: OrderStatusEvent): OrderStatus | null {
  const mapping: Record<OrderStatusEvent, OrderStatus> = {
    [OrderStatusEvent.PAY]: OrderStatus.PENDING_SHIP,
    [OrderStatusEvent.SHIP]: OrderStatus.PENDING_RECEIVE,
    [OrderStatusEvent.RECEIVE]: OrderStatus.COMPLETED,
    [OrderStatusEvent.CANCEL]: OrderStatus.CANCELLED,
    [OrderStatusEvent.TIMEOUT]: OrderStatus.CANCELLED,
    [OrderStatusEvent.APPLY_REFUND]: OrderStatus.REFUNDING,
    [OrderStatusEvent.APPROVE_REFUND]: OrderStatus.REFUNDED,
    [OrderStatusEvent.REJECT_REFUND]: OrderStatus.PENDING_SHIP,
  };
  return mapping[event] ?? null;
}

interface _OrderItemData {
  productId: number;
  skuId: number | null;
  productName: string;
  skuName: string | null;
  image: string;
  price: number;
  quantity: number;
  totalPrice: number;
}

interface _CreateOrderParams {
  addressId: number;
  items: { productId: number; skuId: number | null; quantity: number }[];
  couponId?: number | null;
  remark?: string;
}

interface _GetOrdersParams {
  status?: number;
  page: number;
  pageSize: number;
}

export const orderService = {
  async createOrder(userId: number, data: {
    addressId: number;
    items: { productId: number; skuId: number | null; quantity: number }[];
    couponId?: number | null;
    remark?: string;
  }) {
    // 1. 验证地址
    const address = await prisma.userAddress.findFirst({
      where: { id: data.addressId, userId }
    });
    if (!address) throw new Error('收货地址不存在');

    // 2. 验证商品和库存，计算价格（使用事务保护库存更新）
    let totalAmount = 0;
    const orderItems: Prisma.OrderItemCreateWithoutOrderInput[] = [];

    // 先收集所有库存更新操作
    const stockUpdates: { type: 'sku' | 'product'; id: number; quantity: number }[] = [];

    for (const item of data.items) {
      const product = await prisma.product.findUnique({
        where: { id: item.productId },
        include: { skus: true }
      });
      if (!product || product.status !== 1) throw new Error(`商品不存在`);

      let price = product.salePrice;
      let skuName: string | null = null;
      let image = JSON.parse(product.images || '[]')[0] || '';

      if (item.skuId) {
        const sku = product.skus.find((s) => s.id === item.skuId);
        if (!sku) throw new Error('SKU不存在');
        if (sku.stock < item.quantity) throw new Error(`商品库存不足`);
        price = sku.price;
        skuName = sku.name;
        image = sku.image || image;
        stockUpdates.push({ type: 'sku', id: sku.id, quantity: item.quantity });
      } else {
        if (product.stock < item.quantity) throw new Error(`商品库存不足`);
        stockUpdates.push({ type: 'product', id: product.id, quantity: item.quantity });
      }

      const itemTotal = Number(price) * item.quantity;
      totalAmount += itemTotal;

      orderItems.push({
        product: { connect: { id: item.productId } },
        skuId: item.skuId,
        productName: product.name,
        skuName,
        image,
        price,
        quantity: item.quantity,
        totalPrice: itemTotal
      });
    }

    // 在事务中执行所有库存更新
    await prisma.$transaction(
      stockUpdates.map((update) =>
        update.type === 'sku'
          ? prisma.productSku.update({
              where: { id: update.id },
              data: { stock: { decrement: update.quantity } }
            })
          : prisma.product.update({
              where: { id: update.id },
              data: { stock: { decrement: update.quantity } }
            })
      )
    );

    // 3. 计算运费（满99免运费）
    const freightAmount = totalAmount >= 99 ? 0 : 10;

    // 4. 计算优惠
    let discountAmount = 0;
    let couponId: number | null = null;
    if (data.couponId) {
      // 验证优惠券并计算优惠
      const userCoupon = await prisma.userCoupon.findFirst({
        where: {
          id: data.couponId,
          userId,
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
      const now = new Date();
      
      // 检查优惠券状态
      if (coupon.status !== 'active' || 
          now < coupon.startTime || 
          now > coupon.endTime ||
          totalAmount < coupon.minAmount) {
        throw new Error('优惠券无效或不符合使用条件');
      }

      // 计算折扣金额
      if (coupon.discountType === 'fixed') {
        discountAmount = Math.min(coupon.discountValue, totalAmount);
      } else if (coupon.discountType === 'percentage') {
        discountAmount = totalAmount * (coupon.discountValue / 100);
      }

      couponId = coupon.id;
    }

    const payAmount = totalAmount + freightAmount - discountAmount;

     // 5. 创建订单
     const timeoutAt = new Date(Date.now() + ORDER_TIMEOUT_MS); // 使用配置常量
     const order = await prisma.order.create({
       data: {
         orderNo: generateOrderNo(),
         userId,
         status: OrderStatus.PENDING_PAYMENT,
         totalAmount,
         freightAmount,
         discountAmount,
         payAmount,
         originalAmount: totalAmount, // 原始订单金额
         finalAmount: payAmount, // 最终支付金额
         couponId: couponId || null, // 添加优惠券ID
         receiver: address.consignee,
         phone: address.phone,
         province: address.province,
         city: address.city,
         district: address.district,
         address: address.address,
         remark: data.remark || '',
         timeoutAt, // 设置超时时间
         timeoutStatus: 'pending', // 设置超时状态
         items: { create: orderItems }
       },
       include: { items: true }
     });

     // 6. 如果使用了优惠券，更新优惠券状态
     if (couponId) {
       await prisma.$transaction([
         // 更新用户优惠券状态为已使用
          prisma.userCoupon.update({
            where: { id: data.couponId },
            data: {
              status: 'used',
              usedTime: new Date(),
              orderId: order.id
            }
         }),
         // 更新优惠券使用次数
         prisma.coupon.update({
           where: { id: couponId },
           data: {
             usedCount: { increment: 1 }
           }
         })
       ]);
     }

    return order;
  },

  async getOrders(userId: number, params: { status?: number; page: number; pageSize: number }) {
    const where: Prisma.OrderWhereInput = { userId };
    if (params.status) where.status = params.status;

    const [list, total] = await Promise.all([
      prisma.order.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
        include: { items: true }
      }),
      prisma.order.count({ where })
    ]);

    return {
      list: list.map(o => ({
        id: o.id,
        orderNo: o.orderNo,
        status: o.status,
        statusText: STATUS_TEXT[o.status] || '未知',
        totalAmount: String(o.totalAmount),
        freightAmount: String(o.freightAmount),
        discountAmount: String(o.discountAmount),
        payAmount: String(o.payAmount),
        items: o.items,
        itemCount: o.items.reduce((sum: number, i) => sum + i.quantity, 0),
        createdAt: o.createdAt.toISOString(),
        expireTime: o.status === OrderStatus.PENDING_PAYMENT
          ? new Date(o.createdAt.getTime() + ORDER_TIMEOUT_MS).toISOString()
          : null
      })),
      pagination: {
        page: params.page,
        pageSize: params.pageSize,
        total,
        totalPages: Math.ceil(total / params.pageSize)
      }
    };
  },

  async getOrderById(userId: number, orderId: number) {
    const order = await prisma.order.findFirst({
      where: { id: orderId, userId },
      include: { items: true }
    });
    if (!order) throw new Error('订单不存在');

    const statusText: Record<number, string> = {
      1: '待支付', 2: '待发货', 3: '待收货', 4: '已完成',
      5: '已取消', 6: '退款中', 7: '已退款'
    };

    return {
      id: order.id,
      orderNo: order.orderNo,
      status: order.status,
      statusText: statusText[order.status] || '未知',
      totalAmount: String(order.totalAmount),
      freightAmount: String(order.freightAmount),
      discountAmount: String(order.discountAmount),
      payAmount: String(order.payAmount),
      receiver: order.receiver,
      phone: order.phone,
      address: `${order.province}${order.city}${order.district}${order.address}`,
      remark: order.remark || '',
      items: order.items.map((i) => ({
        id: i.id,
        productName: i.productName,
        skuName: i.skuName,
        image: i.image,
        price: String(i.price),
        quantity: i.quantity,
        totalPrice: String(i.totalPrice)
      })),
      createdAt: order.createdAt.toISOString(),
      expireTime: order.status === OrderStatus.PENDING_PAYMENT
        ? new Date(order.createdAt.getTime() + ORDER_TIMEOUT_MS).toISOString()
        : null
    };
  },

  async cancelOrder(userId: number, orderId: number) {
    const order = await prisma.order.findFirst({ where: { id: orderId, userId } });
    if (!order) throw new Error('订单不存在');
    
    // 状态机校验：只有待支付状态可以取消
    if (!validateStateTransition(order.status, OrderStatusEvent.CANCEL)) {
      throw new Error(`当前状态「${STATUS_TEXT[order.status]}」无法取消订单`);
    }

    // 恢复库存
    const items = await prisma.orderItem.findMany({ where: { orderId } });
    for (const item of items) {
      if (item.skuId) {
        await prisma.productSku.update({
          where: { id: item.skuId },
          data: { stock: { increment: item.quantity } }
        });
      } else {
        await prisma.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } }
        });
      }
    }

    // 如果使用了优惠券，返还优惠券
    if (order.couponId) {
      const userCoupon = await prisma.userCoupon.findFirst({
        where: {
          userId,
          couponId: order.couponId,
          orderId: order.id,
          status: 'used',
        },
      });

      if (userCoupon) {
        // 更新用户优惠券状态为未使用
        await prisma.userCoupon.update({
          where: { id: userCoupon.id },
          data: {
            status: 'unused',
            usedTime: null,
            orderId: null,
          },
        });

        // 更新优惠券使用次数
        await prisma.coupon.update({
          where: { id: order.couponId },
          data: {
            usedCount: { decrement: 1 },
          },
        });
      }
    }

    return prisma.order.update({
      where: { id: orderId },
      data: { 
        status: OrderStatus.CANCELLED,
        timeoutStatus: 'cancelled',
      }
    });
  },

  async payOrder(userId: number, orderId: number, payType: number) {
    const order = await prisma.order.findFirst({ where: { id: orderId, userId } });
    if (!order) throw new Error('订单不存在');
    
    // 状态机校验：只有待支付状态可以支付
    if (!validateStateTransition(order.status, OrderStatusEvent.PAY)) {
      throw new Error(`当前状态「${STATUS_TEXT[order.status]}」无法进行支付操作`);
    }
    
    // 检查是否过期
    const expireTime = new Date(order.createdAt.getTime() + ORDER_TIMEOUT_MS);
    if (new Date() > expireTime) throw new Error('订单已过期');

    // 实际更新订单状态为待发货（支付完成后）
    await prisma.order.update({
      where: { id: orderId },
      data: {
        status: OrderStatus.PENDING_SHIP,
        payTime: new Date(),
        payType,
        timeoutStatus: 'paid',
      },
    });

    return { expireTime: expireTime.toISOString() };
  },

  async confirmReceive(userId: number, orderId: number) {
    const order = await prisma.order.findFirst({ where: { id: orderId, userId } });
    if (!order) throw new Error('订单不存在');
    
    // 状态机校验：只有待收货状态可以确认收货
    if (!validateStateTransition(order.status, OrderStatusEvent.RECEIVE)) {
      throw new Error(`当前状态「${STATUS_TEXT[order.status]}」无法确认收货`);
    }

    // 查询订单明细
    const orderItems = await prisma.orderItem.findMany({
      where: { orderId },
    });

    return prisma.$transaction(async (tx) => {
      // 1. 更新订单状态
      const updated = await tx.order.update({
        where: { id: orderId },
        data: { status: OrderStatus.COMPLETED, receiveTime: new Date() }
      });

      // 2. 遍历订单明细：更新销量 + 检查库存自动下架
      for (const item of orderItems) {
        // 2a. 增加商品销量
        await tx.product.update({
          where: { id: item.productId },
          data: { sales: { increment: item.quantity } }
        });

        // 2b. 如果有SKU，同步扣减商品维度库存（下单时只扣了SKU库存）
        if (item.skuId) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { decrement: item.quantity } }
          });
        }

        // 2c. 检查商品库存，为0时自动下架
        const product = await tx.product.findUnique({
          where: { id: item.productId },
          select: { stock: true, status: true }
        });
        if (product && product.stock <= 0 && product.status === 1) {
          await tx.product.update({
            where: { id: item.productId },
            data: { status: 0 }
          });
        }

        // 2d. 如果有SKU，检查SKU库存并自动禁用
        if (item.skuId) {
          const sku = await tx.productSku.findUnique({
            where: { id: item.skuId },
            select: { stock: true, status: true }
          });
          if (sku && sku.stock <= 0 && sku.status === 1) {
            await tx.productSku.update({
              where: { id: item.skuId },
              data: { status: 0 }
            });
          }
        }
      }

      return updated;
    });
  },

  async applyRefund(
    userId: number,
    orderId: number,
    reason: string,
    refundAmount?: number,
    refundDesc?: string,
    applyType?: string,
  ) {
    const order = await prisma.order.findFirst({ where: { id: orderId, userId } });
    if (!order) throw new Error('订单不存在');
    
    // 状态机校验：待发货或待收货状态可以申请退款
    if (!validateStateTransition(order.status, OrderStatusEvent.APPLY_REFUND)) {
      throw new Error(`当前状态「${STATUS_TEXT[order.status]}」无法申请退款`);
    }

    // 使用事务：更新订单状态 + 创建退款记录
    return prisma.$transaction(async (tx) => {
      // 1. 更新订单状态为退款中
      await tx.order.update({
        where: { id: orderId },
        data: {
          status: OrderStatus.REFUNDING,
          lastStatusChange: new Date(),
          statusVersion: { increment: 1 }
        },
      });

      // 2. 创建退款记录
      const refundAmountValue = refundAmount ?? order.payAmount;
      const record = await tx.refundRecord.create({
        data: {
          orderId,
          refundNo: `RF${Date.now()}${Math.random().toString(36).substring(2, 6).toUpperCase()}`,
          payAmount: order.payAmount,
          refundAmount: refundAmountValue,
          applyType: applyType || 'full',
          refundReason: reason,
          refundDesc: refundDesc || '',
          status: 'pending',
        },
      });

      // 3. 记录状态变更历史
      await tx.orderStatusHistory.create({
        data: {
          orderId,
          fromStatus: order.status,
          toStatus: OrderStatus.REFUNDING,
          event: OrderStatusEvent.APPLY_REFUND,
          operatorId: userId,
          operatorType: 'user',
          reason: `退款原因：${reason}`,
        },
      });

      return record;
    });
  },

  // ==================== 管理员操作 ====================
  
  async adminShipOrder(orderId: number, _adminId: number, _expressNo: string) {
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new Error('订单不存在');
    
    // 状态机校验：只有待发货状态可以发货
    if (!validateStateTransition(order.status, OrderStatusEvent.SHIP)) {
      throw new Error(`当前状态「${STATUS_TEXT[order.status]}」无法发货`);
    }

    return prisma.order.update({
      where: { id: orderId },
      data: {
        status: OrderStatus.PENDING_RECEIVE,
        shippingTime: new Date(),
      }
    });
  },

  async adminApproveRefund(orderId: number, _adminId: number, approved: boolean, _reason?: string) {
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new Error('订单不存在');
    
    // 状态机校验：只有退款中状态可以审核
    if (order.status !== OrderStatus.REFUNDING) {
      throw new Error(`当前状态「${STATUS_TEXT[order.status]}」无法处理退款`);
    }

    const newStatus = approved 
      ? OrderStatus.REFUNDED 
      : OrderStatus.PENDING_SHIP;
    const _event = approved
      ? OrderStatusEvent.APPROVE_REFUND
      : OrderStatusEvent.REJECT_REFUND;

    // 恢复库存（如果拒绝退款）
    if (!approved) {
      const items = await prisma.orderItem.findMany({ where: { orderId } });
      for (const item of items) {
        if (item.skuId) {
          await prisma.productSku.update({
            where: { id: item.skuId },
            data: { stock: { increment: item.quantity } }
          });
        } else {
          await prisma.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } }
          });
        }
      }
    }

    return prisma.order.update({
      where: { id: orderId },
      data: { status: newStatus }
    });
  },

  /**
   * 管理员批准退款（新接口：POST /api/orders/:id/refund/approve）
   * 使用 Prisma 事务同步完成：状态变更 + 库存恢复 + 优惠券退回
   */
  async approveRefundByAdmin(orderId: number, adminId: number) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true }
    });
    if (!order) throw new Error('订单不存在');

    // 状态机校验：只有退款中状态可以批准退款
    if (order.status !== OrderStatus.REFUNDING) {
      throw new Error(`当前状态「${STATUS_TEXT[order.status]}」无法批准退款，仅退款中状态的订单可执行此操作`);
    }

    // 使用 Prisma 交互式事务，确保三件事原子执行
    return prisma.$transaction(async (tx) => {
      // 1. 更新订单状态 → 已退款
      await tx.order.update({
        where: { id: orderId },
        data: {
          status: OrderStatus.REFUNDED,
          lastStatusChange: new Date(),
          statusVersion: { increment: 1 }
        }
      });

      // 2. 恢复商品库存
      for (const item of order.items) {
        if (item.skuId) {
          await tx.productSku.update({
            where: { id: item.skuId },
            data: { stock: { increment: item.quantity } }
          });
        } else {
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } }
          });
        }
      }

      // 3. 标记已用优惠券为“已退回”
      if (order.couponId) {
        const userCoupon = await tx.userCoupon.findFirst({
          where: {
            userId: order.userId,
            couponId: order.couponId,
            orderId: order.id,
            status: 'used'
          }
        });

        if (userCoupon) {
          await tx.userCoupon.update({
            where: { id: userCoupon.id },
            data: {
              status: 'returned',
              usedTime: null,
              orderId: null
            }
          });

          await tx.coupon.update({
            where: { id: order.couponId },
            data: { usedCount: { decrement: 1 } }
          });
        }
      }

      // 记录状态变更历史
      await tx.orderStatusHistory.create({
        data: {
          orderId,
          fromStatus: OrderStatus.REFUNDING,
          toStatus: OrderStatus.REFUNDED,
          event: OrderStatusEvent.APPROVE_REFUND,
          operatorId: adminId,
          operatorType: 'admin',
          reason: '管理员批准退款'
        }
      });

      // 4. 更新退款记录状态
      const refundRecord = await tx.refundRecord.findFirst({
        where: { orderId, status: 'pending' },
        orderBy: { createdAt: 'desc' },
      });
      if (refundRecord) {
        await tx.refundRecord.update({
          where: { id: refundRecord.id },
          data: {
            status: 'approved',
            auditUserId: adminId,
            auditTime: new Date(),
          },
        });
      }

      return tx.order.findUnique({
        where: { id: orderId },
        include: { items: true }
      });
    });
  },

  /**
   * 管理员拒绝退款（新接口：POST /api/orders/:id/refund/reject）
   * 回退到退款前状态，从 OrderStatusHistory 或订单字段推断原始状态
   */
  async rejectRefundByAdmin(orderId: number, adminId: number, reason: string) {
    const order = await prisma.order.findUnique({
      where: { id: orderId }
    });
    if (!order) throw new Error('订单不存在');

    // 状态机校验：只有退款中状态可以拒绝退款
    if (order.status !== OrderStatus.REFUNDING) {
      throw new Error(`当前状态「${STATUS_TEXT[order.status]}」无法拒绝退款，仅退款中状态的订单可执行此操作`);
    }

    // 从 OrderStatusHistory 获取退款前的状态
    const lastHistory = await prisma.orderStatusHistory.findFirst({
      where: { orderId },
      orderBy: { createdAt: 'desc' }
    });

    let previousStatus: OrderStatus;
    if (lastHistory) {
      // 取最近一条历史记录的 fromStatus（即进入退款中之前的状态）
      previousStatus = lastHistory.fromStatus as OrderStatus;
    } else {
      // 无历史记录时，通过订单字段推断：
      // 有发货时间 → 退款前是"待收货"；否则是"待发货"
      previousStatus = order.shippingTime
        ? OrderStatus.PENDING_RECEIVE
        : OrderStatus.PENDING_SHIP;
    }

    // 更新订单状态
    await prisma.order.update({
      where: { id: orderId },
      data: {
        status: previousStatus,
        lastStatusChange: new Date(),
        statusVersion: { increment: 1 }
      }
    });

    // 记录拒绝理由到状态变更历史
    await prisma.orderStatusHistory.create({
      data: {
        orderId,
        fromStatus: OrderStatus.REFUNDING,
        toStatus: previousStatus,
        event: OrderStatusEvent.REJECT_REFUND,
        operatorId: adminId,
        operatorType: 'admin',
        reason: reason || '管理员拒绝退款'
      }
    });

    // 更新退款记录状态为已拒绝
    const refundRecord = await prisma.refundRecord.findFirst({
      where: { orderId, status: 'pending' },
      orderBy: { createdAt: 'desc' },
    });
    if (refundRecord) {
      await prisma.refundRecord.update({
        where: { id: refundRecord.id },
        data: {
          status: 'rejected',
          auditUserId: adminId,
          auditTime: new Date(),
          auditRemark: reason || '管理员拒绝退款',
        },
      });
    }

    return prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true }
    });
  },

  async adminCancelOrder(orderId: number, _adminId: number, _reason?: string) {
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new Error('订单不存在');
    
    // 管理员可以取消待支付或待发货状态的订单
    const cancellableStatuses: OrderStatus[] = [OrderStatus.PENDING_PAYMENT, OrderStatus.PENDING_SHIP];
    if (!cancellableStatuses.includes(order.status as OrderStatus)) {
      throw new Error(`当前状态「${STATUS_TEXT[order.status]}」无法取消`);
    }

    // 恢复库存
    const items = await prisma.orderItem.findMany({ where: { orderId } });
    for (const item of items) {
      if (item.skuId) {
        await prisma.productSku.update({
          where: { id: item.skuId },
          data: { stock: { increment: item.quantity } }
        });
      } else {
        await prisma.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } }
        });
      }
    }

    return prisma.order.update({
      where: { id: orderId },
      data: { 
        status: OrderStatus.CANCELLED,
        timeoutStatus: 'cancelled',
      }
    });
  },

  async getAllOrders(params: { 
    orderNo?: string; 
    status?: number; 
    page: number; 
    pageSize: number 
  }) {
    const where: Prisma.OrderWhereInput = {};
    if (params.orderNo) where.orderNo = { contains: params.orderNo };
    if (params.status) where.status = params.status;

    const [list, total] = await Promise.all([
      prisma.order.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
        include: { items: true }
      }),
      prisma.order.count({ where })
    ]);

    return {
      list: list.map(o => ({
        id: o.id,
        orderNo: o.orderNo,
        status: o.status,
        statusText: STATUS_TEXT[o.status] || '未知',
        totalAmount: String(o.totalAmount),
        freightAmount: String(o.freightAmount),
        discountAmount: String(o.discountAmount),
        payAmount: String(o.payAmount),
        receiver: o.receiver,
        phone: o.phone,
        address: `${o.province}${o.city}${o.district}${o.address}`,
        remark: o.remark || '',
        items: o.items.map(i => ({
          id: i.id,
          productName: i.productName,
          skuName: i.skuName,
          image: i.image,
          price: String(i.price),
          quantity: i.quantity,
          totalPrice: String(i.totalPrice)
        })),
        createdAt: o.createdAt.toISOString(),
        payTime: o.payTime?.toISOString() || null,
        shippingTime: o.shippingTime?.toISOString() || null,
        expressNo: (o as any).expressNo || null
      })),
      pagination: {
        page: params.page,
        pageSize: params.pageSize,
        total,
        totalPages: Math.ceil(total / params.pageSize)
      }
    };
  },

  async getOrderDetailByAdmin(orderId: number) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true }
    });
    if (!order) return null;

    return {
      id: order.id,
      orderNo: order.orderNo,
      status: order.status,
      statusText: STATUS_TEXT[order.status] || '未知',
      totalAmount: String(order.totalAmount),
      freightAmount: String(order.freightAmount),
      discountAmount: String(order.discountAmount),
      payAmount: String(order.payAmount),
      receiver: order.receiver,
      phone: order.phone,
      address: `${order.province}${order.city}${order.district}${order.address}`,
      remark: order.remark || '',
      items: order.items.map(i => ({
        id: i.id,
        productName: i.productName,
        skuName: i.skuName,
        image: i.image,
        price: String(i.price),
        quantity: i.quantity,
        totalPrice: String(i.totalPrice)
      })),
      createdAt: order.createdAt.toISOString(),
      payTime: order.payTime?.toISOString() || null,
      shippingTime: order.shippingTime?.toISOString() || null,
      expressNo: (order as any).expressNo || null
    };
  }
};
