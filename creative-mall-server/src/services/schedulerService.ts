import cron from 'node-cron';
import { statService } from './statService';
import { orderTimeoutService } from './orderTimeoutService';

export const schedulerService = {
  /**
   * 初始化定时任务
   */
  init() {
    console.log('初始化定时任务...');

    // 每天凌晨1点执行昨日统计数据计算
    cron.schedule('0 1 * * *', async () => {
      console.log('开始计算昨日统计数据...');
      try {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        await statService.calculateDailyStats(yesterday);
        console.log('昨日统计数据计算完成');
      } catch (error) {
        console.error('昨日统计数据计算失败:', error);
      }
    });

    // 每周一凌晨2点执行上周数据汇总
    cron.schedule('0 2 * * 1', async () => {
      console.log('开始计算上周统计数据...');
      try {
        const lastWeekStart = new Date();
        lastWeekStart.setDate(lastWeekStart.getDate() - 7);
        const lastWeekEnd = new Date();
        lastWeekEnd.setDate(lastWeekEnd.getDate() - 1);
        await statService.calculateHistoricalStats(lastWeekStart, lastWeekEnd);
        console.log('上周统计数据计算完成');
      } catch (error) {
        console.error('上周统计数据计算失败:', error);
      }
    });

    // 每分钟检查一次超时订单
    cron.schedule('* * * * *', async () => {
      try {
        await orderTimeoutService.checkTimeoutOrders();
      } catch (error) {
        console.error('检查超时订单失败:', error);
      }
    });

    console.log('定时任务初始化完成');
  },

  /**
   * 手动触发统计计算
   */
  async triggerCalculation(date?: Date) {
    const targetDate = date || new Date();
    targetDate.setHours(0, 0, 0, 0);
    
    console.log(`手动触发统计计算: ${targetDate.toISOString().split('T')[0]}`);
    await statService.calculateDailyStats(targetDate);
    console.log('统计计算完成');
  },

  /**
   * 批量计算历史统计数据
   */
  async calculateHistoricalRange(startDate: Date, endDate: Date) {
    console.log(`开始计算历史统计数据: ${startDate.toISOString().split('T')[0]} 至 ${endDate.toISOString().split('T')[0]}`);
    await statService.calculateHistoricalStats(startDate, endDate);
    console.log('历史统计数据计算完成');
  },
};