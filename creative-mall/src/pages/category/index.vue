<template>
  <view class="category-page">
    <!-- 分类侧边栏 -->
    <scroll-view class="category-sidebar" scroll-y>
      <view
        v-for="cat in categories"
        :key="cat.id"
        class="category-item"
        :class="{ active: currentCategory === cat.id }"
        @click="onCategoryChange(cat.id)"
      >
        {{ cat.name }}
      </view>
    </scroll-view>
    
    <!-- 商品列表 -->
    <scroll-view class="product-list" scroll-y @scrolltolower="onLoadMore">
      <view class="product-grid">
        <ProductCard
          v-for="product in products"
          :key="product.id"
          :product="product"
          @click="onProductClick(product.id)"
        />
      </view>
      
      <view class="loading" v-if="loading">
        <text>加载中...</text>
      </view>
      
      <view class="no-more" v-if="noMore && products.length > 0">
        <text>没有更多了</text>
      </view>
      
      <view class="empty" v-if="!loading && products.length === 0">
        <text>暂无商品</text>
      </view>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import ProductCard from '@/components/ProductCard.vue'
import { getCategories, getProducts } from '@/api/product'

// 分类数据
const categories = ref<any[]>([])
const currentCategory = ref<number | null>(null)
const products = ref<any[]>([])
const loading = ref(false)
const page = ref(1)
const pageSize = 20
const hasMore = ref(true)

// 获取分类树并展平为左侧菜单
const flatCategories = computed(() => {
  const result: any[] = [{ id: null, name: '全部' }]
  categories.value.forEach((cat: any) => {
    result.push(cat)
    if (cat.children?.length) {
      cat.children.forEach((child: any) => {
        result.push({ ...child, parentName: cat.name })
      })
    }
  })
  return result
})

// 加载分类
const loadCategories = async () => {
  try {
    const res = await getCategories()
    categories.value = res
  } catch (e: any) {
    uni.showToast({ title: e.message || '加载失败', icon: 'none' })
  }
}

// 加载商品
const loadProducts = async (reset = false) => {
  if (reset) {
    page.value = 1
    products.value = []
    hasMore.value = true
  }
  
  if (!hasMore.value || loading.value) return
  
  loading.value = true
  try {
    const res = await getProducts({
      categoryId: currentCategory.value || undefined,
      page: page.value,
      pageSize
    })
    if (reset) {
      products.value = res.list
    } else {
      products.value.push(...res.list)
    }
    hasMore.value = res.pagination.page < res.pagination.totalPages
    page.value++
  } catch (e: any) {
    uni.showToast({ title: e.message || '加载失败', icon: 'none' })
  } finally {
    loading.value = false
  }
}

// 切换分类
const onCategoryChange = (cat: any) => {
  currentCategory.value = cat.id
  loadProducts(true)
}

// 加载更多
const onLoadMore = () => {
  if (hasMore.value && !loading.value) {
    loadProducts()
  }
}

// 商品点击
const onProductClick = (id: number) => {
  uni.navigateTo({ url: `/pages/product/detail?id=${id}` })
}

onMounted(async () => {
  await loadCategories()
  await loadProducts(true)
})
</script>

<style lang="scss" scoped>
.category-page {
  display: flex;
  height: 100vh;
  background-color: $bg-color;
  
  .category-sidebar {
    width: 180rpx;
    background-color: $bg-white;
    
    .category-item {
      padding: $spacing-base $spacing-sm;
      text-align: center;
      font-size: $font-size-base;
      color: $text-color;
      border-left: 4rpx solid transparent;
      
      &.active {
        background-color: $bg-color;
        border-left-color: $primary-color;
        color: $primary-color;
        font-weight: bold;
      }
    }
  }
  
  .product-list {
    flex: 1;
    padding: $spacing-sm;
    
    .product-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: $spacing-sm;
    }
    
    .loading,
    .no-more,
    .empty {
      text-align: center;
      padding: $spacing-lg;
      color: $text-light;
      font-size: $font-size-sm;
    }
  }
}
</style>
