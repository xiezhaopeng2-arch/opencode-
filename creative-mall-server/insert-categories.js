const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('检查分类数据...');
  
  const count = await prisma.category.count();
  console.log(`当前分类数量: ${count}`);
  
  if (count === 0) {
    console.log('插入默认分类...');
    
    const categories = [
      { name: '文创袋类', icon: '', parentId: null, sort: 1, status: 1 },
      { name: '纪念品', icon: '', parentId: null, sort: 2, status: 1 },
      { name: '文具', icon: '', parentId: null, sort: 3, status: 1 },
      { name: '特产', icon: '', parentId: null, sort: 4, status: 1 },
    ];
    
    for (const category of categories) {
      await prisma.category.create({ data: category });
      console.log(`创建分类: ${category.name}`);
    }
    
    console.log('默认分类插入完成');
  } else {
    console.log('分类数据已存在，跳过插入');
    
    // 显示现有分类
    const categories = await prisma.category.findMany();
    console.log('现有分类:');
    categories.forEach(cat => {
      console.log(`  ID: ${cat.id}, 名称: ${cat.name}`);
    });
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