<template>
  <div class="page-state" :class="[`page-state--${state}`]">
    <!-- Loading 状态 -->
    <div v-if="state === 'loading'" class="page-state__loading">
      <div class="loading-spinner">
        <svg viewBox="0 0 24 24" class="spinner-svg">
          <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3" fill="none" stroke-dasharray="32" stroke-linecap="round">
            <animateTransform attributeName="transform" type="rotate" from="0 12 12" to="360 12 12" dur="0.8s" repeatCount="indefinite"/>
          </circle>
        </svg>
      </div>
      <p class="loading-text">{{ loadingText }}</p>
    </div>

    <!-- Empty 状态 -->
    <div v-else-if="state === 'empty'" class="page-state__empty">
      <div class="state-icon empty-icon">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0H4m4-7V5a2 2 0 10-4 0v2m4 0v2a2 2 0 10-4 0v2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </div>
      <h3 class="state-title">{{ emptyConfig.title }}</h3>
      <p v-if="emptyConfig.description" class="state-desc">{{ emptyConfig.description }}</p>
      <el-button v-if="emptyConfig.actionText" type="primary" @click="handleEmptyAction">
        {{ emptyConfig.actionText }}
      </el-button>
    </div>

    <!-- Error 状态 -->
    <div v-else-if="state === 'error'" class="page-state__error">
      <div class="state-icon error-icon">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </div>
      <h3 class="state-title">{{ errorConfig.title }}</h3>
      <p v-if="errorMessage" class="state-desc">{{ errorMessage }}</p>
      <p v-else-if="errorConfig.description" class="state-desc">{{ errorConfig.description }}</p>
      <el-button type="primary" @click="handleErrorAction">
        {{ errorConfig.actionText }}
      </el-button>
    </div>

    <!-- Success / Content 状态 -->
    <div v-else class="page-state__content">
      <slot></slot>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { ElButton } from 'element-plus'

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

type StateType = 'loading' | 'empty' | 'error' | 'content'

interface Props {
  state: StateType
  loadingText?: string
  emptyConfig?: EmptyConfig
  errorConfig?: ErrorConfig
  errorMessage?: string
}

const props = withDefaults(defineProps<Props>(), {
  loadingText: '加载中...',
  emptyConfig: () => ({
    title: '暂无数据'
  }),
  errorConfig: () => ({
    title: '加载失败',
    actionText: '重新加载'
  }),
  errorMessage: ''
})

const emit = defineEmits<{
  emptyAction: []
  errorAction: []
}>()

function handleEmptyAction() {
  emit('emptyAction')
}

function handleErrorAction() {
  emit('errorAction')
}
</script>

<style lang="scss" scoped>
@import '@/styles/design-tokens.scss';

.page-state {
  width: 100%;
  min-height: 400px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: $spacing-xxl;

  &--loading,
  &--empty,
  &--error {
    flex-direction: column;
  }

  &__loading {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
  }

  &__empty,
  &__error {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
  }

  &__content {
    width: 100%;
  }
}

.loading-spinner {
  width: 48px;
  height: 48px;
  color: $color-primary;
  margin-bottom: $spacing-md;
}

.spinner-svg {
  width: 100%;
  height: 100%;
}

.loading-text {
  color: $color-text-secondary;
  font-size: $font-size-base;
}

.state-icon {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: $spacing-lg;

  svg {
    width: 40px;
    height: 40px;
  }
}

.empty-icon {
  background-color: rgba($color-primary, 0.1);
  color: $color-primary;
}

.error-icon {
  background-color: rgba($color-error, 0.1);
  color: $color-error;
}

.state-title {
  font-size: $font-size-lg;
  font-weight: 500;
  color: $color-text-primary;
  margin: 0 0 $spacing-sm 0;
}

.state-desc {
  font-size: $font-size-sm;
  color: $color-text-secondary;
  margin: 0 0 $spacing-lg 0;
  max-width: 300px;
}
</style>