<template>
  <view class="review-list">
    <!-- 评分统计 -->
    <view class="review-stats" v-if="statistics">
      <view class="stats-summary">
        <view class="average-rating">
          <text class="rating-value">{{ statistics.averageRating }}</text>
          <text class="rating-label">综合评分</text>
        </view>
        <view class="rating-distribution">
          <view class="rating-item" v-for="(count, rating) in statistics.ratingDistribution" :key="rating">
            <text class="rating-label">{{ rating }}星</text>
            <view class="rating-bar">
              <view class="rating-fill" :style="{ width: getRatingPercentage(count) + '%' }"></view>
            </view>
            <text class="rating-count">{{ count }}</text>
          </view>
        </view>
      </view>
      <view class="stats-info">
        <text class="total-reviews">共{{ statistics.total }}条评价</text>
        <text class="good-rate">好评率{{ statistics.goodRate }}%</text>
      </view>
    </view>

    <!-- 筛选标签 -->
    <view class="review-filter">
      <view 
        class="filter-item" 
        :class="{ active: currentFilter === 'all' }"
        @click="setFilter('all')"
      >
        <text>全部</text>
      </view>
      <view 
        class="filter-item" 
        :class="{ active: currentFilter === 'hasImage' }"
        @click="setFilter('hasImage')"
      >
        <text>有图</text>
      </view>
      <view 
        class="filter-item" 
        :class="{ active: currentFilter === 'rating' }"
        @click="setFilter('rating')"
      >
        <text>按评分</text>
      </view>
    </view>

    <!-- 评论列表 -->
    <view class="reviews-container">
      <view class="review-item" v-for="review in reviews" :key="review.id">
        <view class="review-header">
          <view class="user-info">
            <image class="user-avatar" :src="review.user.avatar" mode="aspectFill" />
            <text class="user-name">{{ review.user.nickname }}</text>
          </view>
          <view class="review-rating">
            <view class="stars">
              <view 
                class="star" 
                v-for="star in 5" 
                :key="star"
                :class="{ filled: star <= review.rating }"
              ></view>
            </view>
            <text class="review-time">{{ formatTime(review.createdAt) }}</text>
          </view>
        </view>
        
        <view class="review-content" v-if="review.content">
          <text>{{ review.content }}</text>
        </view>
        
        <view class="review-images" v-if="review.images && review.images.length > 0">
          <image 
            class="review-image" 
            v-for="(image, index) in review.images" 
            :key="index"
            :src="image" 
            mode="aspectFill"
            @click="previewImage(index, review.images)"
          />
        </view>
      </view>

      <!-- 空状态 -->
      <view class="empty-state" v-if="reviews.length === 0 && !loading">
        <text class="empty-text">暂无评价</text>
      </view>

      <!-- 加载更多 -->
      <view class="load-more" v-if="hasMore && reviews.length > 0">
        <text @click="loadMore">加载更多</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { getProductReviews } from '@/api/review'

interface ReviewUser {
  nickname: string
  avatar: string
}

interface Review {
  id: number
  userId: number
  user: ReviewUser
  rating: number
  content: string
  images: string[]
  isAnonymous: boolean
  createdAt: string
}

interface ReviewStatistics {
  total: number
  averageRating: number
  goodRate: number
  ratingDistribution: {
    '5': number
    '4': number
    '3': number
    '2': number
    '1': number
  }
}

interface Props {
  productId: number
}

const props = defineProps<Props>()

const reviews = ref<Review[]>([])
const statistics = ref<ReviewStatistics | null>(null)
const loading = ref(false)
const currentFilter = ref<'all' | 'hasImage' | 'rating'>('all')
const currentPage = ref(1)
const pageSize = 10
const hasMore = ref(true)

// 获取评论列表
const fetchReviews = async (page = 1, append = false) => {
  if (loading.value) return
  
  loading.value = true
  try {
    const params: any = {
      page,
      pageSize,
      sortBy: currentFilter.value === 'rating' ? 'rating' : 'newest'
    }
    
    if (currentFilter.value === 'hasImage') {
      params.hasImage = true
    }
    
    const res = await getProductReviews(props.productId, params)
    
    if (append) {
      reviews.value = [...reviews.value, ...res.list]
    } else {
      reviews.value = res.list
      statistics.value = res.statistics
    }
    
    hasMore.value = res.list.length === pageSize
    currentPage.value = page
  } catch (error) {
    console.error('获取评论列表失败:', error)
  } finally {
    loading.value = false
  }
}

// 设置筛选
const setFilter = (filter: 'all' | 'hasImage' | 'rating') => {
  currentFilter.value = filter
  currentPage.value = 1
  hasMore.value = true
  fetchReviews()
}

