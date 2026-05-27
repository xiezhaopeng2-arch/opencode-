import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';

const prisma = new PrismaClient();

interface CSVRow {
  saleType: string;      // 0: 销售类型
  category: string;      // 1: 类别
  productName: string;   // 2: 品名
  spec: string;          // 3: 规格
  unit: string;           // 4: 单位
  originalPrice: string;  // 5: 原价
  sellingPrice: string;   // 6: 售价
  quantity: string;       // 7: 数量
  amount: string;        // 8: 金额
  profit: string;         // 9: 销售毛利
  profitRate: string;     // 10: 毛利率
  discountPercent: string; // 11: 折扣%
  promotionFlag: string; // 12: 促销标识
  transactionType: string; // 13: 交易方式
  saleTime: string;      // 14: 交易时间
  paymentMethod: string;  // 15: 支付方式
}

async function importPosSales(csvPath: string): Promise<{ imported: number; errors: number }> {
  const fileContent = fs.readFileSync(csvPath, 'utf-8');
  const lines = fileContent.split('\n').filter(line => line.trim());

  // Skip header rows (first 2 lines are column headers)
  const dataLines = lines.slice(2);

  let imported = 0;
  let errors = 0;

  for (const line of dataLines) {
    try {
      // Parse CSV line manually
      const values = line.split(',');
      if (values.length < 16) continue;

      const row: CSVRow = {
        saleType: values[0]?.replace(/^"|"$/g, '').trim() || '',
        category: values[1]?.replace(/^"|"$/g, '').trim() || '',
        productName: values[2]?.replace(/^"|"$/g, '').trim() || '',
        spec: values[3]?.replace(/^"|"$/g, '').trim() || '',
        unit: values[4]?.replace(/^"|"$/g, '').trim() || '',
        originalPrice: values[5]?.replace(/^"|"$/g, '').trim() || '0',
        sellingPrice: values[6]?.replace(/^"|"$/g, '').trim() || '0',
        quantity: values[7]?.replace(/^"|"$/g, '').trim() || '0',
        amount: values[8]?.replace(/^"|"$/g, '').trim() || '0',
        profit: values[9]?.replace(/^"|"$/g, '').trim() || '0',
        profitRate: values[10]?.replace(/^"|"$/g, '').trim() || '0',
        discountPercent: values[11]?.replace(/^"|"$/g, '').trim() || '100',
        promotionFlag: values[12]?.replace(/^"|"$/g, '').trim() || '',
        transactionType: values[13]?.replace(/^"|"$/g, '').trim() || '',
        saleTime: values[14]?.replace(/^"|"$/g, '').trim() || '',
        paymentMethod: values[15]?.replace(/^"|"$/g, '').trim() || '',
      };

      // Skip invalid rows
      if (!row.productName || !row.saleTime) continue;

      const saleTime = new Date(row.saleTime);
      if (isNaN(saleTime.getTime())) continue;

      await prisma.posSale.create({
        data: {
          category: row.category || '未分类',
          productName: row.productName,
          unit: row.unit || null,
          originalPrice: parseFloat(row.originalPrice) || 0,
          sellingPrice: parseFloat(row.sellingPrice) || 0,
          quantity: parseInt(row.quantity) || 0,
          amount: parseFloat(row.amount) || 0,
          profit: parseFloat(row.profit) || 0,
          profitRate: parseFloat(row.profitRate) || 0,
          discountPercent: parseFloat(row.discountPercent) || 100,
          promotionFlag: row.promotionFlag || null,
          transactionType: row.transactionType || '销售',
          saleTime: saleTime,
        },
      });

      imported++;
      if (imported % 100 === 0) {
        console.log(`Imported ${imported} records...`);
      }
    } catch (error) {
      errors++;
      if (errors <= 5) {
        console.error('Error importing row:', error);
      }
    }
  }

  return { imported, errors };
}

async function main() {
  const csvPath = process.argv[2];
  if (!csvPath) {
    console.error('Usage: npx ts-node scripts/import-pos-sales.ts "<path-to-csv>"');
    process.exit(1);
  }

  console.log('Starting import from:', csvPath);
  const startTime = Date.now();

  const result = await importPosSales(csvPath);

  console.log('\n=== Import Complete ===');
  console.log(`Imported: ${result.imported}`);
  console.log(`Errors: ${result.errors}`);
  console.log(`Time: ${((Date.now() - startTime) / 1000).toFixed(2)}s`);

  await prisma.$disconnect();
}

main().catch(console.error);