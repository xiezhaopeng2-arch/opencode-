import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const settings = [
    { key: 'siteName', value: '广西规划馆文创商城', group: 'base', label: '商城名称', type: 'string' },
    { key: 'siteLogo', value: '', group: 'base', label: '商城Logo', type: 'string' },
    { key: 'phone', value: '0771-12345678', group: 'base', label: '联系电话', type: 'string' },
    { key: 'email', value: 'service@example.com', group: 'base', label: '联系邮箱', type: 'string' },
    { key: 'address', value: '广西南宁市青秀区民族大道100号', group: 'base', label: '商城地址', type: 'string' },
    { key: 'defaultFreight', value: '10', group: 'freight', label: '默认运费', type: 'number' },
    { key: 'freeFreightAmount', value: '99', group: 'freight', label: '免运费门槛', type: 'number' },
    { key: 'wechatPayEnabled', value: 'true', group: 'payment', label: '微信支付开关', type: 'boolean' },
    { key: 'wechatAppId', value: '', group: 'payment', label: '微信AppId', type: 'string' },
    { key: 'wechatAppSecret', value: '', group: 'payment', label: '微信AppSecret', type: 'string' },
  ];

  for (const setting of settings) {
    await prisma.setting.upsert({
      where: { key: setting.key },
      update: {},
      create: setting,
    });
  }

  console.log('✅ Seed: Settings initialized');

  const adminPassword = await bcrypt.hash('admin123', 10);
  await prisma.admin.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      password: adminPassword,
      nickname: '超级管理员',
      role: 'superadmin',
      status: 1,
    },
  });

  console.log('✅ Seed: Admin initialized');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });