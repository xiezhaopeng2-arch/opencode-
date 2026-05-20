import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

const CSV_PATH = path.resolve(__dirname, '../../../商品信息/文创店3月4月销售数据_清洗后.csv');

/**
 * 简单 CSV 解析（处理逗号分隔，不考虑引号内逗号的情况）
 */
function parseCSV(content: string): string[][] {
  const lines = content.replace(/^\uFEFF/, '').split('\n').filter(l => l.trim());
  return lines.map(line => line.split(',').map(c => c.trim()));
}

/**
 * 生成订单号: POS + YYYYMMDDHHmmss + 4位序号
 */
function generateOrderNo(timeStr: string, seq: number): string {
  const clean = timeStr.replace(/[-: ]/g, '').slice(0, 14);
  return `POS${clean}${String(seq).padStart(4, '0')}`;
}

/**
 * 支付方式映射
 */
function mapPaymentMethod(csvPayment: string): string {
  const map: Record<string, string> = {
    '微信': '微信支付',
    '支付宝': '支付宝',
    '饭卡': '饭卡',
    '云闪付': '云闪付',
    '小程序': '小程序',
    '文创店': '文创店',
    '文创展销': '文创展销',
  };
  return map[csvPayment] || csvPayment;
}

/**
 * 交易类型 → 订单状态
 * 销售 → 4 (已完成)
 * 退货 → 7 (已退款)
 */
function mapStatus(txType: string): number {
  return txType === '退货' ? 7 : 4;
}

/**
 * 清洗条码：去除 .0 后缀，转字符串
 */
function cleanBarcode(raw: string): string {
  return raw.replace(/\.0$/, '').trim();
}

