<template>
  <view class="product-detail">
    <!-- 图片轮播 -->
    <swiper class="product-swiper" indicator-dots autoplay circular>
      <swiper-item v-for="(img, idx) in product.images" :key="idx">
        <image :src="img" mode="aspectFit" />
      </swiper-item>
    </swiper>
    
    <!-- 价格信息 -->
    <view class="price-section">
      <view class="price-row">
        <text class="sale-price">¥{{ product.salePrice }}</text>
        <text class="price" v-if="product.price !== product.salePrice">¥{{ product.price }}</text>
      </view>
      <view class="tags" v-if="product.tags">
        <text class="tag" v-for="tag in product.tags.split(',')" :key="tag">{{ tag }}</text>
      </view>
    </view>
    
    <!-- 商品信息 -->
    <view class="info-section">
      <view class="product-name">{{ product.name }}</view>
      <view class="product-subtitle" v-if="product.subtitle">{{ product.subtitle }}</view>
      <view class="meta">
        <text>销量 {{ product.sales }}</text>
        <text>库存 {{ product.stock }}</text>
      </view>
    </view>
    
    <!-- 优惠券选择 -->
    <view class="coupon-section" @click="showCouponPopup = true" v-if="userId">
      <text class="label">使用优惠券</text>
      <view class="value">
        <text v-if="selectedCoupon">{{ selectedCoupon.name }}</text>
        <text v-else>点击选择优惠券</text>
      </view>
      <text class="arrow">></text>
    </view>
    
    <!-- SKU选择 - 只有在有规格选项时才显示 -->
    <view 
      class="sku-section" 
      @click="showSkuPopup = true" 
      v-if="product.skuGroups && product.skuGroups.length > 0"
    >
      <text class="label">选择</text>
      <text class="value">{{ selectedSkuName || '请选择规格' }}</text>
      <text class="arrow">></text>
    </view>
    
    <!-- 无规格商品提示 -->
    <view class="sku-section" v-else>
      <text class="label">规格</text>
      <text class="value">该商品无规格选项</text>
    </view>
    
    <!-- 锚点Tab -->
    <view class="anchor-tabs">
      <view 
        v-for="tab in tabs" 
        :key="tab.id" 
        :class="{ active: activeTab === tab.id }"
        @click="onTabClick(tab.id)"
      >{{ tab.name }}</view>
    </view>
    
    <!-- Tab内容 -->
    <view class="tab-content">
      <view v-show="activeTab === 0" class="product-content" v-html="product.content"></view>
      <view v-show="activeTab === 1" class="product-reviews">
        <ReviewList :productId="productId" />
      </view>
      <view v-show="activeTab === 2" class="product-recommend">
        <view class="recommend-grid">
          <view v-for="item in recommendProducts" :key="item.id" class="recommend-item" @click="onRecommendClick(item.id)">
            <image :src="item.images?.[0]" mode="aspectFill" />
            <text class="name">{{ item.name }}</text>
            <text class="price">¥{{ item.salePrice }}</text>
          </view>
        </view>
      </view>
    </view>
    
    <!-- 底部操作栏 -->
    <view class="bottom-bar safe-area-bottom">
      <view class="action-icons">
        <view @click="onService">
          <text class="iconfont icon-service"></text>
          <text>客服</text>
        </view>
        <view @click="onFavorite">
          <text class="iconfont" :class="isFavorite ? 'icon-heart-fill' : 'icon-heart'"></text>
          <text>收藏</text>
        </view>
        <view @click="onCart">
          <text class="iconfont icon-cart"></text>
          <text>购物车</text>
        </view>
      </view>
      <view class="action-buttons">
        <view class="btn-add-cart" @click="onAddCart">加入购物车</view>
        <view class="btn-buy" @click="onBuyNow">立即购买</view>
      </view>
    </view>
    
    <!-- SKU弹层 -->
    <SkuSelector 
      v-if="showSkuPopup" 
      :sku-groups="product.skuGroups || []" 
      @close="showSkuPopup = false"
      @confirm="onSkuConfirm"
    />
    
    <!-- 优惠券弹层 -->
    <CouponSelector 
      v-if="showCouponPopup && userId" 
      :userId="userId"
      @close="showCouponPopup = false"
      @confirm="onCouponConfirm"
    />
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import SkuSelector from '@/components/SkuSelector.vue'
import CouponSelector from '@/components/CouponSelector.vue'
import ReviewList from '@/components/ReviewList.vue'
import { getProductDetail, getRecommendProducts } from '@/api/product'
import { getUserAvailableCoupons } from '@/api/coupon'
import { useCartStore } from '@/stores/cart'
import { useUserStore } from '@/stores/user'

