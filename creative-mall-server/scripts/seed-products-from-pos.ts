import { PrismaClient } from '@prisma/client';

const p = new PrismaClient();

// 将POS分类名规范化（去空格、统一命名）
function normalizeCategoryName(name: string): string {
  return name.replace(/\s+/g, '').trim();
}

async function main() {
  console.log('开始从POS数据导入商品...\n');

  // 1. 获取POS数据中的所有唯一分类和产品
  const posCats = await p.posSale.findMany({
    select: { category: true },
    distinct: ['category'],
    orderBy: { category: 'asc' }
  });
  const posProducts = await p.posSale.groupBy({
    by: ['productName', 'category'],
    _avg: { sellingPrice: true, originalPrice: true, profitRate: true },
    _sum: { quantity: true, amount: true, profit: true },
    orderBy: { productName: 'asc' }
  });
  console.log(`POS数据: ${posCats.length} 个分类, ${posProducts.length} 个商品\n`);

  // 2. 获取现有分类
  const dbCats = await p.category.findMany();
  const dbCatNames = new Set(dbCats.map(c => c.name));

  // 3. 创建缺少的分类
  const catMap = new Map<string, number>(); // POS分类名 → 数据库分类ID
  dbCats.forEach(c => catMap.set(c.name, c.id));

  let newCatCount = 0;
  for (const pc of posCats) {
    const name = pc.category.trim();
    if (!name) continue;
    if (!catMap.has(name) && !dbCatNames.has(name)) {
      const newCat = await p.category.create({
        data: { name, status: 1, sort: dbCats.length + newCatCount + 1 }
      });
      catMap.set(name, newCat.id);
      dbCatNames.add(name);
      newCatCount++;
      console.log(`  新建分类: ${name} (id=${newCat.id})`);
    } else if (catMap.has(name)) {
      // 已存在映射
    } else {
      // 数据库有同名但不在catMap里（不可能发生，但防御）
      const existing = dbCats.find(c => c.name === name);
      if (existing) catMap.set(name, existing.id);
    }
  }
  console.log(`共新建 ${newCatCount} 个分类\n`);

  // 检查是否有POS分类没映射到数据库分类
  for (const pc of posCats) {
    const name = pc.category.trim();
    if (name && !catMap.has(name)) {
      // 创建它
      const newCat = await p.category.create({
        data: { name, status: 1, sort: 99 }
      });
      catMap.set(name, newCat.id);
      console.log(`  补充创建分类: ${name} (id=${newCat.id})`);
    }
  }

  // 4. 获取现有商品名，避免重复
  const existingProducts = await p.product.findMany({
    select: { name: true, categoryId: true }
  });
  const existingSet = new Set(existingProducts.map(ep => `${ep.name}|${ep.categoryId}`));

  // 5. 导入商品
  let imported = 0;
  let skipped = 0;

  for (const prod of posProducts) {
    const name = prod.productName.trim();
    if (!name) { skipped++; continue; }
    
    const catId = catMap.get(prod.category.trim());
    if (!catId) { skipped++; continue; }

    // 检查重复
    if (existingSet.has(`${name}|${catId}`)) { skipped++; continue; }

    const avgSellingPrice = prod._avg.sellingPrice ?? 0;
    const avgOriginalPrice = prod._avg.originalPrice ?? 0;
    const totalQuantity = Math.abs(prod._sum.quantity ?? 0);
    const totalSales = Math.abs(prod._sum.amount ?? 0);

    // tags 从分类名生成
    const tags = prod.category.trim();

    await p.product.create({
      data: {
        categoryId: catId,
        name,
        subtitle: '',
        price: Math.max(avgOriginalPrice, avgSellingPrice),
        salePrice: avgSellingPrice,
        stock: Math.max(totalQuantity, 100),
        sales: totalQuantity,
        images: '[]',
        content: '',
        tags,
        status: 1,
      }
    });
    imported++;
  }

  const totalProducts = await p.product.count();
  console.log(`导入完成。新建商品: ${imported}, 跳过(重复/空): ${skipped}, 总商品数: ${totalProducts}`);
}

main().catch(console.error).finally(() => p.$disconnect());
