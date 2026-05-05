import { prisma } from '../utils/prisma';
import { OrderStatus, OrderStatusEvent, DEFAULT_TRANSITIONS, STATUS_INFO } from './stateMachine/orderStatusEnums';
import { generateOrderNo } from '../utils/orderNo';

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

function getStatusFromEvent(event: OrderStatusEvent): OrderStatus | null {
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

interface OrderItemData {
  productId: number;
  skuId: number | null;
  productName: string;
  skuName: string | null;
  image: string;
  price: number;
  quantity: number;
  totalPrice: number;
}

interface CreateOrderParams {
  addressId: number;
  items: { productId: number; skuId: number | null; quantity: number }[];
  couponId?: number | null;
  remark?: string;
}

interface GetOrdersParams {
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

    // 2. 验证商品和库存，计算价格
    let totalAmount = 0;
    const orderItems: any[] = [];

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
        const sku = product.skus.find((s: any) => s.id === item.skuId);
        if (!sku) throw new Error('SKU不存在');
        if (sku.stock < item.quantity) throw new Error(`商品库存不足`);
        price = sku.price;
        skuName = sku.name;
        image = sku.image || image;
        await prisma.productSku.update({
          where: { id: sku.id },
          data: { stock: sku.stock - item.quantity }
        });
      } else {
        if (product.stock < item.quantity) throw new Error(`商品库存不足`);
        await prisma.product.update({
          where: { id: product.id },
          data: { stock: product.stock - item.quantity }
        });
      }

      const itemTotal = Number(price) * item.quantity;
      totalAmount += itemTotal;

      orderItems.push({
        productId: item.productId,
        skuId: item.skuId,
        productName: product.name,
        skuName,
        image,
        price,
        quantity: item.quantity,
        totalPrice: itemTotal
      });
    }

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
     const timeoutAt = new Date(Date.now() + 30 * 60 * 1000); // 30分钟后超时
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
            where: { id: data.couponId as number },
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
    const where: any = { userId };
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
        payAmount: String(o.payAmount),
        items: o.items,
        itemCount: o.items.reduce((sum: number, i: any) => sum + i.quantity, 0),
        createdAt: o.createdAt.toISOString(),
        expireTime: o.status === 1
          ? new Date(o.createdAt.getTime() + 30 * 60 * 1000).toISOString()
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
      items: order.items.map((i: any) => ({
        id: i.id,
        productName: i.productName,
        skuName: i.skuName,
        image: i.image,
        price: String(i.price),
        quantity: i.quantity,
        totalPrice: String(i.totalPrice)
      })),
      createdAt: order.createdAt.toISOString(),
      expireTime: order.status === 1
        ? new Date(order.createdAt.getTime() + 30 * 60 * 1000).toISOString()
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
    
    // 检查是否过期（30分钟）
    const expireTime = new Date(order.createdAt.getTime() + 30 * 60 * 1000);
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

    // Mock 微信支付参数
    const payParams = {
      timeStamp: String(Date.now()),
      nonceStr: Math.random().toString(36).substring(2),
      package: `prepay_id=mock_prepay_${orderId}`,
      signType: 'MD5',
      paySign: 'mock_pay_sign'
    };

    return { payParams, expireTime: expireTime.toISOString() };
  },

  async confirmReceive(userId: number, orderId: number) {
    const order = await prisma.order.findFirst({ where: { id: orderId, userId } });
    if (!order) throw new Error('订单不存在');
    
    // 状态机校验：只有待收货状态可以确认收货
    if (!validateStateTransition(order.status, OrderStatusEvent.RECEIVE)) {
      throw new Error(`当前状态「${STATUS_TEXT[order.status]}」无法确认收货`);
    }

    const updated = await prisma.order.update({
      where: { id: orderId },
      data: { status: OrderStatus.COMPLETED, receiveTime: new Date() }
    });

    return updated;
  },

  async applyRefund(userId: number, orderId: number, reason: string) {
    const order = await prisma.order.findFirst({ where: { id: orderId, userId } });
    if (!order) throw new Error('订单不存在');
    
    // 状态机校验：待发货或待收货状态可以申请退款
    if (!validateStateTransition(order.status, OrderStatusEvent.APPLY_REFUND)) {
      throw new Error(`当前状态「${STATUS_TEXT[order.status]}」无法申请退款`);
    }

    return prisma.order.update({
      where: { id: orderId },
      data: { status: OrderStatus.REFUNDING }
    });
  },

  // ==================== 管理员操作 ====================
  
  async adminShipOrder(orderId: number, adminId: number, expressNo: string) {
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

  async adminApproveRefund(orderId: number, adminId: number, approved: boolean, reason?: string) {
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new Error('订单不存在');
    
    // 状态机校验：只有退款中状态可以审核
    if (order.status !== OrderStatus.REFUNDING) {
      throw new Error(`当前状态「${STATUS_TEXT[order.status]}」无法处理退款`);
    }

    const newStatus = approved 
      ? OrderStatus.REFUNDED 
      : OrderStatus.PENDING_SHIP;
    const event = approved 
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

  async adminCancelOrder(orderId: number, adminId: number, reason?: string) {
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
    const where: any = {};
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
