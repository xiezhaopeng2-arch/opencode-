import { prisma } from '../utils/prisma';

export interface TargetConfigData {
  year: number;
  month: number;
  salesTarget: number;
  orderTarget: number;
  avgOrderTarget: number;
  refundRateCap: number;
  marginFloor: number;
}

export interface TargetConfig extends TargetConfigData {
  id: number;
  createdAt: Date;
  updatedAt: Date;
}

export const targetService = {
  async getTargets(year?: number, month?: number): Promise<TargetConfig[]> {
    const where: any = {};
    if (year) where.year = year;
    if (month) where.month = month;

    return await prisma.targetConfig.findMany({
      where,
      orderBy: [
        { year: 'desc' },
        { month: 'desc' },
      ],
    });
  },

  async upsertTarget(data: TargetConfigData): Promise<TargetConfig> {
    return await prisma.targetConfig.upsert({
      where: {
        year_month: {
          year: data.year,
          month: data.month,
        },
      },
      update: {
        salesTarget: data.salesTarget,
        orderTarget: data.orderTarget,
        avgOrderTarget: data.avgOrderTarget,
        refundRateCap: data.refundRateCap,
        marginFloor: data.marginFloor,
      },
      create: {
        year: data.year,
        month: data.month,
        salesTarget: data.salesTarget,
        orderTarget: data.orderTarget,
        avgOrderTarget: data.avgOrderTarget,
        refundRateCap: data.refundRateCap,
        marginFloor: data.marginFloor,
      },
    });
  },

  async deleteTarget(id: number): Promise<void> {
    await prisma.targetConfig.delete({
      where: { id },
    });
  },

  async getTargetByYearMonth(year: number, month: number): Promise<TargetConfig | null> {
    return await prisma.targetConfig.findUnique({
      where: { year_month: { year, month } },
    });
  },
};