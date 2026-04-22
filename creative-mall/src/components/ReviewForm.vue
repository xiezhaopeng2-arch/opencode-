<template>
  <view class="review-form">
    <view class="form-header">
      <text class="form-title">发表评价</text>
    </view>
    
    <view class="form-content">
      <!-- 评分选择 -->
      <view class="form-item">
        <text class="item-label">评分</text>
        <view class="rating-input">
          <view 
            class="star-item" 
            v-for="star in 5" 
            :key="star"
            :class="{ active: star <= rating }"
            @click="setRating(star)"
          >
            <text class="star-icon">★</text>
          </view>
        </view>
      </view>
      
      <!-- 评论内容 -->
      <view class="form-item">
        <text class="item-label">评价内容</text>
        <view class="textarea-wrapper">
          <textarea 
            v-model="content"
            placeholder="分享您的使用体验，帮助其他用户做出选择"
            maxlength="500"
            :show-confirm-bar="false"
            @input="onContentInput"
          />
          <text class="word-count">{{ content.length }}/500</text>
        </view>
      </view>
      
      <!-- 图片上传 -->
      <view class="form-item">
        <text class="item-label">图片上传（最多3张）</text>
        <view class="image-upload">
          <view class="image-preview" v-for="(image, index) in images" :key="index">
            <image :src="image" mode="aspectFill" />
            <view class="delete-btn" @click="deleteImage(index)">
              <text>×</text>
            </view>
          </view>
          <view class="upload-btn" v-if="images.length < 3" @click="chooseImage">
            <text class="upload-icon">+</text>
            <text class="upload-text">上传图片</text>
          </view>
        </view>
      </view>
      
      <!-- 匿名选项 -->
      <view class="form-item">
        <view class="anonymous-option" @click="toggleAnonymous">
          <view class="checkbox" :class="{ checked: isAnonymous }">
            <text v-if="isAnonymous">✓</text>
          </view>
          <text class="option-text">匿名评价</text>
        </view>
      </view>
    </view>
    
    <view class="form-footer">
      <button class="cancel-btn" @click="handleCancel">取消</button>
      <button class="submit-btn" @click="handleSubmit" :disabled="!canSubmit">
        提交评价
      </button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { createReview, uploadReviewImages } from '@/api/review'

interface Props {
  productId: number
  orderId?: number
}

