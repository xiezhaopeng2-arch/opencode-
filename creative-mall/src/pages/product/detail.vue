<template>
  <view class="product-detail">
    <!-- 图片轮播 -->
    <swiper class="product-swiper" indicator-dots autoplay circular>
      <swiper-item v-for="(img, idx) in product.images" :key="idx">
        <image :src="img" mode="aspectFill" />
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
    
    <!-- SKU选择 -->
    <view class="sku-section" @click="showSkuPopup = true">
      <text class="label">选择</text>
      <text class="value">{{ selectedSkuName || '请选择规格' }}</text>
      <text class="arrow">></text>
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
      :product="product" 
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

const productId = ref<number>(0)
const product = ref<any>({})
const recommendProducts = ref<any[]>([])
const showSkuPopup = ref(false)
const selectedSkuName = ref('')
const isFavorite = ref(false)
const activeTab = ref(0)
const tabs = [
  { id: 0, name: '商品详情' },
  { id: 1, name: '评价' },
  { id: 2, name: '推荐' }
]

// 优惠券相关
const userId = ref<number>(0) // 从登录状态获取
const showCouponPopup = ref(false)
const selectedCoupon = ref<any>(null)
const couponDiscountAmount = ref(0)

// 加载数据
const loadData = async () => {
  try {
    // 获取用户ID（这里简化处理，实际应该从登录状态获取）
    const userInfo = uni.getStorageSync('userInfo')
    if (userInfo) {
      userId.value = userInfo.id
    }
    
    const [detailRes, recommendRes] = await Promise.all([
      getProductDetail(productId.value),
      getRecommendProducts(6)
    ])
    product.value = detailRes
    recommendProducts.value = recommendRes
  } catch (e: any) {
    uni.showToast({ title: e.message || '加载失败', icon: 'none' })
  }
}

// 获取用户可用优惠券
const fetchUserCoupons = async () => {
  if (userId.value) {
    try {
      const res = await getUserAvailableCoupons(userId.value)
      // 这里我们不直接使用结果，因为优惠券选择器会自己获取
    } catch (e: any) {
      console.error('获取用户优惠券失败:', e)
    }
  }
}

// Tab切换
const onTabClick = (id: number) => {
  activeTab.value = id
}

// SKU确认
const onSkuConfirm = (sku: any) => {
  selectedSkuName.value = sku.name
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
  uni.showToast({ title: '客服功能开发中', icon: 'none' })
}

// 购物车
const onCart = () => {
  uni.switchTab({ url: '/pages/cart/index' })
}

// 加入购物车
const onAddCart = () => {
  if (!selectedSkuName.value) {
    showSkuPopup.value = true
    return
  }
  uni.showToast({ title: '加入购物车成功', icon: 'success' })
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
  height: 750rpx;
  image { width: 100%; height: 100%; }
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

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import SkuSelector from '@/components/SkuSelector.vue'
import { getProductDetail, getRecommendProducts } from '@/api/product'

const productId = ref<number>(0)
const product = ref<any>({})
const recommendProducts = ref<any[]>([])
const showSkuPopup = ref(false)
const selectedSkuName = ref('')
const isFavorite = ref(false)
const activeTab = ref(0)
const tabs = [
  { id: 0, name: '商品详情' },
  { id: 1, name: '评价' },
  { id: 2, name: '推荐' }
]

// 加载数据
const loadData = async () => {
  try {
    const [detailRes, recommendRes] = await Promise.all([
      getProductDetail(productId.value),
      getRecommendProducts(6)
    ])
    product.value = detailRes
    recommendProducts.value = recommendRes
  } catch (e: any) {
    uni.showToast({ title: e.message || '加载失败', icon: 'none' })
  }
}

// Tab切换
const onTabClick = (id: number) => {
  activeTab.value = id
}

// SKU确认
const onSkuConfirm = (sku: any) => {
  selectedSkuName.value = sku.name
  showSkuPopup.value = false
}

// 收藏
const onFavorite = () => {
  isFavorite.value = !isFavorite.value
  uni.showToast({ title: isFavorite.value ? '收藏成功' : '取消收藏', icon: 'none' })
}

// 客服
const onService = () => {
  uni.showToast({ title: '客服功能开发中', icon: 'none' })
}

// 购物车
const onCart = () => {
  uni.switchTab({ url: '/pages/cart/index' })
}

// 加入购物车
const onAddCart = () => {
  if (!selectedSkuName.value) {
    showSkuPopup.value = true
    return
  }
  uni.showToast({ title: '加入购物车成功', icon: 'success' })
}

// 立即购买
const onBuyNow = () => {
  if (!selectedSkuName.value) {
    showSkuPopup.value = true
    return
  }
  uni.navigateTo({ url: '/pages/order/confirm?productId=' + productId.value })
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
  height: 750rpx;
  image { width: 100%; height: 100%; }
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