async function main() {
  console.log('🚀 开始导入 POS 销售数据...\n');
  console.log(`CSV 文件: ${CSV_PATH}`);

  if (!fs.existsSync(CSV_PATH)) {
    console.error(`❌ CSV 文件不存在: ${CSV_PATH}`);
    process.exit(1);
  }

  const content = fs.readFileSync(CSV_PATH, 'utf-8');
  const rows = parseCSV(content);
  const header = rows[0];
  const dataRows = rows.slice(1);

  console.log(`表头 (${header.length} 列): ${header.join(' | ')}`);
  console.log(`数据行: ${dataRows.length} 行\n`);

  // 表头索引映射
  const idx = {
    门店: header.indexOf('门店'),
    销售类型: header.indexOf('销售类型'),
    类别: header.indexOf('类别'),
    条码: header.indexOf('条码'),
    品名: header.indexOf('品名'),
    规格: header.indexOf('规格'),
    单位: header.indexOf('单位'),
    原价: header.indexOf('原价'),
    售价: header.indexOf('售价'),
    数量: header.indexOf('数量'),
    规格数量: header.indexOf('规格数量'),
    金额: header.indexOf('金额'),
    销售毛利: header.indexOf('销售毛利'),
    毛利率: header.indexOf('毛利率'),
    折扣: header.indexOf('折扣%'),
    促销标识: header.indexOf('促销标识'),
    交易方式: header.indexOf('交易方式'),
    收银员姓名: header.indexOf('收银员姓名'),
    交易时间: header.indexOf('交易时间'),
    支付方式: header.indexOf('支付方式'),
    原价金额: header.indexOf('原价金额'),
  };

  console.log('字段索引:', JSON.stringify(idx, null, 2), '\n');

  // 收银员编号映射
  const cashierMap = new Map<string, string>();
  let cashierSeq = 0;

  function getCashierId(name: string): string {
    if (!cashierMap.has(name)) {
      cashierSeq++;
      cashierMap.set(name, `POS${String(cashierSeq).padStart(3, '0')}`);
    }
    return cashierMap.get(name)!;
  }

  // 按交易时间排序，保证订单号递增
  dataRows.sort((a, b) => {
    const timeA = a[idx.交易时间] || '';
    const timeB = b[idx.交易时间] || '';
    return timeA.localeCompare(timeB);
  });

  let successCount = 0;
  let skipCount = 0;
  let errorCount = 0;
  let orderSeq = 0;

  for (let i = 0; i < dataRows.length; i++) {
    const row = dataRows[i];
    try {
      const barcode = cleanBarcode(row[idx.条码] || '');
      const productName = row[idx.品名] || '未知商品';
      const category = row[idx.类别] || '其他';
      const originalPrice = parseFloat(row[idx.原价] || '0');
      const salePrice = parseFloat(row[idx.售价] || '0');
      const quantity = parseFloat(row[idx.数量] || '0');
      const amount = parseFloat(row[idx.金额] || '0');
      const discountPercent = parseFloat(row[idx.折扣] || '100');
      const txType = row[idx.交易方式] || '销售';
      const cashierName = row[idx.收银员姓名] || '未知';
      const txTime = row[idx.交易时间] || '';
      const paymentMethod = row[idx.支付方式] || '未知';
      const originalAmount = parseFloat(row[idx.原价金额] || '0');

      // 跳过无效行
      if (!txTime || isNaN(amount)) {
        skipCount++;
        console.log(`⏭️  跳过第 ${i + 2} 行: 无效数据`);
        continue;
      }

      // 生成订单号
      orderSeq++;
      const orderNo = generateOrderNo(txTime, orderSeq);

      // 买家编号
      const buyerId = getCashierId(cashierName);

      // 订单状态
      const status = mapStatus(txType);

      // 折扣金额 = 原价金额 - 实际金额
      const discountAmount = Math.max(0, originalAmount - amount);

      // 支付方式
      const payMethod = mapPaymentMethod(paymentMethod);

      // 数量取绝对值（退货时数量为负）
      const absQuantity = Math.abs(quantity);

      // 创建 Order
      const order = await prisma.order.create({
        data: {
          orderNo,
          userId: 1,
          status,
          totalAmount: Math.abs(amount),
          freightAmount: 0,
          discountAmount,
          payAmount: amount,
          originalAmount: originalAmount || Math.abs(amount),
          finalAmount: Math.abs(amount),
          payTime: new Date(txTime),
          payType: null,
          receiver: buyerId,
          phone: '',
          province: '',
          city: '',
          district: '',
          address: '',
          remark: `线下POS导入 | 类别: ${category} | 条码: ${barcode}`,
          createdAt: new Date(txTime),
          paymentMethod: payMethod,
          paymentStatus: status === 7 ? 'REFUNDED' : 'SUCCESS',
        },
      });

      // 创建 OrderItem（productId 用已有商品，避免外键约束失败）
      const firstProduct = await prisma.product.findFirst({ orderBy: { id: 'asc' } });
      const fallbackProductId = firstProduct ? firstProduct.id : 1;

      await prisma.orderItem.create({
        data: {
          orderId: order.id,
          productId: fallbackProductId,
          productName,
          skuName: null,
          image: '',
          price: salePrice,
          quantity: absQuantity,
          totalPrice: Math.abs(amount),
        },
      });

      successCount++;
      if (successCount % 50 === 0 || successCount === 1) {
        console.log(`✅ 已导入 ${successCount}/${dataRows.length} 条 | 订单号: ${orderNo} | 商品: ${productName} | 金额: ¥${amount}`);
      }
    } catch (e: any) {
      errorCount++;
      console.error(`❌ 第 ${i + 2} 行导入失败: ${e.message}`);
    }
  }

  console.log('\n' + '='.repeat(60));
  console.log('📊 导入完成');
  console.log('='.repeat(60));
  console.log(`✅ 成功: ${successCount} 条`);
  console.log(`⏭️  跳过: ${skipCount} 条`);
  console.log(`❌ 失败: ${errorCount} 条`);
  console.log(`👤 收银员编号映射: ${cashierMap.size} 人`);
  cashierMap.forEach((id, name) => {
    console.log(`   ${name} → ${id}`);
  });
  console.log('='.repeat(60));
}

main()
  .catch((e) => {
    console.error('❌ 导入失败:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