interface Emits {
  (e: 'submit'): void
  (e: 'cancel'): void
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

const rating = ref(0)
const content = ref('')
const images = ref<string[]>([])
const isAnonymous = ref(false)
const submitting = ref(false)

// 是否可以提交
const canSubmit = computed(() => {
  return rating.value > 0 && content.value.trim().length > 0 && !submitting.value
})

// 设置评分
const setRating = (value: number) => {
  rating.value = value
}

// 内容输入
const onContentInput = (e: any) => {
  content.value = e.detail.value
}

// 选择图片
const chooseImage = () => {
  uni.chooseImage({
    count: 3 - images.value.length,
    sizeType: ['compressed'],
    sourceType: ['album', 'camera'],
    success: (res) => {
      const tempFiles = res.tempFiles
      uploadImages(tempFiles)
    }
  })
}

// 上传图片
const uploadImages = async (files: any[]) => {
  try {
    const uploadPromises = files.map(file => uploadReviewImages(file.path))
    const urls = await Promise.all(uploadPromises)
    images.value = [...images.value, ...urls]
  } catch (error) {
    console.error('图片上传失败:', error)
    uni.showToast({
      title: '图片上传失败',
      icon: 'none'
    })
  }
}

// 删除图片
const deleteImage = (index: number) => {
  images.value.splice(index, 1)
}

// 切换匿名
const toggleAnonymous = () => {
  isAnonymous.value = !isAnonymous.value
}

// 提交评价
const handleSubmit = async () => {
  if (!canSubmit.value) return
  
  submitting.value = true
  try {
    await createReview({
      productId: props.productId,
      orderId: props.orderId,
      rating: rating.value,
      content: content.value.trim(),
      images: images.value,
      isAnonymous: isAnonymous.value
    })
    
    uni.showToast({
      title: '评价提交成功',
      icon: 'success'
    })
    
    // 重置表单
    resetForm()
    
    emit('submit')
  } catch (error) {
    console.error('提交评价失败:', error)
    uni.showToast({
      title: '评价提交失败',
      icon: 'none'
    })
  } finally {
    submitting.value = false
  }
}

// 取消
const handleCancel = () => {
  resetForm()
  emit('cancel')
}

// 重置表单
const resetForm = () => {
  rating.value = 0
  content.value = ''
  images.value = []
  isAnonymous.value = false
}
</script>

<style lang="scss" scoped>
.review-form {
  background-color: $bg-white;
  border-radius: $radius-lg;
  overflow: hidden;
  
  .form-header {
    padding: $spacing-md;
    border-bottom: 1px solid $border-color;
    
    .form-title {
      font-size: $font-size-lg;
      font-weight: bold;
      color: $text-color;
    }
  }
  
  .form-content {
    padding: $spacing-md;
    
    .form-item {
      margin-bottom: $spacing-lg;
      
      .item-label {
        display: block;
        font-size: $font-size-base;
        color: $text-color;
        margin-bottom: $spacing-sm;
        font-weight: bold;
      }
      
      .rating-input {
        display: flex;
        
        .star-item {
          width: 60rpx;
          height: 60rpx;
          margin-right: $spacing-sm;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          background-color: $bg-color;
          
          .star-icon {
            font-size: 36rpx;
            color: $border-color;
          }
          
          &.active {
            background-color: rgba($price-color, 0.1);
            
            .star-icon {
              color: $price-color;
            }
          }
        }
      }
      
      .textarea-wrapper {
        position: relative;
        
        textarea {
          width: 100%;
          height: 200rpx;
          padding: $spacing-sm;
          border: 1px solid $border-color;
          border-radius: $radius-md;
          font-size: $font-size-base;
          line-height: 1.5;
        }
        
        .word-count {
          position: absolute;
          right: $spacing-sm;
          bottom: $spacing-sm;
          font-size: $font-size-sm;
          color: $text-light;
        }
      }
      
      .image-upload {
        display: flex;
        flex-wrap: wrap;
        
        .image-preview {
          position: relative;
          width: 200rpx;
          height: 200rpx;
          margin-right: $spacing-sm;
          margin-bottom: $spacing-sm;
          
          image {
            width: 100%;
            height: 100%;
            border-radius: $radius-sm;
          }
          
          .delete-btn {
            position: absolute;
            top: -10rpx;
            right: -10rpx;
            width: 40rpx;
            height: 40rpx;
            background-color: rgba(0, 0, 0, 0.5);
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            
            text {
              color: $text-white;
              font-size: 24rpx;
            }
          }
        }
        
        .upload-btn {
          width: 200rpx;
          height: 200rpx;
          border: 2px dashed $border-color;
          border-radius: $radius-sm;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          margin-bottom: $spacing-sm;
          
          .upload-icon {
            font-size: 48rpx;
            color: $text-light;
            margin-bottom: $spacing-xs;
          }
          
          .upload-text {
            font-size: $font-size-sm;
            color: $text-light;
          }
        }
      }
      
      .anonymous-option {
        display: flex;
        align-items: center;
        
        .checkbox {
          width: 40rpx;
          height: 40rpx;
          border: 2px solid $border-color;
          border-radius: $radius-sm;
          margin-right: $spacing-sm;
          display: flex;
          align-items: center;
          justify-content: center;
          
          &.checked {
            background-color: $price-color;
            border-color: $price-color;
            
            text {
              color: $text-white;
              font-size: 24rpx;
            }
          }
        }
        
        .option-text {
          font-size: $font-size-base;
          color: $text-color;
        }
      }
    }
  }
  
  .form-footer {
    display: flex;
    padding: $spacing-md;
    border-top: 1px solid $border-color;
    
    .cancel-btn {
      flex: 1;
      height: 80rpx;
      line-height: 80rpx;
      text-align: center;
      background-color: $bg-color;
      color: $text-color;
      font-size: $font-size-base;
      border-radius: $radius-md;
      margin-right: $spacing-sm;
    }
    
    .submit-btn {
      flex: 1;
      height: 80rpx;
      line-height: 80rpx;
      text-align: center;
      background-color: $price-color;
      color: $text-white;
      font-size: $font-size-base;
      border-radius: $radius-md;
      
      &:disabled {
        background-color: $border-color;
        color: $text-light;
      }
    }
  }
}
</style>