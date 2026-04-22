import jwt from 'jsonwebtoken';
import { config } from '../config';

export interface TokenPayload {
  userId: number;
}

export function generateToken(payload: TokenPayload): string {
  // expiresIn: 7d = 7 days in seconds
  const expiresIn = config.jwtExpiresIn || '7d';
  return jwt.sign(payload, config.jwtSecret, { expiresIn } as jwt.SignOptions);
}

export function verifyToken(token: string): TokenPayload {
  return jwt.verify(token, config.jwtSecret) as TokenPayload;
}
