<template>
  <view class="profile-edit-page">
    <!-- 头像上传 -->
    <view class="avatar-section">
      <view class="avatar-wrapper" @click="onChooseAvatar">
        <image class="avatar" :src="form.avatar || '/static/default-avatar.png'" mode="aspectFill" />
        <view class="avatar-mask">
          <text class="iconfont icon-camera"></text>
        </view>
      </view>
      <text class="avatar-tip">点击更换头像</text>
    </view>

    <!-- 资料表单 -->
    <view class="form-section">
      <view class="form-item">
        <text class="label">昵称</text>
        <input class="input" v-model="form.nickname" placeholder="请输入昵称" maxlength="20" />
      </view>

      <view class="form-item">
        <text class="label">性别</text>
        <view class="gender-group">
          <view 
            class="gender-option" 
            :class="{ active: form.gender === 1 }"
            @click="form.gender = 1"
          >
            <text>男</text>
          </view>
          <view 
            class="gender-option" 
            :class="{ active: form.gender === 2 }"
            @click="form.gender = 2"
          >
            <text>女</text>
          </view>
          <view 
            class="gender-option" 
            :class="{ active: form.gender === 0 }"
            @click="form.gender = 0"
          >
            <text>未知</text>
          </view>
        </view>
      </view>

      <view class="form-item">
        <text class="label">生日</text>
        <picker mode="date" :value="form.birthday" @change="onBirthdayChange">
          <view class="picker">
            <text v-if="form.birthday">{{ form.birthday }}</text>
            <text v-else class="placeholder">请选择生日</text>
          </view>
        </picker>
      </view>

      <view class="form-item">
        <text class="label">手机号</text>
        <input class="input" v-model="form.phone" placeholder="请输入手机号" type="number" maxlength="11" />
      </view>

      <view class="form-item">
        <text class="label">邮箱</text>
        <input class="input" v-model="form.email" placeholder="请输入邮箱" type="text" />
      </view>
    </view>

    <!-- 资料完整性提示 -->
    <view class="completeness-section" v-if="completeness">
      <view class="completeness-header">
        <text class="title">资料完整度</text>
        <text class="percent">{{ completeness.completeness }}%</text>
      </view>
      <view class="progress-bar">
        <view class="progress" :style="{ width: completeness.completeness + '%' }"></view>
      </view>
      <view class="suggestions" v-if="completeness.suggestions.length > 0">
        <text class="suggestion" v-for="(suggestion, index) in completeness.suggestions" :key="index">
          {{ suggestion }}
        </text>
      </view>
    </view>

    <!-- 保存按钮 -->
    <view class="button-section">
      <button class="save-btn" @click="onSave" :loading="saving">保存</button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted, reactive } from 'vue'
import { useUserStore } from '@/stores/user'
import { storeToRefs } from 'pinia'
import { getUserProfile, updateUserProfile, uploadAvatar, getProfileCompleteness } from '@/api/user'
import type { UserInfo } from '@/api/user'

const userStore = useUserStore()
const { userInfo } = storeToRefs(userStore)

// 表单数据
const form = reactive({
  nickname: '',
  avatar: '',
  gender: 0,
  birthday: '',
  phone: '',
  email: ''
})

// 资料完整性
const completeness = ref<{
  completeness: number
  missingFields: string[]
  suggestions: string[]
} | null>(null)

// 保存状态
const saving = ref(false)

// 初始化表单数据
const initForm = () => {
  if (userInfo.value) {
    form.nickname = userInfo.value.nickname || ''
    form.avatar = userInfo.value.avatar || ''
    form.gender = userInfo.value.gender || 0
    form.birthday = userInfo.value.birthday || ''
    form.phone = userInfo.value.phone || ''
    form.email = userInfo.value.email || ''
  }
}

// 加载资料完整性
const loadCompleteness = async () => {
  try {
    const res = await getProfileCompleteness()
    completeness.value = res
  } catch (e: any) {
    console.error('获取资料完整性失败:', e)
  }
}

// 选择头像
const onChooseAvatar = () => {
  uni.chooseImage({
    count: 1,
    sizeType: ['compressed'],
    sourceType: ['album', 'camera'],
    success: async (res) => {
      const tempFilePath = res.tempFilePaths[0]
      
      // 显示裁剪选项
      uni.showActionSheet({
        itemList: ['直接上传', '裁剪后上传'],
        success: async (sheetRes) => {
          if (sheetRes.tapIndex === 0) {
            // 直接上传
            await uploadAvatarToServer(tempFilePath)
          } else if (sheetRes.tapIndex === 1) {
            // 裁剪后上传
            await cropAndUploadAvatar(tempFilePath)
          }
        },
        fail: () => {
          // 用户取消，不做任何操作
        }
      })
    }
  })
}

// 上传头像到服务器
const uploadAvatarToServer = async (filePath: string) => {
  try {
    uni.showLoading({ title: '上传中...' })
    
    // 上传到服务器
    const result = await uploadAvatar(filePath)
    
    // 更新表单数据
    form.avatar = result.avatarUrl
    
    uni.hideLoading()
    uni.showToast({ title: '上传成功', icon: 'success' })
  } catch (e: any) {
    uni.hideLoading()
    uni.showToast({ title: e.message || '上传失败', icon: 'none' })
  }
}

