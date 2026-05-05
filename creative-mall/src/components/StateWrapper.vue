<template>
  <view class="state-wrapper">
    <!-- Loading 状态 - 骨架屏 -->
    <template v-if="loading">
      <slot name="skeleton">
        <view class="skeleton-container">
          <view v-for="i in skeletonRows" :key="i" class="skeleton-row" :style="{ width: getSkeletonWidth(i) }">
            <view class="skeleton-shimmer"></view>
          </view>
        </view>
      </slot>
    </template>

    <!-- Empty 状态 -->
    <template v-else-if="isEmpty">
      <slot name="empty">
        <view class="empty-container" @tap="handleEmptyAction">
          <text class="empty-icon">&#128230;</text>
          <text class="empty-title">{{ emptyConfig.title }}</text>
          <text v-if="emptyConfig.description" class="empty-desc">{{ emptyConfig.description }}</text>
          <view v-if="emptyConfig.actionText" class="empty-action">
            <text>{{ emptyConfig.actionText }}</text>
          </view>
        </view>
      </slot>
    </template>

    <!-- Error 状态 -->
    <template v-else-if="error">
      <slot name="error">
        <view class="error-container" @tap="handleErrorAction">
          <text class="error-icon">&#9888;</text>
          <text class="error-title">{{ errorConfig.title }}</text>
          <text v-if="errorConfig.description" class="error-desc">{{ errorConfig.description }}</text>
          <view v-if="errorConfig.actionText" class="error-action">
            <text>{{ errorConfig.actionText }}</text>
          </view>
        </view>
      </slot>
    </template>

    <!-- Success / Content 状态 -->
    <template v-else>
      <slot></slot>
    </template>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'

export interface EmptyConfig {
  title: string
  description?: string
  actionText?: string
}

export interface ErrorConfig {
  title: string
  description?: string
  actionText?: string
}

interface Props {
  loading?: boolean
  empty?: boolean
  error?: boolean
  data?: unknown[] | Record<string, unknown> | null
  skeletonRows?: number
  emptyConfig?: EmptyConfig
  errorConfig?: ErrorConfig
}

const props = withDefaults(defineProps<Props>(), {
  loading: false,
  empty: false,
  error: false,
  data: undefined,
  skeletonRows: 5,
  emptyConfig: () => ({
    title: '暂无内容'
  }),
  errorConfig: () => ({
    title: '加载失败',
    actionText: '重新加载'
  })
})

const emit = defineEmits<{
  emptyAction: []
  errorAction: []
}>()

const isEmpty = computed(() => {
  if (props.empty) return true
  if (props.data === null || props.data === undefined) return false
  if (Array.isArray(props.data)) return props.data.length === 0
  return false
})

function getSkeletonWidth(index: number): string {
  const widths = ['100%', '80%', '90%', '70%', '60%']
  return widths[(index - 1) % widths.length]
}

function handleEmptyAction() {
  emit('emptyAction')
}

function handleErrorAction() {
  emit('errorAction')
}
</script>

<style lang="scss" scoped>
@import '@/styles/design-tokens.scss';

.state-wrapper {
  width: 100%;
  min-height: 300rpx;
}

// Skeleton 骨架屏
.skeleton-container {
  padding: $spacing-md;
}

.skeleton-row {
  height: 40rpx;
  background-color: $color-border-light;
  border-radius: $radius-sm;
  margin-bottom: $spacing-md;
  overflow: hidden;
  position: relative;
}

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

// Empty 状态
.empty-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: $spacing-xxl $spacing-md;
  min-height: 400rpx;
}

.empty-icon {
  font-size: 96rpx;
  margin-bottom: $spacing-lg;
}

.empty-title {
  font-size: $font-size-lg;
  font-weight: $font-weight-medium;
  color: $color-text-primary;
  margin-bottom: $spacing-sm;
}

.empty-desc {
  font-size: $font-size-sm;
  color: $color-text-secondary;
  text-align: center;
  margin-bottom: $spacing-lg;
}

.empty-action {
  background-color: $color-primary;
  color: #fff;
  padding: $spacing-sm $spacing-xl;
  border-radius: $radius-full;
  font-size: $font-size-base;
  &:active {
    opacity: 0.8;
  }
}

// Error 状态
.error-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: $spacing-xxl $spacing-md;
  min-height: 400rpx;
}

.error-icon {
  font-size: 96rpx;
  color: $color-error;
  margin-bottom: $spacing-lg;
}

.error-title {
  font-size: $font-size-lg;
  font-weight: $font-weight-medium;
  color: $color-text-primary;
  margin-bottom: $spacing-sm;
}

.error-desc {
  font-size: $font-size-sm;
  color: $color-text-secondary;
  text-align: center;
  margin-bottom: $spacing-lg;
}

.error-action {
  background-color: $color-primary;
  color: #fff;
  padding: $spacing-sm $spacing-xl;
  border-radius: $radius-full;
  font-size: $font-size-base;
  &:active {
    opacity: 0.8;
  }
}
</style>