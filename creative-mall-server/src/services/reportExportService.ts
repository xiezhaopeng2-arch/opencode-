import ExcelJS from 'exceljs';
import { prisma } from '../utils/prisma';
import { statService } from './statService';

export interface ExportOptions {
  format: 'xlsx' | 'pdf';
  sections: string[];
  dateStart: Date;
  dateEnd: Date;
  operatorId?: number;
}

export interface ExportResult {
  buffer: Buffer;
  filename: string;
  fileSize: number;
}

export const reportExportService = {
  async generateReport(options: ExportOptions): Promise<ExportResult> {
    const { format, sections, dateStart, dateEnd, operatorId } = options;

    if (format === 'xlsx') {
      return await this.generateExcel(options);
    } else {
      return await this.generateHtml(options);
    }
  },

  async generateExcel(options: ExportOptions): Promise<ExportResult> {
    const { sections, dateStart, dateEnd, operatorId } = options;
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Creative Mall CMS';
    workbook.created = new Date();

    for (const section of sections) {
      let sheet: ExcelJS.Worksheet | undefined;

      switch (section) {
        case 'kpi':
          sheet = this.addKpiSheet(workbook, dateStart, dateEnd);
          break;
        case 'sales':
          sheet = this.addSalesSheet(workbook, dateStart, dateEnd);
          break;
        case 'products':
          sheet = this.addProductsSheet(workbook, dateStart, dateEnd);
          break;
        case 'customers':
          sheet = this.addCustomersSheet(workbook, dateStart, dateEnd);
          break;
        case 'marketing':
          sheet = this.addMarketingSheet(workbook, dateStart, dateEnd);
          break;
      }

      if (sheet) {
        sheet.properties.tabColor = { argb: 'ff9900' };
      }
    }

    const buffer = await workbook.xlsx.writeBuffer() as unknown as Buffer;
    const filename = `report_${dateStart.toISOString().split('T')[0]}_${dateEnd.toISOString().split('T')[0]}.xlsx`;

    await this.saveExportRecord({
      format: 'xlsx',
      sections: sections.join(','),
      dateStart,
      dateEnd,
      fileSize: buffer.length,
      operatorId,
    });

    return { buffer, filename, fileSize: buffer.length };
  },

  addKpiSheet(workbook: ExcelJS.Workbook, dateStart: Date, dateEnd: Date): ExcelJS.Worksheet {
    const sheet = workbook.addWorksheet('KPI汇总');

    sheet.columns = [
      { header: '指标', key: 'metric', width: 20 },
      { header: '数值', key: 'value', width: 15 },
      { header: '备注', key: 'note', width: 30 },
    ];

    const salesStats = statService.getSalesStats(dateStart, dateEnd);
    const posSales = prisma.posSale.findMany({
      where: {
        saleTime: { gte: dateStart, lte: dateEnd },
        quantity: { gt: 0 },
      },
    });

    Promise.all([salesStats, posSales]).then(([stats, pos]) => {
      const totalSales = pos.reduce((s, p) => s + p.amount, 0);
      const totalProfit = pos.reduce((s, p) => s + (p.profit || 0), 0);
      const totalOrders = pos.length;

      sheet!.addRow({ metric: '总销售额', value: totalSales.toFixed(2), note: '含退款' });
      sheet!.addRow({ metric: '总订单数', value: totalOrders, note: '含退款' });
      sheet!.addRow({ metric: '客单价', value: totalOrders > 0 ? (totalSales / totalOrders).toFixed(2) : '0.00', note: '销售额/订单数' });
      sheet!.addRow({ metric: '毛利率', value: totalSales > 0 ? ((totalProfit / totalSales) * 100).toFixed(2) + '%' : '0%', note: '毛利/销售额' });
    });

    return sheet;
  },

  addSalesSheet(workbook: ExcelJS.Workbook, dateStart: Date, dateEnd: Date): ExcelJS.Worksheet {
    const sheet = workbook.addWorksheet('销售明细');

    sheet.columns = [
      { header: '日期', key: 'date', width: 12 },
      { header: '类别', key: 'category', width: 15 },
      { header: '商品名称', key: 'productName', width: 30 },
      { header: '单价', key: 'price', width: 10 },
      { header: '数量', key: 'quantity', width: 8 },
      { header: '金额', key: 'amount', width: 12 },
      { header: '毛利', key: 'profit', width: 10 },
      { header: '毛利率', key: 'profitRate', width: 10 },
    ];

    prisma.posSale.findMany({
      where: { saleTime: { gte: dateStart, lte: dateEnd } },
      orderBy: { saleTime: 'desc' },
    }).then(posSales => {
      for (const pos of posSales) {
        if (pos.quantity > 0) {
          sheet!.addRow({
            date: pos.saleTime.toISOString().split('T')[0],
            category: pos.category || '',
            productName: pos.productName,
            price: pos.sellingPrice,
            quantity: pos.quantity,
            amount: pos.amount,
            profit: pos.profit || 0,
            profitRate: pos.profitRate ? pos.profitRate.toFixed(2) + '%' : '0%',
          });
        }
      }
    });

    return sheet;
  },

  addProductsSheet(workbook: ExcelJS.Workbook, dateStart: Date, dateEnd: Date): ExcelJS.Worksheet {
    const sheet = workbook.addWorksheet('品类汇总');

    sheet.columns = [
      { header: '类别', key: 'category', width: 20 },
      { header: '销售额', key: 'sales', width: 15 },
      { header: '订单数', key: 'orders', width: 10 },
      { header: '平均单价', key: 'avgPrice', width: 12 },
    ];

    prisma.posSale.findMany({
      where: { saleTime: { gte: dateStart, lte: dateEnd }, quantity: { gt: 0 } },
    }).then(posSales => {
      const categoryMap = new Map<string, { sales: number; orders: number }>();
      for (const pos of posSales) {
        const cat = pos.category || '未分类';
        if (!categoryMap.has(cat)) {
          categoryMap.set(cat, { sales: 0, orders: 0 });
        }
        const data = categoryMap.get(cat)!;
        data.sales += pos.amount;
        data.orders += 1;
      }

      for (const [category, data] of categoryMap) {
        sheet!.addRow({
          category,
          sales: data.sales.toFixed(2),
          orders: data.orders,
          avgPrice: data.orders > 0 ? (data.sales / data.orders).toFixed(2) : '0.00',
        });
      }
    });

    return sheet;
  },

  addCustomersSheet(workbook: ExcelJS.Workbook, dateStart: Date, dateEnd: Date): ExcelJS.Worksheet {
    const sheet = workbook.addWorksheet('客户分析');

    sheet.columns = [
      { header: '用户ID', key: 'userId', width: 10 },
      { header: '消费金额', key: 'totalSpent', width: 15 },
      { header: '订单数', key: 'orderCount', width: 10 },
      { header: '最后购买', key: 'lastOrder', width: 15 },
    ];

    prisma.order.findMany({
      where: {
        createdAt: { gte: dateStart, lte: dateEnd },
        status: { notIn: [5, 7] },
      },
      select: { userId: true, payAmount: true, createdAt: true },
    }).then(orders => {
      const userMap = new Map<number, { spent: number; count: number; lastDate: Date }>();
      for (const order of orders) {
        if (!userMap.has(order.userId)) {
          userMap.set(order.userId, { spent: 0, count: 0, lastDate: order.createdAt });
        }
        const data = userMap.get(order.userId)!;
        data.spent += order.payAmount;
        data.count += 1;
        if (order.createdAt > data.lastDate) {
          data.lastDate = order.createdAt;
        }
      }

      const topUsers = Array.from(userMap.entries())
        .sort((a, b) => b[1].spent - a[1].spent)
        .slice(0, 100);

      for (const [userId, data] of topUsers) {
        sheet!.addRow({
          userId,
          totalSpent: data.spent.toFixed(2),
          orderCount: data.count,
          lastOrder: data.lastDate.toISOString().split('T')[0],
        });
      }
    });

    return sheet;
  },

  addMarketingSheet(workbook: ExcelJS.Workbook, dateStart: Date, dateEnd: Date): ExcelJS.Worksheet {
    const sheet = workbook.addWorksheet('促销分析');

    sheet.columns = [
      { header: '商品名称', key: 'productName', width: 30 },
      { header: '促销名称', key: 'promoName', width: 20 },
      { header: '原价', key: 'originalPrice', width: 10 },
      { header: '促销价', key: 'promoPrice', width: 10 },
      { header: '折扣', key: 'discount', width: 10 },
    ];

    prisma.posSale.findMany({
      where: {
        saleTime: { gte: dateStart, lte: dateEnd },
        quantity: { gt: 0 },
        promotionFlag: { not: '' },
      },
    }).then(posSales => {
      for (const pos of posSales) {
        sheet!.addRow({
          productName: pos.productName,
          promoName: pos.promotionFlag || '促销',
          originalPrice: pos.originalPrice,
          promoPrice: pos.sellingPrice,
          discount: pos.discountPercent ? pos.discountPercent.toFixed(0) + '%' : '-',
        });
      }
    });

    return sheet;
  },

  async generateHtml(options: ExportOptions): Promise<ExportResult> {
    const { sections, dateStart, dateEnd, operatorId } = options;

    const posSales = await prisma.posSale.findMany({
      where: {
        saleTime: { gte: dateStart, lte: dateEnd },
        quantity: { gt: 0 },
      },
    });

    const totalSales = posSales.reduce((s, p) => s + p.amount, 0);
    const totalProfit = posSales.reduce((s, p) => s + (p.profit || 0), 0);
    const totalOrders = posSales.length;
    const avgOrderValue = totalOrders > 0 ? totalSales / totalOrders : 0;
    const grossMargin = totalSales > 0 ? (totalProfit / totalSales) * 100 : 0;

    let html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>经营报表 ${dateStart.toISOString().split('T')[0]} ~ ${dateEnd.toISOString().split('T')[0]}</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 20px; }
    h1 { text-align: center; color: #333; }
    h2 { color: #666; border-bottom: 1px solid #ccc; padding-bottom: 5px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
    th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
    th { background-color: #f5f5f5; }
    .summary { display: flex; flex-wrap: wrap; gap: 20px; margin-bottom: 20px; }
    .summary-card { background: #f9f9f9; padding: 15px; border-radius: 8px; min-width: 150px; }
    .summary-card .label { color: #666; font-size: 14px; }
    .summary-card .value { font-size: 24px; font-weight: bold; color: #333; }
  </style>
</head>
<body>
  <h1>文创商城经营报表</h1>
  <p style="text-align:center">报表周期: ${dateStart.toISOString().split('T')[0]} 至 ${dateEnd.toISOString().split('T')[0]}</p>

  <div class="summary">
    <div class="summary-card">
      <div class="label">总销售额</div>
      <div class="value">¥${totalSales.toFixed(2)}</div>
    </div>
    <div class="summary-card">
      <div class="label">订单数</div>
      <div class="value">${totalOrders}</div>
    </div>
    <div class="summary-card">
      <div class="label">客单价</div>
      <div class="value">¥${avgOrderValue.toFixed(2)}</div>
    </div>
    <div class="summary-card">
      <div class="label">毛利率</div>
      <div class="value">${grossMargin.toFixed(1)}%</div>
    </div>
  </div>`;

    if (sections.includes('sales')) {
      const categoryMap = new Map<string, { sales: number; orders: number }>();
      for (const pos of posSales) {
        const cat = pos.category || '未分类';
        if (!categoryMap.has(cat)) {
          categoryMap.set(cat, { sales: 0, orders: 0 });
        }
        const data = categoryMap.get(cat)!;
        data.sales += pos.amount;
        data.orders += 1;
      }

      html += `<h2>品类销售汇总</h2>
  <table>
    <tr><th>品类</th><th>销售额</th><th>订单数</th><th>平均单价</th></tr>`;
      for (const [category, data] of categoryMap) {
        html += `<tr><td>${category}</td><td>¥${data.sales.toFixed(2)}</td><td>${data.orders}</td><td>¥${data.orders > 0 ? (data.sales / data.orders).toFixed(2) : '0.00'}</td></tr>`;
      }
      html += `</table>`;
    }

    html += `</body></html>`;

    const buffer = Buffer.from(html, 'utf-8');
    const filename = `report_${dateStart.toISOString().split('T')[0]}_${dateEnd.toISOString().split('T')[0]}.html`;

    await this.saveExportRecord({
      format: 'html',
      sections: sections.join(','),
      dateStart,
      dateEnd,
      fileSize: buffer.length,
      operatorId,
    });

    return { buffer, filename, fileSize: buffer.length };
  },

  async saveExportRecord(data: {
    format: string;
    sections: string;
    dateStart: Date;
    dateEnd: Date;
    fileSize: number;
    operatorId?: number;
  }): Promise<void> {
    await prisma.exportRecord.create({
      data: {
        format: data.format,
        sections: data.sections,
        dateStart: data.dateStart,
        dateEnd: data.dateEnd,
        fileSize: data.fileSize,
        operatorId: data.operatorId,
      },
    });
  },
};