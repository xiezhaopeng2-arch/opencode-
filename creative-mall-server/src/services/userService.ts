import { Prisma, User, UserAddress } from '@prisma/client';
import { prisma } from '../utils/prisma';

export interface UpdateProfileData {
  nickname?: string;
  avatar?: string;
  gender?: number;
  birthday?: string; // ISO date string
  email?: string;
}

export interface CreateAddressData {
  consignee: string;
  phone: string;
  province: string;
  city: string;
  district: string;
  address: string;
  isDefault?: boolean;
}

export interface UpdateAddressData extends CreateAddressData {
  id: number;
}

export interface UserListParams {
  keyword?: string;
  page?: number;
  pageSize?: number;
}

export interface UserListResponse {
  list: User[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export const userService = {
  /**
   * 获取用户信息
   */
  async getProfile(userId: number): Promise<User | null> {
    return prisma.user.findUnique({
      where: { id: userId },
    });
  },

  /**
   * 更新用户信息
   */
  async updateProfile(userId: number, data: UpdateProfileData): Promise<User> {
    return prisma.user.update({
      where: { id: userId },
      data: {
        ...data,
        updatedAt: new Date(),
      },
    });
  },

  /**
   * 获取用户地址列表
   */
  async getAddresses(userId: number): Promise<UserAddress[]> {
    return prisma.userAddress.findMany({
      where: { userId },
      orderBy: [
        { isDefault: 'desc' },
        { createdAt: 'desc' },
      ],
    });
  },

  /**
   * 获取单个地址
   */
  async getAddress(userId: number, addressId: number): Promise<UserAddress | null> {
    return prisma.userAddress.findFirst({
      where: { id: addressId, userId },
    });
  },

  /**
   * 创建地址
   */
  async createAddress(userId: number, data: CreateAddressData): Promise<UserAddress> {
    // 如果设置为默认地址，先取消其他默认地址
    if (data.isDefault) {
      await prisma.userAddress.updateMany({
        where: { userId, isDefault: true },
        data: { isDefault: false },
      });
    }

    return prisma.userAddress.create({
      data: {
        userId,
        consignee: data.consignee,
        phone: data.phone,
        province: data.province,
        city: data.city,
        district: data.district,
        address: data.address,
        isDefault: data.isDefault ?? false,
      },
    });
  },

  /**
   * 更新地址
   */
  async updateAddress(userId: number, addressId: number, data: CreateAddressData): Promise<UserAddress> {
    // 如果设置为默认地址，先取消其他默认地址
    if (data.isDefault) {
      await prisma.userAddress.updateMany({
        where: { userId, isDefault: true, id: { not: addressId } },
        data: { isDefault: false },
      });
    }

    return prisma.userAddress.update({
      where: { id: addressId },
      data: {
        consignee: data.consignee,
        phone: data.phone,
        province: data.province,
        city: data.city,
        district: data.district,
        address: data.address,
        isDefault: data.isDefault ?? false,
        updatedAt: new Date(),
      },
    });
  },

  /**
   * 删除地址
   */
  async deleteAddress(userId: number, addressId: number): Promise<void> {
    // 验证地址归属
    const address = await prisma.userAddress.findFirst({
      where: { id: addressId, userId },
    });

    if (!address) {
      throw new Error('地址不存在');
    }

    await prisma.userAddress.delete({
      where: { id: addressId },
    });
  },

  /**
   * 获取用户资料完整性
   */
  async getProfileCompleteness(userId: number): Promise<{
    completeness: number;
    missingFields: string[];
    suggestions: string[];
  }> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error('用户不存在');
    }

    const requiredFields = [
      { field: 'nickname', label: '昵称' },
      { field: 'avatar', label: '头像' },
      { field: 'phone', label: '手机号' },
      { field: 'gender', label: '性别' },
      { field: 'birthday', label: '生日' },
      { field: 'email', label: '邮箱' },
    ];

    const missingFields: string[] = [];
    const suggestions: string[] = [];
    let filledCount = 0;

    for (const { field, label } of requiredFields) {
      const value = user[field as keyof typeof user];
      if (value && value !== '' && value !== 0) {
        filledCount++;
      } else {
        missingFields.push(label);
        suggestions.push(`请完善${label}信息`);
      }
    }

    const completeness = Math.round((filledCount / requiredFields.length) * 100);

    return {
      completeness,
      missingFields,
      suggestions,
    };
  },

  /**
   * 获取用户列表（管理员）
   */
  async getList(params: UserListParams): Promise<UserListResponse> {
    const where: Prisma.UserWhereInput = {};
    if (params.keyword) {
      where.OR = [
        { nickname: { contains: params.keyword } },
        { phone: { contains: params.keyword } },
        { email: { contains: params.keyword } },
      ];
    }

    const [list, total] = await prisma.$transaction([
      prisma.user.findMany({
        where,
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count({ where }),
    ]);

    return {
      list,
      pagination: {
        page: params.page,
        pageSize: params.pageSize,
        total,
        totalPages: Math.ceil(total / params.pageSize),
      },
    };
  },

  /**
   * 获取用户详情
   */
  async getDetail(userId: number): Promise<User | null> {
    return prisma.user.findUnique({
      where: { id: userId },
    });
  },
};
