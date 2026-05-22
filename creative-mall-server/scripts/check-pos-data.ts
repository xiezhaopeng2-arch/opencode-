import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();

async function main() {
  const cats = await p.posSale.findMany({ select: { category: true }, distinct: ['category'] });
  console.log('POS categories:', cats.map(c => c.category));

  const prods = await p.posSale.findMany({ select: { productName: true, category: true }, distinct: ['productName'] });
  console.log('Unique products count:', prods.length);

  const dbCats = await p.category.findMany();
  console.log('DB categories:', dbCats.map(c => ({ id: c.id, name: c.name })));

  // Show first 20 products to understand the data
  const sample = prods.slice(0, 20);
  console.log('\nSample products:');
  sample.forEach(p2 => console.log(`  [${p2.category}] ${p2.productName}`));
}

main().catch(console.error).finally(() => p.$disconnect());
