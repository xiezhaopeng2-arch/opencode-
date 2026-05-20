import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const start = new Date('2026-04-19T00:00:00');
  const end = new Date('2026-04-19T23:59:59');

  const total = await prisma.order.count({
    where: {
      orderNo: { startsWith: 'POS' },
      createdAt: { gte: start, lte: end },
    },
  });
  console.log(`4-19 总订单数: ${total}`);

  const sales = await prisma.order.count({
    where: {
      orderNo: { startsWith: 'POS' },
      createdAt: { gte: start, lte: end },
      status: 4,
    },
  });
  console.log(`4-19 销售订单 (status=4): ${sales}`);

  const refund = await prisma.order.count({
    where: {
      orderNo: { startsWith: 'POS' },
      createdAt: { gte: start, lte: end },
      status: 7,
    },
  });
  console.log(`4-19 退货订单 (status=7): ${refund}`);

  const amount = await prisma.order.aggregate({
    where: {
      orderNo: { startsWith: 'POS' },
      createdAt: { gte: start, lte: end },
      status: { in: [2, 3, 4] },
    },
    _sum: { payAmount: true },
  });
  console.log(`4-19 销售额 (status in 2,3,4): ¥${(amount._sum.payAmount || 0).toFixed(2)}`);

  // 查看销售详情 API 返回的 4-19 数据
  const apiOrders = await prisma.order.count({
    where: {
      orderNo: { startsWith: 'POS' },
      createdAt: { gte: start, lte: end },
      status: { in: [2, 3, 4] },
    },
  });
  console.log(`4-19 API 查询 (status in 2,3,4): ${apiOrders}`);
}

main().finally(() => prisma.$disconnect());
