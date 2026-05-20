import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// 分类层级定义
const categoryTree = [
  // 父类：文创类（及其子类）
  {
    name: '文创类',
    icon: null,
    sort: 1,
    children: [
      { name: '酸野毛绒文创', icon: null, sort: 1 },
      { name: '恐龙文创', icon: null, sort: 2 },
      { name: '一纸文创', icon: null, sort: 3 },
      { name: '场馆文创', icon: null, sort: 4 },
      { name: '物尘谜文创', icon: null, sort: 5 },
    ],
  },
  // 独立一级分类
  { name: '香氛类', icon: null, sort: 2 },
  { name: '非遗类', icon: null, sort: 3 },
  { name: 'SLOW里系列', icon: null, sort: 4 },
  { name: '伴手礼', icon: null, sort: 5 },
  { name: '四季流年', icon: null, sort: 6 },
  { name: '广西美术馆类', icon: null, sort: 7 },
  { name: '桂韵生花系列', icon: null, sort: 8 },
  { name: '城市系列', icon: null, sort: 9 },
  { name: '格橘系列', icon: null, sort: 10 },
];

async function main() {
  console.log('🚀 开始录入商品分类...\n');

  let totalCreated = 0;
  let totalSkipped = 0;

  for (const cat of categoryTree) {
    // 检查父分类是否已存在
    let parent = await prisma.category.findFirst({
      where: { name: cat.name, parentId: null },
    });

    if (parent) {
      totalSkipped++;
      console.log(`⏭️  一级分类已存在: ${cat.name} (ID: ${parent.id})`);
    } else {
      // 创建父分类
      parent = await prisma.category.create({
        data: {
          name: cat.name,
          icon: cat.icon,
          parentId: null,
          sort: cat.sort,
          status: 1,
        },
      });
      totalCreated++;
      console.log(`✅ 一级分类: ${cat.name} (ID: ${parent.id})`);
    }

    // 创建子分类
    if (cat.children) {
      for (const child of cat.children) {
        const existing = await prisma.category.findFirst({
          where: { name: child.name, parentId: parent.id },
        });
        if (existing) {
          totalSkipped++;
          console.log(`   └─ ⏭️  子分类已存在: ${child.name}`);
        } else {
          await prisma.category.create({
            data: {
              name: child.name,
              icon: child.icon,
              parentId: parent.id,
              sort: child.sort,
              status: 1,
            },
          });
          totalCreated++;
          console.log(`   └─ ✅ 子分类: ${child.name}`);
        }
      }
    }
  }

  console.log(`\n🎉 分类录入完成！新建 ${totalCreated} 个，跳过 ${totalSkipped} 个已存在分类`);

  // 验证结果
  const tree = await prisma.category.findMany({
    orderBy: [{ parentId: 'asc' }, { sort: 'asc' }],
    select: { id: true, name: true, parentId: true, sort: true, status: true },
  });

  console.log('\n📋 分类树预览:');
  const roots = tree.filter((c) => c.parentId === null);
  const children = tree.filter((c) => c.parentId !== null);
  for (const root of roots) {
    const kids = children.filter((c) => c.parentId === root.id);
    if (kids.length > 0) {
      console.log(`  ${root.name}`);
      kids.forEach((k) => console.log(`    ├─ ${k.name}`));
    } else {
      console.log(`  ${root.name}`);
    }
  }
}

main()
  .catch((e) => {
    console.error('❌ 录入失败:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
