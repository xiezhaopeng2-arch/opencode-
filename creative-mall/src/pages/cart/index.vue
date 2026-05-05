<template>
  <view class="cart-page">
    <!-- 顶部导航 -->
    <view class="cart-header">
      <text class="title">购物车</text>
      <text v-if="!isEditMode" class="edit-btn" @click="toggleEditMode">编辑</text>
      <text v-else class="edit-btn" @click="toggleEditMode">完成</text>
    </view>

    <!-- 购物车内容 -->
    <view class="cart-content">
      <!-- 加载中 -->
      <view v-if="cartStore.loading && !cartStore.initialized" class="loading-state">
        <text>加载中...</text>
      </view>

      <!-- 空状态 -->
      <view v-else-if="cartStore.isEmpty" class="empty-state">
        <image class="empty-img" src="@/static/empty-cart.png" mode="aspectFit" />
        <text class="empty-title">购物车是空的</text>
        <text class="empty-desc">快去挑选心仪的商品吧</text>
        <view class="empty-action" @click="goShopping">
          <text class="action-text">去逛逛</text>
        </view>
      </view>

      <!-- 购物车列表 -->
      <view v-else class="cart-list">
        <CartItem
          v-for="item in cartStore.items"
          :key="item.id"
          :item="item"
          :edit-mode="isEditMode"
          @select-change="onItemSelectChange"
          @quantity-change="onQuantityChange"
          @delete="onDeleteItem"
        />
      </view>

      <!-- 底部栏 -->
      <view v-if="!cartStore.isEmpty" class="cart-footer safe-area-bottom">
        <view class="footer-left" @click="onToggleSelectAll">
          <view class="checkbox" :class="{ checked: cartStore.isAllSelected }"></view>
          <text class="select-all-text">全选</text>
        </view>
        <view class="footer-right">
          <view v-if="!isEditMode" class="total-info">
            <text class="total-label">合计:</text>
            <text class="total-price">¥{{ cartStore.totalPrice }}</text>
          </view>
          <view
            class="checkout-btn"
            :class="{ disabled: cartStore.selectedCount === 0 }"
            @click="onCheckout"
          >
            {{ isEditMode ? '删除' : '结算' }} ({{ cartStore.selectedCount }})
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import CartItem from '@/components/CartItem.vue'
import { useCartStore } from '@/stores/cart'
import { useUserStore } from '@/stores/user'

const cartStore = useCartStore()
const userStore = useUserStore()
const isEditMode = ref(false)

const goShopping = () => {
  uni.switchTab({ url: '/pages/index/index' })
}

const toggleEditMode = () => {
  isEditMode.value = !isEditMode.value
}

const onToggleSelectAll = () => {
  cartStore.toggleSelectAll()
}

const onItemSelectChange = (item: any) => {
  cartStore.toggleSelect(item.id)
}

const onQuantityChange = (item: any, quantity: number) => {
  cartStore.updateQuantity(item.id, quantity)
}

const onDeleteItem = (item: any) => {
  if (isEditMode.value) {
    cartStore.removeItem(item.id)
  }
}

const onCheckout = async () => {
  if (isEditMode.value) {
    if (cartStore.selectedCount > 0) {
      await cartStore.removeSelected()
      uni.showToast({ title: '删除成功', icon: 'success' })
    }
  } else {
    if (cartStore.selectedCount > 0) {
      uni.navigateTo({ url: '/pages/order/confirm' })
    } else {
      uni.showToast({ title: '请选择商品', icon: 'none' })
    }
  }
}

onMounted(() => {
  // 检查登录状态
  if (!userStore.isLoggedIn) {
    uni.showToast({ title: '请先登录', icon: 'none' })
    setTimeout(() => {
      uni.navigateTo({ url: '/pages/user/login' })
    }, 1500)
    return
  }
  
  // 获取购物车数据
  cartStore.fetchCart()
})

onShow(() => {
  // 当页面显示时，如果用户已登录且购物车未初始化，则获取数据
  if (userStore.isLoggedIn && !cartStore.initialized) {
    cartStore.fetchCart()
  }
})
</script>

<style lang="scss" scoped>
@import '@/styles/design-tokens.scss';

.cart-page {
  min-height: 100vh;
  background-color: $color-bg-page;
  display: flex;
  flex-direction: column;
}

.cart-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: $spacing-md;
  background-color: $color-bg-card;
  flex-shrink: 0;

  .title {
    font-size: $font-size-lg;
    font-weight: $font-weight-bold;
    color: $color-text-primary;
  }

  .edit-btn {
    font-size: $font-size-sm;
    color: $color-primary;
  }
}

.cart-content {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.loading-state {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  color: $color-text-secondary;
}

.empty-state {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  padding-bottom: 120rpx;

  .empty-img {
    width: 240rpx;
    height: 240rpx;
    margin-bottom: $spacing-lg;
  }

  .empty-title {
    font-size: $font-size-lg;
    color: $color-text-primary;
    margin-bottom: $spacing-sm;
  }

  .empty-desc {
    font-size: $font-size-sm;
    color: $color-text-secondary;
    margin-bottom: $spacing-xl;
  }

  .empty-action {
    padding: $spacing-sm $spacing-xl;
    background-color: $color-primary;
    border-radius: $radius-full;

    .action-text {
      color: #fff;
      font-size: $font-size-base;
    }
  }
}

.cart-list {
  flex: 1;
  padding: $spacing-md;
  padding-bottom: 220rpx; /* 底部栏 + tab栏的空间 */
}

.cart-footer {
  position: fixed;
  bottom: 100rpx; /* tab栏高度 */
  left: 0;
  right: 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: $spacing-md;
  background-color: $color-bg-card;
  border-top: 1rpx solid $color-border-light;
  box-shadow: 0 -2rpx 10rpx rgba(0, 0, 0, 0.05);
}

.footer-left {
  display: flex;
  align-items: center;

  .checkbox {
    width: 40rpx;
    height: 40rpx;
    border: 2rpx solid $color-border;
    border-radius: 50%;
    margin-right: $spacing-sm;

    &.checked {
      background-color: $color-primary;
      border-color: $color-primary;
    }
  }

  .select-all-text {
    font-size: $font-size-sm;
    color: $color-text-primary;
  }
}

.footer-right {
  display: flex;
  align-items: center;
}

.total-info {
  margin-right: $spacing-md;

  .total-label {
    font-size: $font-size-sm;
    color: $color-text-secondary;
  }

  .total-price {
    font-size: $font-size-xl;
    font-weight: $font-weight-bold;
    color: $color-price;
  }
}

.checkout-btn {
  padding: $spacing-sm $spacing-lg;
  background-color: $color-primary;
  color: #fff;
  border-radius: $radius-full;
  font-size: $font-size-base;

  &.disabled {
    background-color: $color-text-disabled;
  }
}
</style>