// 加载更多
const loadMore = () => {
  if (hasMore.value && !loading.value) {
    fetchReviews(currentPage.value + 1, true)
  }
}

// 计算评分百分比
const getRatingPercentage = (count: number) => {
  if (!statistics.value || statistics.value.total === 0) return 0
  return Math.round((count / statistics.value.total) * 100)
}

// 格式化时间
const formatTime = (dateString: string) => {
  const date = new Date(dateString)
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  
  const minutes = Math.floor(diff / (1000 * 60))
  const hours = Math.floor(diff / (1000 * 60 * 60))
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  
  if (minutes < 60) return `${minutes}分钟前`
  if (hours < 24) return `${hours}小时前`
  if (days < 30) return `${days}天前`
  
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

// 预览图片
const previewImage = (index: number, images: string[]) => {
  uni.previewImage({
    urls: images,
    current: index
  })
}

// 监听productId变化
watch(() => props.productId, (newVal) => {
  if (newVal) {
    currentPage.value = 1
    hasMore.value = true
    fetchReviews()
  }
})

onMounted(() => {
  if (props.productId) {
    fetchReviews()
  }
})
</script>

<style lang="scss" scoped>
.review-list {
  background-color: $bg-white;
  
  .review-stats {
    padding: $spacing-md;
    border-bottom: 1px solid $border-color;
    
    .stats-summary {
      display: flex;
      align-items: center;
      margin-bottom: $spacing-sm;
      
      .average-rating {
        text-align: center;
        margin-right: $spacing-lg;
        
        .rating-value {
          font-size: 48rpx;
          font-weight: bold;
          color: $price-color;
        }
        
        .rating-label {
          font-size: $font-size-sm;
          color: $text-light;
          display: block;
        }
      }
      
      .rating-distribution {
        flex: 1;
        
        .rating-item {
          display: flex;
          align-items: center;
          margin-bottom: $spacing-xs;
          
          .rating-label {
            width: 60rpx;
            font-size: $font-size-sm;
            color: $text-light;
          }
          
          .rating-bar {
            flex: 1;
            height: 16rpx;
            background-color: $bg-color;
            border-radius: 8rpx;
            margin: 0 $spacing-xs;
            overflow: hidden;
            
            .rating-fill {
              height: 100%;
              background-color: $price-color;
              border-radius: 8rpx;
            }
          }
          
          .rating-count {
            width: 60rpx;
            font-size: $font-size-sm;
            color: $text-light;
            text-align: right;
          }
        }
      }
    }
    
    .stats-info {
      display: flex;
      justify-content: space-between;
      font-size: $font-size-sm;
      color: $text-light;
    }
  }
  
  .review-filter {
    display: flex;
    padding: $spacing-sm;
    border-bottom: 1px solid $border-color;
    
    .filter-item {
      padding: $spacing-xs $spacing-md;
      margin-right: $spacing-sm;
      border-radius: $radius-md;
      background-color: $bg-color;
      font-size: $font-size-sm;
      color: $text-color;
      
      &.active {
        background-color: $price-color;
        color: $text-white;
      }
    }
  }
  
  .reviews-container {
    .review-item {
      padding: $spacing-md;
      border-bottom: 1px solid $border-color;
      
      .review-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: $spacing-sm;
        
        .user-info {
          display: flex;
          align-items: center;
          
          .user-avatar {
            width: 64rpx;
            height: 64rpx;
            border-radius: 50%;
            margin-right: $spacing-sm;
          }
          
          .user-name {
            font-size: $font-size-base;
            color: $text-color;
          }
        }
        
        .review-rating {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          
          .stars {
            display: flex;
            
            .star {
              width: 24rpx;
              height: 24rpx;
              margin-left: 4rpx;
              background-color: $border-color;
              border-radius: 50%;
              
              &.filled {
                background-color: $price-color;
              }
            }
          }
          
          .review-time {
            font-size: $font-size-sm;
            color: $text-light;
            margin-top: 4rpx;
          }
        }
      }
      
      .review-content {
        font-size: $font-size-base;
        color: $text-color;
        line-height: 1.5;
        margin-bottom: $spacing-sm;
      }
      
      .review-images {
        display: flex;
        flex-wrap: wrap;
        
        .review-image {
          width: 200rpx;
          height: 200rpx;
          margin-right: $spacing-sm;
          margin-bottom: $spacing-sm;
          border-radius: $radius-sm;
        }
      }
    }
    
    .empty-state {
      padding: $spacing-xl;
      text-align: center;
      
      .empty-text {
        color: $text-light;
        font-size: $font-size-base;
      }
    }
    
    .load-more {
      padding: $spacing-md;
      text-align: center;
      color: $price-color;
      font-size: $font-size-base;
    }
  }
}
</style>