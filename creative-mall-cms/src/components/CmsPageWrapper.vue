<template>
  <el-card class="cms-page-wrapper">
    <template #header v-if="$slots.header">
      <slot name="header"></slot>
    </template>

    <PageState
      :state="pageState.state.value"
      :loading-text="loadingText"
      :empty-config="emptyConfig"
      :error-config="errorConfig"
      :error-message="pageState.errorMessage.value"
      @empty-action="handleRefresh"
      @error-action="handleRefresh"
    >
      <slot></slot>
    </PageState>

    <template #footer v-if="$slots.footer">
      <slot name="footer"></slot>
    </template>
  </el-card>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { ElCard } from 'element-plus'
import PageState from '@/components/PageState.vue'
import { usePageState } from '@/composables/usePageState'

interface EmptyConfig {
  title: string
  description?: string
  actionText?: string
}

interface ErrorConfig {
  title: string
  actionText?: string
}

interface Props {
  loadingText?: string
  emptyConfig?: EmptyConfig
  errorConfig?: ErrorConfig
  apiFn?: () => Promise<any>
}

const props = withDefaults(defineProps<Props>(), {
  loadingText: '加载中...',
  emptyConfig: () => ({
    title: '暂无数据'
  }),
  errorConfig: () => ({
    title: '加载失败',
    actionText: '重新加载'
  })
})

const emit = defineEmits<{
  refresh: []
}>()

const pageState = usePageState()

const handleRefresh = async () => {
  if (!props.apiFn) return
  pageState.setLoading()
  try {
    const data = await props.apiFn()
    if (data === null || (Array.isArray(data) && data.length === 0)) {
      pageState.setEmpty()
    } else {
      pageState.setSuccess(data)
    }
  } catch (err: any) {
    pageState.setError(err.message || '加载失败')
  }
}

defineExpose({
  pageState,
  refresh: handleRefresh
})
</script>

<style lang="scss" scoped>
.cms-page-wrapper {
  :deep(.el-card__body) {
    padding: 0;
  }
}
</style>