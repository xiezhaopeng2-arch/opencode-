import jwt from 'jsonwebtoken';
import { config } from '../config';
import { prisma } from '../utils/prisma';

export interface UserTokenPayload {
  userId: number;
}

export interface AdminTokenPayload {
  adminId: number;
  username: string;
  role: string;
}

const defaultExpiresIn = config.jwtExpiresIn || '7d';

export function generateUserToken(payload: UserTokenPayload): string {
  return jwt.sign(payload, config.jwtSecret, { expiresIn: defaultExpiresIn } as jwt.SignOptions);
}

export function verifyUserToken(token: string): UserTokenPayload {
  return jwt.verify(token, config.jwtSecret) as UserTokenPayload;
}

export function generateAdminToken(payload: AdminTokenPayload): string {
  return jwt.sign(payload, config.jwtSecret, { expiresIn: defaultExpiresIn } as jwt.SignOptions);
}

export function verifyAdminToken(token: string): AdminTokenPayload {
  const payload = jwt.verify(token, config.jwtSecret) as any;
  
  // 检查payload是否包含管理员所需的字段
  if (!payload.adminId || !payload.username || !payload.role) {
    throw new Error('无效的管理员token');
  }
  
  return payload as AdminTokenPayload;
}

export async function verifyToken(
  token: string
): Promise<{ type: 'user'; userId: number } | { type: 'admin'; adminId: number; username: string; role: string }> {
  try {
    const userPayload = jwt.verify(token, config.jwtSecret) as UserTokenPayload;
    if ('userId' in userPayload) {
      return { type: 'user', userId: userPayload.userId };
    }
  } catch {
    // 不是用户 token
  }

  try {
    const adminPayload = jwt.verify(token, config.jwtSecret) as AdminTokenPayload;
    if ('adminId' in adminPayload) {
      return { type: 'admin', adminId: adminPayload.adminId, username: adminPayload.username, role: adminPayload.role };
    }
  } catch {
    // 不是管理员 token
  }

  throw new Error('无效的 token');
}