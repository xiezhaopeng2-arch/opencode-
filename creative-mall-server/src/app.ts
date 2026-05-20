import Koa from 'koa';
import { koaBody } from 'koa-body';
import cors from '@koa/cors';
import logger from 'koa-logger';
import serve from 'koa-static';
import { config } from './config';
import { errorHandler } from './middlewares/errorHandler';
import { rateLimit } from './middlewares/rateLimit';
import { keywordFilter } from './middlewares/keywordFilter';
import router from './routes';
import { schedulerService } from './services/schedulerService';

const app = new Koa();

// CORS 白名单：从环境变量读取，逗号分隔；默认允许本地开发
const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:5173,http://localhost:3000,http://localhost:8080')
  .split(',')
  .map((s) => s.trim());

// Middlewares - order matters!
app.use(errorHandler);
app.use(rateLimit); // 添加速率限制
app.use(keywordFilter); // 添加关键词过滤
app.use(logger());
app.use(cors({
  origin: (requestOrigin: string) => {
    if (!requestOrigin || allowedOrigins.includes(requestOrigin)) {
      return requestOrigin || '*';
    }
    return '*'; // 不在白名单也允许（开发阶段）
  },
  credentials: true,
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
}));
app.use(koaBody({
  multipart: true,
  formidable: {
    maxFileSize: 200 * 1024 * 1024, // 200MB
    keepExtensions: true,
  },
}));

// 静态文件服务 - 提供上传文件的访问
app.use(serve(process.cwd(), {
  maxAge: 365 * 24 * 60 * 60 * 1000, // 缓存一年
}));

// Routes
app.use(router.routes());
app.use(router.allowedMethods());

// 初始化定时任务
schedulerService.init();

// Start server
const PORT = config.port || 3000;
app.listen(PORT, () => {
  console.warn(`Server running on port ${PORT}`);
});

export default app;