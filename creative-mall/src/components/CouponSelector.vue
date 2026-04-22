<template>
  <view class="coupon-selector-modal">
    <!-- 遮罩层 -->
    <view class="mask" @click="onClose"></view>
    
     <!-- 内容区域 -->
     <view class="content">
       <view v-if="loading" class="loading-indicator">
         加载中...
       </view>
       <view v-else>
         <!-- 头部 -->
         <view class="header">
           <text class="title">选择优惠券</text>
           <text class="close" @click="onClose">&times;</text>
         </view>
         
         <!-- 搜索和过滤 -->
         <view class="search-bar">
           <input 
             type="text" 
             placeholder="搜索优惠券" 
             v-model="searchKeyword"
             @input="onSearch"
           />
         </view>
         
         <!-- 优惠券列表 -->
         <view class="coupon-list">
           <view 
             v-for="coupon in filteredCoupons" 
             :key="coupon.id"
             class="coupon-item"
             :class="{ selected: selectedCouponId === coupon.id }"
             @click="selectCoupon(coupon)"
           >
             <view class="coupon-info">
               <view class="coupon-name">{{ coupon.name }}</view>
               <view class="coupon-detail">
                 <text v-if="coupon.discountType === 'fixed'">-¥{{ coupon.discountValue }}</text>
                 <text v-else>-{{ coupon.discountValue }}%</text>
                 <text class="condition">满¥{{ coupon.minAmount }}可用</text>
               </view>
             </view>
             <view class="coupon-validity">
               <text class="validity-text">
                 {{ formatDate(coupon.startTime) }} 至 {{ formatDate(coupon.endTime) }}
               </text>
             </view>
             <view v-if="selectedCouponId === coupon.id" class="selected-check">
               <text class="iconfont icon-check"></text>
             </view>
           </view>
         </view>
      
      <!-- 搜索和过滤 -->
      <view class="search-bar">
        <input 
          type="text" 
          placeholder="搜索优惠券" 
          v-model="searchKeyword"
          @input="onSearch"
        />
      </view>
      
      <!-- 优惠券列表 -->
      <view class="coupon-list">
        <view 
          v-for="coupon in filteredCoupons" 
          :key="coupon.id"
          class="coupon-item"
          :class="{ selected: selectedCouponId === coupon.id }"
          @click="selectCoupon(coupon)"
        >
          <view class="coupon-info">
            <view class="coupon-name">{{ coupon.name }}</view>
            <view class="coupon-detail">
              <text v-if="coupon.discountType === 'fixed'">-¥{{ coupon.discountValue }}</text>
              <text v-else>-{{ coupon.discountValue }}%</text>
              <text class="condition">满¥{{ coupon.minAmount }}可用</text>
            </view>
          </view>
          <view class="coupon-validity">
            <text class="validity-text">
              {{ formatDate(coupon.startTime) }} 至 {{ formatDate(coupon.endTime) }}
            </text>
          </view>
          <view v-if="selectedCouponId === coupon.id" class="selected-check">
            <text class="iconfont icon-check"></text>
          </view>
        </view>
      </view>
      
       <!-- 底部按钮 -->
       <view class="footer">
         <view class="btn-cancel" @click="onClose">取消</view>
         <view 
           class="btn-confirm" 
           :class="{ disabled: !selectedCouponId || loading }"
           @click="onConfirm"
         >
           <view v-if="loading">处理中...</view>
           <view v-else>确定</view>
         </view>
       </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'

const props = defineProps<{
  userId: number
}>

const emits = defineEmits(['close', 'confirm'])

const userId = ref(props.userId)

// 状态
const coupons = ref<any[]>([])
const filteredCoupons = ref<any[]>([])
const searchKeyword = ref('')
const selectedCouponId = ref<number | null>(null)
const loading = ref(false)

// 计算过滤后的优惠券列表
watch([() => coupons.value, () => searchKeyword.value], () => {
  if (!coupons.value) return
  
  const keyword = searchKeyword.value.toLowerCase().trim()
  if (!keyword) {
    filteredCoupons.value = [...coupons.value]
    return
  }
  
  filteredCoupons.value = coupons.value.filter(coupon => 
    coupon.name.toLowerCase().includes(keyword)
  )
})

