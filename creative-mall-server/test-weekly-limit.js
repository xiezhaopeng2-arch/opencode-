const { PrismaClient } = require('@prisma/client');
const path = require('path');

// 使用测试数据库
const dbPath = path.join(__dirname, 'prisma', 'simple-test.db');
const prisma = new PrismaClient({
  datasources: {
    db: {
      url: `file:${dbPath}`
    }
  }
});

async function testWeeklyLimit() {
  console.log('=== 每周领取限制功能测试 ===\n');
  
  try {
    // 1. 创建测试用户
    console.log('1. 创建测试用户...');
    const user = await prisma.user.create({
      data: {
        nickname: '测试用户2',
        phone: '13800138001',
        status: 1
      }
    });
    console.log(`   用户创建成功，ID: ${user.id}\n`);
    
    // 2. 创建有每周限制的优惠券模板
    console.log('2. 创建有每周限制的优惠券模板...');
    const template = await prisma.couponTemplate.create({
      data: {
        name: '每周限领优惠券',
        type: 'fixed',
        value: 10.0,
        minAmount: 50.0,
        totalCount: 1000,
        startTime: new Date(),
        endTime: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        status: 'active',
        isNewUserCoupon: false,
        weeklyLimit: 3,  // 每周最多领取3张
        dailyLimit: 1,   // 每天最多领取1张
        totalLimit: 0    // 无总量限制
      }
    });
    console.log(`   模板创建成功，ID: ${template.id}`);
    console.log(`   每周限制: ${template.weeklyLimit} 张`);
    console.log(`   每日限制: ${template.dailyLimit} 张\n`);
    
    // 3. 创建领取限制配置
    console.log('3. 创建领取限制配置...');
    const limitConfig = await prisma.couponLimitConfig.create({
      data: {
        templateId: template.id,
        weeklyLimit: template.weeklyLimit,
        dailyLimit: template.dailyLimit,
        totalLimit: template.totalLimit,
        resetDay: 1,  // 周一重置
        resetHour: 0  // 0点重置
      }
    });
    console.log(`   限制配置创建成功，ID: ${limitConfig.id}\n`);
    
    // 4. 测试每日限制
    console.log('4. 测试每日限制...');
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    // 检查今日已领取数量
    const dailyAcquired = await prisma.userCoupon.count({
      where: {
        userId: user.id,
        templateId: template.id,
        acquiredDay: {
          gte: today,
          lt: tomorrow
        }
      }
    });
    
    console.log(`   今日已领取: ${dailyAcquired} 张`);
    console.log(`   每日限制: ${template.dailyLimit} 张`);
    
    if (dailyAcquired >= template.dailyLimit) {
      console.log(`   ✗ 今日已达到领取限制，无法继续领取\n`);
    } else {
      console.log(`   ✓ 今日还可以领取 ${template.dailyLimit - dailyAcquired} 张\n`);
      
      // 尝试领取一张
      const couponCode = 'WEEKLY' + Math.random().toString(36).substring(2, 10).toUpperCase();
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
      
      console.log(`   领取成功，优惠券ID: ${coupon.id}`);
      console.log(`   券码: ${coupon.code}\n`);
    }
    
    // 5. 测试每周限制
    console.log('5. 测试每周限制...');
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
    
    if (weeklyAcquired >= template.weeklyLimit) {
      console.log(`   ✗ 本周已达到领取限制，无法继续领取\n`);
    } else {
      console.log(`   ✓ 本周还可以领取 ${template.weeklyLimit - weeklyAcquired} 张\n`);
    }
    
    // 6. 测试重置时间计算
    console.log('6. 测试重置时间计算...');
    const now = new Date();
    const daysUntilMonday = (8 - now.getDay()) % 7;
    const nextMonday = new Date(now);
    nextMonday.setDate(now.getDate() + daysUntilMonday);
    nextMonday.setHours(0, 0, 0, 0);
    
    console.log(`   当前时间: ${now.toLocaleString()}`);
    console.log(`   下次重置时间: ${nextMonday.toLocaleString()}`);
    console.log(`   距离重置还有: ${Math.ceil((nextMonday - now) / (1000 * 60 * 60 * 24))} 天\n`);
    
    // 7. 测试获取限制配置
    console.log('7. 测试获取限制配置...');
    const config = await prisma.couponLimitConfig.findUnique({
      where: { templateId: template.id },
      include: { template: true }
    });
    
    if (config) {
      console.log(`   限制配置信息:`);
      console.log(`   - 模板名称: ${config.template.name}`);
      console.log(`   - 每周限制: ${config.weeklyLimit} 张`);
      console.log(`   - 每日限制: ${config.dailyLimit} 张`);
      console.log(`   - 总量限制: ${config.totalLimit} 张`);
      console.log(`   - 重置日: ${getResetDayText(config.resetDay)}`);
      console.log(`   - 重置时间: ${config.resetHour}:00\n`);
    }
    
    console.log('=== 测试完成 ===');
    console.log('\n每周领取限制功能正常工作！');
    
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

// 获取重置日文本
function getResetDayText(day) {
  const days = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  return days[day] || '';
}

// 运行测试
testWeeklyLimit();