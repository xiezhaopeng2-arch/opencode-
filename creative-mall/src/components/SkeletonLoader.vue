<template>
  <view class="skeleton-loader" :class="[`skeleton-loader--${shape}`]">
    <!-- 圆形骨架 -->
    <template v-if="shape === 'circle'">
      <view class="skeleton-circle" :style="{ width: size, height: size }"></view>
    </template>

    <!-- 矩形骨架 -->
    <template v-else-if="shape === 'rect'">
      <view class="skeleton-rect" :style="{ width, height }"></view>
    </template>

    <!-- 卡片骨架 -->
    <template v-else-if="shape === 'card'">
      <view class="skeleton-card">
        <view class="skeleton-card__image" :style="{ height: imageHeight }"></view>
        <view class="skeleton-card__content">
          <view class="skeleton-card__title"></view>
          <view class="skeleton-card__text"></view>
          <view class="skeleton-card__text" style="width: 60%"></view>
        </view>
      </view>
    </template>

    <!-- 商品卡片骨架 -->
    <template v-else-if="shape === 'product-card'">
      <view class="skeleton-product-card">
        <view class="skeleton-product-card__image"></view>
        <view class="skeleton-product-card__info">
          <view class="skeleton-product-card__title"></view>
          <view class="skeleton-product-card__price"></view>
        </view>
      </view>
    </template>

    <!-- 列表项骨架 -->
    <template v-else-if="shape === 'list-item'">
      <view class="skeleton-list-item">
        <view class="skeleton-list-item__avatar"></view>
        <view class="skeleton-list-item__content">
          <view class="skeleton-list-item__title"></view>
          <view class="skeleton-list-item__desc"></view>
        </view>
      </view>
    </template>

    <!-- 表格骨架 -->
    <template v-else-if="shape === 'table'">
      <view class="skeleton-table">
        <view class="skeleton-table__header">
          <view v-for="i in columns" :key="i" class="skeleton-table__cell"></view>
        </view>
        <view v-for="row in rows" :key="row" class="skeleton-table__row">
          <view v-for="i in columns" :key="i" class="skeleton-table__cell"></view>
        </view>
      </view>
    </template>

    <!-- 自定义行骨架 -->
    <template v-else>
      <view class="skeleton-custom">
        <view v-for="i in rows" :key="i" class="skeleton-row" :style="{ width: getRowWidth(i), height: rowHeight }">
          <view class="skeleton-shimmer"></view>
        </view>
      </view>
    </template>
  </view>
</template>

<script setup lang="ts">
interface Props {
  shape?: 'circle' | 'rect' | 'card' | 'product-card' | 'list-item' | 'table' | 'custom'
  width?: string
  height?: string
  size?: string
  imageHeight?: string
  rows?: number
  columns?: number
  rowHeight?: string
}

withDefaults(defineProps<Props>(), {
  shape: 'rect',
  width: '100%',
  height: '40rpx',
  size: '80rpx',
  imageHeight: '200rpx',
  rows: 3,
  columns: 4,
  rowHeight: '32rpx'
})

function getRowWidth(index: number): string {
  const widths = ['100%', '80%', '90%', '70%']
  return widths[(index - 1) % widths.length]
}
</script>

<style lang="scss" scoped>
@import '@/styles/design-tokens.scss';

.skeleton-loader {
  overflow: hidden;

  &--circle,
  &--rect,
  &--custom {
    .skeleton-row {
      background-color: $color-border-light;
      border-radius: $radius-sm;
      overflow: hidden;
      position: relative;
    }
  }
}

// 圆形骨架
.skeleton-circle {
  border-radius: 50%;
  background-color: $color-border-light;
}

// 矩形骨架
.skeleton-rect {
  background-color: $color-border-light;
  border-radius: $radius-sm;
}

// 卡片骨架
.skeleton-card {
  background-color: $color-bg-card;
  border-radius: $radius-md;
  overflow: hidden;

  &__image {
    background-color: $color-border-light;
  }

  &__content {
    padding: $spacing-md;
  }

  &__title {
    height: 36rpx;
    width: 80%;
    background-color: $color-border-light;
    border-radius: $radius-sm;
    margin-bottom: $spacing-sm;
  }

  &__text {
    height: 28rpx;
    width: 60%;
    background-color: $color-border-light;
    border-radius: $radius-sm;
  }
}

// 商品卡片骨架
.skeleton-product-card {
  background-color: $color-bg-card;
  border-radius: $radius-md;
  overflow: hidden;

  &__image {
    height: 280rpx;
    background-color: $color-border-light;
  }

  &__info {
    padding: $spacing-sm;
  }

  &__title {
    height: 32rpx;
    width: 90%;
    background-color: $color-border-light;
    border-radius: $radius-xs;
    margin-bottom: $spacing-sm;
  }

  &__price {
    height: 36rpx;
    width: 40%;
    background-color: $color-border-light;
    border-radius: $radius-xs;
  }
}

// 列表项骨架
.skeleton-list-item {
  display: flex;
  align-items: center;
  padding: $spacing-md;

  &__avatar {
    width: 80rpx;
    height: 80rpx;
    border-radius: 50%;
    background-color: $color-border-light;
    margin-right: $spacing-md;
  }

  &__content {
    flex: 1;
  }

  &__title {
    height: 32rpx;
    width: 60%;
    background-color: $color-border-light;
    border-radius: $radius-sm;
    margin-bottom: $spacing-sm;
  }

  &__desc {
    height: 24rpx;
    width: 40%;
    background-color: $color-border-light;
    border-radius: $radius-sm;
  }
}

// 表格骨架
.skeleton-table {
  &__header,
  &__row {
    display: flex;
    padding: $spacing-md;
    border-bottom: 1rpx solid $color-border-light;
  }

  &__cell {
    flex: 1;
    height: 32rpx;
    background-color: $color-border-light;
    border-radius: $radius-xs;
    margin-right: $spacing-md;

    &:last-child {
      margin-right: 0;
    }
  }
}

// 自定义骨架
.skeleton-custom {
  .skeleton-row {
    margin-bottom: $spacing-sm;
    position: relative;
    overflow: hidden;
  }
}

// shimmer 动画
.skeleton-shimmer {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(
    90deg,
    transparent,
    rgba(255, 255, 255, 0.4),
    transparent
  );
  animation: shimmer 1.5s infinite;
}

@keyframes shimmer {
  0% {
    transform: translateX(-100%);
  }
  100% {
    transform: translateX(100%);
  }
}
</style>