import { Context, Next } from 'koa';

// 敏感词列表（生产环境建议从数据库或配置文件加载）
const sensitiveWords: string[] = [
  // 政治敏感
  '赌博', '博彩', '色情', '毒品', '枪支',
  // 广告 spam
  '加微信', '加QQ', '免费领', '点击链接',
  // 违法信息
  '代开发票', '办证', '代孕',
];

// 关键词过滤中间件
export async function keywordFilter(ctx: Context, next: Next) {
  // 只对搜索相关的POST请求进行过滤
  if (ctx.path.includes('/search') && ctx.method === 'POST') {
    const body = ctx.request.body as any;
    const { keyword } = body;
    
    if (keyword && typeof keyword === 'string') {
      // 检查是否包含敏感词
      for (const word of sensitiveWords) {
        if (keyword.includes(word)) {
          ctx.status = 400;
          ctx.body = {
            code: 400,
            message: '搜索关键词包含不允许的内容',
            data: null
          };
          return;
        }
      }
      
      // 额外的验证：长度限制
      if (keyword.length > 50) {
        ctx.status = 400;
        ctx.body = {
          code: 400,
          message: '搜索关键词过长',
          data: null
        };
        return;
      }
      
      // 额外的验证：最小长度
      if (keyword.trim().length === 0) {
        ctx.status = 400;
        ctx.body = {
          code: 400,
          message: '搜索关键词不能为空',
          data: null
        };
        return;
      }
    }
  }
  
  await next();
}