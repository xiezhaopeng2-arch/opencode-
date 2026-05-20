import { prisma } from '../utils/prisma';
import { PaymentStatus, Payment, Prisma } from '@prisma/client';
import { OrderStatus } from './stateMachine/orderStatusEnums';
import * as crypto from 'crypto';
import axios from 'axios';
import * as https from 'https';
import * as fs from 'fs';

// 微信支付配置
const WX_PAY_CONFIG = {
  appId: process.env.WX_PAY_APP_ID || '',
  mchId: process.env.WX_PAY_MCH_ID || '',
  apiKey: process.env.WX_PAY_API_KEY || '',
  certPath: process.env.WX_PAY_CERT_PATH || '',
  keyPath: process.env.WX_PAY_KEY_PATH || '',
  notifyUrl: process.env.WX_PAY_NOTIFY_URL || 'https://your-domain.com/api/pay/notify',
  unifiedOrderUrl: 'https://api.mch.weixin.qq.com/pay/unifiedorder',
  orderQueryUrl: 'https://api.mch.weixin.qq.com/pay/orderquery',
  refundUrl: 'https://api.mch.weixin.qq.com/secapi/pay/refund',
};

// 订单超时配置（毫秒）
const ORDER_TIMEOUT_MS = 30 * 60 * 1000;

