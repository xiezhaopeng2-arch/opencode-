<template>
  <view class="register-page">
    <view class="register-header">
      <image src="/static/logo.png" mode="aspectFit" class="logo" />
      <text class="title">注册账号</text>
      <text class="subtitle">创建您的账户</text>
    </view>

    <view class="register-form">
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

      <!-- 昵称输入 -->
      <view class="form-item">
        <view class="input-wrapper">
          <text class="input-icon">👤</text>
          <input 
            type="text" 
            v-model="form.nickname" 
            placeholder="请输入昵称（选填）"
            class="input"
          />
        </view>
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
            @input="updatePasswordStrength"
            @blur="validatePassword"
          />
          <text class="password-toggle" @click="showPassword = !showPassword">
            {{ showPassword ? '👁️' : '👁️‍🗨️' }}
          </text>
        </view>
        <view class="password-strength" v-if="form.password">
          <view class="strength-bar">
            <view class="strength-fill" :style="{ width: passwordStrength.width, background: passwordStrength.color }"></view>
          </view>
          <text class="strength-text" :style="{ color: passwordStrength.color }">{{ passwordStrength.text }}</text>
        </view>
        <text class="error-text" v-if="errors.password">{{ errors.password }}</text>
      </view>

      <!-- 确认密码输入 -->
      <view class="form-item">
        <view class="input-wrapper">
          <text class="input-icon">🔒</text>
          <input 
            :type="showConfirmPassword ? 'text' : 'password'" 
            v-model="form.confirmPassword" 
            placeholder="请确认密码"
            class="input"
            @blur="validateConfirmPassword"
          />
          <text class="password-toggle" @click="showConfirmPassword = !showConfirmPassword">
            {{ showConfirmPassword ? '👁️' : '👁️‍🗨️' }}
          </text>
        </view>
        <text class="error-text" v-if="errors.confirmPassword">{{ errors.confirmPassword }}</text>
      </view>



      <!-- 用户协议 -->
      <view class="agreement">
        <checkbox-group @change="agreementChange">
          <checkbox :checked="form.agreed" color="#1890ff" />
        </checkbox-group>
        <text class="agreement-text">我已阅读并同意</text>
        <text class="link" @click="showPrivacy">《用户协议》</text>
        <text>和</text>
        <text class="link" @click="showPrivacy">《隐私政策》</text>
      </view>

      <!-- 注册按钮 -->
      <button class="register-btn" @click="handleRegister" :loading="loading" :disabled="!form.agreed">
        {{ loading ? '注册中...' : '注册' }}
      </button>

      <!-- 登录链接 -->
      <view class="login-link">
        <text>已有账号？</text>
        <text class="link" @click="goToLogin">立即登录</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { useUserStore } from '@/stores/user'
import { emailRegister } from '@/api/user'

const userStore = useUserStore()

const form = reactive({
  email: '',
  nickname: '',
  password: '',
  confirmPassword: '',
  agreed: false
})

const errors = reactive({
  email: '',
  password: '',
  confirmPassword: ''
})

const loading = ref(false)
const showPassword = ref(false)
const showConfirmPassword = ref(false)

const passwordStrength = computed(() => {
  const password = form.password
  if (!password) {
    return { text: '', color: '#e8e8e8', width: '0%' }
  }
  
  let score = 0
  if (password.length >= 8) score++
  if (password.length >= 12) score++
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++
  if (/[0-9]/.test(password)) score++
  if (/[^a-zA-Z0-9]/.test(password)) score++

  if (score <= 1) {
    return { text: '弱', color: '#ff4d4f', width: '25%' }
  } else if (score <= 2) {
    return { text: '中', color: '#faad14', width: '50%' }
  } else if (score <= 3) {
    return { text: '强', color: '#52c41a', width: '75%' }
  } else {
    return { text: '非常强', color: '#1890ff', width: '100%' }
  }
})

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

const validateConfirmPassword = () => {
  if (!form.confirmPassword) {
    errors.confirmPassword = '请确认密码'
    return false
  }
  if (form.password !== form.confirmPassword) {
    errors.confirmPassword = '两次输入的密码不一致'
    return false
  }
  errors.confirmPassword = ''
  return true
}

const updatePasswordStrength = () => {
  // 密码强度计算在computed中自动更新
}

const agreementChange = (e: any) => {
  form.agreed = e.detail.value.length > 0
}



const handleRegister = async () => {
  const isEmailValid = validateEmail()
  const isPasswordValid = validatePassword()
  const isConfirmPasswordValid = validateConfirmPassword()
  
  if (!isEmailValid || !isPasswordValid || !isConfirmPasswordValid) {
    return
  }

  if (!form.agreed) {
    uni.showToast({ title: '请同意用户协议', icon: 'none' })
    return
  }

  loading.value = true
  
  try {
    const res = await emailRegister({
      email: form.email,
      password: form.password,
      nickname: form.nickname || '新用户'
    })
    
    userStore.setToken(res.token)
    userStore.setUserInfo(res.userInfo)
    
    uni.showToast({ title: '注册成功，自动登录', icon: 'success' })
    
    setTimeout(() => {
      // 注册成功后跳转到首页
      uni.switchTab({
        url: '/pages/index/index'
      })
    }, 1500)
  } catch (error: any) {
    uni.showToast({ title: error.message || '注册失败', icon: 'none' })
  } finally {
    loading.value = false
  }
}

const goToLogin = () => {
  uni.navigateTo({
    url: '/pages/user/email-login'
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
.register-page {
  min-height: 100vh;
  background: #fff;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 120rpx 60rpx;
}

.register-header {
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

.register-form {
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

.password-strength {
  display: flex;
  align-items: center;
  margin-top: 16rpx;
  gap: 16rpx;
}

.strength-bar {
  flex: 1;
  height: 8rpx;
  background: #e8e8e8;
  border-radius: 4rpx;
  overflow: hidden;
}

.strength-fill {
  height: 100%;
  transition: all 0.3s;
}

.strength-text {
  font-size: 24rpx;
  min-width: 80rpx;
}



.agreement {
  display: flex;
  align-items: center;
  margin-bottom: 40rpx;
  font-size: 24rpx;
  color: #666;

  .agreement-text {
    margin-left: 16rpx;
  }

  .link {
    color: #1890ff;
  }
}

.register-btn {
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

  &[loading],
  &[disabled] {
    opacity: 0.6;
  }
}

.login-link {
  text-align: center;
  font-size: 28rpx;
  color: #666;

  .link {
    color: #1890ff;
    margin-left: 8rpx;
  }
}
</style>