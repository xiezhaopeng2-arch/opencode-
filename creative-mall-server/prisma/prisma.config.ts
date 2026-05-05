import { defineConfig } from 'prisma/config';
import dotenv from 'dotenv';

// 加载环境变量
dotenv.config({ path: '../.env' });

export default defineConfig({
  datasources: {
    db: {
      url: process.env.DATABASE_URL || "mysql://root:root123456@localhost:3306/creative_mall"
    }
  }
});