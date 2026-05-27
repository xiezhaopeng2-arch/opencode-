import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Find products that have been sold at different prices
  const priceVariations = await prisma.$queryRaw`
    SELECT
      productName,
      MIN(sellingPrice) as minPrice,
      MAX(sellingPrice) as maxPrice,
      COUNT(DISTINCT sellingPrice) as priceCount,
      COUNT(*) as totalSales
    FROM pos_sales
    WHERE transactionType = '销售' AND quantity > 0
    GROUP BY productName
    HAVING COUNT(DISTINCT sellingPrice) > 1
    ORDER BY totalSales DESC
    LIMIT 20
  `;

  console.log('Products with multiple selling prices:');
  (priceVariations as any[]).forEach((row: any) => {
    console.log(`  ${row.productName}: ${row.priceCount} prices (${row.minPrice} - ${row.maxPrice}), ${row.totalSales} sales`);
  });

  await prisma.$disconnect();
}

main().catch(console.error);