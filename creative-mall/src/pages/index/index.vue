<template>
  <view class="index-page">
    <!-- 搜索栏 -->
    <view class="search-bar">
      <view class="search-input" @click="onSearch">
        <text class="iconfont icon-search"></text>
        <text class="placeholder">搜索文创商品</text>
      </view>
    </view>

    <!-- 内容区 - 使用 StateWrapper -->
    <StateWrapper
      :loading="pageState.loading.value"
      :empty="pageState.empty.value"
      :error="pageState.error.value"
      :data="products"
      :empty-config="{ title: '暂无商品', description: '暂时没有商品哦', actionText: '' }"
      @error-action="loadData"
    >
      <!-- 轮播图 -->
      <swiper v-if="banners.length" class="banner" indicator-dots autoplay circular>
        <swiper-item v-for="item in banners" :key="item.id">
          <image :src="item.image" mode="aspectFill" />
        </swiper-item>
      </swiper>

      <!-- 分类入口 -->
      <view v-if="categories.length" class="category-nav">
        <view class="category-item" v-for="cat in categories" :key="cat.id" @click="onCategoryClick(cat.id)">
          <image :src="cat.icon" mode="aspectFit" />
          <text>{{ cat.name }}</text>
        </view>
      </view>

      <!-- 热门推荐 -->
      <view v-if="hotProducts.length" class="section">
        <view class="section-header">
          <text class="title">热门推荐</text>
          <text class="more" @click="onMoreClick">更多 ></text>
        </view>
        <view class="product-grid">
          <ProductCard v-for="product in hotProducts" :key="product.id" :product="product" />
        </view>
      </view>

      <!-- 新品上架 -->
      <view v-if="newProducts.length" class="section">
        <view class="section-header">
          <text class="title">新品上架</text>
          <text class="more" @click="onMoreClick">更多 &gt;</text>
        </view>
        <view class="product-grid">
          <ProductCard v-for="product in newProducts" :key="product.id" :product="product" />
        </view>
      </view>
    </StateWrapper>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import ProductCard from '@/components/ProductCard.vue'
import StateWrapper from '@/components/StateWrapper.vue'
import { usePageState } from '@/composables/usePageState'
import { getCategories, getProducts, getRecommendProducts, getBanners } from '@/api/product'

const pageState = usePageState()

const banners = ref<any[]>([])
const categories = ref<any[]>([])
const hotProducts = ref<any[]>([])
const newProducts = ref<any[]>([])
const products = ref<any[]>([])

// 格式化价格，保留2位小数
const formatPrice = (price: string | number): number => {
  const num = typeof price === 'string' ? parseFloat(price) : price
  return isNaN(num) ? 0 : parseFloat(num.toFixed(2))
}

// 转换后端产品数据为 ProductCard 组件期望的格式
const formatProduct = (product: any) => {
  // 开发环境调试日志
  if (import.meta.env.DEV) {
    console.log('📦 商品原始数据:', product)
  }
  
  // 获取API基础URL
  const baseUrl = import.meta.env.VITE_API_BASE_URL || ''
  
  // 处理图片：优先使用 image 字段，其次尝试 images 字段
  let imageUrl = ''
  
  // 1. 优先使用后端返回的 image 字段（已经解析好的第一个图片URL）
  if (product.image && typeof product.image === 'string') {
    imageUrl = product.image
  }
  // 2. 如果 image 为空，尝试解析 images 字段
  else if (product.images) {
    if (typeof product.images === 'string') {
      // 如果是 JSON 字符串，尝试解析
      if (product.images.startsWith('[')) {
        try {
          const parsed = JSON.parse(product.images)
          if (Array.isArray(parsed) && parsed.length > 0) {
            imageUrl = parsed[0]
          }
        } catch {
          // 解析失败， imageUrl 保持为空
        }
      } else {
        // 可能是单个 URL 字符串
        imageUrl = product.images
      }
    } else if (Array.isArray(product.images) && product.images.length > 0) {
      // 如果已经是数组
      imageUrl = product.images[0]
    }
  }
  
  // 3. 如果图片URL是相对路径，拼接基础URL
  if (imageUrl && !imageUrl.startsWith('http') && baseUrl) {
    // 确保拼接时没有重复的斜杠
    imageUrl = `${baseUrl.replace(/\/$/, '')}/${imageUrl.replace(/^\//, '')}`
  }
  
  // 4. 如果没有图片，使用占位图服务（生产环境必须依赖网络）
  // TODO: 上线前替换为项目CDN的默认图片，例如：'https://cdn.example.com/images/default-product.png'
  if (!imageUrl) {
    // 使用picsum.photos，通常更稳定
    imageUrl = 'https://picsum.photos/300/300?grayscale&blur=1'
  }
  
  // 开发环境调试日志
  if (import.meta.env.DEV) {
    console.log(`🖼️ 商品图片URL: ${product.name} -> ${imageUrl}`)
  }
  
  return {
    id: product.id,
    name: product.name,
    image: imageUrl,
    price: formatPrice(product.salePrice || product.price), // 销售价作为显示价格
    originalPrice: product.price && product.price !== product.salePrice ? formatPrice(product.price) : undefined
  }
}

