<template>
  <view class="category-page">
    <!-- 左侧分类菜单 -->
    <scroll-view class="left-sidebar" scroll-y>
      <view
        v-for="category in categories"
        :key="category.id"
        class="category-item"
        :class="{ active: activeCategory === category.id }"
        @click="onCategoryClick(category.id)"
      >
        <text>{{ category.name }}</text>
      </view>
    </scroll-view>

    <!-- 右侧商品列表 -->
    <scroll-view class="right-content" scroll-y>
      <StateWrapper
        :loading="pageState.loading.value"
        :empty="pageState.empty.value"
        :error="pageState.error.value"
        :data="products"
        :empty-config="{ title: '该分类暂无商品', actionText: '' }"
        @error-action="loadProducts"
      >
        <!-- 子分类 -->
        <view v-if="subCategories.length" class="sub-categories">
          <view
            v-for="sub in subCategories"
            :key="sub.id"
            class="sub-category-item"
            :class="{ active: activeSubCategory === sub.id }"
            @click="onSubCategoryClick(sub.id)"
          >
            <text>{{ sub.name }}</text>
          </view>
        </view>

        <!-- 商品瀑布流 -->
        <view v-if="products.length" class="product-grid">
          <ProductCard
            v-for="product in products"
            :key="product.id"
            :product="product"
          />
        </view>
      </StateWrapper>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { onLoad, onReachBottom } from '@dcloudio/uni-app'
import ProductCard from '@/components/ProductCard.vue'
import StateWrapper from '@/components/StateWrapper.vue'
import { usePageState } from '@/composables/usePageState'
import { getCategories, getProducts } from '@/api/product'

const pageState = usePageState()

const categories = ref<any[]>([])
const subCategories = ref<any[]>([])
const products = ref<any[]>([])
const activeCategory = ref(0)
const activeSubCategory = ref(0)

// 分页状态
const page = ref(1)
const pageSize = ref(20)
const hasMore = ref(true)
const loadingMore = ref(false)

// 格式化价格
const formatPrice = (price: string | number): number => {
  const num = typeof price === 'string' ? parseFloat(price) : price
  return isNaN(num) ? 0 : parseFloat(num.toFixed(2))
}

// 转换产品数据格式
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
    price: formatPrice(product.salePrice || product.price),
    originalPrice: product.price && product.price !== product.salePrice ? formatPrice(product.price) : undefined
  }
}

// 加载商品列表（支持加载更多）
const loadProducts = async (loadMore = false) => {
  if (loadingMore.value) return
  
  if (loadMore) {
    loadingMore.value = true
  } else {
    pageState.setLoading()
    page.value = 1
    hasMore.value = true
    products.value = []
  }
  
  try {
    const res = await getProducts({
      categoryId: activeSubCategory.value || activeCategory.value || undefined,
      page: page.value,
      pageSize: pageSize.value
    })
    
    const newList = (res.list || []).map(formatProduct)
    
    if (loadMore) {
      // 追加数据
      products.value = [...products.value, ...newList]
    } else {
      // 替换数据
      products.value = newList
    }
    
    // 检查是否还有更多数据
    hasMore.value = page.value < res.pagination.totalPages
    page.value++
    
    pageState.setSuccess(products.value)
  } catch (e: any) {
    pageState.setError(e.message || '加载失败')
  } finally {
    loadingMore.value = false
  }
}

// 触底加载更多
onReachBottom(() => {
  if (hasMore.value && !loadingMore.value) {
    loadProducts(true)
  }
})

const loadCategories = async (catId?: number) => {
  try {
    const res = await getCategories()
    categories.value = res || []
    
    // 如果有传入 catId，设置为激活分类
    if (catId && categories.value.some(c => c.id === catId)) {
      activeCategory.value = catId
      const cat = categories.value.find(c => c.id === catId)
      subCategories.value = cat?.children || []
    } else if (categories.value.length > 0) {
      // 否则默认选择第一个分类
      activeCategory.value = categories.value[0].id
      subCategories.value = categories.value[0].children || []
    }
    
    // 加载商品
    loadProducts()
  } catch (e: any) {
    console.error('加载分类失败:', e)
  }
}

const onCategoryClick = (id: number) => {
  activeCategory.value = id
  const cat = categories.value.find(c => c.id === id)
  subCategories.value = cat?.children || []
  activeSubCategory.value = 0
  loadProducts()
}

const onSubCategoryClick = (id: number) => {
  activeSubCategory.value = id
  loadProducts()
}

// 页面加载时接收参数
onLoad((query) => {
  const catId = query.catId ? Number(query.catId) : undefined
  loadCategories(catId)
})
</script>

<style lang="scss" scoped>
@import '@/styles/design-tokens.scss';

.category-page {
  display: flex;
  height: 100vh;
}

.left-sidebar {
  width: 187.5rpx;
  height: 100%;
  background-color: $color-bg-card;
}

.category-item {
  padding: $spacing-lg $spacing-sm;
  font-size: $font-size-sm;
  color: $color-text-secondary;
  text-align: center;

  &.active {
    background-color: $color-bg-page;
    color: $color-primary;
    font-weight: $font-weight-medium;
    border-left: 6rpx solid $color-primary;
  }
}

.right-content {
  flex: 1;
  height: 100%;
  background-color: $color-bg-page;
}

.sub-categories {
  display: flex;
  flex-wrap: wrap;
  padding: $spacing-md;
}

.sub-category-item {
  padding: $spacing-xs $spacing-md;
  margin-right: $spacing-sm;
  margin-bottom: $spacing-sm;
  background-color: $color-bg-card;
  border-radius: $radius-full;
  font-size: $font-size-xs;
  color: $color-text-secondary;

  &.active {
    background-color: $color-primary;
    color: #fff;
  }
}

.product-grid {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  padding: $spacing-md;
}
</style>