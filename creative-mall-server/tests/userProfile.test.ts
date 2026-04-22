import { userService } from '../src/services/userService';

// 模拟 Prisma Client
jest.mock('@prisma/client', () => {
  const mockPrisma = {
    user: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    userAddress: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      updateMany: jest.fn(),
    },
  };
  return { PrismaClient: jest.fn(() => mockPrisma) };
});

describe('userService', () => {
  let mockPrisma: any;

  beforeEach(() => {
    jest.clearAllMocks();
    mockPrisma = new (require('@prisma/client').PrismaClient)();
  });

  describe('getProfile', () => {
    it('应该成功获取用户信息', async () => {
      const userId = 1;
      const mockUser = {
        id: userId,
        openid: 'test_openid',
        phone: '13800138000',
        nickname: '测试用户',
        avatar: 'http://example.com/avatar.jpg',
        gender: 1,
        birthday: new Date('1990-01-01'),
        email: 'test@example.com',
        points: 100,
        balance: 50.5,
        status: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrisma.user.findUnique.mockResolvedValue(mockUser);

      const result = await userService.getProfile(userId);

      expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: userId },
      });
      expect(result).toEqual(mockUser);
    });

    it('用户不存在时应该返回null', async () => {
      const userId = 999;
      mockPrisma.user.findUnique.mockResolvedValue(null);

      const result = await userService.getProfile(userId);

      expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: userId },
      });
      expect(result).toBeNull();
    });
  });

  describe('updateProfile', () => {
    it('应该成功更新用户信息', async () => {
      const userId = 1;
      const updateData = {
        nickname: '新昵称',
        avatar: 'http://example.com/new-avatar.jpg',
        gender: 2,
        birthday: '1995-05-15',
        email: 'new@example.com',
      };

      const mockUpdatedUser = {
        id: userId,
        openid: 'test_openid',
        phone: '13800138000',
        nickname: updateData.nickname,
        avatar: updateData.avatar,
        gender: updateData.gender,
        birthday: new Date(updateData.birthday),
        email: updateData.email,
        points: 100,
        balance: 50.5,
        status: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrisma.user.update.mockResolvedValue(mockUpdatedUser);

      const result = await userService.updateProfile(userId, updateData);

      expect(mockPrisma.user.update).toHaveBeenCalledWith({
        where: { id: userId },
        data: {
          ...updateData,
          updatedAt: expect.any(Date),
        },
      });
      expect(result).toEqual(mockUpdatedUser);
    });
  });

  describe('getAddresses', () => {
    it('应该成功获取用户地址列表', async () => {
      const userId = 1;
      const mockAddresses = [
        {
          id: 1,
          userId,
          consignee: '张三',
          phone: '13800138000',
          province: '广东省',
          city: '深圳市',
          district: '南山区',
          address: '科技园路1号',
          isDefault: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: 2,
          userId,
          consignee: '李四',
          phone: '13900139000',
          province: '广东省',
          city: '广州市',
          district: '天河区',
          address: '体育西路1号',
          isDefault: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      mockPrisma.userAddress.findMany.mockResolvedValue(mockAddresses);

      const result = await userService.getAddresses(userId);

      expect(mockPrisma.userAddress.findMany).toHaveBeenCalledWith({
        where: { userId },
        orderBy: [
          { isDefault: 'desc' },
          { createdAt: 'desc' },
        ],
      });
      expect(result).toEqual(mockAddresses);
      expect(result).toHaveLength(2);
    });
  });

  describe('createAddress', () => {
    it('应该成功创建新地址', async () => {
      const userId = 1;
      const addressData = {
        consignee: '王五',
        phone: '13700137000',
        province: '广东省',
        city: '珠海市',
        district: '香洲区',
        address: '情侣路1号',
        isDefault: false,
      };

      const mockCreatedAddress = {
        id: 3,
        userId,
        ...addressData,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrisma.userAddress.create.mockResolvedValue(mockCreatedAddress);

      const result = await userService.createAddress(userId, addressData);

      expect(mockPrisma.userAddress.create).toHaveBeenCalledWith({
        data: {
          userId,
          consignee: addressData.consignee,
          phone: addressData.phone,
          province: addressData.province,
          city: addressData.city,
          district: addressData.district,
          address: addressData.address,
          isDefault: addressData.isDefault ?? false,
        },
      });
      expect(result).toEqual(mockCreatedAddress);
    });

    it('设置默认地址时应该先取消其他默认地址', async () => {
      const userId = 1;
      const addressData = {
        consignee: '王五',
        phone: '13700137000',
        province: '广东省',
        city: '珠海市',
        district: '香洲区',
        address: '情侣路1号',
        isDefault: true,
      };

      mockPrisma.userAddress.updateMany.mockResolvedValue({ count: 1 });
      mockPrisma.userAddress.create.mockResolvedValue({
        id: 3,
        userId,
        ...addressData,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      await userService.createAddress(userId, addressData);

      expect(mockPrisma.userAddress.updateMany).toHaveBeenCalledWith({
        where: { userId, isDefault: true },
        data: { isDefault: false },
      });
    });
  });

  describe('getProfileCompleteness', () => {
    it('应该正确计算资料完整性', async () => {
      const userId = 1;
      const mockUser = {
        id: userId,
        nickname: '测试用户',
        avatar: 'http://example.com/avatar.jpg',
        phone: '13800138000',
        gender: 1,
        birthday: new Date('1990-01-01'),
        email: 'test@example.com',
      };

      mockPrisma.user.findUnique.mockResolvedValue(mockUser);

      const result = await userService.getProfileCompleteness(userId);

      expect(result.completeness).toBe(100);
      expect(result.missingFields).toHaveLength(0);
      expect(result.suggestions).toHaveLength(0);
    });

    it('应该正确识别缺失字段', async () => {
      const userId = 1;
      const mockUser = {
        id: userId,
        nickname: '测试用户',
        avatar: null,
        phone: '13800138000',
        gender: 1,
        birthday: null,
        email: null,
      };

      mockPrisma.user.findUnique.mockResolvedValue(mockUser);

      const result = await userService.getProfileCompleteness(userId);

      expect(result.completeness).toBe(50); // 3/6 = 50% (nickname, phone, gender)
      expect(result.missingFields).toContain('头像');
      expect(result.missingFields).toContain('生日');
      expect(result.missingFields).toContain('邮箱');
      expect(result.missingFields).not.toContain('性别');
      expect(result.suggestions.length).toBeGreaterThan(0);
    });

    it('用户不存在时应该抛出错误', async () => {
      const userId = 999;
      mockPrisma.user.findUnique.mockResolvedValue(null);

      await expect(userService.getProfileCompleteness(userId)).rejects.toThrow('用户不存在');
    });
  });
});