import Router from 'koa-router';
import { diagnose } from '../services/retailDiagnosisService';
import { retailEngine } from '../services/retail-engine.service';
import { success, fail } from '../utils/response';
import { adminAuth } from '../middlewares/auth';
import {
  getAllCategoryElasticities,
  getCategoryElasticity,
  runElasticityUpdate,
} from '../services/elasticityCalculator';
import {
  aggregateBaseline,
  getAllBaselines,
  getBaselineById,
  setActiveBaseline,
  getActiveBaseline,
} from '../services/retailBaselineService';
import { RETAIL_CONFIG } from '../config/retail-ai.config';

const router = new Router({ prefix: '/api/retail' });

router.use(adminAuth);

router.post('/diagnosis', async (ctx) => {
  try {
    const { startDate, endDate, forceReload } = ctx.request.body as any;
    const start = startDate ? new Date(startDate) : new Date(Date.now() - RETAIL_CONFIG.analysis.defaultDays * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate) : new Date();
    const result = await diagnose(start, end, forceReload === true);
    // 展平 diagnosis 嵌套结构，使前端可直接访问 financialHealth 等字段
    const { source, message, diagnosis } = result;
    return success(ctx, { source, message, ...diagnosis });
  } catch (err: any) {
    console.error('[RetailAI] Diagnosis failed:', err.message);
    return fail(ctx, 'AI诊断服务内部错误', 500);
  }
});

router.get('/matrix', async (ctx) => {
  try {
    const { startDate, endDate } = ctx.query;
    const start = startDate ? new Date(String(startDate)) : new Date(Date.now() - RETAIL_CONFIG.analysis.defaultDays * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(String(endDate)) : new Date();
    const matrix = await retailEngine.getCompressedMatrix(start, end);
    return success(ctx, matrix);
  } catch (err: any) {
    console.error('[RetailAI] Matrix generation failed:', err.message, err.stack);
    const msg = err && err.message ? err.message : String(err);
    return fail(ctx, '数仓压缩数据生成失败: ' + msg.substring(0, 100), 500);
  }
});

router.get('/abc', async (ctx) => {
  try {
    const start = new Date(Date.now() - RETAIL_CONFIG.analysis.defaultDays * 24 * 60 * 60 * 1000);
    const end = new Date();
    const data = await retailEngine.calcABCMatrix(start, end);
    return success(ctx, data);
  } catch (err: any) {
    return fail(ctx, 'ABC矩阵计算失败', 500);
  }
});

router.get('/traffic', async (ctx) => {
  try {
    const start = new Date(Date.now() - RETAIL_CONFIG.analysis.defaultDays * 24 * 60 * 60 * 1000);
    const end = new Date();
    const data = await retailEngine.calcTrafficPattern(start, end);
    return success(ctx, data);
  } catch (err: any) {
    return fail(ctx, '流量模式计算失败', 500);
  }
});

router.get('/basket', async (ctx) => {
  try {
    const start = new Date(Date.now() - RETAIL_CONFIG.analysis.defaultDays * 24 * 60 * 60 * 1000);
    const end = new Date();
    const data = await retailEngine.calcBasketCorrelation(start, end);
    return success(ctx, data);
  } catch (err: any) {
    return fail(ctx, '购物篮分析计算失败', 500);
  }
});

router.get('/promo', async (ctx) => {
  try {
    const start = new Date(Date.now() - RETAIL_CONFIG.analysis.defaultDays * 24 * 60 * 60 * 1000);
    const end = new Date();
    const data = await retailEngine.calcPromoElasticity(start, end);
    return success(ctx, data);
  } catch (err: any) {
    return fail(ctx, '促销弹性分析计算失败', 500);
  }
});

router.get('/refunds', async (ctx) => {
  try {
    const start = new Date(Date.now() - RETAIL_CONFIG.analysis.defaultDays * 24 * 60 * 60 * 1000);
    const end = new Date();
    const data = await retailEngine.calcRefundAlerts(start, end);
    return success(ctx, data);
  } catch (err: any) {
    return fail(ctx, '退款预警计算失败', 500);
  }
});

router.get('/summary', async (ctx) => {
  try {
    const { startDate, endDate } = ctx.query;
    const start = startDate ? new Date(String(startDate)) : new Date(Date.now() - RETAIL_CONFIG.analysis.defaultDays * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(String(endDate)) : new Date();
    const data = await retailEngine.calcAggregatedSummary(start, end);
    return success(ctx, data);
  } catch (err: any) {
    console.error('[RetailAI] AggregatedSummary failed:', err.message);
    return fail(ctx, '大盘汇总计算失败', 500);
  }
});

router.get('/elasticity', async (ctx) => {
  try {
    const { categoryName } = ctx.query;
    if (categoryName) {
      const result = await getCategoryElasticity(String(categoryName));
      if (!result) return fail(ctx, '品类不存在', 404);
      return success(ctx, result);
    }
    const result = await getAllCategoryElasticities();
    return success(ctx, result);
  } catch (err: any) {
    return fail(ctx, '弹性系数查询失败', 500);
  }
});

router.post('/elasticity/calculate', async (ctx) => {
  try {
    const { baselineId } = ctx.request.body as any;
    if (!baselineId) return fail(ctx, 'baselineId 为必填项', 400);
    const results = await runElasticityUpdate(baselineId);
    return success(ctx, results);
  } catch (err: any) {
    return fail(ctx, err.message || '弹性系数计算失败', 500);
  }
});

router.post('/baselines', async (ctx) => {
  try {
    const { startDate, endDate, description } = ctx.request.body as any;
    if (!startDate || !endDate) return fail(ctx, 'startDate 和 endDate 为必填项', 400);
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) return fail(ctx, '日期格式无效', 400);
    if (start > end) return fail(ctx, '开始日期不能晚于结束日期', 400);
    const result = await aggregateBaseline({ startDate: start, endDate: end, description });
    return success(ctx, result);
  } catch (err: any) {
    return fail(ctx, err.message || '基线聚合失败', 500);
  }
});

router.get('/baselines', async (ctx) => {
  try {
    const baselines = await getAllBaselines();
    return success(ctx, baselines);
  } catch (err: any) {
    return fail(ctx, '基线列表查询失败', 500);
  }
});

router.get('/baselines/active', async (ctx) => {
  try {
    const baseline = await getActiveBaseline();
    if (!baseline) return success(ctx, null);
    return success(ctx, baseline);
  } catch (err: any) {
    return fail(ctx, '激活基线查询失败', 500);
  }
});

router.get('/baselines/:id', async (ctx) => {
  try {
    const baseline = await getBaselineById(ctx.params.id);
    if (!baseline) return fail(ctx, '基线不存在', 404);
    return success(ctx, baseline);
  } catch (err: any) {
    return fail(ctx, '基线查询失败', 500);
  }
});

router.patch('/baselines/:id/activate', async (ctx) => {
  try {
    await setActiveBaseline(ctx.params.id);
    return success(ctx, { message: '基线已激活' });
  } catch (err: any) {
    return fail(ctx, '基线激活失败', 500);
  }
});

router.get('/promo-roi', async (ctx) => {
  try {
    const { startDate, endDate } = ctx.query;
    const start = startDate ? new Date(String(startDate)) : new Date(Date.now() - RETAIL_CONFIG.analysis.defaultDays * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(String(endDate)) : new Date();
    const data = await retailEngine.calcPromoROI(start, end);
    return success(ctx, data);
  } catch (err: any) {
    console.error('[RetailAI] PromoROI failed:', err.message);
    return fail(ctx, '促销ROI计算失败', 500);
  }
});

export default router;