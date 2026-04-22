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
      <view class="no-address" v-else>
        <text>请添加收货地址</text>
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
    
    <!-- 优惠券信息 -->
    <view class="coupon-section" v-if="couponId">
      <view class="coupon-row">
        <text>优惠券</text>
        <text class="coupon-code">#{{ couponCode }}</text>
      </view>
      <view class="coupon-row">
        <text>优惠金额</text>
        <text class="coupon-amount">-¥{{ discountAmount }}</text>
      </view>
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
      <view class="price-row" v-if="couponId">
        <text>优惠券优惠</text>
        <text class="discount">-¥{{ couponDiscountAmount }}</text>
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
      <view class="submit-btn" @click="onSubmit">提交订单</view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import CartItem from '@/components/CartItem.vue'
import { createOrder, getAddresses } from '@/api/order'

const selectedAddress = ref<any>(null)
const orderItems = ref<any[]>([])
const remark = ref('')
const totalAmount = ref('0.00')
const freightAmount = ref('0.00')
const discountAmount = ref(0) // 从购物车或其他地方获取的优惠金额
const payAmount = ref('0.00')
const loading = ref(false)

// 优惠券相关
const couponId = ref<number | null>(null)
const couponCode = ref<string>('')
const couponDiscountAmount = ref(0) // 优惠券的优惠金额

// 加载地址
const loadAddress = async () => {
  try {
    const addresses = await getAddresses()
    selectedAddress.value = addresses.find((a: any) => a.isDefault) || addresses[0]
  } catch (e: any) {
    // 使用默认地址或空
  }
}

// 选择地址
const onSelectAddress = () => {
  uni.showToast({ title: '地址选择开发中', icon: 'none' })
}

// 计算价格
const calculatePrice = () => {
  let total = 0
  orderItems.value.forEach(item => {
    total += parseFloat(item.price) * item.quantity
  })
  totalAmount.value = total.toFixed(2)
  freightAmount.value = total >= 99 ? '0.00' : '10.00'
  
  // 计算最终金额 = 商品金额 + 运费 - 优惠券优惠
  const finalTotal = total + (total >= 99 ? 0 : 10) - couponDiscountAmount.value
  payAmount.value = finalTotal.toFixed(2)
}

// 提交订单
const onSubmit = async () => {
  if (!selectedAddress.value) {
    uni.showToast({ title: '请选择收货地址', icon: 'none' })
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
      remark: remark.value,
      // 添加优惠券信息
      couponId: couponId.value,
      couponDiscountAmount: couponDiscountAmount.value
    })
    // 跳转支付
    uni.redirectTo({ url: `/pages/order/payment?orderId=${res.orderId}&orderNo=${res.orderNo}&payAmount=${res.payAmount}` })
  } catch (e: any) {
    uni.showToast({ title: e.message || '创建订单失败', icon: 'none' })
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  // 获取从商品详情页或购物车传递的参数
  const pages = getCurrentPages()
  const current = pages[pages.length - 1]
  const options = (current as any).options || {}
  
  // 获取商品ID
  const productId = parseInt(options.productId || options.id || '0')
  
  // 优惠券信息
  if (options.couponId) {
    couponId.value = parseInt(options.couponId)
  }
  if (options.couponCode) {
    couponCode.value = options.couponCode
  }
  if (options.discountAmount) {
    couponDiscountAmount.value = parseFloat(options.discountAmount)
  }
  
  // TODO: 从全局状态或参数获取商品
  // 目前使用空数组，预售占位
  // 这里应该根据productId获取具体的商品信息
  // 为了演示，我们使用模拟数据
  orderItems.value = [
    {
      id: 1,
      productId: productId,
      name: '示例商品',
      price: 100.00,
      quantity: 1,
      skuId: 1,
      skuName: '标准版'
    }
  ]
  
  calculatePrice()
  loadAddress()
})
</script>

<style lang="scss" scoped>
.confirm-order-page {
  min-height: 100vh;
  background: $bg-color;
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
      color: $text-light;
      margin-top: $spacing-xs;
    }
  }
  .no-address {
    flex: 1;
    color: $text-light;
  }
  .arrow { color: $text-light; }
}

