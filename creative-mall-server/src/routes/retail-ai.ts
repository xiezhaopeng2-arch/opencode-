import Router from 'koa-router';
import { diagnose, parseUserIntent } from '../services/retailDiagnosisService';
import { retailEngine } from '../services/retail-engine.service';
import type { AggregatedSummary } from '../services/retail-engine.service';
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

// 对比文本生成（店长友好）
function buildComparisonText(current: AggregatedSummary, previous: AggregatedSummary): string {
  const diff = current.actualPaid - previous.actualPaid;
  const pct = previous.actualPaid > 0 ? Math.round((diff / previous.actualPaid) * 100) : 0;
  const dir = diff >= 0 ? '多' : '少';
  const absPct = Math.abs(pct);

  let text = `比上期${dir}了 ${absPct}%（¥${Math.abs(diff).toLocaleString()}）`;
  const orderDiff = current.totalLineItems - previous.totalLineItems;
  if (Math.abs(orderDiff) >= 3) {
    text += `，成交${orderDiff > 0 ? '多' : '少'}了 ${Math.abs(orderDiff)} 笔`;
  }
  return text;
}

// 经营分析面板 — AI 预加载 + 对比数据 + 图表
router.get('/store-dashboard', async (ctx) => {
  try {
    const { startDate, endDate } = ctx.query;
    const start = startDate ? new Date(String(startDate)) : new Date(Date.now() - RETAIL_CONFIG.analysis.defaultDays * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(String(endDate)) : new Date();

    // 并行：本期数据 + AI诊断 + 昨天对比 + 上周同日对比
    const matrixPromise = retailEngine.getCompressedMatrix(start, end);
    const diagnosisPromise = diagnose(start, end).catch(() => null);

    const duration = end.getTime() - start.getTime();
    const yesterdayEnd = new Date(start.getTime() - 24 * 60 * 60 * 1000);
    const yesterdayStart = new Date(yesterdayEnd.getTime() - duration);
    const comparisonPromise = retailEngine.calcAggregatedSummary(yesterdayStart, yesterdayEnd).catch(() => null);

    const sameWeekdayStart = new Date(start.getTime() - 7 * 24 * 60 * 60 * 1000);
    const sameWeekdayEnd = new Date(end.getTime() - 7 * 24 * 60 * 60 * 1000);
    const weekdayComparisonPromise = retailEngine.calcAggregatedSummary(sameWeekdayStart, sameWeekdayEnd).catch(() => null);

    const [matrix, diagnosisResult, comparison, weekdayComparison] = await Promise.all([
      matrixPromise, diagnosisPromise, comparisonPromise, weekdayComparisonPromise,
    ]);

    // AI 诊断
    let diagnosis;
    if (diagnosisResult) {
      diagnosis = diagnosisResult.diagnosis;
    } else {
      const { getHeuristicFallback } = await import('../services/retailDiagnosisService');
      diagnosis = getHeuristicFallback(matrix);
    }

    // 对比文本
    const vsYesterday = comparison ? buildComparisonText(matrix.summary!, comparison) : null;
    const vsLastWeek = weekdayComparison ? buildComparisonText(matrix.summary!, weekdayComparison) : null;

    return success(ctx, {
      summary: matrix.summary,
      trafficPattern: matrix.trafficPattern,
      diagnosis,
      diagnosisSource: diagnosisResult?.source || 'fallback_heuristic',
      comparison: {
        yesterday: comparison,
        lastWeek: weekdayComparison,
        vsYesterday,
        vsLastWeek,
      },
      generatedAt: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error('[RetailAI] StoreDashboard failed:', err.message);
    return fail(ctx, '经营分析面板数据生成失败', 500);
  }
});

// 导出 HTML 报告 — 咨询级设计
router.get('/store-dashboard/export', async (ctx) => {
  try {
    const { startDate, endDate } = ctx.query;
    const start = startDate ? new Date(String(startDate)) : new Date(Date.now() - RETAIL_CONFIG.analysis.defaultDays * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(String(endDate)) : new Date();

    const [matrix, diagnosisResult] = await Promise.all([
      retailEngine.getCompressedMatrix(start, end),
      diagnose(start, end).catch(() => null),
    ]);

    const s = matrix.summary;
    if (!s) {
      return fail(ctx, '所选日期范围内无销售数据', 404);
    }
    const d = diagnosisResult?.diagnosis;
    const source = diagnosisResult?.source || 'fallback_heuristic';
    const startLabel = start.toISOString().slice(0, 10);
    const endLabel = end.toISOString().slice(0, 10);
    const nowLabel = new Date().toLocaleString('zh-CN');
    const fmt = (v: number) => (v || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2 });

    // CSS 条形图数据
    const maxProfit = Math.max(...(s.starProducts || []).map(p => p.profit), 1);
    const starBars = (s.starProducts || []).slice(0, 6).map(p =>
      `<tr><td>${p.name}</td><td class="num-col">¥${fmt(p.revenue)}</td><td class="num-col">¥${fmt(p.profit)}</td><td class="num-col">${p.profitShare}%</td><td class="num-col"><div class="bar-chart"><div class="bar gold" style="width:${(p.profit/maxProfit*100).toFixed(0)}%"></div><span>¥${fmt(p.profit)}</span></div></td></tr>`
    ).join('');

    const catRows = (s.categoryBreakdown || []).slice(0, 10).map(c =>
      `<tr><td>${c.category}</td><td class="num-col">¥${fmt(c.revenue)}</td><td class="num-col">¥${fmt(c.profit)}</td><td class="num-col">${c.margin.toFixed(1)}%</td><td class="num-col">${c.quantity} 件</td><td class="num-col">${c.returnRate.toFixed(1)}%</td></tr>`
    ).join('');

    const trafficData = (matrix.trafficPattern || []).reduce((acc: any[], n) => {
      const exist = acc.find(x => x.hour === n.hourNode);
      if (exist) { exist.count += n.count; exist.volume += n.volume; return acc; }
      acc.push({ hour: n.hourNode, count: n.count, volume: n.volume });
      return acc;
    }, []).slice(0, 18);

    const maxTraffic = Math.max(...trafficData.map((t: any) => t.count), 1);
    const peakHour = trafficData.length ? trafficData.reduce((a: any, b: any) => a.count > b.count ? a : b) : null;
    const trafficRows = trafficData.map((t: any) =>
      `<tr><td>${t.hour}</td><td class="num-col">${t.count}</td><td class="num-col">${(t.count/600*100).toFixed(1)}%</td><td class="num-col">¥${fmt(t.volume)}</td><td class="num-col"><div class="bar-chart"><div class="bar" style="width:${(t.count/maxTraffic*100).toFixed(0)}%"></div><span>${t.count}笔</span></div></td></tr>`
    ).join('');

    const refundRows = (s.slowMovingProducts || []).slice(0, 5).map(p =>
      `<tr><td>${p.name}</td><td class="num-col">${p.refundRate}%</td><td class="num-col">${p.quantity} 件</td><td class="num-col"><span class="tag ${Number(p.refundRate)>15?'red':'gold'}">${p.riskLabel}</span></td></tr>`
    ).join('');
    const highRiskCount = (s.slowMovingProducts || []).filter(p => Number(p.refundRate) >= 15).length;

    const goodLi = (d?.goodNews || []).map(n => `<li>${n}</li>`).join('');
    const badLi = (d?.badNews || []).map(n => `<li>${n}</li>`).join('');
    const sugLi = (d?.suggestions || []).map(s =>
      `<li>${s.priority==='today'?'🔴':s.priority==='thisWeek'?'🟡':'🟢'} ${s.text}</li>`
    ).join('');

    const healthColor = d?.healthStatus === 'good' ? '#2d8a4e' : d?.healthStatus === 'caution' ? '#b8860b' : '#c0392b';

    const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>文创店销售数据分析报告 — ${startLabel} ~ ${endLabel}</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;background:#f5f3ef;color:#2c2c2c;line-height:1.7}
.header{background:linear-gradient(135deg,#1a1a2e,#16213e,#0f3460);color:#fff;padding:50px 30px;text-align:center}
.header h1{font-size:28px;font-weight:700;margin-bottom:10px;letter-spacing:2px}
.header .subtitle{font-size:15px;opacity:0.8}
.header .meta{margin-top:12px;font-size:12px;opacity:0.6}
.container{max-width:1100px;margin:0 auto;padding:20px}
.summary-bar{display:grid;grid-template-columns:repeat(5,1fr);gap:12px;margin:-30px auto 30px;padding:0 20px;max-width:1100px}
.summary-card{background:#fff;border-radius:12px;padding:20px;box-shadow:0 4px 20px rgba(0,0,0,.08);text-align:center}
.summary-card .num{font-size:28px;font-weight:700;color:#0f3460}
.summary-card .num.green{color:#2d8a4e}
.summary-card .num.gold{color:#b8860b}
.summary-card .num.red{color:#c0392b}
.summary-card .label{font-size:12px;color:#888;margin-top:2px}
.section{background:#fff;border-radius:16px;padding:32px 36px;margin-bottom:20px;box-shadow:0 2px 12px rgba(0,0,0,.05)}
.section h2{font-size:20px;color:#1a1a2e;border-left:4px solid #0f3460;padding-left:14px;margin-bottom:20px}
.section h2 .phase{font-weight:400;font-size:12px;color:#999;display:block}
.section h3{font-size:15px;color:#0f3460;margin:20px 0 10px;padding-bottom:6px;border-bottom:1px solid #eee}
table{width:100%;border-collapse:collapse;margin:10px 0 16px;font-size:12px}
table th{background:#f0eee9;padding:8px 10px;text-align:left;font-weight:600;color:#444;font-size:11px;letter-spacing:.3px}
table td{padding:7px 10px;border-bottom:1px solid #f0eee9}
table tr:hover td{background:#faf8f5}
.num-col{text-align:right;font-variant-numeric:tabular-nums}
.highlight td{background:#fff9e6}
.bar-chart{display:flex;align-items:center;gap:6px}
.bar{height:16px;border-radius:3px;background:linear-gradient(90deg,#0f3460,#1a6bc4)}
.bar.gold{background:linear-gradient(90deg,#b8860b,#e6b422)}
.bar.green{background:linear-gradient(90deg,#2d8a4e,#5cb85c)}
.bar.red{background:linear-gradient(90deg,#c0392b,#e74c3c)}
.insight-box{background:#f8f6f2;border-left:4px solid #b8860b;padding:14px 18px;margin:12px 0;border-radius:0 8px 8px 0;font-size:13px}
.insight-box strong{color:#0f3460}
.insight-box.diag{border-left-color:#d9534f;background:#fef6f5}
.insight-box.confirm{border-left-color:#0f3460;background:#f0f4fa}
.insight-box .evidence{font-size:11px;color:#888;display:block;margin-top:2px}
.tag{display:inline-block;padding:1px 8px;border-radius:10px;font-size:10px;font-weight:600}
.tag.red{background:#fce4e4;color:#c0392b}
.tag.green{background:#e8f5e9;color:#2d8a4e}
.tag.gold{background:#fff8e1;color:#b8860b}
.tag.blue{background:#e3f2fd;color:#0f3460}
.kpi-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin:12px 0}
.kpi-card-sm{background:#f8f6f2;border-radius:10px;padding:14px 18px}
.kpi-card-sm .kpi-name{font-weight:600;color:#0f3460;font-size:13px}
.kpi-card-sm .kpi-def{font-size:11px;color:#888;margin:3px 0}
.kpi-card-sm .kpi-target{font-size:18px;font-weight:700;color:#2d8a4e}
.final-box{background:linear-gradient(135deg,#1a1a2e,#0f3460);color:#fff;border-radius:16px;padding:28px;margin-top:20px;text-align:center}
.final-box .big-num{font-size:40px;font-weight:700;color:#e6b422}
.final-box .desc{font-size:13px;opacity:.85;margin-top:6px}
.footer-note{text-align:center;color:#999;font-size:11px;margin-top:20px;padding:16px}
@media(max-width:768px){.summary-bar{grid-template-columns:repeat(2,1fr)}.kpi-grid{grid-template-columns:1fr}.section{padding:20px 16px}}
</style>
</head>
<body>

<div class="header">
  <h1>文创店 · 深度经营分析报告</h1>
  <div class="subtitle">基于 ${startLabel} ~ ${endLabel} 真实销售流水 · 数据清洗后排除了无效记录 · 描述性与诊断性分析</div>
  <div class="meta">品类资产审计 · 时段流量分析 · 利润贡献排行 · 退货与风险预警 · AI 辅助诊断</div>
</div>

<div class="summary-bar">
  <div class="summary-card">
    <div class="num gold">¥${fmt(s.actualPaid)}</div>
    <div class="label">净营收（元）· 冲销退货后</div>
  </div>
  <div class="summary-card">
    <div class="num green">¥${fmt(s.totalProfit)}</div>
    <div class="label">总利润（元）</div>
  </div>
  <div class="summary-card">
    <div class="num">${s.totalLineItems}</div>
    <div class="label">成交件数</div>
  </div>
  <div class="summary-card">
    <div class="num">${s.refundCount}</div>
    <div class="label">退货笔数</div>
  </div>
  <div class="summary-card">
    <div class="num ${s.refundRate>10?'red':'green'}">${s.refundRate.toFixed(1)}%</div>
    <div class="label">退货率</div>
  </div>
</div>

<div class="container">

<!-- ========= 维度一：经营概况 ========= -->
<div class="section">
  <h2><span class="phase">维度一</span>经营概况 · KPI 仪表盘</h2>

  <div class="kpi-grid">
    <div class="kpi-card-sm">
      <div class="kpi-name">实收金额</div>
      <div class="kpi-def">所选时段内冲销退货后的净到账金额</div>
      <div class="kpi-target">¥${fmt(s.actualPaid)}</div>
    </div>
    <div class="kpi-card-sm">
      <div class="kpi-name">利润占比（利润率）</div>
      <div class="kpi-def">利润 ÷ 实收 × 100%</div>
      <div class="kpi-target">${s.avgMargin.toFixed(1)}%</div>
    </div>
    <div class="kpi-card-sm">
      <div class="kpi-name">平均每单花费</div>
      <div class="kpi-def">实收金额 ÷ 成交件数</div>
      <div class="kpi-target">¥${s.avgOrderValue.toFixed(1)}</div>
    </div>
    <div class="kpi-card-sm">
      <div class="kpi-name">退货率</div>
      <div class="kpi-def">退货笔数 ÷ (成交件数 + 退货笔数) × 100%</div>
      <div class="kpi-target" style="color:${s.refundRate>10?'#c0392b':'#2d8a4e'}">${s.refundRate.toFixed(1)}%</div>
    </div>
  </div>

  ${d?.oneLineSummary ? `<div class="insight-box confirm"><strong>AI 一句话：${d.oneLineSummary}</strong></div>` : ''}
</div>

<!-- ========= 维度二：品类分析 ========= -->
<div class="section">
  <h2><span class="phase">维度二</span>品类销售明细 · Category Breakdown</h2>

  <table>
    <tr><th>品类</th><th class="num-col">销售额</th><th class="num-col">利润</th><th class="num-col">利润率</th><th class="num-col">销量</th><th class="num-col">退货率</th></tr>
    ${catRows || '<tr><td colspan="6">暂无品类数据</td></tr>'}
  </table>
</div>

<!-- ========= 维度三：利润排行 ========= -->
<div class="section">
  <h2><span class="phase">维度三</span>单品利润贡献排行 · Profit Ranking</h2>

  <table>
    <tr><th>商品</th><th class="num-col">销售额</th><th class="num-col">利润</th><th class="num-col">利润占比</th><th class="num-col">利润贡献</th></tr>
    ${starBars || '<tr><td colspan="5">暂无排行数据</td></tr>'}
  </table>

  ${s.starProducts?.length ? `<div class="insight-box confirm"><strong>Top 1 单品 ${s.starProducts[0].name} 贡献了 ${s.starProducts[0].profitShare}% 的利润，是本期利润压舱石</strong></div>` : ''}
</div>

<!-- ========= 维度四：时段流量 ========= -->
<div class="section">
  <h2><span class="phase">维度四</span>小时级成交密度 · Hourly Traffic Pattern</h2>

  <table>
    <tr><th>时段</th><th class="num-col">成交笔数</th><th class="num-col">占比</th><th class="num-col">销售额</th><th class="num-col">成交密度</th></tr>
    ${trafficRows || '<tr><td colspan="5">暂无流量数据</td></tr>'}
  </table>

  ${peakHour ? `<div class="insight-box diag"><strong>高峰时段 ${peakHour.hour} 共成交 ${peakHour.count} 笔</strong><br><span class="evidence">建议在高峰前 30 分钟完成备货和陈列调整</span></div>` : ''}
</div>

<!-- ========= 维度五：AI 诊断 ========= -->
<div class="section">
  <h2><span class="phase">维度五</span>AI 辅助诊断 · DeepSeek Analysis</h2>

  ${goodLi ? '<h3>📈 好消息</h3><ul>'+goodLi+'</ul>' : ''}
  ${badLi ? '<h3>📉 需要注意</h3><ul>'+badLi+'</ul>' : ''}
  ${sugLi ? '<h3>📋 可以试试这样做</h3><ul>'+sugLi+'</ul>' : ''}

  ${!goodLi && !badLi ? '<div class="insight-box"><strong>AI 诊断暂不可用</strong>——当前为本地规则引擎降级结果。请在有网络时重新生成报告以获取 DeepSeek 深度分析。</div>' : ''}
</div>

<!-- ========= 维度六：风险预警 ========= -->
<div class="section">
  <h2><span class="phase">维度六</span>退货与风险预警 · Refund Alerts</h2>

  <table>
    <tr><th>商品</th><th class="num-col">退货率</th><th class="num-col">销量</th><th class="num-col">风险标签</th></tr>
    ${refundRows || '<tr><td colspan="4">暂无风险品 👏</td></tr>'}
  </table>

  ${s.slowMovingProducts?.length ? `<div class="insight-box diag"><strong>存在 ${highRiskCount} 个高风险品（退货率 ≥15%）</strong><br><span class="evidence">建议优先检查这些商品的质量并考虑暂停采购</span></div>` : ''}
</div>

<!-- ========= 结语 ========= -->
<div class="final-box">
  <div class="big-num">¥${fmt(s.actualPaid)}</div>
  <div class="desc">${startLabel} ~ ${endLabel} · 总营收 · 利润 ¥${fmt(s.totalProfit)}（利润率 ${s.avgMargin.toFixed(1)}%）· 成交 ${s.totalLineItems} 件</div>
  <div class="desc" style="margin-top:8px;">数据来源：广西规划馆文创商城 pos_sales · AI 引擎：DeepSeek (${source}) · 生成于 ${nowLabel}</div>
</div>

</div>

<div class="footer-note">本报告由 AI 自动生成，数据直接取自数据库销售流水。如有疑问请联系系统管理员。</div>
</body>
</html>`;

    ctx.set('Content-Type', 'text/html; charset=utf-8');
    ctx.set('Content-Disposition', `attachment; filename="report_${startLabel}_${endLabel}.html"`);
    ctx.body = html;
  } catch (err: any) {
    console.error('[RetailAI] Export failed:', err.message);
    return fail(ctx, '导出失败', 500);
  }
});

// ===== 聊天深度分析导出 =====
// 点击下载后，取真实数据 + AI 诊断，生成含 ECharts 的专业 HTML 报告
router.post('/chat/export', async (ctx) => {
  try {
    const { message, reply } = ctx.request.body as any;

    // 用 AI 解析用户问题中的时间范围（如"三月四月"→ 2026-03-01 ~ 2026-04-30）
    let start: Date, end: Date;
    if (message) {
      try {
        const intent = await parseUserIntent(message);
        start = new Date(intent.dateStart + 'T00:00:00');
        end = new Date(intent.dateEnd + 'T23:59:59');
      } catch {
        start = new Date(Date.now() - RETAIL_CONFIG.analysis.defaultDays * 24 * 60 * 60 * 1000);
        end = new Date();
      }
    } else {
      start = new Date(Date.now() - RETAIL_CONFIG.analysis.defaultDays * 24 * 60 * 60 * 1000);
      end = new Date();
    }

    // 并行获取数据和 AI 诊断
    const [matrix, diagnosisResult] = await Promise.all([
      retailEngine.getCompressedMatrix(start, end),
      diagnose(start, end).catch(() => null),
    ]);

    const s = matrix.summary;
    if (!s) {
      return fail(ctx, '所选日期范围内无销售数据', 404);
    }

    const d = diagnosisResult?.diagnosis;
    const source = diagnosisResult?.source || 'fallback_heuristic';
    const startLabel = start.toISOString().slice(0, 10);
    const endLabel = end.toISOString().slice(0, 10);
    const nowLabel = new Date().toLocaleString('zh-CN');
    const fmt = (v: number) => (v || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2 });

    const questionText = (message || '').slice(0, 500);
    // 完整 AI 回复（去图表指令），不截断
    const aiReplyClean = (reply || '').replace(/\{chartType[^}]*\}/g, '');

    // 健康状态颜色
    const healthColor = d?.healthStatus === 'good' ? '#2d8a4e' : d?.healthStatus === 'caution' ? '#b8860b' : '#c0392b';

    // === 构建报告数据（与 store-dashboard/export 同款） ===

    // CSS 条形图 — 利润排行
    const maxProfit = Math.max(...(s.starProducts || []).map(p => p.profit), 1);
    const starBars = (s.starProducts || []).slice(0, 6).map(p =>
      `<tr><td>${p.name}</td><td class="num-col">\u00a5${fmt(p.revenue)}</td><td class="num-col">\u00a5${fmt(p.profit)}</td><td class="num-col">${p.profitShare}%</td><td class="num-col"><div class="bar-chart"><div class="bar gold" style="width:${(p.profit/maxProfit*100).toFixed(0)}%"></div><span>\u00a5${fmt(p.profit)}</span></div></td></tr>`
    ).join('');

    // 品类明细
    const catRows = (s.categoryBreakdown || []).slice(0, 10).map(c =>
      `<tr><td>${c.category}</td><td class="num-col">\u00a5${fmt(c.revenue)}</td><td class="num-col">\u00a5${fmt(c.profit)}</td><td class="num-col">${c.margin.toFixed(1)}%</td><td class="num-col">${c.quantity} 件</td><td class="num-col">${c.returnRate.toFixed(1)}%</td></tr>`
    ).join('');

    // 时段流量
    const trafficData = (matrix.trafficPattern || []).reduce((acc: any[], n) => {
      const exist = acc.find(x => x.hour === n.hourNode);
      if (exist) { exist.count += n.count; exist.volume += n.volume; return acc; }
      acc.push({ hour: n.hourNode, count: n.count, volume: n.volume });
      return acc;
    }, []).sort((a: any, b: any) => a.hour.localeCompare(b.hour));

    const maxTraffic = Math.max(...trafficData.map((t: any) => t.count), 1);
    const totalTraffic = trafficData.reduce((s: number, t: any) => s + t.count, 0);
    const peakHour = trafficData.length ? trafficData.reduce((a: any, b: any) => a.count > b.count ? a : b) : null;
    const trafficRows = trafficData.map((t: any) =>
      `<tr><td>${t.hour}</td><td class="num-col">${t.count}</td><td class="num-col">${(t.count/totalTraffic*100).toFixed(1)}%</td><td class="num-col">\u00a5${fmt(t.volume)}</td><td class="num-col"><div class="bar-chart"><div class="bar" style="width:${(t.count/maxTraffic*100).toFixed(0)}%"></div><span>${t.count}笔</span></div></td></tr>`
    ).join('');

    // 退货风险
    const refundRows = (s.slowMovingProducts || []).slice(0, 5).map(p =>
      `<tr><td>${p.name}</td><td class="num-col">${p.refundRate}%</td><td class="num-col">${p.quantity} 件</td><td class="num-col"><span class="tag ${Number(p.refundRate)>15?'red':'gold'}">${p.riskLabel}</span></td></tr>`
    ).join('');
    const highRiskCount = (s.slowMovingProducts || []).filter(p => Number(p.refundRate) >= 15).length;

    // AI 诊断
    const goodLi = (d?.goodNews || []).map((n: string) => `<li>${n.replace(/</g,'&lt;')}</li>`).join('');
    const badLi = (d?.badNews || []).map((n: string) => `<li>${n.replace(/</g,'&lt;')}</li>`).join('');
    const sugLi = (d?.suggestions || []).map((s: any) =>
      `<li>${s.priority==='today'?'\ud83d\udd34':s.priority==='thisWeek'?'\ud83d\udfe1':'\ud83d\udfe2'} ${(s.text||'').replace(/</g,'&lt;')}</li>`
    ).join('');

        const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>文创店销售数据分析报告 — ${startLabel} ~ ${endLabel}</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;background:#f5f3ef;color:#2c2c2c;line-height:1.7}
.header{background:linear-gradient(135deg,#1a1a2e,#16213e,#0f3460);color:#fff;padding:50px 30px;text-align:center}
.header h1{font-size:28px;font-weight:700;margin-bottom:10px;letter-spacing:2px}
.header .subtitle{font-size:15px;opacity:0.8}
.header .meta{margin-top:12px;font-size:12px;opacity:0.6}
.container{max-width:1100px;margin:0 auto;padding:20px}
.summary-bar{display:grid;grid-template-columns:repeat(5,1fr);gap:12px;margin:-30px auto 30px;padding:0 20px;max-width:1100px}
.summary-card{background:#fff;border-radius:12px;padding:20px;box-shadow:0 4px 20px rgba(0,0,0,.08);text-align:center}
.summary-card .num{font-size:28px;font-weight:700;color:#0f3460}
.summary-card .num.green{color:#2d8a4e}
.summary-card .num.gold{color:#b8860b}
.summary-card .num.red{color:#c0392b}
.summary-card .label{font-size:12px;color:#888;margin-top:2px}
.section{background:#fff;border-radius:16px;padding:32px 36px;margin-bottom:20px;box-shadow:0 2px 12px rgba(0,0,0,.05)}
.section h2{font-size:20px;color:#1a1a2e;border-left:4px solid #0f3460;padding-left:14px;margin-bottom:20px}
.section h2 .phase{font-weight:400;font-size:12px;color:#999;display:block}
.section h3{font-size:15px;color:#0f3460;margin:20px 0 10px;padding-bottom:6px;border-bottom:1px solid #eee}
table{width:100%;border-collapse:collapse;margin:10px 0 16px;font-size:12px}
table th{background:#f0eee9;padding:8px 10px;text-align:left;font-weight:600;color:#444;font-size:11px;letter-spacing:.3px}
table td{padding:7px 10px;border-bottom:1px solid #f0eee9}
table tr:hover td{background:#faf8f5}
.num-col{text-align:right;font-variant-numeric:tabular-nums}
.bar-chart{display:flex;align-items:center;gap:6px}
.bar{height:16px;border-radius:3px;background:linear-gradient(90deg,#0f3460,#1a6bc4)}
.bar.gold{background:linear-gradient(90deg,#b8860b,#e6b422)}
.bar.green{background:linear-gradient(90deg,#2d8a4e,#5cb85c)}
.bar.red{background:linear-gradient(90deg,#c0392b,#e74c3c)}
.insight-box{background:#f8f6f2;border-left:4px solid #b8860b;padding:14px 18px;margin:12px 0;border-radius:0 8px 8px 0;font-size:13px}
.insight-box strong{color:#0f3460}
.insight-box.diag{border-left-color:#d9534f;background:#fef6f5}
.insight-box.confirm{border-left-color:#0f3460;background:#f0f4fa}
.insight-box.qa{border-left-color:#409eff;background:#f0f4ff}
.insight-box .evidence{font-size:11px;color:#888;display:block;margin-top:2px}
.tag{display:inline-block;padding:1px 8px;border-radius:10px;font-size:10px;font-weight:600}
.tag.red{background:#fce4e4;color:#c0392b}
.tag.green{background:#e8f5e9;color:#2d8a4e}
.tag.gold{background:#fff8e1;color:#b8860b}
.tag.blue{background:#e3f2fd;color:#0f3460}
.kpi-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin:12px 0}
.kpi-card-sm{background:#f8f6f2;border-radius:10px;padding:14px 18px}
.kpi-card-sm .kpi-name{font-weight:600;color:#0f3460;font-size:13px}
.kpi-card-sm .kpi-def{font-size:11px;color:#888;margin:3px 0}
.kpi-card-sm .kpi-target{font-size:18px;font-weight:700;color:#2d8a4e}
.final-box{background:linear-gradient(135deg,#1a1a2e,#0f3460);color:#fff;border-radius:16px;padding:28px;margin-top:20px;text-align:center}
.final-box .big-num{font-size:40px;font-weight:700;color:#e6b422}
.final-box .desc{font-size:13px;opacity:.85;margin-top:6px}
.footer-note{text-align:center;color:#999;font-size:11px;margin-top:20px;padding:16px}
.qa-question{font-size:15px;color:#1a1a2e;font-weight:600;margin-bottom:8px}
.qa-answer{font-size:14px;color:#555;line-height:2}
@media(max-width:768px){.summary-bar{grid-template-columns:repeat(2,1fr)}.kpi-grid{grid-template-columns:1fr}.section{padding:20px 16px}}
</style>
</head>
<body>

<div class="header">
  <h1>文创店 · 深度经营分析报告</h1>
  <div class="subtitle">基于 ${startLabel} ~ ${endLabel} 真实销售流水 · 数据清洗后排除了无效记录 · 描述性与诊断性分析</div>
  <div class="meta">品类资产审计 · 时段流量分析 · 利润贡献排行 · 退货与风险预警 · AI 辅助诊断</div>
</div>

<div class="summary-bar">
  <div class="summary-card">
    <div class="num gold">¥${fmt(s.actualPaid)}</div>
    <div class="label">净营收（元）· 冲销退货后</div>
  </div>
  <div class="summary-card">
    <div class="num green">¥${fmt(s.totalProfit)}</div>
    <div class="label">总利润（元）</div>
  </div>
  <div class="summary-card">
    <div class="num">${s.totalLineItems}</div>
    <div class="label">成交件数</div>
  </div>
  <div class="summary-card">
    <div class="num">${s.refundCount}</div>
    <div class="label">退货笔数</div>
  </div>
  <div class="summary-card">
    <div class="num ${s.refundRate>10?'red':'green'}">${s.refundRate.toFixed(1)}%</div>
    <div class="label">退货率</div>
  </div>
</div>

<div class="container">

<!-- ========= 分析问答 ========= -->
${questionText || aiReplyClean ? `
<div class="section">
  <h2><span class="phase">分析主题</span>你的问题 &amp; AI 分析结论</h2>
  ${questionText ? `<div class="insight-box qa"><strong>❓ 你问的是</strong><br><span class="evidence">${questionText.replace(/</g,'&lt;').replace(/\n/g,'<br>')}</span></div>` : ''}
  ${aiReplyClean ? `<div class="insight-box confirm"><strong>🤖 AI 分析结论</strong><br><span class="evidence">${aiReplyClean.replace(/</g,'&lt;').replace(/\n/g,'<br>')}</span></div>` : ''}
</div>` : ''}

<!-- ========= 维度一：经营概况 ========= -->
<div class="section">
  <h2><span class="phase">维度一</span>经营概况 · KPI 仪表盘</h2>

  <div class="kpi-grid">
    <div class="kpi-card-sm">
      <div class="kpi-name">实收金额</div>
      <div class="kpi-def">所选时段内冲销退货后的净到账金额</div>
      <div class="kpi-target">¥${fmt(s.actualPaid)}</div>
    </div>
    <div class="kpi-card-sm">
      <div class="kpi-name">利润占比（利润率）</div>
      <div class="kpi-def">利润 ÷ 实收 × 100%</div>
      <div class="kpi-target">${s.avgMargin.toFixed(1)}%</div>
    </div>
    <div class="kpi-card-sm">
      <div class="kpi-name">平均每单花费</div>
      <div class="kpi-def">实收金额 ÷ 成交件数</div>
      <div class="kpi-target">¥${s.avgOrderValue.toFixed(1)}</div>
    </div>
    <div class="kpi-card-sm">
      <div class="kpi-name">退货率</div>
      <div class="kpi-def">退货笔数 ÷ (成交件数 + 退货笔数) × 100%</div>
      <div class="kpi-target" style="color:${s.refundRate>10?'#c0392b':'#2d8a4e'}">${s.refundRate.toFixed(1)}%</div>
    </div>
  </div>

  ${d?.oneLineSummary ? `<div class="insight-box confirm"><strong>AI 一句话：${d.oneLineSummary.replace(/</g,'&lt;')}</strong></div>` : ''}
</div>

<!-- ========= 维度二：品类分析 ========= -->
<div class="section">
  <h2><span class="phase">维度二</span>品类销售明细 · Category Breakdown</h2>

  <table>
    <tr><th>品类</th><th class="num-col">销售额</th><th class="num-col">利润</th><th class="num-col">利润率</th><th class="num-col">销量</th><th class="num-col">退货率</th></tr>
    ${catRows || '<tr><td colspan="5">暂无品类数据</td></tr>'}
  </table>
</div>

<!-- ========= 维度三：利润排行 ========= -->
<div class="section">
  <h2><span class="phase">维度三</span>单品利润贡献排行 · Profit Ranking</h2>

  <table>
    <tr><th>商品</th><th class="num-col">销售额</th><th class="num-col">利润</th><th class="num-col">利润占比</th><th class="num-col">利润贡献</th></tr>
    ${starBars || '<tr><td colspan="5">暂无排行数据</td></tr>'}
  </table>

  ${s.starProducts?.length ? `<div class="insight-box confirm"><strong>Top 1 单品 ${s.starProducts[0].name} 贡献了 ${s.starProducts[0].profitShare}% 的利润，是本期利润压舱石</strong></div>` : ''}
</div>

<!-- ========= 维度四：时段流量 ========= -->
<div class="section">
  <h2><span class="phase">维度四</span>小时级成交密度 · Hourly Traffic Pattern</h2>

  <table>
    <tr><th>时段</th><th class="num-col">成交笔数</th><th class="num-col">占比</th><th class="num-col">销售额</th><th class="num-col">成交密度</th></tr>
    ${trafficRows || '<tr><td colspan="5">暂无流量数据</td></tr>'}
  </table>

  ${peakHour ? `<div class="insight-box diag"><strong>高峰时段 ${peakHour.hour} 共成交 ${peakHour.count} 笔</strong><br><span class="evidence">建议在高峰前 30 分钟完成备货和陈列调整</span></div>` : ''}
</div>

<!-- ========= 维度五：AI 诊断 ========= -->
<div class="section">
  <h2><span class="phase">维度五</span>AI 辅助诊断 · DeepSeek Analysis</h2>

  ${goodLi ? '<h3>📈 好消息</h3><ul>'+goodLi+'</ul>' : ''}
  ${badLi ? '<h3>📉 需要注意</h3><ul>'+badLi+'</ul>' : ''}
  ${sugLi ? '<h3>📋 可以试试这样做</h3><ul>'+sugLi+'</ul>' : ''}

  ${!goodLi && !badLi ? '<div class="insight-box"><strong>AI 诊断暂不可用</strong>——当前为本地规则引擎降级结果。请在有网络时重新生成报告以获取 DeepSeek 深度分析。</div>' : ''}
</div>

<!-- ========= 维度六：风险预警 ========= -->
<div class="section">
  <h2><span class="phase">维度六</span>退货与风险预警 · Refund Alerts</h2>

  <table>
    <tr><th>商品</th><th class="num-col">退货率</th><th class="num-col">销量</th><th class="num-col">风险标签</th></tr>
    ${refundRows || '<tr><td colspan="4">暂无风险品 👏</td></tr>'}
  </table>

  ${s.slowMovingProducts?.length ? `<div class="insight-box diag"><strong>存在 ${highRiskCount} 个高风险品（退货率 ≥15%）</strong><br><span class="evidence">建议优先检查这些商品的质量并考虑暂停采购</span></div>` : ''}
</div>

<!-- ========= 结语 ========= -->
<div class="final-box">
  <div class="big-num">¥${fmt(s.actualPaid)}</div>
  <div class="desc">${startLabel} ~ ${endLabel} · 总营收 · 利润 ¥${fmt(s.totalProfit)}（利润率 ${s.avgMargin.toFixed(1)}%）· 成交 ${s.totalLineItems} 件</div>
  <div class="desc" style="margin-top:8px;">数据来源：广西规划馆文创商城 pos_sales · AI 引擎：DeepSeek (${source}) · 生成于 ${nowLabel}</div>
</div>

</div>

<div class="footer-note">本报告由 AI 自动生成，数据直接取自数据库销售流水。如有疑问请联系系统管理员。</div>
</body>
</html>`;

    ctx.set('Content-Type', 'text/html; charset=utf-8');
    ctx.set('Content-Disposition', `attachment; filename="report_${startLabel}_${endLabel}.html"`);
    ctx.body = html;
  } catch (err: any) {
    console.error('[RetailAI] ChatExport failed:', err.message);
    return fail(ctx, '导出失败: ' + (err.message || '').substring(0, 100), 500);
  }
});

export default router;
