import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const baseline = await prisma.simBaseline.upsert({
    where: { id: 'default-baseline' },
    update: {
      description: 'Default baseline for POS sales analysis',
      startDate: new Date('2026-03-01'),
      endDate: new Date('2026-04-30'),
    },
    create: {
      id: 'default-baseline',
      version: 'default',
      description: 'Default baseline for POS sales analysis',
      startDate: new Date('2026-03-01'),
      endDate: new Date('2026-04-30'),
      totalRevenue: 0,
      totalCost: 0,
      totalProfit: 0,
      totalOrders: 0,
      avgOrderValue: 0,
      averageMargin: 0,
      categoryStats: {},
      productStats: {},
      isActive: true
    }
  });

  console.log('Baseline updated:', baseline.id);
  console.log('Date range:', baseline.startDate.toISOString().split('T')[0], '-', baseline.endDate.toISOString().split('T')[0]);

  await prisma.$disconnect();
}

main().catch(console.error);