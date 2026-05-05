<template>
  <view class="cart-item">
    <view class="checkbox" v-if="!readonly" @click="onSelectChange">
      <view class="checkbox-inner" :class="{ checked: item.selected }"></view>
    </view>
    
    <view class="product-image" :class="{ 'no-image': !item.image }">
      <image v-if="item.image" :src="item.image" mode="aspectFill" />
    </view>
    
    <view class="product-info">
      <text class="product-name text-ellipsis-2">{{ item.productName }}</text>
      <text class="sku-text" v-if="item.skuName">{{ item.skuName }}</text>
      <view class="bottom-row">
        <text class="price">¥{{ item.price }}</text>
        
        <!-- 只读模式：只显示数量 -->
        <text v-if="readonly" class="quantity-text">x{{ item.quantity }}</text>
        
        <!-- 编辑/普通模式：显示数量编辑控件 -->
        <view v-else class="quantity">
          <view class="btn" @click.stop="onDecrease">-</view>
          <text class="num">{{ item.quantity }}</text>
          <view class="btn" @click.stop="onIncrease">+</view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import type { CartItem } from '@/stores/cart'

const props = defineProps({
  item: {
    type: Object as PropType<CartItem>,
    required: true
  },
  editMode: {
    type: Boolean,
    default: false
  },
  readonly: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits<{
  (e: 'select-change', item: CartItem): void
  (e: 'quantity-change', item: CartItem, quantity: number): void
  (e: 'delete', item: CartItem): void
}>()

const onSelectChange = () => {
  emit('select-change', props.item)
}

const onIncrease = () => {
  const newQuantity = props.item.quantity + 1
  emit('quantity-change', props.item, newQuantity)
}

const onDecrease = () => {
  if (props.item.quantity > 1) {
    emit('quantity-change', props.item, props.item.quantity - 1)
  } else {
    emit('delete', props.item)
  }
}
</script>

<style lang="scss" scoped>
@import '@/styles/design-tokens.scss';

.cart-item {
  display: flex;
  align-items: center;
  padding: $spacing-md;
  background-color: $color-bg-card;
  margin-bottom: $spacing-sm;
  border-radius: $radius-md;
  
  .checkbox {
    margin-right: $spacing-sm;
    
    .checkbox-inner {
      width: 40rpx;
      height: 40rpx;
      border: 2rpx solid $color-border;
      border-radius: 50%;
      
      &.checked {
        background-color: $color-primary;
        border-color: $color-primary;
      }
    }
  }
  
  .product-image {
    width: 160rpx;
    height: 160rpx;
    border-radius: $radius-sm;
    overflow: hidden;
    flex-shrink: 0;
    background-color: $color-bg-page;
    
    &.no-image {
      background: linear-gradient(135deg, #f5f5f5 0%, #e8e8e8 100%);
      display: flex;
      align-items: center;
      justify-content: center;
    }
    
    image {
      width: 100%;
      height: 100%;
    }
  }
  
  .product-info {
    flex: 1;
    margin-left: $spacing-md;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    min-height: 160rpx;
    
    .product-name {
      font-size: $font-size-base;
      color: $color-text-primary;
      line-height: 1.4;
    }
    
    .sku-text {
      font-size: $font-size-sm;
      color: $color-text-secondary;
      margin-top: $spacing-xs;
    }
    
    .bottom-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: $spacing-sm;
      
      .price {
        font-size: $font-size-lg;
        color: $color-price;
        font-weight: $font-weight-bold;
      }
      
      .quantity-text {
        font-size: $font-size-base;
        color: $color-text-secondary;
      }
      
      .quantity {
        display: flex;
        align-items: center;
        
        .btn {
          width: 48rpx;
          height: 48rpx;
          line-height: 48rpx;
          text-align: center;
          border: 1rpx solid $color-border;
          border-radius: $radius-sm;
          font-size: $font-size-lg;
          color: $color-text-primary;
        }
        
        .num {
          width: 64rpx;
          text-align: center;
          font-size: $font-size-base;
          color: $color-text-primary;
        }
      }
    }
  }
}
</style>