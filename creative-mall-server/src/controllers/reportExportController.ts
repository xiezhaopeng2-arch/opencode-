import { Context } from 'koa';
import { reportExportService } from '../services/reportExportService';
import { success, fail } from '../utils/response';

export const reportExportController = {
  async exportReport(ctx: Context) {
    try {
      const { format = 'xlsx', sections = [], dateStart, dateEnd } = ctx.request.body as {
        format?: 'xlsx' | 'pdf';
        sections?: string[];
        dateStart: string;
        dateEnd: string;
      };

      if (!dateStart || !dateEnd) {
        return fail(ctx, '缺少日期范围参数', 400);
      }

      const start = new Date(dateStart);
      const end = new Date(dateEnd);

      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        return fail(ctx, '日期格式错误', 400);
      }

      if (!sections || sections.length === 0) {
        return fail(ctx, '请选择至少一个报表板块', 400);
      }

      const adminId = (ctx.state as any).user?.id;

      const result = await reportExportService.generateReport({
        format: format || 'xlsx',
        sections,
        dateStart: start,
        dateEnd: end,
        operatorId: adminId,
      });

      ctx.set('Content-Type', 'application/octet-stream');
      ctx.set('Content-Disposition', `attachment; filename="${encodeURIComponent(result.filename)}"`);
      ctx.body = result.buffer;
    } catch (error) {
      const message = error instanceof Error ? error.message : '导出报表失败';
      fail(ctx, message, 500);
    }
  },
};