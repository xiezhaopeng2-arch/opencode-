import { PrismaClient } from '@prisma/client';
import { identifyPriceChanges } from '../src/services/elasticityCalculator';

const prisma = new PrismaClient();

async function main() {
  const startDate = new Date('2026-03-01');
  const endDate = new Date('2026-04-30');

  console.log('Identifying price changes between', startDate, 'and', endDate);

  const events = await identifyPriceChanges(startDate, endDate);

  console.log('\nPrice change events found:', events.length);

  if (events.length > 0) {
    console.log('\nFirst 5 events:');
    events.slice(0, 5).forEach(e => {
      console.log(`  ${e.productName} (${e.categoryName}): ${e.oldPrice} -> ${e.newPrice}, qty: ${e.beforeQty} -> ${e.afterQty}`);
    });
  }

  await prisma.$disconnect();
}

main().catch(console.error);