const productId = ref<number>(0)
const product = ref<any>({})
const recommendProducts = ref<any[]>([])
const showSkuPopup = ref(false)
const selectedSkuName = ref('')
const selectedSku = ref<any>(null) // 选中的SKU对象
const isFavorite = ref(false)
const activeTab = ref(0)
const tabs = [
  { id: 0, name: '商品详情' },
  { id: 1, name: '评价' },
  { id: 2, name: '推荐' }
]

// Store实例
const cartStore = useCartStore()
const userStore = useUserStore()

// 优惠券相关
const userId = ref<number>(0) // 从登录状态获取
const showCouponPopup = ref(false)
const selectedCoupon = ref<any>(null)
const couponDiscountAmount = ref(0)

// 加载数据
const loadData = async () => {
  try {
    // 初始化用户store
    userStore.init()
    
    // 获取用户ID（这里简化处理，实际应该从登录状态获取）
    const userInfo = uni.getStorageSync('userInfo')
    if (userInfo) {
      userId.value = userInfo.id
    }
    
    // 如果用户已登录，初始化购物车
    if (userStore.isLoggedIn) {
      cartStore.fetchCart()
    }
    
    const [detailRes, recommendRes] = await Promise.all([
      getProductDetail(productId.value),
      getRecommendProducts(6)
    ])
    
    // 开发环境调试日志
    if (import.meta.env.DEV) {
      console.log('📦 商品详情数据:', detailRes)
      console.log('🖼️ 商品图片数组:', detailRes.images)
    }
    
    // 处理图片URL：如果是相对路径，拼接基础URL
    const baseUrl = import.meta.env.VITE_API_BASE_URL || ''
    
    // 处理商品详情图片
    if (detailRes.images && Array.isArray(detailRes.images)) {
      detailRes.images = detailRes.images.map(img => {
        if (img && !img.startsWith('http') && baseUrl) {
          // 处理相对路径
          return `${baseUrl.replace(/\/$/, '')}/${img.replace(/^\//, '')}`
        }
        return img
      }).filter(img => img) // 过滤空值
    }
    
    // 处理推荐商品图片
    let processedRecommend = recommendRes
    if (recommendRes && Array.isArray(recommendRes)) {
      processedRecommend = recommendRes.map(item => {
        // 推荐商品API返回的是 image 字段（单个URL）
        if (item.image && !item.image.startsWith('http') && baseUrl) {
          item.image = `${baseUrl.replace(/\/$/, '')}/${item.image.replace(/^\//, '')}`
        }
        // 确保 images 字段存在（用于模板显示）
        if (!item.images) {
          item.images = item.image ? [item.image] : []
        }
        return item
      })
    }
    
    // 处理SKU数据：转换为SkuSelector组件期望的格式
    if (detailRes.skus && detailRes.skus.length > 0) {
      // 提取所有规格选项
      const specsMap: Record<string, {id: string, name: string}[]> = {}
      
      detailRes.skus.forEach((sku: any) => {
        if (sku.attributes) {
          Object.entries(sku.attributes).forEach(([key, value]) => {
            if (!specsMap[key]) {
              specsMap[key] = []
            }
            const optionId = `${key}-${value}`
            if (!specsMap[key].some(opt => opt.id === optionId)) {
              specsMap[key].push({
                id: optionId,
                name: value as string
              })
            }
          })
        }
      })
      
      // 转换为skuGroups格式
      const skuGroups = Object.entries(specsMap).map(([name, options]) => ({
        id: name,
        name,
        options
      }))
      
      detailRes.skuGroups = skuGroups
      
      // 默认选择第一个SKU
      if (detailRes.skus.length > 0) {
        selectedSku.value = detailRes.skus[0]
        selectedSkuName.value = detailRes.skus[0].name
      }
      
      // 开发环境调试日志
      if (import.meta.env.DEV) {
        console.log('✅ SKU数据转换结果:', {
          skusCount: detailRes.skus?.length || 0,
          hasAttributes: detailRes.skus?.some((sku: any) => sku.attributes && Object.keys(sku.attributes).length > 0),
          skuGroups: skuGroups,
          specsMap: specsMap
        })
      }
    } else {
      // 开发环境调试日志 - 无SKU情况
      if (import.meta.env.DEV) {
        console.log('⚠️ 商品无SKU数据:', {
          skus: detailRes.skus,
          skusLength: detailRes.skus?.length || 0
        })
      }
    }
    
    product.value = detailRes
    recommendProducts.value = processedRecommend
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : '加载失败'
    uni.showToast({ title: message, icon: 'none' })
  }
}