.goods-section {
  background: #fff;
  padding: $spacing-base;
  margin-bottom: $spacing-sm;
}

.coupon-section {
  background: #fff;
  padding: $spacing-base;
  margin-bottom: $spacing-sm;
  border-top: 1px solid #eee;
  border-bottom: 1px solid #eee;
  .coupon-row {
    display: flex;
    justify-content: space-between;
    padding: $spacing-xs 0;
    font-size: $font-size-base;
    .coupon-code {
      color: $text-light;
      font-size: $font-size-sm;
    }
    .coupon-amount {
      color: $primary-color;
    }
  }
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
      border-top: 1rpx solid $border-color;
      margin-top: $spacing-sm;
      padding-top: $spacing-sm;
      font-weight: bold;
    }
    .discount { color: $primary-color; }
    .pay-amount { color: $primary-color; font-size: $font-size-xl; }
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
      color: $primary-color;
      font-size: $font-size-xl;
      font-weight: bold;
      margin-left: $spacing-xs;
    }
  }
  .submit-btn {
    background: $primary-color;
    color: #fff;
    padding: $spacing-sm $spacing-xl;
    border-radius: $radius-round;
  }
}
</style>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import CartItem from '@/components/CartItem.vue'
import { createOrder, getAddresses } from '@/api/order'

const selectedAddress = ref<any>(null)
const orderItems = ref<any[]>([])
const remark = ref('')
const totalAmount = ref('0.00')
const freightAmount = ref('0.00')
const discountAmount = ref(0)
const payAmount = ref('0.00')
const loading = ref(false)

// 加载地址
const loadAddress = async () => {
  try {
    const addresses = await getAddresses()
    selectedAddress.value = addresses.find((a: any) => a.isDefault) || addresses[0]
  } catch (e: any) {
    // 使用默认地址或空
  }
}

// 选择地址
const onSelectAddress = () => {
  uni.showToast({ title: '地址选择开发中', icon: 'none' })
}

  // 计算价格
  const calculatePrice = () => {
    let total = 0
    orderItems.value.forEach(item => {
      total += parseFloat(item.price) * item.quantity
    })
    totalAmount.value = total.toFixed(2)
    freightAmount.value = total >= 99 ? '0.00' : '10.00'
    const finalTotal = total + (total >= 99 ? 0 : 10) - couponDiscountAmount.value
    payAmount.value = finalTotal.toFixed(2)
  }

// 提交订单
const onSubmit = async () => {
  if (!selectedAddress.value) {
    uni.showToast({ title: '请选择收货地址', icon: 'none' })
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
    // 跳转支付
    uni.redirectTo({ url: `/pages/order/payment?orderId=${res.orderId}&orderNo=${res.orderNo}&payAmount=${res.payAmount}` })
  } catch (e: any) {
    uni.showToast({ title: e.message || '创建订单失败', icon: 'none' })
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  // 获取从购物车传递的商品或直接购买的商品
  const pages = getCurrentPages()
  const current = pages[pages.length - 1]
  const options = (current as any).options || {}
  
  // TODO: 从全局状态或参数获取商品
  // 目前使用空数组，预售占位
  orderItems.value = []
  calculatePrice()
  loadAddress()
})
</script>

<style lang="scss" scoped>
.confirm-order-page {
  min-height: 100vh;
  background: $bg-color;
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
      color: $text-light;
      margin-top: $spacing-xs;
    }
  }
  .no-address {
    flex: 1;
    color: $text-light;
  }
  .arrow { color: $text-light; }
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
      border-top: 1rpx solid $border-color;
      margin-top: $spacing-sm;
      padding-top: $spacing-sm;
      font-weight: bold;
    }
    .discount { color: $primary-color; }
    .pay-amount { color: $primary-color; font-size: $font-size-xl; }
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
      color: $primary-color;
      font-size: $font-size-xl;
      font-weight: bold;
      margin-left: $spacing-xs;
    }
  }
  .submit-btn {
    background: $primary-color;
    color: #fff;
    padding: $spacing-sm $spacing-xl;
    border-radius: $radius-round;
  }
}
</style>