// 方法
const onClose = () => {
  emits('close')
}

const onConfirm = () => {
  if (!selectedCouponId.value) return
  
  const selectedCoupon = coupons.value.find(c => c.id === selectedCouponId.value)
  if (selectedCoupon) {
    emits('confirm', selectedCoupon)
  }
}

const onSearch = () => {
  // 通过watch自动更新filteredCoupons
}

const selectCoupon = (coupon: any) => {
  selectedCouponId.value = coupon.id
}

 // 格式化日期
 const formatDate = (dateString: string): string => {
   const date = new Date(dateString)
   // 检查日期是否有效
   if (isNaN(date.getTime())) {
     return '无效日期'
   }
   return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
 }

// 获取用户可用优惠券
const fetchUserCoupons = async () => {
  if (!userId.value) return
  
  loading.value = true
  try {
    // 调用API获取用户可用优惠券
    const response = await fetch(`/api/coupons/user/${userId.value}/available`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    })
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }
    
    const data = await response.json()
    if (data.success) {
      coupons.value = data.data || []
    } else {
      uni.showToast({ title: data.message || '获取优惠券失败', icon: 'none' })
    }
  } catch (error) {
    console.error('获取用户优惠券失败:', error)
    uni.showToast({ title: '网络错误，请稍后重试', icon: 'none' })
  } finally {
    loading.value = false
  }
}

// 初始化
watch(() => userId.value, () => {
  if (userId.value) {
    fetchUserCoupons()
  }
})
</script>

<style lang="scss" scoped>
.coupon-selector-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 999;
  
  .mask {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.5);
  }
  
   .content {
     position: absolute;
     bottom: 0;
     left: 0;
     right: 0;
     background: #fff;
     border-top-left-radius: 20rpx;
     border-top-right-radius: 20rpx;
     max-height: 80vh;
     overflow: hidden;
   }
    
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 20rpx;
      border-bottom: 1px solid #eee;
      
      .title {
        font-size: $font-size-lg;
        font-weight: bold;
      }
      
      .close {
        font-size: $font-size-lg;
        color: $text-light;
      }
    }
    
    .search-bar {
      padding: 20rpx;
      
      input {
        width: 100%;
        height: 80rpx;
        padding: 0 20rpx;
        border: 1px solid #ddd;
        border-radius: 10rpx;
        font-size: $font-size-base;
        background: #fafafa;
      }
    }
    
    .coupon-list {
      .coupon-item {
        display: flex;
        align-items: center;
        padding: 20rpx;
        border-bottom: 1px solid #f0f0f0;
        position: relative;
        
        &:last-child {
          border-bottom: none;
        }
        
        .coupon-info {
          flex: 1;
          
          .coupon-name {
            font-size: $font-size-lg;
            font-weight: bold;
            margin-bottom: 8rpx;
          }
          
          .coupon-detail {
            display: flex;
            flex-wrap: wrap;
            gap: 10rpx;
            margin-bottom: 8rpx;
            
            text {
              font-size: $font-size-sm;
              color: $primary-color;
            }
            
            .condition {
              color: $text-light;
            }
          }
        }
        
        .coupon-validity {
          font-size: $font-size-xs;
          color: $text-light;
        }
        
        .selected-check {
          position: absolute;
          right: 20rpx;
          top: 50%;
          transform: translateY(-50%);
          
          .icon-check {
            font-size: 40rpx;
            color: $primary-color;
          }
        }
        
        &:hover {
          background: #fafafa;
        }
      }
    }
    
    .footer {
      display: flex;
      padding: 20rpx;
      border-top: 1px solid #eee;
      
      .btn-cancel, .btn-confirm {
        flex: 1;
        height: 80rpx;
        line-height: 80rpx;
        text-align: center;
        font-size: $font-size-base;
        border-radius: 10rpx;
        margin: 0 10rpx;
      }
      
      .btn-cancel {
        color: $text-light;
        border: 1px solid #ddd;
        background: #fff;
      }
      
      .btn-confirm {
        color: #fff;
        background: $primary-color;
        
        &.disabled {
          background: #ddd;
          color: #999;
        }
      }
    }
  }
}
</style>