// 获取用户可用优惠券
const fetchUserCoupons = async () => {
  if (userId.value) {
    try {
      const res = await getUserAvailableCoupons(userId.value)
      // 这里我们不直接使用结果，因为优惠券选择器会自己获取
    } catch (e: unknown) {
      console.error('获取用户优惠券失败:', e)
    }
  }
}

// Tab切换
const onTabClick = (id: number) => {
  activeTab.value = id
}

// SKU确认
const onSkuConfirm = (selectedOptions: Record<string, string | number>) => {
  // 根据选中的选项找到对应的SKU
  if (product.value.skus && product.value.skus.length > 0) {
    const matchedSku = product.value.skus.find((sku: any) => {
      if (!sku.attributes) return false
      
      return Object.entries(selectedOptions).every(([groupId, optionId]) => {
        // optionId格式是 "groupId-optionValue"
        const optionValue = (optionId as string).split('-').slice(1).join('-')
        return sku.attributes[groupId] === optionValue
      })
    })
    
    if (matchedSku) {
      selectedSku.value = matchedSku
      selectedSkuName.value = matchedSku.name
    }
  }
  
  showSkuPopup.value = false
}

// 优惠券确认
const onCouponConfirm = (coupon: any) => {
  selectedCoupon.value = coupon
  // 计算折扣金额
  if (coupon.discountType === 'fixed') {
    couponDiscountAmount.value = Math.min(coupon.discountValue, product.salePrice)
  } else if (coupon.discountType === 'percentage') {
    couponDiscountAmount.value = product.salePrice * (coupon.discountValue / 100)
  }
  showCouponPopup.value = false
}

// 收藏
const onFavorite = () => {
  isFavorite.value = !isFavorite.value
  uni.showToast({ title: isFavorite.value ? '收藏成功' : '取消收藏', icon: 'none' })
}

// 客服
const onService = () => {
  uni.navigateTo({ url: '/pages/customer-service/index' })
}

// 购物车
const onCart = () => {
  uni.switchTab({ url: '/pages/cart/index' })
}

// 加入购物车
const onAddCart = async () => {
  if (!selectedSkuName.value) {
    showSkuPopup.value = true
    return
  }
  
  // 检查用户是否登录
  if (!userStore.isLoggedIn) {
    uni.showToast({ title: '请先登录', icon: 'none' })
    uni.navigateTo({ url: '/pages/user/login' })
    return
  }
  
  try {
    // 获取SKU ID
    const skuId = selectedSku.value?.id || null
    
    // 调用购物车store添加商品
    await cartStore.addItem(productId.value, skuId, 1)
    uni.showToast({ title: '加入购物车成功', icon: 'success' })
    
    // 更新购物车数量显示（如果有购物车图标）
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : '加入购物车失败'
    uni.showToast({ title: message, icon: 'none' })
  }
}

