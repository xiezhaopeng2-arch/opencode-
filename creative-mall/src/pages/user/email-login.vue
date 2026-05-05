<template>
  <view class="email-login-page">
    <view class="login-header">
      <image src="/static/logo.png" mode="aspectFit" class="logo" />
      <text class="title">账户密码登录</text>
      <text class="subtitle">请输入您的邮箱和密码</text>
    </view>

    <view class="login-form">
      <!-- 邮箱输入 -->
      <view class="form-item">
        <view class="input-wrapper">
          <text class="input-icon">📧</text>
          <input 
            type="text" 
            v-model="form.email" 
            placeholder="请输入邮箱"
            class="input"
            @blur="validateEmail"
          />
        </view>
        <text class="error-text" v-if="errors.email">{{ errors.email }}</text>
      </view>

      <!-- 密码输入 -->
      <view class="form-item">
        <view class="input-wrapper">
          <text class="input-icon">🔒</text>
          <input 
            :type="showPassword ? 'text' : 'password'" 
            v-model="form.password" 
            placeholder="请输入密码"
            class="input"
            @blur="validatePassword"
          />
          <text class="password-toggle" @click="showPassword = !showPassword">
            {{ showPassword ? '👁️' : '👁️‍🗨️' }}
          </text>
        </view>
        <text class="error-text" v-if="errors.password">{{ errors.password }}</text>
      </view>

      <!-- 忘记密码链接 -->
      <view class="forgot-password">
        <text class="link" @click="goToResetPassword">忘记密码？</text>
      </view>

      <!-- 登录按钮 -->
      <button class="login-btn" @click="handleLogin" :loading="loading">
        {{ loading ? '登录中...' : '登录' }}
      </button>

      <!-- 注册链接 -->
      <view class="register-link">
        <text>还没有账号？</text>
        <text class="link" @click="goToRegister">立即注册</text>
      </view>
    </view>

    <view class="tips">
      <text>登录即表示同意</text>
      <text class="link" @click="showPrivacy">《用户协议》</text>
      <text>和</text>
      <text class="link" @click="showPrivacy">《隐私政策》</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useUserStore } from '@/stores/user'
import { emailLogin } from '@/api/user'

const userStore = useUserStore()

const form = reactive({
  email: '',
  password: ''
})

const errors = reactive({
  email: '',
  password: ''
})

const loading = ref(false)
const showPassword = ref(false)

const validateEmail = () => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!form.email) {
    errors.email = '请输入邮箱'
    return false
  }
  if (!emailRegex.test(form.email)) {
    errors.email = '请输入有效的邮箱地址'
    return false
  }
  errors.email = ''
  return true
}

const validatePassword = () => {
  if (!form.password) {
    errors.password = '请输入密码'
    return false
  }
  if (form.password.length < 8) {
    errors.password = '密码长度至少8位'
    return false
  }
  if (!/[a-zA-Z]/.test(form.password) || !/[0-9]/.test(form.password)) {
    errors.password = '密码必须包含字母和数字'
    return false
  }
  errors.password = ''
  return true
}

const handleLogin = async () => {
  const isEmailValid = validateEmail()
  const isPasswordValid = validatePassword()
  
  if (!isEmailValid || !isPasswordValid) {
    return
  }

  loading.value = true
  
  try {
    const res = await emailLogin({
      email: form.email,
      password: form.password
    })
    
    userStore.setToken(res.token)
    userStore.setUserInfo(res.userInfo)
    
    uni.showToast({ title: '登录成功', icon: 'success' })
    
    setTimeout(() => {
      // 登录成功后跳转到首页
      uni.switchTab({
        url: '/pages/index/index'
      })
    }, 1500)
  } catch (error: any) {
    uni.showToast({ title: error.message || '登录失败', icon: 'none' })
  } finally {
    loading.value = false
  }
}

const goToResetPassword = () => {
  uni.navigateTo({
    url: '/pages/user/reset-password'
  })
}

const goToRegister = () => {
  uni.navigateTo({
    url: '/pages/user/register'
  })
}

const showPrivacy = () => {
  uni.showModal({
    title: '用户协议',
    content: '用户协议内容...',
    showCancel: false
  })
}
</script>

<style lang="scss" scoped>
.email-login-page {
  min-height: 100vh;
  background: #fff;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 120rpx 60rpx;
}

.login-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 80rpx;

  .logo {
    width: 160rpx;
    height: 160rpx;
    margin-bottom: 30rpx;
  }

  .title {
    font-size: 40rpx;
    font-weight: bold;
    color: #333;
    margin-bottom: 16rpx;
  }

  .subtitle {
    font-size: 28rpx;
    color: #666;
  }
}

.login-form {
  width: 100%;
  margin-bottom: 40rpx;
}

.form-item {
  margin-bottom: 40rpx;
}

.input-wrapper {
  display: flex;
  align-items: center;
  border: 2rpx solid #e8e8e8;
  border-radius: 16rpx;
  padding: 0 30rpx;
  height: 96rpx;
  background: #fafafa;

  &:focus-within {
    border-color: #1890ff;
    background: #fff;
  }
}

.input-icon {
  font-size: 36rpx;
  margin-right: 20rpx;
}

.input {
  flex: 1;
  font-size: 32rpx;
  color: #333;
  height: 100%;
}

.password-toggle {
  font-size: 36rpx;
  padding-left: 20rpx;
}

.error-text {
  color: #ff4d4f;
  font-size: 24rpx;
  margin-top: 10rpx;
  display: block;
}

.forgot-password {
  text-align: right;
  margin-bottom: 40rpx;

  .link {
    color: #1890ff;
    font-size: 28rpx;
  }
}

.login-btn {
  width: 100%;
  height: 96rpx;
  background: #1890ff;
  color: #fff;
  border-radius: 48rpx;
  font-size: 32rpx;
  font-weight: bold;
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  margin-bottom: 40rpx;
  
  &::after {
    border: none;
  }

  &[loading] {
    opacity: 0.7;
  }
}

.register-link {
  text-align: center;
  font-size: 28rpx;
  color: #666;
  margin-bottom: 40rpx;

  .link {
    color: #1890ff;
    margin-left: 8rpx;
  }
}

.tips {
  font-size: 24rpx;
  color: #999;

  .link {
    color: #9B1C1C;
    margin: 0 8rpx;
  }
}
</style>