// 支付服务
export const payService = {
  /**
   * 统一下单
   */
  async createUnifiedOrder(orderId: number) {
    try {
      // 获取订单信息
      const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: { items: true },
      });

      if (!order) {
        throw new Error('订单不存在');
      }

      if (order.paymentStatus !== PaymentStatus.PENDING) {
        throw new Error('订单状态不正确');
      }

      // 生成支付参数
      const nonceStr = this.generateNonceStr();
      const outTradeNo = order.orderNo;
      const totalFee = Math.round(order.finalAmount * 100); // 转换为分
      const body = `广西规划馆文创商城-订单${order.orderNo}`;
      const expireTime = new Date(Date.now() + ORDER_TIMEOUT_MS); // 使用配置常量

      // 创建支付记录
      const payment = await prisma.payment.create({
        data: {
          orderId: order.id,
          totalAmount: order.finalAmount,
          status: PaymentStatus.PENDING,
          expireTime,
        },
      });

      // 更新订单支付状态
      await prisma.order.update({
        where: { id: order.id },
        data: {
          paymentId: payment.id,
          paymentStatus: PaymentStatus.PENDING,
          expireTime,
        },
      });

      // 构建微信支付参数
      const payParams = {
        appid: WX_PAY_CONFIG.appId,
        mch_id: WX_PAY_CONFIG.mchId,
        nonce_str: nonceStr,
        body,
        out_trade_no: outTradeNo,
        total_fee: totalFee,
        spbill_create_ip: '127.0.0.1', // 客户端IP
        notify_url: WX_PAY_CONFIG.notifyUrl,
        trade_type: 'JSAPI', // JSAPI支付
        openid: '', // 需要用户openid
        time_start: this.formatTime(new Date()),
        time_expire: this.formatTime(expireTime),
      };

      // 生成签名
      const sign = this.generateSign(payParams);
      payParams['sign'] = sign;

      // 调用微信支付统一下单接口
      const response = await this.callWechatAPI(WX_PAY_CONFIG.unifiedOrderUrl, payParams);

      if (response.return_code === 'SUCCESS' && response.result_code === 'SUCCESS') {
        // 更新支付记录
        await prisma.payment.update({
          where: { id: payment.id },
          data: {
            prepayId: response.prepay_id,
            codeUrl: response.code_url,
            status: PaymentStatus.PROCESSING,
          },
        });

        // 更新订单支付状态
        await prisma.order.update({
          where: { id: order.id },
          data: {
            paymentStatus: PaymentStatus.PROCESSING,
          },
        });

        // 返回支付参数给前端
        return {
          paymentId: payment.id,
          prepayId: response.prepay_id,
          nonceStr,
          timestamp: Math.floor(Date.now() / 1000).toString(),
          signType: 'RSA',
          paySign: this.generateJSSign(response.prepay_id, nonceStr),
          appId: WX_PAY_CONFIG.appId,
          package: `prepay_id=${response.prepay_id}`,
        };
      } else {
        throw new Error(response.return_msg || '统一下单失败');
      }
    } catch (error) {
      console.error('创建支付订单失败:', error);
      throw error;
    }
  },

  /**
   * 查询支付结果
   */
  async queryPaymentStatus(orderId: number) {
    try {
      const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: { payment: true },
      });

      if (!order || !order.payment) {
        throw new Error('订单或支付记录不存在');
      }

      // 构建查询参数
      const queryParams = {
        appid: WX_PAY_CONFIG.appId,
        mch_id: WX_PAY_CONFIG.mchId,
        out_trade_no: order.orderNo,
        nonce_str: this.generateNonceStr(),
      };

      // 生成签名
      const sign = this.generateSign(queryParams);
      queryParams['sign'] = sign;

      // 调用微信支付查询接口
      const response = await this.callWechatAPI(WX_PAY_CONFIG.orderQueryUrl, queryParams);

      if (response.return_code === 'SUCCESS') {
        // 更新支付状态
        let status = order.payment.status;
        if (response.trade_state === 'SUCCESS') {
          status = PaymentStatus.SUCCESS;
        } else if (response.trade_state === 'CLOSED') {
          status = PaymentStatus.EXPIRED;
        } else if (response.trade_state === 'REVOKED') {
          status = PaymentStatus.REFUNDED;
        }

        // 更新支付记录
        await prisma.payment.update({
          where: { id: order.payment.id },
          data: {
            status,
            transactionId: response.transaction_id,
            payTime: response.time_end ? this.parseTime(response.time_end) : undefined,
          },
        });

        // 更新订单支付状态
        await prisma.order.update({
          where: { id: order.id },
          data: {
            paymentStatus: status,
            payTime: response.time_end ? this.parseTime(response.time_end) : undefined,
            payType: 1, // 微信支付
          },
        });

        return {
          orderId: order.id,
          paymentStatus: status,
          paymentTime: response.time_end ? this.parseTime(response.time_end) : undefined,
          transactionId: response.transaction_id,
        };
      } else {
        throw new Error(response.return_msg || '查询支付结果失败');
      }
    } catch (error) {
      console.error('查询支付结果失败:', error);
      throw error;
    }
  },

  /**
   * 处理微信支付回调
   */
  async handleWechatNotify(notifyData: Record<string, unknown>) {
    try {
      // 验证签名
      const sign = notifyData.sign;
      delete notifyData.sign;
      const calculatedSign = this.generateSign(notifyData);

      if (sign !== calculatedSign) {
        throw new Error('签名验证失败');
      }

      const outTradeNo = notifyData.out_trade_no as string;
      const transactionId = notifyData.transaction_id as string;
      const resultCode = notifyData.result_code as string;

      // 查找订单
      const order = await prisma.order.findUnique({
        where: { orderNo: outTradeNo },
        include: { payment: true },
      });

      if (!order) {
        throw new Error('订单不存在');
      }

      // 断言 order 包含 payment 关系
      const orderWithPayment = order as typeof order & { payment: Payment | null };
      if (!orderWithPayment.payment) {
        throw new Error('支付记录不存在');
      }

      // 更新支付记录
      await prisma.payment.update({
        where: { id: orderWithPayment.payment.id },
        data: {
          transactionId,
          notifyData: notifyData as unknown as Prisma.InputJsonValue,
          notifyTime: new Date(),
          status: resultCode === 'SUCCESS' ? PaymentStatus.SUCCESS : PaymentStatus.FAILED,
          payTime: resultCode === 'SUCCESS' ? new Date() : undefined,
        },
      });

      // 更新订单支付状态
      await prisma.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: resultCode === 'SUCCESS' ? PaymentStatus.SUCCESS : PaymentStatus.FAILED,
          payTime: resultCode === 'SUCCESS' ? new Date() : undefined,
          payType: 1, // 微信支付
          status: resultCode === 'SUCCESS' ? OrderStatus.PENDING_SHIP : order.status, // 待发货
        },
      });

      return true;
    } catch (error) {
      console.error('处理微信支付回调失败:', error);
      throw error;
    }
  },

  /**
   * 申请退款
   */
  async applyRefund(orderId: number, refundAmount: number, reason: string) {
    try {
      const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: { payment: true },
      });

      if (!order || !order.payment) {
        throw new Error('订单或支付记录不存在');
      }

      if (order.payment.status !== PaymentStatus.SUCCESS) {
        throw new Error('订单支付状态不正确');
      }

      // 构建退款参数
      const nonceStr = this.generateNonceStr();
      const refundParams = {
        appid: WX_PAY_CONFIG.appId,
        mch_id: WX_PAY_CONFIG.mchId,
        nonce_str: nonceStr,
        out_trade_no: order.orderNo,
        out_refund_no: `refund_${order.orderNo}_${Date.now()}`,
        total_fee: Math.round(order.finalAmount * 100),
        refund_fee: Math.round(refundAmount * 100),
        refund_desc: reason,
      };

      // 生成签名
      const sign = this.generateSign(refundParams);
      refundParams['sign'] = sign;

      // 调用微信支付退款接口
      const response = await this.callWechatAPI(WX_PAY_CONFIG.refundUrl, refundParams, true);

      if (response.return_code === 'SUCCESS' && response.result_code === 'SUCCESS') {
        // 更新支付记录
        await prisma.payment.update({
          where: { id: order.payment.id },
          data: {
            status: PaymentStatus.REFUNDED,
          },
        });

        // 更新订单状态
        await prisma.order.update({
          where: { id: order.id },
          data: {
            paymentStatus: PaymentStatus.REFUNDED,
            status: OrderStatus.REFUNDED,
          },
        });

        return {
          refundId: response.refund_id,
          status: 'success',
        };
      } else {
        throw new Error(response.return_msg || '申请退款失败');
      }
    } catch (error) {
      console.error('申请退款失败:', error);
      throw error;
    }
  },

  /**
   * 处理支付超时
   */
  async handlePaymentTimeout() {
    try {
      // 查找超时的支付记录
      const expiredPayments = await prisma.payment.findMany({
        where: {
          status: PaymentStatus.PENDING,
          expireTime: {
            lt: new Date(),
          },
        },
        include: { order: true },
      });

      for (const payment of expiredPayments) {
        // 更新支付记录状态
        await prisma.payment.update({
          where: { id: payment.id },
          data: {
            status: PaymentStatus.EXPIRED,
          },
        });

        // 更新订单状态
        await prisma.order.update({
          where: { id: payment.orderId },
          data: {
            paymentStatus: PaymentStatus.EXPIRED,
            status: OrderStatus.CANCELLED,
          },
        });

        console.log(`订单 ${payment.order.orderNo} 支付超时，已自动取消`);
      }

      return expiredPayments.length;
    } catch (error) {
      console.error('处理支付超时失败:', error);
      throw error;
    }
  },

  // 辅助方法：生成随机字符串
  generateNonceStr(length: number = 32): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  },

  // 辅助方法：生成签名
  generateSign(params: Record<string, string | number | boolean>): string {
    const sortedKeys = Object.keys(params).sort();
    let signStr = '';
    for (const key of sortedKeys) {
      if (params[key] !== undefined && params[key] !== '') {
        signStr += `${key}=${params[key]}&`;
      }
    }
    signStr += `key=${WX_PAY_CONFIG.apiKey}`;
    
    return crypto.createHash('md5').update(signStr).digest('hex').toUpperCase();
  },

  // 辅助方法：生成JSSDK签名
  generateJSSign(prepayId: string, nonceStr: string): string {
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const signStr = `appid=${WX_PAY_CONFIG.appId}&noncestr=${nonceStr}&package=prepay_id=${prepayId}&signkey=${WX_PAY_CONFIG.apiKey}&timestamp=${timestamp}`;
    
    return crypto.createHash('md5').update(signStr).digest('hex').toUpperCase();
  },

  // 辅助方法：调用微信支付API
  async callWechatAPI(url: string, params: Record<string, unknown>, useCert: boolean = false): Promise<Record<string, string>> {
    try {
      const xmlData = this.buildXML(params);
      
      const response = await axios.post(url, xmlData, {
        headers: {
          'Content-Type': 'application/xml',
        },
        httpsAgent: useCert ? new https.Agent({
          cert: fs.readFileSync(WX_PAY_CONFIG.certPath),
          key: fs.readFileSync(WX_PAY_CONFIG.keyPath),
        }) : undefined,
      });

      return this.parseXML(response.data);
    } catch (error) {
      console.error('调用微信支付API失败:', error);
      throw error;
    }
  },

  // 辅助方法：构建XML
  buildXML(params: Record<string, unknown>): string {
    let xml = '<xml>';
    for (const key in params) {
      if (params[key] !== undefined) {
        xml += `<${key}><![CDATA[${params[key]}]]></${key}>`;
      }
    }
    xml += '</xml>';
    return xml;
  },

  // 辅助方法：解析XML
  parseXML(xml: string): Record<string, string> {
    const result: Record<string, string> = {};
    const regex = /<(\w+)><!\[CDATA\[(.*?)\]\]><\/\1>/g;
    let match;
    
    while ((match = regex.exec(xml)) !== null) {
      result[match[1]] = match[2];
    }
    
    return result;
  },

  // 辅助方法：格式化时间
  formatTime(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hour = String(date.getHours()).padStart(2, '0');
    const minute = String(date.getMinutes()).padStart(2, '0');
    const second = String(date.getSeconds()).padStart(2, '0');
    
    return `${year}${month}${day}${hour}${minute}${second}`;
  },

  // 辅助方法：解析时间
  parseTime(timeStr: string): Date {
    const year = parseInt(timeStr.substring(0, 4));
    const month = parseInt(timeStr.substring(4, 6)) - 1;
    const day = parseInt(timeStr.substring(6, 8));
    const hour = parseInt(timeStr.substring(8, 10));
    const minute = parseInt(timeStr.substring(10, 12));
    const second = parseInt(timeStr.substring(12, 14));
    
    return new Date(year, month, day, hour, minute, second);
  },
};