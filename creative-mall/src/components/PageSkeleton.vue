<template>
  <view class="page-skeleton">
    <!-- Loading 状态 -->
    <StateWrapper v-if="pageState.loading.value" :skeleton-rows="6" skeleton-variant="product-card">
      <slot name="skeleton"></slot>
    </StateWrapper>

    <!-- Empty 状态 -->
    <StateWrapper v-else-if="pageState.empty.value"
      :empty-config="{ title: emptyTitle, description: emptyDesc, actionText: emptyActionText }"
      @empty-action="handleRefresh"
    >
      <slot name="empty"></slot>
    </StateWrapper>

    <!-- Error 状态 -->
    <StateWrapper v-else-if="pageState.error.value"
      :error-config="{ title: errorTitle, actionText: errorActionText }"
      @error-action="handleRefresh"
    >
      <slot name="error"></slot>
    </StateWrapper>

    <!-- Content 状态 -->
    <view v-else class="page-content">
      <slot></slot>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import StateWrapper from '@/components/StateWrapper.vue'
import { usePageState } from '@/composables/usePageState'

interface Props {
  apiFn?: () => Promise<any>
  emptyTitle?: string
  emptyDesc?: string
  emptyActionText?: string
  errorTitle?: string
  errorActionText?: string
  autoLoad?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  emptyTitle: '暂无数据',
  emptyDesc: '',
  emptyActionText: '重新加载',
  errorTitle: '加载失败',
  errorActionText: '重新加载',
  autoLoad: true
})

const emit = defineEmits<{
  refresh: []
  success: [data: any]
  error: [error: any]
}>()

const pageState = usePageState({
  immediate: false
})

const handleRefresh = async () => {
  if (!props.apiFn) return
  pageState.setLoading()
  try {
    const data = await props.apiFn()
    if (data === null || (Array.isArray(data) && data.length === 0)) {
      pageState.setEmpty()
    } else {
      pageState.setSuccess(data)
      emit('success', data)
    }
  } catch (err: any) {
    pageState.setError(err.message || '加载失败')
    emit('error', err)
  }
}

if (props.autoLoad) {
  handleRefresh()
}

defineExpose({
  pageState,
  refresh: handleRefresh
})
</script>

<style lang="scss" scoped>
.page-skeleton {
  width: 100%;
  min-height: 100vh;
}

.page-content {
  width: 100%;
}
</style>