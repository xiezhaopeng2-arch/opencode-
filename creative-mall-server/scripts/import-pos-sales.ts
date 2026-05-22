import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';

const prisma = new PrismaClient();

// CSV 列结构（以新CSV为准）:
// [0]门店 [1]分类 [2]品名 [3]规格 [4]单位 [5]原价 [6]售价 [7]数量 [8]金额
// [9]毛利 [10]毛利率 [11]折扣% [12]促销标识 [13]交易方式 [14]交易时间 [15]支付方式
const CSV_PATH = 'D:\\规划馆实习\\文创商城开发\\商品信息\\文创店3月4月销售数据_已清洗 (1).csv';

function parseCSV(content: string): string[][] {
  const lines = content.replace(/^\uFEFF/, '').split('\n').filter(l => l.trim());
  return lines.map(line => line.split(',').map(c => c.trim()));
}

function parseFloatSafe(val: string | undefined, fallback = 0): number {
  if (!val || val === '') return fallback;
  const n = parseFloat(val.replace(/[^0-9.\-]/g, ''));
  return isNaN(n) ? fallback : n;
}

async function main() {
  console.log('开始导入 POS 销售数据到 pos_sales 表...');
  console.log(`CSV: ${CSV_PATH}`);

  if (!fs.existsSync(CSV_PATH)) {
    console.error(`CSV 文件不存在: ${CSV_PATH}`);
    process.exit(1);
  }

  const content = fs.readFileSync(CSV_PATH, 'utf-8');
  const rows = parseCSV(content);

  // 第1行: 查询条件 第2行: 表头 最后1行: 合计（如有）
  const dataRows = rows.slice(2, rows.length - 1);
  console.log(`数据行: ${dataRows.length}\n`);

  // 清空旧数据（幂等导入）
  await prisma.posSale.deleteMany({});
  console.log('已清空 pos_sales 表');

  let success = 0;
  let skipped = 0;

  for (let i = 0; i < dataRows.length; i++) {
    const row = dataRows[i];
    const rowNum = i + 3;

    try {
      const saleTimeStr = row[14] || '';
      if (!saleTimeStr) { skipped++; continue; }

      // 退货单（数量为负）也导入，PosSale 表 quantity 可负
      const quantity = parseInt(row[7]) || 0;
      const amount = parseFloatSafe(row[8]);

      await prisma.posSale.create({
        data: {
          category: row[1] || '',
          productName: row[2] || '',
          unit: row[4] || null,
          originalPrice: parseFloatSafe(row[5]),
          sellingPrice: parseFloatSafe(row[6]),
          quantity,
          amount,
          profit: parseFloatSafe(row[9]),
          profitRate: parseFloatSafe(row[10]),
          discountPercent: parseFloatSafe(row[11]),
          promotionFlag: row[12] || null,
          transactionType: row[13] || '',
          saleTime: new Date(saleTimeStr),
        },
      });

      success++;
      if (success % 200 === 0 || success === 1) {
        console.log(`已导入 ${success}/${dataRows.length} 条`);
      }
    } catch (e: any) {
      console.error(`第 ${rowNum} 行失败: ${e.message}`);
    }
  }

  const total = await prisma.posSale.count();
  console.log(`\n导入完成。成功: ${success}, 跳过: ${skipped}, 总记录: ${total}`);
}

main()
  .catch((e) => { console.error('导入失败:', e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
