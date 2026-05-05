<template>
  <view class="page-wrapper">
    <StateView
      :state="pageState.state.value"
      :loading-text="loadingText"
      :empty-title="emptyTitle"
      :empty-description="emptyDesc"
      :empty-action-text="emptyActionText"
      :error-title="errorTitle"
      :error-action-text="errorActionText"
      :success-title="successTitle"
      :success-description="successDesc"
      @empty-action="$emit('refresh')"
      @error-action="$emit('refresh')"
      @success-action="$emit('successAction')"
    >
      <slot></slot>
    </StateView>
  </view>
</template>

<script setup lang="ts">
import StateView from '@/components/StateView.vue'
import { usePageState, type PageState } from '@/composables/usePageState'

interface Props {
  loadingText?: string
  emptyTitle?: string
  emptyDesc?: string
  emptyActionText?: string
  errorTitle?: string
  errorActionText?: string
  successTitle?: string
  successDesc?: string
}

withDefaults(defineProps<Props>(), {
  loadingText: '加载中...',
  emptyTitle: '暂无内容',
  emptyDesc: '',
  emptyActionText: '',
  errorTitle: '加载失败',
  errorActionText: '重新加载',
  successTitle: '',
  successDesc: ''
})

const emit = defineEmits<{
  refresh: []
  successAction: []
}>()

const pageState = usePageState({
  immediate: false
})

defineExpose({
  pageState,
  setLoading: pageState.setLoading,
  setSuccess: pageState.setSuccess,
  setError: pageState.setError,
  setEmpty: pageState.setEmpty,
  reset: pageState.reset
})
</script>

<style lang="scss" scoped>
.page-wrapper {
  width: 100%;
  min-height: 100vh;
}
</style>