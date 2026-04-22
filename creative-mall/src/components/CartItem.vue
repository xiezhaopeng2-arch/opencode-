<template>
  <view class="cart-item">
    <view class="checkbox">
      <checkbox :checked="selected" @change="onSelect" />
    </view>
    <view class="product-image">
      <image :src="item.image" mode="aspectFill" />
    </view>
    <view class="product-info">
      <text class="product-name text-ellipsis-2">{{ item.name }}</text>
      <text class="sku-text" v-if="item.skuName">{{ item.skuName }}</text>
      <view class="bottom-row">
        <text class="price">¥{{ item.price }}</text>
        <view class="quantity">
          <text class="btn" @click="onDecrease">-</text>
          <text class="num">{{ item.quantity }}</text>
          <text class="btn" @click="onIncrease">+</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'

interface CartItem {
  id: string | number
  productId: string | number
  name: string
  image: string
  price: number
  quantity: number
  skuName?: string
  skuId?: string | number
}

const props = defineProps({
  item: {
    type: Object as PropType<CartItem>,
    required: true
  },
  selected: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits<{
  (e: 'select', id: string | number): void
  (e: 'increase', id: string | number): void
  (e: 'decrease', id: string | number): void
}>()

const onSelect = () => {
  emit('select', props.item.id)
}

const onIncrease = () => {
  emit('increase', props.item.id)
}

const onDecrease = () => {
  emit('decrease', props.item.id)
}
</script>

<style lang="scss" scoped>
.cart-item {
  display: flex;
  align-items: center;
  padding: $spacing-base;
  background-color: $bg-white;
  margin-bottom: $spacing-xs;
  
  .checkbox {
    margin-right: $spacing-sm;
  }
  
  .product-image {
    width: 180rpx;
    height: 180rpx;
    border-radius: $radius-sm;
    overflow: hidden;
    flex-shrink: 0;
    
    image {
      width: 100%;
      height: 100%;
    }
  }
  
  .product-info {
    flex: 1;
    margin-left: $spacing-base;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    height: 180rpx;
    
    .product-name {
      font-size: $font-size-base;
      color: $text-color;
      line-height: 1.4;
    }
    
    .sku-text {
      font-size: $font-size-sm;
      color: $text-light;
      margin-top: $spacing-xs;
    }
    
    .bottom-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      
      .price {
        font-size: $font-size-lg;
        color: $price-color;
        font-weight: bold;
      }
      
      .quantity {
        display: flex;
        align-items: center;
        
        .btn {
          width: 48rpx;
          height: 48rpx;
          line-height: 48rpx;
          text-align: center;
          border: 1rpx solid $border-color;
          border-radius: $radius-sm;
          font-size: $font-size-lg;
        }
        
        .num {
          width: 64rpx;
          text-align: center;
          font-size: $font-size-base;
        }
      }
    }
  }
}
</style>
