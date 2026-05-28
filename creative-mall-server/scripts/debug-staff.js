const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
p.posSale.groupBy({
  by: ['transactionType'],
  _count: { id: true },
  where: { quantity: { gt: 0 } }
}).then(r => {
  console.log('=== transactionType 分布 ===');
  r.forEach(i => console.log(i.transactionType, i._count.id));
  p.$disconnect();
}).catch(e => { console.error(e); p.$disconnect(); });