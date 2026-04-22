import { PrismaClient, User } from '@prisma/client';
import { generateToken } from '../utils/jwt';

const prisma = new PrismaClient();

export interface WxLoginResult {
  token: string;
  user: User;
}

export const authService = {
  /**
   * 微信登录
   * @param code 微信登录 code
   */
  async wxLogin(code: string): Promise<WxLoginResult> {
    // 1. 调用微信接口获取 openid（开发阶段使用 mock）
    // 生产环境应该调用真实微信接口：
    // const wxResult = await callWxApi(code);
    // const openid = wxResult.openid;
    const openid = `mock_openid_${code}`;

    // 2. 查找或创建用户
    let user = await prisma.user.findUnique({ where: { openid } });
    
    if (!user) {
      user = await prisma.user.create({
        data: {
          openid,
          nickname: '新用户',
          points: 0,
          gender: 0,
          status: 1,
        },
      });
    }

    // 3. 检查用户状态
    if (user.status === 0) {
      throw new Error('用户已被禁用');
    }

    // 4. 生成 token
    const token = generateToken({ userId: user.id });

    return { token, user };
  },
};
