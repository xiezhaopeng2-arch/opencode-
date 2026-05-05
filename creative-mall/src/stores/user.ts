// 用户状态管理

import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { UserInfo } from '@/api/user'
import { getUserProfile, wxLogin, emailLogin, emailRegister, resetPassword } from '@/api/user'

export const useUserStore = defineStore('user', () => {
  // 状态
  const token = ref<string>('')
  const userInfo = ref<UserInfo | null>(null)
  
  // 计算属性
  const isLoggedIn = computed(() => !!token.value)
  
  // 设置 token
  const setToken = (newToken: string) => {
    token.value = newToken
    uni.setStorageSync('token', newToken)
  }
  
  // 获取存储的 token
  const getStoredToken = () => {
    const storedToken = uni.getStorageSync('token')
    if (storedToken) {
      token.value = storedToken
    }
    return storedToken
  }
  
  // 微信登录
  const login = async () => {
    try {
      // 获取微信登录 code
      const loginRes = await new Promise<UniApp.LoginRes>((resolve, reject) => {
        uni.login({
          provider: 'weixin',
          success: resolve,
          fail: reject
        })
      })
      
      const result = await wxLogin(loginRes.code)
      setToken(result.token)
      userInfo.value = result.userInfo
      return result
    } catch (error) {
      throw error
    }
  }
  
  // 邮箱密码登录
  const emailLoginAction = async (data: { email: string; password: string }) => {
    try {
      const result = await emailLogin(data)
      setToken(result.token)
      userInfo.value = result.userInfo
      return result
    } catch (error) {
      throw error
    }
  }
  
  // 邮箱密码注册
  const emailRegisterAction = async (data: { 
    email: string; 
    password: string; 
    nickname?: string;
    verificationCode?: string;
  }) => {
    try {
      const result = await emailRegister(data)
      setToken(result.token)
      userInfo.value = result.userInfo
      return result
    } catch (error) {
      throw error
    }
  }
  
  // 重置密码（简化版，无需验证码）
  const resetPasswordAction = async (data: { 
    email: string; 
    newPassword: string 
  }) => {
    try {
      const result = await resetPassword(data)
      return result
    } catch (error) {
      throw error
    }
  }
  
  // 获取用户信息
  const fetchUserInfo = async () => {
    try {
      const info = await getUserProfile()
      userInfo.value = info
      return info
    } catch (error) {
      throw error
    }
  }
  
  // 退出登录
  const logout = () => {
    token.value = ''
    userInfo.value = null
    uni.removeStorageSync('token')
  }
  
  // 设置用户信息
  const setUserInfo = (info: UserInfo) => {
    userInfo.value = info
  }
  
  // 初始化
  const init = () => {
    getStoredToken()
    if (token.value) {
      fetchUserInfo().catch(() => {
        logout()
      })
    }
  }
  
  return {
    token,
    userInfo,
    isLoggedIn,
    setToken,
    getStoredToken,
    login,
    emailLoginAction,
    emailRegisterAction,
    resetPasswordAction,
    fetchUserInfo,
    logout,
    setUserInfo,
    init
  }
})
