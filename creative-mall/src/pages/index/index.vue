<template>
  <view class="index-page">
    <!-- 搜索栏 -->
    <view class="search-bar">
      <view class="search-input" @click="onSearch">
        <text class="iconfont icon-search"></text>
        <text class="placeholder">搜索文创商品</text>
      </view>
    </view>
    
    <!-- 轮播图 -->
    <swiper class="banner" indicator-dots autoplay circular>
      <swiper-item v-for="item in banners" :key="item.id">
        <image :src="item.image" mode="aspectFill" />
      </swiper-item>
    </swiper>
    
    <!-- 分类入口 -->
    <view class="category-nav">
      <view class="category-item" v-for="cat in categories" :key="cat.id" @click="onCategoryClick(cat.id)">
        <image :src="cat.icon" mode="aspectFit" />
        <text>{{ cat.name }}</text>
      </view>
    </view>
    
    <!-- 热门推荐 -->
    <view class="section">
      <view class="section-header">
        <text class="title">热门推荐</text>
        <text class="more" @click="onMoreClick">更多 ></text>
      </view>
      <view class="product-grid">
        <ProductCard v-for="product in hotProducts" :key="product.id" :product="product" />
      </view>
    </view>
    
    <!-- 新品上架 -->
    <view class="section">
      <view class="section-header">
        <text class="title">新品上架</text>
        <text class="more" @click="onMoreClick">更多 ></text>
      </view>
      <view class="product-grid">
        <ProductCard v-for="product in newProducts" :key="product.id" :product="product" />
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import ProductCard from '@/components/ProductCard.vue'
import { getBanners, getCategories, getProducts, getRecommendProducts } from '@/api/product'

// 数据
const banners = ref<any[]>([])
const categories = ref<any[]>([])
const hotProducts = ref<any[]>([])
const newProducts = ref<any[]>([])
const activeTab = ref(0)
const loading = ref(false)

// Tab配置
const tabs = [
  { id: 0, name: '推荐' },
  { id: 1, name: '新品' },
  { id: 2, name: '销量' },
  { id: 3, name: '价格' }
]

// 加载数据
const loadData = async () => {
  loading.value = true
  try {
    const [bannerRes, categoryRes, recommendRes] = await Promise.all([
      getBanners(1),
      getCategories(),
      getRecommendProducts(10)
    ])
    banners.value = bannerRes
    categories.value = categoryRes.slice(0, 5) // 只取前5个显示
    hotProducts.value = recommendRes.slice(0, 4)
    newProducts.value = recommendRes.slice(4, 8)
  } catch (e: any) {
    uni.showToast({ title: e.message || '加载失败', icon: 'none' })
  } finally {
    loading.value = false
  }
}

// Tab切换
const onTabChange = async (index: number) => {
  activeTab.value = index
  const sortMap = ['', 'latest', 'sales', 'price_asc']
  try {
    const res = await getProducts({ sort: sortMap[index], pageSize: 10 })
    if (index === 1) {
      newProducts.value = res.list
    } else if (index === 2) {
      hotProducts.value = res.list
    }
  } catch (e: any) {
    uni.showToast({ title: e.message || '加载失败', icon: 'none' })
  }
}

// 搜索
const onSearch = () => {
  uni.navigateTo({ url: '/pages/search/index' })
}

// 分类点击
const onCategoryClick = (cat: any) => {
  uni.switchTab({ url: '/pages/category/index' })
}

// 更多点击
const onMoreClick = (type: string) => {
  if (type === 'hot') {
    uni.switchTab({ url: '/pages/category/index' })
  } else {
    uni.switchTab({ url: '/pages/category/index' })
  }
}

// 跳转商品详情
const onProductClick = (id: number) => {
  uni.navigateTo({ url: `/pages/product/detail?id=${id}` })
}

onMounted(() => {
  loadData()
})
</script>

<style lang="scss" scoped>
.index-page {
  min-height: 100vh;
  background-color: $bg-color;
  
  .search-bar {
    padding: $spacing-sm $spacing-base;
    background-color: $primary-color;
    
    .search-input {
      display: flex;
      align-items: center;
      background-color: $bg-white;
      border-radius: $radius-round;
      padding: $spacing-sm $spacing-base;
      
      .placeholder {
        margin-left: $spacing-sm;
        color: $text-light;
        font-size: $font-size-base;
      }
    }
  }
  
  .banner {
    height: 320rpx;
    
    image {
      width: 100%;
      height: 100%;
    }
  }
  
  .category-nav {
    display: flex;
    justify-content: space-around;
    padding: $spacing-base;
    background-color: $bg-white;
    
    .category-item {
      display: flex;
      flex-direction: column;
      align-items: center;
      
      image {
        width: 80rpx;
        height: 80rpx;
        margin-bottom: $spacing-xs;
      }
      
      text {
        font-size: $font-size-sm;
        color: $text-color;
      }
    }
  }
  
  .section {
    margin-top: $spacing-sm;
    background-color: $bg-white;
    padding: $spacing-base;
    
    .section-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: $spacing-base;
      
      .title {
        font-size: $font-size-lg;
        font-weight: bold;
        color: $text-color;
      }
      
      .more {
        font-size: $font-size-sm;
        color: $text-light;
      }
    }
    
    .product-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: $spacing-sm;
    }
  }
}
</style>
