<template>
  <view class="confirm-order-page">
    <!-- 收货地址 -->
    <view class="address-section" @click="onSelectAddress">
      <view class="address-info" v-if="selectedAddress">
        <view class="consignee">
          <text class="name">{{ selectedAddress.consignee }}</text>
          <text class="phone">{{ selectedAddress.phone }}</text>
        </view>
        <view class="address-detail">
          {{ selectedAddress.province }}{{ selectedAddress.city }}{{ selectedAddress.district }}{{ selectedAddress.address }}
        </view>
      </view>
      <view class="no-address" v-else-if="!addressLoading">
        <text>请添加收货地址</text>
      </view>
      <view class="loading-address" v-else>
        <text>加载中...</text>
      </view>
      <text class="arrow">></text>
    </view>
    
    <!-- 商品列表 -->
    <view class="goods-section">
      <CartItem 
        v-for="item in orderItems" 
        :key="item.id" 
        :item="item" 
        :readonly="true"
      />
    </view>
    
    <!-- 价格明细 -->
    <view class="price-section">
      <view class="price-row">
        <text>商品金额</text>
        <text>¥{{ totalAmount }}</text>
      </view>
      <view class="price-row">
        <text>运费</text>
        <text>¥{{ freightAmount }}</text>
      </view>
      <view class="price-row total">
        <text>实付金额</text>
        <text class="pay-amount">¥{{ payAmount }}</text>
      </view>
    </view>
    
    <!-- 备注 -->
    <view class="remark-section">
      <text class="label">订单备注</text>
      <input v-model="remark" placeholder="选填，可备注特殊需求" />
    </view>
    
    <!-- 底部结算 -->
    <view class="bottom-bar safe-area-bottom">
      <view class="total-info">
        <text class="label">合计:</text>
        <text class="amount">¥{{ payAmount }}</text>
      </view>
      <view class="submit-btn" :class="{ disabled: loading }" @click="onSubmit">
        <text>{{ loading ? '提交中...' : '提交订单' }}</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import CartItem from '@/components/CartItem.vue'
import { createOrder, getAddresses } from '@/api/order'
import { useCartStore, type CartItem as CartItemType } from '@/stores/cart'

const cartStore = useCartStore()

const selectedAddress = ref<any>(null)
const addresses = ref<any[]>([])
const orderItems = ref<CartItemType[]>([])
const remark = ref('')
const loading = ref(false)
const addressLoading = ref(false)
const hasAddress = ref(true)

const totalAmount = computed(() => {
  return orderItems.value.reduce((sum, item) => sum + parseFloat(item.price) * item.quantity, 0).toFixed(2)
})

const freightAmount = computed(() => {
  const total = parseFloat(totalAmount.value)
  return total >= 99 ? '0.00' : '10.00'
})

const payAmount = computed(() => {
  const total = parseFloat(totalAmount.value) + parseFloat(freightAmount.value)
  return total.toFixed(2)
})

const loadData = async () => {
  if (!cartStore.initialized) {
    await cartStore.fetchCart()
  }
  
  orderItems.value = cartStore.selectedItems
  
  if (orderItems.value.length === 0) {
    uni.showToast({ title: '请先选择商品', icon: 'none' })
    setTimeout(() => {
      uni.navigateBack()
    }, 1500)
    return
  }
  
  await loadAddress()
}

const loadAddress = async () => {
  addressLoading.value = true
  try {
    const addressList = await getAddresses()
    addresses.value = addressList || []
    
    if (!addressList || addressList.length === 0) {
      hasAddress.value = false
      uni.showModal({
        title: '提示',
        content: '您还没有收货地址，请先添加',
        showCancel: true,
        cancelText: '返回',
        confirmText: '去添加',
        success: (res) => {
          if (res.confirm) {
            uni.navigateTo({ url: '/pages/user/address?selectable=true' })
          } else {
            uni.navigateBack()
          }
        }
      })
      return
    }
    hasAddress.value = true
    selectedAddress.value = addressList.find((a: any) => a.isDefault) || addressList[0]
  } catch (e: any) {
    console.error('加载地址失败:', e)
    hasAddress.value = false
  } finally {
    addressLoading.value = false
  }
}

