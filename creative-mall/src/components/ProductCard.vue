<template>
  <view class="product-card" @click="goToDetail">
    <view class="product-image">
      <image :src="product.image" mode="aspectFill" />
    </view>
    <view class="product-info">
      <text class="product-name text-ellipsis-2">{{ product.name }}</text>
      <view class="product-price">
        <text class="price">¥{{ product.price }}</text>
        <text class="original-price" v-if="product.originalPrice">¥{{ product.originalPrice }}</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'

interface Product {
  id: string | number
  name: string
  image: string
  price: number
  originalPrice?: number
}

const props = defineProps({
  product: {
    type: Object as PropType<Product>,
    required: true
  }
})

const goToDetail = () => {
  if (props.product.id) {
    uni.navigateTo({ url: `/pages/product/detail?id=${props.product.id}` })
  }
}
</script>

<style lang="scss" scoped>
.product-card {
  background-color: $bg-white;
  border-radius: $radius-md;
  overflow: hidden;
  
  .product-image {
    width: 100%;
    aspect-ratio: 1 / 1;
    overflow: hidden;
    
    image {
      width: 100%;
      height: 100%;
    }
  }
  
  .product-info {
    padding: $spacing-sm;
    
    .product-name {
      font-size: $font-size-base;
      color: $text-color;
      line-height: 1.4;
      height: 78rpx;
    }
    
    .product-price {
      margin-top: $spacing-xs;
      
      .price {
        font-size: $font-size-lg;
        color: $price-color;
        font-weight: bold;
      }
      
      .original-price {
        font-size: $font-size-sm;
        color: $text-light;
        text-decoration: line-through;
        margin-left: $spacing-xs;
      }
    }
  }
}
</style>
