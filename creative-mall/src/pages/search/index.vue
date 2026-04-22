<template>
  <view class="search-page">
    <!-- 固定顶部搜索�?-->
    <view class="search-bar">
      <input 
        type="text" 
        placeholder="请输入商品关键词" 
        v-model="keyword"
        @keyup.enter="onSearch"
        clearable
      />
      <button @click="onSearch" class="search-btn">搜索</button>
    </view>

    <!-- 加载中状�?-->
    <view v-if="loading" class="loading">
      <text>正在搜索...</text>
    </view>

    <!-- 搜索结果列表 -->
    <view v-else-if="!loading && products.length > 0" class="product-list">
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
          <text class="product-sales">已售{{ product.sales }}�?/text>
        </view>
      </view>
    </view>

    <!-- 搜索结果为空 -->
    <view v-else-if="!loading && products.length === 0 && searched" class="empty-result">
      <text>未找到相关商�?/text>
    </view>

    <!-- 分页�?-->
    <view v-if="!loading && total > 0 && !emptyResult" class="pagination">
      <text>{{ currentPage }} / {{ totalPages }} �?/text>
      <button @click="prevPage" :disabled="currentPage <= 1">上一�?/button>
      <button @click="nextPage" :disabled="currentPage >= totalPages">下一�?/button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { searchProducts, saveSearchHistory } from '@/api/search'

// 搜索关键�?
const keyword = ref('')

// 商品列表
const products = ref<Array<any>>([])
// 分页信息
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)
const totalPages = ref(0)
const loading = ref(false)
const searched = ref(false)

// 搜索函数
const onSearch = async () => {
  if (!keyword.value.trim()) {
    uni.showToast({ title: '请输入搜索关键词', icon: 'none' })
    return
  }

  // 重置分页
  currentPage.value = 1
  searched.value = true
  
  try {
    await fetchProducts()
    // 保存搜索历史（仅在搜索成功时保存�?
    await saveSearchHistory({ keyword: keyword.value.trim() })
  } catch (error) {
    uni.showToast({ title: '搜索失败', icon: 'none' })
  }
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
    if (currentPage.value === 1) {
      products.value = res.list
    } else {
      products.value = [...products.value, ...res.list]
    }
    total.value = res.total
    totalPages.value = Math.ceil(total.value / pageSize.value)
  } catch (e: any) {
    uni.showToast({ title: e.message || '搜索失败', icon: 'none' })
  } finally {
    loading.value = false
  }
}

// 上一�?const prevPage = () => {
  if (currentPage.value > 1) {
    currentPage.value--
    fetchProducts()
  }
}

// 下一�?const nextPage = () => {
  if (currentPage.value < totalPages.value) {
    currentPage.value++
    fetchProducts()
  }
}

// 跳转到商品详情页
const goToProductDetail = (productId: number) => {
  uni.navigateTo({ url: `/pages/product/detail?id=${productId}` })
}

// 监听关键词变化（可选：实时搜索�?// watch(keyword, (newVal) => {
//   if (newVal.trim() !== '') {
//     onSearch()
//   }
// })

onMounted(() => {
  // 页面加载时如果有关键词则自动搜索
  if (keyword.value.trim()) {
    onSearch()
  }
})
</script>

<style lang="scss" scoped>
.search-page {
  position: relative;
  min-height: 100vh;
  background-color: $bg-color;

  .search-bar {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    height: 90rpx;
    padding: $spacing-sm $spacing-base;
    background-color: $primary-color;
    display: flex;
    align-items: center;
    z-index: 100;

    input {
      flex: 1;
      height: 60rpx;
      background-color: $bg-white;
      border-radius: $radius-round;
      padding: 0 $spacing-base;
      font-size: $font-size-base;
      margin-right: $spacing-sm;
    }

    .search-btn {
      width: 80rpx;
      height: 60rpx;
      background-color: $bg-white;
      color: $primary-color;
      border-radius: $radius-round;
      font-size: $font-size-base;
    }
  }

  .loading {
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    text-align: center;
    color: $text-color;
    font-size: $font-size-lg;
  }

  .product-list {
    padding-top: 90rpx; // 为了被固定搜索栏覆盖
    padding-bottom: $spacing-base;
  }

  .product-item {
    display: flex;
    padding: $spacing-base;
    background-color: $bg-white;
    margin-bottom: $spacing-sm;

    .product-image {
      width: 160rpx;
      height: 160rpx;
      border-radius: $radius-sm;
    }

    .product-info {
      flex: 1;
      margin-left: $spacing-base;
      display: flex;
      flex-direction: column;
      justify-content: space-between;

      .product-name {
        font-size: $font-size-lg;
        color: $text-color;
        line-height: 1.4;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }

      .product-subtitle {
        font-size: $font-size-sm;
        color: $text-light;
        margin-top: $spacing-xs;
        line-height: 1.4;
        display: -webkit-box;
        -webkit-line-clamp: 1;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }

      .product-price {
        display: flex;
        align-items: baseline;

        .sale-price {
          font-size: $font-size-lg;
          color: $danger-color;
          font-weight: bold;
        }

        .original-price {
          font-size: $font-size-sm;
          color: $text-light;
          text-decoration: line-through;
          margin-left: $spacing-sm;
        }
      }

      .product-sales {
        font-size: $font-size-sm;
        color: $text-light;
      }
    }
  }

  .empty-result {
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    text-align: center;
    color: $text-light;
    font-size: $font-size-lg;
    padding-top: 200rpx;
  }

  .pagination {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    height: 80rpx;
    background-color: $bg-white;
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0 $spacing-base;
    font-size: $font-size-sm;
    color: $text-color;
    border-top: 1px solid $border-color;

    button {
      width: 80rpx;
      height: 40rpx;
      background-color: $primary-color;
      color: $bg-white;
      border-radius: $radius-sm;
      font-size: $font-size-sm;

      &:disabled {
        background-color: $border-color;
        color: $text-light;
      }
    }
  }
}
</style>