const onSelectAddress = () => {
  uni.navigateTo({ url: '/pages/user/address?selectable=true' })
}

const onSubmit = async () => {
  if (!selectedAddress.value) {
    uni.showToast({ title: '请选择收货地址', icon: 'none' })
    return
  }
  
  if (orderItems.value.length === 0) {
    uni.showToast({ title: '没有商品', icon: 'none' })
    return
  }
  
  loading.value = true
  try {
    const res = await createOrder({
      addressId: selectedAddress.value.id,
      items: orderItems.value.map(item => ({
        productId: item.productId,
        skuId: item.skuId,
        quantity: item.quantity
      })),
      remark: remark.value
    })
    
    // 清除已提交的购物车商品
    await cartStore.removeSelected()
    
    uni.showToast({ title: '订单提交成功', icon: 'success' })
    
    // 跳转到订单列表页
    setTimeout(() => {
      uni.redirectTo({ url: '/pages/order/list' })
    }, 1500)
  } catch (e: any) {
    uni.showToast({ title: e.message || '创建订单失败', icon: 'none' })
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadData()
})

onShow(() => {
  // 页面显示时刷新（从地址选择页返回时）
  if (orderItems.value.length > 0) {
    // 检查是否有选中的地址
    const storedAddress = uni.getStorageSync('selected_address')
    if (storedAddress) {
      uni.removeStorageSync('selected_address')
      // 使用选中的地址
      selectedAddress.value = storedAddress
      hasAddress.value = true
    } else {
      // 刷新地址列表
      loadAddress()
    }
  }
})
</script>

<style lang="scss" scoped>
@import '@/styles/design-tokens.scss';

.confirm-order-page {
  min-height: 100vh;
  background: $color-bg-page;
  padding-bottom: 120rpx;
}

.address-section {
  display: flex;
  align-items: center;
  background: #fff;
  padding: $spacing-base;
  margin-bottom: $spacing-sm;
  .address-info {
    flex: 1;
    .consignee {
      display: flex;
      gap: $spacing-base;
      font-size: $font-size-lg;
      font-weight: bold;
    }
    .address-detail {
      font-size: $font-size-sm;
      color: $color-text-secondary;
      margin-top: $spacing-xs;
    }
  }
  .no-address {
    flex: 1;
    color: $color-text-secondary;
  }
  .loading-address {
    flex: 1;
    color: $color-text-secondary;
  }
  .arrow { color: $color-text-secondary; }
}

.goods-section {
  background: #fff;
  padding: $spacing-base;
  margin-bottom: $spacing-sm;
}

.price-section {
  background: #fff;
  padding: $spacing-base;
  margin-bottom: $spacing-sm;
  .price-row {
    display: flex;
    justify-content: space-between;
    padding: $spacing-xs 0;
    font-size: $font-size-base;
    &.total {
      border-top: 1rpx solid $color-border-light;
      margin-top: $spacing-sm;
      padding-top: $spacing-sm;
      font-weight: bold;
    }
    .pay-amount { color: $color-primary; font-size: $font-size-xl; }
  }
}

.remark-section {
  display: flex;
  align-items: center;
  background: #fff;
  padding: $spacing-base;
  .label {
    width: 160rpx;
    font-size: $font-size-base;
  }
  input {
    flex: 1;
    font-size: $font-size-base;
  }
}

.bottom-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  display: flex;
  align-items: center;
  background: #fff;
  padding: $spacing-sm $spacing-base;
  box-shadow: 0 -2rpx 10rpx rgba(0,0,0,0.05);
  .total-info {
    flex: 1;
    .amount {
      color: $color-primary;
      font-size: $font-size-xl;
      font-weight: bold;
      margin-left: $spacing-xs;
    }
  }
  .submit-btn {
    background: $color-primary;
    color: #fff;
    padding: $spacing-sm $spacing-xl;
    border-radius: $radius-full;
    
    &.disabled {
      opacity: 0.6;
    }
  }
}
</style>