import Koa from 'koa';
import { koaBody } from 'koa-body';
import cors from 'koa-cors';
import logger from 'koa-logger';
import serve from 'koa-static';
import path from 'path';
import { config } from './config';
import { errorHandler } from './middlewares/errorHandler';
import { rateLimit } from './middlewares/rateLimit';
import { keywordFilter } from './middlewares/keywordFilter';
import router from './routes';
import { schedulerService } from './services/schedulerService';

const app = new Koa();

// Middlewares - order matters!
app.use(errorHandler);
app.use(rateLimit); // 添加速率限制
app.use(keywordFilter); // 添加关键词过滤
app.use(logger());
app.use(cors());
app.use(koaBody({
  multipart: true,
  formidable: {
    maxFileSize: 200 * 1024 * 1024, // 200MB
    keepExtensions: true,
  },
}));

// 静态文件服务 - 提供上传文件的访问
app.use(serve(path.join(process.cwd(), 'uploads'), {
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
  console.log(`Server running on port ${PORT}`);
});

export default app;