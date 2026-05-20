<template>
  <view class="login-page">
    <view class="login-header">
      <image src="/static/logo.png" mode="aspectFit" class="logo" />
      <text class="title">广西规划馆文创商城</text>
      <text class="subtitle">请选择登录方式</text>
    </view>

    <view class="login-options">
      <!-- 微信一键登录 -->
      <button class="login-btn wechat-btn" open-type="getPhoneNumber" @getphonenumber="handleWxLogin" :disabled="loading">
        <image src="/static/wechat.png" mode="aspectFit" class="btn-icon" />
        <text>微信账号一键登录</text>
      </button>

      <!-- 账户密码登录 -->
      <button class="login-btn email-btn" @click="goToEmailLogin">
        <text class="email-icon">📧</text>
        <text>账户密码登录</text>
      </button>
    </view>

    <view class="register-link">
      <text>还没有账号？</text>
      <text class="link" @click="goToRegister">立即注册</text>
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
import { ref } from 'vue'
import { useUserStore } from '@/stores/user'
import { wxLogin } from '@/api/modules/auth'

const userStore = useUserStore()
const loading = ref(false)

const handleWxLogin = async (e: any) => {
  if (e.detail.errMsg !== 'getPhoneNumber:ok') {
    uni.showToast({ title: '需要授权手机号', icon: 'none' })
    return
  }

  if (loading.value) return
  loading.value = true

  uni.showLoading({ title: '登录中...' })

  try {
    const code = await getWxCode()
    const res = await wxLogin({ code: code, encryptedData: e.detail.encryptedData, iv: e.detail.iv })
    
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
    uni.hideLoading()
    loading.value = false
  }
}

const goToEmailLogin = () => {
  uni.navigateTo({
    url: '/pages/user/email-login'
  })
}

const goToRegister = () => {
  uni.navigateTo({
    url: '/pages/user/register'
  })
}

const getWxCode = (): Promise<string> => {
  return new Promise((resolve, reject) => {
    uni.login({
      success: (res) => resolve(res.code),
      fail: (err) => reject(err)
    })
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
.login-page {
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

.login-options {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 30rpx;
  margin-bottom: 40rpx;
}

.login-btn {
  width: 100%;
  height: 96rpx;
  border-radius: 48rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16rpx;
  font-size: 32rpx;
  border: none;
  background: none;
  padding: 0;
  margin: 0;
  
  &::after {
    border: none;
  }

  .btn-icon {
    width: 48rpx;
    height: 48rpx;
  }

  .email-icon {
    font-size: 48rpx;
  }
}

.wechat-btn {
  background: #07c160;
  color: #fff;
}

.email-btn {
  background: #1890ff;
  color: #fff;
}

.register-link {
  margin-bottom: 40rpx;
  font-size: 28rpx;
  color: #666;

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