// 裁剪并上传头像
const cropAndUploadAvatar = async (filePath: string) => {
  // 这里可以集成裁剪组件
  // 由于uni-app原生不支持裁剪，我们可以使用第三方组件
  // 暂时使用直接上传，后续可以集成裁剪组件
  uni.showToast({ title: '裁剪功能开发中，暂时直接上传', icon: 'none' })
  await uploadAvatarToServer(filePath)
}

// 生日选择
const onBirthdayChange = (e: any) => {
  form.birthday = e.detail.value
}

// 保存资料
const onSave = async () => {
  // 表单验证
  if (!form.nickname.trim()) {
    uni.showToast({ title: '请输入昵称', icon: 'none' })
    return
  }

  if (form.phone && !/^1[3-9]\d{9}$/.test(form.phone)) {
    uni.showToast({ title: '请输入正确的手机号', icon: 'none' })
    return
  }

  if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
    uni.showToast({ title: '请输入正确的邮箱', icon: 'none' })
    return
  }

  saving.value = true
  try {
    // 更新用户信息
    const updateData: Partial<UserInfo> = {
      nickname: form.nickname,
      avatar: form.avatar,
      gender: form.gender,
      birthday: form.birthday,
      phone: form.phone,
      email: form.email
    }

    const res = await updateUserProfile(updateData)
    
    // 更新本地用户信息
    userStore.setUserInfo(res)
    
    uni.showToast({ title: '保存成功', icon: 'success' })
    
    // 重新加载资料完整性
    await loadCompleteness()
    
    // 延迟返回
    setTimeout(() => {
      uni.navigateBack()
    }, 1500)
  } catch (e: any) {
    uni.showToast({ title: e.message || '保存失败', icon: 'none' })
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  initForm()
  loadCompleteness()
})
</script>

<style lang="scss" scoped>
.profile-edit-page {
  min-height: 100vh;
  background-color: #f5f5f5;
  padding-bottom: 40rpx;
}

.avatar-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 40rpx;
  background-color: #fff;
  margin-bottom: 20rpx;
}

.avatar-wrapper {
  position: relative;
  width: 160rpx;
  height: 160rpx;
  border-radius: 50%;
  overflow: hidden;
  margin-bottom: 20rpx;
}

.avatar {
  width: 100%;
  height: 100%;
}

.avatar-mask {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.3s;
}

.avatar-wrapper:active .avatar-mask {
  opacity: 1;
}

.icon-camera {
  color: #fff;
  font-size: 40rpx;
}

.avatar-tip {
  color: #666;
  font-size: 24rpx;
}

.form-section {
  background-color: #fff;
  padding: 0 30rpx;
}

.form-item {
  display: flex;
  align-items: center;
  padding: 30rpx 0;
  border-bottom: 1rpx solid #eee;
  
  &:last-child {
    border-bottom: none;
  }
}

.label {
  width: 160rpx;
  font-size: 28rpx;
  color: #333;
  flex-shrink: 0;
}

.input {
  flex: 1;
  font-size: 28rpx;
  color: #333;
  text-align: right;
}

.gender-group {
  display: flex;
  flex: 1;
  justify-content: flex-end;
  gap: 20rpx;
}

.gender-option {
  padding: 10rpx 30rpx;
  border-radius: 30rpx;
  background-color: #f5f5f5;
  color: #666;
  font-size: 26rpx;
  
  &.active {
    background-color: #9B1C1C;
    color: #fff;
  }
}

.picker {
  flex: 1;
  text-align: right;
  font-size: 28rpx;
  color: #333;
  
  .placeholder {
    color: #999;
  }
}

.completeness-section {
  background-color: #fff;
  margin: 20rpx;
  padding: 30rpx;
  border-radius: 16rpx;
}

.completeness-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20rpx;
}

.title {
  font-size: 28rpx;
  color: #333;
  font-weight: bold;
}

.percent {
  font-size: 32rpx;
  color: #9B1C1C;
  font-weight: bold;
}

.progress-bar {
  height: 12rpx;
  background-color: #f0f0f0;
  border-radius: 6rpx;
  overflow: hidden;
  margin-bottom: 20rpx;
}

.progress {
  height: 100%;
  background-color: #9B1C1C;
  border-radius: 6rpx;
  transition: width 0.3s;
}

.suggestions {
  display: flex;
  flex-direction: column;
  gap: 10rpx;
}

.suggestion {
  font-size: 24rpx;
  color: #666;
  padding-left: 20rpx;
  position: relative;
  
  &::before {
    content: '';
    position: absolute;
    left: 0;
    top: 50%;
    transform: translateY(-50%);
    width: 8rpx;
    height: 8rpx;
    background-color: #9B1C1C;
    border-radius: 50%;
  }
}

.button-section {
  padding: 40rpx;
}

.save-btn {
  background-color: #9B1C1C;
  color: #fff;
  border-radius: 40rpx;
  font-size: 32rpx;
  height: 88rpx;
  line-height: 88rpx;
  
  &:active {
    opacity: 0.9;
  }
}
</style>