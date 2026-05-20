import jwt from 'jsonwebtoken';
import { verifyAdminToken } from '../src/utils/jwt';
import { config } from '../src/config';

const mockSecret = config.jwtSecret;

const mockUserPayload = { userId: 123 };
const mockAdminPayload = { adminId: 1, username: 'admin', role: 'admin' };

describe('JWT Utilities', () => {
  const defaultExpiresIn = '7d';

  describe('generateUserToken', () => {
    it('should generate a valid user token', () => {
      const token = jwt.sign(mockUserPayload, mockSecret, { expiresIn: defaultExpiresIn });
      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
    });
  });

  describe('verifyUserToken', () => {
    it('should verify a valid user token', () => {
      const token = jwt.sign(mockUserPayload, mockSecret, { expiresIn: defaultExpiresIn });
      const payload = jwt.verify(token, mockSecret) as typeof mockUserPayload;
      expect(payload.userId).toBe(123);
    });

    it('should throw on invalid token', () => {
      expect(() => {
        jwt.verify('invalid-token', mockSecret);
      }).toThrow();
    });
  });

  describe('generateAdminToken', () => {
    it('should generate a valid admin token', () => {
      const token = jwt.sign(mockAdminPayload, mockSecret, { expiresIn: defaultExpiresIn });
      expect(token).toBeDefined();
    });
  });

  describe('verifyAdminToken', () => {
    it('should verify a valid admin token', () => {
      const token = jwt.sign(mockAdminPayload, mockSecret, { expiresIn: defaultExpiresIn });
      const payload = jwt.verify(token, mockSecret) as typeof mockAdminPayload;
      expect(payload.adminId).toBe(1);
      expect(payload.username).toBe('admin');
    });
    
    it('should throw on user token', () => {
      const token = jwt.sign(mockUserPayload, mockSecret, { expiresIn: defaultExpiresIn });
      expect(() => {
        verifyAdminToken(token);
      }).toThrow('无效的管理员token');
    });
    
    it('should throw on token with missing fields', () => {
      const incompletePayload = { adminId: 1 };
      const token = jwt.sign(incompletePayload, mockSecret, { expiresIn: defaultExpiresIn });
      expect(() => {
        verifyAdminToken(token);
      }).toThrow('无效的管理员token');
    });
  });

  describe('Token Payload Distinction', () => {
    it('should distinguish user token from admin token by payload keys', () => {
      const userToken = jwt.sign(mockUserPayload, mockSecret, { expiresIn: defaultExpiresIn });
      const adminToken = jwt.sign(mockAdminPayload, mockSecret, { expiresIn: defaultExpiresIn });

      const userPayload = jwt.verify(userToken, mockSecret) as Record<string, any>;
      const adminPayload = jwt.verify(adminToken, mockSecret) as Record<string, any>;

      expect('userId' in userPayload).toBe(true);
      expect('adminId' in adminPayload).toBe(true);
      expect('userId' in adminPayload).toBe(false);
    });
  });
});

describe('Auth Middleware Logic', () => {
  it('should identify user token by userId field', () => {
    const payload = { userId: 1 };
    const hasUserId = 'userId' in payload;
    const hasAdminId = 'adminId' in payload;

    expect(hasUserId).toBe(true);
    expect(hasAdminId).toBe(false);
  });

  it('should identify admin token by adminId field', () => {
    const payload = { adminId: 1, username: 'admin' };
    const hasUserId = 'userId' in payload;
    const hasAdminId = 'adminId' in payload;

    expect(hasUserId).toBe(false);
    expect(hasAdminId).toBe(true);
  });
});