const loadData = async () => {
  pageState.setLoading()
  try {
    const [categoryRes, bannerRes, hotRes, newRes] = await Promise.all([
      getCategories(),
      getBanners(1),
      getRecommendProducts(10),
      getProducts({ sort: 'latest', pageSize: 10 })
    ])
    categories.value = categoryRes || []
    banners.value = bannerRes || []
    // 转换产品数据格式
    hotProducts.value = (hotRes || []).map(formatProduct)
    newProducts.value = (newRes?.list || []).map(formatProduct)
    // 用于 StateWrapper 的 data 检查，合并所有商品
    products.value = [...hotProducts.value, ...newProducts.value]
    pageState.setSuccess(products.value)
  } catch (e: any) {
    pageState.setError(e.message || '加载失败')
  }
}

const onSearch = () => {
  uni.navigateTo({ url: '/pages/search/index' })
}

const onCategoryClick = (id: number) => {
  uni.navigateTo({ url: `/pages/category/index?catId=${id}` })
}

const onMoreClick = () => {
  uni.navigateTo({ url: '/pages/category/index' })
}

loadData()
</script>

<style lang="scss" scoped>
@import '@/styles/design-tokens.scss';

.index-page {
  min-height: 100vh;
  background-color: $color-bg-page;
}

.search-bar {
  position: sticky;
  top: 0;
  z-index: 100;
  padding: $spacing-sm $spacing-md;
  background: linear-gradient(to right, $color-nav-bg, $color-nav-bg-end);
}

.search-input {
  display: flex;
  align-items: center;
  height: 64rpx;
  padding: 0 $spacing-md;
  background-color: rgba(255, 255, 255, 0.9);
  border-radius: $radius-lg;

  .iconfont {
    margin-right: $spacing-sm;
    color: $color-text-placeholder;
  }

  .placeholder {
    color: $color-text-placeholder;
    font-size: $font-size-sm;
  }
}

.banner {
  height: 300rpx;
  margin: $spacing-md;

  image {
    width: 100%;
    height: 100%;
    border-radius: $radius-md;
  }
}

.category-nav {
  display: flex;
  justify-content: space-around;
  padding: $spacing-lg $spacing-md;

  .category-item {
    display: flex;
    flex-direction: column;
    align-items: center;

    image {
      width: 80rpx;
      height: 80rpx;
      margin-bottom: $spacing-sm;
    }

    text {
      font-size: $font-size-xs;
      color: $color-text-secondary;
    }
  }
}

.section {
  padding: $spacing-md;

  .section-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: $spacing-md;

    .title {
      font-size: $font-size-lg;
      font-weight: $font-weight-bold;
      color: $color-text-primary;
    }

    .more {
      font-size: $font-size-sm;
      color: $color-text-placeholder;
    }
  }
}

.product-grid {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  padding: 0 $spacing-sm;

  :deep(.product-card) {
    width: calc(50% - $spacing-sm);
    margin-bottom: $spacing-md;
  }
}
</style>