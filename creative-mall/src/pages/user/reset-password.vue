<template>
  <view class="reset-password-page">
    <view class="reset-header">
      <image src="/static/logo.png" mode="aspectFit" class="logo" />
      <text class="title">找回密码</text>
      <text class="subtitle">通过邮箱验证重置密码</text>
    </view>

    <view class="reset-form">
      <!-- 邮箱输入 -->
      <view class="form-item">
        <view class="input-wrapper">
          <text class="input-icon">📧</text>
          <input
            type="text"
            v-model="form.email"
            placeholder="请输入注册邮箱"
            class="input"
            @blur="validateEmail"
          />
        </view>
        <text class="error-text" v-if="errors.email">{{ errors.email }}</text>
      </view>

      <!-- 验证码输入 -->
      <view class="form-item verification-code-item">
        <view class="input-wrapper verification-code-wrapper">
          <text class="input-icon">🔢</text>
          <input
            type="text"
            v-model="form.verificationCode"
            placeholder="请输入验证码"
            class="input verification-code-input"
            maxlength="6"
          />
          <button
            class="send-code-btn"
            :disabled="cooldown > 0"
            @click="handleSendCode"
          >
            {{ cooldown > 0 ? `${cooldown}s` : '获取验证码' }}
          </button>
        </view>
        <text class="error-text" v-if="errors.verificationCode">{{ errors.verificationCode }}</text>
      </view>

      <!-- 新密码输入 -->
      <view class="form-item">
        <view class="input-wrapper">
          <text class="input-icon">🔒</text>
          <input 
            :type="showPassword ? 'text' : 'password'" 
            v-model="form.newPassword" 
            placeholder="请输入新密码"
            class="input"
            @input="updatePasswordStrength"
            @blur="validateNewPassword"
          />
          <text class="password-toggle" @click="showPassword = !showPassword">
            {{ showPassword ? '👁️' : '👁️‍🗨️' }}
          </text>
        </view>
        <view class="password-strength" v-if="form.newPassword">
          <view class="strength-bar">
            <view class="strength-fill" :style="{ width: passwordStrength.width, background: passwordStrength.color }"></view>
          </view>
          <text class="strength-text" :style="{ color: passwordStrength.color }">{{ passwordStrength.text }}</text>
        </view>
        <text class="error-text" v-if="errors.newPassword">{{ errors.newPassword }}</text>
      </view>

      <!-- 确认新密码输入 -->
      <view class="form-item">
        <view class="input-wrapper">
          <text class="input-icon">🔒</text>
          <input 
            :type="showConfirmPassword ? 'text' : 'password'" 
            v-model="form.confirmPassword" 
            placeholder="请确认新密码"
            class="input"
            @blur="validateConfirmPassword"
          />
          <text class="password-toggle" @click="showConfirmPassword = !showConfirmPassword">
            {{ showConfirmPassword ? '👁️' : '👁️‍🗨️' }}
          </text>
        </view>
        <text class="error-text" v-if="errors.confirmPassword">{{ errors.confirmPassword }}</text>
      </view>

      <!-- 重置密码按钮 -->
      <button class="reset-btn" @click="handleResetPassword" :loading="loading">
        {{ loading ? '重置中...' : '重置密码' }}
      </button>

      <!-- 返回登录链接 -->
      <view class="login-link">
        <text>想起密码了？</text>
        <text class="link" @click="goToLogin">返回登录</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { resetPassword } from '@/api/user'

const form = reactive({
  email: '',
  verificationCode: '',
  newPassword: '',
  confirmPassword: ''
})

const errors = reactive({
  email: '',
  verificationCode: '',
  newPassword: '',
  confirmPassword: ''
})

const loading = ref(false)
const showPassword = ref(false)
const showConfirmPassword = ref(false)
const cooldown = ref(0)
let cooldownTimer: ReturnType<typeof setInterval> | null = null

const passwordStrength = computed(() => {
  const password = form.newPassword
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

const validateVerificationCode = () => {
  if (!form.verificationCode) {
    errors.verificationCode = '请输入验证码'
    return false
  }
  if (form.verificationCode.length !== 6) {
    errors.verificationCode = '验证码为6位数字'
    return false
  }
  errors.verificationCode = ''
  return true
}

const handleSendCode = async () => {
  if (!validateEmail()) {
    return
  }

  try {
    await sendResetCode({ email: form.email })
    uni.showToast({ title: '验证码已发送', icon: 'success' })
    cooldown.value = 60
    cooldownTimer = setInterval(() => {
      cooldown.value--
      if (cooldown.value <= 0) {
        cooldown.value = 0
        if (cooldownTimer) {
          clearInterval(cooldownTimer)
          cooldownTimer = null
        }
      }
    }, 1000)
  } catch (error: any) {
    uni.showToast({ title: error.message || '发送失败', icon: 'none' })
  }
}

const validateNewPassword = () => {
  if (!form.newPassword) {
    errors.newPassword = '请输入新密码'
    return false
  }
  if (form.newPassword.length < 8) {
    errors.newPassword = '密码长度至少8位'
    return false
  }
  if (!/[a-zA-Z]/.test(form.newPassword) || !/[0-9]/.test(form.newPassword)) {
    errors.newPassword = '密码必须包含字母和数字'
    return false
  }
  errors.newPassword = ''
  return true
}

const validateConfirmPassword = () => {
  if (!form.confirmPassword) {
    errors.confirmPassword = '请确认新密码'
    return false
  }
  if (form.newPassword !== form.confirmPassword) {
    errors.confirmPassword = '两次输入的密码不一致'
    return false
  }
  errors.confirmPassword = ''
  return true
}

const updatePasswordStrength = () => {
  // 密码强度计算在computed中自动更新
}



const handleResetPassword = async () => {
  const isEmailValid = validateEmail()
  const isCodeValid = validateVerificationCode()
  const isNewPasswordValid = validateNewPassword()
  const isConfirmPasswordValid = validateConfirmPassword()

  if (!isEmailValid || !isCodeValid || !isNewPasswordValid || !isConfirmPasswordValid) {
    return
  }

  loading.value = true

  try {
    await resetPassword({
      email: form.email,
      newPassword: form.newPassword,
      verificationCode: form.verificationCode
    })

    uni.showToast({ title: '密码重置成功', icon: 'success' })
    
    setTimeout(() => {
      uni.navigateTo({
        url: '/pages/user/email-login'
      })
    }, 1500)
  } catch (error: any) {
    uni.showToast({ title: error.message || '重置失败', icon: 'none' })
  } finally {
    loading.value = false
  }
}

const goToLogin = () => {
  uni.navigateTo({
    url: '/pages/user/email-login'
  })
}
</script>

<style lang="scss" scoped>
.reset-password-page {
  min-height: 100vh;
  background: #fff;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 120rpx 60rpx;
}

.reset-header {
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

.reset-form {
  width: 100%;
  margin-bottom: 40rpx;
}

.form-item {
  margin-bottom: 40rpx;
}

.verification-code-item {
  margin-bottom: 40rpx;
}

.verification-code-wrapper {
  display: flex;
  align-items: center;
}

.verification-code-input {
  flex: 1;
}

.send-code-btn {
  width: 180rpx;
  height: 64rpx;
  background: #1890ff;
  color: #fff;
  border-radius: 32rpx;
  font-size: 24rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  margin-left: 16rpx;
  padding: 0;

  &[disabled] {
    background: #ccc;
  }

  &::after {
    border: none;
  }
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



.reset-btn {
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