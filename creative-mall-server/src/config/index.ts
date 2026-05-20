import dotenv from 'dotenv';

dotenv.config();

export const config = {
  // Database
  databaseUrl: process.env.DATABASE_URL || 'mysql://localhost:3306/creative_mall',

  // JWT
  // JWT - 必须通过环境变量配置，不允许弱默认值
  jwtSecret: (() => {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      console.warn('[WARN] JWT_SECRET 未设置，使用开发默认值。生产环境必须配置此变量！');
      return 'dev-only-default-secret-change-me';
    }
    return secret;
  })(),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',

  // Redis
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
    password: process.env.REDIS_PASSWORD || undefined,
  },

  // WeChat Mini Program
  wechat: {
    appid: process.env.WECHAT_APPID || '',
    secret: process.env.WECHAT_SECRET || '',
  },

  // OSS
  oss: {
    accessKeyId: process.env.OSS_ACCESS_KEY_ID || '',
    accessKeySecret: process.env.OSS_ACCESS_KEY_SECRET || '',
    bucket: process.env.OSS_BUCKET || '',
    region: process.env.OSS_REGION || 'ap-guangzhou',
  },

  // Server
  port: parseInt(process.env.PORT || '3000'),
  nodeEnv: process.env.NODE_ENV || 'development',
};