// 立即购买
const onBuyNow = () => {
  if (!selectedSkuName.value) {
    showSkuPopup.value = true
    return
  }
  // 这里应该跳转到订单确认页，并带上优惠券信息
  const couponParam = selectedCoupon.value ? `&couponId=${selectedCoupon.value.id}&discountAmount=${couponDiscountAmount.value}` : ''
  uni.navigateTo({ url: `/pages/order/confirm?productId=${productId.value}${couponParam}` })
}

// 推荐商品点击
const onRecommendClick = (id: number) => {
  uni.navigateTo({ url: `/pages/product/detail?id=${id}` })
}

onMounted(() => {
  const pages = getCurrentPages()
  const current = pages[pages.length - 1]
  const options = (current as any).options || {}
  productId.value = parseInt(options.id || options.productId || '1')
  loadData()
})
</script>

<style lang="scss" scoped>
.product-detail {
  padding-bottom: 120rpx;
}

.product-swiper {
  height: 500rpx; // 调整为合适高度
  background-color: #f5f5f5; // 添加背景色
  padding: 20rpx; // 添加内边距
  box-sizing: border-box; // 确保padding不影响总尺寸
  image { 
    width: 100%; 
    height: 100%; 
    object-fit: contain; // 确保图片完整显示
  }
}

.price-section {
  background: $primary-color;
  color: #fff;
  padding: $spacing-base;
  .sale-price {
    font-size: 48rpx;
    font-weight: bold;
  }
  .price {
    font-size: $font-size-base;
    text-decoration: line-through;
    margin-left: $spacing-sm;
    opacity: 0.7;
  }
}

.info-section {
  background: #fff;
  padding: $spacing-base;
  .product-name {
    font-size: $font-size-xl;
    font-weight: bold;
  }
  .meta {
    display: flex;
    gap: $spacing-lg;
    color: $text-light;
    font-size: $font-size-sm;
    margin-top: $spacing-sm;
  }
}

.sku-section {
  display: flex;
  align-items: center;
  background: #fff;
  padding: $spacing-base;
  margin-top: $spacing-sm;
  .label { color: $text-light; }
  .value { flex: 1; margin-left: $spacing-sm; }
  .arrow { color: $text-light; }
}

.coupon-section {
  display: flex;
  align-items: center;
  background: #fff;
  padding: $spacing-base;
  margin-top: $spacing-sm;
  border-top: 1px solid #eee;
  border-bottom: 1px solid #eee;
  .label { color: $text-light; }
  .value { flex: 1; margin-left: $spacing-sm; color: $text-light; }
  .arrow { color: $text-light; }
}

.anchor-tabs {
  display: flex;
  background: #fff;
  margin-top: $spacing-sm;
  view {
    flex: 1;
    text-align: center;
    padding: $spacing-base 0;
    font-size: $font-size-base;
    &.active {
      color: $primary-color;
      border-bottom: 4rpx solid $primary-color;
    }
  }
}

.bottom-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  display: flex;
  background: #fff;
  padding: $spacing-sm $spacing-base;
  box-shadow: 0 -2rpx 10rpx rgba(0,0,0,0.05);
  .action-icons {
    display: flex;
    view {
      margin-right: $spacing-lg;
      text-align: center;
      .iconfont { font-size: 40rpx; }
      text { font-size: 20rpx; display: block; }
    }
  }
  .action-buttons {
    flex: 1;
    display: flex;
    view {
      flex: 1;
      text-align: center;
      line-height: 72rpx;
      color: #fff;
      font-size: $font-size-base;
    }
    .btn-add-cart { background: #FF9800; }
    .btn-buy { background: $primary-color; }
  }
}
</style>
