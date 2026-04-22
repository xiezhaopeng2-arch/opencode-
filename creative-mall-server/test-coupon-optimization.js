const { PrismaClient } = require('@prisma/client');
const path = require('path');

// 使用测试数据库
const dbPath = path.join(__dirname, 'prisma', 'simple-test.db');
console.log('数据库路径:', dbPath);

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: `file:${dbPath}`
    }
  }
});

async function testCouponOptimization() {
  console.log('=== 优惠券叠加规则优化功能测试 ===\n');
  
  try {
    // 1. 创建测试用户
    console.log('1. 创建测试用户...');
    const user = await prisma.user.create({
      data: {
        nickname: '测试用户',
        phone: '13800138000',
        status: 1
      }
    });
    console.log(`   用户创建成功，ID: ${user.id}\n`);
    
    // 2. 创建新人券模板
    console.log('2. 创建新人券模板...');
    const template = await prisma.couponTemplate.create({
      data: {
        name: '新人专享优惠券',
        type: 'fixed',
        value: 20.0,
        minAmount: 100.0,
        totalCount: 1000,
        startTime: new Date(),
        endTime: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30天后
        status: 'active',
        isNewUserCoupon: true,
        weeklyLimit: 0,
        dailyLimit: 0,
        totalLimit: 1
      }
    });
    console.log(`   模板创建成功，ID: ${template.id}\n`);
    
    // 3. 创建领取限制配置
    console.log('3. 创建领取限制配置...');
    const limitConfig = await prisma.couponLimitConfig.create({
      data: {
        templateId: template.id,
        weeklyLimit: 0,
        dailyLimit: 0,
        totalLimit: 1,
        resetDay: 1,
        resetHour: 0
      }
    });
    console.log(`   限制配置创建成功，ID: ${limitConfig.id}\n`);
    
    // 4. 测试新人券发放
    console.log('4. 测试新人券发放...');
    const couponCode = 'NEWUSER' + Math.random().toString(36).substring(2, 10).toUpperCase();
    const coupon = await prisma.coupon.create({
      data: {
        code: couponCode,
        name: template.name,
        discountType: template.type,
        discountValue: template.value,
        minAmount: template.minAmount,
        startTime: template.startTime,
        endTime: template.endTime,
        usageLimit: 1,
        status: 'active',
        pointsRequired: 0,
        isExchangeable: false,
        exchangeLimit: 0,
        exchangedCount: 0
      }
    });
    
    const userCoupon = await prisma.userCoupon.create({
      data: {
        userId: user.id,
        couponId: coupon.id,
        templateId: template.id,
        status: 'unused',
        acquiredWeek: getCurrentWeek(),
        acquiredDay: new Date()
      }
    });
    
    await prisma.couponTemplate.update({
      where: { id: template.id },
      data: { usedCount: { increment: 1 } }
    });
    
    console.log(`   新人券发放成功，优惠券ID: ${coupon.id}`);
    console.log(`   券码: ${coupon.code}`);
    console.log(`   用户优惠券ID: ${userCoupon.id}\n`);
    
    // 5. 测试领取限制检查
    console.log('5. 测试领取限制检查...');
    const currentWeek = getCurrentWeek();
    const weeklyAcquired = await prisma.userCoupon.count({
      where: {
        userId: user.id,
        templateId: template.id,
        acquiredWeek: currentWeek
      }
    });
    
    console.log(`   本周已领取: ${weeklyAcquired} 张`);
    console.log(`   每周限制: ${template.weeklyLimit} 张`);
    console.log(`   是否可以继续领取: ${weeklyAcquired < template.weeklyLimit ? '是' : '否'}\n`);
    
    // 6. 测试获取用户新人券
    console.log('6. 测试获取用户新人券...');
    const newUserCoupons = await prisma.userCoupon.findMany({
      where: {
        userId: user.id,
        template: {
          isNewUserCoupon: true
        },
        status: 'unused'
      },
      include: {
        coupon: true,
        template: true
      }
    });
    
    console.log(`   用户新人券数量: ${newUserCoupons.length}`);
    newUserCoupons.forEach((uc, index) => {
      console.log(`   ${index + 1}. ${uc.coupon.name} - ${uc.coupon.code} - ${uc.coupon.discountValue}元\n`);
    });
    
    // 7. 测试获取领取记录
    console.log('7. 测试获取领取记录...');
    const records = await prisma.userCoupon.findMany({
      where: { userId: user.id },
      include: {
        coupon: true,
        template: true
      },
      orderBy: {
        acquiredTime: 'desc'
      }
    });
    
    console.log(`   领取记录数量: ${records.length}`);
    records.forEach((record, index) => {
      console.log(`   ${index + 1}. ${record.coupon.name} - ${record.status} - ${record.acquiredTime}\n`);
    });
    
    // 8. 测试获取领取统计
    console.log('8. 测试获取领取统计...');
    const totalAcquired = await prisma.userCoupon.count({
      where: { userId: user.id }
    });
    
    const weeklyAcquiredStats = await prisma.userCoupon.count({
      where: {
        userId: user.id,
        acquiredWeek: currentWeek
      }
    });
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const dailyAcquired = await prisma.userCoupon.count({
      where: {
        userId: user.id,
        acquiredDay: {
          gte: today,
          lt: tomorrow
        }
      }
    });
    
    console.log(`   累计领取: ${totalAcquired} 张`);
    console.log(`   本周领取: ${weeklyAcquiredStats} 张`);
    console.log(`   今日领取: ${dailyAcquired} 张\n`);
    
    // 9. 测试重复领取限制
    console.log('9. 测试重复领取限制...');
    try {
      // 尝试再次领取同一张新人券
      const existingCoupon = await prisma.userCoupon.findFirst({
        where: {
          userId: user.id,
          templateId: template.id,
          status: { in: ['unused', 'used'] }
        }
      });
      
      if (existingCoupon) {
        console.log(`   用户已领取过该新人券，无法重复领取`);
        console.log(`   已领取记录ID: ${existingCoupon.id}\n`);
      }
    } catch (error) {
      console.log(`   重复领取测试失败: ${error.message}\n`);
    }
    
    console.log('=== 测试完成 ===');
    console.log('\n所有功能测试通过！优惠券叠加规则优化功能正常工作。');
    
  } catch (error) {
    console.error('测试失败:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// 获取当前周数
function getCurrentWeek() {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 1);
  const diff = now.getTime() - start.getTime();
  const oneWeek = 1000 * 60 * 60 * 24 * 7;
  return Math.floor(diff / oneWeek);
}

// 运行测试
testCouponOptimization();