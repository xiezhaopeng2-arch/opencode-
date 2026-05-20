<template>
  <view class="collect-page">
    <!-- 加载状态 -->
    <view class="loading-state" v-if="loading">
      <text class="loading-text">加载中...</text>
    </view>

    <!-- 错误状态 -->
    <view class="error-state" v-else-if="error">
      <text class="error-icon">😞</text>
      <text class="error-text">加载失败</text>
      <view class="retry-btn" @click="loadData">
        <text class="retry-text">点击重试</text>
      </view>
    </view>

    <!-- 空状态 -->
    <view class="empty-state" v-else-if="list.length === 0">
      <text class="empty-icon">💝</text>
      <text class="empty-text">还没有收藏商品</text>
      <text class="empty-desc">去逛逛，发现喜欢的商品吧</text>
      <navigator url="/pages/index/index" class="go-home-btn" open-type="switchTab">
        <text class="go-home-text">去首页</text>
      </navigator>
    </view>

    <!-- 收藏列表 -->
    <view class="collect-list" v-else>
      <view
        class="collect-item"
        v-for="item in list"
        :key="item.id"
        @click="onProduct(item.productId)"
      >
        <image
          class="item-image"
          :src="item.image || '/static/placeholder.png'"
          mode="aspectFill"
        />
        <view class="item-info">
          <text class="item-name">{{ item.name }}</text>
          <view class="item-price-row">
            <text class="item-price">¥{{ item.salePrice || item.price }}</text>
            <text class="item-original-price" v-if="item.salePrice && item.salePrice < item.price">
              ¥{{ item.price }}
            </text>
          </view>
          <text class="item-sold" v-if="item.sales > 0">已售{{ item.sales }}</text>
          <text class="item-sold" v-if="item.stock <= 0" style="color: #ff4d4f">已售罄</text>
        </view>
        <view class="item-action" @click.stop="onRemove(item)">
          <text class="remove-btn">取消收藏</text>
        </view>
      </view>

      <!-- 加载更多 -->
      <view class="load-more" v-if="hasMore && !loadingMore">
        <text class="load-more-text" @click="loadMore">加载更多</text>
      </view>
      <view class="loading-more" v-if="loadingMore">
        <text class="loading-text">加载中...</text>
      </view>
      <view class="no-more" v-if="!hasMore && list.length > 0">
        <text class="no-more-text">没有更多了</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { getCollections, removeCollection } from '@/api/collection'
import type { CollectionItem } from '@/api/collection'

const list = ref<CollectionItem[]>([])
const loading = ref(true)
const loadingMore = ref(false)
const error = ref(false)
const hasMore = ref(true)
const page = ref(1)
const pageSize = 20

// 加载数据
const loadData = async (isRefresh = true) => {
  if (isRefresh) {
    loading.value = true
    error.value = false
    page.value = 1
  }

  try {
    const res = await getCollections({ page: page.value, pageSize })
    if (isRefresh) {
      list.value = res.list
    } else {
      list.value = [...list.value, ...res.list]
    }
    hasMore.value = page.value < res.pagination.totalPages
    if (hasMore.value) page.value++
    error.value = false
  } catch (e: any) {
    if (isRefresh) error.value = true
    uni.showToast({ title: '加载失败', icon: 'none' })
  } finally {
    loading.value = false
    loadingMore.value = false
  }
}

// 加载更多
const loadMore = () => {
  if (!hasMore.value || loadingMore.value) return
  loadingMore.value = true
  loadData(false)
}

// 商品跳转
const onProduct = (productId: number) => {
  uni.navigateTo({ url: `/pages/product/detail?id=${productId}` })
}

// 取消收藏
const onRemove = async (item: CollectionItem) => {
  uni.showModal({
    title: '提示',
    content: '确定取消收藏该商品吗？',
    success: async (res) => {
      if (res.confirm) {
        try {
          await removeCollection(item.productId)
          list.value = list.value.filter((i) => i.productId !== item.productId)
          uni.showToast({ title: '已取消收藏', icon: 'success' })
        } catch (e: any) {
          uni.showToast({ title: '操作失败', icon: 'none' })
        }
      }
    },
  })
}

// 下拉刷新
const onPullDownRefresh = async () => {
  await loadData(true)
  uni.stopPullDownRefresh()
}

// 页面显示时刷新数据
onShow(() => {
  if (list.value.length === 0) {
    loadData(true)
  } else {
    loadData(true)
  }
})
</script>

<style lang="scss" scoped>
.collect-page {
  min-height: 100vh;
  background-color: $bg-color;
  padding-bottom: 30rpx;
}

// 加载/错误/空状态
.loading-state {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 200rpx 0;
  .loading-text { font-size: 28rpx; color: #999; }
}

.error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 200rpx 0;
  .error-icon { font-size: 96rpx; margin-bottom: 20rpx; }
  .error-text { font-size: 28rpx; color: #999; margin-bottom: 30rpx; }
  .retry-btn {
    background: #9B1C1C;
    padding: 18rpx 60rpx;
    border-radius: 40rpx;
    .retry-text { font-size: 28rpx; color: #fff; }
  }
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 160rpx 0;
  .empty-icon { font-size: 120rpx; margin-bottom: 24rpx; }
  .empty-text { font-size: 30rpx; color: #666; margin-bottom: 14rpx; }
  .empty-desc { font-size: 26rpx; color: #999; margin-bottom: 40rpx; }
  .go-home-btn {
    background: #9B1C1C;
    padding: 18rpx 60rpx;
    border-radius: 40rpx;
    .go-home-text { font-size: 28rpx; color: #fff; }
  }
}

// 收藏列表
.collect-list {
  padding: 20rpx 24rpx;
}

.collect-item {
  display: flex;
  align-items: center;
  background: #fff;
  border-radius: 16rpx;
  padding: 20rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.04);
  position: relative;

  .item-image {
    width: 160rpx;
    height: 160rpx;
    border-radius: 12rpx;
    flex-shrink: 0;
    background: #f5f5f5;
  }

  .item-info {
    flex: 1;
    margin-left: 20rpx;
    min-width: 0;

    .item-name {
      font-size: 28rpx;
      color: #333;
      font-weight: bold;
      display: -webkit-box;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
      overflow: hidden;
      margin-bottom: 12rpx;
    }

    .item-price-row {
      display: flex;
      align-items: baseline;
      margin-bottom: 8rpx;

      .item-price {
        font-size: 34rpx;
        font-weight: bold;
        color: #9B1C1C;
      }

      .item-original-price {
        font-size: 24rpx;
        color: #bbb;
        text-decoration: line-through;
        margin-left: 12rpx;
      }
    }

    .item-sold {
      font-size: 22rpx;
      color: #999;
    }
  }

  .item-action {
    margin-left: 16rpx;
    flex-shrink: 0;

    .remove-btn {
      font-size: 24rpx;
      color: #999;
      border: 1rpx solid #ddd;
      padding: 10rpx 24rpx;
      border-radius: 30rpx;
    }
  }
}

// 加载更多
.load-more, .loading-more, .no-more {
  text-align: center;
  padding: 30rpx 0;

  .load-more-text {
    font-size: 26rpx;
    color: #9B1C1C;
  }

  .loading-text {
    font-size: 26rpx;
    color: #999;
  }

  .no-more-text {
    font-size: 26rpx;
    color: #ccc;
  }
}
</style>
