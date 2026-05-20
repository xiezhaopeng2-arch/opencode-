<template>
  <view class="search-page">
    <!-- 搜索栏 -->
    <view class="search-bar">
      <view class="search-input-wrap">
        <text class="iconfont icon-search search-icon"></text>
        <input 
          class="search-input"
          type="text" 
          placeholder="请输入商品关键词" 
          v-model="keyword"
          @confirm="onSearch"
          confirm-type="search"
        />
      </view>
      <view class="search-btn" @click="onSearch">搜索</view>
    </view>

    <!-- 内容区域 -->
    <view class="content">
      <!-- 加载中状态 -->
      <view v-if="loading" class="loading">
        <text>正在搜索...</text>
      </view>

      <!-- 搜索结果列表 -->
      <view v-else-if="products.length > 0" class="product-list">
        <view 
          v-for="product in products" 
          :key="product.id" 
          class="product-item"
          @click="goToProductDetail(product.id)"
        >
          <image 
            :src="product.image" 
            mode="aspectFill"
            class="product-image"
          />
          <view class="product-info">
            <text class="product-name">{{ product.name }}</text>
            <text v-if="product.subtitle" class="product-subtitle">{{ product.subtitle }}</text>
            <view class="product-price">
              <text class="sale-price">¥{{ product.salePrice }}</text>
              <text v-if="product.price > product.salePrice" class="original-price">¥{{ product.price }}</text>
            </view>
            <text class="product-sales">已售{{ product.sales }}件</text>
          </view>
        </view>
      </view>

      <!-- 搜索结果为空 -->
      <view v-else-if="searched && !loading" class="empty-result">
        <text>未找到相关商品</text>
      </view>
    </view>

    <!-- 分页 -->
    <view v-if="total > 0 && !loading" class="pagination">
      <text>{{ currentPage }} / {{ totalPages }} 页</text>
      <view class="page-btns">
        <view class="btn" :class="{ disabled: currentPage <= 1 }" @click="prevPage">上一页</view>
        <view class="btn" :class="{ disabled: currentPage >= totalPages }" @click="nextPage">下一页</view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { searchProducts } from '@/api/search'

// 搜索关键词
const keyword = ref('')

// 商品列表
const products = ref<any[]>([])
// 分页信息
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)
const totalPages = ref(0)
const loading = ref(false)
const searched = ref(false)

// 搜索函数
const onSearch = async () => {
  const kw = keyword.value.trim()
  if (!kw) {
    uni.showToast({ title: '请输入搜索关键词', icon: 'none' })
    return
  }

  // 重置分页
  currentPage.value = 1
  products.value = []
  searched.value = true
  
  await fetchProducts()
}

// 获取商品列表
const fetchProducts = async () => {
  loading.value = true
  try {
    const res = await searchProducts({
      keyword: keyword.value.trim(),
      page: currentPage.value,
      pageSize: pageSize.value
    })
    // 兼容不同的返回结构
    const list = res.list || res.data?.list || []
    const pagination = res.pagination || res.data?.pagination || {}
    
    products.value = list
    total.value = pagination.total || 0
    totalPages.value = pagination.totalPages || 0
  } catch (e: any) {
    console.error('Search error:', e)
    uni.showToast({ title: e.message || '搜索失败', icon: 'none' })
  } finally {
    loading.value = false
  }
}

// 上一页
const prevPage = () => {
  if (currentPage.value > 1) {
    currentPage.value--
    fetchProducts()
  }
}

// 下一页
const nextPage = () => {
  if (currentPage.value < totalPages.value) {
    currentPage.value++
    fetchProducts()
  }
}

// 跳转到商品详情页
const goToProductDetail = (productId: number) => {
  uni.navigateTo({ url: `/pages/product/detail?id=${productId}` })
}

onMounted(() => {
  // 页面加载时如果URL带关键词则自动搜索
  try {
    const pages = getCurrentPages()
    const currentPageInstance = pages[pages.length - 1] as any
    if (currentPageInstance?.options?.keyword) {
      keyword.value = currentPageInstance.options.keyword
      onSearch()
    }
  } catch (e) {
    // Ignore errors in H5 mode if getCurrentPages behaves differently
  }
})
</script>

<style lang="scss" scoped>
.search-page {
  min-height: 100vh;
  background-color: #f5f5f5;
  display: flex;
  flex-direction: column;

  .search-bar {
    position: sticky;
    top: 0;
    z-index: 100;
    background-color: #9B1C1C;
    padding: 20rpx 24rpx;
    display: flex;
    align-items: center;
    gap: 16rpx;

    .search-input-wrap {
      flex: 1;
      height: 64rpx;
      background-color: #ffffff;
      border-radius: 32rpx;
      display: flex;
      align-items: center;
      padding: 0 24rpx;

      .search-icon {
        color: #999;
        margin-right: 12rpx;
        font-size: 28rpx;
      }

      .search-input {
        flex: 1;
        font-size: 28rpx;
        height: 100%;
      }
    }

    .search-btn {
      width: 100rpx;
      height: 64rpx;
      line-height: 64rpx;
      text-align: center;
      background-color: rgba(255, 255, 255, 0.2);
      color: #fff;
      border-radius: 32rpx;
      font-size: 28rpx;
    }
  }

  .content {
    flex: 1;
    padding-bottom: 20rpx;
  }

  .loading {
    padding: 100rpx 0;
    text-align: center;
    color: #999;
    font-size: 28rpx;
  }

  .product-list {
    padding: 20rpx 24rpx;
  }

  .product-item {
    display: flex;
    background-color: #ffffff;
    border-radius: 16rpx;
    padding: 24rpx;
    margin-bottom: 20rpx;

    .product-image {
      width: 180rpx;
      height: 180rpx;
      border-radius: 12rpx;
      flex-shrink: 0;
    }

    .product-info {
      flex: 1;
      margin-left: 24rpx;
      display: flex;
      flex-direction: column;
      justify-content: space-between;

      .product-name {
        font-size: 30rpx;
        color: #333;
        font-weight: 500;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }

      .product-subtitle {
        font-size: 24rpx;
        color: #999;
        margin-top: 8rpx;
        display: -webkit-box;
        -webkit-line-clamp: 1;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }

      .product-price {
        display: flex;
        align-items: baseline;
        margin-top: 12rpx;

        .sale-price {
          font-size: 32rpx;
          color: #e4393c;
          font-weight: bold;
        }

        .original-price {
          font-size: 24rpx;
          color: #999;
          text-decoration: line-through;
          margin-left: 12rpx;
        }
      }

      .product-sales {
        font-size: 22rpx;
        color: #999;
        margin-top: 8rpx;
      }
    }
  }

  .empty-result {
    padding: 150rpx 0;
    text-align: center;
    color: #999;
    font-size: 28rpx;
  }

  .pagination {
    position: sticky;
    bottom: 0;
    background-color: #ffffff;
    padding: 20rpx 24rpx;
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-top: 1px solid #eee;
    font-size: 26rpx;
    color: #666;

    .page-btns {
      display: flex;
      gap: 16rpx;

      .btn {
        padding: 8rpx 24rpx;
        background-color: #9B1C1C;
        color: #fff;
        border-radius: 8rpx;
        font-size: 24rpx;

        &.disabled {
          background-color: #ccc;
          color: #fff;
        }
      }
    }
  }
}
</style>
