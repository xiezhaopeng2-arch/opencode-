import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export interface SettingItem {
  key: string;
  value: string;
  group: string;
  label?: string;
  description?: string;
  type: string;
}

export const settingService = {
  /**
   * 获取所有设置，按分组组织
   */
  async getAll(): Promise<Record<string, Record<string, any>>> {
    const settings = await prisma.setting.findMany({
      orderBy: [{ group: 'asc' }, { key: 'asc' }],
    });

    const result: Record<string, Record<string, any>> = {};
    for (const s of settings) {
      if (!result[s.group]) {
        result[s.group] = {};
      }
      result[s.group][s.key] = this.parseValue(s.value, s.type);
    }
    return result;
  },

  /**
   * 获取指定分组的设置
   */
  async getByGroup(group: string): Promise<Record<string, any>> {
    const settings = await prisma.setting.findMany({
      where: { group },
      orderBy: { key: 'asc' },
    });

    const result: Record<string, any> = {};
    for (const s of settings) {
      result[s.key] = this.parseValue(s.value, s.type);
    }
    return result;
  },

  /**
   * 批量保存设置（upsert）
   */
  async saveGroup(group: string, data: Record<string, any>): Promise<void> {
    const entries = Object.entries(data);

    for (const [key, value] of entries) {
      // 查找现有配置以获取 type
      const existing = await prisma.setting.findUnique({ where: { key } });
      const type = existing?.type || this.inferType(value);

      await prisma.setting.upsert({
        where: { key },
        update: {
          value: String(value),
          group,
        },
        create: {
          key,
          value: String(value),
          group,
          type,
        },
      });
    }
  },

  /**
   * 获取单个配置值
   */
  async get(key: string): Promise<string | null> {
    const setting = await prisma.setting.findUnique({ where: { key } });
    return setting?.value ?? null;
  },

  /**
   * 根据类型字符串解析值
   */
  parseValue(value: string, type: string): any {
    switch (type) {
      case 'number':
        return parseFloat(value) || 0;
      case 'boolean':
        return value === 'true';
      case 'json':
        try {
          return JSON.parse(value);
        } catch {
          return value;
        }
      default:
        return value;
    }
  },

  /**
   * 推断值类型
   */
  inferType(value: any): string {
    if (typeof value === 'number') return 'number';
    if (typeof value === 'boolean') return 'boolean';
    if (typeof value === 'object') return 'json';
    return 'string';
  },
};
