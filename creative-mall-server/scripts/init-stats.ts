import { PrismaClient } from '@prisma/client';
import { statService } from '../src/services/statService';

const prisma = new PrismaClient();

/**
 * 初始化历史统计数据
 * 从项目开始日期至今的统计数据
 */
async function initHistoricalStats() {
  console.log('开始初始化历史统计数据...');

  try {
    // 设置项目开始日期（根据实际情况调整）
    const startDate = new Date('2024-01-01');
    const endDate = new Date();
    
    console.log(`计算统计日期范围: ${startDate.toISOString().split('T')[0]} 至 ${endDate.toISOString().split('T')[0]}`);
    
    // 清空现有统计数据（可选）
    console.log('清空现有统计数据...');
    await prisma.dailyStat.deleteMany({});
    await prisma.salesStat.deleteMany({});
    await prisma.userStat.deleteMany({});
    await prisma.productStat.deleteMany({});
    
    // 计算历史统计数据
    console.log('计算历史统计数据...');
    await statService.calculateHistoricalStats(startDate, endDate);
    
    console.log('历史统计数据初始化完成！');
    
    // 显示统计结果
    const salesCount = await prisma.salesStat.count();
    const userCount = await prisma.userStat.count();
    const productCount = await prisma.productStat.count();
    
    console.log(`统计结果:`);
    console.log(`- 销售统计记录: ${salesCount} 条`);
    console.log(`- 用户统计记录: ${userCount} 条`);
    console.log(`- 商品统计记录: ${productCount} 条`);
    
  } catch (error) {
    console.error('初始化历史统计数据失败:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

/**
 * 初始化今日统计数据
 */
async function initTodayStats() {
  console.log('开始初始化今日统计数据...');

  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    console.log(`计算今日统计数据: ${today.toISOString().split('T')[0]}`);
    
    await statService.calculateDailyStats(today);
    
    console.log('今日统计数据初始化完成！');
    
  } catch (error) {
    console.error('初始化今日统计数据失败:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

/**
 * 显示统计概览
 */
async function showStatsOverview() {
  console.log('显示统计概览...');

  try {
    const overview = await statService.getDashboardOverview();
    
    console.log('Dashboard概览:');
    console.log('今日数据:');
    console.log(`  订单数: ${overview.today.orderCount}`);
    console.log(`  销售额: ¥${overview.today.salesAmount.toFixed(2)}`);
    console.log(`  新增用户: ${overview.today.newUsers}`);
    console.log(`  在售商品: ${overview.today.productCount}`);
    
    console.log('昨日数据:');
    console.log(`  订单数: ${overview.yesterday.orderCount}`);
    console.log(`  销售额: ¥${overview.yesterday.salesAmount.toFixed(2)}`);
    console.log(`  新增用户: ${overview.yesterday.newUsers}`);
    console.log(`  在售商品: ${overview.yesterday.productCount}`);
    
    console.log('趋势:');
    console.log(`  订单趋势: ${overview.trends.orderTrend > 0 ? '+' : ''}${overview.trends.orderTrend.toFixed(2)}%`);
    console.log(`  销售趋势: ${overview.trends.salesTrend > 0 ? '+' : ''}${overview.trends.salesTrend.toFixed(2)}%`);
    console.log(`  用户趋势: ${overview.trends.userTrend > 0 ? '+' : ''}${overview.trends.userTrend.toFixed(2)}%`);
    
  } catch (error) {
    console.error('显示统计概览失败:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// 命令行参数处理
const args = process.argv.slice(2);
const command = args[0];

async function main() {
  switch (command) {
    case 'historical':
      await initHistoricalStats();
      break;
    case 'today':
      await initTodayStats();
      break;
    case 'overview':
      await showStatsOverview();
      break;
    default:
      console.log('用法:');
      console.log('  npm run stats:init historical  - 初始化历史统计数据');
      console.log('  npm run stats:init today       - 初始化今日统计数据');
      console.log('  npm run stats:init overview    - 显示统计概览');
      console.log('');
      console.log('示例:');
      console.log('  npx ts-node scripts/init-stats.ts historical');
      console.log('  npx ts-node scripts/init-stats.ts today');
      console.log('  npx ts-node scripts/init-stats.ts overview');
      break;
  }
}

main().catch(console.error);