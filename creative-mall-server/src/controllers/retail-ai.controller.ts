import { Context } from 'koa';
import { retailEngine } from '../services/retail-engine.service';
import { diagnose } from '../services/retailDiagnosisService';
import { success, fail } from '../utils/response';
import { RETAIL_CONFIG } from '../config/retail-ai.config';

/* ===== 错误码 ===== */

const ERR = {
  DB_QUERY_FAILED:    { code: 'RETAIL_DB_QUERY_FAILED',    status: 500 },
  AI_DIAGNOSIS_FAILED:{ code: 'RETAIL_AI_DIAGNOSIS_FAILED',status: 500 },
  INVALID_DATE:       { code: 'RETAIL_INVALID_DATE',        status: 400 },
  INTERNAL_ERROR:     { code: 'RETAIL_INTERNAL_ERROR',      status: 500 },
};

function parseDateRange(query: Record<string, unknown>) {
  const { startDate, endDate } = query;
  const start = startDate
    ? new Date(String(startDate))
    : new Date(Date.now() - RETAIL_CONFIG.analysis.defaultDays * 24 * 60 * 60 * 1000);
  const end = endDate ? new Date(String(endDate)) : new Date();

  if (isNaN(start.getTime()) || isNaN(end.getTime())) {
    return { start: null, end: null, error: ERR.INVALID_DATE };
  }
  return { start, end, error: null };
}

/* ===== 控制器 ===== */

/**
 * POST /api/retail/diagnosis
 * 获取 AI 商业诊断（统一走 retailDiagnosisService）
 */
export async function getRetailDiagnosis(ctx: Context) {
  try {
    const { start, end, error } = parseDateRange(ctx.query);
    if (error) return fail(ctx, '日期格式错误', error.status, error.code);

    const forceReload = ctx.query.forceReload === 'true';
    const result = await diagnose(start!, end!, forceReload);

    // 后处理：新 Prompt 自带禁词表，已禁止退货率≥25%时推荐"打折卖掉"/"打包卖"
    // 此处保留兜底检查：如果 AI 仍然给出了"打折"建议且对应品退货率高，追加警告
    const slowProds = result.matrix.summary?.slowMovingProducts || [];
    const highRefundNames = new Set(slowProds.filter(p => (p.refundRate ?? 0) >= 25).map(p => p.name));
    if (highRefundNames.size > 0 && result.diagnosis.suggestions) {
      result.diagnosis.suggestions = result.diagnosis.suggestions.map(s => {
        const mentionsHighRefund = [...highRefundNames].some(n => s.text.includes(n));
        if (mentionsHighRefund && (s.text.includes('打折') || s.text.includes('打包卖'))) {
          return { ...s, text: s.text + ' ⚠️ 系统提示：该品退货率偏高，建议先检查质量再决定' };
        }
        return s;
      });
    }

    // 扁平化返回：把 diagnosis 字段展开到顶层（兼容旧版 API 格式）
    return success(ctx, {
      source: result.source,
      message: (result as any).message,
      ...result.diagnosis,
    });
  } catch (err: any) {
    console.error('[RetailAI] Diagnosis failed:', err.message);
    return fail(ctx, 'AI诊断服务内部错误', ERR.AI_DIAGNOSIS_FAILED.status, ERR.AI_DIAGNOSIS_FAILED.code);
  }
}

/**
 * GET /api/retail/matrix
 * 获取压缩分析矩阵
 */
export async function getRetailMatrix(ctx: Context) {
  try {
    const { start, end, error } = parseDateRange(ctx.query);
    if (error) return fail(ctx, '日期格式错误', error.status, error.code);

    const matrix = await retailEngine.getCompressedMatrix(start!, end!);
    return success(ctx, matrix);
  } catch (err: any) {
    console.error('[RetailAI] Matrix generation failed:', err.message);
    return fail(ctx, '数仓压缩数据生成失败', ERR.DB_QUERY_FAILED.status, ERR.DB_QUERY_FAILED.code);
  }
}

/**
 * GET /api/retail/summary
 * 大盘汇总算子
 */
export async function getAggregatedSummary(ctx: Context) {
  try {
    const { start, end, error } = parseDateRange(ctx.query);
    if (error) return fail(ctx, '日期格式错误', error.status, error.code);

    const data = await retailEngine.calcAggregatedSummary(start!, end!);
    return success(ctx, data);
  } catch (err: any) {
    console.error('[RetailAI] AggregatedSummary failed:', err.message);
    return fail(ctx, '大盘汇总计算失败', ERR.DB_QUERY_FAILED.status, ERR.DB_QUERY_FAILED.code);
  }
}

/**
 * GET /api/retail/abc
 * ABC品类盈利矩阵
 */
export async function getABCMatrix(ctx: Context) {
  try {
    const start = new Date(Date.now() - RETAIL_CONFIG.analysis.defaultDays * 24 * 60 * 60 * 1000);
    const end = new Date();
    const data = await retailEngine.calcABCMatrix(start, end);
    return success(ctx, data);
  } catch (err: any) {
    return fail(ctx, 'ABC矩阵计算失败', ERR.DB_QUERY_FAILED.status, ERR.DB_QUERY_FAILED.code);
  }
}

/**
 * GET /api/retail/traffic
 * 时段流量模式
 */
export async function getTrafficPattern(ctx: Context) {
  try {
    const start = new Date(Date.now() - RETAIL_CONFIG.analysis.defaultDays * 24 * 60 * 60 * 1000);
    const end = new Date();
    const data = await retailEngine.calcTrafficPattern(start, end);
    return success(ctx, data);
  } catch (err: any) {
    return fail(ctx, '流量模式计算失败', ERR.DB_QUERY_FAILED.status, ERR.DB_QUERY_FAILED.code);
  }
}

/**
 * GET /api/retail/refunds
 * 退款预警列表
 */
export async function getRefundAlerts(ctx: Context) {
  try {
    const start = new Date(Date.now() - RETAIL_CONFIG.analysis.defaultDays * 24 * 60 * 60 * 1000);
    const end = new Date();
    const data = await retailEngine.calcRefundAlerts(start, end);
    return success(ctx, data);
  } catch (err: any) {
    return fail(ctx, '退款预警计算失败', ERR.DB_QUERY_FAILED.status, ERR.DB_QUERY_FAILED.code);
  }
}
