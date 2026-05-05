const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const count = await prisma.product.count();
  console.log('商品总数:', count);
  
  if (count > 0) {
    const products = await prisma.product.findMany({ 
      take: 5,
      select: {
        id: true,
        name: true,
        images: true,
        price: true,
        salePrice: true,
        stock: true,
        status: true
      }
    });
    console.log('前5个商品:');
    products.forEach(p => {
      console.log(`  ID: ${p.id}, 名称: ${p.name}, 图片: ${p.images}, 价格: ${p.price}, 销售价: ${p.salePrice}, 库存: ${p.stock}, 状态: ${p.status}`);
    });
  } else {
    console.log('数据库中没有商品数据');
  }
}

main()
  .catch((e) => {
    console.error('错误:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });