<template>
  <view class="state-view" :class="[`state-view--${state}`]">
    <!-- Loading 状态 -->
    <view v-if="state === 'loading'" class="state-view__loading">
      <view class="spinner"></view>
      <text class="state-view__text">{{ loadingText }}</text>
    </view>

    <!-- Empty 状态 -->
    <view v-else-if="state === 'empty'" class="state-view__empty">
      <image
        v-if="emptyImage"
        class="state-view__image"
        :src="emptyImage"
        mode="aspectFit"
      />
      <text class="state-view__title">{{ emptyTitle }}</text>
      <text v-if="emptyDescription" class="state-view__desc">{{ emptyDescription }}</text>
      <view v-if="showEmptyAction" class="state-view__action" @tap="handleEmptyAction">
        <text>{{ emptyActionText }}</text>
      </view>
    </view>

    <!-- Error 状态 -->
    <view v-else-if="state === 'error'" class="state-view__error">
      <text class="state-view__icon error-icon">!</text>
      <text class="state-view__title">{{ errorTitle }}</text>
      <text v-if="errorDescription" class="state-view__desc">{{ errorDescription }}</text>
      <view v-if="showErrorAction" class="state-view__action" @tap="handleErrorAction">
        <text>{{ errorActionText }}</text>
      </view>
    </view>

    <!-- Success 状态 -->
    <view v-else-if="state === 'success'" class="state-view__success">
      <text class="state-view__icon success-icon">&#10003;</text>
      <text class="state-view__title">{{ successTitle }}</text>
      <text v-if="successDescription" class="state-view__desc">{{ successDescription }}</text>
      <view v-if="showSuccessAction" class="state-view__action" @tap="handleSuccessAction">
        <text>{{ successActionText }}</text>
      </view>
    </view>

    <!-- Content 插槽 (成功时显示) -->
    <slot v-else></slot>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'

type StateType = 'loading' | 'empty' | 'error' | 'success' | 'content'

interface Props {
  state: StateType
  loadingText?: string
  emptyTitle?: string
  emptyDescription?: string
  emptyImage?: string
  emptyActionText?: string
  errorTitle?: string
  errorDescription?: string
  errorActionText?: string
  successTitle?: string
  successDescription?: string
  successActionText?: string
}

const props = withDefaults(defineProps<Props>(), {
  loadingText: '加载中...',
  emptyTitle: '暂无内容',
  emptyDescription: '',
  emptyImage: '',
  emptyActionText: '',
  errorTitle: '加载失败',
  errorDescription: '',
  errorActionText: '重新加载',
  successTitle: '操作成功',
  successDescription: '',
  successActionText: ''
})

const emit = defineEmits<{
  emptyAction: []
  errorAction: []
  successAction: []
}>()

const showEmptyAction = computed(() => !!props.emptyActionText)
const showErrorAction = computed(() => !!props.errorActionText)
const showSuccessAction = computed(() => !!props.successActionText)

function handleEmptyAction() {
  emit('emptyAction')
}

function handleErrorAction() {
  emit('errorAction')
}

function handleSuccessAction() {
  emit('successAction')
}
</script>

<style lang="scss" scoped>
@import '@/styles/design-tokens.scss';

.state-view {
  width: 100%;
  min-height: 400rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;

  &__loading {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: $spacing-xl;
  }

  &__empty,
  &__error,
  &__success {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: $spacing-xxl $spacing-md;
  }

  &__image {
    width: 240rpx;
    height: 240rpx;
    margin-bottom: $spacing-lg;
  }

  &__icon {
    width: 120rpx;
    height: 120rpx;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 64rpx;
    margin-bottom: $spacing-lg;
  }

  .error-icon {
    background-color: rgba($color-error, 0.1);
    color: $color-error;
  }

  .success-icon {
    background-color: rgba($color-success, 0.1);
    color: $color-success;
  }

  &__title {
    font-size: $font-size-lg;
    font-weight: $font-weight-medium;
    color: $color-text-primary;
    margin-bottom: $spacing-sm;
  }

  &__desc {
    font-size: $font-size-sm;
    color: $color-text-secondary;
    text-align: center;
    margin-bottom: $spacing-lg;
  }

  &__action {
    background-color: $color-primary;
    color: #fff;
    padding: $spacing-sm $spacing-xl;
    border-radius: $radius-full;
    font-size: $font-size-base;

    &:active {
      opacity: 0.8;
    }
  }

  &__text {
    font-size: $font-size-sm;
    color: $color-text-secondary;
    margin-top: $spacing-md;
  }
}

// Loading 动画
.spinner {
  width: 60rpx;
  height: 60rpx;
  border: 4rpx solid $color-border;
  border-top-color: $color-primary;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
</style>